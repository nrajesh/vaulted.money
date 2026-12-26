import { useMemo } from "react";
import AddEditTransactionDialog from "@/components/dialogs/LazyAddEditTransactionDialog";
import type { ScheduledTransaction } from "@/types/dataProvider";

interface AddEditScheduledTransactionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  transaction: ScheduledTransaction | null;
  onSubmit: (
    values: Omit<ScheduledTransaction, "id" | "created_at" | "user_id">,
  ) => void;
  isSubmitting: boolean;
  /** The other side's figure, for a saved transfer. */
  savedReceived?: number;
}

/**
 * Add or edit a schedule: the Add transaction window with a start date, an
 * interval and an end date.
 */
export const AddEditScheduledTransactionDialog = ({
  isOpen,
  onOpenChange,
  transaction,
  onSubmit,
  isSubmitting,
  savedReceived,
}: AddEditScheduledTransactionDialogProps) => {
  // One object while nothing changes: the form refills when it does.
  const values = useMemo(
    () =>
      transaction && {
        ...transaction,
        // A new one (from a transaction) has an empty id.
        id: transaction.id || undefined,
        recurrence_id: undefined,
        recurrence_end_date: transaction.end_date ?? undefined,
        receivingAmount: savedReceived ? Math.abs(savedReceived) : undefined,
        // A saved schedule says what it is; a new one starts as its source was.
        singleSided: transaction.id
          ? !!transaction.single_sided
          : !transaction.transfer_id,
      },
    [transaction, savedReceived],
  );
  return (
    <AddEditTransactionDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      transactionToEdit={values}
      schedule={{
        onSubmit: (saved) => onSubmit(saved as Parameters<typeof onSubmit>[0]),
        isSubmitting,
      }}
    />
  );
};
