import {
  LockedPdfError,
  forgetPdfPasswords,
  passwordFor,
} from "@/utils/attachments/pdfPassword";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDataProvider } from "@/context/DataProviderContext";
import { useRefreshAttachments } from "@/hooks/useAttachments";
import type { Transaction } from "@/types/dataProvider";
import {
  AttachmentTooLargeError,
  convertAttachment,
} from "@/utils/attachments/convertAttachment";
import { formatBytes } from "@/utils/attachments/formatBytes";
import { requestPersistentStorage } from "@/utils/attachments/storageQuota";
import { showError, showSuccess } from "@/utils/toast";

/**
 * Attaches a dropped file to a transaction. The bill's amount is never
 * compared with the transaction's (a group lunch or a part payment is fine).
 * A transaction that already has a bill asks before replacing it.
 */
export const useDropAttachment = (attachedIds: Set<string>) => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const refresh = useRefreshAttachments();
  const [pending, setPending] = useState<{
    transaction: Transaction;
    file: File;
  } | null>(null);

  const attach = useCallback(
    async (transaction: Transaction, file: File) => {
      try {
        const password = await passwordFor(file);
        forgetPdfPasswords();
        const converted = await convertAttachment(file, password);
        await dataProvider.saveAttachment({
          ...converted,
          transaction_id: transaction.id,
        });
        void requestPersistentStorage();
        await refresh();
        showSuccess(
          t("attachments.dropped", {
            name: transaction.vendor,
            defaultValue: "Bill attached to {{name}}.",
          }),
        );
      } catch (problem) {
        if (problem instanceof LockedPdfError) return;
        showError(
          problem instanceof AttachmentTooLargeError
            ? t("attachments.errors.tooLarge", {
                size: formatBytes(problem.sizeBytes, i18n.language),
                defaultValue:
                  "This file is {{size}}. Files up to 25 MB can be attached.",
              })
            : t("attachments.errors.unreadable", {
                defaultValue:
                  "This file could not be read. Attach a photo (JPEG, PNG, HEIC, WebP) or a PDF.",
              }),
        );
      }
    },
    [dataProvider, refresh, t, i18n.language],
  );

  const dropFile = useCallback(
    (transaction: Transaction, file: File) => {
      if (attachedIds.has(transaction.id)) setPending({ transaction, file });
      else void attach(transaction, file);
    },
    [attachedIds, attach],
  );

  const confirmDialog = (
    <AlertDialog
      open={Boolean(pending)}
      onOpenChange={(open) => !open && setPending(null)}
    >
      <AlertDialogContent aria-describedby={undefined}>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            {t("attachments.replaceConfirm", {
              name: pending?.transaction.vendor ?? "",
              defaultValue: "Replace the bill on {{name}}?",
            })}
          </AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t("common.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (pending) void attach(pending.transaction, pending.file);
              setPending(null);
            }}
          >
            {t("attachments.replace", { defaultValue: "Replace" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { dropFile, confirmDialog };
};
