import { formatDateToYYYYMMDD } from "@/lib/utils";
import { AmountInput } from "@/components/ui/amount-input";
import { categoryPathLabel } from "@/utils/categoryPath";
import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { Loader2, Wand2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/contexts/CurrencyContext";
import {
  buildBudgetSuggestions,
  hasActiveMonthlyBudget,
  type SuggestionPeriod,
} from "@/utils/smartBudgetSuggestions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { recordGenerated } from "@/utils/generatedHistory";
import { viewChangesAction } from "@/components/ViewChangesAction";

interface SmartBudgetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

interface SuggestedBudget {
  category: string;
  subCategory?: string;
  typicalSpend: number;
  transactionCount: number;
  isSelected: boolean;
  proposedAmount: number;
}

const PERIODS: SuggestionPeriod[] = [1, 3, 6, 12, "all"];

export function SmartBudgetDialog({
  isOpen,
  onClose,
  onSave,
}: SmartBudgetDialogProps) {
  const { transactions, accountCurrencyMap } = useTransactions();
  const { convertBetweenCurrencies } = useCurrency();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const { t } = useTranslation();
  const { toast } = useToast();

  const [suggestions, setSuggestions] = useState<SuggestedBudget[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Three whole months is long enough to smooth out one odd month and short
  // enough to reflect how you spend now.
  const [period, setPeriod] = useState<SuggestionPeriod>(3);

  const calculateSuggestions = useCallback(async () => {
    setIsCalculating(true);
    // Simulate a brief calculation time for better UX or if we make it async later
    setTimeout(async () => {
      try {
        // Budgets that already run are not offered again.
        const existing = activeLedger?.id
          ? await dataProvider.getBudgetsWithSpending(activeLedger.id)
          : [];
        const ledgerCurrency = activeLedger?.currency || "USD";
        const generatedSuggestions = buildBudgetSuggestions(transactions, {
          period,
          isExcluded: (category, subCategory) =>
            hasActiveMonthlyBudget(existing, category, subCategory),
          toLedgerCurrency: (amount, account, currency) =>
            convertBetweenCurrencies(
              amount,
              accountCurrencyMap.get(account) || currency || ledgerCurrency,
              ledgerCurrency,
            ),
        }).map((suggestion) => ({ ...suggestion, isSelected: true }));
        setSuggestions(generatedSuggestions);
      } catch (error) {
        console.error("Error calculating suggestions:", error);
      } finally {
        setIsCalculating(false);
      }
    }, 500);
  }, [
    transactions,
    period,
    accountCurrencyMap,
    convertBetweenCurrencies,
    activeLedger?.currency,
    activeLedger?.id,
    dataProvider,
  ]);

  useEffect(() => {
    if (isOpen) {
      calculateSuggestions();
    }
  }, [isOpen, calculateSuggestions]);

  const handleCreateBudgets = async () => {
    setIsSaving(true);
    const selectedItems = suggestions.filter((s) => s.isSelected);

    if (selectedItems.length === 0) {
      toast({
        variant: "warning",
        title: t("budgets.smart.noneSelected.title", {
          defaultValue: "No budgets selected",
        }),
        description: t("budgets.smart.noneSelected.description", {
          defaultValue: "Please select at least one budget to create.",
        }),
      });
      setIsSaving(false);
      return;
    }

    try {
      const ledgerId = activeLedger?.id;
      if (!ledgerId) throw new Error("No active ledger selected");

      // Fetch existing budgets to prevent duplicates
      const existingBudgets =
        await dataProvider.getBudgetsWithSpending(ledgerId);

      let createdCount = 0;
      let skippedCount = 0;

      const runId = await recordGenerated(
        dataProvider,
        {
          ledgerId,
          action: "generate_budgets",
          created: selectedItems.map((item) =>
            categoryPathLabel(
              item.category,
              (item.subCategory as string) || "",
            ),
          ),
        },
        async () => {
          for (const item of selectedItems) {
            // Duplicate check: same category + sub_category + frequency + is_goal
            const isDuplicate = hasActiveMonthlyBudget(
              existingBudgets,
              item.category,
              item.subCategory,
            );

            if (isDuplicate) {
              skippedCount++;
              continue;
            }

            const catId = await dataProvider.ensureCategoryExists(
              item.category,
              ledgerId,
            );

            if (!catId) {
              throw new Error(
                `Failed to ensure category exists: ${item.category}`,
              );
            }

            let subCatId = null;
            if (item.subCategory) {
              subCatId = await dataProvider.ensureSubCategoryExists(
                item.subCategory as string,
                catId,
                ledgerId,
              );
            }

            const newBudget: Omit<
              import("@/types/dataProvider").Budget,
              "id" | "spent_amount"
            > = {
              user_id: ledgerId,
              category_id: catId,
              category_name: item.category,
              sub_category_id: subCatId,
              sub_category_name: item.subCategory,
              target_amount: item.proposedAmount,
              currency: activeLedger?.currency || "USD",
              start_date: formatDateToYYYYMMDD(new Date()),
              end_date: null,
              frequency: "Monthly",
            };

            await dataProvider.addBudget(newBudget);
            createdCount++;
          }
        },
      );

      const parts: string[] = [];
      if (createdCount > 0)
        parts.push(
          t("budgets.smart.created", {
            count: createdCount,
            defaultValue: "Created {{count}} smart budget(s).",
          }),
        );
      if (skippedCount > 0)
        parts.push(
          t("budgets.smart.skipped", {
            count: skippedCount,
            defaultValue: "Skipped {{count}} duplicate(s).",
          }),
        );

      toast({
        title:
          createdCount > 0
            ? t("budgets.smart.toastCreated", {
                defaultValue: "Budgets created",
              })
            : t("budgets.smart.toastNone", { defaultValue: "No new budgets" }),
        description: parts.join(" "),
        ...(runId && {
          action: viewChangesAction(
            t("changeHistory.view", { defaultValue: "View changes" }),
            runId,
          ),
        }),
      });
      onSave();
      onClose();
    } catch (error: unknown) {
      console.error(error);
      const message =
        error instanceof Error
          ? error.message
          : t("budgets.smart.error.generic", {
              defaultValue: "Something went wrong.",
            });
      toast({
        title: t("budgets.smart.error.title", {
          defaultValue: "Error creating budgets",
        }),
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    const newSuggestions = suggestions.map((s) => ({
      ...s,
      isSelected: checked,
    }));
    setSuggestions(newSuggestions);
  };

  const toggleSelection = (index: number) => {
    const newSuggestions = [...suggestions];
    newSuggestions[index].isSelected = !newSuggestions[index].isSelected;
    setSuggestions(newSuggestions);
  };

  const updateAmount = (index: number, amount: string) => {
    const val = Number(amount);
    if (!isNaN(val)) {
      const newSuggestions = [...suggestions];
      newSuggestions[index].proposedAmount = val;
      setSuggestions(newSuggestions);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            {t("budgets.smart.title", {
              defaultValue: "Smart budget creation",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("budgets.smart.description", {
              defaultValue:
                "Suggested from your past spending. Adjust the amounts and pick the budgets to create.",
            })}
          </DialogDescription>
        </DialogHeader>

        {isCalculating ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {t("budgets.smart.analyzing", {
                defaultValue: "Analyzing your spending habits...",
              })}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <span id="smart-period-label">
                {t("budgets.smart.period", {
                  defaultValue: "Based on",
                })}
              </span>
              <Select
                value={String(period)}
                onValueChange={(value) =>
                  setPeriod(value === "all" ? "all" : (Number(value) as 1))
                }
              >
                <SelectTrigger
                  className="h-9 w-auto min-w-[10rem]"
                  aria-labelledby="smart-period-label"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERIODS.map((option) => (
                    <SelectItem key={String(option)} value={String(option)}>
                      {t(`budgets.smart.period_${option}`, {
                        defaultValue:
                          option === "all"
                            ? "All history"
                            : option === 1
                              ? "Last month"
                              : `Last ${option} months`,
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md border">
              {/* Phones: checkbox and name, then the average and the amount on a second line. sm and up: one row of columns. */}
              <div className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b bg-muted/50 p-3 text-sm font-medium sm:grid-cols-12 sm:gap-4 sm:p-4">
                <div className="flex justify-center sm:col-span-1">
                  <Checkbox
                    aria-label={t("budgets.smart.selectAll", {
                      defaultValue: "Select all suggestions",
                    })}
                    checked={
                      suggestions.length > 0 &&
                      suggestions.every((s) => s.isSelected)
                    }
                    onCheckedChange={(checked) =>
                      toggleSelectAll(checked as boolean)
                    }
                  />
                </div>
                <div className="sm:col-span-6">
                  {t("budgets.smart.category", { defaultValue: "Category" })}
                </div>
                <div className="hidden text-right sm:col-span-2 sm:block">
                  {t("budgets.smart.avgSpend", {
                    defaultValue: "Typical month",
                  })}
                </div>
                <div className="hidden text-right sm:col-span-3 sm:block">
                  {t("budgets.smart.budget", { defaultValue: "Budget" })}
                </div>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {suggestions.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    {t("budgets.smart.notEnough", {
                      defaultValue:
                        "Not enough data to make suggestions. Upload more transactions!",
                    })}
                  </div>
                ) : (
                  suggestions.map((item, idx) => (
                    <div
                      key={idx}
                      className={`grid grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b p-3 last:border-0 sm:grid-cols-12 sm:gap-4 sm:p-4 ${item.isSelected ? "bg-card" : "bg-muted/40"}`}
                    >
                      <div className="flex justify-center sm:col-span-1">
                        <Checkbox
                          aria-label={t("budgets.smart.selectOne", {
                            number: idx + 1,
                            defaultValue: "Select suggestion {{number}}",
                          })}
                          checked={item.isSelected}
                          onCheckedChange={() => toggleSelection(idx)}
                        />
                      </div>
                      {/* The name wraps instead of being cut off. */}
                      <div className="min-w-0 sm:col-span-6">
                        <div className="break-words font-medium">
                          {categoryPathLabel(
                            item.category,
                            item.subCategory || "",
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {t("budgets.smart.transactionCount", {
                            count: item.transactionCount,
                            defaultValue: "{{count}} transactions",
                          })}
                        </div>
                      </div>
                      {/* sm:contents puts the average and the amount back into the row's columns. */}
                      <div className="col-start-2 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:contents">
                        <div className="whitespace-nowrap text-sm tabular-nums text-muted-foreground sm:col-span-2 sm:text-right">
                          <span className="sm:hidden">
                            {t("budgets.smart.avgSpend", {
                              defaultValue: "Typical month",
                            })}{" "}
                          </span>
                          {item.typicalSpend.toLocaleString("en-US", {
                            style: "currency",
                            currency: activeLedger?.currency || "USD",
                            maximumFractionDigits: 0,
                          })}
                        </div>
                        <div className="ml-auto w-28 shrink-0 sm:col-span-3 sm:ml-0 sm:w-auto">
                          <AmountInput
                            aria-label={t("budgets.smart.budget", {
                              defaultValue: "Budget",
                            })}
                            value={item.proposedAmount}
                            currency={activeLedger?.currency}
                            onChange={(amount) => updateAmount(idx, amount)}
                            className="h-10 text-right tabular-nums sm:h-8"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            {t("budgets.smart.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            onClick={handleCreateBudgets}
            disabled={
              isSaving ||
              !suggestions.some((s) => s.isSelected) ||
              suggestions.some((s) => s.isSelected && !s.proposedAmount)
            }
          >
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("budgets.smart.create", {
              count: suggestions.filter((s) => s.isSelected).length,
              defaultValue: "Create {{count}} budgets",
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
