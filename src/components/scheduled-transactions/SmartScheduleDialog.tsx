import { roundAmount } from "@/lib/utils";
import { categoryPathLabel } from "@/utils/categoryPath";
import { Fragment, useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AmountInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { Loader2, Wand2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "react-i18next";
import type { ScheduledTransaction } from "@/types/dataProvider";
import {
  detectRecurringPatterns,
  DetectedSchedule,
  LIKELY_CONFIDENCE,
} from "@/utils/smartScheduler";
import { repeatLabel } from "@/utils/repeatLabel";
import { recordGenerated } from "@/utils/generatedHistory";
import { viewChangesAction } from "@/components/ViewChangesAction";

interface SmartScheduleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => Promise<void>;
}

interface SuggestedSchedule extends DetectedSchedule {
  isSelected: boolean;
  linkedWith?: string; // ID of the paired transaction
  isPaired?: boolean; // Whether the link is active
}

/** The suggestion as a schedule record, without the screen's own fields. */
function stripSuggestionState(item: SuggestedSchedule): ScheduledTransaction {
  const copy: Partial<SuggestedSchedule> = { ...item };
  delete copy.isSelected;
  delete copy.linkedWith;
  delete copy.isPaired;
  delete copy.confidence;
  delete copy.id;
  return copy as ScheduledTransaction;
}

export function SmartScheduleDialog({
  isOpen,
  onClose,
  onSave,
}: SmartScheduleDialogProps) {
  const { transactions, scheduledTransactions } = useTransactions();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const { t } = useTranslation();
  const { toast } = useToast();

  const [suggestions, setSuggestions] = useState<SuggestedSchedule[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isLikely = (s: SuggestedSchedule) => s.confidence >= LIKELY_CONFIDENCE;

  const calculateSuggestions = useCallback(async () => {
    setIsCalculating(true);
    setTimeout(() => {
      try {
        const patterns = detectRecurringPatterns(
          transactions,
          scheduledTransactions,
        );
        const enriched: SuggestedSchedule[] = patterns.map((p) => ({
          ...p,
          // Only strong matches start ticked; the rest are for the user to check.
          isSelected: p.confidence >= LIKELY_CONFIDENCE,
        }));

        // --- Pairing Logic ---
        // Find potential pairs: Same Date, Inverse Amount, "Transfer" related?
        // Or just inverse amount and same frequency/next-date?
        // Let's be strict: Category "Transfer" OR just inverse amounts on same day.
        const processedIds = new Set<string>();

        for (let i = 0; i < enriched.length; i++) {
          if (processedIds.has(enriched[i].id)) continue;

          const itemA = enriched[i];
          // Look for match
          for (let j = i + 1; j < enriched.length; j++) {
            if (processedIds.has(enriched[j].id)) continue;
            const itemB = enriched[j];

            // Check 1: Frequency & Date match
            if (itemA.frequency !== itemB.frequency) continue;
            if (itemA.date.split("T")[0] !== itemB.date.split("T")[0]) continue;

            // Check 2: Inverse Amount (approximate)
            if (
              roundAmount(itemA.amount + itemB.amount, itemA.currency) === 0
            ) {
              // Match found!
              // Create Link
              enriched[i].linkedWith = itemB.id;
              enriched[i].isPaired = true;
              enriched[j].linkedWith = itemA.id;
              enriched[j].isPaired = true;

              processedIds.add(itemA.id);
              processedIds.add(itemB.id);
              break; // Pair found, stop looking for A
            }
          }
        }

        // Sort so pairs are adjacent?
        // We can group them in rendering or just sort by Date then ID?
        enriched.sort((a, b) => {
          // Likely matches first, then by date, positive amounts first.
          const aLikely = a.confidence >= LIKELY_CONFIDENCE;
          const bLikely = b.confidence >= LIKELY_CONFIDENCE;
          if (aLikely !== bLikely) return aLikely ? -1 : 1;
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return b.amount - a.amount;
        });

        setSuggestions(enriched);
      } catch (error) {
        console.error("Error calculating schedules:", error);
      } finally {
        setIsCalculating(false);
      }
    }, 500);
  }, [transactions, scheduledTransactions]);

  useEffect(() => {
    if (isOpen) {
      calculateSuggestions();
    }
  }, [isOpen, calculateSuggestions]);

  const handleCreateSchedules = async () => {
    setIsSaving(true);
    const selectedItems = suggestions.filter((s) => s.isSelected);

    if (selectedItems.length === 0) {
      toast({
        variant: "warning",
        title: t("scheduled.smart.noneSelected.title", {
          defaultValue: "No items selected",
        }),
        description: t("scheduled.smart.noneSelected.description", {
          defaultValue: "Please select at least one transaction to schedule.",
        }),
      });
      setIsSaving(false);
      return;
    }

    try {
      const userId = activeLedger?.id;
      if (!userId)
        throw new Error(
          t("scheduled.smart.noLedger", {
            defaultValue: "No active ledger selected",
          }),
        );

      let createdCount = 0;
      let skippedCount = 0;

      const runId = await recordGenerated(
        dataProvider,
        {
          ledgerId: userId,
          action: "generate_schedules",
          created: selectedItems.map((item) => item.vendor),
        },
        async () => {
          for (const item of selectedItems) {
            // Duplicate check: same vendor + account + category + sub_category + frequency
            const isDuplicate = scheduledTransactions.some(
              (s) =>
                s.vendor === item.vendor &&
                s.account === item.account &&
                s.category === item.category &&
                (s.sub_category ?? null) === (item.sub_category ?? null) &&
                s.frequency === item.frequency,
            );

            if (isDuplicate) {
              skippedCount++;
              continue;
            }

            // Keep only the stored schedule fields (drop the screen's own state).
            const payload = stripSuggestionState(item);

            await dataProvider.addScheduledTransaction({
              ...payload,
              user_id: userId,
            });
            createdCount++;
          }
        },
      );

      const parts: string[] = [];
      if (createdCount > 0)
        parts.push(
          t("scheduled.smart.created", {
            count: createdCount,
            defaultValue: "Scheduled {{count}} recurring transaction(s).",
          }),
        );
      if (skippedCount > 0)
        parts.push(
          t("scheduled.smart.skipped", {
            count: skippedCount,
            defaultValue: "Skipped {{count}} duplicate(s).",
          }),
        );

      toast({
        title:
          createdCount > 0
            ? t("scheduled.smart.toastCreated", {
                defaultValue: "Schedules created",
              })
            : t("scheduled.smart.toastNone", {
                defaultValue: "No new schedules",
              }),
        description: parts.join(" "),
        ...(runId && {
          action: viewChangesAction(
            t("changeHistory.view", { defaultValue: "View changes" }),
            runId,
          ),
        }),
      });
      // Await onSave so the context refreshes before dialog closes
      await onSave();
      onClose();
    } catch (error: unknown) {
      console.error(error);
      toast({
        title: t("scheduled.smart.errorTitle", {
          defaultValue: "Error creating schedules",
        }),
        description: error instanceof Error ? error.message : String(error),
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
    const item = suggestions[index];
    const newSuggestions = [...suggestions];

    const newSelectedState = !item.isSelected;
    newSuggestions[index].isSelected = newSelectedState;

    // Handle Pairing
    if (item.isPaired && item.linkedWith) {
      const partnerIndex = newSuggestions.findIndex(
        (s) => s.id === item.linkedWith,
      );
      if (partnerIndex !== -1) {
        newSuggestions[partnerIndex].isSelected = newSelectedState;
      }
    }

    setSuggestions(newSuggestions);
  };

  const toggleLink = (index: number) => {
    const item = suggestions[index];
    if (!item.linkedWith) return;

    const newSuggestions = [...suggestions];
    const partnerIndex = newSuggestions.findIndex(
      (s) => s.id === item.linkedWith,
    );

    // Toggle 'isPaired' for both
    const newPairedState = !item.isPaired;
    newSuggestions[index].isPaired = newPairedState;
    if (partnerIndex !== -1) {
      newSuggestions[partnerIndex].isPaired = newPairedState;
    }

    setSuggestions(newSuggestions);
  };

  const updateAmount = (index: number, amount: string) => {
    const val = Number(amount);
    if (!isNaN(val)) {
      const newSuggestions = [...suggestions];
      newSuggestions[index].amount = val;

      // If paired, do we update the other one?
      // Usually transfers match exactly.
      if (newSuggestions[index].isPaired && newSuggestions[index].linkedWith) {
        const partnerIndex = newSuggestions.findIndex(
          (s) => s.id === newSuggestions[index].linkedWith,
        );
        if (partnerIndex !== -1) {
          newSuggestions[partnerIndex].amount = -val; // Inverse
        }
      }

      setSuggestions(newSuggestions);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            {t("scheduled.smart.title", {
              defaultValue: "Smart schedule creation",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("scheduled.smart.description", {
              defaultValue:
                "Repeating payments found in your history. Check the amounts and pick which to schedule.",
            })}
          </DialogDescription>
        </DialogHeader>

        {isCalculating ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {t("scheduled.smart.analyzing", {
                defaultValue: "Analyzing patterns...",
              })}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div className="rounded-md border">
              <div className="flex gap-4 p-3 sm:grid sm:grid-cols-12 sm:p-4 font-medium text-sm bg-muted/50 border-b items-center">
                <div className="col-span-1 flex justify-center">
                  <Checkbox
                    aria-label={t("scheduled.smart.selectAll", {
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
                <div className="hidden sm:block col-span-2">
                  {t("scheduled.smart.frequency", {
                    defaultValue: "Repeats",
                  })}
                </div>
                <div className="hidden sm:block col-span-4">
                  {t("scheduled.smart.payee", {
                    defaultValue: "Payee / account",
                  })}
                </div>
                <div className="hidden sm:block col-span-3">
                  {t("scheduled.smart.category", { defaultValue: "Category" })}
                </div>
                <div className="hidden sm:block col-span-2 text-right">
                  {t("scheduled.smart.amount", { defaultValue: "Amount" })}
                </div>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {suggestions.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    {t("scheduled.smart.none", {
                      defaultValue: "No recurring patterns detected.",
                    })}
                  </div>
                ) : (
                  suggestions.map((item, idx) => (
                    <Fragment key={idx}>
                      {(idx === 0 ||
                        isLikely(suggestions[idx - 1]) !== isLikely(item)) && (
                        <div
                          role="presentation"
                          className="px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground bg-muted/30 border-b"
                        >
                          {isLikely(item)
                            ? t("scheduled.smart.likely", {
                                defaultValue: "Likely repeats",
                              })
                            : t("scheduled.smart.possible", {
                                defaultValue: "Possible repeats (check these)",
                              })}
                        </div>
                      )}
                      <div
                        className={`grid grid-cols-[auto_minmax(0,1fr)_7rem] gap-x-3 gap-y-1 p-3 sm:grid-cols-12 sm:gap-4 sm:p-4 items-center border-b last:border-0 ${item.isSelected ? "bg-card" : "bg-muted/40"} ${item.isPaired ? "border-l-4 border-l-blue-500" : ""}`}
                      >
                        <div className="row-span-3 flex flex-col items-center justify-center gap-2 sm:col-span-1 sm:row-span-1">
                          <Checkbox
                            aria-label={t("scheduled.smart.selectOne", {
                              number: idx + 1,
                              defaultValue: "Select suggestion {{number}}",
                            })}
                            checked={item.isSelected}
                            onCheckedChange={() => toggleSelection(idx)}
                          />
                          {item.linkedWith && (
                            <button
                              onClick={() => toggleLink(idx)}
                              className="text-muted-foreground hover:text-primary transition-colors"
                              title={
                                item.isPaired
                                  ? t("scheduled.smart.unlink", {
                                      defaultValue: "Unlink transaction",
                                    })
                                  : t("scheduled.smart.link", {
                                      defaultValue: "Link transaction",
                                    })
                              }
                            >
                              {item.isPaired ? (
                                <div className="h-4 w-4 rounded-full bg-blue-100 flex items-center justify-center">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="lucide lucide-link text-blue-600"
                                  >
                                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                                  </svg>
                                </div>
                              ) : (
                                <div className="h-4 w-4 rounded-full bg-slate-100 flex items-center justify-center opacity-50">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="lucide lucide-unlink"
                                  >
                                    <path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.004 5.004 0 0 0-6.95 0l-1.72 1.71" />
                                    <path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.004 5.004 0 0 0 6.95 0l1.71-1.71" />
                                    <line x1="8" x2="16" y1="2" y2="2" />
                                    <line x1="8" x2="16" y1="22" y2="22" />
                                  </svg>
                                </div>
                              )}
                            </button>
                          )}
                        </div>
                        <div className="col-start-2 row-start-3 text-xs sm:col-span-2 sm:col-start-auto sm:row-start-auto">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-full">
                            {repeatLabel(item.frequency, t)}
                          </span>
                        </div>
                        <div className="col-start-2 row-start-1 flex min-w-0 flex-col sm:col-span-4 sm:col-start-auto sm:row-start-auto">
                          <span
                            className="font-medium break-words sm:truncate"
                            title={item.vendor}
                          >
                            {item.vendor}
                          </span>
                          <span
                            className="text-xs text-muted-foreground truncate"
                            title={item.account}
                          >
                            {item.account}
                          </span>
                        </div>
                        <div className="col-start-2 row-start-2 flex min-w-0 flex-col sm:col-span-3 sm:col-start-auto sm:row-start-auto">
                          <span
                            className="text-sm truncate"
                            title={item.category}
                          >
                            {categoryPathLabel(
                              item.category,
                              item.sub_category || "",
                            )}
                          </span>
                        </div>
                        <div className="col-start-3 row-start-1 sm:col-span-2 sm:col-start-auto sm:row-start-auto">
                          <AmountInput
                            aria-label={t("scheduled.smart.amount", {
                              defaultValue: "Amount",
                            })}
                            negative
                            currency={item.currency}
                            value={item.amount}
                            onChange={(amount) => updateAmount(idx, amount)}
                            className="h-8 text-right"
                          />
                        </div>
                      </div>
                    </Fragment>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            {t("scheduled.smart.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            onClick={handleCreateSchedules}
            disabled={
              isSaving ||
              !suggestions.some((s) => s.isSelected) ||
              suggestions.some((s) => s.isSelected && !s.amount)
            }
          >
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("scheduled.smart.create", {
              count: suggestions.filter((s) => s.isSelected).length,
              defaultValue: "Create {{count}} schedules",
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
