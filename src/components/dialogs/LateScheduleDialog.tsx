import { parseISO } from "date-fns";
import { useTranslation } from "react-i18next";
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
import { formatDisplayDate } from "@/utils/dateFormat";

/**
 * Asked when a new schedule starts before today: record the payments it already
 * missed, or only schedule the coming ones. Never decided silently, because the
 * person may have entered those payments by hand.
 */
export const LateScheduleDialog = ({
  late,
  onClose,
  onChoose,
}: {
  /** Days as "yyyy-MM-dd". */
  late: { missed: string[]; next: string | null } | null;
  onClose: () => void;
  onChoose: (record: boolean) => void;
}) => {
  const { t, i18n } = useTranslation();
  const day = (value?: string | null) =>
    value ? formatDisplayDate(parseISO(value), i18n.language) : "";
  const missed = late?.missed ?? [];

  return (
    <AlertDialog open={!!late} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {missed.length > 1
              ? t("scheduled.late.titleMany", {
                  total: missed.length,
                  defaultValue: "Also record the {{total}} missed payments?",
                })
              : t("scheduled.late.titleOne", {
                  date: day(missed[0]),
                  defaultValue: "Also record the payment of {{date}}?",
                })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {missed.length > 1 && (
              <>
                {t("scheduled.late.range", {
                  first: day(missed[0]),
                  last: day(missed.at(-1)),
                  defaultValue: "From {{first}} to {{last}}.",
                })}{" "}
              </>
            )}
            {t("scheduled.late.next", {
              date: day(late?.next),
              defaultValue: "The schedule carries on from {{date}}.",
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
            onClick={() => onChoose(false)}
          >
            {t("scheduled.late.scheduleOnly", {
              defaultValue: "Only schedule",
            })}
          </Button>
          <Button
            className="h-auto min-h-10 whitespace-normal"
            onClick={() => onChoose(true)}
          >
            {t("scheduled.late.record", {
              defaultValue: "Record and schedule",
            })}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
