import { Paperclip } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/**
 * The clip shown on a transaction that has a bill attached. Opens the viewer.
 * A real button with its own tap area; clicks never reach the row or card.
 */
export const AttachmentButton = ({
  payee,
  onOpen,
  className,
}: {
  payee: string;
  onOpen: () => void;
  className?: string;
}) => {
  const { t } = useTranslation();
  const label = t("attachments.viewFor", {
    name: payee,
    defaultValue: "View attached bill: {{name}}",
  });
  return (
    <button
      type="button"
      aria-label={label}
      title={t("attachments.view", { defaultValue: "View attached bill" })}
      data-testid="attachment-button"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className={cn(
        "touch-target inline-flex shrink-0 items-center justify-center rounded-full p-1 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
        className,
      )}
    >
      <Paperclip className="h-4 w-4" aria-hidden="true" />
    </button>
  );
};
