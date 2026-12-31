import {
  categoryPathKey,
  categoryPathOptions,
  parseCategoryKey,
  splitTypedCategory,
} from "@/utils/categoryPath";
import { describeAiError } from "@/utils/aiProviderError";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, FileText, Loader2, Sparkles } from "lucide-react";
import { AmountInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { InfoTip } from "@/components/attachments/InfoTip";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useAIConfig } from "@/hooks/useAIConfig";
import {
  historicalMapping,
  useAutoCategorize,
} from "@/hooks/useAutoCategorize";
import { requestAiConsent } from "@/utils/aiConsent";
import { isAiReady } from "@/utils/aiModels";
import { formatDateToYYYYMMDD, toStoredDate } from "@/lib/utils";
import { pdfPasswordProblem } from "@/utils/attachments/pdfjs";
import { matchPayee } from "@/utils/billScan/extractBillFields";
import { parseStatement } from "@/utils/statementImport/parseStatement";
import { forAccountKind } from "@/utils/statementImport/forAccountKind";
import {
  readStatementPdf,
  MAX_STATEMENT_PAGES,
  StatementHasNoTextError,
  StatementTooLongError,
} from "@/utils/statementImport/readStatementPdf";
import {
  alreadyInAccount,
  saveStatementRows,
} from "@/utils/statementImport/saveStatementRows";
import { showError, showSuccess } from "@/utils/toast";

const UNCATEGORIZED = "Uncategorized";
/** Payees per AI request: small enough for a local model to answer quickly. */
export const AI_BATCH_SIZE = 25;

/** Why a row needs a look. */
type CheckReason = "sign" | "date" | "payee" | "noDate" | "amount";

const dateOrder = (): "DMY" | "MDY" =>
  /^en-(US|PH)|^en$/.test(navigator.language) ? "MDY" : "DMY";

interface Row {
  index: number;
  date: string;
  vendor: string;
  amount: string;
  remarks: string;
  /** The amount as read, for the account kind chosen; edits replace it. */
  readAmount: string;
  /** In or out came from the running balance (flips for a card). */
  fromBalance: boolean;
  ticked: boolean;
  /** Why the row needs a look: in or out, day and month, or no payee. */
  check: CheckReason[];
  category: string;
  subCategory: string;
  /** Where the category came from, when it was not picked by hand. */
  categoryFrom?: "history" | "ai";
}

const rowIsComplete = (row: Row) =>
  Boolean(row.date) &&
  Boolean(row.vendor.trim()) &&
  Number.isFinite(Number(row.amount)) &&
  Number(row.amount) !== 0;

/**
 * Why a row needs a look, as it stands now: what reading the statement
 * flagged, plus anything missing that keeps "Add" switched off. "No payee"
 * follows the field, so it clears as soon as a payee is given.
 */
const reasonsFor = (row: Row): CheckReason[] => {
  const reasons: CheckReason[] = row.check.filter(
    (reason) => reason !== "payee",
  );
  if (!row.vendor.trim()) reasons.push("payee");
  if (!row.date) reasons.push("noDate");
  const amount = Number(row.amount);
  if (!Number.isFinite(amount) || amount === 0) reasons.push("amount");
  return reasons;
};

/**
 * "Import bank statement": reads a statement PDF on the device (asking for
 * its password if it has one), then shows every transaction found to check.
 * Rows already in the chosen account (same day and amount) start unticked.
 * Nothing is saved until "Add N transactions"; the whole import is one
 * Change history entry.
 */
export const StatementImportDialog = ({
  open,
  onOpenChange,
  initialAccount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The account to start on, when opened from that account. */
  initialAccount?: string;
}) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const {
    accounts,
    vendors,
    categories,
    subCategories,
    transactions,
    accountCurrencyMap,
    invalidateAllData,
  } = useTransactions();
  const fileInput = useRef<HTMLInputElement>(null);

  const [phase, setPhase] = useState<
    "pick" | "password" | "reading" | "review"
  >("pick");
  const [file, setFile] = useState<{ name: string; data: ArrayBuffer }>();
  const [password, setPassword] = useState("");
  const [wrongPassword, setWrongPassword] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState(UNCATEGORIZED);
  const [saving, setSaving] = useState(false);
  /** Progress of AI suggestions: payees answered of payees asked. */
  const [suggesting, setSuggesting] = useState<{
    done: number;
    total: number;
  } | null>(null);
  // Each run has its own number; Stop or closing moves it on, so an older
  // run still waiting for an answer can never apply it or carry on.
  const suggestRun = useRef(0);
  const [onlyToCheck, setOnlyToCheck] = useState(false);
  const { config: aiConfig } = useAIConfig();
  const { autoCategorizeBulk } = useAutoCategorize();

  useEffect(() => {
    if (!open) {
      setPhase("pick");
      setFile(undefined);
      setPassword("");
      setWrongPassword(false);
      setRows([]);
      setOnlyToCheck(false);
      suggestRun.current += 1;
      setSuggesting(null);
    }
  }, [open]);

  // Choices belong to a ledger: the app switches ledgers without a reload,
  // and names in one ledger mean nothing in another.
  const ledgerId = activeLedger?.id;
  useEffect(() => {
    setAccount("");
    setCategory(UNCATEGORIZED);
  }, [ledgerId]);
  useEffect(() => {
    // Start on the first account, but keep a new name the person typed.
    const first = accounts?.find(({ closed }) => !closed)?.name;
    if (!account && first) setAccount(first);
  }, [account, accounts]);

  useEffect(() => {
    if (open && initialAccount) setAccount(initialAccount);
  }, [open, initialAccount]);

  // Which accounts are credit cards: there the balance is money owed, so a
  // rising balance is spending.
  const [cardAccountIds, setCardAccountIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!open || !ledgerId || !dataProvider.getAllAccounts) return;
    let live = true;
    void dataProvider
      .getAllAccounts(ledgerId)
      .then((all) => {
        if (live) {
          setCardAccountIds(
            new Set(
              all.filter((a) => a.type === "Credit Card").map((a) => a.id),
            ),
          );
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [open, ledgerId, dataProvider]);
  const accountId = (accounts ?? []).find(
    (a) => a.name === account,
  )?.account_id;
  const cardAccount = Boolean(accountId && cardAccountIds.has(accountId));
  // Switching between a card and another account flips the rows whose
  // direction came from the balance, unless the person typed an amount.
  const lastCard = useRef(cardAccount);
  // The read is asynchronous: it uses the account kind as it is when the
  // rows are built, not as it was when the file was picked.
  const cardNow = useRef(cardAccount);
  useEffect(() => {
    cardNow.current = cardAccount;
  }, [cardAccount]);
  useEffect(() => {
    if (lastCard.current === cardAccount) return;
    lastCard.current = cardAccount;
    setRows((current) =>
      current.map((row) => {
        if (!row.fromBalance || row.amount !== row.readAmount) return row;
        const flipped = String(-Number(row.readAmount));
        return { ...row, amount: flipped, readAmount: flipped };
      }),
    );
  }, [cardAccount]);

  // Rows already in the account start unticked; changing the account
  // re-checks them.
  const duplicates = useMemo(
    () =>
      alreadyInAccount(
        rows
          .filter((row) => row.date && Number(row.amount))
          .map((row) => ({
            index: row.index,
            date: row.date,
            amount: Number(row.amount),
          })),
        (transactions ?? []).map((tx) => ({
          ...tx,
          date: formatDateToYYYYMMDD(tx.date),
        })),
        account,
      ),
    // The account, the rows as read and a card flip decide this, not every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account, transactions, phase, cardAccount],
  );

  const payeeNames = useMemo(
    () => (vendors ?? []).map((vendor) => vendor.name),
    [vendors],
  );
  const knownPayees = useMemo(
    () => new Set(payeeNames.map((name) => name.trim().toLowerCase())),
    [payeeNames],
  );

  // Re-tick only when which rows are duplicates actually changes (a new
  // account, or the rows just read), never on every render.
  const duplicateKey = [...duplicates].join(",");
  useEffect(() => {
    if (phase !== "review") return;
    const found = new Set(
      duplicateKey ? duplicateKey.split(",").map(Number) : [],
    );
    setRows((current) =>
      current.map((row) => ({ ...row, ticked: !found.has(row.index) })),
    );
  }, [duplicateKey, phase]);

  const read = async (data: ArrayBuffer, pdfPassword?: string) => {
    setPhase("reading");
    try {
      const { pages } = await readStatementPdf(data, pdfPassword);
      const found = forAccountKind(
        parseStatement(pages, { dateOrder: dateOrder() }),
        cardNow.current,
      );
      if (found.length === 0) {
        showError(
          t("statementImport.nothingFound", {
            defaultValue:
              "No transactions were found in this PDF. Use Import CSV if your bank offers a CSV file.",
          }),
        );
        setPhase("pick");
        return;
      }
      // Each payee starts with the category it had last time, if any.
      const history = [...(transactions ?? [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
      setRows(
        found.map((row) => {
          const vendor = matchPayee(row.payee, payeeNames) ?? row.payee;
          const known = historicalMapping(vendor, history);
          return {
            index: row.index,
            date: formatDateToYYYYMMDD(row.date),
            vendor,
            amount: String(row.amount),
            readAmount: String(row.amount),
            fromBalance: row.signFrom === "balance",
            remarks: row.description,
            ticked: true,
            check: [
              ...(!row.signSure ? (["sign"] as const) : []),
              ...(row.dateUnclear ? (["date"] as const) : []),
              ...(!row.payee ? (["payee"] as const) : []),
            ],
            category: known?.categoryName ?? category,
            subCategory: known?.subCategoryName ?? "",
            categoryFrom: known ? ("history" as const) : undefined,
          };
        }),
      );
      setPhase("review");
    } catch (error) {
      const problem = pdfPasswordProblem(error);
      if (problem) {
        setWrongPassword(problem === "wrong");
        setPhase("password");
        return;
      }
      console.error("Reading a statement failed", error);
      showError(
        error instanceof StatementTooLongError
          ? t("statementImport.tooLong", {
              pages: error.pageCount,
              max: MAX_STATEMENT_PAGES,
              defaultValue:
                "This statement has {{pages}} pages; at most {{max}} can be read. Download a shorter period.",
            })
          : error instanceof StatementHasNoTextError
            ? t("statementImport.noText", {
                defaultValue:
                  "This PDF is a scan with no text to read. Download the statement from your bank's website or app instead.",
              })
            : t("statementImport.unreadable", {
                defaultValue: "This PDF could not be read.",
              }),
      );
      setPhase("pick");
    }
  };

  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    const data = await picked.arrayBuffer();
    setFile({ name: picked.name, data });
    await read(data);
  };

  const update = (index: number, change: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.index === index ? { ...row, ...change } : row)),
    );

  const accountOptions = useMemo(
    () =>
      (accounts ?? [])
        // A last statement can still be read from the closed account's menu.
        .filter((a) => !a.closed || a.name === account)
        .map((a) => ({
          value: a.name,
          label: a.name,
          group: a.hidden
            ? t("accounts.hiddenGroup", { defaultValue: "Hidden accounts" })
            : undefined,
        })),
    [accounts, account, t],
  );
  const payeeOptions = useMemo(
    () => payeeNames.map((name) => ({ value: name, label: name })),
    [payeeNames],
  );
  const categoryOptions = useMemo(
    () =>
      [UNCATEGORIZED, ...(categories ?? []).map((c) => c.name)]
        .filter((name, i, all) => all.indexOf(name) === i)
        .map((name) => ({ value: name, label: name })),
    [categories],
  );

  // The top choice fills every row; each row can still be changed after.
  const setAllCategories = (name: string) => {
    const chosen = name.trim() || UNCATEGORIZED;
    setCategory(chosen);
    setRows((current) =>
      current.map((row) => ({
        ...row,
        category: chosen,
        subCategory: "",
        categoryFrom: undefined,
      })),
    );
  };

  const aiReady = Boolean(
    aiConfig.provider && isAiReady(aiConfig.provider, aiConfig.apiKey),
  );

  /**
   * Asks the AI provider for the payees whose rows are still Uncategorized.
   * Only payee names are sent, after the usual consent question; the
   * answers fill the rows, to be checked before anything is added.
   */
  const suggestCategories = async () => {
    const norm = (name: string) => name.trim().toLowerCase();
    // Ticked rows only: untick what should be left alone.
    const wanted = new Map<string, string>();
    for (const row of rows) {
      if (row.ticked && row.category === UNCATEGORIZED && row.vendor.trim()) {
        wanted.set(norm(row.vendor), row.vendor.trim());
      }
    }
    if (wanted.size === 0) {
      showSuccess(
        t("statementImport.nothingToSuggest", {
          defaultValue: "Every ticked row already has a category.",
        }),
      );
      return;
    }
    if (!aiConfig.provider || !aiReady) return;
    if (!(await requestAiConsent(aiConfig.provider, wanted.size))) return;
    const payees = [...wanted.values()];
    const run = ++suggestRun.current;
    const stopped = () => suggestRun.current !== run;
    setSuggesting({ done: 0, total: payees.length });
    let answered = 0;
    try {
      // In batches, each applied as it arrives: a long statement on a local
      // model shows progress and can be stopped without losing what came.
      for (let start = 0; start < payees.length; start += AI_BATCH_SIZE) {
        const batch = payees.slice(start, start + AI_BATCH_SIZE);
        const answers = await autoCategorizeBulk(
          batch,
          categories ?? [],
          subCategories ?? [],
        );
        if (stopped()) return;
        const byPayee = new Map(
          Object.entries(answers)
            .filter(([, answer]) => answer?.categoryName)
            .map(([payee, answer]) => [norm(payee), answer]),
        );
        answered += byPayee.size;
        setRows((current) =>
          current.map((row) => {
            const answer = byPayee.get(norm(row.vendor));
            if (!row.ticked || row.category !== UNCATEGORIZED || !answer) {
              return row;
            }
            return {
              ...row,
              category: answer.categoryName,
              subCategory: answer.subCategoryName ?? "",
              categoryFrom: "ai",
            };
          }),
        );
        setSuggesting({
          done: Math.min(start + batch.length, payees.length),
          total: payees.length,
        });
      }
      showSuccess(
        t("statementImport.suggested", {
          count: answered,
          defaultValue:
            "The AI suggested categories for {{count}} payees. Check them before adding.",
        }),
      );
    } catch (error) {
      if (stopped()) return;
      console.error("Suggesting statement categories failed", error);
      // Say why (no credit, wrong key…) rather than only that it failed.
      const reason = describeAiError(error, t);
      const failed = t("statementImport.suggestFailed", {
        defaultValue: "The AI could not suggest categories.",
      });
      showError(reason || failed);
    } finally {
      if (!stopped()) setSuggesting(null);
    }
  };

  /** Stops at once; categories already filled stay. */
  const stopSuggestions = () => {
    suggestRun.current += 1;
    setSuggesting(null);
  };

  const ticked = rows.filter((row) => row.ticked);
  const incomplete = ticked.some((row) => !rowIsComplete(row));

  const save = async () => {
    if (!activeLedger || !account.trim() || ticked.length === 0 || incomplete)
      return;
    setSaving(true);
    try {
      const { added } = await saveStatementRows(
        dataProvider,
        activeLedger.id,
        ticked.map((row) => ({
          date: toStoredDate(row.date),
          vendor: row.vendor,
          amount: Number(row.amount),
          remarks: row.remarks,
          category: row.category.trim() || UNCATEGORIZED,
          sub_category: row.subCategory,
        })),
        {
          account: account.trim(),
          currency: accountCurrencyMap.get(account) ?? activeLedger.currency,
          category,
        },
      );
      await invalidateAllData();
      showSuccess(
        t("statementImport.added", {
          count: added.length,
          defaultValue:
            "Added {{count}} transactions. Undo them in Change history.",
        }),
      );
      onOpenChange(false);
    } catch (error) {
      console.error("Adding statement rows failed", error);
      showError(
        t("statementImport.saveFailed", {
          defaultValue: "The transactions could not be added.",
        }),
      );
    } finally {
      setSaving(false);
    }
  };

  const toCheck = rows.filter((row) => reasonsFor(row).length > 0).length;
  const shown = onlyToCheck
    ? rows.filter((row) => reasonsFor(row).length > 0)
    : rows;
  const allTicked = shown.length > 0 && shown.every((row) => row.ticked);
  const someTicked = shown.some((row) => row.ticked);
  const tickShown = (ticked: boolean) => {
    const indexes = new Set(shown.map((row) => row.index));
    setRows((current) =>
      current.map((row) => (indexes.has(row.index) ? { ...row, ticked } : row)),
    );
  };
  const reasonText = (reason: CheckReason) =>
    reason === "sign"
      ? t("statementImport.why.sign", {
          defaultValue: "In or out is unclear",
        })
      : reason === "date"
        ? t("statementImport.why.date", {
            defaultValue: "Day and month may be swapped",
          })
        : reason === "noDate"
          ? t("statementImport.why.noDate", { defaultValue: "No date" })
          : reason === "amount"
            ? t("statementImport.why.amount", {
                defaultValue: "No amount",
              })
            : t("statementImport.why.payee", {
                defaultValue: "No payee found",
              });
  const categoryChoices = (row: { category: string; subCategory: string }) => [
    { value: UNCATEGORIZED, label: UNCATEGORIZED },
    ...categoryPathOptions(categories ?? [], subCategories ?? [], [], {
      category: row.category === UNCATEGORIZED ? "" : row.category,
      subCategory: row.subCategory,
    }).filter((option) => !option.label.startsWith(UNCATEGORIZED)),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90dvh] overflow-y-auto [@media(max-height:500px)]:max-h-[100dvh] [@media(max-height:500px)]:py-3 ${phase === "review" ? "sm:max-w-5xl" : "sm:max-w-md"}`}
      >
        {suggesting && (
          // Fixed inside the dialog (its transform makes it the frame), so it
          // covers the visible dialog however far the list is scrolled.
          <div
            className="fixed inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-background/85 p-6 backdrop-blur-sm sm:rounded-lg"
            role="status"
            aria-live="polite"
          >
            <Sparkles
              className="h-8 w-8 animate-pulse text-primary"
              aria-hidden="true"
            />
            <p className="text-center text-sm font-medium">
              {t("statementImport.suggesting", {
                done: suggesting.done,
                total: suggesting.total,
                defaultValue:
                  "Suggesting categories: {{done}} of {{total}} payees",
              })}
            </p>
            <Progress
              value={(suggesting.done / suggesting.total) * 100}
              className="h-2 w-full max-w-xs"
            />
            <p className="max-w-xs text-center text-xs text-slate-600 dark:text-slate-400">
              {t("statementImport.suggestingNote", {
                defaultValue:
                  "Categories fill in as each batch is answered. Stop keeps them.",
              })}
            </p>
            <Button type="button" variant="outline" onClick={stopSuggestions}>
              {t("statementImport.stop", { defaultValue: "Stop" })}
            </Button>
          </div>
        )}
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>
              {t("statementImport.title", {
                defaultValue: "Import bank statement",
              })}
            </DialogTitle>
            <InfoTip
              label={t("statementImport.infoLabel", {
                defaultValue: "About statement import",
              })}
              text={t("statementImport.info", {
                defaultValue:
                  "The PDF is read on this device and never sent anywhere. A password, if the PDF has one, is only used to open it and is not saved.",
              })}
            />
          </div>
          <DialogDescription>
            {phase === "review"
              ? t("statementImport.reviewAbout", {
                  defaultValue:
                    "Check the rows, then add them. Rows already in the account start unticked; rows in red need a look.",
                })
              : t("statementImport.pickAbout", {
                  defaultValue:
                    "Choose a statement PDF downloaded from your bank.",
                })}
          </DialogDescription>
        </DialogHeader>

        {phase === "pick" && (
          <div>
            <Button type="button" onClick={() => fileInput.current?.click()}>
              <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("statementImport.choose", {
                defaultValue: "Choose statement PDF",
              })}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                void pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        )}

        {phase === "password" && file && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (password) void read(file.data, password);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="statement-password">
                {t("statementImport.password", {
                  defaultValue: "This PDF is protected. Enter its password.",
                })}
              </Label>
              <Input
                id="statement-password"
                type="password"
                autoComplete="off"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={wrongPassword}
              />
              {wrongPassword && (
                <p className="text-sm text-destructive-text" role="alert">
                  {t("statementImport.wrongPassword", {
                    defaultValue: "That password did not open the PDF.",
                  })}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {t("statementImport.passwordNote", {
                  defaultValue:
                    "Banks often use part of your name and date of birth; their email says which.",
                })}
              </p>
            </div>
            <Button type="submit" disabled={!password}>
              {t("statementImport.open", { defaultValue: "Open" })}
            </Button>
          </form>
        )}

        {phase === "reading" && (
          <p
            className="flex items-center gap-2 text-sm"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t("statementImport.reading", {
              defaultValue: "Reading the statement…",
            })}
          </p>
        )}

        {phase === "review" && (
          <div className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="statement-account">
                  {t("statementImport.account", {
                    defaultValue: "Account of this statement",
                  })}
                </Label>
                <Combobox
                  inputId="statement-account"
                  options={accountOptions}
                  value={account}
                  onChange={setAccount}
                  onCreate={(name) => setAccount(name.trim())}
                  placeholder={t("statementImport.searchAccounts", {
                    defaultValue: "Pick or type a new account",
                  })}
                  emptyPlaceholder={t("statementImport.noMatch", {
                    defaultValue: "No match. Keep typing to add it.",
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="statement-category">
                  {t("statementImport.categoryAll", {
                    defaultValue: "Category for all rows",
                  })}
                </Label>
                <Combobox
                  inputId="statement-category"
                  options={categoryOptions}
                  value={category}
                  onChange={setAllCategories}
                  onCreate={setAllCategories}
                  placeholder={t("statementImport.searchCategories", {
                    defaultValue: "Pick or type a new category",
                  })}
                  emptyPlaceholder={t("statementImport.noMatch", {
                    defaultValue: "No match. Keep typing to add it.",
                  })}
                />
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t("statementImport.summary", {
                count: rows.length,
                defaultValue: "{{count}} transactions found.",
              })}{" "}
              {duplicates.size > 0 &&
                t("statementImport.duplicates", {
                  count: duplicates.size,
                  defaultValue:
                    "{{count}} are already in this account and start unticked.",
                })}
            </p>

            {toCheck > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
                <span className="min-w-0 flex-1">
                  {t("statementImport.toCheckRed", {
                    count: toCheck,
                    defaultValue:
                      "{{count}} rows need a look. They are marked in red.",
                  })}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-auto whitespace-normal"
                  onClick={() =>
                    document
                      .querySelector("[data-statement-check]")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                >
                  <ArrowDown className="mr-1 h-4 w-4" aria-hidden="true" />
                  {t("statementImport.goToCheck", {
                    defaultValue: "Go to first",
                  })}
                </Button>
              </div>
            )}

            <div className="sticky -top-4 z-10 -mx-1 flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background px-1 py-2 sm:-top-6">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox
                  className="touch-target"
                  checked={
                    allTicked ? true : someTicked ? "indeterminate" : false
                  }
                  onCheckedChange={(checked) => tickShown(checked === true)}
                />
                {t("statementImport.selectAll", {
                  count: ticked.length,
                  total: rows.length,
                  defaultValue: "Select all ({{count}} of {{total}} ticked)",
                })}
              </label>
              {toCheck > 0 && (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    className="touch-target"
                    checked={onlyToCheck}
                    onCheckedChange={(checked) =>
                      setOnlyToCheck(checked === true)
                    }
                  />
                  {t("statementImport.onlyToCheck", {
                    defaultValue: "Only rows that need a look",
                  })}
                </label>
              )}
              {aiReady && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void suggestCategories()}
                  disabled={Boolean(suggesting) || ticked.length === 0}
                  className="ml-auto h-auto whitespace-normal"
                >
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                  {t("statementImport.suggestTicked", {
                    defaultValue: "Suggest categories for ticked rows",
                  })}
                </Button>
              )}
            </div>

            <ul className="space-y-2">
              {shown.map((row) => {
                const isNew =
                  row.vendor.trim() &&
                  !knownPayees.has(row.vendor.trim().toLowerCase());
                const amount = Number(row.amount);
                const reasons = reasonsFor(row);
                const needsLook = reasons.length > 0;
                return (
                  <li
                    key={row.index}
                    {...(needsLook && { "data-statement-check": true })}
                    className={`flex min-w-0 gap-3 rounded-lg border p-2.5 ${
                      needsLook
                        ? "border-red-400 bg-red-50/70 dark:border-red-700 dark:bg-red-950/30"
                        : ""
                    } ${row.ticked ? "" : "bg-slate-50 dark:bg-slate-900/40"}`}
                  >
                    <Checkbox
                      className="touch-target mt-2"
                      checked={row.ticked}
                      onCheckedChange={(checked) =>
                        update(row.index, { ticked: checked === true })
                      }
                      aria-label={t("statementImport.include", {
                        name: row.vendor || row.date,
                        defaultValue: "Add {{name}}",
                      })}
                    />
                    <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_7rem] gap-2 sm:grid-cols-[9.5rem_minmax(0,1.4fr)_7.5rem] lg:grid-cols-[9.5rem_minmax(0,1.4fr)_7.5rem_minmax(0,1fr)_minmax(0,1fr)]">
                      <Input
                        type="date"
                        aria-label={t("statementImport.date", {
                          defaultValue: "Date",
                        })}
                        className="block h-10 w-full min-w-0 max-w-full appearance-none [&::-webkit-date-and-time-value]:text-left"
                        value={row.date}
                        onChange={(e) =>
                          update(row.index, { date: e.target.value })
                        }
                      />
                      <div className="order-3 col-span-2 min-w-0 sm:order-none sm:col-span-1">
                        <Combobox
                          inputId={`statement-row-payee-${row.index}`}
                          ariaLabel={t("statementImport.payee", {
                            defaultValue: "Payee",
                          })}
                          options={payeeOptions}
                          value={row.vendor}
                          onChange={(name) =>
                            update(row.index, { vendor: name })
                          }
                          onCreate={(name) =>
                            update(row.index, { vendor: name.trim() })
                          }
                          placeholder={t("statementImport.payee", {
                            defaultValue: "Payee",
                          })}
                          emptyPlaceholder={t("statementImport.noMatch", {
                            defaultValue: "No match. Keep typing to add it.",
                          })}
                        />
                      </div>
                      <AmountInput
                        negative
                        currency={accountCurrencyMap.get(account)}
                        aria-label={
                          amount > 0
                            ? t("statementImport.moneyIn", {
                                defaultValue: "In",
                              })
                            : t("statementImport.moneyOut", {
                                defaultValue: "Out (−)",
                              })
                        }
                        className={`order-2 text-right tabular-nums sm:order-none ${amount > 0 ? "text-green-700 dark:text-green-400" : ""}`}
                        value={row.amount}
                        onChange={(amount) => update(row.index, { amount })}
                      />
                      <div className="order-4 col-span-2 min-w-0 sm:order-none sm:col-span-3 lg:col-span-2">
                        <Combobox
                          inputId={`statement-row-category-${row.index}`}
                          ariaLabel={t("statementImport.rowCategory", {
                            defaultValue: "Category",
                          })}
                          options={categoryChoices(row)}
                          value={
                            row.category === UNCATEGORIZED
                              ? UNCATEGORIZED
                              : categoryPathKey(row.category, row.subCategory)
                          }
                          onChange={(key) => {
                            const path =
                              key && key !== UNCATEGORIZED
                                ? parseCategoryKey(key)
                                : {
                                    category: UNCATEGORIZED,
                                    subCategory: "",
                                  };
                            update(row.index, {
                              ...path,
                              categoryFrom: undefined,
                            });
                          }}
                          onCreate={(text) => {
                            const path = splitTypedCategory(
                              text,
                              categories ?? [],
                            );
                            update(row.index, {
                              category: path.category || UNCATEGORIZED,
                              subCategory: path.subCategory,
                              categoryFrom: undefined,
                            });
                          }}
                          placeholder={t("statementImport.rowCategory", {
                            defaultValue: "Category",
                          })}
                          emptyPlaceholder={t("statementImport.noMatch", {
                            defaultValue: "No match. Keep typing to add it.",
                          })}
                        />
                      </div>
                      {(needsLook ||
                        isNew ||
                        row.categoryFrom ||
                        (row.remarks && row.remarks !== row.vendor)) && (
                        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-slate-600 [overflow-wrap:anywhere] dark:text-slate-400 order-5 col-span-2 sm:order-none sm:col-span-3 lg:col-span-5">
                          {needsLook && (
                            <span className="font-semibold text-red-800 dark:text-red-200">
                              {reasons.map(reasonText).join(" · ")}
                            </span>
                          )}
                          {isNew && (
                            <span className="rounded bg-slate-100 px-1.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {t("statementImport.newPayee", {
                                defaultValue: "new payee",
                              })}
                            </span>
                          )}
                          {row.categoryFrom && (
                            <span className="rounded bg-slate-100 px-1.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {row.categoryFrom === "ai"
                                ? t("statementImport.fromAi", {
                                    defaultValue: "AI",
                                  })
                                : t("statementImport.fromHistory", {
                                    defaultValue: "as before",
                                  })}
                            </span>
                          )}
                          {row.remarks && row.remarks !== row.vendor && (
                            <span>{row.remarks}</span>
                          )}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {phase === "review" && (
          <DialogFooter className="items-center gap-2">
            {incomplete && (
              <p className="text-sm text-red-800 dark:text-red-200 sm:mr-auto">
                {t("statementImport.incomplete", {
                  defaultValue:
                    "Some ticked rows have no payee, date or amount. Fix or untick the rows in red to add.",
                })}
              </p>
            )}
            <Button
              type="button"
              onClick={() => void save()}
              disabled={
                saving || !account.trim() || ticked.length === 0 || incomplete
              }
              className="h-auto whitespace-normal"
            >
              {saving && (
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {t("statementImport.add", {
                count: ticked.length,
                defaultValue: "Add {{count}} transactions",
              })}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};
