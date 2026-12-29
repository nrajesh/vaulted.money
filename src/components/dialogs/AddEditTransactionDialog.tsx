import type { TransactionType } from "@/components/dialogs/hooks/useTransactionFormLogic";
import { formatDisplayDate } from "@/utils/dateFormat";
import {
  categoryPathKey,
  categoryPathOptions,
  parseCategoryKey,
  splitTypedCategory,
  type CategoryPath,
} from "@/utils/categoryPath";
import { planSchedule } from "@/utils/scheduleUtils";
import { applyOccurrenceEditToSchedule } from "@/utils/scheduleUtils";
import { isAiConsentDeclined } from "@/utils/aiConsent";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import {
  ScanBillButton,
  type ScanResult,
} from "@/components/attachments/ScanBillButton";
import * as React from "react";
import { useIgnoreDoubleClickClose } from "@/hooks/useIgnoreDoubleClickClose";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AmountInput } from "@/components/ui/amount-input";
import { useTransactions } from "@/contexts/TransactionsContext";
import { Combobox } from "@/components/ui/combobox";
import { useCurrency } from "@/contexts/CurrencyContext";
import { ArrowLeft, Check, ChevronRight, Loader2, Search } from "lucide-react";
import { useAIConfig } from "@/hooks/useAIConfig";
import { useAutoCategorize } from "@/hooks/useAutoCategorize";
import { showError, showSuccess } from "@/utils/toast";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate } from "react-router-dom";
import { ToastAction } from "@/components/ui/toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RecurrenceUpdateDialog } from "./RecurrenceUpdateDialog";
import {
  useTransactionFormLogic,
  AddEditTransactionFormValues,
} from "./hooks/useTransactionFormLogic";
import { useTranslation } from "react-i18next";
import { useIsCompactScreen } from "@/hooks/use-mobile";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { isAiReady } from "@/utils/aiModels";
import {
  AttachmentField,
  type AttachmentChange,
} from "@/components/attachments/AttachmentField";
import { useDataProvider } from "@/context/DataProviderContext";
import {
  useRefreshAttachments,
  ATTACHMENTS_QUERY_KEY,
} from "@/hooks/useAttachments";
import { useQuery } from "@tanstack/react-query";
import { requestPersistentStorage } from "@/utils/attachments/storageQuota";
import { format } from "date-fns";
import { DateShortcuts } from "./DateShortcuts";
import { DayField } from "./DayField";
import { dayAfter } from "@/utils/dayAfter";
import { ScheduleRepeat } from "./ScheduleRepeat";
import { readInterval } from "@/utils/scheduleInterval";

interface AddEditTransactionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSuccess?: (accountName?: string) => void;
  transactionToEdit?: Record<string, unknown> | null;
  /**
   * Set by Scheduled transactions: the window then saves a schedule. `transactionToEdit`
   * is the schedule (or the values a new one starts from).
   */
  schedule?: ScheduleSave;
}

export interface ScheduleSave {
  onSubmit: (values: Record<string, unknown>) => void;
  isSubmitting?: boolean;
}

type MobilePickerKind = "account" | "vendor" | "category";

type PickerOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

const formatCompactDate = (value?: string) => {
  if (!value) return "Not set";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

const displayValue = (value: string | undefined, fallback: string) =>
  value?.trim() ? value : fallback;

const MobileSelectionRow = ({
  label,
  value,
  placeholder,
  onClick,
  disabled,
  note,
  error,
}: {
  label: string;
  value?: string;
  placeholder: string;
  onClick: () => void;
  disabled?: boolean;
  note?: React.ReactNode;
  error?: string;
}) => (
  <div>
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-14 w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors enabled:hover:bg-muted/60 disabled:opacity-60"
    >
      {/* A value too wide to sit beside the label drops under it, whole words. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <span
          className={`max-w-full break-words text-base font-medium ${error ? "text-destructive-text" : "text-foreground"}`}
        >
          {label}
        </span>
        <span className="ml-auto max-w-full break-words text-right text-base text-muted-foreground">
          {displayValue(value, placeholder)}
        </span>
      </span>
      {!disabled && (
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
      )}
    </button>
    {note}
    {error && (
      <p className="px-4 pb-2 text-sm font-medium text-destructive-text">
        {error}
      </p>
    )}
  </div>
);

/** A hint or warning about one field, shown under it. */
const FieldNote = ({
  children,
  warning,
  className = "",
}: {
  children?: React.ReactNode;
  warning?: boolean;
  className?: string;
}) =>
  children ? (
    <p
      role="status"
      className={`text-sm ${warning ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground"} ${className}`}
    >
      {children}
    </p>
  ) : null;

const MobilePickerView = ({
  title,
  value,
  options,
  searchPlaceholder,
  emptyPlaceholder,
  createLabel,
  onBack,
  onSelect,
  onCreate,
}: {
  title: string;
  value: string;
  options: PickerOption[];
  searchPlaceholder: string;
  emptyPlaceholder: string;
  createLabel: (query: string) => string;
  onBack: () => void;
  onSelect: (value: string) => void;
  onCreate?: (value: string) => void;
}) => {
  const [query, setQuery] = React.useState("");
  // Room under the last row, so it can be scrolled clear of the keyboard.
  const keyboardHeight = useKeyboardHeight();
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter(
        (option) =>
          option.label.toLowerCase().includes(normalizedQuery) ||
          option.value.toLowerCase().includes(normalizedQuery),
      )
    : options;
  const canCreate =
    !!onCreate &&
    query.trim().length > 0 &&
    !options.some((option) => option.label.toLowerCase() === normalizedQuery);

  return (
    <div className="flex h-dvh min-w-0 flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex min-h-14 items-center gap-2 border-b px-3 pr-14">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="h-11 w-11 shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Back</span>
        </Button>
        <h2 className="min-w-0 flex-1 break-words text-center text-lg font-semibold">
          {title}
        </h2>
      </div>

      <div className="border-b bg-muted/40 p-3">
        <div className="flex min-h-11 min-w-0 items-center gap-2 rounded-md bg-background px-3 shadow-sm">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-11 min-w-0 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            autoFocus
          />
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto"
        style={{ paddingBottom: keyboardHeight || undefined }}
      >
        {canCreate && (
          <button
            type="button"
            onClick={() => onCreate(query.trim())}
            className="flex min-h-14 w-full min-w-0 items-center justify-between gap-3 border-b px-4 py-3 text-left text-primary"
          >
            <span className="min-w-0 break-words font-medium">
              {createLabel(query.trim())}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </button>
        )}

        {filteredOptions.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            {emptyPlaceholder}
          </div>
        ) : (
          <div className="divide-y">
            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={option.disabled}
                onClick={() => onSelect(option.value)}
                className="flex min-h-14 w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors enabled:hover:bg-muted/60 disabled:opacity-45"
              >
                <span className="min-w-0 flex-1 break-words text-base">
                  {option.label}
                </span>
                {value === option.value && (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AddEditTransactionDialog: React.FC<AddEditTransactionDialogProps> = ({
  isOpen,
  onOpenChange,
  onSuccess,
  transactionToEdit,
  schedule,
}) => {
  const {
    accounts,
    addTransaction,
    updateTransaction,
    updateScheduledTransaction,
    scheduledTransactions,
    categories: allCategories,
    vendors,
    isLoadingAccounts,
    isLoadingVendors,
    isLoadingCategories,
    subCategories,
    accountCurrencyMap,
    transactions: allTransactions,
  } = useTransactions();
  const { currencySymbols, formatCurrency } = useCurrency();
  const { t, i18n } = useTranslation();
  const isMobile = useIsCompactScreen();

  const [recurrenceDialogOpen, setRecurrenceDialogOpen] = React.useState(false);
  const [pendingValues, setPendingValues] =
    React.useState<AddEditTransactionFormValues | null>(null);
  const [mobilePicker, setMobilePicker] =
    React.useState<MobilePickerKind | null>(null);
  const ignoreDoubleClickClose = useIgnoreDoubleClickClose(isOpen);
  const mobileDateInputRef = React.useRef<HTMLInputElement>(null);
  const mobileRecurrenceEndDateInputRef = React.useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const navigate = useNavigate();

  // Use the custom hook for form logic
  const {
    form,
    transactionType,
    setTransactionType,
    isTransfer,
    lockedType,
    isIncomingLeg,
    isCategoryLocked,
    accountCurrencySymbol,
    activeAccountCurrencyCode,
    destinationAccountCurrency,
    autoCalculatedReceivingAmount,
    allAccounts,
    baselineVendor,
  } = useTransactionFormLogic({
    transactionToEdit,
    isOpen,
    isSchedule: !!schedule,
  });

  // "Every 3 months": a schedule takes any interval, not only the named ones.
  const [every, setEvery] = React.useState({ value: "1", unit: "m" });
  React.useEffect(() => {
    if (isOpen) {
      setEvery(
        readInterval(transactionToEdit?.frequency as string | undefined),
      );
    }
  }, [isOpen, transactionToEdit]);

  // The schema lets a payee share the account's name only outside a transfer.
  React.useEffect(() => {
    form.setValue("singleSided", !isTransfer);
  }, [form, isTransfer]);

  const accountValue = form.watch("account");
  const vendorValue = form.watch("vendor");
  const categoryValue = form.watch("category");
  const subCategoryValue = form.watch("sub_category");
  const recurrenceFrequency = form.watch("recurrenceFrequency");

  const { config } = useAIConfig();
  const { autoCategorize, getHistoricalMapping } = useAutoCategorize();
  const [isAiLoading, setIsAiLoading] = React.useState(false);

  // The bill attached to this transaction (spec 036). Changes are kept here
  // and written when the transaction is saved.
  const dataProvider = useDataProvider();
  const refreshAttachments = useRefreshAttachments();
  const [attachmentChange, setAttachmentChange] =
    React.useState<AttachmentChange>({ kind: "keep" });
  const editedId =
    typeof transactionToEdit?.id === "string"
      ? transactionToEdit.id
      : undefined;
  React.useEffect(() => {
    if (isOpen) setAttachmentChange({ kind: "keep" });
  }, [isOpen, editedId]);
  const { data: existingAttachment } = useQuery({
    queryKey: [ATTACHMENTS_QUERY_KEY, "info", editedId],
    queryFn: async () => {
      const found = await dataProvider.getAttachment(editedId!);
      if (!found) return null;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { data, ...info } = found;
      return info;
    },
    enabled: Boolean(isOpen && editedId && !schedule),
  });

  // Runs after the transaction itself is saved. If the bill cannot be
  // stored (a full device, say), the transaction stays saved and the dialog
  // still closes, so trying again never adds a second transaction.
  const applyAttachmentChange = async (transactionId: string) => {
    if (attachmentChange.kind === "keep") return;
    try {
      if (attachmentChange.kind === "set") {
        await dataProvider.saveAttachment({
          ...attachmentChange.file,
          transaction_id: transactionId,
        });
        void requestPersistentStorage();
      } else {
        await dataProvider.deleteAttachment(transactionId);
      }
    } catch (error) {
      console.error("Saving the attached bill failed", error);
      showError(
        t("attachments.errors.saveFailed", {
          defaultValue:
            "The transaction was saved, but the bill was not. There may be no space left on this device. Open the transaction to try again.",
        }),
      );
    }
    await refreshAttachments();
  };

  const handleAutoCategorize = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!vendorValue) return;

    // 1. Try resolving locally first to save tokens
    const sortedHistory = [...allTransactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    const cached = getHistoricalMapping(
      vendorValue,
      sortedHistory,
      transactionToEdit?.id as string | undefined,
    );

    if (cached) {
      let updated = false;
      if (cached.categoryName) {
        form.setValue("category", cached.categoryName, {
          shouldValidate: true,
        });
        updated = true;
      }
      if (cached.subCategoryName) {
        form.setValue("sub_category", cached.subCategoryName, {
          shouldValidate: true,
        });
        updated = true;
      }

      if (updated) {
        toast({
          title: t("categorySource.copiedTitle", {
            defaultValue: "Copied from an earlier transaction",
          }),
          description: t("categorySource.copiedBody", {
            category: cached.categoryName,
            defaultValue: "Same payee. Category: {{category}}",
          }),
        });
        return; // Break early so we don't hit the AI
      }
    }

    // 2. Pre-flight check before pinging AI
    if (!config.provider || !isAiReady(config.provider, config.apiKey)) {
      toast({
        variant: "warning",
        title: "AI Not Configured",
        description: (
          <div className="flex flex-col gap-2">
            <span>Please configure your AI provider and API key</span>
            <Button
              variant="secondary"
              size="sm"
              asChild
              className="w-fit mt-1"
            >
              <Link to="/settings" onClick={() => onOpenChange(false)}>
                Go to AI settings
              </Link>
            </Button>
          </div>
        ),
      });
      return;
    }

    // 3. Fallback to pinging the AI if not found locally
    setIsAiLoading(true);
    try {
      const result = await autoCategorize(
        vendorValue,
        allCategories,
        subCategories,
      );

      let updated = false;
      if (result.categoryName) {
        form.setValue("category", result.categoryName, {
          shouldValidate: true,
        });
        updated = true;
      }
      if (result.subCategoryName) {
        form.setValue("sub_category", result.subCategoryName, {
          shouldValidate: true,
        });
        updated = true;
      }

      if (updated) {
        showSuccess("Categorized magically! ✨");
      } else {
        showError("AI couldn't map to a category.");
      }
    } catch (error: unknown) {
      // "Not now" in the AI permission dialog is a choice, not a failure.
      if (isAiConsentDeclined(error)) return;
      const errorMessage = (error as Error).message || "Auto-categorize failed";
      const isApiKeyIssue =
        errorMessage.toLowerCase().includes("unauthorized") ||
        errorMessage.toLowerCase().includes("invalid") ||
        errorMessage.toLowerCase().includes("401") ||
        errorMessage.toLowerCase().includes("403") ||
        errorMessage.toLowerCase().includes("key") ||
        errorMessage.toLowerCase().includes("configured") ||
        errorMessage.toLowerCase().includes("failed to fetch");

      const errorHint = isApiKeyIssue
        ? "Please check your API key or endpoint configuration."
        : "An unexpected error occurred during categorization.";

      toast({
        variant: "destructive",
        title: "Categorization failed",
        description: (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-sm">{errorMessage}</span>
              <span className="text-xs opacity-90 italic">{errorHint}</span>
            </div>
            {(isApiKeyIssue || errorMessage.length > 0) && (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="w-fit mt-1"
              >
                <Link to="/settings" onClick={() => onOpenChange(false)}>
                  Go to AI settings
                </Link>
              </Button>
            )}
          </div>
        ),
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  // Read during render so the form tracks which fields were typed in.
  const receivingAmountTyped = !!form.formState.dirtyFields.receivingAmount;

  const handleTransactionSave = async (
    values: AddEditTransactionFormValues,
    updateFuture: boolean = false,
  ) => {
    const incoming =
      transactionType === "income" || (isTransfer && isIncomingLeg);
    const finalAmount = incoming
      ? Math.abs(values.amount)
      : -Math.abs(values.amount);

    const transactionData = {
      ...transactionToEdit,
      // A payee named like an account is a normal payment unless this is a
      // transfer. A saved entry keeps what it is.
      ...(!transactionToEdit?.id ? { singleSided: !isTransfer } : {}),
      date: values.date,
      account: values.account,
      vendor: values.vendor,
      category: values.category || "",
      sub_category: values.sub_category,
      amount: finalAmount,
      remarks: values.remarks,
      // When editing, the received amount is only passed on if it was typed or
      // the transfer itself changed; the window fills it in by itself.
      receivingAmount:
        !transactionToEdit?.id ||
        receivingAmountTyped ||
        finalAmount !== transactionToEdit.amount ||
        values.account !== transactionToEdit.account ||
        values.vendor !== baselineVendor
          ? values.receivingAmount
          : undefined,
      recurrence_frequency: values.recurrenceFrequency,
      recurrence_end_date: values.recurrenceEndDate,
      currency: activeAccountCurrencyCode,
    };

    if (transactionToEdit?.id) {
      // @ts-expect-error - overriding properties makes TS think id is missing
      await updateTransaction({
        ...transactionData,
        ...(!isRecurring && transactionToEdit.recurrence_id
          ? { recurrence_id: null, is_scheduled_origin: false }
          : {}),
        startRepeating:
          !isRecurring &&
          !!values.recurrenceFrequency &&
          values.recurrenceFrequency !== "None",
      });
      if (editedId) await applyAttachmentChange(editedId);

      if (updateFuture && transactionToEdit.recurrence_id) {
        // Find original schedule to keep its ID and Date
        const originalSchedule = scheduledTransactions.find(
          (s) => s.id === transactionToEdit.recurrence_id,
        );
        if (originalSchedule) {
          await updateScheduledTransaction(
            applyOccurrenceEditToSchedule(originalSchedule, {
              ...values,
              amount: finalAmount,
            }),
          );
        }
      }
    } else {
      const added = await addTransaction(transactionData);
      await applyAttachmentChange(added.id);
      const next = planSchedule({
        date: values.date,
        frequency: values.recurrenceFrequency,
        endDate: values.recurrenceEndDate,
      });
      const summary = t("transactionsTable.added.description", {
        vendor: values.vendor,
        amount: formatCurrency(finalAmount, activeAccountCurrencyCode),
        defaultValue: "{{vendor}}: {{amount}}",
      });
      // Without this the dialog just closes and the new row may be on another
      // page, so say what happened and offer to open the list.
      toast({
        title: t("transactionsTable.added.title", {
          defaultValue: "Transaction added",
        }),
        description: next ? (
          <>
            <span className="block">{summary}</span>
            <span className="block">
              {t("transactionsTable.added.scheduled", {
                date: formatDisplayDate(next.date, i18n.language),
                defaultValue: "Next one scheduled for {{date}}",
              })}
            </span>
          </>
        ) : (
          summary
        ),
        action: (
          <ToastAction
            altText={t("transactionsTable.added.show", {
              defaultValue: "Show",
            })}
            onClick={() => navigate(`/transactions?id=${added.id}`)}
          >
            {t("transactionsTable.added.show", { defaultValue: "Show" })}
          </ToastAction>
        ),
      });
    }

    if (onSuccess) {
      onSuccess(values.account);
    }
    onOpenChange(false);
  };

  // Entries saved before deleting a schedule cleared its links can still name
  // one that is gone; they are not part of any series.
  const isRecurring = scheduledTransactions.some(
    (s) => s.id === transactionToEdit?.recurrence_id,
  );

  // A new schedule starts today or later: earlier dates are never posted.
  const earliestStart =
    schedule && !transactionToEdit?.id
      ? format(new Date(), "yyyy-MM-dd")
      : undefined;

  const saveSchedule = (values: AddEditTransactionFormValues) => {
    const count = parseInt(every.value, 10);
    const errors: [keyof AddEditTransactionFormValues, string | false][] = [
      [
        "date",
        !!earliestStart &&
          values.date < earliestStart &&
          t("scheduled.dialog.errors.pastDate", {
            defaultValue: "Choose today or a later date",
          }),
      ],
      [
        "category",
        !values.category &&
          t("scheduled.dialog.errors.category", {
            defaultValue: "Category is required",
          }),
      ],
      [
        "recurrenceFrequency",
        !(count >= 1) &&
          t("scheduled.dialog.errors.frequency", {
            defaultValue: "Enter how often it repeats",
          }),
      ],
      [
        "recurrenceEndDate",
        !!values.recurrenceEndDate &&
          values.recurrenceEndDate <= values.date &&
          t("scheduled.dialog.errors.endDate", {
            defaultValue: "Must be after the start date",
          }),
      ],
      [
        "receivingAmount",
        !!showReceivingValueField &&
          !(Number(values.receivingAmount) > 0) &&
          t("scheduled.dialog.receivedAmountRequired", {
            defaultValue: "Enter the amount that arrives",
          }),
      ],
    ];
    const failed = errors.filter(([, message]) => message);
    failed.forEach(([field, message]) =>
      form.setError(field, { message: message as string }),
    );
    if (failed.length) return;

    const incoming =
      transactionType === "income" || (isTransfer && isIncomingLeg);
    schedule?.onSubmit({
      date: values.date,
      account: values.account,
      vendor: values.vendor,
      category: values.category,
      sub_category: values.sub_category,
      amount: incoming ? Math.abs(values.amount) : -Math.abs(values.amount),
      remarks: values.remarks,
      frequency: `${count}${every.unit}`,
      frequency_value: count,
      frequency_unit: every.unit,
      recurrence_end_date: values.recurrenceEndDate,
      currency: activeAccountCurrencyCode,
      single_sided: !isTransfer && allAccounts.includes(values.vendor),
      ...(showReceivingValueField && {
        receivingAmount: Math.abs(Number(values.receivingAmount)),
      }),
    });
  };

  const onSubmit = async (values: AddEditTransactionFormValues) => {
    if (isTransfer && !allAccounts.includes(values.vendor)) {
      form.setError("vendor", {
        message: t("dialogs.addEditTransaction.errors.chooseAccount", {
          defaultValue: "Choose one of your accounts.",
        }),
      });
      return;
    }
    if (schedule) {
      saveSchedule(values);
      return;
    }
    if (isRecurring) {
      setPendingValues(values);
      setRecurrenceDialogOpen(true);
    } else {
      await handleTransactionSave(values, false);
    }
  };

  const allVendors = React.useMemo(() => vendors.map((p) => p.name), [vendors]);
  const baseAccountOptions = React.useMemo(
    () =>
      // Already in the person's own order, hidden accounts last. A closed one
      // is offered only to an entry that already has it.
      allAccounts.flatMap((acc) => {
        const account = accounts.find((a) => a.name === acc);
        if (account?.closed && acc !== accountValue && acc !== vendorValue)
          return [];
        return {
          value: acc,
          label: acc,
          detail:
            account?.running_balance == null
              ? undefined
              : formatCurrency(
                  account.running_balance,
                  account.currency || undefined,
                ),
        };
      }),
    [allAccounts, accounts, accountValue, vendorValue, formatCurrency],
  );
  const baseVendorOptions = React.useMemo(
    () => allVendors.map((v) => ({ value: v, label: v })),
    [allVendors],
  );

  const filteredAccountOptions = React.useMemo(
    () =>
      baseAccountOptions.map((option) => ({
        ...option,
        // The same name is allowed when the payee is a normal payment.
        disabled: option.value === vendorValue && isTransfer,
      })),
    [baseAccountOptions, vendorValue, isTransfer],
  );

  // A transfer goes to one of the other accounts; otherwise it is a payee.
  const filteredCombinedVendorOptions = isTransfer
    ? baseAccountOptions.filter((option) => option.value !== accountValue)
    : baseVendorOptions;

  const categoryKey = categoryPathKey(
    categoryValue || "",
    subCategoryValue || "",
  );
  const categoryOptions = React.useMemo(
    () =>
      categoryPathOptions(allCategories, subCategories, allTransactions, {
        category: categoryValue || "",
        subCategory: subCategoryValue || "",
      }),
    [
      allCategories,
      subCategories,
      allTransactions,
      categoryValue,
      subCategoryValue,
    ],
  );
  const setCategoryPath = React.useCallback(
    ({ category, subCategory }: CategoryPath) => {
      const set = {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      };
      form.setValue("sub_category", subCategory, set);
      form.setValue("category", category, set);
    },
    [form],
  );
  const chooseCategory = React.useCallback(
    (key: string) => setCategoryPath(parseCategoryKey(key)),
    [setCategoryPath],
  );
  const createCategory = React.useCallback(
    (text: string) => setCategoryPath(splitTypedCategory(text, allCategories)),
    [setCategoryPath, allCategories],
  );

  const showReceivingValueField =
    isTransfer &&
    accountValue &&
    vendorValue &&
    destinationAccountCurrency &&
    accountCurrencyMap.get(accountValue) !== destinationAccountCurrency;

  const isFormLoading =
    isLoadingAccounts || isLoadingVendors || isLoadingCategories;
  // A copy (Duplicate) arrives filled in but without an id: it is still new.
  const isEditMode = !!transactionToEdit?.id;

  // Bill scanning (spec 036): fills in what was read, attaches the file and
  // says which fields to check. Never saves on its own.
  // What the last scan was unsure of, with the value it left in each field. A
  // line goes once the person changes that field.
  const [scan, setScan] = React.useState<{
    check: Partial<Record<"date" | "amount" | "vendor", unknown>>;
    attachedTo?: ScanResult["alreadyAttachedTo"];
    newPayee: boolean;
    noDate: boolean;
  } | null>(null);
  React.useEffect(() => {
    if (isOpen) setScan(null);
  }, [isOpen]);
  const isOpenRef = React.useRef(isOpen);
  React.useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  const watchedStart = form.watch("date");
  const pickDate = (date: string) =>
    form.setValue("date", date, { shouldDirty: true, shouldValidate: true });
  const applyScan = React.useCallback(
    ({ fields, file, alreadyAttachedTo }: ScanResult) => {
      // Belt and braces with the button's own guard: never after closing.
      if (!isOpenRef.current) return;
      const set = {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      };
      if (fields.date) {
        form.setValue(
          "date",
          formatDateToYYYYMMDD(new Date(fields.date.value)),
          set,
        );
      }
      if (fields.amount) form.setValue("amount", fields.amount.value, set);
      // A bill is something paid, not money moved between accounts.
      if (fields.payee) {
        setTransactionType((type) => (type === "transfer" ? "expense" : type));
        form.setValue("vendor", fields.payee.value, set);
      }
      setAttachmentChange({ kind: "set", file });

      const check: Partial<Record<"date" | "amount" | "vendor", unknown>> = {};
      if (!fields.date || fields.date.confidence === "low")
        check.date = form.getValues("date");
      if (!fields.amount || fields.amount.confidence === "low")
        check.amount = form.getValues("amount");
      if (!fields.payee) check.vendor = form.getValues("vendor");
      setScan({
        check,
        attachedTo: alreadyAttachedTo,
        newPayee: !!fields.payee?.isNew,
        noDate: !fields.date,
      });
    },
    [form, setTransactionType],
  );

  React.useEffect(() => {
    if (isOpen) {
      setRecurrenceDialogOpen(false);
      setPendingValues(null);
      setMobilePicker(null);
    }
  }, [isOpen]);

  const setMobileStringField = React.useCallback(
    (field: "account" | "vendor", value: string) => {
      form.setValue(field, value, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      setMobilePicker(null);
    },
    [form],
  );

  const fromLabel = t("dialogs.addEditTransaction.fields.fromAccount", {
    defaultValue: "From account",
  });
  const toLabel = t("dialogs.addEditTransaction.fields.toAccount", {
    defaultValue: "To account",
  });
  const transferAccountLabel = isIncomingLeg ? toLabel : fromLabel;
  const transferOtherLabel = isIncomingLeg ? fromLabel : toLabel;

  const mobilePickerConfig = React.useMemo(() => {
    if (!mobilePicker) return null;

    if (mobilePicker === "account") {
      return {
        title: isTransfer
          ? transferAccountLabel
          : t("dialogs.addEditTransaction.fields.mobileAccount", {
              defaultValue: "Account",
            }),
        value: accountValue,
        options: filteredAccountOptions,
        searchPlaceholder: t(
          "dialogs.addEditTransaction.placeholders.searchAccounts",
          { defaultValue: "Search accounts..." },
        ),
        emptyPlaceholder: t(
          "dialogs.addEditTransaction.placeholders.noAccountFound",
          { defaultValue: "No account found." },
        ),
        createLabel: (query: string) => `Create "${query}"`,
        onSelect: (value: string) => setMobileStringField("account", value),
        onCreate: (value: string) => setMobileStringField("account", value),
      };
    }

    if (mobilePicker === "vendor") {
      return {
        title: isTransfer
          ? transferOtherLabel
          : t("dialogs.addEditTransaction.fields.mobilePayee", {
              defaultValue: "Payee",
            }),
        value: vendorValue,
        options: filteredCombinedVendorOptions,
        searchPlaceholder: t(
          "dialogs.addEditTransaction.placeholders.searchGeneric",
          { defaultValue: "Search..." },
        ),
        emptyPlaceholder: t(
          "dialogs.addEditTransaction.placeholders.noResults",
          { defaultValue: "No results found." },
        ),
        createLabel: (query: string) => `Create "${query}"`,
        onSelect: (value: string) => setMobileStringField("vendor", value),
        onCreate: (value: string) => setMobileStringField("vendor", value),
      };
    }

    return {
      title: t("dialogs.addEditTransaction.fields.category", {
        defaultValue: "Category",
      }),
      value: categoryKey,
      options: categoryOptions,
      searchPlaceholder: t(
        "dialogs.addEditTransaction.placeholders.searchCategories",
        { defaultValue: "Search categories..." },
      ),
      emptyPlaceholder: t(
        "dialogs.addEditTransaction.placeholders.noCategoryFound",
        { defaultValue: "No category found." },
      ),
      createLabel: (query: string) => `Create "${query}"`,
      onSelect: (value: string) => {
        chooseCategory(value);
        setMobilePicker(null);
      },
      onCreate: (value: string) => {
        createCategory(value);
        setMobilePicker(null);
      },
    };
  }, [
    accountValue,
    categoryKey,
    categoryOptions,
    chooseCategory,
    createCategory,
    filteredAccountOptions,
    filteredCombinedVendorOptions,
    isTransfer,
    mobilePicker,
    setMobileStringField,
    t,
    transferAccountLabel,
    transferOtherLabel,
    vendorValue,
  ]);

  const [scannedDate, scannedAmount, scannedPayee] = form.watch([
    "date",
    "amount",
    "vendor",
  ]);
  const squash = (name: string) => name.toLowerCase().replace(/\s+/g, "");
  const attachedNote = scan?.attachedTo
    ? t("billScan.alreadyAttached", {
        ...scan.attachedTo,
        defaultValue:
          "This bill is already attached to {{vendor}} on {{date}}.",
      })
    : null;
  // "Please check" goes under the field the scan was unsure of.
  const checkNote = (
    field: "date" | "amount" | "vendor",
    current: unknown,
    name: string,
  ) =>
    scan && field in scan.check && scan.check[field] === current
      ? t("billScan.check", {
          fields: name,
          defaultValue: "Please check: {{fields}}.",
        })
      : null;
  const dateToCheck = checkNote(
    "date",
    scannedDate,
    t("billScan.field.date", { defaultValue: "date" }),
  );
  // No date on the bill is no mistake in the date shown: say it plainly.
  const dateCheck =
    dateToCheck && scan?.noDate
      ? t("billScan.noDate", {
          defaultValue: "No date found on the bill, so this one was kept.",
        })
      : dateToCheck;
  const amountCheck = checkNote(
    "amount",
    scannedAmount,
    t("billScan.field.amount", { defaultValue: "amount" }),
  );
  const payeeCheck = checkNote(
    "vendor",
    scannedPayee,
    t("billScan.field.payee", { defaultValue: "payee" }),
  );

  // Says so when saving will add a payee, account or category.
  const addedOnSave = t("dialogs.addEditTransaction.helper.addedOnSave", {
    defaultValue: "New, added when you save",
  });
  const isNewName = (name: string, known: string[]) =>
    !!name && !known.some((other) => squash(other) === squash(name));
  const newAccountNote = isNewName(
    accountValue,
    accounts.map((a) => a.name),
  )
    ? addedOnSave
    : null;
  const newPayeeNote =
    !isTransfer &&
    isNewName(
      vendorValue,
      vendors.map((v) => v.name),
    )
      ? addedOnSave
      : null;
  const knownCategoryLabels = React.useMemo(
    () =>
      categoryPathOptions(allCategories, subCategories, allTransactions, {
        category: "",
        subCategory: "",
      }).map((option) => option.value),
    [allCategories, subCategories, allTransactions],
  );
  const newCategoryNote =
    !isCategoryLocked &&
    categoryKey &&
    !knownCategoryLabels.includes(categoryKey)
      ? addedOnSave
      : null;

  const chooseType = (next: TransactionType) => {
    // A payee is not an account, and the other way round.
    if ((next === "transfer") !== isTransfer) {
      form.setValue("vendor", "");
      form.clearErrors("vendor");
    }
    setTransactionType(next);
  };

  const formId = React.useId();
  // A saved schedule holds its next date; earlier ones are already recorded.
  const scheduleDateLabel = isEditMode
    ? t("scheduled.table.headers.nextDate", { defaultValue: "Next date" })
    : t("scheduled.dialog.startDate", { defaultValue: "Start date" });
  const dateLabel = schedule
    ? scheduleDateLabel
    : t("dialogs.addEditTransaction.fields.date", { defaultValue: "Date" });
  const scheduleTitle = isEditMode
    ? t("scheduled.dialog.editTitle", {
        defaultValue: "Edit scheduled transaction",
      })
    : t("scheduled.dialog.addTitle", {
        defaultValue: "Add scheduled transaction",
      });
  const saving = form.formState.isSubmitting || !!schedule?.isSubmitting;
  const sheetTitle = schedule
    ? scheduleTitle
    : isEditMode
      ? {
          expense: t("dialogs.addEditTransaction.title.editExpense", {
            defaultValue: "Edit expense",
          }),
          income: t("dialogs.addEditTransaction.title.editIncome", {
            defaultValue: "Edit income",
          }),
          transfer: t("dialogs.addEditTransaction.title.editTransfer", {
            defaultValue: "Edit transfer",
          }),
        }[transactionType]
      : {
          expense: t("dialogs.addEditTransaction.title.addExpense", {
            defaultValue: "Add expense",
          }),
          income: t("dialogs.addEditTransaction.title.addIncome", {
            defaultValue: "Add income",
          }),
          transfer: t("dialogs.addEditTransaction.title.addTransfer", {
            defaultValue: "Add transfer",
          }),
        }[transactionType];

  const openNativeDatePicker = React.useCallback(
    (inputRef: React.RefObject<HTMLInputElement | null>) => {
      const input = inputRef.current;
      if (!input) return;

      const pickerInput = input as HTMLInputElement & {
        showPicker?: () => void;
      };

      if (typeof pickerInput.showPicker === "function") {
        try {
          pickerInput.showPicker();
          return;
        } catch {
          // Already open, or not allowed here: fall through.
        }
      }

      input.focus();
      input.click();
    },
    [],
  );

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent
          unsaved={form.formState.isDirty}
          // Phones: a full-screen sheet whose Cancel and Save stay in reach.
          className={
            isMobile
              ? "left-0 top-0 block h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0 sm:rounded-none sm:p-0 pl-[var(--safe-area-left)] pr-[var(--safe-area-right)] data-[state=closed]:slide-out-to-left-0 data-[state=closed]:slide-out-to-top-0 data-[state=open]:slide-in-from-left-0 data-[state=open]:slide-in-from-top-0"
              : "w-[calc(100%-1rem)] max-w-2xl overflow-hidden p-0"
          }
          onPointerDownOutside={ignoreDoubleClickClose}
          // The form scrolls inside its own box, so its scrollbar runs down the
          // right edge; keep the close button clear of it, in line with the title.
          hideClose={isMobile}
          closeClassName="right-3 top-3 sm:right-7 sm:top-11"
        >
          {mobilePickerConfig ? (
            <MobilePickerView
              {...mobilePickerConfig}
              onBack={() => setMobilePicker(null)}
            />
          ) : (
            <div
              className={
                isMobile
                  ? "flex h-dvh flex-col pt-[env(safe-area-inset-top)]"
                  : "max-h-[calc(100dvh-1rem-2*max(env(safe-area-inset-top),env(safe-area-inset-bottom)))] overflow-y-auto px-4 pb-4 pt-5 sm:p-6"
              }
            >
              {isMobile ? (
                <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b px-2 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 px-3 text-base"
                    onClick={() => onOpenChange(false)}
                  >
                    {t("common.cancel", { defaultValue: "Cancel" })}
                  </Button>
                  <DialogTitle className="break-words text-center text-base leading-snug">
                    {sheetTitle}
                  </DialogTitle>
                  <Button
                    type="submit"
                    form={formId}
                    className="h-11 px-3 text-base"
                    disabled={isFormLoading || saving}
                  >
                    {form.formState.isSubmitting && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {t("dialogs.addEditTransaction.actions.saveShort", {
                      defaultValue: "Save",
                    })}
                  </Button>
                </div>
              ) : (
                <DialogHeader className="pr-12 text-left sm:pr-12">
                  <DialogTitle>
                    {schedule
                      ? scheduleTitle
                      : isEditMode
                        ? t("dialogs.addEditTransaction.title.edit", {
                            defaultValue: "Edit transaction",
                          })
                        : t("dialogs.addEditTransaction.title.add", {
                            defaultValue: "Add new transaction",
                          })}
                  </DialogTitle>
                  <DialogDescription>
                    {schedule
                      ? t("scheduled.dialog.description", {
                          defaultValue:
                            "Occurrences up to today are added to your transactions automatically.",
                        })
                      : isEditMode
                        ? t("dialogs.addEditTransaction.description.edit", {
                            defaultValue:
                              "Modify the details of this transaction.",
                          })
                        : t("dialogs.addEditTransaction.description.add", {
                            defaultValue:
                              "Quickly add a new transaction to your records.",
                          })}
                  </DialogDescription>
                </DialogHeader>
              )}
              <div
                className={
                  isMobile
                    ? "min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
                    : "contents"
                }
              >
                {isFormLoading ? (
                  <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <Form {...form}>
                    <form
                      id={formId}
                      noValidate
                      onSubmit={form.handleSubmit(onSubmit, (errors) =>
                        console.error("Form Validation Errors:", errors),
                      )}
                      className={
                        isMobile
                          ? "mt-4 space-y-4"
                          : "mt-4 grid grid-cols-2 gap-4"
                      }
                    >
                      {/* Scan bill and Expense/Income share one row on wider screens. */}
                      <div
                        className={
                          isMobile
                            ? "space-y-4"
                            : "col-span-2 flex items-center gap-4"
                        }
                      >
                        {!isEditMode && !schedule && (
                          <ScanBillButton
                            payees={allVendors}
                            onScanned={applyScan}
                          />
                        )}
                        <Tabs
                          value={transactionType}
                          onValueChange={(v) =>
                            chooseType(v as TransactionType)
                          }
                          className="min-w-0 flex-1"
                        >
                          <TabsList className="grid h-auto w-full grid-cols-3">
                            <TabsTrigger
                              value="expense"
                              disabled={lockedType === "transfer"}
                              className="h-auto whitespace-normal"
                            >
                              {t("dialogs.addEditTransaction.tabs.expense", {
                                defaultValue: "Expense",
                              })}
                            </TabsTrigger>
                            <TabsTrigger
                              value="income"
                              disabled={lockedType === "transfer"}
                              className="h-auto whitespace-normal"
                            >
                              {t("dialogs.addEditTransaction.tabs.income", {
                                defaultValue: "Income",
                              })}
                            </TabsTrigger>
                            <TabsTrigger
                              value="transfer"
                              disabled={lockedType === "not-transfer"}
                              className="h-auto whitespace-normal"
                            >
                              {t("dialogs.addEditTransaction.tabs.transfer", {
                                defaultValue: "Transfer",
                              })}
                            </TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>
                      {isMobile ? (
                        <>
                          <div className="overflow-hidden rounded-lg border bg-card">
                            <MobileSelectionRow
                              label={
                                isTransfer
                                  ? transferAccountLabel
                                  : t(
                                      "dialogs.addEditTransaction.fields.mobileAccount",
                                      { defaultValue: "Account" },
                                    )
                              }
                              value={accountValue}
                              placeholder={t(
                                "dialogs.addEditTransaction.placeholders.mobileChoose",
                                { defaultValue: "Choose" },
                              )}
                              onClick={() => setMobilePicker("account")}
                              note={
                                <FieldNote className="px-4 pb-2">
                                  {newAccountNote}
                                </FieldNote>
                              }
                              error={form.formState.errors.account?.message}
                            />
                            <div className="border-t" />
                            <MobileSelectionRow
                              label={
                                isTransfer
                                  ? transferOtherLabel
                                  : t(
                                      "dialogs.addEditTransaction.fields.mobilePayee",
                                      { defaultValue: "Payee" },
                                    )
                              }
                              value={vendorValue}
                              placeholder={t(
                                "dialogs.addEditTransaction.placeholders.mobileChoose",
                                { defaultValue: "Choose" },
                              )}
                              onClick={() => setMobilePicker("vendor")}
                              note={
                                <>
                                  <FieldNote warning className="px-4 pb-2">
                                    {payeeCheck}
                                  </FieldNote>
                                  <FieldNote className="px-4 pb-2">
                                    {newPayeeNote}
                                  </FieldNote>
                                </>
                              }
                              error={form.formState.errors.vendor?.message}
                            />
                            {!isTransfer && vendorValue && config.provider && (
                              <>
                                <div className="border-t" />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  className="h-12 w-full justify-center text-primary"
                                  onClick={handleAutoCategorize}
                                  disabled={isAiLoading}
                                >
                                  {isAiLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    "✨ "
                                  )}
                                  {t(
                                    "dialogs.addEditTransaction.actions.autoCategorize",
                                    { defaultValue: "Auto-Categorize" },
                                  )}
                                </Button>
                              </>
                            )}
                            <div className="border-t" />
                            <MobileSelectionRow
                              label={t(
                                "dialogs.addEditTransaction.fields.category",
                                {
                                  defaultValue: "Category",
                                },
                              )}
                              value={
                                isCategoryLocked
                                  ? "Transfer"
                                  : categoryOptions.find(
                                      (option) => option.value === categoryKey,
                                    )?.label
                              }
                              placeholder={t(
                                "dialogs.addEditTransaction.placeholders.mobileChoose",
                                { defaultValue: "Choose" },
                              )}
                              onClick={() => setMobilePicker("category")}
                              note={
                                <FieldNote className="px-4 pb-2">
                                  {newCategoryNote}
                                </FieldNote>
                              }
                              error={form.formState.errors.category?.message}
                              disabled={isCategoryLocked}
                            />
                          </div>

                          <div className="overflow-hidden rounded-lg border bg-card">
                            <FormField
                              control={form.control}
                              name="date"
                              render={({ field }) => {
                                const { ref, ...dateFieldProps } = field;

                                return (
                                  <FormItem className="space-y-0">
                                    {schedule ? (
                                      <DayField
                                        row
                                        label={dateLabel}
                                        value={field.value}
                                        text={formatCompactDate(field.value)}
                                        min={format(new Date(), "yyyy-MM-dd")}
                                        onChange={pickDate}
                                      />
                                    ) : (
                                      <div className="relative">
                                        <div className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left focus-within:ring-2">
                                          <FormLabel className="min-w-0 flex-1 cursor-pointer text-base font-medium">
                                            {dateLabel}
                                          </FormLabel>
                                          <span className="text-base text-muted-foreground">
                                            {formatCompactDate(
                                              dateFieldProps.value,
                                            )}
                                          </span>
                                          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                                        </div>
                                        <FormControl>
                                          <Input
                                            type="date"
                                            {...dateFieldProps}
                                            min={earliestStart}
                                            ref={(element) => {
                                              ref(element);
                                              mobileDateInputRef.current =
                                                element;
                                            }}
                                            onClick={() =>
                                              openNativeDatePicker(
                                                mobileDateInputRef,
                                              )
                                            }
                                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                          />
                                        </FormControl>
                                      </div>
                                    )}
                                    {!isEditMode && (
                                      <DateShortcuts
                                        value={field.value}
                                        onPick={pickDate}
                                        earliest={earliestStart}
                                        className="px-4 pb-3"
                                      />
                                    )}
                                    <FieldNote
                                      warning={!scan?.noDate}
                                      className="px-4 pb-2"
                                    >
                                      {dateCheck}
                                    </FieldNote>
                                    <FormMessage className="px-4 pb-2" />
                                  </FormItem>
                                );
                              }}
                            />
                            <div className="border-t" />
                            <FormField
                              control={form.control}
                              name="amount"
                              render={({ field }) => (
                                <FormItem className="space-y-0">
                                  <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                                    <FormLabel className="min-w-0 flex-1 text-base font-medium">
                                      {t(
                                        "dialogs.addEditTransaction.fields.mobileAmount",
                                        { defaultValue: "Amount" },
                                      )}
                                    </FormLabel>
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span className="text-base text-muted-foreground">
                                        {accountCurrencySymbol}
                                      </span>
                                      <FormControl>
                                        <AmountInput
                                          {...field}
                                          placeholder={t(
                                            "dialogs.addEditTransaction.placeholders.amount",
                                            { defaultValue: "0.00" },
                                          )}
                                          className="h-10 w-32 border-0 bg-transparent px-0 text-right text-lg shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                        />
                                      </FormControl>
                                    </div>
                                  </div>
                                  <FieldNote warning className="px-4 pb-2">
                                    {amountCheck}
                                  </FieldNote>
                                  <FormMessage className="px-4 pb-2" />
                                </FormItem>
                              )}
                            />
                            {showReceivingValueField && (
                              <>
                                <div className="border-t" />
                                <FormField
                                  control={form.control}
                                  name="receivingAmount"
                                  render={({ field }) => (
                                    <FormItem className="space-y-0">
                                      <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                                        <FormLabel className="min-w-0 flex-1 text-base font-medium">
                                          {t(
                                            "dialogs.addEditTransaction.fields.mobileReceivingAmount",
                                            { defaultValue: "Receiving" },
                                          )}
                                        </FormLabel>
                                        <div className="flex min-w-0 items-center gap-2">
                                          <span className="text-base text-muted-foreground">
                                            {currencySymbols[
                                              destinationAccountCurrency ||
                                                "USD"
                                            ] || destinationAccountCurrency}
                                          </span>
                                          <FormControl>
                                            <Input
                                              type="number"
                                              inputMode="decimal"
                                              step="0.01"
                                              {...field}
                                              value={
                                                field.value === 0
                                                  ? ""
                                                  : field.value
                                              }
                                              onChange={(e) =>
                                                field.onChange(
                                                  e.target.value === ""
                                                    ? 0
                                                    : parseFloat(
                                                        e.target.value,
                                                      ),
                                                )
                                              }
                                              placeholder={autoCalculatedReceivingAmount.toFixed(
                                                2,
                                              )}
                                              className="h-10 w-32 border-0 bg-transparent px-0 text-right text-lg shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                            />
                                          </FormControl>
                                        </div>
                                      </div>
                                      <FormDescription className="px-4 pb-2 text-xs">
                                        Auto-calculated:{" "}
                                        {formatCurrency(
                                          autoCalculatedReceivingAmount,
                                          destinationAccountCurrency || "USD",
                                        )}
                                      </FormDescription>
                                      <FormMessage className="px-4 pb-2" />
                                    </FormItem>
                                  )}
                                />
                              </>
                            )}
                          </div>

                          <div className="overflow-hidden rounded-lg border bg-card">
                            <FormField
                              control={form.control}
                              name="remarks"
                              render={({ field }) => (
                                <FormItem className="space-y-0">
                                  {/* Notes can be long ("Contract K17300012 (Copy)"):
                                    the value gets a full-width line of its own so
                                    the end of the text is never clipped. */}
                                  <div className="flex min-h-14 flex-col justify-center gap-1 px-4 py-2">
                                    <FormLabel className="min-w-0 text-base font-medium">
                                      {t(
                                        "dialogs.addEditTransaction.fields.mobileNotes",
                                        { defaultValue: "Notes" },
                                      )}
                                    </FormLabel>
                                    <FormControl>
                                      <Textarea
                                        {...field}
                                        rows={2}
                                        placeholder={t(
                                          "dialogs.addEditTransaction.placeholders.mobileOptional",
                                          { defaultValue: "Optional" },
                                        )}
                                        className="min-h-12 w-full min-w-0 resize-y border-0 bg-transparent px-0 text-left text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                      />
                                    </FormControl>
                                  </div>
                                  <FormMessage className="px-4 pb-2" />
                                </FormItem>
                              )}
                            />
                            <div className="border-t" />
                            {schedule ? (
                              <ScheduleRepeat
                                row
                                every={every}
                                onChange={(next) => {
                                  setEvery(next);
                                  form.clearErrors("recurrenceFrequency");
                                }}
                                error={
                                  form.formState.errors.recurrenceFrequency
                                    ?.message
                                }
                              />
                            ) : (
                              <FormField
                                control={form.control}
                                name="recurrenceFrequency"
                                render={({ field }) => (
                                  <FormItem className="space-y-0">
                                    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                                      <FormLabel className="min-w-0 flex-1 text-base font-medium">
                                        {t(
                                          "dialogs.addEditTransaction.fields.mobileRepeat",
                                          { defaultValue: "Repeats" },
                                        )}
                                      </FormLabel>
                                      <Select
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                      >
                                        <FormControl>
                                          <SelectTrigger className="h-10 w-auto min-w-28 justify-end gap-2 border-0 bg-transparent px-0 text-base shadow-none focus:ring-0">
                                            <SelectValue />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          <SelectItem value="None">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.none",
                                              { defaultValue: "None" },
                                            )}
                                          </SelectItem>
                                          <SelectItem value="Daily">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.daily",
                                              { defaultValue: "Daily" },
                                            )}
                                          </SelectItem>
                                          <SelectItem value="Weekly">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.weekly",
                                              { defaultValue: "Weekly" },
                                            )}
                                          </SelectItem>
                                          <SelectItem value="Monthly">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.monthly",
                                              { defaultValue: "Monthly" },
                                            )}
                                          </SelectItem>
                                          <SelectItem value="Quarterly">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.quarterly",
                                              { defaultValue: "Quarterly" },
                                            )}
                                          </SelectItem>
                                          <SelectItem value="Yearly">
                                            {t(
                                              "dialogs.addEditTransaction.recurrenceOptions.yearly",
                                              { defaultValue: "Yearly" },
                                            )}
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <FormMessage className="px-4 pb-2" />
                                  </FormItem>
                                )}
                              />
                            )}
                            {(schedule ||
                              (recurrenceFrequency &&
                                recurrenceFrequency !== "None")) && (
                              <>
                                <div className="border-t" />
                                <FormField
                                  control={form.control}
                                  name="recurrenceEndDate"
                                  render={({ field }) => {
                                    const { ref, ...endDateFieldProps } = field;

                                    return (
                                      <FormItem className="space-y-0">
                                        {schedule ? (
                                          <DayField
                                            row
                                            label={t(
                                              "scheduled.dialog.endDate",
                                              {
                                                defaultValue:
                                                  "End date (optional)",
                                              },
                                            )}
                                            value={field.value ?? ""}
                                            text={formatCompactDate(
                                              field.value,
                                            )}
                                            min={dayAfter(
                                              watchedStart ||
                                                format(
                                                  new Date(),
                                                  "yyyy-MM-dd",
                                                ),
                                            )}
                                            onChange={field.onChange}
                                            onClear={() => field.onChange("")}
                                            clearLabel={t("common.clear", {
                                              defaultValue: "Clear",
                                            })}
                                          />
                                        ) : (
                                          <div className="relative">
                                            <div className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left focus-within:ring-2">
                                              <FormLabel className="min-w-0 flex-1 cursor-pointer text-base font-medium">
                                                {t(
                                                  "dialogs.addEditTransaction.fields.mobileRecurrenceEnds",
                                                  { defaultValue: "Ends" },
                                                )}
                                              </FormLabel>
                                              <span className="text-base text-muted-foreground">
                                                {formatCompactDate(
                                                  endDateFieldProps.value,
                                                )}
                                              </span>
                                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                                            </div>
                                            <FormControl>
                                              <Input
                                                type="date"
                                                {...endDateFieldProps}
                                                ref={(element) => {
                                                  ref(element);
                                                  mobileRecurrenceEndDateInputRef.current =
                                                    element;
                                                }}
                                                onClick={() =>
                                                  openNativeDatePicker(
                                                    mobileRecurrenceEndDateInputRef,
                                                  )
                                                }
                                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                              />
                                            </FormControl>
                                          </div>
                                        )}
                                        <FormMessage className="px-4 pb-2" />
                                      </FormItem>
                                    );
                                  }}
                                />
                              </>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <FormField
                            control={form.control}
                            name="account"
                            render={({ field }) => (
                              <FormItem className="min-w-0">
                                <FormLabel>
                                  {isTransfer
                                    ? transferAccountLabel
                                    : t(
                                        "dialogs.addEditTransaction.fields.mobileAccount",
                                        { defaultValue: "Account" },
                                      )}
                                </FormLabel>
                                <Combobox
                                  options={filteredAccountOptions}
                                  value={field.value}
                                  onChange={field.onChange}
                                  onCreate={(value) => field.onChange(value)}
                                  placeholder={t(
                                    "dialogs.addEditTransaction.placeholders.selectAccount",
                                    { defaultValue: "Select an account..." },
                                  )}
                                  searchPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.searchAccounts",
                                    { defaultValue: "Search accounts..." },
                                  )}
                                  emptyPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.noAccountFound",
                                    { defaultValue: "No account found." },
                                  )}
                                />
                                <FieldNote>{newAccountNote}</FieldNote>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="vendor"
                            render={({ field }) => (
                              <FormItem className="min-w-0">
                                <FormLabel>
                                  {isTransfer
                                    ? transferOtherLabel
                                    : t(
                                        "dialogs.addEditTransaction.fields.mobilePayee",
                                        { defaultValue: "Payee" },
                                      )}
                                </FormLabel>
                                <Combobox
                                  options={filteredCombinedVendorOptions}
                                  value={field.value}
                                  onChange={field.onChange}
                                  onCreate={(value) => field.onChange(value)}
                                  placeholder={t(
                                    isTransfer
                                      ? "dialogs.addEditTransaction.placeholders.selectAccount"
                                      : "dialogs.addEditTransaction.placeholders.selectPayee",
                                    {
                                      defaultValue: isTransfer
                                        ? "Select an account..."
                                        : "Select a payee...",
                                    },
                                  )}
                                  searchPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.searchGeneric",
                                    { defaultValue: "Search..." },
                                  )}
                                  emptyPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.noResults",
                                    { defaultValue: "No results found." },
                                  )}
                                />
                                {!isTransfer &&
                                  field.value &&
                                  config.provider && (
                                    <div className="flex justify-end mt-1">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 text-xs px-2 text-primary hover:text-primary hover:bg-primary/10"
                                        onClick={handleAutoCategorize}
                                        disabled={isAiLoading}
                                      >
                                        {isAiLoading ? (
                                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                        ) : (
                                          "✨ "
                                        )}
                                        {t(
                                          "dialogs.addEditTransaction.actions.autoCategorize",
                                          { defaultValue: "Auto-Categorize" },
                                        )}
                                      </Button>
                                    </div>
                                  )}
                                <FieldNote warning>{payeeCheck}</FieldNote>
                                <FieldNote>{newPayeeNote}</FieldNote>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="category"
                            render={() => (
                              <FormItem className="min-w-0">
                                <FormLabel>
                                  {t(
                                    "dialogs.addEditTransaction.fields.category",
                                    {
                                      defaultValue: "Category",
                                    },
                                  )}
                                </FormLabel>
                                <Combobox
                                  options={categoryOptions}
                                  value={categoryKey}
                                  onChange={chooseCategory}
                                  onCreate={createCategory}
                                  placeholder={t(
                                    "dialogs.addEditTransaction.placeholders.selectCategory",
                                    { defaultValue: "Select a category..." },
                                  )}
                                  searchPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.searchCategories",
                                    { defaultValue: "Search categories..." },
                                  )}
                                  emptyPlaceholder={t(
                                    "dialogs.addEditTransaction.placeholders.noCategoryFound",
                                    { defaultValue: "No category found." },
                                  )}
                                  disabled={isCategoryLocked}
                                />
                                <FieldNote>{newCategoryNote}</FieldNote>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                              <FormItem className="min-w-0">
                                {schedule ? (
                                  <DayField
                                    label={dateLabel}
                                    value={field.value}
                                    text={formatCompactDate(field.value)}
                                    min={format(new Date(), "yyyy-MM-dd")}
                                    onChange={pickDate}
                                  />
                                ) : (
                                  <>
                                    <FormLabel>{dateLabel}</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="date"
                                        className="text-base md:text-sm"
                                        min={earliestStart}
                                        {...field}
                                      />
                                    </FormControl>
                                  </>
                                )}
                                {!isEditMode && (
                                  <DateShortcuts
                                    value={field.value}
                                    onPick={pickDate}
                                    earliest={earliestStart}
                                  />
                                )}
                                <FieldNote warning={!scan?.noDate}>
                                  {dateCheck}
                                </FieldNote>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                              <FormItem className="min-w-0">
                                <FormLabel>
                                  {showReceivingValueField
                                    ? t(
                                        "dialogs.addEditTransaction.fields.amountSent",
                                        { defaultValue: "Amount sent" },
                                      )
                                    : t(
                                        "dialogs.addEditTransaction.fields.mobileAmount",
                                        { defaultValue: "Amount" },
                                      )}
                                </FormLabel>
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                                    {accountCurrencySymbol}
                                  </span>
                                  <FormControl>
                                    <AmountInput
                                      {...field}
                                      placeholder={t(
                                        "dialogs.addEditTransaction.placeholders.amount",
                                        { defaultValue: "0.00" },
                                      )}
                                      className="pl-8"
                                    />
                                  </FormControl>
                                </div>
                                <FieldNote warning>{amountCheck}</FieldNote>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {showReceivingValueField && (
                            <FormField
                              control={form.control}
                              name="receivingAmount"
                              render={({ field }) => (
                                <FormItem className="min-w-0">
                                  <FormLabel>
                                    {t(
                                      "dialogs.addEditTransaction.fields.amountReceived",
                                      { defaultValue: "Amount received" },
                                    )}
                                  </FormLabel>
                                  <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                                      {currencySymbols[
                                        destinationAccountCurrency || "USD"
                                      ] || destinationAccountCurrency}
                                    </span>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        {...field}
                                        value={
                                          field.value === 0 ? "" : field.value
                                        }
                                        onChange={(e) =>
                                          field.onChange(
                                            e.target.value === ""
                                              ? 0
                                              : parseFloat(e.target.value),
                                          )
                                        }
                                        placeholder={autoCalculatedReceivingAmount.toFixed(
                                          2,
                                        )}
                                        className="pl-8"
                                      />
                                    </FormControl>
                                  </div>
                                  <FormDescription>
                                    This is the amount received in the
                                    destination account's currency.
                                    Auto-calculated:{" "}
                                    {formatCurrency(
                                      autoCalculatedReceivingAmount,
                                      destinationAccountCurrency || "USD",
                                    )}
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          <FormField
                            control={form.control}
                            name="remarks"
                            render={({ field }) => (
                              <FormItem className="col-span-2">
                                <FormLabel>
                                  {t(
                                    "dialogs.addEditTransaction.fields.remarks",
                                    {
                                      defaultValue: "Remarks",
                                    },
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Textarea
                                    {...field}
                                    rows={2}
                                    className="min-h-10"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {/* Recurrence Fields */}
                          {schedule ? (
                            <ScheduleRepeat
                              every={every}
                              onChange={(next) => {
                                setEvery(next);
                                form.clearErrors("recurrenceFrequency");
                              }}
                              error={
                                form.formState.errors.recurrenceFrequency
                                  ?.message
                              }
                            />
                          ) : (
                            <FormField
                              control={form.control}
                              name="recurrenceFrequency"
                              render={({ field }) => (
                                <FormItem className="min-w-0">
                                  <FormLabel>
                                    {t(
                                      "dialogs.addEditTransaction.fields.recurrenceFrequency",
                                      {
                                        defaultValue: "Repeats",
                                      },
                                    )}
                                  </FormLabel>
                                  <Select
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue
                                          placeholder={t(
                                            "dialogs.addEditTransaction.placeholders.recurrence",
                                            {
                                              defaultValue:
                                                "Choose how often it repeats",
                                            },
                                          )}
                                        />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="None">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.none",
                                          {
                                            defaultValue: "None",
                                          },
                                        )}
                                      </SelectItem>
                                      <SelectItem value="Daily">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.daily",
                                          {
                                            defaultValue: "Daily",
                                          },
                                        )}
                                      </SelectItem>
                                      <SelectItem value="Weekly">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.weekly",
                                          {
                                            defaultValue: "Weekly",
                                          },
                                        )}
                                      </SelectItem>
                                      <SelectItem value="Monthly">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.monthly",
                                          { defaultValue: "Monthly" },
                                        )}
                                      </SelectItem>
                                      <SelectItem value="Quarterly">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.quarterly",
                                          { defaultValue: "Quarterly" },
                                        )}
                                      </SelectItem>
                                      <SelectItem value="Yearly">
                                        {t(
                                          "dialogs.addEditTransaction.recurrenceOptions.yearly",
                                          {
                                            defaultValue: "Yearly",
                                          },
                                        )}
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormDescription>
                                    {t(
                                      "dialogs.addEditTransaction.helper.recurrenceFrequency",
                                      {
                                        defaultValue:
                                          "Set how often this transaction should repeat.",
                                      },
                                    )}
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {(schedule ||
                            (recurrenceFrequency &&
                              recurrenceFrequency !== "None")) && (
                            <FormField
                              control={form.control}
                              name="recurrenceEndDate"
                              render={({ field }) => (
                                <FormItem className="min-w-0">
                                  {schedule ? (
                                    <DayField
                                      label={t("scheduled.dialog.endDate", {
                                        defaultValue: "End date (optional)",
                                      })}
                                      value={field.value ?? ""}
                                      text={formatCompactDate(field.value)}
                                      min={dayAfter(
                                        watchedStart ||
                                          format(new Date(), "yyyy-MM-dd"),
                                      )}
                                      onChange={field.onChange}
                                      onClear={() => field.onChange("")}
                                      clearLabel={t("common.clear", {
                                        defaultValue: "Clear",
                                      })}
                                    />
                                  ) : (
                                    <>
                                      <FormLabel>
                                        {t(
                                          "dialogs.addEditTransaction.fields.recurrenceEndDate",
                                          {
                                            defaultValue: "Recurrence end date",
                                          },
                                        )}
                                      </FormLabel>
                                      <FormControl>
                                        <Input type="date" {...field} />
                                      </FormControl>
                                    </>
                                  )}
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                        </>
                      )}

                      {!schedule && (
                        <>
                          <FieldNote
                            warning
                            className={isMobile ? "" : "col-span-2"}
                          >
                            {attachedNote}
                          </FieldNote>
                          <AttachmentField
                            existing={existingAttachment}
                            change={attachmentChange}
                            onChange={setAttachmentChange}
                          />
                        </>
                      )}
                      {!isMobile && (
                        <DialogFooter className="col-span-2 gap-2 sm:gap-0">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                          >
                            {t("common.cancel", { defaultValue: "Cancel" })}
                          </Button>
                          <Button type="submit" disabled={saving}>
                            {form.formState.isSubmitting && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {schedule
                              ? t("common.save", { defaultValue: "Save" })
                              : isEditMode
                                ? t("dialogs.addEditTransaction.actions.save", {
                                    defaultValue: "Save changes",
                                  })
                                : t("dialogs.addEditTransaction.actions.add", {
                                    defaultValue: "Add transaction",
                                  })}
                          </Button>
                        </DialogFooter>
                      )}
                    </form>
                  </Form>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <RecurrenceUpdateDialog
        isOpen={recurrenceDialogOpen}
        onOpenChange={setRecurrenceDialogOpen}
        actionType="edit"
        count={1}
        onConfirm={(mode) => {
          if (pendingValues) {
            handleTransactionSave(pendingValues, mode === "future");
          }
        }}
      />
    </>
  );
};

export default AddEditTransactionDialog;
