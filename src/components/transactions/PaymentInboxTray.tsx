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
import type { WaitingPayment } from "@/utils/paymentInbox";

interface Props {
  payments: WaitingPayment[];
  onReview: (payment: WaitingPayment) => void;
  onDiscard: (id: string) => void;
}

/** Card payments not yet in the ledger, set apart at the top of Transactions. */
export const PaymentInboxTray = ({ payments, onReview, onDiscard }: Props) => {
  const { t, i18n } = useTranslation();
  const [discarding, setDiscarding] = useState<WaitingPayment | null>(null);
  if (payments.length === 0) return null;
  const discard = t("paymentInbox.discard", { defaultValue: "Discard" });

  return (
    <section className="rounded-lg border-2 border-dashed border-amber-600 p-3 dark:border-amber-400">
      <h2 className="flex items-center gap-2 font-semibold">
        <CreditCard className="h-4 w-4 shrink-0" aria-hidden />
        {t("paymentInbox.title", {
          count: payments.length,
          defaultValue: "Card payments to check: {{count}}",
        })}
      </h2>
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
                  {payment.amount}
                </span>
              </div>
              <div className="text-sm text-muted-foreground">
                {[
                  formatDisplayDate(new Date(payment.date), i18n.language),
                  payment.card,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onReview(payment)}>
                {t("paymentInbox.review", { defaultValue: "Review" })}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDiscarding(payment)}
              >
                {discard}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <AlertDialog
        open={!!discarding}
        onOpenChange={(open) => !open && setDiscarding(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("paymentInbox.discardTitle", {
                defaultValue: "Discard this payment?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("paymentInbox.discardHint", {
                defaultValue: "It will not be added to your transactions.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => discarding && onDiscard(discarding.id)}
            >
              {discard}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
