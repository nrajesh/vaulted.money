import type { SubCategory, Transaction } from "@/types/dataProvider";
import {
  categoryPathKey,
  categoryPathOptions,
  parseCategoryKey,
  splitTypedCategory,
  type CategoryPath,
} from "@/utils/categoryPath";
import { Label } from "@/components/ui/label";
import * as React from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TransferChoiceSwitch } from "@/components/TransferChoiceSwitch";
import { Combobox } from "@/components/ui/combobox";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ScheduledTransaction as ScheduledTransactionType } from "@/types/dataProvider";
import { formatDateToYYYYMMDD } from "@/lib/utils";
import { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import { Category } from "@/data/finance-data";

interface AddEditScheduledTransactionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  transaction: ScheduledTransactionType | null;
  onSubmit: (
    values: Omit<ScheduledTransactionType, "id" | "created_at" | "user_id">,
  ) => void;
  isSubmitting: boolean;
  /** The other side's figure, for a saved transfer. */
  savedReceived?: number;
  accounts: Payee[];
  allPayees: { value: string; label: string; isAccount: boolean }[];
  categories: Category[];
  subCategories: SubCategory[];
  /** For sub-categories only used on entries. */
  transactions: Transaction[];
  isLoading: boolean;
}

const buildFormSchema = (t: TFunction) =>
  z.object({
    date: z
      .string()
      .min(
        1,
        t("scheduled.dialog.errors.date", { defaultValue: "Date is required" }),
      ),
    account: z.string().min(
      1,
      t("scheduled.dialog.errors.account", {
        defaultValue: "Account is required",
      }),
    ),
    vendor: z.string().min(
      1,
      t("scheduled.dialog.errors.vendor", {
        defaultValue: "Payee is required",
      }),
    ),
    category: z.string().min(
      1,
      t("scheduled.dialog.errors.category", {
        defaultValue: "Category is required",
      }),
    ),
    sub_category: z.string().optional(),
    amount: z.coerce.number().refine((val) => val !== 0, {
      message: t("scheduled.dialog.errors.amountZero", {
        defaultValue: "Amount cannot be zero",
      }),
    }),
    frequency_value: z.coerce.number().min(
      1,
      t("scheduled.dialog.errors.frequencyMin", {
        defaultValue: "Frequency value must be at least 1",
      }),
    ),
    frequency_unit: z.string().min(
      1,
      t("scheduled.dialog.errors.frequencyUnit", {
        defaultValue: "Frequency unit is required",
      }),
    ),
    remarks: z.string().optional(),
    recurrence_end_date: z.string().optional(),
  });

type ScheduledTransactionFormData = z.infer<ReturnType<typeof buildFormSchema>>;

export const AddEditScheduledTransactionDialog: React.FC<
  AddEditScheduledTransactionDialogProps
> = ({
  isOpen,
  onOpenChange,
  transaction,
  onSubmit,
  isSubmitting,
  savedReceived,
  accounts,
  allPayees,
  categories,
  subCategories,
  transactions,
  isLoading,
}) => {
  const { t } = useTranslation();
  const formSchema = React.useMemo(() => buildFormSchema(t), [t]);
  const form = useForm<ScheduledTransactionFormData>({
    resolver: zodResolver(formSchema) as Resolver<ScheduledTransactionFormData>,
    mode: "onChange",
    defaultValues: {
      date: formatDateToYYYYMMDD(new Date()),
      account: "",
      vendor: "",
      category: "",
      sub_category: "",
      amount: 0,
      frequency_value: 1,
      frequency_unit: "m",
      remarks: "",
      recurrence_end_date: "",
    },
  });

  const tomorrowDateString = React.useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return formatDateToYYYYMMDD(tomorrow);
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      if (transaction) {
        const frequencyMatch = transaction.frequency.match(/^(\d+)([dwmy])$/);
        form.reset({
          date: formatDateToYYYYMMDD(transaction.date),
          account: transaction.account,
          vendor: transaction.vendor,
          category: transaction.category,
          sub_category: transaction.sub_category || "",
          amount: transaction.amount,
          frequency_value: frequencyMatch ? parseInt(frequencyMatch[1], 10) : 1,
          frequency_unit: frequencyMatch ? frequencyMatch[2] : "m",
          remarks: transaction.remarks || "",
          recurrence_end_date: transaction.end_date
            ? formatDateToYYYYMMDD(transaction.end_date)
            : "",
        });
      } else {
        form.reset({
          date: tomorrowDateString,
          account: "",
          vendor: "",
          category: "",
          sub_category: "",
          amount: 0,
          frequency_value: 1,
          frequency_unit: "m",
          remarks: "",
          recurrence_end_date: "",
        });
      }
    }
  }, [isOpen, transaction, form, tomorrowDateString]);

  const formId = React.useId();

  const [category, subCategory] = useWatch({
    control: form.control,
    name: ["category", "sub_category"],
  });
  const categoryKey = categoryPathKey(category || "", subCategory || "");
  const categoryOptions =
    category === "Transfer"
      ? [{ value: categoryKey, label: "Transfer" }]
      : categoryPathOptions(categories, subCategories, transactions, {
          category: category || "",
          subCategory: subCategory || "",
        });
  const setCategory = (path: CategoryPath) => {
    const set = { shouldDirty: true, shouldValidate: true };
    form.setValue("sub_category", path.subCategory, set);
    form.setValue("category", path.category, set);
  };

  const watchedVendor = useWatch({
    control: form.control,
    name: "vendor",
  });

  const watchedDate = useWatch({
    control: form.control,
    name: "date",
  });

  // The end date must come after the start date, whichever day that is.
  const dayAfterStart = React.useMemo(() => {
    if (!watchedDate) return undefined;
    const next = new Date(`${watchedDate}T12:00:00`);
    if (Number.isNaN(next.getTime())) return undefined;
    next.setDate(next.getDate() + 1);
    return formatDateToYYYYMMDD(next);
  }, [watchedDate]);

  const isVendorAnAccount = React.useMemo(() => {
    return allPayees.find((p) => p.value === watchedVendor)?.isAccount || false;
  }, [watchedVendor, allPayees]);

  // A payee named like an account is a transfer or a normal payment. A saved
  // schedule that is already a linked transfer stays one; every other one gets
  // the switch (a copy made from a transaction starts as that transaction was).
  const isSavedTransfer = Boolean(transaction?.id && transaction.transfer_id);
  const canChooseTransfer = isVendorAnAccount && !isSavedTransfer;
  const [transferChoice, setTransferChoice] = React.useState(true);
  React.useEffect(() => {
    if (!isOpen) return;
    setTransferChoice(
      transaction
        ? transaction.id
          ? !transaction.single_sided
          : Boolean(transaction.transfer_id)
        : true,
    );
  }, [isOpen, transaction]);
  const isTransferNow =
    isVendorAnAccount && (isSavedTransfer || transferChoice);

  // Two accounts in different currencies need both figures: what leaves, and
  // what arrives.
  const watchedAccount = useWatch({ control: form.control, name: "account" });
  const currencyOf = (name: string) =>
    accounts.find((a) => a.name === name)?.currency;
  const arrivingCurrency = currencyOf(watchedVendor);
  const needsReceived =
    isTransferNow &&
    !!currencyOf(watchedAccount) &&
    !!arrivingCurrency &&
    currencyOf(watchedAccount) !== arrivingCurrency;
  const [received, setReceived] = React.useState("");
  const [receivedMissing, setReceivedMissing] = React.useState(false);
  React.useEffect(() => {
    if (!isOpen) return;
    setReceived(savedReceived ? String(Math.abs(savedReceived)) : "");
    setReceivedMissing(false);
  }, [isOpen, transaction, savedReceived]);

  React.useEffect(() => {
    if (isTransferNow) {
      form.setValue("category", "Transfer", { shouldValidate: true });
      form.setValue("sub_category", "", { shouldValidate: true });
    } else if (form.getValues("category") === "Transfer") {
      form.setValue("category", "", { shouldValidate: true });
    }
  }, [isTransferNow, form]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-2xl max-h-[90vh] overflow-y-auto"
        phoneSheet={{
          title: transaction
            ? t("scheduled.dialog.editTitle", {
                defaultValue: "Edit scheduled transaction",
              })
            : t("scheduled.dialog.addTitle", {
                defaultValue: "Add scheduled transaction",
              }),
          save: { form: formId, disabled: isSubmitting },
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {transaction
              ? t("scheduled.dialog.editTitle", {
                  defaultValue: "Edit scheduled transaction",
                })
              : t("scheduled.dialog.addTitle", {
                  defaultValue: "Add scheduled transaction",
                })}
          </DialogTitle>
          <DialogDescription>
            {t("scheduled.dialog.description", {
              defaultValue:
                "Occurrences up to today are added to your transactions automatically.",
            })}
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form
              id={formId}
              onSubmit={form.handleSubmit((values) => {
                // Construct frequency string
                const frequency = `${values.frequency_value}${values.frequency_unit}`;
                // Get currency from selected account
                const selectedAccount = accounts.find(
                  (a) => a.name === values.account,
                );
                const currency = selectedAccount?.currency || "USD";

                const receivingAmount = Math.abs(Number(received));
                if (needsReceived && !receivingAmount) {
                  setReceivedMissing(true);
                  return;
                }

                onSubmit({
                  ...values,
                  ...(needsReceived && { receivingAmount }),
                  frequency,
                  currency,
                  // Always sent, so a payee changed to a plain one clears it.
                  single_sided: canChooseTransfer && !transferChoice,
                });
              })}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="col-span-full grid min-w-0 grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] items-start gap-3">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="min-w-0">
                        <FormLabel>
                          {t("scheduled.dialog.startDate", {
                            defaultValue: "Start date",
                          })}
                        </FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormDescription>
                          {t("scheduled.dialog.startDateHint", {
                            defaultValue:
                              "Past dates are fine: the schedule carries on from the next date on or after today.",
                          })}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recurrence_end_date"
                    render={({ field }) => (
                      <FormItem className="min-w-0">
                        <FormLabel>
                          {t("scheduled.dialog.endDate", {
                            defaultValue: "End date (optional)",
                          })}
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            min={dayAfterStart}
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormDescription>
                          {t("scheduled.dialog.endDateHint", {
                            defaultValue: "Must be after the start date.",
                          })}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="account"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t("scheduled.dialog.account", {
                          defaultValue: "Account",
                        })}
                      </FormLabel>
                      <Combobox
                        options={accounts.map((account) => ({
                          value: account.name,
                          label: account.name,
                        }))}
                        value={field.value}
                        onChange={field.onChange}
                        onCreate={(value) => field.onChange(value)}
                        placeholder={t("scheduled.dialog.selectAccount", {
                          defaultValue: "Select account",
                        })}
                        searchPlaceholder={t(
                          "scheduled.dialog.searchAccounts",
                          { defaultValue: "Search accounts..." },
                        )}
                        emptyPlaceholder={t("scheduled.dialog.noAccount", {
                          defaultValue: "No account found.",
                        })}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vendor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t("scheduled.dialog.vendorAccount", {
                          defaultValue: "Payee / account",
                        })}
                      </FormLabel>
                      <Combobox
                        options={allPayees.map((payee) => ({
                          value: payee.value,
                          label: payee.label,
                        }))}
                        value={field.value}
                        onChange={field.onChange}
                        onCreate={(value) => field.onChange(value)}
                        placeholder={t("scheduled.dialog.selectVendor", {
                          defaultValue: "Select payee or account",
                        })}
                        searchPlaceholder={t("scheduled.dialog.searchVendors", {
                          defaultValue: "Search payees...",
                        })}
                        emptyPlaceholder={t("scheduled.dialog.noVendor", {
                          defaultValue: "No payee found.",
                        })}
                      />
                      {canChooseTransfer && (
                        <TransferChoiceSwitch
                          className="mt-2"
                          checked={transferChoice}
                          onChange={setTransferChoice}
                        />
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={() => (
                    <FormItem>
                      <FormLabel>
                        {t("scheduled.dialog.category", {
                          defaultValue: "Category",
                        })}
                      </FormLabel>
                      <Combobox
                        options={categoryOptions}
                        value={categoryKey}
                        onChange={(key) => setCategory(parseCategoryKey(key))}
                        onCreate={(text) =>
                          setCategory(splitTypedCategory(text, categories))
                        }
                        placeholder={t("scheduled.dialog.selectCategory", {
                          defaultValue: "Select category",
                        })}
                        searchPlaceholder={t(
                          "scheduled.dialog.searchCategories",
                          { defaultValue: "Search categories..." },
                        )}
                        emptyPlaceholder={t("scheduled.dialog.noCategory", {
                          defaultValue: "No category found.",
                        })}
                        disabled={isTransferNow}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t("scheduled.dialog.amount", {
                          defaultValue: "Amount",
                        })}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => {
                            // Let the string value pass through. Zod schema handles coercion.
                            // This allows typing "-" without it becoming NaN immediately.
                            field.onChange(e.target.value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(7rem,0.7fr)] items-start gap-2">
                  <FormField
                    control={form.control}
                    name="frequency_value"
                    render={({ field }) => (
                      <FormItem className="min-w-0">
                        <FormLabel>
                          {t("scheduled.dialog.frequency", {
                            defaultValue: "Repeats",
                          })}
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10))
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="frequency_unit"
                    render={({ field }) => (
                      <FormItem className="min-w-0">
                        <FormLabel>
                          {t("scheduled.dialog.frequencyUnitLabel", {
                            defaultValue: "Unit",
                          })}
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="d">
                              {t("scheduled.dialog.days", {
                                defaultValue: "Days",
                              })}
                            </SelectItem>
                            <SelectItem value="w">
                              {t("scheduled.dialog.weeks", {
                                defaultValue: "Weeks",
                              })}
                            </SelectItem>
                            <SelectItem value="m">
                              {t("scheduled.dialog.months", {
                                defaultValue: "Months",
                              })}
                            </SelectItem>
                            <SelectItem value="y">
                              {t("scheduled.dialog.years", {
                                defaultValue: "Years",
                              })}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              {needsReceived && (
                <div className="space-y-2">
                  <Label htmlFor="scheduled-received">
                    {t("scheduled.dialog.receivedAmount", {
                      currency: arrivingCurrency,
                      defaultValue: "Amount received ({{currency}})",
                    })}
                  </Label>
                  <Input
                    id="scheduled-received"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={received}
                    aria-invalid={receivedMissing}
                    onChange={(e) => {
                      setReceived(e.target.value);
                      setReceivedMissing(false);
                    }}
                  />
                  {receivedMissing && (
                    <p className="text-sm font-medium text-destructive-text">
                      {t("scheduled.dialog.errors.amountZero", {
                        defaultValue: "Amount cannot be zero",
                      })}
                    </p>
                  )}
                </div>
              )}
              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t("scheduled.dialog.remarks", {
                        defaultValue: "Remarks",
                      })}
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t("scheduled.dialog.remarksPlaceholder", {
                          defaultValue: "Optional notes",
                        })}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button
                  data-sheet-action=""
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  {t("scheduled.dialog.cancel", { defaultValue: "Cancel" })}
                </Button>
                <Button
                  data-sheet-action=""
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("scheduled.dialog.save", { defaultValue: "Save" })}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};
