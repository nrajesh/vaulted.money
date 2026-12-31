import * as React from "react";
import { AmountInput } from "@/components/ui/amount-input";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { showError, showSuccess } from "@/utils/toast";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useDataProvider } from "@/context/DataProviderContext";
import { useTranslation } from "react-i18next";

export type Payee = {
  id: string;
  name: string;
  is_account: boolean;
  created_at: string;
  account_id: string | null;
  currency: string | null;
  starting_balance: number | null;
  remarks: string | null;
  running_balance: number | null;
  totalTransactions?: number;
  type?: "Checking" | "Savings" | "Credit Card" | "Investment" | "Other";
  credit_limit?: number;
  hidden?: boolean;
  closed?: boolean;
  min_balance?: number;
  sort_order?: number;
};

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  is_account: z.boolean(),
  currency: z.string().optional(),
  starting_balance: z.coerce.number().optional(),
  remarks: z.string().optional(),
  type: z
    .enum(["Checking", "Savings", "Credit Card", "Investment", "Other"])
    .optional(),
  credit_limit: z.coerce.number().optional(),
  // Empty is "not set", which is not the same as a limit of 0.
  min_balance: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().optional(),
  ),
  closed: z.boolean().optional(),
});

interface AddEditPayeeDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  payee?: Payee | null;
  onSuccess?: () => void;
  isAccountOnly?: boolean;
}

const AddEditPayeeDialog: React.FC<AddEditPayeeDialogProps> = ({
  isOpen,
  onOpenChange,
  payee,
  onSuccess,
  isAccountOnly = false,
}) => {
  const { t } = useTranslation();
  const { availableCurrencies } = useCurrency();
  const { activeLedger } = useLedger();
  const { invalidateAllData, scheduledTransactions } = useTransactions();
  const dataProvider = useDataProvider();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as Resolver<z.infer<typeof formSchema>>,
    defaultValues: {
      name: "",
      is_account: isAccountOnly ? true : false,
      currency: "EUR",
      starting_balance: 0,
      remarks: "",
      type: "Checking",
      credit_limit: undefined,
      min_balance: undefined,
      closed: false,
    },
  });

  const isAccount = useWatch({
    control: form.control,
    name: "is_account",
  });
  const accountType = useWatch({
    control: form.control,
    name: "type",
  });

  React.useEffect(() => {
    if (payee) {
      form.reset({
        name: payee.name,
        is_account: payee.is_account,
        currency: payee.currency || "EUR",
        starting_balance: payee.starting_balance || 0,
        remarks: payee.remarks || "",
        type: payee.type || "Checking",
        credit_limit: payee.credit_limit,
        min_balance: payee.min_balance,
        closed: !!payee.closed,
      });
    } else {
      form.reset({
        name: "",
        is_account: isAccountOnly ? true : false,
        currency: "EUR",
        starting_balance: 0,
        remarks: "",
        type: "Checking",
        credit_limit: undefined,
        min_balance: undefined,
        closed: false,
      });
    }
  }, [payee, form, isOpen, isAccountOnly]);

  /** Closing does not stop these, so the form says so. */
  const schedules = (scheduledTransactions ?? []).filter(
    ({ account }) => account === payee?.name,
  ).length;

  const formId = React.useId();

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      if (payee) {
        // Same updates as the Local API: a new name (and, for an account, a
        // new currency) is applied to every record in the ledger that stores
        // it. A taken name throws, which keeps the dialog open.
        if (payee.is_account) {
          await dataProvider.updateAccountDetails(payee.id, {
            name: values.name,
            currency: values.currency || "EUR",
            starting_balance: values.starting_balance || 0,
            remarks: values.remarks || "",
            type: values.type,
            credit_limit: values.credit_limit,
            min_balance: values.min_balance,
            closed: !!values.closed,
          });
        } else {
          await dataProvider.renamePayee(payee.id, values.name);
        }
        showSuccess(
          `${payee.is_account ? "Account" : "Payee"} updated successfully!`,
        );
      } else {
        await dataProvider.ensurePayeeExists(
          values.name,
          values.is_account,
          activeLedger?.id || "local-user",
          {
            currency: values.currency,
            startingBalance: values.starting_balance,
            remarks: values.remarks,
            type: values.type,
            creditLimit: values.credit_limit,
            minBalance: values.min_balance,
          },
        );
        showSuccess(
          `${values.is_account ? "Account" : "Payee"} added successfully!`,
        );
      }
      onSuccess?.();
      await invalidateAllData();
      onOpenChange(false);
    } catch (error: unknown) {
      showError(
        `Error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        unsaved={form.formState.isDirty}
        phoneSheet={{
          title: `${payee ? "Edit" : "Add"} ${isAccountOnly ? "account" : "payee"}`,
          save: { form: formId },
        }}
      >
        <DialogHeader data-wide-only="">
          <DialogTitle>
            {payee ? "Edit" : "Add"} {isAccountOnly ? "account" : "payee"}
          </DialogTitle>
          <DialogDescription>
            {payee
              ? `Update the details of the ${isAccountOnly ? "account" : "payee"}.`
              : `Add a new ${isAccountOnly ? "account" : "payee or account"} to your list.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={
                        isAccountOnly || payee?.is_account
                          ? t("dialogs.payee.namePlaceholderAccount", {
                              defaultValue:
                                "e.g., Joint Checking, Savings, Visa Card",
                            })
                          : t("dialogs.payee.namePlaceholderPayee", {
                              defaultValue: "e.g., SuperMart, Salary",
                            })
                      }
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!(payee && payee.is_account) && !isAccountOnly && (
              <FormField
                control={form.control}
                name="is_account"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={!!payee || isAccountOnly}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Is this an account?</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            )}
            {isAccount && (
              <div
                data-field-box=""
                className="space-y-4 p-4 border rounded-md"
              >
                {/* On a phone: what it is, its money, and the rest. */}
                <div data-field-box="" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <Combobox
                          options={availableCurrencies
                            .map((c) => ({ value: c.code, label: c.code }))
                            .sort((a, b) => a.label.localeCompare(b.label))}
                          value={field.value || "EUR"}
                          onChange={field.onChange}
                          placeholder="Select currency"
                          searchPlaceholder="Search currency..."
                          emptyPlaceholder="No currency found."
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account type</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Checking">Checking</SelectItem>
                            <SelectItem value="Savings">Savings</SelectItem>
                            <SelectItem value="Credit Card">
                              Credit card
                            </SelectItem>
                            <SelectItem value="Investment">
                              Investment
                            </SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div data-field-box="" className="space-y-4">
                  {accountType === "Credit Card" && (
                    <FormField
                      control={form.control}
                      name="credit_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Credit limit</FormLabel>
                          <FormControl>
                            <AmountInput
                              placeholder="e.g. 5000"
                              {...field}
                              currency={form.watch("currency")}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Sets an alert threshold for negative balance.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="starting_balance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Starting balance</FormLabel>
                        <FormControl>
                          <AmountInput
                            {...field}
                            negative
                            currency={form.watch("currency")}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="min_balance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t("accountLimits.warnBelow", {
                            defaultValue: "Warn me below",
                          })}
                        </FormLabel>
                        <FormControl>
                          {/* A loan's limit is negative. */}
                          <AmountInput
                            negative
                            currency={form.watch("currency")}
                            placeholder={t("accountLimits.warnBelowEmpty", {
                              defaultValue: "Automatic",
                            })}
                            {...field}
                            // A limit of 0 is a choice; an empty box is Automatic.
                            value={field.value === 0 ? "0" : field.value}
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          {t("accountLimits.warnBelowHint", {
                            defaultValue:
                              "Marks the account when a scheduled payment takes it under this amount. Left empty it is 0, or the credit limit of a card.",
                          })}
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div data-field-box="" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="remarks"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Remarks</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Optional notes about the account"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {payee && (
                    <FormField
                      control={form.control}
                      name="closed"
                      render={({ field }) => (
                        <FormItem className="space-y-1">
                          <div className="flex min-h-11 items-center justify-between gap-3">
                            <FormLabel>
                              {t("accountLimits.closedAccount", {
                                defaultValue: "Closed account",
                              })}
                            </FormLabel>
                            <FormControl>
                              <Switch
                                checked={!!field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {t("accountLimits.closedHint", {
                              defaultValue:
                                "Turns grey and leaves every list where you pick an account. Its past transactions stay.",
                            })}
                          </p>
                          {field.value && schedules > 0 && (
                            <p className="text-xs font-semibold">
                              {t("accountLimits.closedSchedules", {
                                count: schedules,
                                defaultValue:
                                  "{{count}} scheduled payments of this account keep running until you delete them.",
                              })}
                            </p>
                          )}
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" data-sheet-action="">
                  {t("common.cancel", { defaultValue: "Cancel" })}
                </Button>
              </DialogClose>
              <Button type="submit" data-sheet-action="">
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddEditPayeeDialog;
