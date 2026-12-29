import type { TFunction } from "i18next";
import { Clock, TriangleAlert } from "lucide-react";
import type { AccountOutlook } from "@/utils/accountOutlook";
import type { CardStatus } from "@/components/management/EntityCardGrid";
import { formatDisplayDate } from "@/utils/dateFormat";

/** The warning in words: colour alone would say nothing to many people. */
export function outlookWarning(
  { level, balance, limit, day }: AccountOutlook,
  t: TFunction,
  money: (amount: number) => string,
  language: string,
): string | null {
  if (!level || limit === null) return null;
  const values = {
    balance: money(balance),
    limit: money(limit),
    // With a time: a bare day is read as UTC and shows the day before in the
    // Americas.
    date: day ? formatDisplayDate(`${day}T12:00:00`, language) : "",
  };
  if (level === "red") {
    if (!day)
      return limit === 0
        ? t("accountLimits.belowZero", { defaultValue: "Below zero" })
        : t("accountLimits.belowLimit", {
            ...values,
            defaultValue: "Below your limit of {{limit}}",
          });
    return limit === 0
      ? t("accountLimits.dropsTo", {
          ...values,
          defaultValue: "Drops to {{balance}} on {{date}}",
        })
      : t("accountLimits.dropsBelowLimit", {
          ...values,
          defaultValue:
            "Drops to {{balance}} on {{date}}, under your limit of {{limit}}",
        });
  }
  if (!day)
    return t("accountLimits.closeToLimit", {
      ...values,
      defaultValue: "Close to your limit of {{limit}}",
    });
  return limit === 0
    ? t("accountLimits.littleLeft", {
        ...values,
        defaultValue: "Only {{balance}} left on {{date}}",
      })
    : t("accountLimits.littleLeftLimit", {
        ...values,
        defaultValue:
          "Down to {{balance}} on {{date}}, close to your limit of {{limit}}",
      });
}

/** The lines under an account's balance, and the card's colour. */
export function accountStatus(
  outlook: AccountOutlook | undefined,
  closed: boolean,
  t: TFunction,
  money: (amount: number) => string,
  language: string,
): CardStatus {
  const next = outlook?.next;
  const warning = outlook && outlookWarning(outlook, t, money, language);
  const values = next && {
    count: next.days,
    amount: money(next.amount),
  };
  return {
    tone: closed ? "closed" : (outlook?.level ?? null),
    lines: (
      <>
        {/* A closed account says so beside its name; a payment that still runs
            on it is worth showing. */}
        {(values || !closed) && (
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            {values && (
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {/* A long payee gives way; the amount is never cut. */}
            {next && <span className="min-w-0 truncate">{next.vendor}</span>}
            <span className="shrink-0">
              {!values
                ? t("accountLimits.nothingDue", {
                    defaultValue: "Nothing due this week",
                  })
                : next.days === 1
                  ? t("accountLimits.nextTomorrow", {
                      ...values,
                      defaultValue: "tomorrow · {{amount}}",
                    })
                  : t("accountLimits.nextInDays", {
                      ...values,
                      defaultValue: "in {{count}} days · {{amount}}",
                    })}
            </span>
          </p>
        )}
        {warning && (
          <p className="app-warn-text flex min-w-0 items-start gap-1.5 text-sm font-semibold">
            <TriangleAlert
              className="mt-[0.2em] h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            {/* Never cut: it is the reason the card is coloured. */}
            <span className="min-w-0 break-words">{warning}</span>
          </p>
        )}
      </>
    ),
  };
}
