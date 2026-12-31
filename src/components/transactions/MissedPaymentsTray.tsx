import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCurrency } from "@/contexts/CurrencyContext";
import { formatDisplayDate } from "@/utils/dateFormat";
import type { MissedPayment } from "@/utils/missedPayments";
import { showError } from "@/utils/toast";

/** A daily schedule can miss many; the newest say enough at first. */
const FIRST_SHOWN = 5;

interface Props {
  payments: MissedPayment[];
  /** Records the payments on the day they were due, or leaves them out. */
  onAnswer(payments: MissedPayment[], add: boolean): Promise<void>;
}

/**
 * Scheduled payments that came due while the app was closed, asked about at
 * the top of Transactions in the look of "Payments to check".
 */
export const MissedPaymentsTray = ({ payments, onAnswer }: Props) => {
  const { t, i18n } = useTranslation();
  const { formatCurrency } = useCurrency();
  const [skipping, setSkipping] = useState<MissedPayment[]>([]);
  const [showsAll, setShowsAll] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  if (payments.length === 0) return null;

  const answer = async (answered: MissedPayment[], add: boolean) => {
    setIsSaving(true);
    try {
      await onAnswer(answered, add);
    } catch (error) {
      console.error("Missed payments could not be saved", error);
      showError(
        t("scheduled.missed.failed", {
          defaultValue: "Nothing was changed. Please try again.",
        }),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const add = t("scheduled.missed.add", { defaultValue: "Add" });
  const skip = t("scheduled.missed.skip", { defaultValue: "Skip" });
  const skipAll = t("scheduled.missed.skipAll", { defaultValue: "Skip all" });
  const several = skipping.length > 1;
  const shown = showsAll ? payments : payments.slice(0, FIRST_SHOWN);

  return (
    <section
      aria-labelledby="missed-payments-title"
      className="mt-3 rounded-lg border-2 border-dashed border-amber-600 p-3 dark:border-amber-400"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="missed-payments-title"
          className="flex items-center gap-2 font-semibold"
        >
          <CalendarClock className="h-4 w-4 shrink-0" aria-hidden />
          {t("scheduled.missed.title", {
            count: payments.length,
            defaultValue: "Missed payments: {{count}}",
          })}
        </h2>
        {payments.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={isSaving}
              onClick={() => void answer(payments, true)}
            >
              {t("scheduled.missed.addAll", { defaultValue: "Add all" })}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={() => setSkipping(payments)}
            >
              {skipAll}
            </Button>
          </div>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("scheduled.missed.about", {
          defaultValue:
            "These were due while the app was closed. Did they happen?",
        })}
      </p>
      <ul className="mt-2 divide-y">
        {shown.map((payment) => {
          const { schedule, day } = payment;
          const named = `${schedule.vendor}, ${formatDisplayDate(`${day}T12:00:00`, i18n.language)}`;
          return (
            <li
              key={`${schedule.id} ${day}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <div className="min-w-0 flex-1 break-words">
                <div className="font-medium">
                  {schedule.vendor}{" "}
                  <span className="whitespace-nowrap tabular-nums">
                    {formatCurrency(schedule.amount, schedule.currency)}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {t("scheduled.missed.due", {
                    date: formatDisplayDate(`${day}T12:00:00`, i18n.language),
                    defaultValue: "Due {{date}}",
                  })}
                  {" · "}
                  {schedule.account}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={isSaving}
                  aria-label={`${add}: ${named}`}
                  onClick={() => void answer([payment], true)}
                >
                  {add}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isSaving}
                  aria-label={`${skip}: ${named}`}
                  onClick={() => setSkipping([payment])}
                >
                  {skip}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length < payments.length && (
        <Button size="sm" variant="ghost" onClick={() => setShowsAll(true)}>
          {t("scheduled.missed.showAll", {
            count: payments.length,
            defaultValue: "Show all {{count}}",
          })}
        </Button>
      )}
      <AlertDialog
        open={skipping.length > 0}
        onOpenChange={(open) => !open && setSkipping([])}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {several
                ? t("scheduled.missed.skipAllTitle", {
                    defaultValue: "Skip all missed payments?",
                  })
                : t("scheduled.missed.skipTitle", {
                    defaultValue: "Skip this payment?",
                  })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {several
                ? t("scheduled.missed.skipAllHint", {
                    defaultValue:
                      "None of them will be added to your transactions. The next ones stay scheduled.",
                  })
                : t("scheduled.missed.skipHint", {
                    defaultValue:
                      "It will not be added to your transactions. The next one stays scheduled.",
                  })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => void answer(skipping, false)}>
              {several ? skipAll : skip}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
