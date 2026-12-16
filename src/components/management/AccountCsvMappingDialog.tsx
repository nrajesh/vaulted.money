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
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useCurrency } from "@/contexts/CurrencyContext";
import type { AccountType } from "@/types/dataProvider";
import {
  readAccountCsvRows,
  resolveAccountCsvColumns,
  resolveAmountDecimalSeparator,
  type AccountCsvField,
} from "@/utils/accountCsvImport";
import type { PendingAccountCsv } from "@/hooks/usePayeeManagement";

const NO_COLUMN = "__account_csv_no_column__";
const AUTO = "auto";
const PREVIEW_COUNT = 5;

const FIELDS: AccountCsvField[] = [
  "name",
  "currency",
  "startingBalance",
  "remarks",
  "type",
  "group",
];

const TYPE_KEYS: Record<AccountType, string> = {
  Checking: "checking",
  Savings: "savings",
  "Credit Card": "creditCard",
  Investment: "investment",
  Other: "other",
};

interface AccountCsvMappingDialogProps {
  /** The file waiting to be imported; the dialog is open while it is set. */
  pending: PendingAccountCsv | null;
  onCancel: () => void;
  onConfirm: (
    columns: Partial<Record<AccountCsvField, string>>,
    decimalSeparator?: "." | ",",
  ) => void;
}

/**
 * The column picker for Accounts > Import CSV, like the one for
 * transactions. Columns are suggested by name (ACCOUNT_CSV_ALIASES); the
 * person can change any of them and see the accounts that would be made.
 */
const AccountCsvMappingDialog = ({
  pending,
  onCancel,
  onConfirm,
}: AccountCsvMappingDialogProps) => {
  const { t } = useTranslation();
  const { formatCurrency } = useCurrency();
  const [columns, setColumns] = React.useState<
    Partial<Record<AccountCsvField, string>>
  >({});
  const [decimal, setDecimal] = React.useState<"auto" | "." | ",">(AUTO);

  // Suggest columns again for every new file.
  React.useEffect(() => {
    if (!pending) return;
    setColumns(resolveAccountCsvColumns(pending.headers));
    setDecimal(AUTO);
  }, [pending]);

  const result = React.useMemo(() => {
    if (!pending || !columns.name) return null;
    return readAccountCsvRows(pending.rows, pending.headers, {
      columns,
      decimalSeparator: decimal === AUTO ? undefined : decimal,
    });
  }, [pending, columns, decimal]);

  const fieldLabel = (field: AccountCsvField) => {
    const labels: Record<AccountCsvField, string> = {
      name: t("accountCsvImport.fields.name", {
        defaultValue: "Account name",
      }),
      currency: t("accountCsvImport.fields.currency", {
        defaultValue: "Currency",
      }),
      startingBalance: t("accountCsvImport.fields.startingBalance", {
        defaultValue: "Starting balance",
      }),
      remarks: t("accountCsvImport.fields.remarks", {
        defaultValue: "Remarks",
      }),
      type: t("accountCsvImport.fields.type", {
        defaultValue: "Account type",
      }),
      group: t("accountCsvImport.fields.group", { defaultValue: "Group" }),
    };
    return labels[field];
  };

  const fieldHint = (field: AccountCsvField) => {
    if (field === "type")
      return t("accountCsvImport.hints.type", {
        defaultValue:
          "Checking, Savings, Credit Card, Investment or Other. Other values are ignored.",
      });
    if (field === "group")
      return t("accountCsvImport.hints.group", {
        defaultValue:
          "Used for the type when there is no type column, e.g. Savings or Investments. Otherwise the type is guessed from the account name.",
      });
    return null;
  };

  const typeLabel = (type: AccountType) =>
    t(`management.accountTypes.${TYPE_KEYS[type]}`, { defaultValue: type });

  // What "Detect" finds in the balance column, whatever is chosen now.
  const detected = React.useMemo(() => {
    const header = columns.startingBalance;
    if (!pending || !header) return undefined;
    return resolveAmountDecimalSeparator(
      pending.rows.map((row) => row[header]?.trim() ?? "").filter(Boolean),
    );
  }, [pending, columns.startingBalance]);
  const exampleFor = (separator: "." | ",") =>
    separator === "," ? "1.234,56" : "1,234.56";

  const preview = result?.accounts.slice(0, PREVIEW_COUNT) ?? [];

  return (
    <Dialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="grid max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl p-0">
        <DialogHeader className="border-b pb-3 pl-4 pr-14 pt-4 sm:pl-6 sm:pr-14">
          <DialogTitle>
            {t("accountCsvImport.title", { defaultValue: "Import accounts" })}
          </DialogTitle>
          <DialogDescription className="break-words">
            {t("accountCsvImport.intro", {
              name: pending?.fileName ?? "",
              defaultValue:
                "Choose the column in {{name}} that holds each detail. Columns were matched by name; change any that are wrong.",
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="grid gap-3">
            {FIELDS.map((field) => {
              const hint = fieldHint(field);
              const id = `account-csv-${field}`;
              return (
                <div
                  key={field}
                  className="rounded-xl border border-border/70 bg-background/70 p-3 sm:grid sm:grid-cols-[minmax(0,11rem)_1fr] sm:items-start sm:gap-4"
                >
                  <Label htmlFor={id} className="mb-2 block sm:mb-0 sm:pt-2.5">
                    {fieldLabel(field)}
                    {field === "name" && (
                      <span aria-hidden="true" className="text-destructive">
                        {" "}
                        *
                      </span>
                    )}
                  </Label>
                  <div className="min-w-0 space-y-1">
                    <Select
                      value={columns[field] ?? NO_COLUMN}
                      onValueChange={(value) =>
                        setColumns((previous) => {
                          const next = { ...previous };
                          if (value === NO_COLUMN) delete next[field];
                          else next[field] = value;
                          return next;
                        })
                      }
                    >
                      <SelectTrigger id={id} aria-label={fieldLabel(field)}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_COLUMN}>
                          {t("accountCsvImport.noColumn", {
                            defaultValue: "Not in this file",
                          })}
                        </SelectItem>
                        <SelectSeparator />
                        {pending?.headers.map((header) => (
                          <SelectItem key={header} value={header}>
                            {header}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {hint && (
                      <p className="text-xs text-muted-foreground">{hint}</p>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="rounded-xl border border-border/70 bg-background/70 p-3 sm:grid sm:grid-cols-[minmax(0,11rem)_1fr] sm:items-center sm:gap-4">
              <Label
                htmlFor="account-csv-decimal"
                className="mb-2 block sm:mb-0"
              >
                {t("accountCsvImport.decimal.label", {
                  defaultValue: "Amounts look like",
                })}
              </Label>
              <Select
                value={decimal}
                onValueChange={(value) =>
                  setDecimal(value as "auto" | "." | ",")
                }
              >
                <SelectTrigger id="account-csv-decimal">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTO}>
                    {detected
                      ? t("accountCsvImport.decimal.detected", {
                          example: exampleFor(detected),
                          defaultValue: "Detect (found {{example}})",
                        })
                      : t("accountCsvImport.decimal.auto", {
                          defaultValue: "Detect",
                        })}
                  </SelectItem>
                  <SelectItem value=".">{exampleFor(".")}</SelectItem>
                  <SelectItem value=",">{exampleFor(",")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <section
            aria-labelledby="account-csv-preview"
            className="space-y-2"
            aria-live="polite"
          >
            <h3 id="account-csv-preview" className="text-sm font-semibold">
              {t("accountCsvImport.preview", { defaultValue: "Preview" })}
            </h3>
            {!result ? (
              <p className="text-sm text-destructive">
                {t("accountCsvImport.needName", {
                  defaultValue: "Choose the column with the account name.",
                })}
              </p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  {t("accountCsvImport.summary", {
                    count: result.accounts.length,
                    defaultValue: "{{count}} accounts will be added.",
                  })}
                  {result.skipped > 0 && (
                    <>
                      {" "}
                      {t("accountCsvImport.skipped", {
                        count: result.skipped,
                        defaultValue:
                          "{{count}} rows have no name and will be skipped.",
                      })}
                    </>
                  )}
                </p>
                <ul className="divide-y rounded-xl border border-border/70">
                  {preview.map((account, index) => (
                    <li
                      key={`${account.name}-${index}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">
                          {account.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {typeLabel(account.type)}
                          {account.currency ? ` · ${account.currency}` : ""}
                        </p>
                      </div>
                      <span className="whitespace-nowrap text-sm tabular-nums">
                        {formatCurrency(
                          account.startingBalance,
                          account.currency,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                {result.accounts.length > preview.length && (
                  <p className="text-xs text-muted-foreground">
                    {t("accountCsvImport.more", {
                      count: result.accounts.length - preview.length,
                      defaultValue: "And {{count}} more.",
                    })}
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            {t("accountCsvImport.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            onClick={() =>
              onConfirm(columns, decimal === AUTO ? undefined : decimal)
            }
            disabled={!result || result.accounts.length === 0}
            className="w-full sm:w-auto"
          >
            {t("accountCsvImport.import", {
              count: result?.accounts.length ?? 0,
              defaultValue: "Import {{count}} accounts",
            })}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AccountCsvMappingDialog;
