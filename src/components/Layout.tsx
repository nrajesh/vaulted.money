import { QuickHideButton } from "@/components/security/QuickHideButton";
import * as React from "react";
import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";
import { useScrollToTopOnNavigate } from "@/hooks/useScrollToTopOnNavigate";
import logoMarkDark from "@/assets/logo-mark-dark.svg";
import logoMarkLight from "@/assets/logo-mark-light.svg";
import {
  Building2,
  Globe,
  Home,
  Baby,
  Wallet,
  Landmark,
  ChevronDown,
  Moon,
  Sun,
  Plus,
  Pin,
  PinOff,
  HelpCircle,
  Repeat,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getElectronAPI } from "@/utils/electron";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import AddEditTransactionDialog from "@/components/dialogs/LazyAddEditTransactionDialog";
import { useLedger } from "@/contexts/LedgerContext";
import { useHelpDrawer } from "@/contexts/HelpDrawerContext";
import { useDefaultAccountSelection } from "@/hooks/useDefaultAccountSelection";
import { GlobalProgressDialog } from "@/components/dialogs/GlobalProgressDialog";
import { useTranslation } from "react-i18next";
import SiteFooter from "@/components/SiteFooter";
import { useTwoFingerSelect } from "@/hooks/useTwoFingerSelect";
import { AppActionsListener } from "@/components/AppActionsListener";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { AppSidebarNav } from "@/components/navigation/AppSidebarNav";
import { AppSettingsTabs } from "@/components/navigation/AppSettingsTabs";
import {
  HeaderMoreMenu,
  headerButtonClassName,
} from "@/components/navigation/HeaderMoreMenu";
import { ThemeChoice } from "@/components/navigation/ThemeChoice";
import { showsAddButton } from "@/components/navigation/navConfig";
import { isAppBuild } from "@/utils/appBuild";
import { isSettingsTabPath } from "@/constants/ledgerFreeRoutes";
import BrandLockup from "@/components/BrandLockup";
import { HeaderTitle } from "@/components/navigation/HeaderTitle";
import { isMobileViewport, useIsMobile } from "@/hooks/use-mobile";

const PinTrigger = () => {
  const { state, toggleSidebar } = useSidebar();
  const { t } = useTranslation();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={(e) => {
        e.stopPropagation();
        toggleSidebar();
      }}
      className="hidden md:flex group-data-[collapsible=icon]:hidden"
      aria-label={
        state === "collapsed"
          ? t("nav.sidebar.pin", { defaultValue: "Keep menu open" })
          : t("nav.sidebar.unpin", { defaultValue: "Collapse menu" })
      }
    >
      {state === "collapsed" ? (
        <Pin className="size-4" />
      ) : (
        <PinOff className="size-4" />
      )}
    </Button>
  );
};

/**
 * Auto-closes the mobile sidebar when the route changes.
 * Must be rendered inside SidebarProvider.
 */
const MobileSidebarCloser = () => {
  const location = useLocation();
  const { setOpenMobile } = useSidebar();

  React.useEffect(() => {
    if (isMobileViewport()) {
      // Use a small timeout to ensure navigation transition doesn't interfere with state update
      const timer = setTimeout(() => {
        setOpenMobile(false);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, setOpenMobile]);

  return null;
};

type SidebarLedgerFooterProps = {
  activeLedgerId?: string;
  avatarFallback: React.ReactNode;
  displayEmail: string;
  displayName: string;
  ledgers: Array<{
    id: string;
    name: string;
    short_name?: string;
  }>;
  logout: () => void;
  switchLedger: (ledgerId: string) => Promise<void>;
  /** The saved theme choice, for the phone sheet's theme buttons. */
  theme?: string;
  setTheme: (theme: string) => void;
  t: ReturnType<typeof useTranslation>["t"];
};

const SidebarLedgerFooter = ({
  activeLedgerId,
  avatarFallback,
  displayEmail,
  displayName,
  ledgers,
  logout,
  switchLedger,
  theme,
  setTheme,
  t,
}: SidebarLedgerFooterProps) => {
  const { isMobile, setOpenMobile } = useSidebar();
  const [mobileLedgersOpen, setMobileLedgersOpen] = React.useState(false);

  const handleSwitchLedger = async (ledgerId: string) => {
    await switchLedger(ledgerId);
    setMobileLedgersOpen(false);
    setOpenMobile(false);
  };

  const handleLogout = () => {
    setMobileLedgersOpen(false);
    setOpenMobile(false);
    logout();
  };

  if (isMobile) {
    return (
      <div className="border-t border-sidebar-border/70 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <Collapsible
          open={mobileLedgersOpen}
          onOpenChange={setMobileLedgersOpen}
        >
          <div className="rounded-2xl border border-sidebar-border/70 bg-sidebar-accent/30 p-2">
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                className="h-auto w-full justify-start gap-3 rounded-xl px-3 py-3 text-left hover:bg-sidebar-accent/80"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sidebar-accent text-sidebar-accent-foreground">
                  {avatarFallback}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">
                    {displayName}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {displayEmail}
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-muted-foreground transition-transform",
                    mobileLedgersOpen && "rotate-180",
                  )}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-1 px-1 pb-1 pt-2">
              <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t("layout.nav.myLedgers", { defaultValue: "My ledgers" })}
              </p>
              {ledgers.map((ledger) => (
                <Button
                  key={ledger.id}
                  variant={activeLedgerId === ledger.id ? "secondary" : "ghost"}
                  className="h-auto w-full justify-start gap-3 rounded-xl px-3 py-3 text-left"
                  onClick={() => void handleSwitchLedger(ledger.id)}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center text-sm",
                      activeLedgerId === ledger.id
                        ? "opacity-100"
                        : "opacity-30",
                    )}
                  >
                    ✓
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">
                      {ledger.name}
                    </span>
                    {ledger.short_name && (
                      <span className="block truncate text-sm text-muted-foreground">
                        {ledger.short_name}
                      </span>
                    )}
                  </span>
                </Button>
              ))}
            </CollapsibleContent>
          </div>
        </Collapsible>

        {/* The theme choice: the header's More menu has one too, but a
            phone user opens this sheet from the tab bar's More. */}
        <div className="mt-3">
          <p className="px-1 pb-1 text-sm font-medium text-foreground">
            {t("nav.themeMenu.title", { defaultValue: "Theme" })}
          </p>
          <ThemeChoice theme={theme} setTheme={setTheme} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            asChild
            variant="outline"
            className="h-auto min-h-11 whitespace-normal rounded-xl border-sidebar-border/70 bg-transparent py-2 text-sm"
          >
            <Link to="/settings" onClick={() => setOpenMobile(false)}>
              <Settings className="h-4 w-4" />
              {t("layout.nav.settings", { defaultValue: "Settings" })}
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-auto min-h-11 whitespace-normal rounded-xl border-sidebar-border/70 bg-transparent py-2 text-sm"
            onClick={handleLogout}
          >
            <Repeat className="h-4 w-4" />
            {t("nav.switchLedger", { defaultValue: "Switch ledger" })}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto w-full justify-start gap-2 p-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg text-primary">
            {avatarFallback}
          </div>
          <div className="text-left flex-1 truncate group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-medium truncate">{displayName}</p>
            <p className="text-xs text-muted-foreground truncate">
              {displayEmail}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground opacity-50 group-data-[collapsible=icon]:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel>
          {t("layout.nav.myLedgers", { defaultValue: "My ledgers" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {ledgers.map((ledger) => (
            <DropdownMenuItem
              key={ledger.id}
              onClick={() => switchLedger(ledger.id)}
            >
              <span
                className={cn(
                  "mr-2 flex h-4 w-4 items-center justify-center",
                  activeLedgerId === ledger.id ? "opacity-100" : "opacity-0",
                )}
              >
                ✓
              </span>
              <span>{ledger.name}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link to="/settings">
            {t("layout.nav.settings", { defaultValue: "Settings" })}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logout}>
          {t("nav.switchLedger", { defaultValue: "Switch ledger" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/**
 * Connecting an agent needs the desktop Local API, so entry points only show
 * when the Electron bridge exposes it (same guard as useLocalApi).
 */
const hasAgentBridge = () =>
  typeof getElectronAPI()?.getApiConfig === "function";

const Layout = () => {
  const { t } = useTranslation();
  const { theme, setTheme, resolvedTheme } = useTheme();
  // const { user, userProfile, isLoadingUser } = useUser();
  const { activeLedger, ledgers, switchLedger, logout, isLoading } =
    useLedger();
  const isMobile = useIsMobile();
  useTwoFingerSelect();
  const location = useLocation();
  const navigate = useNavigate();
  const isHomepageMobilePreview =
    new URLSearchParams(location.search).get("preview") === "homepage-mobile" ||
    (typeof window !== "undefined" && window.self !== window.top);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);
  // The floating add button only where adding is the main task.
  const addButtonShown = showsAddButton(location.pathname);
  const footerShown = !isHomepageMobilePreview && !isAppBuild();
  const { openHelp } = useHelpDrawer();
  const mainScrollRef = React.useRef<HTMLElement>(null);
  useScrollToTopOnNavigate(mainScrollRef);

  React.useEffect(() => {
    if (!isLoading && !activeLedger) {
      navigate("/ledgers");
    }
  }, [isLoading, activeLedger, navigate]);

  React.useEffect(() => {
    if (isHomepageMobilePreview) {
      document.documentElement.classList.add("homepage-mobile-preview");
      // Safety net: never let the embedded preview drift sideways.
      const resetHorizontalScroll = () => {
        if (window.scrollX !== 0) window.scrollTo(0, window.scrollY);
      };
      window.addEventListener("scroll", resetHorizontalScroll);
      return () => {
        window.removeEventListener("scroll", resetHorizontalScroll);
        document.documentElement.classList.remove("homepage-mobile-preview");
      };
    }
  }, [isHomepageMobilePreview]);

  // Initialize default account selection globally
  useDefaultAccountSelection();

  const displayName = activeLedger?.name || "Select Ledger";
  const displayEmail = activeLedger?.short_name || "Budget";
  // const displayAvatar = null; // Removed
  const avatarFallback = activeLedger?.icon ? (
    activeLedger.icon === "home" ? (
      <Home className="h-4 w-4" />
    ) : activeLedger.icon === "globe" ? (
      <Globe className="h-4 w-4" />
    ) : activeLedger.icon === "baby" ? (
      <Baby className="h-4 w-4" />
    ) : activeLedger.icon === "wallet" ? (
      <Wallet className="h-4 w-4" />
    ) : activeLedger.icon === "landmark" ? (
      <Landmark className="h-4 w-4" />
    ) : (
      <Building2 className="h-4 w-4" />
    )
  ) : (
    activeLedger?.name?.substring(0, 2).toUpperCase() || "LG"
  );

  return (
    <SidebarProvider
      className={cn(
        "min-h-screen",
        isHomepageMobilePreview && "h-screen overflow-hidden",
      )}
    >
      <a
        href="#main-content"
        onClick={(event) => {
          // A plain "#" link would fight the router (the apps use hash routes).
          event.preventDefault();
          mainScrollRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-[calc(0.75rem+var(--safe-area-left))] focus:top-3 focus:z-[100] focus:rounded-md focus:border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {t("a11y.skipToContent", { defaultValue: "Skip to main content" })}
      </a>
      <MobileSidebarCloser />
      <Sidebar
        collapsible="icon"
        mobileTitle={t("nav.menuTitle", { defaultValue: "Menu" })}
      >
        <SidebarHeader className="pt-[env(safe-area-inset-top)]">
          <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:justify-center">
            <BrandLockup
              size={isMobile ? "mobile" : "sidebar"}
              className="group-data-[collapsible=icon]:gap-0"
              iconWrapperClassName={cn(
                "group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8",
                isHomepageMobilePreview && "h-14 w-14",
              )}
              imageClassName="scale-[1.35] group-data-[collapsible=icon]:scale-[2.35]"
              nameClassName="group-data-[collapsible=icon]:hidden"
            />
            <PinTrigger />
            <SidebarTrigger className="flex h-11 w-11 md:hidden" />
          </div>
        </SidebarHeader>
        <SidebarContent className="p-0">
          <AppSidebarNav
            env={{
              isNative: Capacitor.isNativePlatform(),
              hasDesktopBridge: hasAgentBridge(),
            }}
          />
        </SidebarContent>
        <SidebarFooter>
          <SidebarLedgerFooter
            activeLedgerId={activeLedger?.id}
            avatarFallback={avatarFallback}
            displayEmail={displayEmail}
            displayName={displayName}
            ledgers={ledgers}
            logout={logout}
            switchLedger={switchLedger}
            theme={theme}
            setTheme={setTheme}
            t={t}
          />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset
        className={cn(
          "flex flex-col bg-background",
          isHomepageMobilePreview && "h-screen overflow-hidden",
        )}
      >
        <header className="fixed inset-x-0 top-0 z-40 flex h-[calc(4rem+env(safe-area-inset-top))] items-center justify-between border-b bg-background pl-[calc(16px+var(--safe-area-left))] pr-[calc(16px+var(--safe-area-right))] pt-[env(safe-area-inset-top)] sm:pl-[calc(1.5rem+var(--safe-area-left))] sm:pr-[calc(1.5rem+var(--safe-area-right))] md:sticky md:top-0 md:px-6">
          {/* On phones the round icon buttons keep a fixed 40px size (48px
              tap area) instead of growing with the text-size setting, so the
              name beside them has room at Large and Larger text. */}
          <div className="flex min-w-0 items-center gap-[12px] md:gap-3">
            <SidebarTrigger
              aria-label={t("nav.openMenu", { defaultValue: "Open menu" })}
              className="aspect-square h-[40px] w-[40px] shrink-0 rounded-full border border-gray-200 bg-white/80 shadow-sm backdrop-blur hover:bg-white dark:border-input dark:bg-gray-800/80 dark:hover:bg-gray-700 md:hidden"
            >
              {/* A tightly cropped vector mark, so it stays sharp at any
                  screen density (the PNG looked soft on phones). */}
              <img
                src={resolvedTheme === "dark" ? logoMarkDark : logoMarkLight}
                alt=""
                className="aspect-square h-[28px] w-[28px] shrink-0 object-contain"
              />
            </SidebarTrigger>
            <div className="min-w-0 md:hidden">
              <HeaderTitle pathname={location.pathname}>
                <p className="app-gradient-title block truncate text-[min(1.25rem,4.6vw)] font-black leading-none tracking-normal">
                  Vaulted Money
                </p>
              </HeaderTitle>
              <p className="truncate text-xs text-muted-foreground">
                {displayName}
              </p>
            </div>
          </div>
          {/*
           * Desktop and tablet: Home, (Hide the app), the theme switch, then
           * the More menu. Everything else lives in More, so the header stays
           * short. In the apps Home would open the ledger list, which is what
           * "Switch ledger" in More does, so the apps leave Home out.
           */}
          <div className="hidden items-center gap-2 sm:gap-4 md:flex">
            {!isAppBuild() &&
              (isHomepageMobilePreview ? (
                <Button
                  type="button"
                  disabled
                  variant="ghost"
                  size="icon"
                  className={headerButtonClassName}
                >
                  <Home className="h-5 w-5 text-slate-600 dark:text-gray-300" />
                  <span className="sr-only">
                    {t("home.actions.home", { defaultValue: "Home" })}
                  </span>
                </Button>
              ) : (
                <Button
                  asChild
                  variant="ghost"
                  size="icon"
                  className={headerButtonClassName}
                >
                  <Link
                    to="/"
                    aria-label={t("home.actions.home", {
                      defaultValue: "Home",
                    })}
                  >
                    <Home className="h-5 w-5 text-slate-600 dark:text-gray-300" />
                  </Link>
                </Button>
              ))}
            <QuickHideButton className={headerButtonClassName} />
            <Button
              variant="ghost"
              size="icon"
              className={headerButtonClassName}
              onClick={() =>
                setTheme(resolvedTheme === "light" ? "dark" : "light")
              }
              aria-label={t("layout.toggleTheme", {
                defaultValue: "Toggle theme",
              })}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5 text-slate-600" />
              )}
            </Button>
            <HeaderMoreMenu
              variant="desktop"
              switchLedger={logout}
              isHomepageMobilePreview={isHomepageMobilePreview}
            />
          </div>
          {/* Round icon buttons must not be squeezed into ovals at large text sizes. */}
          <div className="flex shrink-0 items-center gap-[8px] md:hidden [&_button]:h-[40px] [&_button]:w-[40px] [&_button_svg]:h-[20px] [&_button_svg]:w-[20px]">
            <QuickHideButton
              className={cn("shrink-0", headerButtonClassName)}
            />
            {/* Help is one tap away; Language and Feedback are in More. */}
            <Button
              variant="ghost"
              size="icon"
              className={cn("shrink-0", headerButtonClassName)}
              onClick={() => openHelp()}
              aria-label={t("helpDrawer.open", { defaultValue: "Help" })}
              aria-haspopup="dialog"
            >
              <HelpCircle className="h-5 w-5 text-slate-600 dark:text-gray-300" />
            </Button>
            <HeaderMoreMenu
              variant="phone"
              displayName={displayName}
              switchLedger={logout}
              theme={theme}
              setTheme={setTheme}
              isHomepageMobilePreview={isHomepageMobilePreview}
            />
          </div>
        </header>
        <main
          ref={mainScrollRef}
          id="main-content"
          tabIndex={-1}
          className={cn(
            "flex-1 min-w-0 focus:outline-none overflow-x-clip bg-background pt-[calc(4rem+env(safe-area-inset-top))] md:pt-0",
            // Room under the content equal to the add button's height plus
            // its gap, so the button never covers the last card or column.
            addButtonShown
              ? "pb-16 sm:pb-[4.5rem] md:pb-20"
              : cn("pb-6", footerShown && "md:pb-0"),
            isHomepageMobilePreview && "h-full overflow-y-auto overscroll-none",
          )}
        >
          {isSettingsTabPath(location.pathname) && (
            <div className="px-3 pt-3 sm:px-6 sm:pt-6">
              <AppSettingsTabs />
            </div>
          )}
          <Outlet />
          <AppActionsListener />
        </main>
        {/* The website keeps its footer at desktop width. Phones and the apps
            have none: its badges and links are in Settings, under About. */}
        {footerShown && (
          <div className="hidden shrink-0 md:block">
            <SiteFooter legalInDialog />
          </div>
        )}
        {!isHomepageMobilePreview && (
          <>
            <MobileBottomNav />
            {/* Keeps the footer clear of the fixed tab bar on phones. */}
            <div
              aria-hidden="true"
              className="h-[calc(3.5rem+env(safe-area-inset-bottom))] md:hidden"
            />
          </>
        )}
        {addButtonShown && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                data-add-button=""
                onClick={() => setIsAddDialogOpen(true)}
                className={cn(
                  "fixed right-[calc(1rem+var(--safe-area-right))] z-50 h-12 w-12 rounded-full px-0 shadow-lg bg-indigo-600 hover:bg-indigo-700 text-white sm:right-[calc(1.5rem+var(--safe-area-right))] sm:h-14 sm:w-14 md:bottom-6",
                  // Clear the tab bar on phones; the homepage preview has none.
                  isHomepageMobilePreview
                    ? "bottom-[calc(1rem+env(safe-area-inset-bottom))]"
                    : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]",
                )}
                aria-label={t("layout.addTransaction", {
                  defaultValue: "Add transaction",
                })}
              >
                <Plus className="h-6 w-6" />
                <span className="sr-only">
                  {t("layout.addTransaction", {
                    defaultValue: "Add transaction",
                  })}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              {t("layout.addTransaction", { defaultValue: "Add transaction" })}
            </TooltipContent>
          </Tooltip>
        )}
        <AddEditTransactionDialog
          isOpen={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
        />
        <GlobalProgressDialog />
      </SidebarInset>
    </SidebarProvider>
  );
};

export default Layout;
