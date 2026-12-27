import * as React from "react";

import { Input } from "@/components/ui/input";

type AmountInputProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  value?: number | string;
};

/**
 * A money amount field. The form starts with the number 0, which used to show
 * as a real "0" in the box, so typing 5 gave "05" (or "50" on a phone, where
 * the caret lands before it): a ten-times mistake. A starting 0 now shows the
 * "0.00" hint instead, and the text is selected when the field gets focus so
 * typing replaces an amount that is already there.
 *
 * Only the number 0 is hidden. Whatever the person types stays a string in the
 * form, so "0" and "0.5" are shown exactly as typed.
 */
export const AmountInput = React.forwardRef<HTMLInputElement, AmountInputProps>(
  ({ value, onFocus, ...props }, ref) => (
    <Input
      ref={ref}
      type="number"
      // The digits-only keypad on phones; these amounts have no sign.
      inputMode="decimal"
      step="0.01"
      value={value === 0 ? "" : value}
      onFocus={(event) => {
        event.currentTarget.select();
        onFocus?.(event);
      }}
      {...props}
    />
  ),
);
AmountInput.displayName = "AmountInput";
