import {
  findNavItem,
  isNavItemActive,
  type NavItem,
  type NavItemId,
} from "@/components/navigation/navConfig";

/**
 * The pages that are not about one ledger, so they open even when none is.
 * They are the tabs of the settings bar. Labels, icons, routes and the
 * "which tab is selected" rule come from `navConfig.ts`, like every other
 * menu; this file only says which of its items belong in the bar.
 */
export const SETTINGS_TAB_IDS: NavItemId[] = [
  "settings",
  "aiAssistant",
  "language",
  "currencies",
  "backup",
];

export const settingsTabItems = (): NavItem[] =>
  SETTINGS_TAB_IDS.map((id) => findNavItem(id)).filter(
    (item): item is NavItem => Boolean(item),
  );

/** Reachable from the pages above, so they must not bounce to the ledger list. */
const OTHER_LEDGER_FREE_PATHS = [
  "/acknowledgments",
  "/donate",
  // The old "Your data" address; it only redirects to Backup & data.
  "/data-management",
];

/** True on a page that is one of the settings tabs. */
export const isSettingsTabPath = (pathname: string) =>
  settingsTabItems().some((item) => isNavItemActive(item, pathname));

export const isLedgerFreePath = (pathname: string) =>
  OTHER_LEDGER_FREE_PATHS.includes(pathname) || isSettingsTabPath(pathname);
