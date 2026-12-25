import { useSteadyHeight } from "@/hooks/useSteadyHeight";
import { EmptyState } from "@/components/feedback/EmptyState";
import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge, badgeVariants } from "@/components/ui/badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useCurrency } from "@/contexts/CurrencyContext";
import { cn } from "@/lib/utils";
import { formatDisplayDate } from "@/utils/dateFormat";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Copy,
  MoreHorizontal,
  Pencil,
  Trash,
  PlayCircle,
  X,
  Link,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTransactions } from "@/contexts/TransactionsContext";
import { ScheduledTransaction } from "@/types/dataProvider";
import { hasScheduleEnded } from "@/utils/scheduleUtils";
import { repeatLabel } from "@/utils/repeatLabel";
import { SwipeableCard } from "@/components/cards/SwipeableCard";
import type { CardAction } from "@/components/cards/cardActions";

interface ScheduledTransactionsTableProps {
  transactions: ScheduledTransaction[];
  onEdit?: (transaction: ScheduledTransaction) => void;
  onDelete?: (id: string) => void;
  onBulkDelete?: (ids: string[]) => void;
  onProcessToday?: (transaction: ScheduledTransaction) => void;
  onUnlink?: (transferId: string) => void;
  /** Adds a copy of the schedule (menus and the phone card's swipe right). */
  onDuplicate?: (transaction: ScheduledTransaction) => void;
}

export function ScheduledTransactionsTable({
  transactions = [],
  onEdit,
  onDelete,
  onBulkDelete,
  onProcessToday,
  onUnlink,
  onDuplicate,
}: ScheduledTransactionsTableProps) {
  const { t, i18n } = useTranslation();
  const { accountCurrencyMap } = useTransactions();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = React.useState(1);
  const transactionsPerPage = 10;

  // A schedule has ended once its next occurrence would fall after the end
  // date: the startup scheduler stops creating transactions for it.
  const isEnded = (transaction: ScheduledTransaction) =>
    hasScheduleEnded(transaction.end_date, new Date(transaction.date));

  // The next date means nothing once a schedule has ended, so show the marker
  // and the date it stopped instead of an overdue "next" date.
  const renderNextDate = (transaction: ScheduledTransaction) => {
    if (!isEnded(transaction))
      return formatDisplayDate(transaction.date, i18n.language);
    const endDate = formatDisplayDate(
      transaction.end_date as string,
      i18n.language,
    );
    return (
      <span
        className="inline-flex flex-wrap items-center gap-2"
        title={t("scheduled.table.endedTitle", {
          date: endDate,
          defaultValue:
            "Ended on {{date}}. It will not create any more transactions.",
        })}
      >
        <Badge variant="secondary" className="text-xs font-normal">
          {t("scheduled.table.ended", { defaultValue: "Ended" })}
        </Badge>
        <span className="text-slate-500 dark:text-slate-400">{endDate}</span>
      </span>
    );
  };

  // One action list per phone card for the swipe buttons, the "…" menu and
  // long press, in the menu's order. Only actions with a handler appear.
  const cardActionsFor = (transaction: ScheduledTransaction) => {
    // The revealed swipe buttons name the payee for screen readers.
    const payeeName =
      transaction.vendor ||
      t("scheduled.table.unknown", { defaultValue: "Unknown" });
    const duplicate: CardAction | undefined = onDuplicate && {
      id: "duplicate",
      label: t("scheduled.table.duplicate", { defaultValue: "Duplicate" }),
      ariaLabel: t("management.actions.duplicateNamed", {
        name: payeeName,
        defaultValue: "Duplicate {{name}}",
      }),
      icon: Copy,
      onSelect: () => onDuplicate(transaction),
    };
    const remove: CardAction | undefined = onDelete && {
      id: "delete",
      label: t("scheduled.table.delete", { defaultValue: "Delete" }),
      ariaLabel: t("management.actions.deleteNamed", {
        name: payeeName,
        defaultValue: "Delete {{name}}",
      }),
      icon: Trash,
      destructive: true,
      onSelect: () => onDelete(transaction.id),
    };
    const menu: CardAction[] = [];
    if (onProcessToday) {
      menu.push({
        id: "make-happen-today",
        label: t("scheduled.table.makeHappenToday", {
          defaultValue: "Make happen today",
        }),
        icon: PlayCircle,
        onSelect: () => onProcessToday(transaction),
      });
    }
    if (onEdit) {
      menu.push({
        id: "edit",
        label: t("scheduled.table.edit", { defaultValue: "Edit" }),
        icon: Pencil,
        onSelect: () => onEdit(transaction),
      });
    }
    if (duplicate) menu.push(duplicate);
    if (remove) menu.push(remove);
    return { duplicate, remove, menu };
  };

  const handleAccountClick = (accountName: string) => {
    navigate("/transactions", { state: { filterAccount: accountName } });
  };

  const handleVendorClick = (vendorName: string) => {
    const isAccount = accountCurrencyMap.has(vendorName);
    const filterKey = isAccount ? "filterAccount" : "filterVendor";
    navigate("/transactions", { state: { [filterKey]: vendorName } });
  };

  const handleCategoryClick = (categoryName: string) => {
    navigate("/transactions", { state: { filterCategory: categoryName } });
  };

  const indexOfLastTransaction = currentPage * transactionsPerPage;
  const indexOfFirstTransaction = indexOfLastTransaction - transactionsPerPage;
  const currentTransactions = transactions.slice(
    indexOfFirstTransaction,
    indexOfLastTransaction,
  );

  const totalPages = Math.ceil(transactions.length / transactionsPerPage);
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const listRef = useSteadyHeight<HTMLDivElement>(
    currentTransactions.length === transactionsPerPage,
  );

  React.useEffect(() => {
    setCurrentPage(1);
  }, [transactions]);

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());

  // Selection Handlers
  const toggleSelectAll = () => {
    // "Select All" means select ALL filtered transactions (as per user request)
    if (selectedIds.size === transactions.length && transactions.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((t) => t.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);

    const txn = transactions.find((t) => t.id === id);
    const idsToToggle = [id];

    // If part of a transfer, find pair
    if (txn?.transfer_id) {
      const pair = transactions.find(
        (t) => t.transfer_id === txn.transfer_id && t.id !== id,
      );
      if (pair) idsToToggle.push(pair.id);
    }

    const isSelected = selectedIds.has(id);

    idsToToggle.forEach((targetId) => {
      if (isSelected) newSelected.delete(targetId);
      else newSelected.add(targetId);
    });

    setSelectedIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (onBulkDelete) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
    } else if (onDelete) {
      // Fallback to loop if no bulk handler
      selectedIds.forEach((id) => onDelete(id));
      setSelectedIds(new Set());
    }
  };

  // Safety check
  if (!accountCurrencyMap) {
    console.error(
      "ScheduledTransactionsTable: accountCurrencyMap is missing from context.",
    );
    return (
      <div className="p-4 text-red-600 dark:text-red-400">
        {t("scheduled.table.contextError", {
          defaultValue: "Error loading table context.",
        })}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bulk Toolbar */}
      <div
        className={`app-table-toolbar ${
          selectedIds.size > 0
            ? "app-table-toolbar-active"
            : // Nothing selected: an empty "0 selected" bar only takes space.
              "app-table-toolbar-idle hidden"
        }`}
      >
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="px-1 text-sm font-medium">
              {t("scheduled.table.selected", {
                count: selectedIds.size,
                defaultValue: "{{count}} selected",
              })}
            </span>
            <div className="h-4 w-px bg-border" />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
              disabled={selectedIds.size === 0}
              className="h-10 w-10 p-0 disabled:pointer-events-none disabled:opacity-45 sm:h-9 sm:w-auto sm:px-3"
              title={t("scheduled.table.clearSelection", {
                defaultValue: "Clear selection",
              })}
            >
              <X className="h-4 w-4" />
              <span className="sr-only">
                {t("scheduled.table.clearSelection", {
                  defaultValue: "Clear selection",
                })}
              </span>
              <span className="hidden sm:inline sm:ml-1">
                {t("scheduled.table.clear", { defaultValue: "Clear" })}
              </span>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={handleBulkDelete}
              disabled={selectedIds.size === 0}
              className="h-10 w-10 p-0 disabled:pointer-events-none disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 sm:h-9 sm:w-auto sm:px-3"
              title={t("scheduled.table.deleteSelected", {
                defaultValue: "Delete selected",
              })}
            >
              <Trash className="h-4 w-4" />
              <span className="sr-only">
                {t("scheduled.table.deleteSelected", {
                  defaultValue: "Delete selected",
                })}
              </span>
              <span className="hidden sm:inline sm:ml-1">
                {t("scheduled.table.delete", { defaultValue: "Delete" })}
              </span>
            </Button>
          </div>
        </div>
      </div>

      <div ref={listRef} className="space-y-4">
        {/* Mobile View */}
        <div className="block md:hidden space-y-4">
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-slate-500 bg-white/50 dark:bg-black/20 backdrop-blur-sm rounded-md border">
              <EmptyState kind="scheduled" />
            </div>
          ) : (
            currentTransactions.map((transaction, index) => {
              if (!transaction) return null;
              const currentAccountCurrency =
                accountCurrencyMap.get(transaction.account) ||
                transaction.currency ||
                "USD";

              const cardActions = cardActionsFor(transaction);
              const payeeName =
                transaction.vendor ||
                t("scheduled.table.unknown", { defaultValue: "Unknown" });

              return (
                <SwipeableCard
                  key={transaction.id || `sched-txn-${index}`}
                  // The card's own corners, so the sliding layer (the page
                  // colour, which the translucent card sits on) never shows
                  // square corners behind it.
                  className="rounded-xl"
                  leftAction={cardActions.remove}
                  rightAction={cardActions.duplicate}
                  menuActions={cardActions.menu}
                  menuButtonLabel={
                    cardActions.menu.length > 0
                      ? t("cardGestures.moreActionsFor", {
                          name: payeeName,
                          defaultValue: "More actions for {{name}}",
                        })
                      : undefined
                  }
                  // While anything is selected the list is in bulk mode.
                  disabled={selectedIds.size > 0}
                >
                  {({ menuButton }) => (
                    <div
                      className={`app-mobile-row p-3 bg-white/50 backdrop-blur-sm dark:bg-black/20 ${
                        selectedIds.has(transaction.id)
                          ? "app-row-selected"
                          : ""
                      } ${isEnded(transaction) ? "italic bg-slate-50/50 dark:bg-slate-900/50" : ""} ${onEdit ? "cursor-pointer" : ""}`}
                      // A tap opens the bill, as a transaction card does.
                      onClick={(e) => {
                        if (
                          (e.target as HTMLElement).closest(
                            "button, a, input, [role='checkbox']",
                          ) ||
                          window.getSelection()?.toString()
                        ) {
                          return;
                        }
                        onEdit?.(transaction);
                      }}
                    >
                      {/* One fixed layout, about 110px tall: payee, amount and
                        the "…" menu on the first line, then date, repeat and
                        account as one flowing line, then the category chips.
                        The line wraps (never a two-column grid) so Larger
                        text on a 360px phone cannot push a date into the
                        next fact. */}
                      <div className="flex min-w-0 items-start gap-3">
                        <Checkbox
                          checked={selectedIds.has(transaction.id)}
                          onCheckedChange={() => toggleSelect(transaction.id)}
                          aria-label={t("scheduled.table.selectOne", {
                            name: transaction.vendor,
                            defaultValue:
                              "Select scheduled transaction for {{name}}",
                          })}
                          className="touch-target mt-1 flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-start gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <span className="min-w-0 break-words text-base font-bold leading-snug text-slate-800 dark:text-slate-100">
                                {transaction.vendor ||
                                  t("scheduled.table.unknown", {
                                    defaultValue: "Unknown",
                                  })}
                              </span>
                              {transaction.transfer_id && (
                                <Link className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                              )}
                            </div>
                            <span
                              className={`whitespace-nowrap text-lg font-bold tabular-nums ${transaction.amount > 0 ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
                            >
                              {formatCurrency(
                                transaction.amount,
                                currentAccountCurrency,
                              )}
                            </span>
                            {/* The button is 44px tall; the negative margins
                              keep it from making the line taller. */}
                            <div
                              className="-mr-2 -my-3 shrink-0"
                              onClick={(event) => event.stopPropagation()}
                            >
                              {menuButton}
                            </div>
                          </div>

                          <div
                            data-schedule-facts=""
                            className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-slate-600 dark:text-slate-400"
                          >
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {renderNextDate(transaction)}
                            </span>
                            <span>
                              {transaction.frequency
                                ? repeatLabel(transaction.frequency, t)
                                : t("scheduled.table.na", {
                                    defaultValue: "N/A",
                                  })}
                            </span>
                            <span className="min-w-0 break-words">
                              {transaction.account ||
                                t("scheduled.table.unknown", {
                                  defaultValue: "Unknown",
                                })}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                badgeVariants({ variant: "outline" }),
                                "text-xs",
                              )}
                            >
                              {transaction.category ||
                                t("scheduled.table.uncategorized", {
                                  defaultValue: "Uncategorized",
                                })}
                            </span>
                            {transaction.sub_category && (
                              <Badge variant="secondary" className="text-xs">
                                {transaction.sub_category}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </SwipeableCard>
              );
            })
          )}
        </div>

        {/* Desktop View */}
        <div className="hidden md:block rounded-md border bg-white/50 dark:bg-black/20 backdrop-blur-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={
                      transactions.length > 0 &&
                      selectedIds.size === transactions.length
                    }
                    onCheckedChange={toggleSelectAll}
                    aria-label={t("scheduled.table.selectAll", {
                      defaultValue: "Select all scheduled transactions",
                    })}
                  />
                </TableHead>
                <TableHead className="whitespace-nowrap text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.nextDate", {
                    defaultValue: "Next date",
                  })}
                </TableHead>
                <TableHead className="hidden min-[1100px]:table-cell text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.frequency", {
                    defaultValue: "Repeats",
                  })}
                </TableHead>
                <TableHead className="text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.vendorAccount", {
                    defaultValue: "Payee / account",
                  })}
                </TableHead>
                <TableHead className="text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.category", {
                    defaultValue: "Category",
                  })}
                </TableHead>
                <TableHead className="hidden min-[1100px]:table-cell text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.subCategory", {
                    defaultValue: "Sub-category",
                  })}
                </TableHead>
                <TableHead className="text-right text-slate-800 dark:text-slate-200 font-semibold">
                  {t("scheduled.table.headers.amount", {
                    defaultValue: "Amount",
                  })}
                </TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-10 text-slate-500"
                  >
                    <EmptyState kind="scheduled" />
                  </TableCell>
                </TableRow>
              ) : (
                currentTransactions.map((transaction, index) => {
                  // Defensive coding against incomplete data
                  if (!transaction) return null;

                  const currentAccountCurrency =
                    accountCurrencyMap.get(transaction.account) ||
                    transaction.currency ||
                    "USD";

                  return (
                    <ContextMenu key={transaction.id || `sched-txn-${index}`}>
                      <ContextMenuTrigger asChild>
                        <TableRow
                          className={`group cursor-pointer hover:bg-muted/50 ${selectedIds.has(transaction.id) ? "bg-muted" : ""} ${isEnded(transaction) ? "italic bg-slate-50/50 dark:bg-slate-900/50" : ""}`}
                          tabIndex={0}
                          onClick={() => onEdit && onEdit(transaction)}
                          onKeyDown={(e) => {
                            if (
                              e.key === "Enter" &&
                              e.target === e.currentTarget
                            ) {
                              onEdit?.(transaction);
                            }
                          }}
                        >
                          <TableCell
                            className="w-[40px]"
                            onClick={(e: React.MouseEvent) =>
                              e.stopPropagation()
                            }
                          >
                            <Checkbox
                              checked={selectedIds.has(transaction.id)}
                              onCheckedChange={() =>
                                toggleSelect(transaction.id)
                              }
                              aria-label={t("scheduled.table.selectOne", {
                                name: transaction.vendor,
                                defaultValue:
                                  "Select scheduled transaction for {{name}}",
                              })}
                            />
                          </TableCell>
                          {/* The date never breaks across lines; Payee takes
                            the slack instead (it wraps by words). */}
                          <TableCell className="whitespace-nowrap text-slate-700 dark:text-slate-300 font-medium">
                            {renderNextDate(transaction)}
                            {/* Below 1100px the Repeats column is hidden so
                              Payee keeps its room; the repeat sits under the
                              date instead. */}
                            <div className="min-[1100px]:hidden text-xs font-normal text-slate-500 dark:text-slate-400">
                              {transaction.frequency
                                ? repeatLabel(transaction.frequency, t)
                                : t("scheduled.table.na", {
                                    defaultValue: "N/A",
                                  })}
                            </div>
                          </TableCell>
                          <TableCell className="hidden min-[1100px]:table-cell text-slate-500 dark:text-slate-400 text-sm">
                            {transaction.frequency
                              ? repeatLabel(transaction.frequency, t)
                              : t("scheduled.table.na", {
                                  defaultValue: "N/A",
                                })}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              {transaction.transfer_id && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onUnlink)
                                      onUnlink(transaction.transfer_id!);
                                  }}
                                  className="mr-1 p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors group/link"
                                  aria-label={t("scheduled.table.unlinkPair", {
                                    defaultValue: "Unlink pair",
                                  })}
                                  title={t("scheduled.table.unlinkPair", {
                                    defaultValue: "Unlink pair",
                                  })}
                                >
                                  <Link className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 group-hover/link:text-red-500" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVendorClick(transaction.vendor);
                                }}
                                className="appearance-none bg-transparent border-0 p-0 text-left font-medium cursor-pointer hover:text-primary hover:underline text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded-sm"
                              >
                                {transaction.vendor ||
                                  t("scheduled.table.unknown", {
                                    defaultValue: "Unknown",
                                  })}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAccountClick(transaction.account);
                              }}
                              className="appearance-none bg-transparent border-0 p-0 text-left text-sm text-slate-500 dark:text-slate-400 cursor-pointer hover:text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded-sm"
                            >
                              {transaction.account ||
                                t("scheduled.table.unknown", {
                                  defaultValue: "Unknown",
                                })}
                            </button>
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCategoryClick(transaction.category);
                              }}
                              className={cn(
                                badgeVariants({ variant: "outline" }),
                                "text-slate-700 dark:text-slate-300",
                                transaction.category !== "Transfer" &&
                                  "cursor-pointer hover:border-primary",
                              )}
                            >
                              {transaction.category ||
                                t("scheduled.table.uncategorized", {
                                  defaultValue: "Uncategorized",
                                })}
                            </button>
                            {/* Below 1100px the Sub-category column is hidden
                              to give the others room; its badge moves here. */}
                            {transaction.sub_category && (
                              <div className="mt-1 min-[1100px]:hidden">
                                <Badge
                                  variant="outline"
                                  className="text-xs text-slate-700 dark:text-slate-300 font-normal"
                                >
                                  {transaction.sub_category}
                                </Badge>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="hidden min-[1100px]:table-cell">
                            {transaction.sub_category && (
                              <Badge
                                variant="outline"
                                className="text-xs text-slate-700 dark:text-slate-300 font-normal"
                              >
                                {transaction.sub_category}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell
                            className={`whitespace-nowrap tabular-nums text-right font-medium ${transaction.amount > 0 ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
                          >
                            {formatCurrency(
                              transaction.amount,
                              currentAccountCurrency,
                            )}
                          </TableCell>
                          <TableCell
                            onClick={(e: React.MouseEvent) =>
                              e.stopPropagation()
                            }
                          >
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  className="touch-target h-8 w-8 p-0"
                                >
                                  <span className="sr-only">
                                    {t("scheduled.table.openMenu", {
                                      defaultValue: "Open menu",
                                    })}
                                  </span>
                                  <MoreHorizontal className="h-4 w-4 text-slate-500" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>
                                  {t("scheduled.table.actions", {
                                    defaultValue: "Actions",
                                  })}
                                </DropdownMenuLabel>
                                {onProcessToday && (
                                  <DropdownMenuItem
                                    onClick={() => onProcessToday(transaction)}
                                  >
                                    <PlayCircle className="mr-2 h-4 w-4" />{" "}
                                    {t("scheduled.table.makeHappenToday", {
                                      defaultValue: "Make happen today",
                                    })}
                                  </DropdownMenuItem>
                                )}
                                {onEdit && (
                                  <DropdownMenuItem
                                    onClick={() => onEdit(transaction)}
                                  >
                                    <Pencil className="mr-2 h-4 w-4" />{" "}
                                    {t("scheduled.table.edit", {
                                      defaultValue: "Edit",
                                    })}
                                  </DropdownMenuItem>
                                )}
                                {onDuplicate && (
                                  <DropdownMenuItem
                                    onClick={() => onDuplicate(transaction)}
                                  >
                                    <Copy className="mr-2 h-4 w-4" />{" "}
                                    {t("scheduled.table.duplicate", {
                                      defaultValue: "Duplicate",
                                    })}
                                  </DropdownMenuItem>
                                )}
                                {onDelete && (
                                  <DropdownMenuItem
                                    onClick={() => onDelete(transaction.id)}
                                    className="text-destructive-text"
                                  >
                                    <Trash className="mr-2 h-4 w-4" />{" "}
                                    {t("scheduled.table.delete", {
                                      defaultValue: "Delete",
                                    })}
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      </ContextMenuTrigger>
                      <ContextMenuContent>
                        <ContextMenuItem
                          inset
                          onClick={() => toggleSelect(transaction.id)}
                        >
                          {selectedIds.has(transaction.id)
                            ? t("scheduled.table.deselect", {
                                defaultValue: "Deselect",
                              })
                            : t("scheduled.table.select", {
                                defaultValue: "Select",
                              })}
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        {onProcessToday && (
                          <ContextMenuItem
                            onClick={() => onProcessToday(transaction)}
                          >
                            <PlayCircle className="mr-2 h-4 w-4" />{" "}
                            {t("scheduled.table.makeHappenToday", {
                              defaultValue: "Make happen today",
                            })}
                          </ContextMenuItem>
                        )}
                        <ContextMenuSeparator />
                        {onEdit && (
                          <ContextMenuItem onClick={() => onEdit(transaction)}>
                            <Pencil className="mr-2 h-4 w-4" />{" "}
                            {t("scheduled.table.edit", {
                              defaultValue: "Edit",
                            })}
                          </ContextMenuItem>
                        )}
                        {onDuplicate && (
                          <ContextMenuItem
                            onClick={() => onDuplicate(transaction)}
                          >
                            <Copy className="mr-2 h-4 w-4" />{" "}
                            {t("scheduled.table.duplicate", {
                              defaultValue: "Duplicate",
                            })}
                          </ContextMenuItem>
                        )}
                        {onDelete && (
                          <ContextMenuItem
                            onClick={() => onDelete(transaction.id)}
                            className="text-destructive-text"
                          >
                            <Trash className="mr-2 h-4 w-4" />{" "}
                            {t("scheduled.table.delete", {
                              defaultValue: "Delete",
                            })}
                          </ContextMenuItem>
                        )}
                      </ContextMenuContent>
                    </ContextMenu>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={
                    currentPage === 1
                      ? undefined
                      : () => paginate(currentPage - 1)
                  }
                  className={
                    currentPage === 1
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>
              <PaginationItem>
                <span className="px-4 text-sm text-slate-500 dark:text-slate-400">
                  {t("scheduled.table.pageOf", {
                    page: currentPage,
                    total: totalPages,
                    defaultValue: "Page {{page}} of {{total}}",
                  })}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  onClick={
                    currentPage === totalPages
                      ? undefined
                      : () => paginate(currentPage + 1)
                  }
                  className={
                    currentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
