import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSyncConfig } from "@/hooks/useSyncConfig";
import {
  useContinuitySyncStatus,
  useSyncPassphrase,
} from "@/hooks/useContinuitySync";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { continuitySync, type CopySummary } from "@/utils/continuitySync";
import { formatDisplayDate } from "@/utils/dateFormat";
import { useSafetyBackupWarning } from "@/hooks/useSafetyBackupWarning";
import {
  PULL_THRESHOLD,
  recordIdlePull,
  usePullToSync,
} from "@/hooks/usePullToSync";
import { showError, showInfo, showSuccess } from "@/utils/toast";
import LoadingSpinner from "./feedback/LoadingSpinner";

/**
 * Runs continuity sync for the whole app (see `src/utils/continuitySync.ts`):
 * once when the app opens, whenever it comes back to the front, and when it is
 * left, so changes reach the folder before the device sleeps. Screens only
 * report changes through `useContinuitySync().triggerExport`.
 */
export const ContinuitySyncManager = () => {
  const { t, i18n } = useTranslation();
  const { config, isReady, needsPermission, folderSyncSupported } =
    useSyncConfig();
  const passphrase = useSyncPassphrase();
  const dataProvider = useDataProvider();
  const { activeLedger, switchLedger } = useLedger();
  const queryClient = useQueryClient();
  const status = useContinuitySyncStatus();
  const warnSafetyCopy = useSafetyBackupWarning();

  // Read through refs so a ledger switch does not restart syncing.
  const activeLedgerId = useRef<string | undefined>(activeLedger?.id);
  const switchLedgerRef = useRef(switchLedger);
  const warnSafetyCopyRef = useRef(warnSafetyCopy);
  const updated = t("sync.updated", {
    defaultValue: "Updated with the changes from your sync folder.",
  });
  const updatedText = useRef(updated);
  useEffect(() => {
    activeLedgerId.current = activeLedger?.id;
    switchLedgerRef.current = switchLedger;
    warnSafetyCopyRef.current = warnSafetyCopy;
    updatedText.current = updated;
  });

  // Set when a sync replaced this device's books with another device's.
  const loadedFromFolder = useRef(false);
  const pulling = useRef(false);
  // True only while a sync started by pulling runs, so background syncs (app
  // opened, back to the front) never flash the indicator.
  const [pullSyncing, setPullSyncing] = useState(false);

  const enabled =
    isReady &&
    config.autoSyncEnabled &&
    Boolean(config.syncDirectoryHandle) &&
    !needsPermission;

  useEffect(() => {
    if (!isReady) {
      continuitySync.starting();
      return;
    }
    if (!enabled) {
      continuitySync.configure(null);
      return;
    }
    continuitySync.configure({
      dataProvider,
      folder: config.syncDirectoryHandle,
      passphrase,
      onLoaded: async () => {
        loadedFromFolder.current = true;
        // Stay in the ledger the person was using when it still exists.
        await queryClient.invalidateQueries();
        const ledgers = await dataProvider.getLedgers();
        const target =
          ledgers.find((ledger) => ledger.id === activeLedgerId.current) ??
          ledgers[0];
        if (target) await switchLedgerRef.current(target.id, target);
      },
      onReplaced: () => {
        // A pull says so itself; otherwise the books would change in silence.
        if (!pulling.current) showInfo(updatedText.current);
      },
      onSafetyCopyFailed: () => warnSafetyCopyRef.current(false),
    });
    void continuitySync.syncNow();

    const onVisibility = () => void continuitySync.syncNow();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [
    isReady,
    enabled,
    config.syncDirectoryHandle,
    passphrase,
    dataProvider,
    queryClient,
  ]);

  // Pull down from the top of a screen to sync now. It runs the same sync as
  // opening the app: this device's changes go to the folder and the other
  // device's changes come in. Backups are separate and keep their own schedule.
  const pullSync = useCallback(async () => {
    loadedFromFolder.current = false;
    pulling.current = true;
    setPullSyncing(true);
    try {
      await continuitySync.syncNow();
    } finally {
      pulling.current = false;
      setPullSyncing(false);
    }
    const after = continuitySync.getStatus();
    if (after.state === "conflict") return; // the dialog asks what to do
    if (after.state !== "idle") {
      showError(
        t("pullToSync.failed", { defaultValue: "Sync did not finish" }),
      );
      return;
    }
    showSuccess(
      loadedFromFolder.current
        ? t("pullToSync.updated", { defaultValue: "Data updated" })
        : t("pullToSync.upToDate", { defaultValue: "Already up to date" }),
    );
  }, [t]);
  // Pulls while sync is off: three within 20 seconds earn a hint, once.
  const idlePulls = useRef<number[]>([]);
  const onPull = useCallback(() => {
    if (enabled) {
      void pullSync();
      return;
    }
    const result = recordIdlePull(idlePulls.current, Date.now());
    idlePulls.current = result.recent;
    if (result.warn) {
      showInfo(
        folderSyncSupported
          ? t("pullToSync.setup", {
              defaultValue: "Turn on sync in Settings first",
            })
          : t("pullToSync.unsupported", {
              defaultValue: "Sync needs Chrome, Edge or the app",
            }),
      );
    }
  }, [enabled, folderSyncSupported, pullSync, t]);
  const pullDistance = usePullToSync({
    enabled: isReady,
    busy: status.state === "syncing" || status.state === "conflict",
    onPull,
  });
  const showPull = enabled && (pullDistance > 0 || pullSyncing);

  const describeCopy = ({ ledgers, transactions, savedAt }: CopySummary) => {
    const counts = t("sync.conflict.counts", {
      ledgers,
      transactions,
      defaultValue: "Ledgers: {{ledgers}}. Transactions: {{transactions}}.",
    });
    const saved = savedAt ? new Date(savedAt) : undefined;
    if (!saved || Number.isNaN(saved.getTime())) return counts;
    return `${counts} ${t("sync.conflict.saved", {
      date: formatDisplayDate(saved, i18n.language),
      time: saved.toLocaleTimeString(i18n.language, {
        hour: "2-digit",
        minute: "2-digit",
      }),
      defaultValue: "Saved {{date}}, {{time}}.",
    })}`;
  };

  if (status.state === "syncing" && status.loading) {
    return (
      <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <>
      {showPull && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-input bg-background px-3 py-1.5 text-sm shadow-md"
          style={{
            top: `calc(env(safe-area-inset-top, 0px) + ${Math.round(pullDistance / 3)}px + 0.5rem)`,
          }}
        >
          <RefreshCw
            className={`h-4 w-4 ${pullSyncing ? "animate-spin" : ""}`}
            style={{
              transform: `rotate(${Math.round((pullDistance / PULL_THRESHOLD) * 180)}deg)`,
            }}
            aria-hidden="true"
          />
          {!pullSyncing &&
            (pullDistance >= PULL_THRESHOLD
              ? t("pullToSync.release", { defaultValue: "Release to sync" })
              : t("pullToSync.pull", { defaultValue: "Pull to sync" }))}
        </div>
      )}
      <AlertDialog open={status.state === "conflict"}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("sync.conflict.title", {
                defaultValue: "Which copy do you want to keep?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  {status.state === "conflict" && status.firstSync
                    ? t("sync.conflict.firstSync", {
                        defaultValue:
                          "This device has not synced with this folder before, and the two hold different books.",
                      })
                    : t("sync.conflict.body", {
                        defaultValue:
                          "Your books changed on this device and on another one since they last synced, so the two copies differ.",
                      })}
                </p>
                {status.state === "conflict" && (
                  <dl className="grid gap-2 rounded-md border p-3 text-foreground">
                    <div>
                      <dt className="font-medium">
                        {t("sync.conflict.thisDevice", {
                          defaultValue: "This device",
                        })}
                      </dt>
                      <dd>{describeCopy(status.device)}</dd>
                    </div>
                    <div>
                      <dt className="font-medium">
                        {t("sync.conflict.otherDevice", {
                          defaultValue: "Other device (sync folder)",
                        })}
                      </dt>
                      <dd>{describeCopy(status.folder)}</dd>
                    </div>
                  </dl>
                )}
                <p>
                  {t("sync.conflict.keptAside", {
                    file:
                      status.state === "conflict" ? status.conflictFile : "",
                    defaultValue:
                      "The copy you do not choose is saved in your sync folder as {{file}}, so nothing is lost.",
                  })}
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => void continuitySync.resolveConflict("sync-folder")}
            >
              {t("sync.conflict.useFolder", {
                defaultValue: "Use the other device's copy",
              })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void continuitySync.resolveConflict("this-device")}
            >
              {t("sync.conflict.useDevice", {
                defaultValue: "Keep this device's copy",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
