import { PdfPasswordHost } from "@/components/attachments/PdfPasswordHost";
import { DocumentTitle } from "@/components/DocumentTitle";
import { Suspense, lazy, useEffect, useState } from "react";
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Routes,
  Route,
} from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Toaster } from "@/components/ui/sonner";
import { showKeptNotices } from "@/utils/reloadNotice";
import { Toaster as ShadcnToaster } from "@/components/ui/toaster";
import { TransactionsProvider } from "./contexts/TransactionsContext";
import { UserProvider } from "./contexts/UserContext";
import LoadingSpinner from "@/components/feedback/LoadingSpinner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./contexts/ThemeContext";
import { DataProviderProvider } from "./context/DataProviderContext";
import { FilterProvider } from "./contexts/FilterContext";

import { CurrencyProvider } from "./contexts/CurrencyContext";

const queryClient = new QueryClient();

// Lazy load page components. The frame around the in-app pages is one of them:
// the website's homepage does not use it.
const AppShell = lazy(() => import("@/components/AppShell"));
const Index = lazy(() => import("@/pages/Index"));
// The marketing homepage (and its demo videos) only exists on the website.
// The iOS, Android and desktop apps are built with `--mode app`, where this
// is compiled out so the videos never reach the app bundles.
const IS_APP_BUILD = import.meta.env.MODE === "app";
const HomePage = IS_APP_BUILD ? null : lazy(() => import("@/pages/HomePage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const TermsOfUsePage = lazy(() => import("@/pages/TermsOfUsePage"));
const Analytics = lazy(() => import("@/pages/Analytics"));
const CalendarView = lazy(() => import("@/pages/CalendarView"));
const Transactions = lazy(() => import("@/pages/Transactions"));
const ChangeHistoryPage = lazy(() => import("@/pages/ChangeHistoryPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const LanguagePage = lazy(() => import("@/pages/LanguagePage"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Accounts = lazy(() => import("@/pages/Accounts"));
const Vendors = lazy(() => import("@/pages/Vendors"));
const Categories = lazy(() => import("@/pages/Categories"));
const ScheduledTransactions = lazy(
  () => import("@/pages/ScheduledTransactions"),
);
const Budgets = lazy(() => import("@/pages/Budgets"));
const EssentialReports = lazy(() => import("@/pages/reports/EssentialReports"));
const AdvancedReports = lazy(() => import("@/pages/reports/AdvancedReports"));
const Insights = lazy(() => import("@/pages/Insights"));
const LedgerEntryPage = lazy(() => import("@/pages/LedgerEntryPage"));
import { LedgerProvider } from "./contexts/LedgerContext";
const DataManagementPage = lazy(() => import("@/pages/DataManagementPage"));
const CurrenciesPage = lazy(() => import("@/pages/CurrenciesPage"));
const AiHubPage = lazy(() => import("@/pages/AiHubPage"));
const DonationPage = lazy(() => import("@/pages/DonationPage"));
const AcknowledgmentsPage = lazy(() => import("@/pages/AcknowledgmentsPage"));
import { ContinuitySyncManager } from "@/components/ContinuitySyncManager";
import {
  HelpDrawerProvider,
  useHelpDrawer,
} from "./contexts/HelpDrawerContext";
import { AiConsentDialog } from "./components/dialogs/AiConsentDialog";
import { DisplayPreferencesApplier } from "./hooks/useDisplayPreferences";
import { isElectron } from "@/utils/electron";
import { lazyPart } from "@/utils/lazyPart";
import { LockGate } from "@/components/security/LockGate";
import { QuickHideGate } from "@/components/security/QuickHideGate";

// Parts without a page of their own, fetched after the first screen.
const BackupManager = lazyPart(
  () => import("@/components/backup/BackupManager"),
);
const ApiBridge = lazyPart(() => import("@/api/ApiBridge"));
const HelpDrawer = lazyPart<object>(() =>
  import("./components/help/HelpDrawer").then((m) => ({
    default: m.HelpDrawer,
  })),
);

/** Fetches the help drawer the first time it is opened, then keeps it. */
const HelpDrawerWhenOpened = () => {
  const { isOpen } = useHelpDrawer();
  const [wasOpened, setWasOpened] = useState(false);
  if (isOpen && !wasOpened) setWasOpened(true);
  return wasOpened ? (
    <Suspense fallback={null}>
      <HelpDrawer />
    </Suspense>
  ) : null;
};

function App() {
  // Runs after the Toaster below has mounted.
  useEffect(() => showKeptNotices(), []);
  const usesAppShellRouting = isElectron() || Capacitor.isNativePlatform();
  const Router = usesAppShellRouting ? HashRouter : BrowserRouter;

  return (
    <QueryClientProvider client={queryClient}>
      <DataProviderProvider>
        <ThemeProvider>
          <LockGate>
            <QuickHideGate>
              <CurrencyProvider>
                <LedgerProvider>
                  {/* Inside the ledger, so filters are cleared when another ledger opens. */}
                  <FilterProvider>
                    <UserProvider>
                      <TransactionsProvider>
                        <Suspense fallback={null}>
                          <BackupManager />
                          {/* The Local API only exists in the desktop app. */}
                          {isElectron() && <ApiBridge />}
                        </Suspense>
                        <Router>
                          <HelpDrawerProvider>
                            <DocumentTitle />
                            <DisplayPreferencesApplier />
                            <HelpDrawerWhenOpened />
                            <AiConsentDialog />
                            <Suspense fallback={<LoadingSpinner />}>
                              <Routes>
                                <Route
                                  path="/ledgers"
                                  element={<LedgerEntryPage />}
                                />
                                <Route
                                  path="/"
                                  element={
                                    usesAppShellRouting || !HomePage ? (
                                      <Navigate to="/ledgers" replace />
                                    ) : (
                                      <HomePage />
                                    )
                                  }
                                />
                                <Route
                                  path="/privacy"
                                  element={<PrivacyPolicyPage />}
                                />
                                <Route
                                  path="/terms"
                                  element={<TermsOfUsePage />}
                                />
                                <Route path="/" element={<AppShell />}>
                                  <Route path="dashboard" element={<Index />} />
                                  <Route
                                    path="calendar"
                                    element={<CalendarView />}
                                  />
                                  <Route
                                    path="/transactions"
                                    element={<Transactions />}
                                  />
                                  <Route
                                    path="/change-history"
                                    element={<ChangeHistoryPage />}
                                  />
                                  <Route
                                    path="/vendors"
                                    element={<Vendors />}
                                  />
                                  <Route
                                    path="/accounts"
                                    element={<Accounts />}
                                  />
                                  <Route
                                    path="/categories"
                                    element={<Categories />}
                                  />
                                  <Route
                                    path="/scheduled"
                                    element={<ScheduledTransactions />}
                                  />
                                  <Route
                                    path="/budgets"
                                    element={<Budgets />}
                                  />
                                  <Route
                                    path="/analytics"
                                    element={<Analytics />}
                                  />
                                  <Route
                                    path="/reports/essential"
                                    element={<EssentialReports />}
                                  />
                                  <Route
                                    path="/reports/advanced"
                                    element={<AdvancedReports />}
                                  />
                                  <Route
                                    path="/insights"
                                    element={<Insights />}
                                  />
                                  <Route
                                    path="/settings"
                                    element={<SettingsPage />}
                                  />
                                  <Route
                                    path="/connect-agent"
                                    element={<AiHubPage focus="agents" />}
                                  />
                                  <Route
                                    path="/language"
                                    element={<LanguagePage />}
                                  />
                                  {/* "Your data" joined Backup as one page. */}
                                  <Route
                                    path="/data-management"
                                    element={
                                      <Navigate
                                        to="/backup?tab=manual"
                                        replace
                                      />
                                    }
                                  />
                                  <Route
                                    path="/backup"
                                    element={<DataManagementPage />}
                                  />
                                  <Route
                                    path="/currencies"
                                    element={<CurrenciesPage />}
                                  />
                                  <Route
                                    path="/ai-providers"
                                    element={<AiHubPage />}
                                  />
                                  {!Capacitor.isNativePlatform() && (
                                    <Route
                                      path="/donate"
                                      element={<DonationPage />}
                                    />
                                  )}
                                  <Route
                                    path="/acknowledgments"
                                    element={<AcknowledgmentsPage />}
                                  />

                                  <Route path="*" element={<NotFound />} />
                                </Route>
                              </Routes>
                            </Suspense>
                            <ShadcnToaster />
                          </HelpDrawerProvider>
                        </Router>
                        <ContinuitySyncManager />
                      </TransactionsProvider>
                    </UserProvider>
                  </FilterProvider>
                </LedgerProvider>
              </CurrencyProvider>
            </QuickHideGate>
          </LockGate>
        </ThemeProvider>
      </DataProviderProvider>
      <Toaster />
      <PdfPasswordHost />
    </QueryClientProvider>
  );
}

export default App;
