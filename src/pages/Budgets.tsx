import { useTranslation } from "react-i18next";
import { useEffect, useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { PageActionBar } from "@/components/layout/PageActionBar";
import { Input } from "@/components/ui/input";
import { Budget } from "../types/budgets";
import { Account } from "@/types/dataProvider";
import { BudgetSummary } from "../components/budgets/BudgetSummary";
import { AddEditBudgetDialog } from "../components/budgets/AddEditBudgetDialog";
import { useToast } from "@/components/ui/use-toast";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { Wand2, Trash2, ListChecks, Plus } from "lucide-react";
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
import { BudgetCardGrid } from "../components/budgets/BudgetCardGrid";
import { SmartBudgetDialog } from "../components/budgets/SmartBudgetDialog";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { calculateBudgetSpent } from "@/utils/budgetUtils";

// Longer lists than this are shown in pages.
const PAGE_SIZE = 20;

export default function BudgetsPage() {
  const { t } = useTranslation();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSmartBudgetOpen, setIsSmartBudgetOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [budgetToDeleteId, setBudgetToDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const dataProvider = useDataProvider();

  // Use Ledger Context
  const { activeLedger } = useLedger();
  const ledgerId = activeLedger?.id || null;

  // Contexts for real-time calculation
  const {
    transactions,
    accounts,
    vendors,
    deleteBudget,
    deleteBudgets,
    hiddenBudgetIds,
  } = useTransactions();
  const { convertBetweenCurrencies } = useCurrency();

  const fetchBudgets = useCallback(
    async (currentLedgerId: string) => {
      setIsLoading(true);
      try {
        // We still fetch budgets to get the configuration, but we might ignore the returned 'spent_amount'
        // in favor of client-side calculation to match Alerts logic.
        const data = await dataProvider.getBudgetsWithSpending(currentLedgerId);
        setBudgets(data || []);
      } catch (error: unknown) {
        toast({
          title: t("budgets.page.errorFetching", {
            defaultValue: "Error fetching budgets",
          }),
          description: (error as Error).message,
          variant: "destructive",
        });
      }
      setIsLoading(false);
    },
    [dataProvider, toast, t],
  );

  useEffect(() => {
    if (ledgerId) {
      // Defer to avoid synchronous setState in effect (setIsLoading)
      const timer = setTimeout(() => fetchBudgets(ledgerId), 0);
      return () => clearTimeout(timer);
    } else {
      // Defer to avoid synchronous setState in effect
      const timer = setTimeout(() => setIsLoading(false), 0);
      return () => clearTimeout(timer);
    }
  }, [ledgerId, fetchBudgets]);

  // Recalculate spent amounts using shared logic
  const processedBudgets = useMemo(() => {
    // Adapt Payees to Accounts for budget calculation
    const adaptedAccounts = accounts.map((a) => ({
      ...a,
      currency: a.currency || "USD",
      type: a.type || "Other",
      starting_balance: a.starting_balance || 0,
      user_id: "", // partial match
      remarks: a.remarks || "",
      created_at: a.created_at || new Date().toISOString(),
    })) as unknown as Account[];

    return budgets.map((budget) => {
      const spent = calculateBudgetSpent(
        budget,
        transactions,
        adaptedAccounts,
        vendors,
        convertBetweenCurrencies,
        budget.currency, // Calculate spent in the budget's currency
      );
      return { ...budget, spent_amount: spent };
    });
  }, [budgets, transactions, accounts, vendors, convertBetweenCurrencies]);

  const filteredBudgets = useMemo(() => {
    let base = processedBudgets;
    // Apply hidden filter
    if (hiddenBudgetIds.size > 0) {
      base = base.filter((b) => !hiddenBudgetIds.has(b.id));
    }

    if (!searchTerm) {
      return base;
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return base.filter((budget) =>
      budget.category_name.toLowerCase().includes(lowerCaseSearchTerm),
    );
  }, [processedBudgets, searchTerm, hiddenBudgetIds]);

  // Separate spending budgets from goal budgets for summary calculations
  const spendingBudgets = useMemo(() => {
    return filteredBudgets.filter((b) => !b.is_goal);
  }, [filteredBudgets]);

  // Active ones first, then inactive, cut into pages.
  const orderedBudgets = useMemo(
    () => [
      ...filteredBudgets.filter((b) => b.is_active !== false),
      ...filteredBudgets.filter((b) => b.is_active === false),
    ],
    [filteredBudgets],
  );
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(orderedBudgets.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const pageBudgets = useMemo(
    () => orderedBudgets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [orderedBudgets, page],
  );
  const activeBudgets = pageBudgets.filter((b) => b.is_active !== false);
  const inactiveBudgets = pageBudgets.filter((b) => b.is_active === false);

  const handleOpenDialog = (budget: Budget | null = null) => {
    setSelectedBudget(budget);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setSelectedBudget(null);
    setIsDialogOpen(false);
  };

  const handleSave = () => {
    if (ledgerId) {
      fetchBudgets(ledgerId);
    }
  };

  const handleDeleteClick = (budgetId: string) => {
    setBudgetToDeleteId(budgetId);
    setIsConfirmingDelete(true);
  };

  const confirmDelete = async () => {
    if (!budgetToDeleteId) return;

    try {
      deleteBudget(budgetToDeleteId);
      // Toast is handled by context now
      // handleSave(); // Not strictly needed if local state is just for initial load, but effectiveBudgets handles UI.
      // However, fetchBudgets creates 'budgets' state.
      // If we don't update 'budgets' state, effectiveBudgets filters it.
      // But if we reload, it's gone.
      // So simple delete is fine.
    } catch (error: unknown) {
      toast({
        title: t("budgets.page.errorDeleting", {
          defaultValue: "Error deleting budget",
        }),
        description: (error as Error).message,
        variant: "destructive",
      });
    }

    setBudgetToDeleteId(null);
    setIsConfirmingDelete(false);
  };

  // Mass Delete Logic
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<Set<string>>(
    new Set(),
  );

  const toggleSelection = useCallback((budgetId: string) => {
    setSelectedBudgetIds((prev) => {
      const newSelection = new Set(prev);
      if (newSelection.has(budgetId)) {
        newSelection.delete(budgetId);
      } else {
        newSelection.add(budgetId);
      }
      return newSelection;
    });
  }, []);

  const [isConfirmingMassDelete, setIsConfirmingMassDelete] = useState(false);

  // Asks first (a single delete asks too), and says how many will go.
  const handleMassDelete = () => {
    if (selectedBudgetIds.size === 0) return;
    setIsConfirmingMassDelete(true);
  };

  const confirmMassDelete = () => {
    try {
      // One step: one message with one Undo for the whole batch.
      deleteBudgets(Array.from(selectedBudgetIds));
      setSelectedBudgetIds(new Set());
    } catch (error: unknown) {
      toast({
        title: t("budgets.page.errorDeletingMany", {
          defaultValue: "Error deleting budgets",
        }),
        description: (error as Error).message,
        variant: "destructive",
      });
    }
    setIsConfirmingMassDelete(false);
  };

  // "Select all" takes what is on screen; the rest only when asked for.
  const allSelected =
    pageBudgets.length > 0 &&
    pageBudgets.every((b) => selectedBudgetIds.has(b.id));
  const handleSelectAll = () =>
    setSelectedBudgetIds(
      new Set(allSelected ? [] : pageBudgets.map((b) => b.id)),
    );
  const offerWholeList =
    allSelected && selectedBudgetIds.size < orderedBudgets.length;

  const selectAllLabel = allSelected
    ? t("budgets.page.deselectAll", { defaultValue: "Deselect all" })
    : t("budgets.page.selectAll", { defaultValue: "Select all" });

  return (
    <div className="page-container">
      <div className="app-page-header app-page-header-row">
        <div>
          <h1 className="app-gradient-title app-page-title">
            {t("budgets.page.title", { defaultValue: "Budgets" })}
          </h1>
          <p className="app-page-about">
            {t("pages.budgets.subtitle", {
              defaultValue: "Spending limits, and how much is left.",
            })}
          </p>
        </div>
        <PageActionBar
          besideTitleOnPhone
          primary={{
            id: "create-budget",
            icon: Plus,
            label: t("budgets.page.create", { defaultValue: "Create budget" }),
            onSelect: () => handleOpenDialog(),
          }}
          secondary={[
            {
              id: "smart-create",
              icon: Wand2,
              label: t("budgets.page.smartCreate", {
                defaultValue: "Smart create",
              }),
              description: t("pageActions.descriptions.smartCreate", {
                defaultValue: "Suggest budgets from your past spending",
              }),
              onSelect: () => setIsSmartBudgetOpen(true),
            },
          ]}
        />
      </div>

      <div className="space-y-6">
        <div className="app-filter-panel">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label={t("budgets.page.search", {
                defaultValue: "Search budgets by category name...",
              })}
              placeholder={t("budgets.page.search", {
                defaultValue: "Search budgets by category name...",
              })}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="min-w-[10rem] flex-1 sm:max-w-md sm:flex-none"
            />
            {/* An icon beside the search box on phones; named in words from
                640px up, where there is room. The name is on the button either way. */}
            <Button
              variant="outline"
              onClick={handleSelectAll}
              aria-label={selectAllLabel}
              title={selectAllLabel}
              className="touch-target h-11 w-11 shrink-0 px-0 animate-in fade-in zoom-in duration-300 sm:h-10 sm:w-auto sm:px-4"
            >
              <ListChecks className="h-4 w-4 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">{selectAllLabel}</span>
            </Button>
            {selectedBudgetIds.size > 0 && (
              <Button
                variant="destructive"
                onClick={handleMassDelete}
                className="animate-in fade-in zoom-in duration-300"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {t("budgets.page.deleteCount", {
                  count: selectedBudgetIds.size,
                  defaultValue: "Delete ({{count}})",
                })}
              </Button>
            )}
            {offerWholeList && (
              <Button
                variant="link"
                className="h-auto whitespace-normal px-1"
                onClick={() =>
                  setSelectedBudgetIds(new Set(orderedBudgets.map((b) => b.id)))
                }
              >
                {t("budgets.page.selectWholeList", {
                  count: orderedBudgets.length,
                  defaultValue: "Select all {{count}} budgets",
                })}
              </Button>
            )}
          </div>
        </div>

        <div>
          <BudgetSummary budgets={spendingBudgets} isLoading={isLoading} />
        </div>

        <div>
          {(activeBudgets.length > 0 || inactiveBudgets.length === 0) && (
            <>
              <h2 className="app-section-title mb-4">
                {t("budgets.page.active", { defaultValue: "Active budgets" })}
              </h2>

              <BudgetCardGrid
                budgets={activeBudgets}
                isLoading={isLoading}
                onEdit={handleOpenDialog}
                onDelete={handleDeleteClick}
                transactions={transactions}
                selectedBudgetIds={selectedBudgetIds}
                onToggleSelection={toggleSelection}
              />
            </>
          )}

          {inactiveBudgets.length > 0 && (
            <div className="mt-8">
              <h2 className="app-section-title mb-4 text-muted-foreground">
                {t("budgets.page.inactive", {
                  defaultValue: "Inactive budgets",
                })}
              </h2>
              <BudgetCardGrid
                budgets={inactiveBudgets}
                isLoading={isLoading}
                onEdit={handleOpenDialog}
                onDelete={handleDeleteClick}
                transactions={transactions}
                selectedBudgetIds={selectedBudgetIds}
                onToggleSelection={toggleSelection}
              />
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="pager-dock flex items-center justify-between gap-2 pr-16 md:pr-0">
            <div className="text-sm text-muted-foreground">
              {t("management.status.showing", {
                from: (page - 1) * PAGE_SIZE + 1,
                to: Math.min(page * PAGE_SIZE, orderedBudgets.length),
                total: orderedBudgets.length,
                name: t("nav.items.budgets", { defaultValue: "Budgets" }),
                defaultValue:
                  "Showing {{from}} to {{to}} of {{total}} {{name}}",
              })}
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(page - 1)}
                    disabled={page === 1}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(page + 1)}
                    disabled={page === totalPages}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      {ledgerId && (
        <AddEditBudgetDialog
          isOpen={isDialogOpen}
          onOpenChange={(open) => {
            if (!open) handleCloseDialog();
            else setIsDialogOpen(true);
          }}
          onSuccess={handleSave}
          budget={selectedBudget}
          allBudgets={budgets} // passing current budgets for duplicate check
        />
      )}

      <SmartBudgetDialog
        isOpen={isSmartBudgetOpen}
        onClose={() => setIsSmartBudgetOpen(false)}
        onSave={handleSave}
      />

      <AlertDialog
        open={isConfirmingDelete}
        onOpenChange={setIsConfirmingDelete}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("budgets.page.confirmTitle", {
                defaultValue: "Are you absolutely sure?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("budgets.page.confirmDescription", {
                defaultValue: "This will delete the selected budget.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} destructive>
              {t("budgets.page.confirmDelete", {
                defaultValue: "Delete budget",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={isConfirmingMassDelete}
        onOpenChange={setIsConfirmingMassDelete}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("budgets.page.confirmManyTitle", {
                count: selectedBudgetIds.size,
                defaultValue: "Delete {{count}} budgets?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("budgets.page.confirmManyDescription", {
                defaultValue:
                  "Every budget you selected will be deleted. You can undo it for a few seconds afterwards.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmMassDelete} destructive>
              {t("budgets.page.confirmManyAction", {
                count: selectedBudgetIds.size,
                defaultValue: "Delete {{count}} budgets",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
