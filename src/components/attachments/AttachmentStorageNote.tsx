import { useTranslation } from "react-i18next";
import { Paperclip } from "lucide-react";
import { useLedger } from "@/contexts/LedgerContext";
import { useAttachmentStorage } from "@/hooks/useAttachments";
import { formatBytes } from "@/utils/attachments/formatBytes";
import { InfoTip } from "@/components/attachments/InfoTip";

/** Settings → Your data: how much space this ledger's attached bills use. */
export const AttachmentStorageNote = () => {
  const { t, i18n } = useTranslation();
  const { activeLedger } = useLedger();
  const { data } = useAttachmentStorage(activeLedger?.id);
  if (!data || data.count === 0) return null;
  return (
    <p
      className="flex flex-wrap items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
      data-testid="attachment-storage"
    >
      <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t("attachments.storage", {
        count: data.count,
        size: formatBytes(data.size_bytes, i18n.language),
        defaultValue:
          "Attached bills: {{count}} files, {{size}} on this device.",
      })}
      <InfoTip
        label={t("attachments.storageInfoLabel", {
          defaultValue: "About attached bills",
        })}
        text={t("attachments.storageInfo", {
          defaultValue:
            "Bills are copies kept in the app on this device. Deleting a transaction deletes its bill.",
        })}
      />
    </p>
  );
};
