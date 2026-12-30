import { formatDateToYYYYMMDD } from "@/lib/utils";
import { ACCOUNTS_CLEARED_KEY } from "@/utils/filterStorage";
import { backupFileAccept } from "@/utils/appBuild";
import * as React from "react";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Download,
  FileLock,
  Upload,
  AlertCircle,
  RotateCcw,
  DatabaseZap,
} from "lucide-react";
import { useDataProvider } from "@/context/DataProviderContext";
import { isElectron } from "@/utils/electron";
import { showSuccess, showError, showWarning } from "@/utils/toast";
import { saveFile, buildBackupFile } from "@/utils/backupUtils";
import { useBackupImport } from "@/hooks/useBackupImport";
import { keepNoticesForReload } from "@/utils/reloadNotice";
import PasswordDialog from "@/components/dialogs/PasswordDialog";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ScheduledBackups from "@/components/backup/ScheduledBackups";
import SafetyBackups from "@/components/backup/SafetyBackups";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useTransactionFilters } from "@/hooks/transactions/useTransactionFilters";
import { useLedger } from "@/contexts/LedgerContext";
import ConfirmationDialog from "@/components/dialogs/ConfirmationDialog";
import { useTranslation } from "react-i18next";
import ResetDataDialog from "@/components/dialogs/ResetDataDialog";
import {
  SafetyBackupFailedError,
  withSafetyBackup,
} from "@/utils/safetyBackup";
import { useBackupBeforeReplace } from "@/hooks/useBackupBeforeReplace";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { AttachmentStorageNote } from "@/components/attachments/AttachmentStorageNote";

const DataManagementPage = () => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const navigate = useNavigate();
  // The open tab lives in the address (?tab=), so a link or the old "Your data"
  // address can land on the right one.
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab =
    tabParam === "manual" || tabParam === "reset" ? tabParam : "automatic";
  const { generateDiverseDemoData, clearAllTransactions, invalidateAllData } =
    useTransactions();
  const { handleClearAllFilters } = useTransactionFilters();
  const { refreshLedgers } = useLedger();
  // Restores and demo data need a safety copy; ask before going on without one.
  const { runRequired, continueWithoutCopyDialog } = useContinueWithoutCopy();
  // And a full backup file in the person's own folder before that.
  const { backUpFirst, backupFirstDialog } = useBackupBeforeReplace();

  // Data Management State
  const [isExportPasswordOpen, setIsExportPasswordOpen] = React.useState(false);
  // Reset / Demo Data State
  const [isResetConfirmOpen, setIsResetConfirmOpen] = React.useState(false);
  const [isGenerateConfirmOpen, setIsGenerateConfirmOpen] =
    React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // --- Export Logic ---
  /** Saves a full backup and says what is in it and where it went. */
  const exportBackup = async (
    filename: (extension: string) => string,
    description: string,
    password?: string,
  ) => {
    // JSON, or a zip when there are attached bills (spec 036); with a
    // password, an encrypted text file with the bills inside.
    const file = await buildBackupFile(
      dataProvider,
      password ? { password } : { pretty: true },
    );
    const name = filename(file.extension);
    const savedTitle =
      file.bills > 0
        ? t("dataManagement.export.savedWithBills", {
            count: file.bills,
            defaultValue: "Backup saved with {{count}} attached bills.",
          })
        : t("dataManagement.export.backupSaved", {
            defaultValue: "Backup saved.",
          });
    const saved = await saveFile(name, file.content, description, savedTitle);
    // A phone has already said where the file is.
    if (!Capacitor.isNativePlatform()) {
      showSuccess(
        saved
          ? savedTitle
          : t("dataManagement.export.inDownloads", {
              name,
              defaultValue: "Backup sent to your browser's downloads: {{name}}",
            }),
      );
    }
    // Synced from another device, but the picture itself has not arrived.
    const waiting = (await dataProvider.listAttachmentsWithoutFile()).length;
    if (waiting > 0) {
      showWarning(
        t("dataManagement.export.billsLeftOut", {
          count: waiting,
          defaultValue:
            "{{count}} attached bills are not on this device yet, so they are not in the backup.",
        }),
      );
    }
  };

  const handleExportPlain = async () => {
    try {
      await exportBackup(
        (extension) =>
          `budget_backup_${formatDateToYYYYMMDD(new Date())}.${extension}`,
        t("dataManagement.export.description", {
          defaultValue: "Vaulted Money Full Backup (All Ledgers)",
        }),
      );
    } catch (e: unknown) {
      const error = e as Error;
      if (error.message !== "Save cancelled by user") {
        showError(
          t("dataManagement.export.failed", {
            message: error.message,
            defaultValue: "Export failed: {{message}}",
          }),
        );
      }
    }
  };

  const handleExportEncryptedParams = async (password: string) => {
    try {
      await exportBackup(
        (extension) =>
          `budget_backup_enc_${formatDateToYYYYMMDD(new Date())}.${extension}`,
        t("dataManagement.export.descriptionEncrypted", {
          defaultValue: "Vaulted Money Full Backup (Encrypted)",
        }),
        password,
      );
    } catch (e: unknown) {
      const error = e as Error;
      if (error.message !== "Save cancelled by user") {
        showError(
          t("dataManagement.export.encryptionFailed", {
            message: error.message,
            defaultValue: "Encryption failed: {{message}}",
          }),
        );
      }
    }
  };

  // --- Import Logic ---
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const { importFile, backupImportDialogs } = useBackupImport(
    async (reset, notices) => {
      // A reset brings the file's settings too, which need a fresh start.
      if (reset) {
        keepNoticesForReload(notices);
        window.location.reload();
        return;
      }
      await refreshLedgers();
      await invalidateAllData?.();
    },
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so the same file can be chosen again.
    e.target.value = "";
    if (file) void importFile(file);
  };

  const resetData = async (
    keepSafetyCopy: boolean,
    options: { continueWithoutCopy?: boolean },
  ) => {
    try {
      const reset = () =>
        clearAllTransactions({ keepSafetyBackups: keepSafetyCopy });
      // An empty app has nothing to copy, and a copy would push out a real one.
      if (keepSafetyCopy && (await dataProvider.getLedgers()).length > 0) {
        await withSafetyBackup(
          dataProvider,
          { reason: "reset", required: true, ...options },
          reset,
        );
      } else {
        await reset();
      }
      // Refresh ledgers to ensure context is aware of the wipe
      await refreshLedgers();

      handleClearAllFilters();

      // Clear non-filter persistent state if desired
      localStorage.removeItem("activeLedgerId");
      localStorage.removeItem("userLoggedOut");
      // filter_selectedAccounts is handled by handleClearAllFilters; new data
      // gets the smart account picks again.
      localStorage.removeItem(ACCOUNTS_CLEARED_KEY);

      showSuccess(
        t("dataManagement.reset.done", {
          defaultValue: "All application data has been reset.",
        }),
      );

      navigate("/ledgers");
    } catch (error: unknown) {
      // Let the hook ask whether to go on without a safety copy.
      if (error instanceof SafetyBackupFailedError) throw error;
      showError(
        t("dataManagement.reset.failed", {
          message: (error as Error).message,
          defaultValue: "Reset failed: {{message}}",
        }),
      );
    }
  };

  const handleResetData = (keepSafetyCopy: boolean) => {
    const reset = () =>
      runRequired((options) => resetData(keepSafetyCopy, options));
    // Unticking the copy means "erase everything": leave no file behind. The
    // window has a button to save one by hand.
    return keepSafetyCopy ? backUpFirst(reset) : reset();
  };

  const handleGenerateDemoData = async () => {
    try {
      await backUpFirst(() => {
        handleClearAllFilters();
        return runRequired((options) => generateDiverseDemoData(options));
      });
    } catch {
      // Ignore error during demo data generation
    } finally {
      setIsGenerateConfirmOpen(false);
    }
  };

  return (
    <div className="page-container">
      <div className="app-page-header flex flex-col items-start justify-between md:flex-row md:items-center">
        <div>
          <h1 className="app-gradient-title app-page-title">
            {t("backupData.nav", { defaultValue: "Backup & data" })}
          </h1>
          <p className="app-page-about">
            {t("backupData.subtitle", {
              defaultValue: "Back up, export, reset or try demo data.",
            })}
          </p>
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(next) =>
          setSearchParams({ tab: next }, { replace: true })
        }
      >
        <TabsList
          aria-label={t("backupData.tabsLabel", {
            defaultValue: "Backup and data sections",
          })}
          className="mb-4 h-auto w-full flex-wrap justify-start sm:w-auto"
        >
          <TabsTrigger value="automatic" className="touch-target">
            {t("backupData.tabs.automatic", { defaultValue: "Automatic" })}
          </TabsTrigger>
          <TabsTrigger value="manual" className="touch-target">
            {t("backupData.tabs.manual", { defaultValue: "Manual" })}
          </TabsTrigger>
          <TabsTrigger value="reset" className="touch-target">
            {t("backupData.tabs.reset", { defaultValue: "Reset & demo" })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="automatic" className="space-y-4">
          <ScheduledBackups />
          <SafetyBackups />
        </TabsContent>

        <TabsContent value="manual" className="space-y-4">
          <ThemedCard>
            <ThemedCardHeader>
              <ThemedCardTitle
                as="h2"
                className="flex items-center gap-2 text-blue-900 dark:text-blue-100"
              >
                {t("dataManagement.manual.title", {
                  defaultValue: "Manual backup & restore",
                })}
              </ThemedCardTitle>
            </ThemedCardHeader>
            <ThemedCardContent className="space-y-4">
              <Alert variant="warning">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>
                  {t("dataManagement.manual.importantTitle", {
                    defaultValue: "Important",
                  })}
                </AlertTitle>
                <AlertDescription>
                  {Capacitor.isNativePlatform()
                    ? t("backupFirst.keepSafePhone", {
                        defaultValue:
                          "Deleting the app deletes your records. Export backups regularly.",
                      })
                    : isElectron()
                      ? t("backupFirst.keepSafeDesktop", {
                          defaultValue:
                            "Your records are only on this computer. Export backups regularly.",
                        })
                      : t("dataManagement.manual.importantBody", {
                          defaultValue:
                            "Clearing your browser data deletes your records. Export backups regularly.",
                        })}
                </AlertDescription>
              </Alert>

              {/* Two columns on a phone (one button per row left 40% of every row
              empty); one row from 640px. Import takes the second row whole. */}
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                <Button
                  onClick={handleExportPlain}
                  variant="outline"
                  className="h-auto min-h-11 whitespace-normal px-3 sm:h-10 sm:min-h-0 sm:px-4"
                >
                  <Download className="mr-2 h-4 w-4 shrink-0" />
                  {t("dataManagement.manual.exportBackup", {
                    defaultValue: "Export backup",
                  })}
                </Button>
                <Button
                  onClick={() => setIsExportPasswordOpen(true)}
                  variant="outline"
                  className="h-auto min-h-11 whitespace-normal px-3 sm:h-10 sm:min-h-0 sm:px-4"
                >
                  <FileLock className="mr-2 h-4 w-4 shrink-0" />
                  {t("dataManagement.manual.exportEncrypted", {
                    defaultValue: "Export encrypted",
                  })}
                </Button>

                <div
                  className="mx-2 hidden h-8 w-px bg-border sm:block"
                  aria-hidden="true"
                ></div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept={backupFileAccept() || undefined}
                />
                <Button
                  onClick={handleImportClick}
                  variant="outline"
                  className="col-span-2 h-auto min-h-11 whitespace-normal px-3 sm:col-span-1 sm:h-10 sm:min-h-0 sm:px-4"
                >
                  <Upload className="mr-2 h-4 w-4 shrink-0" />
                  {t("dataManagement.manual.importBackup", {
                    defaultValue: "Import backup",
                  })}
                </Button>
              </div>
              <AttachmentStorageNote />
            </ThemedCardContent>
          </ThemedCard>
        </TabsContent>

        <TabsContent value="reset">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Reset Data Card */}
            <ThemedCard>
              <ThemedCardHeader>
                <ThemedCardTitle
                  as="h2"
                  className="text-red-600 dark:text-red-400"
                >
                  {t("dataManagement.reset.title", {
                    defaultValue: "Reset all data",
                  })}
                </ThemedCardTitle>
                <ThemedCardDescription>
                  {t("dataManagement.reset.description", {
                    defaultValue:
                      "Permanently delete all transaction, payee, and account records.",
                  })}
                </ThemedCardDescription>
              </ThemedCardHeader>
              <ThemedCardContent>
                <Button
                  variant="destructive"
                  onClick={() => setIsResetConfirmOpen(true)}
                >
                  <DatabaseZap className="mr-2 h-4 w-4" />
                  {t("dataManagement.reset.title", {
                    defaultValue: "Reset all data",
                  })}
                </Button>
              </ThemedCardContent>
            </ThemedCard>

            {/* Generate Demo Data Card */}
            <ThemedCard>
              <ThemedCardHeader>
                <ThemedCardTitle
                  as="h2"
                  className="text-indigo-600 dark:text-indigo-400"
                >
                  {t("dataManagement.demo.title", {
                    defaultValue: "Generate demo data",
                  })}
                </ThemedCardTitle>
                <ThemedCardDescription>
                  {t("dataManagement.demo.description", {
                    defaultValue:
                      "Generate diverse demo transactions. This will clear existing data first.",
                  })}
                </ThemedCardDescription>
              </ThemedCardHeader>
              <ThemedCardContent>
                <Button onClick={() => setIsGenerateConfirmOpen(true)}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {t("dataManagement.demo.button", {
                    defaultValue: "Generate data",
                  })}
                </Button>
              </ThemedCardContent>
            </ThemedCard>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <ResetDataDialog
        isOpen={isResetConfirmOpen}
        onOpenChange={setIsResetConfirmOpen}
        onConfirm={(keep) => void handleResetData(keep)}
        onSaveBackup={() => void handleExportPlain()}
      />

      <ConfirmationDialog
        isOpen={isGenerateConfirmOpen}
        onOpenChange={setIsGenerateConfirmOpen}
        onConfirm={handleGenerateDemoData}
        title={t("dataManagement.demo.confirmTitle", {
          defaultValue: "Generate new demo data?",
        })}
        description={t("backupFirst.demoWarning", {
          defaultValue:
            "Replaces all your data (ledgers, transactions, budgets) with demo data. A backup is saved first.",
        })}
        confirmText={t("dataManagement.demo.confirmButton", {
          defaultValue: "Generate",
        })}
      />
      {continueWithoutCopyDialog}
      {backupFirstDialog}
      <PasswordDialog
        isOpen={isExportPasswordOpen}
        onOpenChange={setIsExportPasswordOpen}
        onConfirm={handleExportEncryptedParams}
        title={t("dataManagement.encrypt.title", {
          defaultValue: "Encrypt backup",
        })}
        description={t("dataManagement.encrypt.description", {
          defaultValue:
            "Enter a password to encrypt your backup file. You will need this password to restore your data.",
        })}
        confirmText={t("dataManagement.encrypt.confirm", {
          defaultValue: "Encrypt & download",
        })}
      />

      {backupImportDialogs}
    </div>
  );
};

export default DataManagementPage;
