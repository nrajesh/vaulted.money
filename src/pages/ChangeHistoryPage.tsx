import * as React from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import ConfirmationDialog from "@/components/dialogs/ConfirmationDialog";
import AddEditTransactionDialog from "@/components/dialogs/LazyAddEditTransactionDialog";
import { ChangeRowList } from "@/components/history/ChangeRowList";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useContinuitySync } from "@/hooks/useContinuitySync";
import { formatDisplayDate } from "@/utils/dateFormat";
import { CHANGE_RUN_SAVED_EVENT, undoRun } from "@/utils/changeHistory";
import type { ChangeRun } from "@/types/changeHistory";
import type { Transaction } from "@/types/dataProvider";

/**
 * What each bulk action changed, newest first, with undo. The history is kept
 * on this device only (see types/changeHistory.ts).
 */
const ChangeHistoryPage = () => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const { invalidateAllData } = useTransactions();
  const { toast } = useToast();
  const { triggerExport } = useContinuitySync();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const ledgerId = activeLedger?.id ?? "";
  const queryKey = ["changeRuns", ledgerId];
  const { data: runs, isError } = useQuery({
    queryKey,
    queryFn: () => dataProvider.listChangeRuns(ledgerId),
    // Runs are written outside this screen, so never show a cached list.
    gcTime: 0,
  });
  // Any save (a cleanup finishing while this page is open) reloads the list.
  React.useEffect(() => {
    const reload = () =>
      void queryClient.invalidateQueries({ queryKey: ["changeRuns"] });
    window.addEventListener(CHANGE_RUN_SAVED_EVENT, reload);
    return () => window.removeEventListener(CHANGE_RUN_SAVED_EVENT, reload);
  }, [queryClient]);
  const selected = runs?.find((run) => run.id === params.get("run"));

  /** Row ids waiting for confirmation; "all" for the whole run. */
  const [pendingUndo, setPendingUndo] = React.useState<string[] | "all" | null>(
    null,
  );
  const [undoing, setUndoing] = React.useState(false);
  const [editing, setEditing] = React.useState<Transaction | null>(null);

  const actionName = (run: ChangeRun) =>
    ({
      categorize: t("transactions.header.categorizeMissing", {
        defaultValue: "Categorize missing",
      }),
      link_transfers: t("transactions.header.detectTransfers", {
        defaultValue: "Detect transfers",
      }),
      cleanup_duplicates: t("transactions.header.cleanupDuplicates", {
        defaultValue: "Cleanup duplicates",
      }),
      csv_import: t("transactions.header.importCsv", {
        defaultValue: "Import CSV",
      }),
      bill_scan: t("billScan.batch.title", { defaultValue: "Scan bills" }),
      statement_import: t("statementImport.title", {
        defaultValue: "Import bank statement",
      }),
      generate_schedules: t("changeHistory.generatedSchedules", {
        defaultValue: "Suggested schedules",
      }),
      delete_all: t("changeHistory.deletedAll", {
        defaultValue: "Delete all transactions",
      }),
      missed_payments: t("changeHistory.missedPayments", {
        defaultValue: "Missed payments",
      }),
      generate_budgets: t("changeHistory.generatedBudgets", {
        defaultValue: "Suggested budgets",
      }),
    })[run.action];

  const outcomeName = (run: ChangeRun) =>
    ({
      changed: t("changeHistory.outcome.changed", { defaultValue: "Done" }),
      no_changes: t("changeHistory.outcome.noChanges", {
        defaultValue: "Nothing changed",
      }),
      cancelled: t("changeHistory.outcome.cancelled", {
        defaultValue: "Cancelled",
      }),
      failed: t("changeHistory.outcome.failed", { defaultValue: "Failed" }),
    })[run.outcome];

  const when = (run: ChangeRun) =>
    `${formatDisplayDate(run.created_at, i18n.language)} ${new Date(
      run.created_at,
    ).toLocaleTimeString(i18n.language, {
      hour: "2-digit",
      minute: "2-digit",
    })}`;

  const counts = (run: ChangeRun) => {
    const listed = run.rows.length;
    const removed = run.undoable ? 0 : run.removed_count;
    return [
      run.action === "generate_schedules"
        ? t("changeHistory.schedules", {
            count: listed,
            defaultValue: "Schedules: {{count}}",
          })
        : run.action === "generate_budgets"
          ? t("changeHistory.budgets", {
              count: listed,
              defaultValue: "Budgets: {{count}}",
            })
          : t("changeHistory.transactions", {
              count: listed,
              defaultValue: "Transactions: {{count}}",
            }),
      removed > 0 &&
        t("changeHistory.removed", {
          count: removed,
          defaultValue: "Removed: {{count}}",
        }),
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const undo = async () => {
    if (!selected || !pendingUndo || undoing) return;
    setUndoing(true);
    try {
      const { undone, skipped } = await undoRun(
        dataProvider,
        selected.id,
        pendingUndo === "all" ? undefined : pendingUndo,
      );
      if (undone > 0) triggerExport();
      toast({
        description: t("changeHistory.undoResult", {
          undone,
          skipped,
          defaultValue: "Undone: {{undone}}. Skipped: {{skipped}}.",
        }),
      });
    } catch (error) {
      console.error("Undo failed", error);
      toast({
        variant: "destructive",
        description: t("changeHistory.undoFailed", {
          defaultValue: "Could not undo these changes. Please try again.",
        }),
      });
    } finally {
      // Also after a failure: the list may be out of date.
      await queryClient.invalidateQueries({ queryKey });
      await invalidateAllData();
      setUndoing(false);
    }
  };

  const openTransaction = async (id: string) => {
    const item = selected?.rows.find((row) => row.transaction_id === id)?.item;
    if (item) {
      navigate(item === "budget" ? "/budgets" : "/scheduled");
      return;
    }
    const found = await dataProvider.getTransactionById(id);
    if (found) setEditing(found);
    else {
      toast({
        description: t("changeHistory.gone", {
          defaultValue: "This transaction no longer exists.",
        }),
      });
    }
  };

  const canUndo = !!selected?.undoable && selected.rows.some((r) => !r.undone);

  return (
    <div className="page-container">
      <div className="app-page-header">
        <h1 className="app-gradient-title app-page-title">
          {t("changeHistory.title", { defaultValue: "Change history" })}
        </h1>
        <p className="app-page-about">
          {t("changeHistory.about", {
            defaultValue:
              "What bulk actions changed. Kept on this device only, not in backups or sync.",
          })}
        </p>
      </div>

      {isError ? (
        <p role="alert">
          {t("changeHistory.loadFailed", {
            defaultValue: "Couldn't load the history.",
          })}
        </p>
      ) : !runs ? null : selected ? (
        <section className="space-y-4">
          <Button variant="ghost" size="sm" onClick={() => setParams({})}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("changeHistory.back", { defaultValue: "All changes" })}
          </Button>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h2 className="text-lg font-semibold break-words">
                {actionName(selected)}
              </h2>
              <p className="text-sm text-muted-foreground break-words">
                {[
                  when(selected),
                  outcomeName(selected),
                  counts(selected),
                  selected.provider,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {selected.error && (
                <p className="text-sm text-destructive break-words">
                  {selected.error}
                </p>
              )}
              {!!selected.unanswered?.length && (
                <p className="text-sm break-words">
                  {t("changeHistory.unanswered", {
                    payees: selected.unanswered.join(", "),
                    defaultValue: "No answer for: {{payees}}",
                  })}
                </p>
              )}
              {!selected.undoable &&
                (selected.removed_count > 0 ||
                  (selected.action === "csv_import" &&
                    selected.rows.length > 0)) && (
                  <p className="text-sm">
                    {t("changeHistory.useSafetyCopy", {
                      defaultValue:
                        "This can't be undone here. Use the safety copy made before it.",
                    })}{" "}
                    <Link className="underline" to="/backup">
                      {t("changeHistory.openSafetyCopies", {
                        defaultValue: "Open safety copies",
                      })}
                    </Link>
                  </p>
                )}
            </div>
            {canUndo && (
              <Button
                variant="outline"
                onClick={() => setPendingUndo("all")}
                disabled={undoing}
              >
                {t("changeHistory.undoAll", { defaultValue: "Undo all" })}
              </Button>
            )}
          </div>
          <ChangeRowList
            key={selected.id}
            rows={selected.rows}
            onOpen={openTransaction}
            onUndo={
              selected.undoable ? (id) => setPendingUndo([id]) : undefined
            }
          />
        </section>
      ) : runs.length === 0 ? (
        <p className="text-muted-foreground">
          {t("changeHistory.empty", {
            defaultValue:
              "No changes in this ledger yet. Categorizing, linking transfers, duplicate cleanup, imports and added missed payments show up here.",
          })}
        </p>
      ) : (
        <ul className="space-y-2">
          {runs.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                onClick={() => setParams({ run: run.id })}
                className="w-full rounded-lg border bg-card p-4 text-left hover:bg-accent"
              >
                <span className="block font-medium break-words">
                  {actionName(run)}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {[when(run), outcomeName(run), counts(run)].join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmationDialog
        isOpen={pendingUndo !== null}
        onOpenChange={(isOpen) => !isOpen && setPendingUndo(null)}
        onConfirm={() => void undo()}
        title={t("changeHistory.confirmTitle", {
          defaultValue: "Undo these changes?",
        })}
        description={
          selected?.rows.some((row) => row.item)
            ? t("changeHistory.confirmGenerated", {
                defaultValue:
                  "Those you changed since then are left as they are. The rest are removed.",
              })
            : t("changeHistory.confirmBody", {
                defaultValue:
                  "Transactions edited since then are left as they are. A linked pair is undone together.",
              })
        }
        confirmText={t("changeHistory.confirm", {
          defaultValue: "Undo changes",
        })}
      />
      {editing && (
        <AddEditTransactionDialog
          isOpen
          onOpenChange={(isOpen) => !isOpen && setEditing(null)}
          onSuccess={() => void invalidateAllData()}
          transactionToEdit={editing as unknown as Record<string, unknown>}
        />
      )}
    </div>
  );
};

export default ChangeHistoryPage;
