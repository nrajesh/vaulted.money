import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Download, FileWarning, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDataProvider } from "@/context/DataProviderContext";
import { ATTACHMENTS_QUERY_KEY } from "@/hooks/useAttachments";
import { formatBytes } from "@/utils/attachments/formatBytes";
import { saveAttachmentFile } from "@/utils/attachments/saveAttachmentFile";
import { PdfPages } from "./PdfPages";

/**
 * Shows a transaction's attached bill, view only. Images as <img>, PDFs drawn
 * by pdf.js. A missing or unreadable file shows a quiet message; nothing else
 * about the transaction is affected.
 */
export const AttachmentViewerDialog = ({
  transactionId,
  payee,
  onOpenChange,
}: {
  /** Open while set. */
  transactionId: string | null;
  payee: string;
  onOpenChange: (open: boolean) => void;
}) => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const [failed, setFailed] = useState(false);

  const { data: attachment, isLoading } = useQuery({
    queryKey: [ATTACHMENTS_QUERY_KEY, "file", transactionId],
    queryFn: async () =>
      (await dataProvider.getAttachment(transactionId!)) ?? null,
    enabled: Boolean(transactionId),
    gcTime: 0,
  });

  useEffect(() => setFailed(false), [transactionId]);

  const imageUrl = useMemo(() => {
    if (!attachment || attachment.mime_type === "application/pdf") return null;
    return URL.createObjectURL(
      new Blob([attachment.data], { type: attachment.mime_type }),
    );
  }, [attachment]);
  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );

  const markFailed = useCallback(() => setFailed(true), []);
  const title = t("attachments.viewerTitle", {
    name: payee,
    defaultValue: "Bill: {{name}}",
  });

  const download = async () => {
    if (!attachment) return;
    await saveAttachmentFile(
      attachment.file_name,
      attachment.data,
      attachment.mime_type,
      t("attachments.savedToDocuments", {
        name: attachment.file_name,
        defaultValue: "Saved to Documents: {{name}}",
      }),
    );
  };

  const missing = !isLoading && (!attachment || failed);

  return (
    <Dialog open={Boolean(transactionId)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-3 sm:w-full">
        <DialogHeader>
          <DialogTitle className="break-words">{title}</DialogTitle>
          <DialogDescription className="break-words">
            {attachment
              ? `${attachment.file_name} · ${formatBytes(attachment.size_bytes, i18n.language)}`
              : t("attachments.viewOnly", {
                  defaultValue: "View only. The bill is stored on this device.",
                })}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-auto rounded-md bg-muted p-2">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("attachments.loading", { defaultValue: "Opening the bill…" })}
            </div>
          )}
          {missing && (
            <div
              role="status"
              className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center text-sm text-muted-foreground"
            >
              <FileWarning className="h-6 w-6" aria-hidden="true" />
              {t("attachments.notAvailable", {
                defaultValue:
                  "This file is not available. The transaction is not affected.",
              })}
            </div>
          )}
          {!missing && imageUrl && (
            <img
              src={imageUrl}
              alt={title}
              onError={markFailed}
              className="mx-auto block h-auto max-w-full rounded bg-white"
            />
          )}
          {!missing && attachment?.mime_type === "application/pdf" && (
            <PdfPages
              data={attachment.data}
              label={title}
              onError={markFailed}
            />
          )}
        </div>

        {attachment && !failed && (
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={download}
              className="h-auto min-h-10 whitespace-normal"
            >
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("attachments.download", { defaultValue: "Download" })}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
