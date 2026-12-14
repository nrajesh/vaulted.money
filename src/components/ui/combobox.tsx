"use client";

import * as React from "react";
import { Check } from "lucide-react";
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

interface ComboboxProps {
  options: { value: string; label: string; disabled?: boolean }[];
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

  const selectedOption = options.find((option) => option.value === value);

  React.useEffect(() => {
    // When the component mounts or value changes, set the input value to the label of the selected option
    if (selectedOption) {
      setInputValue(selectedOption.label);
    } else if (value) {
      setInputValue(value);
    }
  }, [selectedOption, value]);

  return (
    <div className={cn("min-w-0", className)}>
      <Command
        value={activeValue}
        onValueChange={setActiveValue}
        className="overflow-visible bg-transparent"
        // Show every option while the box still holds the chosen label, so a
        // keyboard user can open the list and arrow to another one. Once they
        // type, cmdk's normal matching applies.
        filter={(itemValue, search, keywords) =>
          selectedOption && search === selectedOption.label
            ? 1
            : defaultFilter(itemValue, search, keywords)
        }
      >
        {/* 16px text on touch screens (iPhones in landscape too): iPhones zoom in on a field with
            smaller text and stay zoomed after the keyboard closes. */}
        <div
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
                  arrowedRef.current = false;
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
                  } else if (selectedOption) {
                    setInputValue(selectedOption.label);
                  } else if (value) {
                    setInputValue(value);
                  } else {
                    setInputValue("");
                  }
                }, 200);
              }}
              onFocus={(e) => {
                setOpen(true);
                setActiveValue(selectedOption?.label ?? "");
                // Typing replaces the current choice instead of adding to it.
                e.currentTarget.select();
              }}
              placeholder={searchPlaceholder || placeholder}
              disabled={disabled}
              className="ml-1 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>
        <div className="relative mt-2">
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
                        setOpen(false);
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
                      <span>{option.label}</span>
                      {value === option.value && <Check className="h-4 w-4" />}
                    </CommandItem>
                  ))}

                  {onCreate &&
                    inputValue.trim() !== "" &&
                    !options.some(
                      (opt) =>
                        opt.label.toLowerCase() === inputValue.toLowerCase(),
                    ) && (
                      <CommandItem
                        key="create-new-option"
                        value={inputValue}
                        onSelect={() => {
                          onCreate(inputValue);
                          setInputValue(inputValue);
                          setOpen(false);
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        className="cursor-pointer font-medium text-primary"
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
