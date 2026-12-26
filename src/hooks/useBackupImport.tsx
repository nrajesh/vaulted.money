import * as React from "react";
import { useTranslation } from "react-i18next";
import { useDataProvider } from "@/context/DataProviderContext";
import {
  ImportBackupDialog,
  type BackupImportChoices,
} from "@/components/dialogs/ImportBackupDialog";
import PasswordDialog from "@/components/dialogs/PasswordDialog";
import { useSafetyBackupWarning } from "@/hooks/useSafetyBackupWarning";
import { CURRENCIES_CHANGED_EVENT } from "@/api/currencySettings";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { importBackup, readBackup } from "@/utils/backupUtils";
import { SafetyBackupFailedError } from "@/utils/safetyBackup";
import { tidyUpMessage } from "@/utils/tidyUpMessage";
import { showError, showSuccess } from "@/utils/toast";

type Waiting = Extract<
  Awaited<ReturnType<typeof readBackup>>,
  { type: "ready" }
>;

/**
 * Importing a backup file, shared by the ledgers screen and the Data page:
 * password if the file is encrypted, one window of choices, then the import.
 * Render `backupImportDialogs` once on the screen.
 */
export const useBackupImport = (
  onImported: (reset: boolean, notices: string[]) => void | Promise<unknown>,
) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const warnSafetyCopy = useSafetyBackupWarning();
  const { runRequired, continueWithoutCopyDialog } = useContinueWithoutCopy();
  const [encrypted, setEncrypted] = React.useState<string | Uint8Array | null>(
    null,
  );
  const [waiting, setWaiting] = React.useState<Waiting | null>(null);

  const fail = (message: string) =>
    showError(
      t("importOptions.failed", {
        message,
        defaultValue: "Import failed: {{message}}",
      }),
    );

  const read = async (content: string | Uint8Array, password?: string) => {
    const result = await readBackup(content, password);
    if (result.type === "ready") setWaiting(result);
    else if (result.type === "encrypted") setEncrypted(content);
    else fail(result.message);
  };

  // Bytes, not text: a backup with attached bills is a zip.
  const importFile = async (file: File) =>
    read(new Uint8Array(await file.arrayBuffer()));

  // A large file takes a while: say so, and never run two at once.
  const running = React.useRef(false);
  const run = (backup: Waiting, choices: BackupImportChoices) =>
    runRequired(async (options) => {
      if (running.current) return;
      running.current = true;
      showSuccess(
        t("importOptions.running", { defaultValue: "Importing… please wait." }),
      );
      try {
        const { tidied, backedUp, tidyFailed, attachments, orphaned } =
          await importBackup(
            backup.data,
            dataProvider,
            { ...choices, ...options },
            {
              attachments: backup.attachments,
              notFound: backup.attachmentsNotFound,
            },
          );
        const notices = [
          t("importOptions.done", {
            defaultValue: "Data imported successfully!",
          }),
        ];
        if (choices.removeUnused && !tidyFailed) {
          notices.push(tidyUpMessage(t, tidied));
        }
        if (orphaned > 0) {
          notices.push(
            t("importOptions.orphaned", {
              count: orphaned,
              defaultValue:
                "Records left out because their ledger is not in the file: {{count}}.",
            }),
          );
        }
        // Missing bills never stop a restore; say how many, quietly.
        if (attachments.not_found > 0) {
          notices.push(
            t("attachments.restoreNotFound", {
              count: attachments.not_found,
              defaultValue: "{{count}} attached bills were not found.",
            }),
          );
        }
        notices.forEach((message) => showSuccess(message));
        if (tidyFailed) {
          showError(
            t("importOptions.tidyFailed", {
              defaultValue: "Imported, but the tidy-up failed.",
            }),
          );
        }
        warnSafetyCopy(backedUp);
        // The file may have brought currencies this device did not have.
        window.dispatchEvent(new CustomEvent(CURRENCIES_CHANGED_EVENT));
        await onImported(choices.reset, notices);
      } catch (error) {
        // Nothing changed yet: let the person decide about the missing copy.
        if (error instanceof SafetyBackupFailedError) throw error;
        fail(error instanceof Error ? error.message : String(error));
      } finally {
        running.current = false;
      }
    });

  const backupImportDialogs = (
    <>
      {waiting && (
        <ImportBackupDialog
          ledgerCount={waiting.ledgerCount}
          canReset={waiting.canReset}
          versionMismatch={waiting.versionMismatch}
          onCancel={() => setWaiting(null)}
          onImport={(choices) => {
            setWaiting(null);
            void run(waiting, choices);
          }}
        />
      )}
      <PasswordDialog
        isOpen={encrypted !== null}
        onOpenChange={(open) => {
          if (!open) setEncrypted(null);
        }}
        onConfirm={(password) => {
          if (encrypted) void read(encrypted, password);
        }}
        title={t("dataManagement.decrypt.title", {
          defaultValue: "Decrypt backup",
        })}
        description={t("dataManagement.decrypt.description", {
          defaultValue: "This file is encrypted. Enter its password.",
        })}
        confirmText={t("dataManagement.decrypt.confirm", {
          defaultValue: "Decrypt & import",
        })}
      />
      {continueWithoutCopyDialog}
    </>
  );

  return { importFile, backupImportDialogs };
};
