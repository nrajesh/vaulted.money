import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { settingsTabItems } from "@/constants/ledgerFreeRoutes";
import { isNavItemActive } from "./navConfig";
import { cn } from "@/lib/utils";

/**
 * The bar of app-wide settings pages (Settings, AI & agents, Language,
 * Currencies, Backup). One component for both frames, so it looks and behaves
 * the same with or without a ledger open: the slim frame with no ledger, and
 * the top of each of these pages when a ledger is open. Items come from
 * `navConfig.ts`; `isNavItemActive` decides the selected tab.
 */
export const AppSettingsTabs = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <nav
      aria-label={t("appSettings.navLabel", {
        defaultValue: "App settings",
      })}
      className={cn(
        "flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-input bg-muted/60 p-1",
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
              "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
