import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InfoTip } from "@/components/attachments/InfoTip";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { pdfPasswordProblem } from "@/utils/attachments/pdfjs";
import { matchPayee } from "@/utils/billScan/extractBillFields";
import { parseStatement } from "@/utils/statementImport/parseStatement";
import {
  readStatementPdf,
  StatementHasNoTextError,
} from "@/utils/statementImport/readStatementPdf";
import {
  alreadyInAccount,
  saveStatementRows,
} from "@/utils/statementImport/saveStatementRows";
import { showError, showSuccess } from "@/utils/toast";

const UNCATEGORIZED = "Uncategorized";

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
  /** In or out, or the day and month, could not be settled. */
  check: boolean;
}

const rowIsComplete = (row: Row) =>
  Boolean(row.date) &&
  Boolean(row.vendor.trim()) &&
  Number.isFinite(Number(row.amount)) &&
  Number(row.amount) !== 0;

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
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const {
    accounts,
    vendors,
    categories,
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

  useEffect(() => {
    if (!open) {
      setPhase("pick");
      setFile(undefined);
      setPassword("");
      setWrongPassword(false);
      setRows([]);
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
    const names = (accounts ?? []).map((a) => a.name);
    if ((!account || !names.includes(account)) && names.length) {
      setAccount(names[0]);
    }
  }, [account, accounts]);
  useEffect(() => {
    if (
      category !== UNCATEGORIZED &&
      !(categories ?? []).some((c) => c.name === category)
    ) {
      setCategory(UNCATEGORIZED);
    }
  }, [category, categories]);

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
      const found = parseStatement(pages, { dateOrder: dateOrder() });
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
      setRows(
        found.map((row) => ({
          index: row.index,
          date: formatDateToYYYYMMDD(row.date),
          vendor: matchPayee(row.payee, payeeNames) ?? row.payee,
          amount: String(
            cardNow.current && row.signFrom === "balance"
              ? -row.amount
              : row.amount,
          ),
          readAmount: String(
            cardNow.current && row.signFrom === "balance"
              ? -row.amount
              : row.amount,
          ),
          fromBalance: row.signFrom === "balance",
          remarks: row.description,
          ticked: true,
          check: !row.signSure || row.dateUnclear || !row.payee,
        })),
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
        error instanceof StatementHasNoTextError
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

  const ticked = rows.filter((row) => row.ticked);
  const incomplete = ticked.some((row) => !rowIsComplete(row));

  const save = async () => {
    if (!activeLedger || !account || ticked.length === 0 || incomplete) return;
    setSaving(true);
    try {
      const { added } = await saveStatementRows(
        dataProvider,
        activeLedger.id,
        ticked.map((row) => ({
          date: new Date(`${row.date}T12:00:00`).toISOString(),
          vendor: row.vendor,
          amount: Number(row.amount),
          remarks: row.remarks,
        })),
        {
          account,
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

  const toCheck = rows.filter((row) => row.check).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl [@media(max-height:500px)]:max-h-[100dvh] [@media(max-height:500px)]:py-3">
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
                    "Check the rows, then add them. Rows already in the account start unticked.",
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
                <Select value={account} onValueChange={setAccount}>
                  <SelectTrigger id="statement-account">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(accounts ?? []).map((a) => (
                      <SelectItem key={a.name} value={a.name}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="statement-category">
                  {t("billScan.batch.category", { defaultValue: "Category" })}
                </Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="statement-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[UNCATEGORIZED, ...(categories ?? []).map((c) => c.name)]
                      .filter((name, i, all) => all.indexOf(name) === i)
                      .map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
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
                })}{" "}
              {toCheck > 0 &&
                t("statementImport.toCheck", {
                  count: toCheck,
                  defaultValue: "{{count}} marked Check need a look.",
                })}
            </p>

            <ul className="space-y-2">
              {rows.map((row) => {
                const isNew =
                  row.vendor.trim() &&
                  !knownPayees.has(row.vendor.trim().toLowerCase());
                const amount = Number(row.amount);
                return (
                  <li
                    key={row.index}
                    className="flex min-w-0 gap-3 rounded-lg border p-3"
                  >
                    <Checkbox
                      className="touch-target mt-1"
                      checked={row.ticked}
                      onCheckedChange={(checked) =>
                        update(row.index, { ticked: checked === true })
                      }
                      aria-label={t("statementImport.include", {
                        name: row.vendor || row.date,
                        defaultValue: "Add {{name}}",
                      })}
                    />
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[9.5rem_minmax(0,1fr)_8rem]">
                      <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span>
                          {t("statementImport.date", { defaultValue: "Date" })}
                        </span>
                        <Input
                          type="date"
                          className="block h-10 w-full min-w-0 max-w-full appearance-none [&::-webkit-date-and-time-value]:text-left"
                          value={row.date}
                          onChange={(e) =>
                            update(row.index, { date: e.target.value })
                          }
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span className="flex flex-wrap items-center gap-2">
                          {t("statementImport.payee", {
                            defaultValue: "Payee",
                          })}
                          {isNew && (
                            <span className="rounded bg-slate-100 px-1.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {t("billScan.batch.newTag", {
                                defaultValue: "new",
                              })}
                            </span>
                          )}
                          {row.check && (
                            <span className="rounded bg-amber-100 px-1.5 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
                              {t("statementImport.check", {
                                defaultValue: "Check",
                              })}
                            </span>
                          )}
                        </span>
                        <Input
                          value={row.vendor}
                          onChange={(e) =>
                            update(row.index, { vendor: e.target.value })
                          }
                        />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span>
                          {amount > 0
                            ? t("statementImport.moneyIn", {
                                defaultValue: "In",
                              })
                            : t("statementImport.moneyOut", {
                                defaultValue: "Out (−)",
                              })}
                        </span>
                        <Input
                          inputMode="decimal"
                          className={`tabular-nums ${amount > 0 ? "text-green-700 dark:text-green-400" : ""}`}
                          value={row.amount}
                          onChange={(e) =>
                            update(row.index, { amount: e.target.value })
                          }
                        />
                      </label>
                      {row.remarks && row.remarks !== row.vendor && (
                        <p className="text-xs text-slate-600 [overflow-wrap:anywhere] dark:text-slate-400 sm:col-span-3">
                          {row.remarks}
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
          <DialogFooter>
            <Button
              type="button"
              onClick={() => void save()}
              disabled={saving || !account || ticked.length === 0 || incomplete}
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
