import {
  lockedBillWords,
  unsavedWords,
  importProgressWords,
} from "./lockedBills";
import { feedbackEmailWords } from "./feedbackEmail";
import { repeatChoicesWords } from "./repeatChoices";
import { paymentInboxWords } from "./paymentInbox";
import { menuGroupWords } from "./menuGroups";
import { exportLocationWords } from "./exportLocation";
import { housekeepingWords } from "./housekeeping";
import { accountOrderWords } from "./accountOrder";
import { a11yNameWords } from "./a11yNames";
import { gaps } from "./gaps";
import {
  upcomingSkipWords,
  deleteSeriesWords,
  budgetPageWords,
  clearWords,
} from "./upcomingSkip";
import { dateShortcutWords } from "./dateShortcuts";
import { accessibility } from "./accessibility";
import { management } from "./management";
import { ledgerEntry } from "./ledgerEntry";
import { shell } from "./shell";
import { feedback } from "./feedback";
import { transactionsTable } from "./transactionsTable";
import { transferRepair } from "./transferRepair";
import { transferEntry } from "./transferEntry";
import { budgets } from "./budgets";
import { scheduledScreens } from "./scheduledScreens";
import { settingsScreen } from "./settingsScreen";
import { dataManagementScreen } from "./dataManagementScreen";
import { backupScreen } from "./backupScreen";
import { csvImportScreen } from "./csvImportScreen";
import { budgetDialogs } from "./budgetDialogs";
import { aiProviderScreens } from "./aiProviderScreens";
import { connectAgent } from "./connectAgent";
import { navigation } from "./navigation";
import { plainLanguage } from "./plainLanguage";
import { helpDrawer } from "./helpDrawer";
import { supportPage } from "./supportPage";
import {
  aiHub,
  aiHubBars,
  aiHubFacts,
  aiHubFlow,
  aiHubLocked,
  aiHubMobile,
  aiHubPoints,
  aiHubReady,
} from "./aiHub";
import { aiPermission } from "./aiPermission";
import { appLock } from "./appLock";
import { backupData } from "./backupData";
import { browserSupport } from "./browserSupport";
import { pullToSync } from "./pullToSync";
import { quickHide } from "./quickHide";
import { attachments } from "./attachments";
import { backupFirst } from "./backupFirst";
import { billScan } from "./billScan";
import { statementImport } from "./statementImport";
import { aiErrors } from "./aiErrors";
import { searchSuggestions } from "./searchSuggestions";
import { homeLanding } from "./homeLanding";
import { syncAndPlatforms } from "./syncAndPlatforms";
import { mergeMissing } from "./merge";
import { safetyBackups } from "./safetyBackups";
import { cardGestures } from "./cardGestures";
import { importOptions } from "./importOptions";
import { accountCsvImport } from "./accountCsvImport";
import { accountBulkEdit } from "./accountBulkEdit";
import { amountEntry } from "./amountEntry";
import { accountLimits } from "./accountLimits";
import { phoneForms } from "./phoneForms";
import { changeHistory } from "./changeHistory";
import { resetSafety } from "./resetSafety";
import { importDuplicates } from "./importDuplicates";
import { transferChoice } from "./transferChoice";
import { consistency } from "./consistency";
import { totalsLabels } from "./totalsLabels";
import { dashboardScope } from "./dashboardScope";
import { chartsReadable } from "./chartsReadable";
import { gridsAndCards } from "./gridsAndCards";
import { phoneFilters } from "./phoneFilters";
import { longLists } from "./longLists";
import { tabletAndWide } from "./tabletAndWide";
import { termsOfUse } from "./termsOfUse";
import { loading } from "./loading";
import type { AreaLanguage, AreaTranslations } from "./types";

/** Every translation module that is merged into the bundled languages. */
export const areaTranslations: AreaTranslations[] = [
  gaps,
  upcomingSkipWords,
  deleteSeriesWords,
  budgetPageWords,
  clearWords,
  dateShortcutWords,
  a11yNameWords,
  accountOrderWords,
  housekeepingWords,
  exportLocationWords,
  menuGroupWords,
  feedbackEmailWords,
  paymentInboxWords,
  lockedBillWords,
  unsavedWords,
  importProgressWords,
  accessibility,
  management,
  ledgerEntry,
  shell,
  feedback,
  transactionsTable,
  transferRepair,
  transferEntry,
  budgets,
  scheduledScreens,
  settingsScreen,
  syncAndPlatforms,
  dataManagementScreen,
  backupScreen,
  csvImportScreen,
  budgetDialogs,
  aiProviderScreens,
  connectAgent,
  navigation,
  plainLanguage,
  helpDrawer,
  supportPage,
  termsOfUse,
  aiHub,
  aiHubFlow,
  aiHubReady,
  aiHubBars,
  aiHubPoints,
  aiHubFacts,
  aiHubLocked,
  aiHubMobile,
  aiPermission,
  appLock,
  backupData,
  browserSupport,
  pullToSync,
  quickHide,
  searchSuggestions,
  homeLanding,
  safetyBackups,
  cardGestures,
  importOptions,
  accountCsvImport,
  accountBulkEdit,
  accountLimits,
  phoneForms,
  amountEntry,
  changeHistory,
  resetSafety,
  importDuplicates,
  transferChoice,
  consistency,
  totalsLabels,
  dashboardScope,
  chartsReadable,
  gridsAndCards,
  phoneFilters,
  longLists,
  tabletAndWide,
  attachments,
  billScan,
  backupFirst,
  statementImport,
  aiErrors,
  loading,
  repeatChoicesWords,
];

/**
 * Adds the area modules to the language bundles. Existing keys win, so an area
 * can never override text that was already reviewed.
 */
export function applyAreaTranslations(
  bundles: Record<string, { translation?: unknown } | undefined>,
) {
  for (const area of areaTranslations) {
    for (const [language, translations] of Object.entries(area) as [
      AreaLanguage,
      NonNullable<AreaTranslations[AreaLanguage]>,
    ][]) {
      const translation = bundles[language]?.translation;
      if (translation && typeof translation === "object") {
        mergeMissing(translation as Record<string, unknown>, translations);
      }
    }
  }
}
