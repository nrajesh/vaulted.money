import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CreditCard } from "lucide-react";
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
import { formatDisplayDate } from "@/utils/dateFormat";
import { paymentAmount, type WaitingPayment } from "@/utils/paymentInbox";

interface Props {
  payments: WaitingPayment[];
  onReview: (payment: WaitingPayment) => void;
  onDiscard: (id: string) => void;
  /** Shows notes taken for one payment as payments of their own. */
  onSplit: (payment: WaitingPayment) => void;
}

/** Written like every amount in the app; unreadable text stays as typed. */
const shownAmount = (payment: WaitingPayment) => {
  const value = paymentAmount(payment);
  return value > 0
    ? new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        // The shortcut names no currency, and a dinar has three.
        maximumFractionDigits: 3,
      }).format(value)
    : payment.amount;
};

/** Noted payments not yet in the ledger, set apart at the top of Transactions. */
export const PaymentInboxTray = ({
  payments,
  onReview,
  onDiscard,
  onSplit,
}: Props) => {
  const { t, i18n } = useTranslation();
  const [discarding, setDiscarding] = useState<WaitingPayment[]>([]);
  if (payments.length === 0) return null;
  const discard = t("paymentInbox.discard", { defaultValue: "Discard" });
  const discardAll = t("paymentInbox.discardAll", {
    defaultValue: "Discard all",
  });
  const several = discarding.length > 1;

  return (
    <section className="mt-3 rounded-lg border-2 border-dashed border-amber-600 p-3 dark:border-amber-400">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <CreditCard className="h-4 w-4 shrink-0" aria-hidden />
          {t("paymentInbox.title", {
            count: payments.length,
            defaultValue: "Payments to check: {{count}}",
          })}
        </h2>
        {payments.length > 1 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDiscarding(payments)}
          >
            {discardAll}
          </Button>
        )}
      </div>
      <ul className="mt-2 divide-y">
        {payments.map((payment) => (
          <li
            key={payment.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <div className="min-w-0 flex-1 break-words">
              <div className="font-medium">
                {payment.payee}{" "}
                <span className="whitespace-nowrap tabular-nums">
                  {shownAmount(payment)}
                </span>
                {payment.income && (
                  <span className="ml-2 text-sm text-emerald-700 dark:text-emerald-400">
                    {t("paymentInbox.income", { defaultValue: "Income" })}
                  </span>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {[
                  formatDisplayDate(new Date(payment.date), i18n.language),
                  payment.card,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              {payment.repeats && (
                <div className="text-sm text-muted-foreground">
                  {t("paymentInbox.repeats", {
                    count: payment.repeats.length + 1,
                    defaultValue: "Noted {{count}} times, shown once",
                  })}{" "}
                  <button
                    type="button"
                    className="touch-target font-medium text-foreground underline underline-offset-2"
                    onClick={() => onSplit(payment)}
                  >
                    {t("paymentInbox.split", {
                      count: payment.repeats.length + 1,
                      defaultValue: "I paid {{count}} times",
                    })}
                  </button>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onReview(payment)}>
                {t("paymentInbox.review", { defaultValue: "Review" })}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDiscarding([payment])}
              >
                {discard}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <AlertDialog
        open={discarding.length > 0}
        onOpenChange={(open) => !open && setDiscarding([])}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {several
                ? t("paymentInbox.discardAllTitle", {
                    defaultValue: "Discard all waiting payments?",
                  })
                : t("paymentInbox.discardTitle", {
                    defaultValue: "Discard this payment?",
                  })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {several
                ? t("paymentInbox.discardAllHint", {
                    defaultValue:
                      "None of them will be added to your transactions.",
                  })
                : t("paymentInbox.discardHint", {
                    defaultValue: "It will not be added to your transactions.",
                  })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => discarding.forEach((p) => onDiscard(p.id))}
            >
              {several ? discardAll : discard}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
