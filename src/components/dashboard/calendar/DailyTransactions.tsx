import { categoryPathLabel } from "@/utils/categoryPath";
import React, { useMemo } from "react";
import { format } from "date-fns";
import { Account, Transaction, Budget } from "@/types/dataProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { CalendarClock } from "lucide-react";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { getBudgetImpact } from "@/utils/budgetImpact";

interface DailyTransactionsProps {
  date: Date | null;
  transactions: Transaction[];
  budgets: Budget[];
}

export const DailyTransactions: React.FC<DailyTransactionsProps> = ({
  date,
  transactions,
  budgets,
}) => {
  const { accounts, vendors } = useTransactions();
  const { convertBetweenCurrencies } = useCurrency();

  const dailyTransactions = useMemo(() => {
    // Sort: Scheduled (Projected) first, then Actual
    return [...transactions].sort((a, b) => {
      if (a.is_projected && !b.is_projected) return -1;
      if (!a.is_projected && b.is_projected) return 1;
      return 0;
    });
  }, [transactions]);

  if (!date) {
    return (
      <Card className="h-full overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle as="h2" className="text-lg sm:text-xl">
            Transaction details
          </CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground flex items-center justify-center h-[200px]">
          Select a date to view transactions
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col overflow-hidden lg:h-full">
      <CardHeader className="shrink-0 border-b border-border/60 pb-4">
        <CardTitle as="h2" className="text-lg leading-tight sm:text-xl">
          Transactions for {format(date, "MMMM d, yyyy")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 p-0">
        <ScrollArea className="lg:h-full">
          <div className="space-y-3 p-4 sm:space-y-4">
            {dailyTransactions.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No transactions on this date.
              </div>
            ) : (
              dailyTransactions.map((t) => {
                const found = getBudgetImpact(
                  t,
                  budgets,
                  // Only the id and type are read, which payees carry.
                  accounts as unknown as Account[],
                  vendors,
                  convertBetweenCurrencies,
                );
                const impact = found && { ...found, isExpense: t.amount < 0 };
                const isTransfer = t.category === "Transfer";
                const isExpense = t.amount < 0;
                const isProjected = t.is_projected;

                return (
                  <div
                    key={t.id}
                    className={cn(
                      "flex flex-col space-y-2 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50",
                      isProjected &&
                        "italic text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 border-dashed",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-center gap-2">
                          {isProjected && (
                            <CalendarClock className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                          )}
                          <span className="min-w-0 break-words font-semibold">
                            {isTransfer
                              ? isExpense
                                ? `${t.account} \u2192 ${t.vendor}`
                                : `${t.vendor} \u2192 ${t.account}`
                              : t.vendor}
                          </span>
                        </div>
                        <span className="break-words text-xs text-muted-foreground">
                          {!isTransfer && (
                            <>
                              <span className="font-medium text-foreground/70">
                                {t.account}
                              </span>
                              {" \u2022 "}
                            </>
                          )}
                          {categoryPathLabel(t.category, t.sub_category || "")}
                        </span>
                      </div>
                      <div
                        className={cn(
                          // An amount never wraps, so the minus sign stays with it.
                          "shrink-0 whitespace-nowrap font-bold tabular-nums",
                          isExpense
                            ? "text-red-600 dark:text-red-400"
                            : "text-green-700 dark:text-green-400",
                          isProjected && "text-slate-500 dark:text-slate-400",
                        )}
                      >
                        {new Intl.NumberFormat("en-US", {
                          style: "currency",
                          currency: t.currency,
                        }).format(t.amount)}
                      </div>
                    </div>

                    {/* Budget Impact Section */}
                    {impact && !isTransfer && (
                      <div
                        className={cn(
                          "mt-2 text-xs p-2 rounded flex items-center justify-between gap-3",
                          impact.isExpense
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                            : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                          isProjected &&
                            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
                        )}
                      >
                        <span>
                          Impact on <strong>{impact.name}</strong> Budget
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-bold">
                          {impact.percent.toFixed(1)}% usage
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
