import { useTranslation } from "react-i18next";
import { Paperclip } from "lucide-react";
import { useLedger } from "@/contexts/LedgerContext";
import { useAttachmentStorage } from "@/hooks/useAttachments";
import { formatBytes } from "@/utils/attachments/formatBytes";
import { InfoTip } from "@/components/attachments/InfoTip";
import { useQuery } from "@tanstack/react-query";
import { isStorageNearlyFull } from "@/utils/attachments/storageQuota";

/** Settings → Your data: how much space this ledger's attached bills use. */
export const AttachmentStorageNote = () => {
  const { t, i18n } = useTranslation();
  const { activeLedger } = useLedger();
  const { data } = useAttachmentStorage(activeLedger?.id);
  const { data: nearlyFull } = useQuery({
    queryKey: ["storage-nearly-full", data?.size_bytes],
    queryFn: isStorageNearlyFull,
    enabled: Boolean(data?.count),
  });
  if (!data || data.count === 0) return null;
  return (
    <div className="space-y-1">
      <p
        className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
        data-testid="attachment-storage"
      >
        <Paperclip className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">
          {t("attachments.storage", {
            count: data.count,
            size: formatBytes(data.size_bytes, i18n.language),
            defaultValue:
              "Attached bills: {{count}} files, {{size}} on this device.",
          })}{" "}
          <InfoTip
            label={t("attachments.storageInfoLabel", {
              defaultValue: "About attached bills",
            })}
            text={t("attachments.storageInfo", {
              defaultValue:
                "Bills are copies kept in the app on this device. Deleting a transaction deletes its bill. If you sync, its file leaves the sync folder after 30 days.",
            })}
          />
        </span>
      </p>
      {nearlyFull && (
        <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
          {t("attachments.storageNearlyFull", {
            defaultValue:
              "Storage on this device is nearly full. Save a backup, and remove bills you no longer need.",
          })}
        </p>
      )}
    </div>
  );
};
