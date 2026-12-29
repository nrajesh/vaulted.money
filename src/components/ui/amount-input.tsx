import * as React from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { currencySymbols } from "@/constants/currency";
import {
  amountDecimals,
  useAmountPreferences,
} from "@/hooks/useAmountPreferences";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { cn } from "@/lib/utils";
import {
  decimalMark,
  pasteAmount,
  tidy,
  typeAmount,
  workOut,
  writeAmount,
  type EntryRules,
} from "@/utils/amountEntry";

type AmountInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "value" | "onChange" | "step"
> & {
  value?: number | string | null;
  /** The amount as plain text ("1234.5"), or "" while there is none. */
  onChange?: (value: string) => void;
  /** Sets how many decimals there are. */
  currency?: string | null;
  /** For balances and limits. Other amounts take their sign elsewhere. */
  negative?: boolean;
};

const KEYS = [
  { key: "+", name: "plus" },
  { key: "-", name: "minus" },
  { key: "×", name: "times" },
  { key: "÷", name: "divide" },
  { key: "=", name: "equals" },
] as const;

/** A phone or tablet, or a browser window as narrow as a phone. */
const usesTouchKeypad = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;

/**
 * + - × ÷ = just above the phone's own keypad, which has none of them. Rendered
 * on the page itself: a window's own box would cut it off or move it.
 */
const AmountKeys = ({
  input,
  onKey,
}: {
  input: HTMLInputElement | null;
  onKey: (key: string) => void;
}) => {
  const { t } = useTranslation();
  const keyboard = useKeyboardHeight();
  const row = React.useRef<HTMLDivElement>(null);
  const names = {
    plus: t("amountEntry.plus", { defaultValue: "Plus" }),
    minus: t("amountEntry.minus", { defaultValue: "Minus" }),
    times: t("amountEntry.times", { defaultValue: "Times" }),
    divide: t("amountEntry.divide", { defaultValue: "Divided by" }),
    equals: t("amountEntry.equals", { defaultValue: "Equals" }),
  };

  // The browser scrolls the box to just above the keypad, where this row is.
  React.useEffect(() => {
    if (!input || !row.current) return;
    const box = input.getBoundingClientRect();
    if (box.bottom + 32 > row.current.getBoundingClientRect().top)
      input.scrollIntoView?.({ block: "center" });
  }, [input, keyboard]);

  return createPortal(
    <div
      ref={row}
      role="group"
      aria-label={t("amountEntry.calculator", { defaultValue: "Calculator" })}
      style={{ bottom: keyboard }}
      className={cn(
        "pointer-events-auto fixed inset-x-0 z-[60] grid grid-cols-5 gap-1.5 border-t bg-background py-2 pl-[calc(0.5rem+var(--safe-area-left))] pr-[calc(0.5rem+var(--safe-area-right))]",
        keyboard === 0 && "pb-[calc(0.5rem+env(safe-area-inset-bottom))]",
      )}
      // Keeps the box focused, so the keypad stays up.
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
    >
      {KEYS.map(({ key, name }) => (
        <button
          key={key}
          type="button"
          tabIndex={-1}
          aria-label={names[name]}
          onClick={() => onKey(key)}
          className="h-11 rounded-lg bg-indigo-100 text-xl font-semibold text-indigo-800 active:bg-indigo-200 dark:bg-indigo-900 dark:text-indigo-100 dark:active:bg-indigo-800"
        >
          {key}
        </button>
      ))}
    </div>,
    document.body,
  );
};

/** What was typed, and the amount it was passed on as. */
interface Typed {
  text: string;
  amount: string;
  /** Digits and operators to the right of the caret, or null to leave it. */
  after: number | null;
}

const sameAmount = (value: AmountInputProps["value"], amount: string) =>
  Number(value || 0) === Number(amount || 0);

const significant = (text: string) => text.replace(/[^\d+\-×÷]/g, "").length;

/** The caret position with this many digits and operators to its right. */
const caretBefore = (text: string, after: number) => {
  let position = text.length;
  for (let left = after; left > 0 && position > 0; position--)
    if (/[\d+\-×÷]/.test(text[position - 1])) left--;
  return position;
};

/**
 * A money amount. Takes a sum ("12.50+8.20", with a row of keys for it above a
 * phone's keypad), a comma or a dot, and pasted amounts in either writing. With
 * "Fill in the decimals for me" on, 1234 becomes 12.34.
 *
 * It is a text box: a number box can hold neither a sum nor the device's own
 * decimal mark. `amountEntry.ts` reads the text, so every amount in the app is
 * understood the same way; the form only ever receives the worked-out amount.
 *
 * The number 0 a form starts with shows as an empty box, so typing 5 gives 5.
 */
export const AmountInput = React.forwardRef<HTMLInputElement, AmountInputProps>(
  (
    {
      value,
      onChange,
      onFocus,
      onBlur,
      onKeyDown,
      onPaste,
      currency,
      negative,
      placeholder,
      ...props
    },
    ref,
  ) => {
    const { t } = useTranslation();
    const preferences = useAmountPreferences();
    const rules: EntryRules = {
      mark: decimalMark(),
      decimals: amountDecimals(currency, preferences),
      fill: preferences.fillDecimals,
      negative,
    };
    const [typed, setTyped] = React.useState<Typed | null>(null);
    const [focused, setFocused] = React.useState(false);
    const [input, setInput] = React.useState<HTMLInputElement | null>(null);
    React.useImperativeHandle(ref, () => input as HTMLInputElement, [input]);

    // The form's amount wins as soon as it is no longer the one typed here.
    const shown =
      typed && sameAmount(value, typed.amount)
        ? typed.text
        : value === 0 || value == null || value === "" || isNaN(Number(value))
          ? ""
          : writeAmount(Number(value), rules);
    const outcome = workOut(shown, rules);
    const allowed = outcome.value !== null && (negative || outcome.value >= 0);

    const problem = outcome.dividedByZero
      ? t("amountEntry.divideByZero", { defaultValue: "Cannot divide by 0" })
      : outcome.unreadable
        ? t("amountEntry.unreadable", {
            defaultValue: "This amount cannot be read",
          })
        : "";
    // Stops a form from saving "no amount" in place of what was typed.
    React.useEffect(() => input?.setCustomValidity(problem), [input, problem]);

    React.useLayoutEffect(() => {
      if (!input || !typed || typed.after === null) return;
      if (document.activeElement !== input) return;
      const caret = caretBefore(input.value, typed.after);
      input.setSelectionRange(caret, caret);
    }, [input, typed]);

    const update = (text: string, after: number | null = 0) => {
      const { value: result } = workOut(text, rules);
      const amount =
        result === null || (result < 0 && !negative) ? "" : String(result);
      setTyped({ text, amount, after });
      onChange?.(amount);
    };

    const type = (event: React.ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const caret = event.target.selectionStart ?? raw.length;
      const { inputType = "" } = event.nativeEvent as InputEvent;
      const deleted = inputType.startsWith("delete");
      // The amount is selected on focus, so an operator typed first would
      // replace it. It continues the amount instead.
      const operator = /^[+*xX×/÷-]$/.test(raw) && !(raw === "-" && negative);
      if (operator && shown && !deleted) {
        update(typeAmount(shown + raw, rules));
        return;
      }
      const text = typeAmount(raw, rules);
      // Deleting the last digit of 0.05 empties the box.
      const empty = deleted && !/[1-9]/.test(text) && rules.fill;
      update(
        empty ? "" : text,
        text === raw ? null : significant(raw.slice(caret)),
      );
    };

    // Leaves the worked-out amount in the box, written this device's way, so a
    // comma that was read as thousands is seen before saving.
    const finish = () => {
      if (!allowed) return;
      const unfinished = outcome.isSum || /[+\-×÷]$/.test(shown);
      const [, decimals = ""] = shown.split(rules.mark);
      const otherwise =
        !rules.fill &&
        (shown.includes(rules.mark === "," ? "." : ",") ||
          decimals.length > rules.decimals);
      if (unfinished || otherwise)
        update(writeAmount(outcome.value!, rules), null);
    };

    const press = (key: string) => {
      if (key === "=") {
        if (outcome.isSum) finish();
      } else if (shown || (key === "-" && negative))
        update(typeAmount(shown + key, rules));
    };

    const symbol = currency ? (currencySymbols[currency] ?? "") : "";
    const zero = writeAmount(0, { ...rules, fill: true });
    return (
      <div className="min-w-0">
        <Input
          {...props}
          ref={setInput}
          type="text"
          // The digits-only keypad on phones.
          inputMode="decimal"
          autoComplete="off"
          value={shown}
          placeholder={
            !placeholder || /^0[.,]0+$/.test(placeholder) ? zero : placeholder
          }
          onChange={type}
          onPaste={(event) => {
            onPaste?.(event);
            const pasted = pasteAmount(
              event.clipboardData.getData("text"),
              rules,
            );
            const { selectionStart, selectionEnd } = event.currentTarget;
            event.preventDefault();
            if (!pasted) return;
            // Takes the place of the number the caret is in.
            const before = shown
              .slice(0, selectionStart ?? 0)
              .replace(/[\d.,]+$/, "");
            const rest = shown
              .slice(selectionEnd ?? shown.length)
              .replace(/^[\d.,]+/, "");
            // Tidied again: "-50" may land right after a minus.
            update(tidy(before + pasted + rest, rules), significant(rest));
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key === "=") {
              event.preventDefault();
              finish();
            }
          }}
          onFocus={(event) => {
            setFocused(true);
            event.currentTarget.select();
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            finish();
            onBlur?.(event);
          }}
        />
        {/* 1.234.5 may be on its way to 1.234.567, so that one waits. */}
        {(outcome.isSum || (problem && !(outcome.unreadable && focused))) && (
          <p
            role="status"
            className={cn(
              "pt-1 text-right text-sm font-semibold tabular-nums",
              allowed
                ? "text-indigo-800 dark:text-indigo-200"
                : "text-destructive-text",
            )}
          >
            {problem ||
              `= ${outcome.value! < 0 ? "-" : ""}${symbol}${writeAmount(Math.abs(outcome.value!), { ...rules, fill: true })}`}
          </p>
        )}
        {focused && usesTouchKeypad() && (
          <AmountKeys input={input} onKey={press} />
        )}
      </div>
    );
  },
);
AmountInput.displayName = "AmountInput";
