import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface DeleteSeriesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Every entry is a date still to come: leaving it out is a skip. */
  upcoming: boolean;
  /** How many entries were chosen. */
  count?: number;
  /** The date it is about, already formatted, when there is one. */
  date?: string;
  onOnlyThis: () => void;
  onSeries: () => void;
}

/**
 * Asked when something that belongs to a schedule is deleted or skipped: only
 * this date, or the whole series. The API and the command line offer the same
 * two choices (scheduledTransactions.ts, cli/vaulted.mjs).
 */
export const DeleteSeriesDialog = ({
  isOpen,
  onClose,
  upcoming,
  count = 1,
  date,
  onOnlyThis,
  onSeries,
}: DeleteSeriesDialogProps) => {
  const { t } = useTranslation();
  const several = count > 1;
  const choose = (action: () => void) => () => {
    action();
    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("dialogs.series.title", {
              defaultValue: "This repeats on a schedule",
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {several
              ? t("dialogs.series.aboutSeveral", {
                  count,
                  defaultValue:
                    "Some of the {{count}} you chose repeat on a schedule. Remove only these, or delete their series too, so they never come back? Earlier transactions stay.",
                })
              : upcoming
                ? t("dialogs.series.aboutUpcoming", {
                    date,
                    defaultValue:
                      "Skip only {{date}}, or delete the whole series, so it never comes back? Transactions already made stay.",
                  })
                : t("dialogs.series.aboutPosted", {
                    defaultValue:
                      "Delete only this transaction, or the whole series with it, so it never comes back? Earlier transactions stay.",
                  })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
          <AlertDialogCancel className="h-auto whitespace-normal">
            {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <Button
            variant="outline"
            className="h-auto min-h-10 whitespace-normal"
            onClick={choose(onOnlyThis)}
          >
            {several
              ? t("dialogs.series.onlyThese", { defaultValue: "Only these" })
              : upcoming
                ? t("dialogs.series.skipDate", { defaultValue: "Skip date" })
                : t("dialogs.series.onlyThis", {
                    defaultValue: "Only this one",
                  })}
          </Button>
          <Button
            variant="destructive"
            className="h-auto min-h-10 whitespace-normal"
            onClick={choose(onSeries)}
          >
            {t("dialogs.series.deleteSeries", {
              defaultValue: "Delete series",
            })}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
