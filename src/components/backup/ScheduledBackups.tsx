import { BrowserHint } from "@/components/BrowserHint";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Trash2,
  FolderOpen,
  Play,
  AlertTriangle,
  ShieldCheck,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { parseFrequency, formatFrequency } from "@/utils/frequencyParser";
import { showSuccess, showError } from "@/utils/toast";
import { BackupConfig } from "@/types/dataProvider";
import { useDataProvider } from "@/context/DataProviderContext";

import { v4 as uuidv4 } from "uuid";
import { useToast } from "@/components/ui/use-toast";
import { getElectronAPI } from "@/utils/electron";
import { selectSyncDirectory } from "@/utils/fs-adapter";
import { Capacitor } from "@capacitor/core";
import { folderLabel } from "@/lib/nativeFolder";
import { useTranslation } from "react-i18next";

// Fading Undo Component
const FadingUndo: React.FC<{ onUndo: () => void }> = ({ onUndo }) => {
  const { t } = useTranslation();
  const [opacity, setOpacity] = React.useState(1);

  React.useEffect(() => {
    const timer = setTimeout(() => setOpacity(0), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <span
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onUndo();
      }}
      style={{
        transition: "opacity 15000ms linear", // 15 seconds
        opacity: opacity,
        cursor: "pointer",
        textDecoration: "underline",
        marginLeft: "8px",
        fontWeight: 600,
        color: "#3b82f6",
      }}
      className="hover:underline"
    >
      {t("backup.undo.action", { defaultValue: "Undo" })}
    </span>
  );
};

const ScheduledBackups = () => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const [frequencyInput, setFrequencyInput] = React.useState("");
  const [password, setPassword] = React.useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [dirHandle, setDirHandle] = React.useState<any>(null); // FileSystemDirectoryHandle
  const [backupPath, setBackupPath] = React.useState<string | null>(null); // Electron Path

  const { toast, dismiss } = useToast();
  const lastToastIdRef = React.useRef<string | null>(null);
  const undoStackRef = React.useRef<
    {
      id: string; // Action ID
      type: "DELETE_BACKUP";
      payload: { id: string };
      timeoutId: NodeJS.Timeout;
    }[]
  >([]);

  const [hiddenBackupIds, setHiddenBackupIds] = React.useState<Set<string>>(
    new Set(),
  );

  const parsedFreq = React.useMemo(
    () => parseFrequency(frequencyInput),
    [frequencyInput],
  );

  const [backups, setBackups] = React.useState<BackupConfig[]>([]);

  // Undo Function
  const undoLastAction = React.useCallback(() => {
    if (lastToastIdRef.current) {
      dismiss(lastToastIdRef.current);
      lastToastIdRef.current = null;
    }

    const lastAction = undoStackRef.current.pop();
    if (!lastAction) return;

    clearTimeout(lastAction.timeoutId);

    if (lastAction.type === "DELETE_BACKUP") {
      setHiddenBackupIds((prev) => {
        const next = new Set(prev);
        next.delete(lastAction.payload.id);
        return next;
      });
      showSuccess(t("backup.undo.done", { defaultValue: "Deletion undone." }));
    }
  }, [dismiss, t]);

  // Keyboard Shortcut
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undoLastAction();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undoLastAction]);

  const displayBackups = React.useMemo(() => {
    return backups.filter((b) => !hiddenBackupIds.has(b.id));
  }, [backups, hiddenBackupIds]);

  React.useEffect(() => {
    const fetchBackups = async () => {
      const result = await dataProvider.getBackupConfigs();
      setBackups(result);
    };
    fetchBackups();
    const interval = setInterval(fetchBackups, 2000); // Poll every 2s to see updates
    return () => clearInterval(interval);
  }, [dataProvider]);

  const handleSelectFolder = async () => {
    try {
      const result = await selectSyncDirectory();
      if (result) {
        if (typeof result === "string") {
          setBackupPath(result);
          setDirHandle(null);
        } else {
          setDirHandle(result);
          setBackupPath(null);
        }
      }
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name !== "AbortError") {
        showError(
          t("backup.create.folderFailed", {
            message: error.message,
            defaultValue: "Failed to select folder: {{message}}",
          }),
        );
      }
    }
  };

  const handleCreateBackup = async () => {
    if (!parsedFreq) {
      showError(
        t("backup.create.needFrequency", {
          defaultValue:
            "Please enter a valid frequency (e.g., '1h', '1 day'). Minimum 1 minute.",
        }),
      );
      return;
    }
    if (!dirHandle && !backupPath) {
      showError(
        t("backup.create.needFolder", {
          defaultValue: "Please select a folder for backups.",
        }),
      );
      return;
    }
    if (!password) {
      showError(
        t("backup.create.needPassword", {
          defaultValue: "Please enter a password for encryption.",
        }),
      );
      return;
    }

    try {
      const newBackup: BackupConfig = {
        id: uuidv4(),
        frequency: parsedFreq,
        isActive: true,
        nextBackup: new Date(Date.now() + parsedFreq).toISOString(),
        directoryHandle: dirHandle || undefined,
        path: backupPath || undefined,
        // Scheduled backups are always encrypted. The password is kept on
        // this device (never exported) so backups can run unattended.
        encrypted: true,
        passwordHash: password,
      };

      await dataProvider.addBackupConfig(newBackup);
      showSuccess(
        t("backup.create.created", {
          defaultValue: "Scheduled backup created!",
        }),
      );

      // Reset form
      setFrequencyInput("");
      setPassword("");
      setDirHandle(null);
      setBackupPath(null);
    } catch (e: unknown) {
      showError(
        t("backup.create.failed", {
          message: (e as Error).message,
          defaultValue: "Failed to create backup schedule: {{message}}",
        }),
      );
    }
  };

  const verifyPermission = async (backup: BackupConfig) => {
    if (backup.path) return; // Electron doesn't need permission
    if (!backup.directoryHandle) return;
    try {
      const mode = { mode: "readwrite" };

      const handle = backup.directoryHandle;

      // Check first

      if (
        (await (
          handle as unknown as {
            queryPermission: (m: unknown) => Promise<string>;
          }
        ).queryPermission(mode)) === "granted"
      ) {
        showSuccess(
          t("backup.permission.alreadyGranted", {
            defaultValue: "Permission is already granted.",
          }),
        );
        return;
      }

      // Request

      if (
        (await (
          handle as unknown as {
            requestPermission: (m: unknown) => Promise<string>;
          }
        ).requestPermission(mode)) === "granted"
      ) {
        showSuccess(
          t("backup.permission.granted", {
            defaultValue: "Permission granted! Backups will resume.",
          }),
        );
      } else {
        showError(
          t("backup.permission.denied", {
            defaultValue: "Permission denied. Backups cannot run.",
          }),
        );
      }
    } catch (e: unknown) {
      showError(
        t("backup.permission.error", {
          message: (e as Error).message,
          defaultValue: "Error checking permission: {{message}}",
        }),
      );
    }
  };

  const handleDelete = async (id: string) => {
    // 1. Soft Delete: Hide immediately
    setHiddenBackupIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    // 2. Schedule Permanent Delete (15 seconds)
    const timeoutId = setTimeout(async () => {
      await dataProvider.deleteBackupConfig(id);

      // Clean up stack
      undoStackRef.current = undoStackRef.current.filter(
        (a) => a.timeoutId !== timeoutId,
      );

      // Clean up hidden list (optional, but good for cleanup)
      setHiddenBackupIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 15000);

    // 3. Push to Undo Stack
    undoStackRef.current.push({
      id: uuidv4(),
      type: "DELETE_BACKUP",
      payload: { id },
      timeoutId,
    });

    // 4. Show Toast
    const { id: toastId } = toast({
      title: t("backup.undo.title", {
        defaultValue: "Scheduled backup deleted",
      }),
      description: (
        <div className="flex items-center">
          <span>
            {t("backup.undo.description", {
              defaultValue: "Backup schedule removed.",
            })}
          </span>
          <FadingUndo onUndo={undoLastAction} />
        </div>
      ),
      duration: 15000,
    });
    lastToastIdRef.current = toastId;
  };

  const browserUnsupported =
    !Capacitor.isNativePlatform() &&
    !("showDirectoryPicker" in window) &&
    !getElectronAPI();

  return (
    <div className="space-y-6">
      {browserUnsupported && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            {t("backup.unsupported.title", {
              defaultValue: "Browser not supported",
            })}
          </div>
          <p className="mt-1 text-sm">
            {t("backup.unsupported.body", {
              defaultValue:
                "Scheduled backups need the desktop or mobile app, or Chrome, Edge or Opera.",
            })}
          </p>
          <BrowserHint className="mt-1 text-sm" />
        </div>
      )}

      {/* Without folder access there is nothing to set up, and the notice
          above says why. The form used to stay on screen faded and dead. */}
      {!browserUnsupported && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">
              {t("backup.create.title", {
                defaultValue: "Create scheduled backup",
              })}
            </CardTitle>
            <CardDescription>
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-green-700 dark:text-green-400" />
                {t("backup.create.runsInBackground", {
                  defaultValue:
                    "Backups run automatically in the background while the application is running.",
                })}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="freq">
                  {t("backup.create.frequency", { defaultValue: "Frequency" })}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="freq"
                    placeholder={t("backup.create.frequencyPlaceholder", {
                      defaultValue: "e.g. 7m, 1h, 1 day",
                    })}
                    value={frequencyInput}
                    onChange={(e) => setFrequencyInput(e.target.value)}
                    disabled={
                      !Capacitor.isNativePlatform() &&
                      !("showDirectoryPicker" in window) &&
                      !getElectronAPI()
                    }
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("backup.create.parsed", {
                    value: parsedFreq
                      ? formatFrequency(parsedFreq)
                      : t("backup.create.invalid", { defaultValue: "Invalid" }),
                    defaultValue: "Parsed: {{value}} (Min: 1m)",
                  })}
                </p>
              </div>

              <div className="space-y-2">
                <Label>
                  {t("backup.create.targetFolder", {
                    defaultValue: "Target folder",
                  })}
                </Label>
                <div className="flex gap-2">
                  <Button
                    variant={dirHandle ? "secondary" : "outline"}
                    onClick={handleSelectFolder}
                    className="w-full min-w-0 justify-start overflow-hidden"
                    disabled={
                      !Capacitor.isNativePlatform() &&
                      !("showDirectoryPicker" in window) &&
                      !getElectronAPI()
                    }
                  >
                    <FolderOpen className="mr-2 h-4 w-4 shrink-0" />
                    <span
                      className="min-w-0 truncate"
                      title={backupPath ?? undefined}
                    >
                      {backupPath
                        ? folderLabel(backupPath)
                        : dirHandle
                          ? dirHandle.name
                          : t("backup.create.selectFolder", {
                              defaultValue: "Select folder",
                            })}
                    </span>
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  {t("backup.create.password", {
                    defaultValue: "Backup password",
                  })}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("backup.create.passwordPlaceholder", {
                    defaultValue: "Enter encryption password",
                  })}
                  disabled={
                    !Capacitor.isNativePlatform() &&
                    !("showDirectoryPicker" in window) &&
                    !getElectronAPI()
                  }
                  aria-describedby="password-hint"
                />
              </div>
            </div>

            <p id="password-hint" className="text-sm text-muted-foreground">
              {t("backup.create.alwaysEncrypted", {
                defaultValue:
                  "Scheduled backups are always encrypted. Keep this password safe: you need it to restore a backup.",
              })}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Button
                onClick={handleCreateBackup}
                disabled={
                  !parsedFreq ||
                  (!dirHandle && !backupPath) ||
                  !password ||
                  (!Capacitor.isNativePlatform() &&
                    !("showDirectoryPicker" in window) &&
                    !getElectronAPI())
                }
              >
                <Play className="mr-2 h-4 w-4" />
                {t("backup.create.start", {
                  defaultValue: "Start scheduled backup",
                })}
              </Button>
              {/* With nothing scheduled, one line here instead of a card of
                  its own that only said so. */}
              {displayBackups.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  {t("backup.active.empty", {
                    defaultValue: "No active backups.",
                  })}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {(displayBackups.length > 0 || browserUnsupported) && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">
              {t("backup.active.title", { defaultValue: "Active schedules" })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {displayBackups.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                {t("backup.active.empty", {
                  defaultValue: "No active backups.",
                })}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      {t("backup.active.configId", {
                        defaultValue: "Config ID",
                      })}
                    </TableHead>
                    <TableHead>
                      {t("backup.create.frequency", {
                        defaultValue: "Frequency",
                      })}
                    </TableHead>
                    <TableHead>
                      {t("backup.active.folder", { defaultValue: "Folder" })}
                    </TableHead>
                    <TableHead>
                      {t("backup.active.encryption", {
                        defaultValue: "Encryption",
                      })}
                    </TableHead>
                    <TableHead className="text-center">
                      {t("backup.active.status", { defaultValue: "Status" })}
                    </TableHead>
                    <TableHead>
                      {t("backup.active.nextRun", { defaultValue: "Next run" })}
                    </TableHead>
                    <TableHead className="text-right">
                      {t("backup.active.actions", { defaultValue: "Actions" })}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayBackups.map((b: BackupConfig) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs">
                        {b.id.substring(0, 8)}...
                      </TableCell>
                      <TableCell>{formatFrequency(b.frequency)}</TableCell>
                      <TableCell>
                        {b.path ? (
                          <div className="flex items-center gap-1">
                            <FolderOpen className="h-3 w-3 text-muted-foreground" />
                            <span
                              className="font-mono text-xs truncate max-w-[150px]"
                              title={folderLabel(b.path)}
                            >
                              {folderLabel(b.path)}
                            </span>
                          </div>
                        ) : (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1 cursor-help underline decoration-dotted underline-offset-4 decoration-muted-foreground/30">
                                <FolderOpen className="h-3 w-3 text-muted-foreground" />
                                <span className="truncate max-w-[120px]">
                                  {(
                                    b.directoryHandle as FileSystemDirectoryHandle
                                  )?.name ||
                                    t("backup.active.unknown", {
                                      defaultValue: "Unknown",
                                    })}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">
                                {
                                  (
                                    b.directoryHandle as FileSystemDirectoryHandle
                                  )?.name
                                }
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {t("backup.active.pathHidden", {
                                  defaultValue:
                                    "Full path is hidden by browser security.",
                                })}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell>
                        {b.encrypted ? (
                          <Badge variant="default">
                            {t("backup.active.encrypted", {
                              defaultValue: "Encrypted",
                            })}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            {t("backup.active.plain", {
                              defaultValue: "Plain",
                            })}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex justify-center">
                              {b.isActive ? (
                                <CheckCircle className="h-5 w-5 text-green-700 dark:text-green-400" />
                              ) : (
                                <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {b.isActive ? (
                              <p>
                                {t("backup.active.statusOk", {
                                  defaultValue:
                                    "Backup active and permission granted.",
                                })}
                              </p>
                            ) : (
                              <p>
                                {t("backup.active.statusOff", {
                                  defaultValue:
                                    "Backup disabled. Info: Folder missing or permission denied.",
                                })}
                              </p>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        {b.isActive ? (
                          <>
                            {new Date(b.nextBackup).toLocaleString()}
                            {b.lastBackup && (
                              <div className="text-xs text-muted-foreground">
                                {t("backup.active.last", {
                                  time: new Date(
                                    b.lastBackup,
                                  ).toLocaleTimeString(),
                                  defaultValue: "Last: {{time}}",
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-muted-foreground">
                            {t("backup.active.notAvailable", {
                              defaultValue: "NA",
                            })}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!b.path && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => verifyPermission(b)}
                                className="text-amber-700 dark:text-amber-400 hover:text-amber-600"
                                aria-label={t("backup.active.verify", {
                                  defaultValue: "Verify permission",
                                })}
                              >
                                <ShieldCheck className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {t("backup.active.verify", {
                                defaultValue: "Verify permission",
                              })}
                            </TooltipContent>
                          </Tooltip>
                        )}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(b.id)}
                              className="text-red-600 dark:text-red-400 hover:text-red-600"
                              aria-label={t("backup.active.delete", {
                                defaultValue: "Delete schedule",
                              })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {t("backup.active.delete", {
                              defaultValue: "Delete schedule",
                            })}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ScheduledBackups;
