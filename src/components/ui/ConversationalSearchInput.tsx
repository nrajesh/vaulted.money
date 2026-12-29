import { categoryPathLabel } from "@/utils/categoryPath";
import * as React from "react";
import {
  Search,
  Sparkles,
  CreditCard,
  Tag,
  Store,
  Calendar,
  Banknote,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  Layers,
} from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsCompactScreen } from "@/hooks/use-mobile";
import { ParsedFilterState, isOpenRangeStart } from "@/utils/searchParser";
import {
  interpretQuery,
  mergeInterpretationUpdates,
  type InterpretationItem,
  type InterpretationPart,
} from "@/utils/searchInterpretation";
import { formatDisplayDate } from "@/utils/dateFormat";
import { useTranslation } from "react-i18next";

interface ConversationalSearchInputProps {
  onUpdate: (
    update: Partial<ParsedFilterState>,
    options?: SearchUpdateOptions,
  ) => void;
  categories: { name: string; slug: string }[];
  subCategories?: {
    name: string;
    slug: string;
    parent?: { name: string; slug: string };
  }[];
  accounts: { name: string; slug: string; type?: string }[];
  vendors: { name: string; slug: string }[];
  currentFilters?: ParsedFilterState;
  /** Text on the closed button; defaults to "Filter transactions...". */
  placeholder?: string;
  className?: string;
}

/** Identifies a suggested piece, so one already taken is not offered again. */
const partKey = (part: InterpretationPart): string =>
  part.kind === "entity" ? `entity:${part.entity}:${part.slug}` : part.kind;

/**
 * An account named in a sentence ("in checking account") means *only* those
 * accounts, not those on top of whatever the page had selected. Only the first
 * account taken in a search replaces the selection; further ones add to it.
 */
export interface SearchUpdateOptions {
  replaceAccounts?: boolean;
}

const isAccountPart = (part: InterpretationPart) =>
  part.kind === "accounts" ||
  (part.kind === "entity" && part.entity === "account");

/**
 * On a phone the panel opens at the top of the screen, wherever the box is.
 * The keyboard takes the lower half, so a panel placed beside the box had to
 * jump above it while typing, and its first rows and the text being typed ran
 * off the top.
 */
const topOfScreen = {
  current: {
    getBoundingClientRect: () => {
      const top = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--safe-area-top",
        ),
      );
      return new DOMRect(8, top || 0, window.innerWidth - 16, 0);
    },
  },
};

type SearchStep = "ROOT" | "CATEGORY" | "ACCOUNT" | "VENDOR" | "DATE";

export function ConversationalSearchInput({
  onUpdate,
  categories,
  subCategories = [],
  accounts,
  vendors,
  placeholder,
  className,
}: ConversationalSearchInputProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<SearchStep>("ROOT");
  const [input, setInput] = React.useState("");
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const compact = useIsCompactScreen();

  // Reset to root when closing
  React.useEffect(() => {
    if (!open) {
      setStep("ROOT");
      setInput("");
      setApplied([]);
    }
  }, [open]);

  // What the parser makes of the text, offered as one suggestion the user can
  // pick (or ignore). Typo matching is on here because the user confirms the
  // result; nothing is applied until they choose it.
  const interpretation = React.useMemo(() => {
    // "=5" and ">5" are complete searches although they are short.
    const typed = input.trim();
    const tooShort = typed.length <= 2 && !/^[<>=≤≥]=?\s*\d/.test(typed);
    if (step !== "ROOT" || tooShort) return null;
    return interpretQuery(
      input,
      { categories, subCategories, accounts, vendors },
      { fuzzy: true },
    ).interpretation;
  }, [step, input, categories, subCategories, accounts, vendors]);

  // Pieces the user has already taken. They stay applied (and show as chips
  // outside); the rest of the suggestion stays open so more can be picked.
  const [applied, setApplied] = React.useState<string[]>([]);
  // While the last word is still being typed ("ove" on its way to "over"),
  // what is left over is not a finished piece of text, so it is not offered.
  const lastWordFinished = /\s$/.test(input);
  const remaining = React.useMemo(
    () =>
      interpretation?.items.filter(
        (item) =>
          !applied.includes(partKey(item.part)) &&
          (item.part.kind !== "text" || lastWordFinished),
      ) ?? [],
    [interpretation, applied, lastWordFinished],
  );

  const handleSelectType = (nextStep: SearchStep) => {
    setStep(nextStep);
    setInput(""); // Clear input for the section
  };

  const handleBack = () => {
    setStep("ROOT");
    setInput("");
  };

  const handleSelectCategory = (slug: string) => {
    onUpdate({ selectedCategories: [slug] });
    setOpen(false);
  };

  const handleSelectAccount = (slug: string) => {
    onUpdate({ selectedAccounts: [slug] });
    setOpen(false);
  };

  const handleSelectVendor = (slug: string) => {
    onUpdate({ selectedVendors: [slug] });
    setOpen(false);
  };

  const handleGenericSearch = (val?: string) => {
    const query = val || input;
    if (query.trim()) {
      onUpdate({ searchTerm: query });
      setOpen(false);
    }
  };

  // Filter Lists based on Input (fuse-like behavior done by Command automatically if we render all,
  // but optimizing for "ROOT" step showing suggestions)

  const formatAmount = (value: number) =>
    new Intl.NumberFormat(i18n.language).format(value);

  const describePart = (part: InterpretationPart): string => {
    switch (part.kind) {
      case "allTime":
        return t("filters.conversational.suggest.allTime", {
          defaultValue: "All time",
        });
      case "date": {
        // "before 2019" has no real start date; say "until" instead.
        if (isOpenRangeStart(part.from) && part.to) {
          return t("filters.conversational.suggest.dateUntil", {
            date: formatDisplayDate(part.to, i18n.language),
            defaultValue: "Date: until {{date}}",
          });
        }
        return t("filters.conversational.suggest.date", {
          from: formatDisplayDate(part.from, i18n.language),
          to: formatDisplayDate(part.to ?? part.from, i18n.language),
          defaultValue: "Date: {{from}} – {{to}}",
        });
      }
      case "amount":
        if (part.min !== undefined && part.min === part.max) {
          return t("filters.conversational.suggest.amountExact", {
            amount: formatAmount(part.min),
            defaultValue: "Amount: {{amount}}",
          });
        }
        if (part.min !== undefined && part.max !== undefined) {
          return t("filters.conversational.suggest.amountBetween", {
            min: formatAmount(part.min),
            max: formatAmount(part.max),
            defaultValue: "Amount: {{min}} to {{max}}",
          });
        }
        if (part.min !== undefined) {
          return t("filters.conversational.suggest.amountOver", {
            amount: formatAmount(part.min),
            defaultValue: "Over {{amount}}",
          });
        }
        return t("filters.conversational.suggest.amountUnder", {
          amount: formatAmount(part.max!),
          defaultValue: "Under {{amount}}",
        });
      case "type":
        return part.type === "income"
          ? t("filters.conversational.suggest.income", {
              defaultValue: "Income",
            })
          : t("filters.conversational.suggest.expenses", {
              defaultValue: "Expenses",
            });
      case "limit":
        return part.order === "smallest"
          ? t("filters.conversational.suggest.smallest", {
              count: part.count,
              defaultValue: "Smallest {{count}}",
            })
          : t("filters.conversational.suggest.largest", {
              count: part.count,
              defaultValue: "Largest {{count}}",
            });
      case "accounts":
        return t("filters.conversational.suggest.accountsCount", {
          count: part.count,
          defaultValue: "{{count}} accounts",
        });
      case "entity": {
        const name = part.typed
          ? t("filters.conversational.suggest.typo", {
              name: part.name,
              typed: part.typed,
              defaultValue: "{{name}} (matched “{{typed}}”)",
            })
          : part.name;
        switch (part.entity) {
          case "account":
            return t("filters.conversational.suggest.account", {
              name,
              defaultValue: "Account: {{name}}",
            });
          case "category":
            return t("filters.conversational.suggest.category", {
              name,
              defaultValue: "Category: {{name}}",
            });
          case "subCategory":
            return t("filters.conversational.suggest.subCategory", {
              name,
              defaultValue: "Sub-category: {{name}}",
            });
          default:
            return t("filters.conversational.suggest.vendor", {
              name,
              defaultValue: "Payee: {{name}}",
            });
        }
      }
      case "text":
        return t("filters.conversational.suggest.text", {
          text: part.text,
          defaultValue: 'Text: "{{text}}"',
        });
    }
  };

  // A suggestion that relies on a typo correction goes last, so Enter keeps
  // doing the plain search; exact interpretations are selected first.
  const suggestionLast = remaining.some(
    (item) => item.part.kind === "entity" && item.part.typed,
  );

  const partIcon = (part: InterpretationPart) => {
    const className = "mr-2 h-4 w-4 shrink-0 text-primary";
    switch (part.kind) {
      case "date":
      case "allTime":
        return <Calendar className={className} />;
      case "amount":
        return <Banknote className={className} />;
      case "type":
        return part.type === "income" ? (
          <TrendingUp className={className} />
        ) : (
          <TrendingDown className={className} />
        );
      case "limit":
        return <ArrowUpDown className={className} />;
      case "accounts":
        return <Layers className={className} />;
      case "text":
        return <Search className={className} />;
      case "entity":
        if (part.entity === "account")
          return <CreditCard className={className} />;
        if (part.entity === "vendor") return <Store className={className} />;
        return <Tag className={className} />;
    }
  };

  // Taking one piece applies it and leaves the popover open for the others.
  const accountAlreadyTaken = () =>
    (interpretation?.items ?? []).some(
      (item) =>
        isAccountPart(item.part) && applied.includes(partKey(item.part)),
    );

  const takePiece = (item: InterpretationItem) => {
    onUpdate(item.update, {
      replaceAccounts: isAccountPart(item.part) && !accountAlreadyTaken(),
    });
    setApplied((previous) => [...previous, partKey(item.part)]);
  };

  const takeAllRemaining = () => {
    onUpdate(mergeInterpretationUpdates(remaining), {
      replaceAccounts:
        remaining.some((item) => isAccountPart(item.part)) &&
        !accountAlreadyTaken(),
    });
    setOpen(false);
  };

  // Every understood piece is its own chip, so the user can take just one of
  // them; with several left, "apply all" comes first and is the default. The
  // chips share one row that scrolls sideways, so a long sentence costs one
  // line of the screen instead of one line per piece.
  const suggestionGroup = remaining.length > 0 && (
    <CommandGroup
      forceMount
      className="[&_[cmdk-group-items]]:flex [&_[cmdk-group-items]]:gap-1 [&_[cmdk-group-items]]:overflow-x-auto [&_[cmdk-group-items]]:pb-1"
      // How the picked filters combine, on the heading's own line.
      heading={
        <>
          <span>
            {t("filters.conversational.suggest.heading", {
              defaultValue: "Understood as",
            })}
          </span>
          <span className="font-normal">
            {" · "}
            {t("filters.conversational.suggest.allMustMatch", {
              defaultValue: "all filters must match",
            })}
          </span>
        </>
      }
    >
      {remaining.length > 1 && (
        <CommandItem
          forceMount
          value={"suggest-all-" + input}
          onSelect={takeAllRemaining}
          className="shrink-0 whitespace-nowrap"
        >
          <Sparkles className="mr-2 h-4 w-4 shrink-0 text-primary" />
          <span className="font-medium">
            {t("filters.conversational.suggest.applyAll", {
              count: remaining.length,
              defaultValue: "Apply all {{count}}",
            })}
          </span>
        </CommandItem>
      )}
      {remaining.map((item) => (
        <CommandItem
          key={partKey(item.part)}
          forceMount
          value={`suggest-${partKey(item.part)}-${input}`}
          onSelect={() => takePiece(item)}
          className="shrink-0 whitespace-nowrap"
        >
          {partIcon(item.part)}
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-sm">
            {describePart(item.part)}
          </span>
        </CommandItem>
      ))}
    </CommandGroup>
  );

  const renderRootSuggestions = () => {
    // If input is empty, show types
    if (!input.trim()) {
      return (
        <CommandGroup
          heading={t("filters.conversational.filterType", {
            defaultValue: "Filter type",
          })}
        >
          <CommandItem
            value="category"
            onSelect={() => handleSelectType("CATEGORY")}
          >
            <Tag className="mr-2 h-4 w-4" />
            {t("filters.conversational.category", { defaultValue: "Category" })}
          </CommandItem>
          <CommandItem
            value="account"
            onSelect={() => handleSelectType("ACCOUNT")}
          >
            <CreditCard className="mr-2 h-4 w-4" />
            {t("filters.conversational.account", { defaultValue: "Account" })}
          </CommandItem>
          <CommandItem
            value="vendor"
            onSelect={() => handleSelectType("VENDOR")}
          >
            <Store className="mr-2 h-4 w-4" />
            {t("filters.conversational.vendor", {
              defaultValue: "Payee",
            })}
          </CommandItem>
        </CommandGroup>
      );
    }

    // If input exists, show NLP results + Entity Matches
    return (
      <>
        {!suggestionLast && suggestionGroup}

        {/* Show top entity matches mixed in, or grouped? Command filters for us if we render them. 
                    Lets render a subset of everything if input length > 1 */}

        <CommandGroup
          heading={t("filters.conversational.categories", {
            defaultValue: "Categories",
          })}
        >
          {categories.map((c) => (
            <CommandItem
              key={c.slug}
              value={c.name}
              onSelect={() => handleSelectCategory(c.slug)}
            >
              <Tag className="mr-2 h-4 w-4 opacity-50" />
              {c.name}
            </CommandItem>
          ))}
          {subCategories.map((s) => {
            const label = s.parent
              ? categoryPathLabel(s.parent.name, s.name)
              : s.name;
            return (
              <CommandItem
                key={`sub-${s.parent?.slug}-${s.slug}`}
                value={label}
                onSelect={() =>
                  onUpdate({
                    ...(s.parent && { selectedCategories: [s.parent.slug] }),
                    selectedSubCategories: [s.slug],
                  })
                }
              >
                <Tag className="mr-2 h-4 w-4 opacity-50" />
                {label}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup
          heading={t("filters.conversational.accounts", {
            defaultValue: "Accounts",
          })}
        >
          {accounts.map((a) => (
            <CommandItem
              key={a.slug}
              value={a.name}
              onSelect={() => handleSelectAccount(a.slug)}
            >
              <CreditCard className="mr-2 h-4 w-4 opacity-50" />
              {a.name}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup
          heading={t("filters.conversational.vendors", {
            defaultValue: "Payees",
          })}
        >
          {/* Render all vendors for local filtering */}
          {vendors.map((v) => (
            <CommandItem
              key={v.slug}
              value={v.name}
              onSelect={() => handleSelectVendor(v.slug)}
            >
              <Store className="mr-2 h-4 w-4 opacity-50" />
              {v.name}
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Always offered: cmdk trims item values but not what was typed, so a
            trailing space would otherwise filter this row out. */}
        <CommandGroup
          forceMount
          heading={t("filters.conversational.searchTextHeading", {
            defaultValue: "Search text",
          })}
        >
          <CommandItem
            forceMount
            value={"search-" + input}
            onSelect={() => handleGenericSearch()}
          >
            <Search className="mr-2 h-4 w-4" />
            <span className="min-w-0 break-words">{`“${input}”`}</span>
          </CommandItem>
        </CommandGroup>

        {suggestionLast && suggestionGroup}
      </>
    );
  };

  const renderStepContent = () => {
    // Keep explicit browsing logic if user Selected "Category" specifically
    if (step === "CATEGORY") {
      return (
        <CommandGroup
          heading={t("filters.conversational.allCategories", {
            defaultValue: "All categories",
          })}
        >
          <CommandItem
            value="back"
            onSelect={handleBack}
            className="text-muted-foreground font-medium"
          >
            ← {t("filters.conversational.back", { defaultValue: "Back" })}
          </CommandItem>
          {categories.map((c) => (
            <CommandItem
              key={c.slug}
              value={c.name}
              onSelect={() => handleSelectCategory(c.slug)}
            >
              {c.name}
            </CommandItem>
          ))}
        </CommandGroup>
      );
    }
    if (step === "ACCOUNT") {
      return (
        <CommandGroup
          heading={t("filters.conversational.allAccounts", {
            defaultValue: "All accounts",
          })}
        >
          <CommandItem
            value="back"
            onSelect={handleBack}
            className="text-muted-foreground font-medium"
          >
            ← {t("filters.conversational.back", { defaultValue: "Back" })}
          </CommandItem>
          {accounts.map((a) => (
            <CommandItem
              key={a.slug}
              value={a.name}
              onSelect={() => handleSelectAccount(a.slug)}
            >
              {a.name}
            </CommandItem>
          ))}
        </CommandGroup>
      );
    }
    if (step === "VENDOR") {
      return (
        <CommandGroup
          heading={t("filters.conversational.allVendors", {
            defaultValue: "All payees",
          })}
        >
          <CommandItem
            value="back"
            onSelect={handleBack}
            className="text-muted-foreground font-medium"
          >
            ← {t("filters.conversational.back", { defaultValue: "Back" })}
          </CommandItem>
          {vendors.map((v) => (
            <CommandItem
              key={v.slug}
              value={v.name}
              onSelect={() => handleSelectVendor(v.slug)}
            >
              {v.name}
            </CommandItem>
          ))}
        </CommandGroup>
      );
    }
    return renderRootSuggestions();
  };

  /** The text on the closed box, and its name for screen readers. */
  const closedLabel =
    step === "ROOT"
      ? (placeholder ??
        t("filters.searchBar.placeholder", {
          defaultValue: "Filter transactions...",
        }))
      : t("filters.conversational.filterBy", {
          step: t(`filters.conversational.${step.toLowerCase()}`, {
            defaultValue: step.toLowerCase(),
          }).toLowerCase(),
          defaultValue: `Filter by ${step.toLowerCase()}...`,
        });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {compact && <PopoverAnchor virtualRef={topOfScreen} />}
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          // A combobox is not named by the text inside it.
          aria-label={closedLabel}
          onKeyDown={(event) => {
            // The box is a button. A keyboard user who tabs to it and starts
            // typing used to lose the first letters (they went to the button)
            // and a space opened it mid-word. Open it with what was typed.
            if (
              event.ctrlKey ||
              event.metaKey ||
              event.altKey ||
              event.key.length !== 1 ||
              // A plain space still just opens it.
              (event.key === " " && input === "")
            ) {
              return;
            }
            event.preventDefault();
            setApplied([]);
            setInput((previous) => previous + event.key);
            setOpen(true);
          }}
          data-search-trigger=""
          className={cn(
            "w-full min-w-0 justify-between h-11 text-base text-muted-foreground bg-white/80 dark:bg-background/50 backdrop-blur-md font-normal",
            className,
          )}
        >
          <span className="min-w-0 truncate">{closedLabel}</span>
          <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        onOpenAutoFocus={(event) => {
          // Focus the text box with the caret after what was already typed.
          // The default selects all of it, so the next letter would replace
          // the letters typed on the closed box.
          event.preventDefault();
          const field = searchInputRef.current;
          if (!field) return;
          field.focus({ preventScroll: true });
          const end = field.value.length;
          field.setSelectionRange(end, end);
        }}
      >
        <Command shouldFilter={true}>
          <CommandInput
            ref={searchInputRef}
            placeholder={t("filters.conversational.typePlaceholder", {
              defaultValue:
                "Type to filter (e.g. 'Groceries', 'Next Week', 'Checking')...",
            })}
            onValueChange={(value) => {
              setInput(value);
              setApplied([]);
            }}
            value={input}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !input && step !== "ROOT")
                handleBack();
            }}
          />
          <CommandList>
            {step !== "ROOT" && (
              <CommandEmpty>
                <div
                  className="flex flex-col items-center gap-2 p-2"
                  onClick={() => handleGenericSearch()}
                >
                  <span className="text-muted-foreground">
                    {t("filters.conversational.searchText", {
                      input,
                      defaultValue: `Search text "${input}"`,
                    })}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleGenericSearch()}
                  >
                    {t("filters.conversational.search", {
                      defaultValue: "Search",
                    })}
                  </Button>
                </div>
              </CommandEmpty>
            )}
            {renderStepContent()}
          </CommandList>
          {(input || applied.length > 0) && (
            <div
              className="flex items-center justify-end gap-2 border-t p-2"
              // The list's own Enter handling (which picks a row and cancels
              // the key) sits on the whole panel; without this it also
              // cancelled Enter and Space on Clear and Done.
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.stopPropagation();
                }
              }}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setInput("");
                  setApplied([]);
                }}
              >
                {t("filters.conversational.clear", { defaultValue: "Clear" })}
              </Button>
              <Button size="sm" onClick={() => setOpen(false)}>
                {t("filters.conversational.done", { defaultValue: "Done" })}
              </Button>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
