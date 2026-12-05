import * as React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  HelpCircle,
  Home,
  MessageSquarePlus,
  Monitor,
  MoreHorizontal,
  Moon,
  Repeat,
  Sun,
} from "lucide-react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FeedbackLauncher } from "@/components/feedback/FeedbackLauncher";
import { useHelpDrawer } from "@/contexts/HelpDrawerContext";
import {
  HEADER_MORE_ITEM_IDS,
  findNavItem,
  type NavItem,
} from "@/components/navigation/navConfig";
import { isAppBuild } from "@/utils/appBuild";
import { cn } from "@/lib/utils";

/** The round look every header button shares. */
export const headerButtonClassName =
  "h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input";

const pageItems = HEADER_MORE_ITEM_IDS.map(findNavItem).filter(
  (item): item is NavItem => Boolean(item?.to),
);

interface HeaderMoreMenuProps {
  /**
   * "desktop" has Home and the theme switch as their own header buttons and
   * lists Help here. "phone" has no room for them, so the menu carries Home
   * and the theme choice too (the header keeps its own Help button).
   */
  variant: "desktop" | "phone";
  /** Name of the open ledger, shown at the top of the phone menu. */
  displayName?: string;
  /** Leaves the open ledger for the ledger list. */
  switchLedger: () => void;
  /** The saved choice: light, dark or system (follow the phone). */
  theme?: string;
  setTheme?: (theme: string) => void;
  /** The homepage embeds the app in a picture; nothing there may navigate. */
  isHomepageMobilePreview?: boolean;
}

/**
 * The one "More" menu for the app header: Settings, Language, Help, Feedback
 * and Switch ledger. It replaces the old row of header icons on desktop and
 * the old "…" menu on phones. Pages come from navConfig; the actions
 * (Home, Help, Feedback, Switch ledger) are not pages, so they live here.
 */
export const HeaderMoreMenu = ({
  variant,
  displayName,
  switchLedger,
  theme,
  setTheme,
  isHomepageMobilePreview = false,
}: HeaderMoreMenuProps) => {
  const { t } = useTranslation();
  const { openHelp } = useHelpDrawer();
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  // Help and feedback open from a menu item, which is gone once the menu
  // closes. Park focus on the More button first, so closing them (Escape
  // included) puts a keyboard user back where they started.
  const openFromMenu = (open: () => void) => {
    triggerRef.current?.focus();
    open();
  };
  const isPhone = variant === "phone";
  // In the apps Home would open the ledger list, the same place as Switch
  // ledger, so the apps keep only Switch ledger.
  const showHome = isPhone && !isAppBuild();

  const itemClassName = isPhone
    ? "min-h-14 rounded-xl px-4 py-3 text-[1.05rem] font-medium text-foreground gap-3"
    : "min-h-10 gap-3 px-3 py-2";
  const iconClassName = isPhone ? "h-5 w-5" : "h-4 w-4";

  const themeChoices = [
    {
      value: "light",
      label: t("nav.themeMenu.light", { defaultValue: "Light" }),
      Icon: Sun,
    },
    {
      value: "system",
      label: t("nav.themeMenu.auto", { defaultValue: "Auto" }),
      Icon: Monitor,
    },
    {
      value: "dark",
      label: t("nav.themeMenu.dark", { defaultValue: "Dark" }),
      Icon: Moon,
    },
  ];

  const moreLabel = t("ledgerEntry.moreActions", {
    defaultValue: "More actions",
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            variant="ghost"
            size="icon"
            className={headerButtonClassName}
            aria-label={moreLabel}
          >
            <MoreHorizontal
              className="h-5 w-5 text-slate-600 dark:text-gray-300"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={isPhone ? 10 : 8}
          className={
            isPhone
              ? "w-[min(100vw-1.5rem,20rem)] rounded-2xl p-2 shadow-xl"
              : "w-60 p-1.5"
          }
        >
          {isPhone && displayName && (
            <>
              <div className="rounded-xl px-3 py-3">
                <p className="truncate text-lg font-semibold text-foreground">
                  {displayName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("ledgerEntry.quickActions", {
                    defaultValue: "Quick actions",
                  })}
                </p>
              </div>
              <DropdownMenuSeparator className="mx-1" />
            </>
          )}
          {showHome &&
            (isHomepageMobilePreview ? (
              <DropdownMenuItem disabled className={itemClassName}>
                <Home className={iconClassName} aria-hidden="true" />
                {t("home.actions.home", { defaultValue: "Home" })}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem asChild className={itemClassName}>
                <Link to="/">
                  <Home className={iconClassName} aria-hidden="true" />
                  {t("home.actions.home", { defaultValue: "Home" })}
                </Link>
              </DropdownMenuItem>
            ))}
          {pageItems.map(({ id, to, icon: Icon, labelKey, defaultLabel }) => (
            <DropdownMenuItem
              key={id}
              asChild
              className={itemClassName}
              disabled={isHomepageMobilePreview}
            >
              <Link to={to!}>
                <Icon className={iconClassName} aria-hidden="true" />
                {t(labelKey, { defaultValue: defaultLabel })}
              </Link>
            </DropdownMenuItem>
          ))}
          {!isPhone && (
            <DropdownMenuItem
              className={itemClassName}
              onSelect={() => openFromMenu(() => openHelp())}
            >
              <HelpCircle className={iconClassName} aria-hidden="true" />
              {t("helpDrawer.open", { defaultValue: "Help" })}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className={itemClassName}
            onSelect={() => openFromMenu(() => setFeedbackOpen(true))}
          >
            <MessageSquarePlus className={iconClassName} aria-hidden="true" />
            {t("feedback.give", { defaultValue: "Give feedback" })}
          </DropdownMenuItem>
          {isPhone && setTheme && (
            <>
              <DropdownMenuSeparator className="mx-1" />
              <div className="px-2 py-2">
                <p className="px-2 pb-2 text-[1.05rem] font-medium text-foreground">
                  {t("nav.themeMenu.title", { defaultValue: "Theme" })}
                </p>
                {/*
                 * Radix radio items, not plain buttons, so the choices join the
                 * menu's arrow-key navigation (Tab is trapped inside the menu).
                 * Choosing one keeps the menu open.
                 */}
                <DropdownMenuPrimitive.RadioGroup
                  value={theme ?? "system"}
                  onValueChange={setTheme}
                  aria-label={t("nav.themeMenu.title", {
                    defaultValue: "Theme",
                  })}
                  className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
                >
                  {themeChoices.map(({ value, label, Icon }) => (
                    <DropdownMenuPrimitive.RadioItem
                      key={value}
                      value={value}
                      onSelect={(event) => event.preventDefault()}
                      className={cn(
                        "flex min-h-11 cursor-default select-none flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring data-[highlighted]:ring-2 data-[highlighted]:ring-ring",
                        "data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
                        "data-[state=unchecked]:text-foreground data-[state=unchecked]:hover:bg-background/60",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </DropdownMenuPrimitive.RadioItem>
                  ))}
                </DropdownMenuPrimitive.RadioGroup>
              </div>
            </>
          )}
          {!isHomepageMobilePreview && (
            <>
              <DropdownMenuSeparator className="mx-1" />
              <DropdownMenuItem
                className={itemClassName}
                onSelect={switchLedger}
              >
                <Repeat className={iconClassName} aria-hidden="true" />
                {t("nav.switchLedger", { defaultValue: "Switch ledger" })}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <FeedbackLauncher open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
};
