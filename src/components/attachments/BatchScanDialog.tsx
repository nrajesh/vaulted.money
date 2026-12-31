import {
  forgetPdfPasswords,
  passwordFor,
} from "@/utils/attachments/pdfPassword";
import { describeAiError } from "@/utils/aiProviderError";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, FolderOpen, Images, Loader2, Sparkles } from "lucide-react";
import { AmountInput } from "@/components/ui/amount-input";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useAIConfig } from "@/hooks/useAIConfig";
import { useRefreshAttachments } from "@/hooks/useAttachments";
import { consentDestination, requestAiConsent } from "@/utils/aiConsent";
import { isAiReady } from "@/utils/aiModels";
import { readBillWithAi } from "@/utils/billScan/aiBillFields";
import { cn, formatDateToYYYYMMDD } from "@/lib/utils";
import { convertAttachment } from "@/utils/attachments/convertAttachment";
import { AttachmentTooLargeError } from "@/utils/attachments/errors";
import { createBillReader } from "@/utils/billScan/readBillText";
import { saveScannedBills } from "@/utils/billScan/saveScannedBills";
import {
  needsAttention,
  rowIsComplete,
  scanBillBatch,
  type ReviewRow,
  type ScannedBill,
} from "@/utils/billScan/scanBillBatch";
import { formatDisplayDate } from "@/utils/dateFormat";
import { showError, showSuccess } from "@/utils/toast";
import { InfoTip } from "./InfoTip";

const ACCEPT = "image/*,application/pdf,.pdf,.heic,.heif";
const UNCATEGORIZED = "Uncategorized";

const dateOrder = (): "DMY" | "MDY" =>
  /^en-(US|PH)|^en$/.test(navigator.language) ? "MDY" : "DMY";

/** Small preview of a converted bill (images only; PDFs show an icon). */
const BillThumb = ({ bill }: { bill: ScannedBill }) => {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!bill.file || bill.file.mime_type === "application/pdf") return;
    const next = URL.createObjectURL(
      new Blob([bill.file.data], { type: bill.file.mime_type }),
    );
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [bill.file]);
  return url ? (
    <img
      src={url}
      alt=""
      className="h-14 w-11 shrink-0 sm:h-20 sm:w-16 [@media(max-height:500px)]:hidden rounded border object-cover"
    />
  ) : (
    <div className="flex h-14 w-11 shrink-0 sm:h-20 sm:w-16 items-center [@media(max-height:500px)]:hidden justify-center rounded border">
      <FileText className="h-6 w-6 text-slate-600 dark:text-slate-300" />
    </div>
  );
};

/**
 * "Scan bills" (spec 036): several bills read one after another on the
 * device, then a review screen. Rows that need attention come first; the
 * same file scanned twice starts unticked; a lookalike purchase (same date,
 * payee and amount) is only a note, because repeat purchases are real.
 * Nothing is saved until "Add N transactions".
 */
export const BatchScanDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const {
    accounts: allAccounts,
    vendors,
    categories,
    transactions,
    accountCurrencyMap,
    invalidateAllData,
  } = useTransactions();
  // Nothing new is paid from a closed account.
  const accounts = useMemo(
    () => allAccounts?.filter((a) => !a.closed),
    [allAccounts],
  );
  const hiddenAccounts = (accounts ?? []).filter((a) => a.hidden);
  const shownAccounts = (accounts ?? []).filter((a) => !a.hidden);
  const refreshAttachments = useRefreshAttachments();
  const filesInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  const [phase, setPhase] = useState<"pick" | "reading" | "review">("pick");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [bills, setBills] = useState<ScannedBill[]>([]);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState(UNCATEGORIZED);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      // Closing throws the scan away; only "Stop and review" keeps a partial batch.
      abort.current?.abort();
      abort.current = null;
      setPhase("pick");
      setBills([]);
      setRows([]);
      setAiFilled(new Set());
    }
  }, [open]);
  // Default "Paid from": the account most used for recent spending, not
  // simply the first in the list (often a savings or brokerage account).
  useEffect(() => {
    if (account || !accounts?.length) return;
    const names = new Set(accounts.map((a) => a.name));
    const uses = new Map<string, number>();
    for (const tx of (transactions ?? []).slice(0, 300)) {
      if (tx.amount < 0 && !tx.transfer_id && names.has(tx.account)) {
        uses.set(tx.account, (uses.get(tx.account) ?? 0) + 1);
      }
    }
    const busiest = [...uses].sort((a, b) => b[1] - a[1])[0]?.[0];
    setAccount(busiest ?? accounts[0].name);
  }, [account, accounts, transactions]);

  const start = async (list: FileList | null) => {
    const files = [...(list ?? [])].filter(
      (f) => /^image\//.test(f.type) || /\.(pdf|heic|heif)$/i.test(f.name),
    );
    if (!files.length || !activeLedger) return;
    const controller = new AbortController();
    abort.current = controller;
    const reader = createBillReader();
    controller.signal.addEventListener("abort", () => void reader.close());
    setPhase("reading");
    setAiFilled(new Set());
    try {
      const passwords = new Map<File, string | undefined>();
      const scanned = await scanBillBatch(
        files,
        {
          convert: async (file) => {
            const password = await passwordFor(file);
            passwords.set(file, password);
            return convertAttachment(file, password);
          },
          readText: (file) => reader.read(file, passwords.get(file)),
          isTooLarge: (e) => e instanceof AttachmentTooLargeError,
          findSameFile: async (sha) => {
            const [same] = await dataProvider.findAttachmentsByHash(
              activeLedger.id,
              sha,
            );
            const tx =
              same &&
              (await dataProvider.getTransactionById(same.transaction_id));
            return tx
              ? {
                  vendor: tx.vendor,
                  date: formatDisplayDate(tx.date, i18n.language),
                }
              : undefined;
          },
        },
        {
          signal: controller.signal,
          dateOrder: dateOrder(),
          payees: (vendors ?? []).map((v) => v.name),
          currency: activeLedger?.currency,
          onProgress: (done, total) => setProgress({ done, total }),
        },
      );
      // The dialog was closed (or a newer scan started) while reading.
      if (abort.current !== controller) return;
      if (controller.signal.aborted && scanned.length === 0) {
        setPhase("pick");
        return;
      }
      // Rows that need the person come first; otherwise keep the file order.
      const ordered = [...scanned].sort(
        (a, b) => Number(needsAttention(b)) - Number(needsAttention(a)),
      );
      setBills(ordered);
      setRows(
        ordered.map((bill) => ({
          index: bill.index,
          date: bill.fields.date
            ? formatDateToYYYYMMDD(new Date(bill.fields.date.value))
            : "",
          vendor: bill.fields.payee?.value ?? "",
          amount: String(bill.fields.amount?.value ?? ""),
          ticked: !bill.error && !bill.sameFile,
        })),
      );
      setPhase("review");
    } finally {
      await reader.close();
      forgetPdfPasswords();
    }
  };

  // "Ask AI" (spec 036): only offered with an AI provider set up, only on
  // request, and asked about every time (the text holds amounts and dates).
  const { config: aiConfig } = useAIConfig();
  const aiReady = Boolean(
    aiConfig.provider && isAiReady(aiConfig.provider, aiConfig.apiKey),
  );
  const [aiBusy, setAiBusy] = useState<number | null>(null);
  const [aiFilled, setAiFilled] = useState<Set<number>>(new Set());

  // One bill at a time: a second click while the question is open would
  // otherwise ride on the same "Allow" and send a bill it never named.
  const aiLock = useRef(false);

  const askAi = async (bill: ScannedBill) => {
    const provider = aiConfig.provider;
    if (!provider || !bill.text || aiLock.current) return;
    aiLock.current = true;
    setAiBusy(bill.index);
    try {
      if (!(await requestAiConsent(provider, undefined, { billCount: 1 }))) {
        return;
      }
      const found = await readBillWithAi(provider, aiConfig.apiKey, bill.text);
      if (!found.date && !found.amount && !found.payee) {
        showError(
          t("billScan.ai.nothing", {
            defaultValue: "The AI found nothing it was sure of on this bill.",
          }),
        );
        return;
      }
      // Fill only what the scan was unsure of or missed, and never a value
      // the person has typed or corrected since.
      const row = rows.find((r) => r.index === bill.index);
      const scanned = {
        date: bill.fields.date
          ? formatDateToYYYYMMDD(new Date(bill.fields.date.value))
          : "",
        amount: String(bill.fields.amount?.value ?? ""),
        vendor: bill.fields.payee?.value ?? "",
      };
      const edited = (key: "date" | "amount" | "vendor") =>
        Boolean(row && row[key] !== scanned[key]);
      const take = {
        date:
          found.date &&
          bill.fields.date?.confidence !== "high" &&
          !edited("date"),
        amount:
          found.amount &&
          bill.fields.amount?.confidence !== "high" &&
          !edited("amount"),
        payee:
          found.payee &&
          bill.fields.payee?.confidence !== "high" &&
          !edited("vendor"),
      };
      const fields = {
        ...bill.fields,
        ...(take.date && { date: found.date }),
        ...(take.amount && { amount: found.amount }),
        ...(take.payee && { payee: found.payee }),
      };
      setBills((current) =>
        current.map((b) => (b.index === bill.index ? { ...b, fields } : b)),
      );
      update(bill.index, {
        ...(take.date &&
          found.date && {
            date: formatDateToYYYYMMDD(new Date(found.date.value)),
          }),
        ...(take.amount &&
          found.amount && { amount: String(found.amount.value) }),
        ...(take.payee && found.payee && { vendor: found.payee.value }),
      });
      setAiFilled((current) => new Set(current).add(bill.index));
    } catch (error) {
      console.error("Reading a bill with AI failed", error);
      const failed = t("billScan.ai.failed", {
        provider: consentDestination(provider),
        defaultValue:
          "{{provider}} could not read this bill. Fill it in by hand.",
      });
      const reason = describeAiError(error, t);
      showError(reason || failed);
    } finally {
      aiLock.current = false;
      setAiBusy(null);
    }
  };

  const update = (index: number, patch: Partial<ReviewRow>) =>
    setRows((current) =>
      current.map((row) => (row.index === index ? { ...row, ...patch } : row)),
    );

  const ticked = rows.filter((row) => row.ticked);
  const incomplete = ticked.filter((row) => !rowIsComplete(row)).length;

  // Same date, payee and amount as a saved transaction: only a note.
  const lookalikes = useMemo(() => {
    const keys = new Set(
      (transactions ?? []).map(
        (tx) =>
          `${tx.date.slice(0, 10)}|${tx.vendor.toLowerCase()}|${Math.abs(tx.amount)}`,
      ),
    );
    return new Set(
      rows
        .filter((row) =>
          keys.has(
            `${row.date}|${row.vendor.trim().toLowerCase()}|${Number(row.amount)}`,
          ),
        )
        .map((row) => row.index),
    );
  }, [rows, transactions]);

  const add = async () => {
    if (!activeLedger || !account || ticked.length === 0 || incomplete) return;
    setSaving(true);
    try {
      const byIndex = new Map(bills.map((bill) => [bill.index, bill]));
      const { added, billsFailed } = await saveScannedBills(
        dataProvider,
        activeLedger.id,
        ticked.map((row) => ({
          date: row.date,
          vendor: row.vendor,
          amount: Number(row.amount),
          file: byIndex.get(row.index)?.file,
        })),
        {
          account,
          currency: accountCurrencyMap.get(account) ?? activeLedger.currency,
          category,
        },
      );
      await invalidateAllData();
      await refreshAttachments();
      showSuccess(
        t("billScan.batch.added", {
          count: added.length,
          defaultValue:
            "Added {{count}} transactions. Undo them in Change history.",
        }),
      );
      if (billsFailed > 0) {
        showError(
          t("billScan.batch.billsFailed", {
            count: billsFailed,
            defaultValue: "{{count}} bills could not be attached.",
          }),
        );
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Adding scanned bills failed", error);
      showError(
        t("billScan.batch.saveFailed", {
          defaultValue: "The transactions could not be added.",
        }),
      );
    } finally {
      setSaving(false);
    }
  };

  // Payees the ledger already has; anything else is added as a new payee.
  const knownPayees = useMemo(
    () => new Set((vendors ?? []).map((v) => v.name.trim().toLowerCase())),
    [vendors],
  );

  const fieldLabel = (key: "date" | "amount" | "payee") =>
    t(`billScan.field.${key}`, { defaultValue: key });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] overflow-y-auto sm:max-w-3xl [@media(max-height:500px)]:max-h-[100dvh] [@media(max-height:500px)]:pt-3",
          // The bar with Add sticks to the bottom edge. With padding under it,
          // the list would show through in the strip below the button.
          phase === "review"
            ? "pb-0 sm:pb-0"
            : "[@media(max-height:500px)]:pb-3",
        )}
      >
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>
              {t("billScan.batch.title", { defaultValue: "Scan bills" })}
            </DialogTitle>
            <InfoTip
              label={t("billScan.infoLabel", {
                defaultValue: "About scanning",
              })}
              text={t("billScan.batch.info", {
                defaultValue:
                  "Bills are read one by one on this device. Check each row; nothing is added until you choose Add.",
              })}
            />
          </div>
          <DialogDescription>
            {phase === "review"
              ? t("billScan.batch.reviewAbout", {
                  defaultValue:
                    "Rows marked Check first need you. Untick a row to leave it out.",
                })
              : t("billScan.batch.pickAbout", {
                  defaultValue: "Pick the photos or PDFs of your bills.",
                })}
          </DialogDescription>
        </DialogHeader>

        {phase === "pick" && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => filesInput.current?.click()}>
              <Images className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("billScan.batch.pickFiles", { defaultValue: "Choose bills" })}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="hidden md:inline-flex"
              onClick={() => folderInput.current?.click()}
            >
              <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("billScan.batch.pickFolder", {
                defaultValue: "Choose a folder",
              })}
            </Button>
            <input
              ref={filesInput}
              type="file"
              multiple
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                void start(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              ref={folderInput}
              type="file"
              className="hidden"
              {...({ webkitdirectory: "" } as Record<string, string>)}
              onChange={(e) => {
                void start(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        )}

        {phase === "reading" && (
          <div className="space-y-3" role="status" aria-live="polite">
            <p className="flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("billScan.batch.progress", {
                done: Math.min(progress.done + 1, progress.total),
                total: progress.total,
                defaultValue: "Reading bill {{done}} of {{total}}…",
              })}
            </p>
            <Progress
              value={
                progress.total ? (progress.done / progress.total) * 100 : 0
              }
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => abort.current?.abort()}
            >
              {t("billScan.batch.stop", { defaultValue: "Stop and review" })}
            </Button>
          </div>
        )}

        {phase === "review" && (
          // min-w-0: the dialog is a grid, and a long file name would
          // otherwise widen it past a phone screen.
          <div className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="scan-account">
                  {t("billScan.batch.account", { defaultValue: "Paid from" })}
                </Label>
                <Select value={account} onValueChange={setAccount}>
                  <SelectTrigger id="scan-account">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {shownAccounts.map((a) => (
                      <SelectItem key={a.name} value={a.name}>
                        {a.name}
                      </SelectItem>
                    ))}
                    {hiddenAccounts.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>
                          {t("accounts.hiddenGroup", {
                            defaultValue: "Hidden accounts",
                          })}
                        </SelectLabel>
                        {hiddenAccounts.map((a) => (
                          <SelectItem
                            key={a.name}
                            value={a.name}
                            className="text-muted-foreground"
                          >
                            {a.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="scan-category">
                  {t("billScan.batch.category", { defaultValue: "Category" })}
                </Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="scan-category">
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

            <ul className="space-y-3">
              {bills.map((bill) => {
                const row = rows.find((r) => r.index === bill.index)!;
                const check = needsAttention(bill);
                const missing = [
                  (!bill.fields.date ||
                    bill.fields.date.confidence === "low") &&
                    fieldLabel("date"),
                  (!bill.fields.amount ||
                    bill.fields.amount.confidence === "low") &&
                    fieldLabel("amount"),
                  !bill.fields.payee && fieldLabel("payee"),
                ].filter(Boolean);
                const name = row.vendor || bill.fileName;
                return (
                  <li
                    key={bill.index}
                    className="flex min-w-0 gap-3 rounded-lg border p-3"
                  >
                    <Checkbox
                      className="touch-target mt-1"
                      checked={row.ticked}
                      disabled={!bill.file}
                      onCheckedChange={(checked) =>
                        update(bill.index, { ticked: checked === true })
                      }
                      aria-label={t("billScan.batch.include", {
                        name,
                        defaultValue: "Add {{name}}",
                      })}
                    />
                    <BillThumb bill={bill} />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-sm text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
                        {bill.fileName}
                        {check && (
                          <span className="ml-2 whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                            {t("billScan.batch.checkBadge", {
                              defaultValue: "Check",
                            })}
                          </span>
                        )}
                      </p>
                      {bill.error ? (
                        <p className="text-sm text-red-700 dark:text-red-400">
                          {bill.error === "too_large"
                            ? t("billScan.batch.tooLarge", {
                                defaultValue: "Over 25 MB; left out.",
                              })
                            : t("billScan.failed", {
                                defaultValue: "This file could not be read.",
                              })}
                        </p>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-3">
                          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span className="capitalize">
                              {fieldLabel("date")}
                            </span>
                            <Input
                              aria-invalid={!row.date}
                              className="block h-10 w-full min-w-0 max-w-full appearance-none [&::-webkit-date-and-time-value]:text-left aria-[invalid=true]:border-amber-600 dark:aria-[invalid=true]:border-amber-400"
                              type="date"
                              value={row.date}
                              onChange={(e) =>
                                update(bill.index, { date: e.target.value })
                              }
                            />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>
                              <span className="capitalize">
                                {fieldLabel("payee")}
                              </span>
                              {row.vendor.trim() &&
                                !knownPayees.has(
                                  row.vendor.trim().toLowerCase(),
                                ) && (
                                  <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 font-normal text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    (
                                    {t("billScan.batch.newTag", {
                                      defaultValue: "new",
                                    })}
                                    )
                                  </span>
                                )}
                            </span>
                            <Input
                              className="min-w-0"
                              value={row.vendor}
                              list="scan-payees"
                              onChange={(e) =>
                                update(bill.index, { vendor: e.target.value })
                              }
                            />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span className="capitalize">
                              {fieldLabel("amount")}
                            </span>
                            <AmountInput
                              aria-invalid={!(Number(row.amount) > 0)}
                              currency={accountCurrencyMap.get(account)}
                              value={row.amount}
                              className="min-w-0 aria-[invalid=true]:border-amber-600 dark:aria-[invalid=true]:border-amber-400 tabular-nums"
                              onChange={(amount) =>
                                update(bill.index, { amount })
                              }
                            />
                          </label>
                        </div>
                      )}
                      {!bill.error && missing.length > 0 && (
                        <p className="text-sm text-amber-800 dark:text-amber-300">
                          {t("billScan.check", {
                            fields: missing.join(", "),
                            defaultValue: "Please check: {{fields}}.",
                          })}
                        </p>
                      )}
                      {aiFilled.has(bill.index) && (
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {t("billScan.ai.filled", {
                            defaultValue:
                              "Filled in by AI. Check it before adding.",
                          })}
                        </p>
                      )}
                      {!bill.error &&
                        aiReady &&
                        bill.text?.trim() &&
                        !aiFilled.has(bill.index) &&
                        missing.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-auto min-h-9 whitespace-normal"
                            disabled={aiBusy !== null}
                            onClick={() => void askAi(bill)}
                          >
                            {aiBusy === bill.index ? (
                              <Loader2
                                className="mr-2 h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Sparkles
                                className="mr-2 h-4 w-4"
                                aria-hidden="true"
                              />
                            )}
                            {t("billScan.ai.ask", {
                              defaultValue: "Ask AI to read it",
                            })}
                          </Button>
                        )}
                      {bill.sameFile && (
                        <p className="text-sm text-amber-800 dark:text-amber-300">
                          {bill.sameFile.inBatch
                            ? t("billScan.batch.sameInBatch", {
                                defaultValue:
                                  "The same file is in this batch already.",
                              })
                            : t("billScan.alreadyAttached", {
                                vendor: bill.sameFile.vendor,
                                date: bill.sameFile.date,
                                defaultValue:
                                  "This bill is already attached to {{vendor}} on {{date}}.",
                              })}
                        </p>
                      )}
                      {!bill.sameFile && lookalikes.has(bill.index) && (
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {t("billScan.batch.lookalike", {
                            defaultValue:
                              "A purchase with the same date, payee and amount exists. Repeat purchases happen, so it stays ticked.",
                          })}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <datalist id="scan-payees">
              {(vendors ?? []).map((v) => (
                <option key={v.name} value={v.name} />
              ))}
            </datalist>
          </div>
        )}

        {phase === "review" && (
          <DialogFooter className="sticky bottom-0 -mx-4 gap-2 border-t bg-background px-4 py-3 sm:-mx-6 sm:px-6 sm:items-center">
            {incomplete > 0 && (
              <p className="text-sm text-amber-800 dark:text-amber-300">
                {t("billScan.batch.incomplete", {
                  count: incomplete,
                  defaultValue: "Fill in or untick {{count}} rows.",
                })}
              </p>
            )}
            <Button
              type="button"
              className="h-auto whitespace-normal"
              disabled={
                saving || ticked.length === 0 || incomplete > 0 || !account
              }
              onClick={() => void add()}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("billScan.batch.add", {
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
