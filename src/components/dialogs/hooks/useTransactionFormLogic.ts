import { addDays } from "date-fns";
import { repeatWord } from "@/utils/scheduleUtils";
import { useState, useEffect, useMemo, useRef } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { amountDecimals } from "@/hooks/useAmountPreferences";
import { roundTo } from "@/utils/amountEntry";
import { useLedger } from "@/contexts/LedgerContext";
import { transferCounterpartyAccount } from "@/utils/transferCounterparty";
import { historicalMapping } from "@/hooks/useAutoCategorize";

export const transactionFormSchema = z
  .object({
    date: z.string().min(1, "Date is required"),
    account: z.string().min(1, "Account is required"),
    vendor: z.string().min(1, "Payee is required"),
    category: z.string().optional(),
    sub_category: z.string().optional(),
    amount: z.coerce
      .number()
      .refine((val) => val !== 0, { message: "Amount cannot be zero" }),
    remarks: z.string().optional(),
    receivingAmount: z.coerce.number().optional(),
    recurrenceFrequency: z.string().optional(),
    recurrenceEndDate: z.string().optional(),
    /** Off-switch of "Transfer between my accounts": a normal payment. */
    singleSided: z.boolean().optional(),
  })
  .refine((data) => data.singleSided === true || data.account !== data.vendor, {
    message: "Source and destination accounts cannot be the same.",
    path: ["vendor"],
  });

export type AddEditTransactionFormValues = z.infer<
  typeof transactionFormSchema
>;

interface UseTransactionFormLogicProps {
  transactionToEdit?: Partial<{
    id: string;
    transfer_id: string | null;
    date: string;
    account: string;
    vendor: string;
    category: string;
    sub_category: string;
    amount: number;
    remarks: string;
    receivingAmount: number;
    recurrence_id?: string | null;
    recurrence_frequency: string;
    recurrence_end_date: string;
    /** Set by Duplicate when the original was not a linked transfer. */
    singleSided: boolean;
  }> | null;
  isOpen: boolean;
  /** The values are a schedule's, or what a new schedule starts from. */
  isSchedule?: boolean;
}

export type TransactionType = "expense" | "income" | "transfer";

export const useTransactionFormLogic = ({
  transactionToEdit,
  isOpen,
  isSchedule,
}: UseTransactionFormLogicProps) => {
  const {
    accountCurrencyMap,
    accounts,
    transactions: allTransactions = [],
    scheduledTransactions = [],
  } = useTransactions();
  const { currencySymbols, convertBetweenCurrencies, selectedCurrency } =
    useCurrency();
  const { activeLedger } = useLedger();
  const dataProvider = useDataProvider();

  const [transactionType, setTransactionType] =
    useState<TransactionType>("expense");
  const [activeAccountCurrencyCode, setActiveAccountCurrencyCode] =
    useState<string>(selectedCurrency);
  const accountCurrencySymbol =
    currencySymbols[activeAccountCurrencyCode] || activeAccountCurrencyCode;
  const [destinationAccountCurrency, setDestinationAccountCurrency] = useState<
    string | null
  >(null);

  const form = useForm<AddEditTransactionFormValues>({
    resolver: zodResolver(
      transactionFormSchema,
    ) as Resolver<AddEditTransactionFormValues>,
    defaultValues: {
      date: formatDateToYYYYMMDD(new Date()),
      account: "",
      vendor: "",
      category: "",
      sub_category: "",
      amount: 0,
      remarks: "",
      receivingAmount: 0,
      recurrenceFrequency: "None",
      recurrenceEndDate: "",
    },
  });

  const { reset, setValue, getValues, control } = form;

  const accountValue = useWatch({
    control,
    name: "account",
  });
  const vendorValue = useWatch({
    control,
    name: "vendor",
  });
  const amountValue = useWatch({
    control,
    name: "amount",
  });

  const allAccounts = useMemo(() => accounts.map((p) => p.name), [accounts]);

  // A saved entry is a transfer when it is linked to another side. A new one
  // (a duplicate, say) is when its payee is one of the accounts, unless its
  // original was a normal payment to that name.
  const isLinked =
    !!transactionToEdit?.transfer_id &&
    !transactionToEdit.transfer_id.startsWith("split-");
  // A schedule that is not a linked transfer may still become one.
  const isSaved = !!transactionToEdit?.id && (!isSchedule || isLinked);
  const startingType = (): TransactionType => {
    if (!transactionToEdit) return "expense";
    const transfer = isSaved
      ? isLinked
      : transactionToEdit.singleSided !== true &&
        allAccounts.includes(transactionToEdit.vendor ?? "");
    if (transfer) return "transfer";
    // The sign of the amount: + is money in, - is money out.
    return (transactionToEdit.amount ?? 0) >= 0 ? "income" : "expense";
  };
  const startingTypeRef = useRef(startingType);
  startingTypeRef.current = startingType;

  // The window stays mounted while closed. Set the new entry's type while
  // rendering, so no effect below runs with the type it showed last time.
  const opened = isOpen ? (transactionToEdit ?? null) : undefined;
  const [previousOpened, setPreviousOpened] = useState<typeof opened>();
  if (opened !== previousOpened) {
    setPreviousOpened(opened);
    if (opened !== undefined) setTransactionType(startingType());
  }

  // The other side of a saved transfer was made with it, so a saved entry
  // neither becomes a transfer nor stops being one.
  const lockedType = !isSaved ? null : isLinked ? "transfer" : "not-transfer";
  /** The receiving side of a saved transfer: its account is where it went. */
  const isIncomingLeg = isLinked && (transactionToEdit?.amount ?? 0) > 0;

  const isTransfer = transactionType === "transfer";

  // The payee the form opens with: the saved one, or for a linked transfer
  // without payee text the account on the other side. Every "did the payee
  // change?" check compares against this, so the inferred value never counts
  // as an edit (which would reset the category or re-sync the other leg).
  const baselineVendor = useMemo(
    () =>
      transactionToEdit
        ? transactionToEdit.vendor ||
          transferCounterpartyAccount(transactionToEdit, allTransactions) ||
          ""
        : "",
    [transactionToEdit, allTransactions],
  );

  // A saved transfer keeps the category it already has (see "Keep my
  // categories"). Only a newly chosen destination account forces "Transfer".
  const savedCategory = transactionToEdit?.category?.trim();
  const keptCategory =
    savedCategory &&
    !["transfer", "uncategorized"].includes(savedCategory.toLowerCase()) &&
    vendorValue === baselineVendor
      ? savedCategory
      : null;
  const isCategoryLocked = isTransfer && !keptCategory;

  // Read inside the reset below without re-running it (and wiping what is
  // being typed) every time the list refreshes.
  const allTransactionsRef = useRef(allTransactions);
  allTransactionsRef.current = allTransactions;

  const schedulesRef = useRef(scheduledTransactions);
  schedulesRef.current = scheduledTransactions;

  // What the fill-in of the payee's usual category last wrote, so a later
  // payee change can replace or clear it without touching anything the user
  // typed, picked or copied.
  const filledIn = useRef<{ category: string; subCategory: string } | null>(
    null,
  );

  // Reset Form on Open/Edit Change
  useEffect(() => {
    if (isOpen) {
      setTransactionType(startingTypeRef.current());
      // Nothing is filled in yet: what the last entry was given is not ours.
      filledIn.current = null;
      if (transactionToEdit) {
        // Repeats comes from the schedule the row belongs to. A row linked to
        // none does not repeat, whatever was once typed on it.
        const schedule = schedulesRef.current.find(
          (s) => s.id === transactionToEdit.recurrence_id,
        );
        const endDate = schedule?.end_date;
        reset({
          date: transactionToEdit.date
            ? formatDateToYYYYMMDD(new Date(transactionToEdit.date))
            : formatDateToYYYYMMDD(new Date()),
          account: transactionToEdit.account || "",
          // A transfer linked by hand or imported can have no payee text; its
          // payee is the account on the other side.
          vendor:
            transactionToEdit.vendor ||
            transferCounterpartyAccount(
              transactionToEdit,
              allTransactionsRef.current,
            ) ||
            "",
          category: transactionToEdit.category || "",
          sub_category: transactionToEdit.sub_category || "",
          amount: Math.abs(transactionToEdit.amount || 0),
          remarks: transactionToEdit.remarks || "",
          receivingAmount: transactionToEdit.receivingAmount || 0,
          recurrenceFrequency: repeatWord(schedule?.frequency),
          recurrenceEndDate:
            isSchedule && transactionToEdit.recurrence_end_date
              ? formatDateToYYYYMMDD(transactionToEdit.recurrence_end_date)
              : endDate
                ? formatDateToYYYYMMDD(new Date(endDate))
                : "",
        });
      } else {
        reset({
          // A schedule starts tomorrow unless another day is picked.
          date: formatDateToYYYYMMDD(
            isSchedule ? addDays(new Date(), 1) : new Date(),
          ),
          account: "",
          vendor: "",
          category: "",
          sub_category: "",
          amount: 0,
          remarks: "",
          receivingAmount: 0,
          recurrenceFrequency: "None",
          recurrenceEndDate: "",
        });
      }
    }
  }, [isOpen, isSchedule, reset, transactionToEdit]);

  // Update Account Currency
  useEffect(() => {
    const updateCurrencySymbol = async () => {
      if (accountValue) {
        const currencyCode =
          accountCurrencyMap.get(accountValue) ||
          (await dataProvider.getAccountCurrency(
            accountValue,
            activeLedger?.id || "",
          ));
        setActiveAccountCurrencyCode(currencyCode);
      } else {
        setActiveAccountCurrencyCode(selectedCurrency);
      }
    };
    updateCurrencySymbol();
  }, [
    accountValue,
    accountCurrencyMap,
    dataProvider,
    activeLedger,
    selectedCurrency,
  ]);

  // Destination Currency Logic
  useEffect(() => {
    const fetchDestinationCurrency = async () => {
      if (isTransfer && vendorValue) {
        const currencyCode =
          accountCurrencyMap.get(vendorValue) ||
          (await dataProvider.getAccountCurrency(
            vendorValue,
            activeLedger?.id || "",
          ));
        setDestinationAccountCurrency(currencyCode);
      } else {
        setDestinationAccountCurrency(null);
      }
    };
    fetchDestinationCurrency();
  }, [vendorValue, isTransfer, accountCurrencyMap, dataProvider, activeLedger]);

  const autoCalculatedReceivingAmount = useMemo(() => {
    if (
      isTransfer &&
      accountValue &&
      vendorValue &&
      destinationAccountCurrency
    ) {
      const sendingCurrency = accountCurrencyMap.get(accountValue);
      if (sendingCurrency && sendingCurrency !== destinationAccountCurrency) {
        return convertBetweenCurrencies(
          Math.abs(amountValue),
          sendingCurrency,
          destinationAccountCurrency,
        );
      }
    }
    return 0;
  }, [
    isTransfer,
    accountValue,
    vendorValue,
    destinationAccountCurrency,
    accountCurrencyMap,
    amountValue,
    convertBetweenCurrencies,
  ]);

  // What really moved on the other side of a saved transfer between two
  // currencies. Today's rate would show a figure nobody was ever charged.
  const savedOtherAmount = useMemo(() => {
    if (!transactionToEdit) return 0;
    if (isSchedule) return transactionToEdit.receivingAmount ?? 0;
    if (!isLinked) return 0;
    const { transfer_id, account, date } = transactionToEdit;
    const sides = allTransactions.filter(
      (row) => row.transfer_id === transfer_id && row.account !== account,
    );
    // Repeats of an older schedule can share one link: take the same day's.
    const day = date && formatDateToYYYYMMDD(date);
    const other =
      (day
        ? sides.find((row) => formatDateToYYYYMMDD(row.date) === day)
        : undefined) ?? sides[0];
    return other && other.currency !== accountCurrencyMap.get(account ?? "")
      ? other.amount
      : 0;
  }, [
    transactionToEdit,
    isSchedule,
    isLinked,
    allTransactions,
    accountCurrencyMap,
  ]);

  // Sync receivingAmount in form
  useEffect(() => {
    const saved = transactionToEdit;
    // The saved figure stays while nothing it depends on changes.
    if (
      isTransfer &&
      saved &&
      savedOtherAmount &&
      Number(amountValue) === Math.abs(saved.amount ?? 0) &&
      accountValue === saved.account &&
      vendorValue === baselineVendor
    ) {
      setValue("receivingAmount", Math.abs(savedOtherAmount));
    } else if (autoCalculatedReceivingAmount > 0) {
      setValue(
        "receivingAmount",
        roundTo(
          autoCalculatedReceivingAmount,
          amountDecimals(destinationAccountCurrency),
        ),
      );
    } else if (isTransfer) {
      setValue("receivingAmount", 0);
    }
  }, [
    autoCalculatedReceivingAmount,
    destinationAccountCurrency,
    isTransfer,
    setValue,
    savedOtherAmount,
    transactionToEdit,
    amountValue,
    accountValue,
    vendorValue,
    baselineVendor,
  ]);

  // Auto set Category to Transfer
  useEffect(() => {
    // Just reset: this render still has the last entry's payee. The next one
    // runs this again with the right one.
    if (getValues("vendor") !== vendorValue) return;
    if (isTransfer) {
      const current = getValues("category");
      if (!keptCategory) {
        if (current !== "Transfer") setValue("category", "Transfer");
      } else if (current === "Transfer") {
        // Back to the saved destination after trying another one.
        setValue("category", keptCategory);
      }
    } else if (getValues("category") === "Transfer") {
      setValue("category", "");
    }
  }, [isTransfer, keptCategory, vendorValue, setValue, getValues]);

  // Fill the payee's usual category when the payee is chosen. The lookup reads
  // only this device's own history, so it needs no AI provider. It never
  // overwrites a category that is already there, and a saved transaction keeps
  // its payee's category until the payee itself is changed.
  const newestFirst = useMemo(
    () =>
      [...allTransactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    [allTransactions],
  );
  useEffect(() => {
    if (!vendorValue || isTransfer) return;
    // As above: the payee of the last entry says nothing about this one.
    if (getValues("vendor") !== vendorValue) return;
    if (transactionToEdit && vendorValue === baselineVendor) return;

    const category = getValues("category") || "";
    const subCategory = getValues("sub_category") || "";
    const previous = filledIn.current;
    // A category the user chose stays, whatever the payee.
    if (category && category !== previous?.category) {
      filledIn.current = null;
      return;
    }

    const usual = historicalMapping(vendorValue, newestFirst);
    if (!usual?.categoryName) {
      // The old payee's category does not belong to this one: clear it.
      if (previous && category === previous.category) {
        setValue("category", "", { shouldValidate: true });
        if (subCategory === previous.subCategory) setValue("sub_category", "");
      }
      filledIn.current = null;
      return;
    }
    setValue("category", usual.categoryName, { shouldValidate: true });
    const keepSub = subCategory && subCategory !== previous?.subCategory;
    const nextSub = keepSub ? subCategory : usual.subCategoryName || "";
    setValue("sub_category", nextSub, { shouldValidate: true });
    filledIn.current = { category: usual.categoryName, subCategory: nextSub };
  }, [
    vendorValue,
    baselineVendor,
    isTransfer,
    transactionToEdit,
    newestFirst,
    getValues,
    setValue,
  ]);

  return {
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
  };
};
