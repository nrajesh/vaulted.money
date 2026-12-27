import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDataProvider } from "@/context/DataProviderContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { formatDisplayDate } from "@/utils/dateFormat";
import {
  BrokenTransfer,
  findBrokenTransfers,
  repairedLegs,
} from "@/utils/brokenTransfers";

const money = (amount: number, currency: string) =>
  amount.toLocaleString(undefined, { style: "currency", currency });

const PairRow: React.FC<{
  pair: BrokenTransfer;
  onFix: (pair: BrokenTransfer, received: number) => unknown;
}> = ({ pair, onFix }) => {
  const { t, i18n } = useTranslation();
  const [swapped, setSwapped] = React.useState(false);
  const shown = swapped
    ? { leaving: pair.arriving, arriving: pair.leaving }
    : pair;
  const [received, setReceived] = React.useState(
    String(Math.abs(pair.arriving.amount)),
  );
  const [saving, setSaving] = React.useState(false);

  return (
    <li className="space-y-2 rounded-lg border p-3">
      <p className="text-sm font-medium">
        {formatDisplayDate(shown.leaving.date, i18n.language)}
      </p>
      {[shown.leaving, shown.arriving].map((leg) => (
        <p key={leg.id} className="break-words text-sm">
          {leg.account}:{" "}
          <span className="whitespace-nowrap tabular-nums">
            {money(leg.amount, leg.currency)}
          </span>
        </p>
      ))}
      <p className="break-words text-sm text-muted-foreground">
        {t("transactions.repair.direction", {
          from: shown.leaving.account,
          to: shown.arriving.account,
          defaultValue: "Money moves from {{from}} to {{to}}.",
        })}
      </p>
      <label className="block space-y-1 text-sm">
        <span>
          {t("transactions.repair.received", {
            account: shown.arriving.account,
            defaultValue: "Amount that arrived in {{account}}",
          })}
        </span>
        <Input
          type="number"
          inputMode="decimal"
          step="any"
          value={received}
          onChange={(e) => setReceived(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setSwapped((value) => !value)}
        >
          {t("transactions.repair.swap", { defaultValue: "Swap direction" })}
        </Button>
        <Button
          type="button"
          disabled={saving || !Number(received)}
          onClick={async () => {
            setSaving(true);
            await onFix(shown, Number(received));
          }}
        >
          {t("transactions.repair.fix", { defaultValue: "Correct this one" })}
        </Button>
      </div>
    </li>
  );
};

export const RepairTransfersDialog: React.FC<{
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}> = ({ isOpen, onOpenChange }) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const { transactions, accounts, refetchTransactions } = useTransactions();
  const pairs = isOpen ? findBrokenTransfers(transactions, accounts) : [];

  // Both rows are written as shown; the normal edit would copy one onto the
  // other again.
  const fix = async (pair: BrokenTransfer, received: number) => {
    for (const leg of repairedLegs(pair, received, accounts)) {
      await dataProvider.updateTransaction(leg);
    }
    await refetchTransactions();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("transactions.repair.title", {
              defaultValue: "Check older transfers",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("transactions.repair.description", {
              defaultValue:
                "These transfers look wrong. Nothing changes until you correct one.",
            })}
          </DialogDescription>
        </DialogHeader>
        {pairs.length === 0 ? (
          <p className="text-sm">
            {t("transactions.repair.none", {
              defaultValue: "All your transfers look right.",
            })}
          </p>
        ) : (
          <ul className="space-y-3">
            {pairs.map((pair) => (
              <PairRow key={pair.leaving.transfer_id} pair={pair} onFix={fix} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};
