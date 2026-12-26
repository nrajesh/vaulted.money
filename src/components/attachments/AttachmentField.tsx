import {
  LockedPdfError,
  forgetPdfPasswords,
  passwordFor,
} from "@/utils/attachments/pdfPassword";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { AttachmentInfo } from "@/types/dataProvider";
import {
  AttachmentTooLargeError,
  convertAttachment,
  type ConvertedAttachment,
} from "@/utils/attachments/convertAttachment";
import { formatBytes } from "@/utils/attachments/formatBytes";
import { InfoTip } from "./InfoTip";

/** What saving the transaction should do with its attachment. */
export type AttachmentChange =
  | { kind: "keep" }
  | { kind: "set"; file: ConvertedAttachment }
  | { kind: "remove" };

const ACCEPT = "image/*,application/pdf,.pdf,.heic,.heif";

/**
 * "Attach file" / "Replace" / "Remove" in the transaction dialog. The file is
 * converted as soon as it is picked (so a problem shows at once) and stored
 * when the transaction is saved.
 */
export const AttachmentField = ({
  existing,
  change,
  onChange,
}: {
  existing: AttachmentInfo | null | undefined;
  change: AttachmentChange;
  onChange: (change: AttachmentChange) => void;
}) => {
  const { t, i18n } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const shown =
    change.kind === "set"
      ? change.file
      : change.kind === "keep"
        ? existing
        : null;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setConverting(true);
    try {
      const password = await passwordFor(file);
      forgetPdfPasswords();
      onChange({
        kind: "set",
        file: await convertAttachment(file, password),
      });
    } catch (problem) {
      if (problem instanceof LockedPdfError) return;
      setError(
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
    } finally {
      setConverting(false);
      if (input.current) input.current.value = "";
    }
  };

  const label = t("attachments.fieldLabel", { defaultValue: "Bill" });

  return (
    <div className="col-span-2 space-y-2" data-testid="attachment-field">
      <div className="flex items-center gap-1 text-sm font-medium">
        {label}
        <InfoTip
          label={t("attachments.fieldInfoLabel", {
            defaultValue: "About attaching a bill",
          })}
          text={`${t("attachments.fieldInfo", {
            defaultValue:
              "A clip appears on the transaction. Tap it to view the bill. Deleting the transaction deletes the bill; duplicating it does not copy the bill.",
          })} ${t("attachments.dropTip", {
            defaultValue: "Tip: drop a file on a transaction to attach it.",
          })}`}
        />
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="attachment-input"
        onChange={(event) => pick(event.target.files?.[0])}
      />
      {shown ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-input p-2">
          <Paperclip
            className="h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-[10rem] flex-1 text-sm [overflow-wrap:anywhere]">
            {shown.file_name}{" "}
            <span className="whitespace-nowrap text-muted-foreground">
              · {formatBytes(shown.size_bytes, i18n.language)}
            </span>
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={converting}
              onClick={() => input.current?.click()}
            >
              {converting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("attachments.replace", { defaultValue: "Replace" })}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={converting}
              onClick={() => setConfirmRemove(true)}
            >
              <X className="mr-1 h-4 w-4" aria-hidden="true" />
              {t("attachments.remove", { defaultValue: "Remove" })}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-10 whitespace-normal"
          disabled={converting}
          onClick={() => input.current?.click()}
        >
          {converting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Paperclip className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {converting
            ? t("attachments.preparing", { defaultValue: "Preparing file…" })
            : t("attachments.attach", { defaultValue: "Attach file" })}
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {t("attachments.fieldHelp", {
            defaultValue:
              "A photo or PDF of the bill, up to 25 MB. Photos are made smaller; the copy stays on this device.",
          })}
        </p>
      )}

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent aria-describedby={undefined}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("attachments.removeConfirmShort", {
                defaultValue: "Remove the bill? The transaction stays.",
              })}
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => onChange({ kind: "remove" })}>
              {t("attachments.remove", { defaultValue: "Remove" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
