import { useIsCompactScreen } from "@/hooks/use-mobile";
import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AmountInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Combobox } from "@/components/ui/combobox";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLedger } from "@/contexts/LedgerContext";
import { useDataProvider } from "@/context/DataProviderContext";
import type { Payee } from "@/components/dialogs/AddEditPayeeDialog";
import type { AccountBulkChange, AccountType } from "@/types/dataProvider";
import {
  accountBulkChange,
  parseAccountNumber,
  rowFromAccount,
  type AccountBulkRow,
} from "@/utils/accountBulkEdit";
import { showError, showSuccess } from "@/utils/toast";

const ACCOUNT_TYPES: AccountType[] = [
  "Checking",
  "Savings",
  "Credit Card",
  "Investment",
  "Other",
];

const TYPE_KEYS: Record<AccountType, string> = {
  Checking: "checking",
  Savings: "savings",
  "Credit Card": "creditCard",
  Investment: "investment",
  Other: "other",
};

const KEEP = "__keep__";

interface AccountBulkEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** The selected accounts. */
  accounts: Payee[];
  /** Called after a save, e.g. to refresh data and clear the selection. */
  onSaved: () => void | Promise<void>;
}

/**
 * Accounts > select > Edit: change the type, currency, starting balance,
 * visibility and (for credit cards) credit limit of several accounts at once. "For all"
 * fills a field in every row; each row can still be changed on its own.
 * Saved in one go with `updateManyAccountDetails`, as the Local API's
 * `PATCH /ledgers/{id}/accounts` does.
 */
const AccountBulkEditDialog = ({
  isOpen,
  onClose,
  accounts,
  onSaved,
}: AccountBulkEditDialogProps) => {
  const { t } = useTranslation();
  const isCompact = useIsCompactScreen();
  const { availableCurrencies } = useCurrency();
  const { activeLedger } = useLedger();
  const dataProvider = useDataProvider();
  const [rows, setRows] = React.useState<Record<string, AccountBulkRow>>({});
  const [isSaving, setIsSaving] = React.useState(false);
  const fields = React.useRef<HTMLDivElement>(null);

  // Start from the accounts' current values each time the dialog opens.
  React.useEffect(() => {
    if (!isOpen) return;
    setRows(
      Object.fromEntries(
        accounts.map((account) => [account.id, rowFromAccount(account)]),
      ),
    );
  }, [isOpen, accounts]);

  const currencyOptions = React.useMemo(
    () =>
      availableCurrencies
        .map((currency) => ({ value: currency.code, label: currency.code }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [availableCurrencies],
  );

  // Every row has the same fields, so each control is named after its
  // account for screen readers ("Account type for ABN Checking").
  const fieldLabels = {
    type: t("accountBulkEdit.fields.type", { defaultValue: "Account type" }),
    currency: t("accountBulkEdit.fields.currency", {
      defaultValue: "Currency",
    }),
    startingBalance: t("accountBulkEdit.fields.startingBalance", {
      defaultValue: "Starting balance",
    }),
    creditLimit: t("accountBulkEdit.fields.creditLimit", {
      defaultValue: "Credit limit",
    }),
    visibility: t("accountBulkEdit.fields.visibility", {
      defaultValue: "Visibility",
    }),
    hidden: t("accounts.hidden", { defaultValue: "Hidden" }),
    closed: t("accountLimits.closed", { defaultValue: "Closed" }),
    warnBelow: t("accountLimits.warnBelow", { defaultValue: "Warn me below" }),
  };
  const fieldFor = (field: string, name: string) =>
    t("accountBulkEdit.fieldFor", {
      field,
      name,
      defaultValue: "{{field}} for {{name}}",
    });
  const fieldForAll = (field: string) =>
    t("accountBulkEdit.fieldForAll", {
      field,
      defaultValue: "{{field}} for all accounts",
    });

  const typeLabel = (type: AccountType) =>
    t(`management.accountTypes.${TYPE_KEYS[type]}`, { defaultValue: type });

  const setRow = (id: string, patch: Partial<AccountBulkRow>) =>
    setRows((previous) => ({
      ...previous,
      [id]: { ...previous[id], ...patch },
    }));

  const setAll = (patch: Partial<AccountBulkRow>) =>
    setRows((previous) =>
      Object.fromEntries(
        Object.entries(previous).map(([id, row]) => [id, { ...row, ...patch }]),
      ),
    );

  const results = accounts.map((account) =>
    rows[account.id] ? accountBulkChange(account, rows[account.id]) : {},
  );
  const hasInvalid = results.some((result) => result === "invalid");
  const updates: AccountBulkChange[] = accounts
    .map((account, index) => ({
      vendorId: account.id,
      changes: results[index],
    }))
    .filter(
      (update): update is AccountBulkChange =>
        update.changes !== "invalid" && Object.keys(update.changes).length > 0,
    );

  const save = async () => {
    if (!activeLedger || hasInvalid) return;
    // An amount that cannot be read passes on "", which would clear a limit.
    const unreadable = Array.from(
      fields.current?.querySelectorAll("input") ?? [],
    ).find((input) => !input.checkValidity());
    if (unreadable) {
      unreadable.reportValidity();
      return;
    }
    if (updates.length === 0) {
      onClose();
      return;
    }
    setIsSaving(true);
    try {
      await dataProvider.updateManyAccountDetails(activeLedger.id, updates);
      showSuccess(
        t("accountBulkEdit.saved", {
          count: updates.length,
          defaultValue: "Updated {{count}} accounts.",
        }),
      );
      await onSaved();
      onClose();
    } catch (error) {
      showError(
        t("accountBulkEdit.failed", {
          message: (error as Error).message,
          defaultValue: "Could not update the accounts: {{message}}",
        }),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent
        className="grid max-h-[90dvh] w-[calc(100%-1rem)] max-w-3xl grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl p-0"
        phoneSheet={{
          title: t("accountBulkEdit.title", {
            count: accounts.length,
            defaultValue: "Edit {{count}} accounts",
          }),
          save: {
            onClick: () => void save(),
            disabled: isSaving || hasInvalid || updates.length === 0,
          },
          flush: true,
        }}
      >
        <DialogHeader className="border-b pb-3 pl-4 pr-14 pt-4 sm:pl-6 sm:pr-14">
          <DialogTitle>
            {t("accountBulkEdit.title", {
              count: accounts.length,
              defaultValue: "Edit {{count}} accounts",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("accountBulkEdit.intro", {
              defaultValue:
                "Set a type, currency or visibility for all of them, or change each account below. Names are changed one at a time with Edit.",
            })}
          </DialogDescription>
        </DialogHeader>

        <div
          ref={fields}
          className="min-h-0 space-y-4 overflow-y-auto px-4 py-4 sm:px-6"
        >
          <section
            aria-labelledby="account-bulk-all"
            className="grid gap-3 rounded-xl border border-border/70 bg-muted/40 p-3 sm:grid-cols-2"
          >
            <h3
              id="account-bulk-all"
              className="text-sm font-semibold sm:col-span-2"
            >
              {t("accountBulkEdit.forAll", { defaultValue: "For all" })}
            </h3>
            <div data-form-item="" className="grid gap-1.5">
              <Label htmlFor="account-bulk-all-type">
                {t("accountBulkEdit.fields.type", {
                  defaultValue: "Account type",
                })}
              </Label>
              <Select
                value={KEEP}
                onValueChange={(value) => {
                  if (value !== KEEP) setAll({ type: value as AccountType });
                }}
              >
                <SelectTrigger
                  id="account-bulk-all-type"
                  aria-label={fieldForAll(fieldLabels.type)}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={KEEP}>
                    {t("accountBulkEdit.choose", {
                      defaultValue: "Choose to set all",
                    })}
                  </SelectItem>
                  {ACCOUNT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {typeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div data-form-item="" className="grid gap-1.5">
              <Label htmlFor="account-bulk-all-currency">
                {t("accountBulkEdit.fields.currency", {
                  defaultValue: "Currency",
                })}
              </Label>
              <Combobox
                inputId="account-bulk-all-currency"
                ariaLabel={fieldForAll(fieldLabels.currency)}
                options={currencyOptions}
                value=""
                onChange={(currency) => {
                  if (currency) setAll({ currency });
                }}
                placeholder={t("accountBulkEdit.choose", {
                  defaultValue: "Choose to set all",
                })}
                searchPlaceholder={t("accountBulkEdit.searchCurrency", {
                  defaultValue: "Search currency...",
                })}
              />
            </div>
            <div data-form-item="" className="grid gap-1.5">
              <Label htmlFor="account-bulk-all-visibility">
                {fieldLabels.visibility}
              </Label>
              <Select
                value={KEEP}
                onValueChange={(value) => {
                  if (value !== KEEP) setAll({ hidden: value === "hidden" });
                }}
              >
                <SelectTrigger
                  id="account-bulk-all-visibility"
                  aria-label={fieldForAll(fieldLabels.visibility)}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={KEEP}>
                    {t("accountBulkEdit.choose", {
                      defaultValue: "Choose to set all",
                    })}
                  </SelectItem>
                  <SelectItem value="shown">
                    {t("accountBulkEdit.shown", { defaultValue: "Shown" })}
                  </SelectItem>
                  <SelectItem value="hidden">{fieldLabels.hidden}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>

          <ul className="space-y-3">
            {accounts.map((account, index) => {
              const row = rows[account.id];
              if (!row) return null;
              const result = results[index];
              const prefix = `account-bulk-${index}`;
              const currencyChanged =
                result !== "invalid" && result.currency !== undefined;
              const balanceInvalid =
                parseAccountNumber(row.startingBalance) === null ||
                Number.isNaN(parseAccountNumber(row.startingBalance));
              const limitValue = parseAccountNumber(row.creditLimit);
              const limitInvalid =
                row.type === "Credit Card" &&
                limitValue !== null &&
                (Number.isNaN(limitValue) || limitValue < 0);
              return (
                <li
                  key={account.id}
                  className="min-w-0 rounded-xl border border-border/70 p-3"
                >
                  <p className="mb-3 break-words text-sm font-semibold">
                    {account.name}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div data-form-item="" className="grid gap-1.5">
                      <Label htmlFor={`${prefix}-type`}>
                        {t("accountBulkEdit.fields.type", {
                          defaultValue: "Account type",
                        })}
                      </Label>
                      <Select
                        value={row.type}
                        onValueChange={(value) =>
                          setRow(account.id, { type: value as AccountType })
                        }
                      >
                        <SelectTrigger
                          id={`${prefix}-type`}
                          aria-label={fieldFor(fieldLabels.type, account.name)}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACCOUNT_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {typeLabel(type)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div data-form-item="" className="grid gap-1.5">
                      <Label htmlFor={`${prefix}-currency`}>
                        {t("accountBulkEdit.fields.currency", {
                          defaultValue: "Currency",
                        })}
                      </Label>
                      <Combobox
                        inputId={`${prefix}-currency`}
                        ariaLabel={fieldFor(fieldLabels.currency, account.name)}
                        options={currencyOptions}
                        value={row.currency}
                        onChange={(currency) => {
                          if (currency) setRow(account.id, { currency });
                        }}
                        placeholder={t("accountBulkEdit.fields.currency", {
                          defaultValue: "Currency",
                        })}
                        searchPlaceholder={t("accountBulkEdit.searchCurrency", {
                          defaultValue: "Search currency...",
                        })}
                      />
                      {currencyChanged &&
                        (account.totalTransactions ?? 0) > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {t("accountBulkEdit.currencyNote", {
                              count: account.totalTransactions ?? 0,
                              currency: row.currency,
                              defaultValue:
                                "Its {{count}} transactions change to {{currency}} too.",
                            })}
                          </p>
                        )}
                    </div>
                    <div data-form-item="" className="grid gap-1.5">
                      <Label htmlFor={`${prefix}-balance`}>
                        {t("accountBulkEdit.fields.startingBalance", {
                          defaultValue: "Starting balance",
                        })}
                      </Label>
                      <AmountInput
                        id={`${prefix}-balance`}
                        aria-label={fieldFor(
                          fieldLabels.startingBalance,
                          account.name,
                        )}
                        negative
                        currency={row.currency}
                        value={row.startingBalance}
                        aria-invalid={balanceInvalid}
                        onChange={(amount) =>
                          setRow(account.id, {
                            startingBalance: amount,
                          })
                        }
                        className="tabular-nums"
                      />
                      {balanceInvalid && (
                        <p className="text-xs text-destructive">
                          {t("accountBulkEdit.needNumber", {
                            defaultValue: "Enter a number.",
                          })}
                        </p>
                      )}
                    </div>
                    {row.type === "Credit Card" && (
                      <div data-form-item="" className="grid gap-1.5">
                        <Label htmlFor={`${prefix}-limit`}>
                          {t("accountBulkEdit.fields.creditLimit", {
                            defaultValue: "Credit limit",
                          })}
                        </Label>
                        <AmountInput
                          id={`${prefix}-limit`}
                          aria-label={fieldFor(
                            fieldLabels.creditLimit,
                            account.name,
                          )}
                          currency={row.currency}
                          value={row.creditLimit}
                          aria-invalid={limitInvalid}
                          placeholder={t("accountBulkEdit.noLimit", {
                            defaultValue: "No limit",
                          })}
                          onChange={(amount) =>
                            setRow(account.id, {
                              creditLimit: amount,
                            })
                          }
                          className="tabular-nums"
                        />
                        {limitInvalid && (
                          <p className="text-xs text-destructive">
                            {t("accountBulkEdit.needLimit", {
                              defaultValue: "Enter 0 or more, or leave empty.",
                            })}
                          </p>
                        )}
                      </div>
                    )}
                    <div data-form-item="" className="grid gap-1.5">
                      <Label htmlFor={`${prefix}-floor`}>
                        {fieldLabels.warnBelow}
                      </Label>
                      <AmountInput
                        id={`${prefix}-floor`}
                        aria-label={fieldFor(
                          fieldLabels.warnBelow,
                          account.name,
                        )}
                        negative
                        currency={row.currency}
                        value={row.minBalance}
                        placeholder={t("accountLimits.warnBelowEmpty", {
                          defaultValue: "Automatic",
                        })}
                        onChange={(amount) =>
                          setRow(account.id, { minBalance: amount })
                        }
                        className="tabular-nums"
                      />
                    </div>
                  </div>
                  {(["hidden", "closed"] as const).map((field) => (
                    <div
                      key={field}
                      className="mt-3 flex min-h-11 items-center justify-between gap-3"
                    >
                      <Label htmlFor={`${prefix}-${field}`}>
                        {fieldLabels[field]}
                      </Label>
                      <Switch
                        id={`${prefix}-${field}`}
                        aria-label={fieldFor(fieldLabels[field], account.name)}
                        checked={row[field]}
                        onCheckedChange={(on) =>
                          setRow(account.id, { [field]: on })
                        }
                      />
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:px-6">
          <p
            className="text-sm text-muted-foreground sm:mr-auto"
            aria-live="polite"
          >
            {t("accountBulkEdit.changed", {
              count: updates.length,
              defaultValue: "{{count}} accounts changed",
            })}
          </p>
          {!isCompact && (
            <>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSaving}
                className="w-full sm:w-auto"
              >
                {t("accountBulkEdit.cancel", { defaultValue: "Cancel" })}
              </Button>
              <Button
                onClick={() => void save()}
                disabled={isSaving || hasInvalid || updates.length === 0}
                className="w-full sm:w-auto"
              >
                {t("accountBulkEdit.save", { defaultValue: "Save changes" })}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AccountBulkEditDialog;
