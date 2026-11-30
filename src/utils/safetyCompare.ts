import type { Transaction } from "@/types/dataProvider";
import type { ChangeRow, ChangeValues } from "@/types/changeHistory";
import { unwrapBackupEnvelope } from "./backupUtils";
import { toChangeRow } from "./changeHistory";

type SavedTransaction = Transaction & { ledger_id?: string };

const valuesOf = (t: Transaction): ChangeValues => ({
  category: t.category ?? "",
  sub_category: t.sub_category ?? "",
  transfer_id: t.transfer_id || null,
});

/**
 * Transactions of one ledger whose category differs between a safety copy and
 * now. It cannot tell a bulk change from a later manual edit.
 */
export function categoryDifferences(
  copyPayload: string,
  current: Transaction[],
  ledgerId: string,
): ChangeRow[] {
  const data = unwrapBackupEnvelope(JSON.parse(copyPayload)) as {
    transactions?: SavedTransaction[];
  };
  const then = new Map(
    (data.transactions ?? [])
      .filter((t) => (t.ledger_id ?? t.user_id) === ledgerId)
      .map((t) => [t.id, valuesOf(t)]),
  );
  return current.flatMap((now) => {
    const before = then.get(now.id);
    const after = valuesOf(now);
    if (
      !before ||
      (before.category === after.category &&
        before.sub_category === after.sub_category)
    ) {
      return [];
    }
    return [{ ...toChangeRow(now, "changed"), before, after }];
  });
}
