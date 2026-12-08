import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { settingsTabItems } from "@/constants/ledgerFreeRoutes";
import { isNavItemActive } from "./navConfig";
import { cn } from "@/lib/utils";

/**
 * The bar of app-wide settings pages (Settings, AI & Agents, Language,
 * Currencies, Backup). One component for both frames, so it looks and behaves
 * the same with or without a ledger open: the slim frame with no ledger, and
 * the top of each of these pages when a ledger is open. Items come from
 * `navConfig.ts`; `isNavItemActive` decides the selected tab.
 *
 * On a phone the tabs are one row that scrolls sideways (two wrapped rows
 * cost 78px, one is 50px), with the selected tab scrolled into view. The row has 8px above and below the
 * tabs because a scrolling row also clips: that is where each tab's 48px tap
 * area (`touch-target`) lives. At
 * Large and Larger text they wrap instead, so every tab stays visible.
 */
export const AppSettingsTabs = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navRef = React.useRef<HTMLElement>(null);

  // Show the selected tab when the row scrolls (a phone). Scrolls the row
  // itself, never the page.
  React.useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft =
      current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label={t("appSettings.navLabel", {
        defaultValue: "App settings",
      })}
      className={cn(
        "flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-input bg-muted/60 px-1 py-2 [scrollbar-width:none] sm:py-1 sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden",
        "[html[data-text-size='large']_&]:flex-wrap [html[data-text-size='large']_&]:overflow-visible [html[data-text-size='larger']_&]:flex-wrap [html[data-text-size='larger']_&]:overflow-visible",
        className,
      )}
    >
      {settingsTabItems().map((item) => {
        const active = isNavItemActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.id}
            to={item.to!}
            aria-current={active ? "page" : undefined}
            className={cn(
              "touch-target inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-foreground hover:bg-background",
            )}
          >
            <Icon className="hidden h-4 w-4 sm:block" aria-hidden />
            {t(item.labelKey, { defaultValue: item.defaultLabel })}
          </Link>
        );
      })}
    </nav>
  );
};
