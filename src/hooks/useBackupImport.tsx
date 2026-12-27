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
import { useBackupBeforeReplace } from "@/hooks/useBackupBeforeReplace";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { importBackup, readBackup } from "@/utils/backupUtils";
import { SafetyBackupFailedError } from "@/utils/safetyBackup";
import { continuitySync } from "@/utils/continuitySync";
import { tidyUpMessage } from "@/utils/tidyUpMessage";
import { showError, showSuccess } from "@/utils/toast";

type Waiting = Extract<
  Awaited<ReturnType<typeof readBackup>>,
  { type: "ready" }
>;

/** Transactions the import takes: those whose ledger is in the file too. */
const transactionsIn = (data: unknown) => {
  const { ledgers, transactions } = data as {
    ledgers?: { id?: string }[];
    transactions?: { ledger_id?: string; user_id?: string }[];
  };
  if (!Array.isArray(transactions)) return 0;
  if (!Array.isArray(ledgers)) return transactions.length;
  const ids = new Set(ledgers.map((ledger) => ledger.id));
  return transactions.filter((each) => ids.has(each.ledger_id || each.user_id))
    .length;
};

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
  const { backUpFirst, backupFirstDialog } = useBackupBeforeReplace();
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
        // Tell sync at once. Left to find out by itself, it met the imported
        // books later and asked about "changes on two devices".
        if (choices.reset) continuitySync.booksReplaced();
        else continuitySync.notifyChange();
        const notices = [
          t("importOptions.doneCounts", {
            ledgers: backup.ledgerCount,
            transactions: transactionsIn(backup.data),
            defaultValue:
              "Import complete. Ledgers: {{ledgers}}. Transactions: {{transactions}}.",
          }),
        ];
        if (choices.removeUnused && !tidyFailed) {
          const message = tidyUpMessage(t, tidied);
          if (message) notices.push(message);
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
            const start = () => run(waiting, choices);
            // Adding ledgers replaces nothing, so it needs no file.
            void (choices.reset ? backUpFirst(start) : start());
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
      {backupFirstDialog}
    </>
  );

  return { importFile, backupImportDialogs };
};
