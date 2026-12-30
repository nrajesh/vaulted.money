"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Command as CommandPrimitive, defaultFilter } from "cmdk";
import { cn } from "@/lib/utils";
import { useRegisterFormControlId } from "@/components/ui/form";
import { hiddenByKeyboard } from "@/hooks/useKeyboardHeight";

/** Kept free under the open list, and the least that still shows two rows. */
const LIST_MARGIN = 8;
const SHORTEST_LIST = 88;

interface ComboboxProps {
  options: {
    value: string;
    label: string;
    disabled?: boolean;
    /** Shown beside the name in the list, not in the box. */
    detail?: string;
  }[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  consumeEscapeEvent?: boolean;
  inputId?: string;
  ariaLabel?: string;
}

export function Combobox({
  options,
  value,
  onChange,
  onCreate,
  placeholder,
  searchPlaceholder,
  emptyPlaceholder = "No results found.",
  disabled,
  className,
  onKeyDown,
  consumeEscapeEvent = true,
  inputId,
  ariaLabel,
}: ComboboxProps & { onCreate?: (value: string) => void }) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  // cmdk gives its input its own id. Inside a form field, tell the field's
  // label about it, so the label points at a real control.
  const registerControlId = useRegisterFormControlId();
  React.useEffect(() => {
    const controlId = inputRef.current?.id;
    if (!registerControlId || !controlId) return;
    registerControlId(controlId);
    return () => registerControlId(undefined);
  }, [registerControlId]);
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("");
  const listRef = React.useRef<HTMLDivElement>(null);
  // The row cmdk has highlighted. Controlled, so that opening the list on a
  // field that already has a value highlights that value, not the first row
  // (otherwise Enter right after tabbing in would overwrite the choice).
  const [activeValue, setActiveValue] = React.useState("");
  // True once the keyboard user has moved the highlight with the arrow keys.
  // Only then does Tab accept the highlighted row (as Enter does).
  const arrowedRef = React.useRef(false);

  // Near the end of a window the list opens below the edge, or behind the
  // keyboard once that has slid up: bring it into view, and make it shorter
  // when the window cannot scroll far enough.
  React.useEffect(() => {
    if (!open) return;
    const show = () => {
      const list = listRef.current;
      if (!list) return;
      list.style.maxHeight = "";
      list.scrollIntoView?.({ block: "nearest" });
      const tooLow = () =>
        list.getBoundingClientRect().bottom +
        LIST_MARGIN -
        (window.innerHeight - hiddenByKeyboard());
      for (
        let box = list.parentElement;
        box && tooLow() > 0;
        box = box.parentElement
      ) {
        if (/auto|scroll/.test(getComputedStyle(box).overflowY))
          box.scrollTop += tooLow();
      }
      if (tooLow() > 0)
        list.style.maxHeight = `${Math.max(SHORTEST_LIST, list.clientHeight - tooLow())}px`;
    };
    show();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", show);
    return () => viewport?.removeEventListener("resize", show);
  }, [open]);

  const selectedOption = options.find((option) => option.value === value);
  // What the box shows for the choice made, listed or newly typed.
  const chosenLabel = selectedOption?.label ?? value;

  // The blur below looks again a moment later, after a pick has landed.
  const latest = React.useRef({ value, inputValue, chosenLabel });
  latest.current = { value, inputValue, chosenLabel };

  // A pick closes the list. On a touch screen it also leaves the field, which
  // puts the keyboard away; otherwise the text is selected, ready to replace.
  const finishPick = () => {
    setOpen(false);
    if (window.matchMedia?.("(pointer: coarse)").matches) {
      inputRef.current?.blur();
    } else {
      requestAnimationFrame(() => {
        const box = inputRef.current;
        // Not once typing has started, or its first letter would be replaced.
        if (box?.value === latest.current.chosenLabel) box.select();
      });
    }
  };

  const selectedLabel = selectedOption?.label;
  React.useEffect(() => {
    // When the component mounts or value changes, set the input value to the label of the selected option
    if (selectedLabel !== undefined) {
      setInputValue(selectedLabel);
    } else if (value) {
      setInputValue(value);
    }
    // The label, not the option: callers build new option objects each render.
  }, [selectedLabel, value]);

  return (
    <div data-field-value="" className={cn("min-w-0", className)}>
      <Command
        value={activeValue}
        onValueChange={setActiveValue}
        className="overflow-visible bg-transparent"
        // Show every option while the box still holds the chosen label, so a
        // keyboard user can open the list and arrow to another one. Once they
        // type, cmdk's normal matching applies.
        filter={(itemValue, search, keywords) =>
          chosenLabel && search === chosenLabel
            ? 1
            : defaultFilter(itemValue, search, keywords)
        }
      >
        {/* 16px text on touch screens (iPhones in landscape too): iPhones zoom in on a field with
            smaller text and stay zoomed after the keyboard closes. */}
        <div
          data-combobox-box=""
          className={cn(
            "group rounded-md border border-input px-3 py-2 text-base md:pointer-fine:text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
            disabled && "opacity-50 cursor-not-allowed",
          )}
        >
          <div className="flex min-w-0 flex-wrap gap-1">
            <CommandPrimitive.Input
              id={inputId}
              aria-label={ariaLabel}
              ref={inputRef}
              value={inputValue}
              onValueChange={(next) => {
                arrowedRef.current = false;
                setInputValue(next);
                if (!disabled) setOpen(true);
              }}
              onKeyDown={(e) => {
                const shouldStop = consumeEscapeEvent ?? true;
                if (e.key === "Escape" && open) {
                  setOpen(false);
                  if (shouldStop) {
                    e.stopPropagation();
                  }
                  // If we don't stop propagation, the event bubbles up.
                  // onKeyDown callback is called below if provided.
                }

                if (
                  (e.key === "ArrowDown" || e.key === "ArrowUp") &&
                  !disabled
                ) {
                  // Reopen a list that Escape or a pick closed.
                  setOpen(true);
                  arrowedRef.current = true;
                }

                if (e.key === "Tab" && open && arrowedRef.current) {
                  // Tab accepts the row the arrow keys landed on, like Enter.
                  listRef.current
                    ?.querySelector<HTMLElement>(
                      '[cmdk-item][data-selected="true"]:not([data-disabled="true"])',
                    )
                    ?.click();
                }

                if (onKeyDown) {
                  onKeyDown(e);
                }
              }}
              onBlur={() => {
                // Give time for item selection to register
                setTimeout(() => {
                  setOpen(false);
                  // Back in the field already: leave what is being typed.
                  if (document.activeElement === inputRef.current) return;
                  arrowedRef.current = false;
                  // Read now, not when the blur fired: a pick may have landed.
                  const { value, inputValue, chosenLabel } = latest.current;
                  const typedMatch = options.find(
                    (option) =>
                      !option.disabled &&
                      option.label.toLowerCase() ===
                        inputValue.trim().toLowerCase(),
                  );
                  if (typedMatch && typedMatch.value !== value) {
                    // Typed a whole name and tabbed on: take it, as a pick.
                    onChange(typedMatch.value);
                    setInputValue(typedMatch.label);
                  } else if (inputValue.trim() === "") {
                    if (value !== "") {
                      onChange("");
                    }
                    setInputValue("");
                  } else {
                    setInputValue(chosenLabel);
                  }
                }, 200);
              }}
              onFocus={(e) => {
                setOpen(true);
                setActiveValue(chosenLabel);
                // Typing replaces the current choice instead of adding to it.
                e.currentTarget.select();
              }}
              placeholder={searchPlaceholder || placeholder}
              disabled={disabled}
              className="ml-1 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
            {/* Phone forms only, where the box has no outline. */}
            <ChevronDown
              data-combobox-arrow=""
              aria-hidden="true"
              className="ml-1 hidden h-4 w-4 shrink-0 self-center opacity-50"
            />
          </div>
        </div>
        <div data-combobox-list="" className="relative mt-2">
          {open && (
            <div className="absolute top-0 z-10 w-full rounded-md border bg-popover text-popover-foreground shadow-md outline-none animate-in fade-in-0 zoom-in-95">
              <CommandList ref={listRef} className="max-h-[200px]">
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      onSelect={() => {
                        onChange(option.value);
                        setInputValue(option.label);
                        latest.current = {
                          value: option.value,
                          inputValue: option.label,
                          chosenLabel: option.label,
                        };
                        finishPick();
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      disabled={option.disabled}
                      className={cn(
                        "cursor-pointer flex items-center justify-between",
                        option.disabled && "opacity-50 cursor-not-allowed",
                      )}
                    >
                      <span className="min-w-0 break-words">
                        {option.label}
                      </span>
                      <span className="ml-auto flex shrink-0 items-center gap-2 pl-2">
                        {option.detail && (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {option.detail}
                          </span>
                        )}
                        {value === option.value && (
                          <Check className="h-4 w-4" />
                        )}
                      </span>
                    </CommandItem>
                  ))}

                  {onCreate &&
                    inputValue.trim() !== "" &&
                    inputValue !== chosenLabel &&
                    !options.some(
                      (opt) =>
                        opt.label.toLowerCase() === inputValue.toLowerCase(),
                    ) && (
                      <CommandItem
                        key="create-new-option"
                        value={inputValue}
                        onSelect={() => {
                          onCreate(inputValue);
                          latest.current = {
                            value: inputValue,
                            inputValue,
                            chosenLabel: inputValue,
                          };
                          finishPick();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        className="mt-1 cursor-pointer border border-dashed border-primary/60 font-medium text-primary"
                      >
                        Create "{inputValue}"
                      </CommandItem>
                    )}
                </CommandGroup>
                {/* cmdk shows this only when nothing matches (a "Create" row
                    counts as a match), never beside valid options. */}
                <CommandEmpty>{emptyPlaceholder}</CommandEmpty>
              </CommandList>
            </div>
          )}
        </div>
      </Command>
    </div>
  );
}
