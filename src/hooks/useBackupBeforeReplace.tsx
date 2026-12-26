import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDataProvider } from "@/context/DataProviderContext";
import {
  canPickFolder,
  findBackupTarget,
  rememberBackupFolder,
  saveBackupFile,
} from "@/utils/backupBeforeReplace";
import { selectSyncDirectory } from "@/utils/fs-adapter";
import { showSuccess } from "@/utils/toast";

type Action = () => Promise<unknown> | unknown;

/** Browsers throw an AbortError, the phones' picker "pickDirectory canceled". */
const isCancelled = (error: unknown) => {
  const { name, message } = (error ?? {}) as Partial<Error>;
  return name === "AbortError" || /cancell?ed/i.test(message ?? "");
};

/**
 * `backUpFirst(action)` saves a full backup file, then runs the action. With
 * no folder chosen yet (or one that no longer works) it asks for one first,
 * and nothing is replaced until the person has answered. Render
 * `backupFirstDialog` once on the screen.
 */
export const useBackupBeforeReplace = () => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const [waiting, setWaiting] = React.useState<{ action: Action } | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const saved = () =>
    showSuccess(t("backupFirst.saved", { defaultValue: "Backup saved." }));

  const backUpFirst = async (action: Action) => {
    // Nothing to lose in an empty app.
    if ((await dataProvider.getLedgers()).length === 0) {
      await action();
      return;
    }
    let couldNotSave = false;
    try {
      const target = await findBackupTarget(dataProvider);
      if (target) {
        await saveBackupFile(dataProvider, target);
        saved();
        await action();
        return;
      }
    } catch (error) {
      console.error("Backup before replacing failed", error);
      couldNotSave = true;
    }
    setFailed(couldNotSave);
    setWaiting({ action });
  };

  const goOn = async () => {
    const action = waiting?.action;
    setWaiting(null);
    await action?.();
  };

  const chooseFolder = async () => {
    setBusy(true);
    try {
      const folder = await selectSyncDirectory();
      if (!folder) return;
      await saveBackupFile(dataProvider, { folder });
      saved();
      await rememberBackupFolder(folder).catch(() => undefined);
    } catch (error) {
      // Closing the folder window is not a failure: the question stays open.
      if (!isCancelled(error)) {
        console.error("Backup before replacing failed", error);
        setFailed(true);
      }
      return;
    } finally {
      setBusy(false);
    }
    await goOn();
  };

  const backupFirstDialog = (
    <Dialog
      open={waiting !== null}
      onOpenChange={(open) => !open && !busy && setWaiting(null)}
    >
      <DialogContent className="w-[calc(100%-1rem)] max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("backupFirst.title", { defaultValue: "Save a backup first" })}
          </DialogTitle>
          <DialogDescription>
            {canPickFolder()
              ? t("backupFirst.body", {
                  defaultValue:
                    "Choose a private folder: the file isn't encrypted. The app will use it next time too.",
                })
              : t("backupFirst.noFolders", {
                  defaultValue:
                    "This browser can't save to a folder. To keep your data, cancel and export it first.",
                })}
          </DialogDescription>
        </DialogHeader>
        {failed && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {t("backupFirst.failed", {
              defaultValue:
                "Couldn't save there. Nothing was changed. Try another folder.",
            })}
          </p>
        )}
        <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
          {canPickFolder() && (
            <Button
              className="h-auto min-h-11 whitespace-normal"
              disabled={busy}
              onClick={() => void chooseFolder()}
            >
              {t("backupFirst.choose", {
                defaultValue: "Choose folder",
              })}
            </Button>
          )}
          <Button
            variant="outline"
            className="h-auto min-h-11 whitespace-normal"
            disabled={busy}
            onClick={() => void goOn()}
          >
            {t("backupFirst.skip", {
              defaultValue: "Continue without backup",
            })}
          </Button>
          <Button
            variant="outline"
            className="h-auto min-h-11 whitespace-normal"
            disabled={busy}
            onClick={() => setWaiting(null)}
          >
            {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { backUpFirst, backupFirstDialog };
};
