import type { DataProvider, Transaction } from "@/types/dataProvider";
import type { ConvertedAttachment } from "@/utils/attachments/convertAttachment";
import { recordChanges, type ChangeMeta } from "@/utils/changeHistory";

export interface BillToAdd {
  date: string;
  vendor: string;
  /** Positive; saved as an expense. */
  amount: number;
  file?: ConvertedAttachment;
}

/**
 * Adds the ticked bills of a batch scan in one go (spec 036): the
 * transactions, then each one's bill, recorded as one Change history entry
 * whose undo removes them (and, with them, their bills). The amount on a bill
 * is never compared with anything: a group lunch or part payment is fine.
 */
export const saveScannedBills = async (
  dataProvider: DataProvider,
  ledgerId: string,
  bills: BillToAdd[],
  target: { account: string; currency: string; category: string },
): Promise<{
  added: Transaction[];
  billsFailed: number;
  runId: string | null;
}> => {
  // Only what this run adds is recorded, never a change made meanwhile.
  const meta: ChangeMeta = {
    ledgerId,
    action: "bill_scan",
    kinds: ["added"],
    ids: [],
  };
  let billsFailed = 0;
  const { result: added, runId } = await recordChanges(
    dataProvider,
    meta,
    async () => {
      // A bulk add does not create payees, so add any new ones first; the
      // single add (and the Payees page) would otherwise never list them.
      const vendors = new Set(bills.map((bill) => bill.vendor.trim()));
      for (const vendor of vendors) {
        await dataProvider.ensurePayeeExists(vendor, false, ledgerId);
      }
      const saved = await dataProvider.addMultipleTransactions(
        bills.map((bill) => ({
          user_id: ledgerId,
          date: bill.date,
          vendor: bill.vendor.trim(),
          amount: -Math.abs(bill.amount),
          currency: target.currency,
          account: target.account,
          category: target.category,
        })),
      );
      meta.ids = saved.map((transaction) => transaction.id);
      for (const [index, transaction] of saved.entries()) {
        const file = bills[index]?.file;
        if (!file) continue;
        try {
          await dataProvider.saveAttachment({
            transaction_id: transaction.id,
            ...file,
          });
        } catch (error) {
          // The transaction stands; the person can attach the bill again.
          console.error("Could not save a scanned bill", error);
          billsFailed += 1;
        }
      }
      return saved;
    },
  );
  return { added, billsFailed, runId };
};
