import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChangeRowList } from "./ChangeRowList";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { categoryDifferences } from "@/utils/safetyCompare";

/** Read-only: how categories differ between a safety copy and now. */
export const SafetyCompareDialog = ({
  copyId,
  onClose,
}: {
  copyId: string;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const ledgerId = activeLedger?.id ?? "";

  const { data: rows, isError } = useQuery({
    queryKey: ["safetyCompare", copyId, ledgerId],
    enabled: !!ledgerId,
    gcTime: 0,
    queryFn: async () => {
      const copy = await dataProvider.getSafetyBackup(copyId);
      if (!copy) throw new Error("Safety copy not found");
      return categoryDifferences(
        copy.payload,
        await dataProvider.getTransactions(ledgerId),
        ledgerId,
      );
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t("changeHistory.compare.title", {
              defaultValue: "Changed since this copy",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("changeHistory.compare.about", {
              ledger: activeLedger?.name ?? "",
              defaultValue:
                "Categories in {{ledger}} that differ from this copy, including your own later edits.",
            })}
          </DialogDescription>
        </DialogHeader>
        {!ledgerId ? (
          <p>
            {t("changeHistory.compare.openLedger", {
              defaultValue: "Open a ledger first.",
            })}
          </p>
        ) : isError ? (
          <p role="alert">
            {t("changeHistory.loadFailed", {
              defaultValue: "Couldn't load the history.",
            })}
          </p>
        ) : !rows ? null : rows.length === 0 ? (
          <p>
            {t("changeHistory.compare.none", {
              defaultValue: "No category differences.",
            })}
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {t("changeHistory.transactions", {
                count: rows.length,
                defaultValue: "Transactions: {{count}}",
              })}
            </p>
            <ChangeRowList rows={rows} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
