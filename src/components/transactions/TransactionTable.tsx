import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { categoryPathLabel } from "@/utils/categoryPath";
import { useIsMobile } from "@/hooks/use-mobile";
import { EmptyState } from "@/components/feedback/EmptyState";
import { useTranslation } from "react-i18next";
import { duplicateTransactionPayload } from "@/utils/duplicateTransaction";
import { buildTransferCounterparts } from "@/utils/transferCounterparty";
import { formatDayHeading, formatDisplayDate } from "@/utils/dateFormat";
import React, { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead, // Keep for non-sortable headers like Checkbox column
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Trash,
  Copy,
  X,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Link,
  TriangleAlert,
} from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import { useToast } from "@/components/ui/use-toast";
import { useCurrency } from "@/contexts/CurrencyContext";
import type { PaymentOutlook } from "@/utils/accountOutlook";
import { dayTotals, type DayTotal } from "@/utils/dayTotals";
import { useTableSort } from "@/hooks/useTableSort";
import { oldestFirst } from "@/utils/transactionOrder";
import { SortableHeader } from "@/components/ui/sortable-header";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationFirst,
  PaginationLast,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Transaction } from "@/types/dataProvider";
import { amountText, cn } from "@/lib/utils";
import { SwipeableCard } from "@/components/cards/SwipeableCard";
import { AttachmentButton } from "@/components/attachments/AttachmentButton";
import { AttachmentViewerDialog } from "@/components/attachments/AttachmentViewerDialog";
import { useAttachmentIds } from "@/hooks/useAttachments";
import { useFileDrop } from "@/components/attachments/useFileDrop";
import { useDropAttachment } from "@/components/attachments/useDropAttachment";
import type { CardAction } from "@/components/cards/cardActions";

interface TransactionTableProps {
  transactions: Transaction[];
  allData?: Transaction[]; // Full dataset for finding hidden transfer partners
  loading: boolean;
  onRefresh: () => void;
  onDeleteTransactions: (
    transactions: { id: string; transfer_id?: string }[],
  ) => void;
  onAddTransaction: (
    transaction: Omit<Transaction, "id" | "created_at"> & {
      singleSided?: boolean;
    },
  ) => void;
  /** Gives these rows the day "yyyy-MM-dd". */
  onMove?: (transactions: Transaction[], day: string) => void;
  onCopyToToday?: (transactions: Transaction[]) => void;
  /** Records future repeats today instead of on their own date. */
  onMakeHappen?: (transactions: Transaction[]) => void;
  onShowOnly?: (
    field: "vendor" | "category" | "account",
    value: string,
  ) => void;
  /** Opens the add window with a copy of the row. */
  onDuplicate?: (transaction: Transaction) => void;
  /** Opens the edit dialog. The phone card's menu has no mouse event. */
  onRowDoubleClick?: (
    transaction: Transaction,
    event?: React.MouseEvent,
  ) => void;
  onScheduleTransactions?: (
    transactions: Transaction[],
    clearSelection: () => void,
  ) => void;
  onUnlinkTransaction?: (transferId: string) => void;
  onLinkTransactions?: (id1: string, id2: string) => void;
  accountCurrencyMap?: Map<string, string>;
  /** Balance of the row's account after it, by transaction id. */
  balances?: ReadonlyMap<string, number>;
  /** For entries still to come: how soon, and any warning, by id. */
  outlooks?: ReadonlyMap<string, PaymentOutlook>;
  /**
   * "responsive" (default): cards on phones, the full table from md up.
   * "cards": always the card list, used as the left panel of the two-panel
   * layout (see transactionLayout.ts).
   */
  view?: "responsive" | "cards";
  /** Highlights this card as the one shown in the details panel. */
  activeTransactionId?: string | null;
  /** Tapping a card calls this instead of `onRowDoubleClick` when given. */
  onCardClick?: (transaction: Transaction) => void;
}

type DateChoice = "copy" | "happen" | -1 | 0 | 1;
type ShowOnlyField = "vendor" | "category" | "account";

/** Several entries of one kind fold into one, opened on demand. */
const grouped = (
  id: string,
  label: string,
  children: CardAction[],
): CardAction[] =>
  children.length > 1
    ? [{ id, label, children, onSelect: () => {} }]
    : children;

/** The menu's date entries. A projected row is not a real entry yet, so it
 * can only be made to happen today. */
function useDateMenu(
  transaction: Transaction,
  onDateChoice?: (transaction: Transaction, choice: DateChoice) => void,
) {
  const { t } = useTranslation();
  if (!onDateChoice) return [];
  const entry = (
    id: string,
    choice: DateChoice,
    label: string,
  ): CardAction => ({
    id,
    label,
    onSelect: () => onDateChoice(transaction, choice),
  });
  const copy = entry(
    "copy-today",
    "copy",
    t("transactionsTable.copyToToday", { defaultValue: "Copy to today" }),
  );
  if (transaction.is_projected) {
    return [
      entry(
        "make-happen",
        "happen",
        t("scheduled.table.makeHappenToday", {
          defaultValue: "Make happen today",
        }),
      ),
    ];
  }
  return grouped(
    "change-date",
    t("transactionsTable.changeDate", { defaultValue: "Change date" }),
    [
      copy,
      entry(
        "move-yesterday",
        -1,
        t("transactionsTable.moveToYesterday", {
          defaultValue: "Move to yesterday",
        }),
      ),
      entry(
        "move-today",
        0,
        t("transactionsTable.moveToToday", { defaultValue: "Move to today" }),
      ),
      entry(
        "move-tomorrow",
        1,
        t("transactionsTable.moveToTomorrow", {
          defaultValue: "Move to tomorrow",
        }),
      ),
    ],
  );
}

/** "Show only this …" entries: quicker than typing the name in the search. */
function useShowOnlyMenu(
  transaction: Transaction,
  onShowOnly?: (field: ShowOnlyField, value: string) => void,
) {
  const { t } = useTranslation();
  if (!onShowOnly) return [];
  const entries: [ShowOnlyField, string | undefined, string][] = [
    [
      "vendor",
      // A transfer's payee is the other account, which the filter would miss.
      transaction.transfer_id ? undefined : transaction.vendor,
      t("transactionsTable.showOnlyPayee", {
        defaultValue: "Show only this payee",
      }),
    ],
    [
      "category",
      transaction.category,
      t("transactionsTable.showOnlyCategory", {
        defaultValue: "Show only this category",
      }),
    ],
    [
      "account",
      transaction.account,
      t("transactionsTable.showOnlyAccount", {
        defaultValue: "Show only this account",
      }),
    ],
  ];
  return grouped(
    "show-only",
    t("transactionsTable.showOnly", { defaultValue: "Show only" }),
    entries.flatMap(([field, value, label]) =>
      value
        ? [
            {
              id: `only-${field}`,
              label,
              onSelect: () => onShowOnly(field, value),
            },
          ]
        : [],
    ),
  );
}

// Opens the schedule a transaction came from. A projected row is not a real
// transaction yet, so there is nothing to edit: clicking it goes to its
// schedule, the same as the small calendar button on the row.
function useOpenScheduledTransaction(
  transaction: Transaction,
  navigate: ReturnType<typeof useNavigate>,
  toast: ReturnType<typeof useToast>["toast"],
) {
  const { t } = useTranslation();
  return React.useCallback(() => {
    if (transaction.recurrence_id) {
      // So that clearing the reference goes back where the person was.
      navigate(`/scheduled?id=${transaction.recurrence_id}`, {
        state: { fromTransactions: true },
      });
      return;
    }
    toast({
      variant: "warning",
      title: t("transactionsTable.referenceMissing.title", {
        defaultValue: "Reference missing",
      }),
      description: t("transactionsTable.referenceMissing.description", {
        defaultValue: "Could not find the original scheduled transaction.",
      }),
    });
  }, [transaction.recurrence_id, navigate, toast, t]);
}

/** What `projectScheduledTransactions` writes when a schedule has no notes. */
const PROJECTED_NOTE = "Projected";

/** How soon a payment is, and what it does to its account when that hurts. */
const PaymentNote = ({
  outlook,
  account,
  currency,
  className,
}: {
  outlook: PaymentOutlook;
  account: string;
  currency?: string;
  className?: string;
}) => {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();
  const { level, days, balance, limit } = outlook;
  const values = {
    account,
    balance: formatCurrency(balance, currency),
    limit: formatCurrency(limit ?? 0, currency),
  };
  const Icon = level === "red" ? TriangleAlert : Clock;
  return (
    <div
      data-payment-note={level ?? ""}
      className={cn(
        "flex min-w-0 items-start gap-1.5",
        level ? "app-warn-text font-semibold" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="mt-[0.2em] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 whitespace-normal break-words">
        <span>
          {days === 1
            ? t("accountLimits.tomorrow", { defaultValue: "Tomorrow" })
            : t("accountLimits.inDays", {
                count: days,
                defaultValue: "In {{count}} days",
              })}
        </span>
        {level === "red" && (
          <>
            {" \u00b7 "}
            <span>
              {limit
                ? t("accountLimits.takesBelowLimit", {
                    ...values,
                    defaultValue:
                      "Takes {{account}} to {{balance}}, under its limit of {{limit}}",
                  })
                : t("accountLimits.takesTo", {
                    ...values,
                    defaultValue: "Takes {{account}} to {{balance}}",
                  })}
            </span>
          </>
        )}
      </span>
    </div>
  );
};

// Memoized Row Component
const TransactionRow = React.memo(
  ({
    transaction,
    isSelected,
    onToggleSelect,
    onRowDoubleClick,
    onUnlinkTransaction,
    onShowOnly,
    onDateChoice,
    onDuplicate,
    onScheduleTransactions,
    onDeleteTransactions,
    accountCurrencyMap,
    selectedCurrency,
    today,
    navigate,
    toast,
    isValidTransfer,
    payeeLabel,
    hasAttachment,
    onOpenAttachment,
    onDropFile,
    showBalance,
    balance,
    outlook,
  }: {
    transaction: Transaction;
    outlook?: PaymentOutlook;
    /** Show the balance; a forecast row carries a projected one. */
    showBalance?: boolean;
    balance?: number;
    hasAttachment?: boolean;
    onOpenAttachment?: (transaction: Transaction) => void;
    onDropFile?: (transaction: Transaction, file: File) => void;
    isSelected: boolean;
    onToggleSelect: (id: string) => void;
    onRowDoubleClick?: (
      transaction: Transaction,
      event?: React.MouseEvent,
    ) => void;
    onUnlinkTransaction?: (transferId: string) => void;
    onShowOnly?: (field: ShowOnlyField, value: string) => void;
    onDateChoice?: (transaction: Transaction, choice: DateChoice) => void;
    onDuplicate: (transaction: Transaction) => void;
    onScheduleTransactions?: (
      transactions: Transaction[],
      clearSelection: () => void,
    ) => void;
    onDeleteTransactions: (
      transactions: { id: string; transfer_id?: string }[],
    ) => void;
    accountCurrencyMap?: Map<string, string>;
    selectedCurrency: string;
    today: Date;
    navigate: ReturnType<typeof useNavigate>; // useNavigate return type is NavigateFunction.
    toast: ReturnType<typeof useToast>["toast"]; // `useToast` return type.
    isValidTransfer: boolean;
    /** Payee, or the other account of a transfer that has no payee text. */
    payeeLabel: string;
  }) => {
    const { t, i18n } = useTranslation();
    const isFuture = useMemo(() => {
      const txnDate = new Date(transaction.date);
      txnDate.setHours(0, 0, 0, 0);
      return txnDate > today;
    }, [transaction.date, today]);

    const openScheduledTransaction = useOpenScheduledTransaction(
      transaction,
      navigate,
      toast,
    );
    // A real transaction opens for editing; a projected one opens its schedule.
    const openOrEdit = (event?: React.MouseEvent) => {
      if (transaction.is_projected) {
        openScheduledTransaction();
      } else {
        onRowDoubleClick?.(transaction, event);
      }
    };

    // A file dropped on the row is attached to it (not on projected rows).
    const dropOnRow = useCallback(
      (file: File) => onDropFile?.(transaction, file),
      [onDropFile, transaction],
    );
    const { dropping, dropProps } = useFileDrop(
      onDropFile && !transaction.is_projected ? dropOnRow : undefined,
    );

    const renderCell = (field: string, value: unknown) => {
      const isFormerAccount =
        field === "account" && !accountCurrencyMap?.has(value as string);

      return (
        <span
          className={`cursor-pointer flex min-w-0 items-center gap-1 ${field === "amount" ? "justify-end whitespace-nowrap tabular-nums" : ""} ${isFormerAccount ? "text-slate-400 dark:text-slate-500 italic" : ""}`}
        >
          {field === "amount"
            ? amountText(
                value as number,
                accountCurrencyMap?.get(transaction.account) ||
                  transaction.currency ||
                  selectedCurrency,
              )
            : field === "date"
              ? formatDisplayDate(value as string, i18n.language)
              : // One line per row: long text is cut, and the row opens to
                // show all of it.
                ((
                  <span
                    data-cell-text=""
                    className="block max-w-[14rem] truncate"
                    title={(value as string) || undefined}
                  >
                    {(value as React.ReactNode) || "-"}
                  </span>
                ) as React.ReactNode)}
          {isFormerAccount && (
            <span
              className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1 rounded font-normal not-italic"
              title={t("transactionsTable.formerTitle", {
                defaultValue: "This account has been deleted",
              })}
            >
              {t("transactionsTable.former", { defaultValue: "Former" })}
            </span>
          )}
        </span>
      );
    };

    const dateMenu = useDateMenu(transaction, onDateChoice);
    const showOnlyMenu = useShowOnlyMenu(transaction, onShowOnly);

    return (
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <TableRow
            data-select-row=""
            {...dropProps}
            data-dropping={dropping || undefined}
            data-state={isSelected ? "selected" : undefined}
            className={`group ${isSelected ? "bg-muted" : ""} ${dropping ? "outline outline-2 -outline-offset-2 outline-primary bg-primary/5" : ""} cursor-pointer hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${isFuture ? "italic" : ""} ${outlook?.level ? `app-warn-${outlook.level}` : isFuture ? "text-slate-500 bg-slate-50/50 dark:bg-slate-900/50" : ""}`}
            // One click, or Enter on the focused row, opens the transaction.
            // Clicks on the checkbox and the row's own buttons and links keep
            // doing their own job, and so does selecting text with the mouse.
            tabIndex={0}
            onClick={(e) => {
              if (!onRowDoubleClick) return;
              if (
                (e.target as HTMLElement).closest(
                  "button, a, input, [role='checkbox']",
                ) ||
                window.getSelection()?.toString()
              ) {
                return;
              }
              openOrEdit(e);
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                e.target === e.currentTarget &&
                onRowDoubleClick
              ) {
                openOrEdit();
              }
            }}
          >
            <TableCell
              className="w-[40px] px-2"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center justify-center gap-1">
                <Checkbox
                  aria-label={t("transactionsTable.selectTransaction", {
                    name: payeeLabel,
                    defaultValue: "Select transaction: {{name}}",
                  })}
                  checked={isSelected}
                  onCheckedChange={() => onToggleSelect(transaction.id)}
                />
                {transaction.transfer_id && isValidTransfer && (
                  <button
                    className="h-4 w-4 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/30 group/link transition-colors ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    title={t("transactionsTable.unlink", {
                      defaultValue: "Unlink transfer",
                    })}
                    aria-label={t("transactionsTable.unlinkNamed", {
                      name: payeeLabel,
                      defaultValue: "Unlink transfer: {{name}}",
                    })}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onUnlinkTransaction && transaction.transfer_id)
                        onUnlinkTransaction(transaction.transfer_id);
                    }}
                  >
                    <Link className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400 group-hover/link:text-red-500" />
                  </button>
                )}
              </div>
            </TableCell>
            <TableCell className="text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                {renderCell("date", transaction.date)}
                {hasAttachment && onOpenAttachment && (
                  <AttachmentButton
                    payee={transaction.vendor}
                    onOpen={() => onOpenAttachment(transaction)}
                  />
                )}
                {(transaction.is_scheduled_origin ||
                  transaction.recurrence_id) && (
                  <button
                    type="button"
                    title={t("transactionsTable.goToSchedule", {
                      defaultValue: "Go to scheduled transaction",
                    })}
                    aria-label={t("transactionsTable.goToSchedule", {
                      defaultValue: "Go to scheduled transaction",
                    })}
                    className="hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-full p-1 transition-colors ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      openScheduledTransaction();
                    }}
                  >
                    <CalendarClock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </button>
                )}
              </div>
            </TableCell>
            <TableCell className="text-slate-700 dark:text-slate-300 font-medium">
              {renderCell(
                "category",
                categoryPathLabel(
                  transaction.category,
                  transaction.sub_category || "",
                ),
              )}
            </TableCell>
            <TableCell className="text-slate-700 dark:text-slate-300">
              {renderCell(
                "vendor",
                isValidTransfer ? payeeLabel : transaction.vendor,
              )}
            </TableCell>
            <TableCell className="text-slate-700 dark:text-slate-300">
              {renderCell("account", transaction.account)}
            </TableCell>
            <TableCell
              className="max-w-[200px] truncate text-slate-600 dark:text-slate-400"
              title={transaction.remarks || ""}
            >
              {outlook && (
                <PaymentNote
                  outlook={outlook}
                  account={transaction.account}
                  currency={
                    accountCurrencyMap?.get(transaction.account) ||
                    transaction.currency
                  }
                  className="text-xs not-italic"
                />
              )}
              {!(outlook && transaction.remarks === PROJECTED_NOTE) &&
                renderCell("remarks", transaction.remarks)}
            </TableCell>
            <TableCell
              className={`text-right font-medium ${outlook?.level ? "text-red-700 dark:text-red-300" : transaction.amount < 0 ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"}`}
            >
              {renderCell("amount", transaction.amount)}
            </TableCell>
            {showBalance && (
              <TableCell className="whitespace-nowrap text-right text-xs tabular-nums text-sky-800 dark:text-sky-300">
                {balance === undefined
                  ? ""
                  : amountText(
                      balance,
                      accountCurrencyMap?.get(transaction.account) ||
                        transaction.currency ||
                        selectedCurrency,
                    )}
              </TableCell>
            )}
          </TableRow>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-64">
          <ContextMenuItem inset onClick={() => onToggleSelect(transaction.id)}>
            {isSelected
              ? t("management.actions.deselect", { defaultValue: "Deselect" })
              : t("management.actions.select", { defaultValue: "Select" })}
          </ContextMenuItem>
          <ContextMenuSeparator />
          {!transaction.is_projected && (
            <>
              <ContextMenuItem
                inset
                onClick={(e) =>
                  onRowDoubleClick && onRowDoubleClick(transaction, e)
                }
              >
                <Pencil className="h-4 w-4 mr-2" />{" "}
                {t("management.actions.edit", { defaultValue: "Edit" })}
              </ContextMenuItem>
              <ContextMenuSeparator />
            </>
          )}
          <ContextMenuItem
            inset
            onClick={() =>
              onScheduleTransactions &&
              onScheduleTransactions([transaction], () => {})
            }
          >
            <CalendarClock className="h-4 w-4 mr-2" />{" "}
            {transaction.recurrence_id
              ? t("transactionsTable.editSchedule", {
                  defaultValue: "Edit schedule",
                })
              : t("transactionsTable.schedule", { defaultValue: "Schedule" })}
          </ContextMenuItem>
          <ContextMenuItem inset onClick={() => onDuplicate(transaction)}>
            <Copy className="h-4 w-4 mr-2" />{" "}
            {t("transactionsTable.duplicate", { defaultValue: "Duplicate" })}
          </ContextMenuItem>
          {[...dateMenu, ...showOnlyMenu].map((item) =>
            item.children ? (
              <ContextMenuSub key={item.id}>
                <ContextMenuSubTrigger inset>
                  {item.label}
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  {item.children.map((child) => (
                    <ContextMenuItem key={child.id} onClick={child.onSelect}>
                      {child.label}
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
            ) : (
              <ContextMenuItem key={item.id} inset onClick={item.onSelect}>
                {item.label}
              </ContextMenuItem>
            ),
          )}
          <ContextMenuItem
            inset
            className="text-red-600"
            onClick={() => onDeleteTransactions([{ id: transaction.id }])}
          >
            <Trash className="h-4 w-4 mr-2" />{" "}
            {transaction.is_projected
              ? t("transactionsTable.skipDate", {
                  defaultValue: "Skip this date",
                })
              : t("management.actions.delete", { defaultValue: "Delete" })}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    );
  },
);

TransactionRow.displayName = "TransactionRow";

// Mobile Memoized Card Component
const TransactionMobileCard = React.memo(
  ({
    transaction,
    outlook,
    underHeading,
    showBalance,
    balance,
    isSelected,
    isActive,
    onCardClick,
    onToggleSelect,
    onRowDoubleClick,
    onUnlinkTransaction,
    onShowOnly,
    onDateChoice,
    onDuplicate,
    onScheduleTransactions,
    onDeleteTransactions,
    accountCurrencyMap,
    selectedCurrency,
    today,
    navigate,
    toast,
    isValidTransfer,
    payeeLabel,
    selectionActive,
    hasAttachment,
    onOpenAttachment,
    onDropFile,
  }: {
    transaction: Transaction;
    outlook?: PaymentOutlook;
    /** The day stands above the card, so the card leaves it out. */
    underHeading?: boolean;
    hasAttachment?: boolean;
    onOpenAttachment?: (transaction: Transaction) => void;
    onDropFile?: (transaction: Transaction, file: File) => void;
    showBalance?: boolean;
    balance?: number;
    isSelected: boolean;
    isActive?: boolean;
    onCardClick?: (transaction: Transaction) => void;
    onToggleSelect: (id: string) => void;
    onRowDoubleClick?: (
      transaction: Transaction,
      event?: React.MouseEvent,
    ) => void;
    onUnlinkTransaction?: (transferId: string) => void;
    onShowOnly?: (field: ShowOnlyField, value: string) => void;
    onDateChoice?: (transaction: Transaction, choice: DateChoice) => void;
    onDuplicate: (transaction: Transaction) => void;
    onScheduleTransactions?: (
      transactions: Transaction[],
      clearSelection: () => void,
    ) => void;
    onDeleteTransactions: (
      transactions: { id: string; transfer_id?: string }[],
    ) => void;
    accountCurrencyMap?: Map<string, string>;
    selectedCurrency: string;
    today: Date;
    navigate: ReturnType<typeof useNavigate>;
    toast: ReturnType<typeof useToast>["toast"];
    isValidTransfer: boolean;
    /** Payee, or the other account of a transfer that has no payee text. */
    payeeLabel: string;
    /** Something is selected (bulk mode): the card does not swipe. */
    selectionActive: boolean;
  }) => {
    const { t, i18n } = useTranslation();
    const isFuture = useMemo(() => {
      const txnDate = new Date(transaction.date);
      txnDate.setHours(0, 0, 0, 0);
      return txnDate > today;
    }, [transaction.date, today]);

    const openScheduledTransaction = useOpenScheduledTransaction(
      transaction,
      navigate,
      toast,
    );
    // A real transaction opens for editing; a projected one opens its schedule.
    const openOrEdit = (event?: React.MouseEvent) => {
      if (transaction.is_projected) {
        openScheduledTransaction();
      } else {
        onRowDoubleClick?.(transaction, event);
      }
    };

    const formattedAmount = amountText(
      transaction.amount,
      accountCurrencyMap?.get(transaction.account) ||
        transaction.currency ||
        selectedCurrency,
    );

    const payeeName = payeeLabel;

    // One action list for the swipe buttons, the "…" menu and long press, in
    // the order the card's right-click menu had: select, edit (not for a
    // projected occurrence), schedule, duplicate, delete. Delete on a
    // projected occurrence skips it, as before; nothing asks to confirm.
    const duplicateAction: CardAction = {
      id: "duplicate",
      label: t("transactionsTable.duplicate", { defaultValue: "Duplicate" }),
      ariaLabel: t("management.actions.duplicateNamed", {
        name: payeeName,
        defaultValue: "Duplicate {{name}}",
      }),
      icon: Copy,
      onSelect: () => onDuplicate(transaction),
    };
    const deleteAction: CardAction = {
      id: "delete",
      label: transaction.is_projected
        ? t("transactionsTable.skipDate", { defaultValue: "Skip this date" })
        : t("management.actions.delete", { defaultValue: "Delete" }),
      ariaLabel: t("management.actions.deleteNamed", {
        name: payeeName,
        defaultValue: "Delete {{name}}",
      }),
      icon: Trash,
      destructive: true,
      onSelect: () => onDeleteTransactions([{ id: transaction.id }]),
    };
    const dateMenu = useDateMenu(transaction, onDateChoice);
    const showOnlyMenu = useShowOnlyMenu(transaction, onShowOnly);
    const menuActions: CardAction[] = [
      {
        id: "select",
        label: isSelected
          ? t("management.actions.deselect", { defaultValue: "Deselect" })
          : t("management.actions.select", { defaultValue: "Select" }),
        onSelect: () => onToggleSelect(transaction.id),
      },
      ...(transaction.is_projected
        ? []
        : [
            {
              id: "edit",
              label: t("management.actions.edit", { defaultValue: "Edit" }),
              icon: Pencil,
              onSelect: () => onRowDoubleClick?.(transaction),
            },
          ]),
      {
        id: "schedule",
        label: transaction.recurrence_id
          ? t("transactionsTable.editSchedule", {
              defaultValue: "Edit schedule",
            })
          : t("transactionsTable.schedule", { defaultValue: "Schedule" }),
        icon: CalendarClock,
        onSelect: () => onScheduleTransactions?.([transaction], () => {}),
      },
      duplicateAction,
      ...dateMenu,
      ...showOnlyMenu,
      deleteAction,
    ];

    const dropOnCard = useCallback(
      (file: File) => onDropFile?.(transaction, file),
      [onDropFile, transaction],
    );
    const { dropping, dropProps } = useFileDrop(
      onDropFile && !transaction.is_projected ? dropOnCard : undefined,
    );

    return (
      <div
        {...dropProps}
        data-dropping={dropping || undefined}
        className={cn(
          "min-w-0 rounded-xl",
          dropping && "outline outline-2 outline-offset-2 outline-primary",
        )}
      >
        <SwipeableCard
          // The card's own corners, so the sliding layer (the page colour by
          // default) never shows square corners behind the rounded card.
          className="rounded-xl"
          leftAction={deleteAction}
          rightAction={duplicateAction}
          menuActions={menuActions}
          menuButtonLabel={t("cardGestures.moreActionsFor", {
            name: payeeName,
            defaultValue: "More actions for {{name}}",
          })}
          // While anything is selected the list is in bulk mode: no swiping.
          disabled={selectionActive}
        >
          {({ menuButton }) => (
            <div
              data-select-row=""
              className={`app-mobile-row ${isSelected || isActive ? "app-row-selected" : ""} ${
                isFuture ? "italic" : ""
              } ${outlook?.level ? `app-warn-${outlook.level}` : ""} ${onCardClick ? "cursor-pointer" : ""}`}
              aria-current={isActive ? "true" : undefined}
              onClick={(e) => {
                if (onCardClick) {
                  onCardClick(transaction);
                  return;
                }
                if (onRowDoubleClick) openOrEdit(e);
              }}
            >
              <div className="flex min-w-0 items-start gap-3">
                <Checkbox
                  aria-label={t("transactionsTable.selectTransaction", {
                    name: payeeLabel,
                    defaultValue: "Select transaction: {{name}}",
                  })}
                  checked={isSelected}
                  onCheckedChange={() => onToggleSelect(transaction.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="touch-target mt-1 flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  {/* First line: payee, amount and the "…" menu. The menu sits
                    on the amount's line (it used to stack under it and leave
                    blank space), so the date, tags and notes below can use
                    the card's whole width. The payee wraps (never cut off)
                    and keeps the room that is left at Larger text. */}
                  <div className="flex min-w-0 items-start gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <div
                        data-row-payee=""
                        className="min-w-0 truncate text-base font-bold leading-snug"
                      >
                        {payeeLabel}
                      </div>
                      {transaction.transfer_id && isValidTransfer && (
                        <button
                          className="touch-target flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 transition-colors hover:bg-red-100 dark:bg-blue-900/30 dark:hover:bg-red-900/30"
                          title={t("transactionsTable.unlink", {
                            defaultValue: "Unlink transfer",
                          })}
                          aria-label={t("transactionsTable.unlinkNamed", {
                            name: payeeLabel,
                            defaultValue: "Unlink transfer: {{name}}",
                          })}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onUnlinkTransaction && transaction.transfer_id)
                              onUnlinkTransaction(transaction.transfer_id);
                          }}
                        >
                          <Link className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400" />
                        </button>
                      )}
                    </div>
                    <div
                      className={`whitespace-nowrap text-right text-base font-bold tabular-nums leading-snug sm:text-lg ${outlook?.level ? "text-red-700 dark:text-red-300" : transaction.amount < 0 ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"}`}
                    >
                      {formattedAmount}
                    </div>
                    {/* The "…" menu (the same actions as swipe and long press).
                      Clicks stop here so choosing from it never opens the
                      card. It is 44px tall; the negative margins keep it
                      from making the line taller. */}
                    <div
                      className="-mr-2 -my-3 shrink-0"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {menuButton}
                    </div>
                  </div>
                  <div className="mb-2 mt-1 flex h-6 min-w-0 items-center gap-x-1 text-sm text-muted-foreground">
                    <span className="min-w-0 truncate">
                      {!underHeading && (
                        <>
                          {formatDisplayDate(transaction.date, i18n.language)}
                          {" \u00b7 "}
                        </>
                      )}
                      <span
                        className={
                          !accountCurrencyMap?.has(transaction.account)
                            ? "italic text-muted-foreground"
                            : ""
                        }
                      >
                        {transaction.account}
                      </span>
                    </span>
                    {showBalance && balance !== undefined && (
                      <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-sky-800 dark:text-sky-300">
                        <span className="sr-only">
                          {t("transactionsTable.headers.balance", {
                            defaultValue: "Balance",
                          })}{" "}
                        </span>
                        (
                        <span>
                          {amountText(
                            balance,
                            accountCurrencyMap?.get(transaction.account) ||
                              transaction.currency ||
                              selectedCurrency,
                          )}
                        </span>
                        )
                      </span>
                    )}
                    {!accountCurrencyMap?.has(transaction.account) && (
                      <span className="shrink-0 text-[9px] bg-slate-100 dark:bg-slate-800 px-1 rounded uppercase font-medium">
                        {t("transactionsTable.former", {
                          defaultValue: "Former",
                        })}
                      </span>
                    )}
                    {(transaction.is_scheduled_origin ||
                      transaction.recurrence_id) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openScheduledTransaction();
                        }}
                        title={t("transactionsTable.goToSchedule", {
                          defaultValue: "Go to scheduled transaction",
                        })}
                        aria-label={t("transactionsTable.goToSchedule", {
                          defaultValue: "Go to scheduled transaction",
                        })}
                        className="touch-target ml-1 shrink-0 rounded-full bg-blue-100 p-[5px] dark:bg-blue-900/30"
                      >
                        <CalendarClock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      </button>
                    )}
                    {hasAttachment && onOpenAttachment && (
                      <AttachmentButton
                        payee={transaction.vendor}
                        onOpen={() => onOpenAttachment(transaction)}
                        className="ml-1 shrink-0"
                      />
                    )}
                  </div>

                  <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                    {/* Without a category only its height is kept. */}
                    <span
                      className={`min-w-0 truncate rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${transaction.category ? "bg-muted" : ""}`}
                    >
                      {categoryPathLabel(
                        transaction.category,
                        transaction.sub_category || "",
                      ) || "\u00a0"}
                    </span>
                  </div>

                  {/* Kept when empty, so every card is as tall as the next. For a
                      payment still to come, how soon it is takes the place of
                      the filler "Projected"; only a warning adds a line. */}
                  {outlook && (
                    <PaymentNote
                      outlook={outlook}
                      account={transaction.account}
                      currency={
                        accountCurrencyMap?.get(transaction.account) ||
                        transaction.currency
                      }
                      className="mt-2 text-sm not-italic"
                    />
                  )}
                  {!(
                    outlook &&
                    (!transaction.remarks ||
                      transaction.remarks === PROJECTED_NOTE)
                  ) && (
                    <div
                      data-row-notes=""
                      className="mt-2 truncate text-sm text-slate-600 dark:text-slate-400"
                    >
                      {transaction.remarks || "\u00a0"}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </SwipeableCard>
      </div>
    );
  },
);
TransactionMobileCard.displayName = "TransactionMobileCard";

const dayOf = (transaction: Transaction) => transaction.date.slice(0, 10);

/** A day and what it came to, above its transactions. */
const DayHeading = ({
  day,
  total,
  className,
}: {
  day: string;
  /** None on a day with nothing but transfers. */
  total?: DayTotal;
  className?: string;
}) => {
  const { t, i18n } = useTranslation();
  const date = formatDayHeading(day, i18n.language);
  const distance = differenceInCalendarDays(parseISO(day), new Date());
  return (
    <h2
      data-day={day}
      // Focused when a split day is followed to its other page.
      tabIndex={-1}
      className={cn(
        "flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-sm focus:outline-none",
        // Clear of the bar at the top when it is scrolled to.
        "scroll-mt-[calc(5rem+var(--safe-area-top))]",
        className,
      )}
    >
      <span className="font-semibold">
        {distance === 0
          ? t("accountLimits.dayToday", {
              date,
              defaultValue: "Today, {{date}}",
            })
          : distance === -1
            ? t("accountLimits.dayYesterday", {
                date,
                defaultValue: "Yesterday, {{date}}",
              })
            : distance === 1
              ? t("accountLimits.dayTomorrow", {
                  date,
                  defaultValue: "Tomorrow, {{date}}",
                })
              : date}
      </span>
      {total && (
        <span className="ml-auto whitespace-nowrap font-medium tabular-nums text-muted-foreground">
          {t("accountLimits.dayTotal", {
            // Written as in the rows below it: "US$", not "$".
            amount: amountText(total.amount, total.currency),
            defaultValue: "Total {{amount}}",
          })}
        </span>
      )}
    </h2>
  );
};

/** Leads to the rest of a day that the page break cut in two. */
const SplitDayLink = ({
  to,
  onClick,
  className,
}: {
  to: "previous" | "next";
  onClick: () => void;
  className?: string;
}) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "app-text-link flex min-h-11 w-full items-center gap-1 rounded-md border-0 bg-transparent px-1 text-left text-sm font-medium text-[hsl(var(--brand-accent-text))] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {to === "previous" && (
        <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {to === "previous"
        ? t("accountLimits.dayOnPreviousPage", {
            defaultValue: "More from this day on the previous page",
          })
        : t("accountLimits.dayOnNextPage", {
            defaultValue: "More from this day on the next page",
          })}
      {to === "next" && (
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
};

/** Entries of one day go by when they were saved. */
const ORDER_WITHIN_COLUMNS = { date: oldestFirst };

const TransactionTable = ({
  transactions,
  allData,
  loading,
  onDeleteTransactions,
  onAddTransaction,
  onDuplicate,
  onMove,
  onCopyToToday,
  onMakeHappen,
  onShowOnly,
  onScheduleTransactions,
  onRowDoubleClick,
  onUnlinkTransaction,
  onLinkTransactions,
  accountCurrencyMap,
  balances,
  outlooks,
  view = "responsive",
  activeTransactionId,
  onCardClick,
}: TransactionTableProps) => {
  const cardsOnly = view === "cards";
  // Without a window to open, Duplicate adds the copy straight away.
  const duplicate = React.useCallback(
    (transaction: Transaction) =>
      onDuplicate
        ? onDuplicate(transaction)
        : onAddTransaction(duplicateTransactionPayload(transaction)),
    [onDuplicate, onAddTransaction],
  );
  const { t } = useTranslation();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const { selectedCurrency, convertBetweenCurrencies } = useCurrency();
  const navigate = useNavigate();

  // The balance column is optional and remembered on this device.
  const [showBalance, setShowBalance] = useState(
    () => localStorage.getItem("transactions_show_balance") === "1",
  );
  const toggleBalance = () =>
    setShowBalance((current) => {
      localStorage.setItem("transactions_show_balance", current ? "0" : "1");
      return !current;
    });
  const balanceColumn = showBalance && !!balances;

  // Optimization: Calculate today once per render
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // A transfer linked by hand or imported can have no payee text: show the
  // other account instead of "No payee".
  const transferCounterparts = useMemo(
    () => buildTransferCounterparts(allData ?? transactions),
    [allData, transactions],
  );
  const { t: translate } = useTranslation();
  const payeeLabelFor = useCallback(
    (transaction: Transaction) => {
      const other = transaction.transfer_id
        ? transferCounterparts
            .get(transaction.transfer_id)
            ?.find(
              (row) =>
                row.id !== transaction.id &&
                row.account !== transaction.account,
            )?.account
        : undefined;
      // Say which way the money went: an account name on its own, beside a
      // minus sign, reads as if that account had paid.
      if (other && (!transaction.vendor || transaction.vendor === other)) {
        return transaction.amount < 0
          ? translate("transactionsTable.toAccount", {
              account: other,
              defaultValue: "To {{account}}",
            })
          : translate("transactionsTable.fromAccount", {
              account: other,
              defaultValue: "From {{account}}",
            });
      }
      if (transaction.vendor) return transaction.vendor;
      return translate("transactionsTable.noPayee", {
        defaultValue: "No payee",
      });
    },
    [transferCounterparts, translate],
  );

  const isPhone = useIsMobile();

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Use the sorting hook
  const { sortedData, sortConfig, handleHeaderClick, handleHeaderRightClick } =
    useTableSort({
      data: transactions,
      initialSort: { key: "date", direction: "desc" },
      comparators: ORDER_WITHIN_COLUMNS,
    });

  // Scheduled transactions are projected months ahead, so newest-first puts
  // rows from the future at the top and page 1 would hide today's. Open on the
  // page that holds the first row dated today or earlier.
  const todayPage = useMemo(() => {
    if (sortConfig?.key !== "date" || sortConfig.direction !== "desc") return 1;
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const firstPastIndex = sortedData.findIndex(
      (transaction) => new Date(transaction.date) < tomorrow,
    );
    return firstPastIndex > 0 ? Math.floor(firstPastIndex / pageSize) + 1 : 1;
  }, [sortConfig, sortedData, today, pageSize]);
  const todayPageRef = React.useRef(todayPage);
  todayPageRef.current = todayPage;

  // Reset pagination when the list changes shape (e.g. filters applied). A
  // few rows added or removed (Duplicate, Delete) keep the reader where they
  // are, so a copy does not throw them back to the first page.
  const previousIdsRef = React.useRef<Set<string> | null>(null);
  React.useEffect(() => {
    const previous = previousIdsRef.current;
    const ids = new Set(transactions.map((transaction) => transaction.id));
    previousIdsRef.current = ids;
    const [smaller, larger] =
      previous && previous.size <= ids.size
        ? [previous, ids]
        : [ids, previous ?? ids];
    const sameList =
      previous !== null &&
      larger.size - smaller.size <= 20 &&
      Array.from(smaller).every((id) => larger.has(id));
    if (sameList) {
      const lastPage = Math.max(1, Math.ceil(ids.size / pageSize));
      setCurrentPage((page) => Math.min(page, lastPage));
    } else {
      setCurrentPage(todayPageRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions.length]);

  // Calculate Pagination
  const totalItems = sortedData.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const offset = (currentPage - 1) * pageSize;
  const paginatedData = useMemo(
    () => sortedData.slice(offset, offset + pageSize),
    [sortedData, offset, pageSize],
  );

  // Days as headings, while the list goes by date. The totals are of the whole
  // filtered list: a day split over two pages says the same on both.
  const byDay = sortConfig?.key === "date";
  const totals = useMemo(
    () =>
      byDay
        ? dayTotals(
            transactions,
            ({ account, currency }) =>
              accountCurrencyMap?.get(account) || currency || selectedCurrency,
            convertBetweenCurrencies,
            selectedCurrency,
          )
        : new Map<string, DayTotal>(),
    [
      byDay,
      transactions,
      accountCurrencyMap,
      convertBetweenCurrencies,
      selectedCurrency,
    ],
  );
  const startsDay = (index: number) =>
    byDay &&
    (index === 0 ||
      dayOf(paginatedData[index]) !== dayOf(paginatedData[index - 1]));

  // A page break in the middle of a day hides the rest of it: with an account
  // picked, one of two equal transfers looked lost. Say where the rest is.
  const sameDay = (one?: Transaction, other?: Transaction) =>
    byDay && !!one && !!other && dayOf(one) === dayOf(other);
  const dayStartsEarlier = sameDay(sortedData[offset - 1], sortedData[offset]);
  const dayGoesOn = sameDay(
    sortedData[offset + pageSize - 1],
    sortedData[offset + pageSize],
  );
  const listRef = React.useRef<HTMLDivElement>(null);
  const followedDay = React.useRef<string | null>(null);
  const followDay = (day: string, page: number) => {
    followedDay.current = day;
    setCurrentPage(page);
  };
  // To the day itself: on the page before, it is at the very end.
  React.useEffect(() => {
    const day = followedDay.current;
    followedDay.current = null;
    if (!day) return;
    // Cards and table are both in the page; only one of them is shown.
    const headings = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>(`[data-day="${day}"]`) ??
        [],
    );
    const heading =
      headings.find((each) => each.offsetParent !== null) ?? headings[0];
    // The table scrolls sideways in a box of its own, and a scroll margin does
    // not reach past that: at the top it would end up under the page's bar.
    heading?.scrollIntoView?.({
      block: heading.closest("table") ? "center" : "start",
    });
    heading?.focus({ preventScroll: true });
  }, [currentPage]);
  const earlierLink = (index: number) =>
    index === 0 &&
    dayStartsEarlier && (
      <SplitDayLink
        to="previous"
        className="@xl:col-span-2"
        onClick={() => followDay(dayOf(paginatedData[0]), currentPage - 1)}
      />
    );
  const laterLink = dayGoesOn && (
    <SplitDayLink
      to="next"
      className="@xl:col-span-2"
      onClick={() =>
        followDay(dayOf(paginatedData[pageSize - 1]), currentPage + 1)
      }
    />
  );

  // Clip icons: one lookup for the visible page, ids only.
  const visibleIds = useMemo(
    () => paginatedData.filter((t) => !t.is_projected).map((t) => t.id),
    [paginatedData],
  );
  const attachmentIds = useAttachmentIds(visibleIds);
  const [viewing, setViewing] = useState<{ id: string; payee: string } | null>(
    null,
  );
  const { dropFile, confirmDialog: replaceBillDialog } =
    useDropAttachment(attachmentIds);
  const openAttachment = useCallback(
    (transaction: Transaction) =>
      setViewing({ id: transaction.id, payee: transaction.vendor }),
    [],
  );

  // Selection Handlers (Updated for Pagination)
  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const currentIds = paginatedData.map((t) => t.id);
      const allSelected = currentIds.every((id) => prev.has(id));

      const newSet = new Set(prev);
      if (allSelected) {
        currentIds.forEach((id) => newSet.delete(id));
      } else {
        currentIds.forEach((id) => newSet.add(id));
      }
      return newSet;
    });
  }, [paginatedData]);

  const toggleSelect = useCallback(
    (id: string) => {
      // Determine linked IDs first
      const txn = (allData || sortedData).find((t) => t.id === id);
      const idsToToggle = [id];

      // Always toggle pair if it exists (even if hidden)
      if (txn?.transfer_id && !txn.transfer_id.startsWith("split-")) {
        (allData || sortedData).forEach((t) => {
          // Future entries of a repeating transfer share the link: only the
          // other side on the same date belongs to this one.
          if (
            t.transfer_id === txn.transfer_id &&
            t.id !== id &&
            (txn.is_projected
              ? t.is_projected && t.date === txn.date
              : !t.is_projected)
          ) {
            idsToToggle.push(t.id);
          }
        });
      }

      setSelectedIds((prev) => {
        const newSelected = new Set(prev);
        const isSelected = prev.has(id);

        idsToToggle.forEach((targetId) => {
          if (isSelected) {
            newSelected.delete(targetId);
          } else {
            newSelected.add(targetId);
          }
        });

        return newSelected;
      });
    },
    [sortedData, allData],
  );

  // From a ticked row's menu the choice covers every ticked row. Kept in a
  // ref so the memoised rows do not redraw each time the ticks change.
  const dateChoiceRef = React.useRef<
    (transaction: Transaction, choice: DateChoice) => void
  >(() => {});
  dateChoiceRef.current = (transaction, choice) => {
    const picked = selectedIds.has(transaction.id)
      ? sortedData.filter(
          (t) =>
            selectedIds.has(t.id) && (choice === "copy" || !t.is_projected),
        )
      : [transaction];
    // A transfer moves or copies as one: the other side follows.
    const seen = new Set<string>();
    const rows = picked.filter((t) => {
      if (!t.transfer_id) return true;
      if (seen.has(t.transfer_id)) return false;
      seen.add(t.transfer_id);
      return true;
    });
    if (choice === "copy") onCopyToToday?.(rows);
    else if (choice === "happen") onMakeHappen?.(rows);
    else onMove?.(rows, format(addDays(new Date(), choice), "yyyy-MM-dd"));
    setSelectedIds(new Set());
  };
  const chooseDate = useCallback(
    (transaction: Transaction, choice: DateChoice) =>
      dateChoiceRef.current(transaction, choice),
    [],
  );

  // Bulk Actions
  const handleBulkDelete = () => {
    const toDelete = sortedData
      .filter((t) => selectedIds.has(t.id))
      .map((t) => ({ id: t.id, transfer_id: t.transfer_id || undefined }));

    onDeleteTransactions(toDelete);
    setSelectedIds(new Set());
  };

  const handleBulkDuplicate = () => {
    const toDuplicate = sortedData.filter((t) => selectedIds.has(t.id));
    // Both halves of a transfer may be selected; one copy of the pair is
    // enough, because adding a transfer creates both sides.
    const copiedTransfers = new Set<string>();
    toDuplicate.forEach((t) => {
      if (t.transfer_id) {
        if (copiedTransfers.has(t.transfer_id)) return;
        copiedTransfers.add(t.transfer_id);
      }
      onAddTransaction({
        ...duplicateTransactionPayload(t),
        date: new Date().toISOString(),
      });
    });
    setSelectedIds(new Set());
    toast({
      title: t("transactionsTable.duplicated.title", {
        defaultValue: "Duplicated",
      }),
      description: t("transactionsTable.duplicated.description", {
        count: toDuplicate.length,
        defaultValue: "{{count}} transactions duplicated.",
      }),
    });
  };

  const handleBulkSchedule = () => {
    const toSchedule = sortedData.filter((t) => selectedIds.has(t.id));
    if (onScheduleTransactions) {
      onScheduleTransactions(toSchedule, () => setSelectedIds(new Set()));
    }
  };

  const numSelected = selectedIds.size;

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  // Helper to check if all current page items are selected
  const allCurrentPageSelected =
    paginatedData.length > 0 &&
    paginatedData.every((t) => selectedIds.has(t.id));

  const pageStatus = translate("management.status.page", {
    page: currentPage,
    total: totalPages,
    defaultValue: "Page {{page}} of {{total}}",
  });

  return (
    <div className="space-y-4">
      <div ref={listRef}>
        {/* Mobile View */}
        {/* The cards sit in one column, and in two from 576px of list width
          (a container query, so the list inside the split's narrow pane stays
          one column while a 768px tablet gets two cards per row). */}
        <div
          className={cn("@container", cardsOnly ? "" : "block md:hidden")}
          data-testid="transaction-card-list"
        >
          <div className="grid items-start gap-3 @xl:grid-cols-2 [&>*]:min-w-0">
            {sortedData.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground border rounded-md @xl:col-span-2">
                <EmptyState kind="transactions" />
              </div>
            ) : (
              paginatedData.map((transaction, index) => (
                <React.Fragment key={transaction.id}>
                  {startsDay(index) && (
                    <DayHeading
                      day={dayOf(transaction)}
                      total={totals.get(dayOf(transaction))}
                      className="@xl:col-span-2"
                    />
                  )}
                  {earlierLink(index)}
                  <TransactionMobileCard
                    outlook={outlooks?.get(transaction.id)}
                    underHeading={byDay}
                    showBalance={balanceColumn}
                    balance={balances?.get(transaction.id)}
                    transaction={transaction}
                    isSelected={selectedIds.has(transaction.id)}
                    isActive={activeTransactionId === transaction.id}
                    onCardClick={onCardClick}
                    onToggleSelect={toggleSelect}
                    onRowDoubleClick={onRowDoubleClick}
                    onUnlinkTransaction={onUnlinkTransaction}
                    onShowOnly={onShowOnly}
                    onDateChoice={
                      onMove || onMakeHappen ? chooseDate : undefined
                    }
                    onDuplicate={duplicate}
                    onScheduleTransactions={onScheduleTransactions}
                    onDeleteTransactions={onDeleteTransactions}
                    accountCurrencyMap={accountCurrencyMap}
                    selectedCurrency={selectedCurrency}
                    today={today}
                    navigate={navigate}
                    toast={toast}
                    isValidTransfer={
                      !!(
                        transaction.transfer_id &&
                        !transaction.transfer_id.startsWith("split-")
                      )
                    }
                    selectionActive={numSelected > 0}
                    payeeLabel={payeeLabelFor(transaction)}
                    hasAttachment={attachmentIds.has(transaction.id)}
                    onOpenAttachment={openAttachment}
                    onDropFile={dropFile}
                  />
                </React.Fragment>
              ))
            )}
            {laterLink}
          </div>
        </div>

        {/* Desktop View */}
        <div
          className={cardsOnly ? "hidden" : "hidden md:block rounded-md border"}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={allCurrentPageSelected}
                    onCheckedChange={toggleSelectAll}
                    aria-label={t("transactionsTable.selectAllPage", {
                      defaultValue: "Select all transactions on this page",
                    })}
                  />
                </TableHead>
                <SortableHeader
                  label={t("transactionsTable.headers.date", {
                    defaultValue: "Date",
                  })}
                  sortKey="date"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                />
                <SortableHeader
                  label={t("transactionsTable.headers.category", {
                    defaultValue: "Category",
                  })}
                  sortKey="category"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                  className="text-slate-800 dark:text-slate-200 font-semibold"
                />
                <SortableHeader
                  label={t("transactionsTable.headers.payee", {
                    defaultValue: "Payee",
                  })}
                  sortKey="vendor"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                  className="text-slate-800 dark:text-slate-200 font-semibold"
                />
                <SortableHeader
                  label={t("transactionsTable.headers.account", {
                    defaultValue: "Account",
                  })}
                  sortKey="account"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                  className="text-slate-800 dark:text-slate-200 font-semibold"
                />
                <SortableHeader
                  label={t("transactionsTable.headers.notes", {
                    defaultValue: "Notes",
                  })}
                  sortKey="remarks"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                  className="text-slate-800 dark:text-slate-200 font-semibold"
                />
                <SortableHeader
                  label={t("transactionsTable.headers.amount", {
                    defaultValue: "Amount",
                  })}
                  sortKey="amount"
                  sortConfig={sortConfig}
                  onSort={handleHeaderClick}
                  onSortReset={handleHeaderRightClick}
                  className="text-right text-slate-800 dark:text-slate-200 font-semibold"
                />
                {balanceColumn && (
                  <TableHead className="text-right text-slate-800 dark:text-slate-200 font-semibold">
                    {t("transactionsTable.headers.balance", {
                      defaultValue: "Balance",
                    })}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={balanceColumn ? 8 : 7}
                    className="text-center py-10 text-muted-foreground"
                  >
                    <EmptyState kind="transactions" />
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((transaction, index) => (
                  <React.Fragment key={transaction.id}>
                    {startsDay(index) && (
                      <TableRow
                        data-day-row=""
                        className="bg-muted/60 hover:bg-muted/60"
                      >
                        <TableCell
                          colSpan={balanceColumn ? 8 : 7}
                          className="py-2"
                        >
                          <DayHeading
                            day={dayOf(transaction)}
                            total={totals.get(dayOf(transaction))}
                          />
                          {earlierLink(index)}
                        </TableCell>
                      </TableRow>
                    )}
                    <TransactionRow
                      outlook={outlooks?.get(transaction.id)}
                      transaction={transaction}
                      showBalance={balanceColumn}
                      balance={balances?.get(transaction.id)}
                      isSelected={selectedIds.has(transaction.id)}
                      onToggleSelect={toggleSelect}
                      onRowDoubleClick={onRowDoubleClick}
                      onUnlinkTransaction={onUnlinkTransaction}
                      onShowOnly={onShowOnly}
                      onDateChoice={
                        onMove || onMakeHappen ? chooseDate : undefined
                      }
                      onDuplicate={duplicate}
                      onScheduleTransactions={onScheduleTransactions}
                      onDeleteTransactions={onDeleteTransactions}
                      accountCurrencyMap={accountCurrencyMap}
                      selectedCurrency={selectedCurrency}
                      today={today}
                      navigate={navigate}
                      toast={toast}
                      isValidTransfer={
                        !!(
                          transaction.transfer_id &&
                          !transaction.transfer_id.startsWith("split-")
                        )
                      }
                      payeeLabel={payeeLabelFor(transaction)}
                      hasAttachment={attachmentIds.has(transaction.id)}
                      onOpenAttachment={openAttachment}
                      onDropFile={dropFile}
                    />
                  </React.Fragment>
                ))
              )}
              {laterLink && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={balanceColumn ? 8 : 7} className="py-0">
                    {laterLink}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="contents pager-dock-wide md:flex md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-x-4">
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground md:order-1">
            <span>
              {t("transactionsTable.rowsPerPage", {
                defaultValue: "Rows per page",
              })}
            </span>
            <Select
              value={pageSize.toString()}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setCurrentPage(1); // Reset to first page when changing size
              }}
            >
              <SelectTrigger
                className="h-8 w-[70px]"
                aria-label={t("transactionsTable.rowsPerPage", {
                  defaultValue: "Rows per page",
                })}
              >
                <SelectValue placeholder={pageSize.toString()} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 50, 100].map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {balances && (
              <Button
                type="button"
                variant={showBalance ? "secondary" : "outline"}
                size="sm"
                aria-pressed={showBalance}
                onClick={toggleBalance}
              >
                {showBalance
                  ? t("transactionsTable.hideBalance", {
                      defaultValue: "Hide balance",
                    })
                  : t("transactionsTable.showBalance", {
                      defaultValue: "Show balance",
                    })}
              </Button>
            )}
            {!isPhone && (
              <>
                <div className="h-4 w-px bg-border mx-2" />
                <span>{pageStatus}</span>
              </>
            )}
          </div>

          {/* On a phone the two dock together; on a wide screen the bar gets a
              row of its own above the page buttons. */}
          <div className="pager-dock-phone space-y-2 md:contents">
            {/* Below the list, so that ticking a row never moves the rows. */}
            <div
              className={`app-table-toolbar @container md:basis-full ${
                numSelected > 0
                  ? "app-table-toolbar-active"
                  : "app-table-toolbar-idle"
              } ${numSelected === 0 ? "hidden" : ""}`}
            >
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-live="polite"
                    className="min-w-0 px-1 text-sm font-medium"
                  >
                    {t("management.status.selected", {
                      count: numSelected,
                      defaultValue: "{{count}} selected",
                    })}
                  </span>
                  <div className="h-4 w-px bg-border" />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedIds(new Set())}
                    disabled={numSelected === 0}
                    className="h-10 w-10 p-0 disabled:pointer-events-none disabled:opacity-45 @2xl:h-9 @2xl:w-auto @2xl:px-3"
                    title={t("management.actions.clearSelection", {
                      defaultValue: "Clear selection",
                    })}
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">
                      {t("management.actions.clearSelection", {
                        defaultValue: "Clear selection",
                      })}
                    </span>
                    <span className="hidden @2xl:inline @2xl:ml-1">
                      {t("management.actions.clear", { defaultValue: "Clear" })}
                    </span>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={handleBulkDelete}
                    disabled={numSelected === 0}
                    className="h-10 w-10 p-0 disabled:pointer-events-none disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 @2xl:h-9 @2xl:w-auto @2xl:px-3"
                    title={t("management.actions.deleteSelected", {
                      defaultValue: "Delete selected",
                    })}
                  >
                    <Trash className="h-4 w-4" />
                    <span className="sr-only">
                      {t("management.actions.deleteSelected", {
                        defaultValue: "Delete selected",
                      })}
                    </span>
                    <span className="hidden @2xl:inline @2xl:ml-1">
                      {t("management.actions.delete", {
                        defaultValue: "Delete",
                      })}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleBulkDuplicate}
                    disabled={numSelected === 0}
                    className="h-10 w-10 p-0 disabled:pointer-events-none disabled:opacity-45 @2xl:h-9 @2xl:w-auto @2xl:px-3"
                    title={t("transactionsTable.duplicateSelected", {
                      defaultValue: "Duplicate selected",
                    })}
                  >
                    <Copy className="h-4 w-4" />
                    <span className="sr-only">
                      {t("transactionsTable.duplicateSelected", {
                        defaultValue: "Duplicate selected",
                      })}
                    </span>
                    <span className="hidden @2xl:inline @2xl:ml-1">
                      {t("transactionsTable.duplicate", {
                        defaultValue: "Duplicate",
                      })}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleBulkSchedule}
                    disabled={numSelected === 0}
                    className="h-10 w-10 p-0 disabled:pointer-events-none disabled:opacity-45 @2xl:h-9 @2xl:w-auto @2xl:px-3"
                    title={t("transactionsTable.scheduleSelected", {
                      defaultValue: "Schedule selected",
                    })}
                  >
                    <CalendarClock className="h-4 w-4" />
                    <span className="sr-only">
                      {t("transactionsTable.scheduleSelected", {
                        defaultValue: "Schedule selected",
                      })}
                    </span>
                    <span className="hidden @2xl:inline @2xl:ml-1">
                      {t("transactionsTable.schedule", {
                        defaultValue: "Schedule",
                      })}
                    </span>
                  </Button>
                  {onLinkTransactions && (
                    <Button
                      size="sm"
                      variant="default"
                      className="h-10 w-10 bg-blue-600 p-0 text-white hover:bg-blue-700 disabled:pointer-events-none disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground @2xl:h-9 @2xl:w-auto @2xl:px-3"
                      disabled={numSelected !== 2}
                      title={t("transactionsTable.linkPairTitle", {
                        defaultValue: "Link selected pair",
                      })}
                      onClick={() => {
                        const ids = Array.from(selectedIds);
                        if (ids.length === 2 && onLinkTransactions) {
                          onLinkTransactions(ids[0], ids[1]);
                          setSelectedIds(new Set()); // Clear selection after linking
                        }
                      }}
                    >
                      <Link className="h-4 w-4" />
                      <span className="sr-only">
                        {t("transactionsTable.linkPairTitle", {
                          defaultValue: "Link selected pair",
                        })}
                      </span>
                      <span className="hidden @2xl:inline @2xl:ml-1">
                        {t("transactionsTable.linkPair", {
                          defaultValue: "Link pair",
                        })}
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <Pagination className="w-full justify-center pr-16 md:order-2 md:ml-auto md:w-auto md:justify-end md:pr-0">
              <PaginationContent className="w-full justify-between sm:w-auto sm:justify-start">
                <PaginationItem>
                  <PaginationFirst
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="h-9 w-9 p-0 sm:w-auto sm:px-2.5 [&_span]:hidden sm:[&_span]:inline"
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-9 w-9 p-0 sm:w-auto sm:px-2.5 [&_span]:hidden sm:[&_span]:inline"
                  />
                </PaginationItem>

                {/* Simple Page Indicator / Jumper could go here, but focusing on Nav controls for now */}

                {isPhone && (
                  <PaginationItem className="text-sm text-muted-foreground">
                    {pageStatus}
                  </PaginationItem>
                )}
                <PaginationItem>
                  <PaginationNext
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="h-9 w-9 p-0 sm:w-auto sm:px-2.5 [&_span]:hidden sm:[&_span]:inline"
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLast
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="h-9 w-9 p-0 sm:w-auto sm:px-2.5 [&_span]:hidden sm:[&_span]:inline"
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}
      <AttachmentViewerDialog
        transactionId={viewing?.id ?? null}
        payee={viewing?.payee ?? ""}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      {replaceBillDialog}
    </div>
  );
};

export default TransactionTable;
