import { useState, useRef, useEffect } from "react";
import { FeatureHint } from "@/components/help/FeatureHint";
import { Link, useSearchParams } from "react-router-dom";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { useLedger } from "@/contexts/LedgerContext";
import { useTransactions } from "@/contexts/TransactionsContext";
import { useHelpDrawer } from "@/contexts/HelpDrawerContext";
import { GlobalProgressDialog } from "@/components/dialogs/GlobalProgressDialog";
import { ThemedCard, ThemedCardContent } from "@/components/ThemedCard";
import {
  Building2,
  Home,
  Globe,
  Baby,
  Wallet,
  Landmark,
  Plus,
  Upload,
  RotateCcw,
  FileText,
  Moon,
  Sun,
  ChevronRight,
  HelpCircle,
  MoreHorizontal,
  Pencil,
  X,
  Settings,
} from "lucide-react";
import { ImportConfig, MAPPABLE_CSV_HEADERS } from "@/utils/csvUtils";
import { ManageLedgerDialog } from "@/components/dialogs/ManageLedgerDialog";
import CSVMappingDialog from "@/components/transactions/CSVMappingDialog";
import { csvTransactions, writeCsvImport } from "@/utils/csvImport";
import { useDuplicateImportCheck } from "@/hooks/useDuplicateImportCheck";
import { continuitySync } from "@/utils/continuitySync";
import { tidyUpMessage } from "@/utils/tidyUpMessage";
import { formatDisplayDate } from "@/utils/dateFormat";
import { useDataProvider } from "@/context/DataProviderContext";
import { withSafetyBackup } from "@/utils/safetyBackup";
import { recordChanges } from "@/utils/changeHistory";
import { useSafetyBackupWarning } from "@/hooks/useSafetyBackupWarning";
import { useBackupBeforeReplace } from "@/hooks/useBackupBeforeReplace";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { showSuccess, showError } from "@/utils/toast";
import { useBackupImport } from "@/hooks/useBackupImport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import RestoreAfterReset from "@/components/backup/RestoreAfterReset";
import EraseAllDataDialog from "@/components/dialogs/EraseAllDataDialog";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { FeedbackLauncher } from "@/components/feedback/FeedbackLauncher";
import SiteFooter from "@/components/SiteFooter";
import { backupFileAccept, isAppBuild } from "@/utils/appBuild";
import BrandLockup from "@/components/BrandLockup";
import { EditButton } from "@/components/EditButton";
import { SwipeableCard } from "@/components/cards/SwipeableCard";
import type { CardAction } from "@/components/cards/cardActions";
import type { Ledger } from "@/types/dataProvider";

/** The round chevron that says "tap to open" on a ledger card. */
const ledgerOpenHintClass =
  "h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 dark:border-emerald-800 dark:bg-slate-950/70 dark:text-emerald-300";

interface NewLedgerDetails {
  name: string;
  currency: string;
  icon?: string;
  short_name?: string;
}

const LedgerEntryPage = () => {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    ledgers,
    isLoading: isLedgerLoading,
    switchLedger,
    refreshLedgers,
    deleteLedger,
  } = useLedger();
  const { setTheme, resolvedTheme } = useTheme();
  const { openHelp } = useHelpDrawer();
  const { generateDiverseDemoData, setOperationProgress, invalidateAllData } =
    useTransactions();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isGenerateConfirmOpen, setIsGenerateConfirmOpen] = useState(false);
  const handledDemoLink = useRef(false);
  const warnSafetyCopy = useSafetyBackupWarning();
  // Restores and demo data need a safety copy; ask before going on without one.
  const { runRequired, continueWithoutCopyDialog } = useContinueWithoutCopy();
  const { backUpFirst, backupFirstDialog } = useBackupBeforeReplace();

  // Filter & Select State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLedgers, setSelectedLedgers] = useState<Set<string>>(
    new Set(),
  );
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [ledgerToDelete, setLedgerToDelete] = useState<string | null>(null); // For single delete
  const [isMassDelete, setIsMassDelete] = useState(false);
  // The ledger being edited from its card (swipe right or the "…" menu). Kept
  // after the dialog closes so its title doesn't flip while it fades out.
  const [ledgerToEdit, setLedgerToEdit] = useState<Ledger | undefined>();
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Import Logic State
  const dataProvider = useDataProvider();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  // CSV Import State
  const [csvImportFile, setCsvImportFile] = useState<File | null>(null);
  const [isNewLedgerDialogOpen, setIsNewLedgerDialogOpen] = useState(false);
  const [isMappingDialogOpen, setIsMappingDialogOpen] = useState(false);
  const [csvDestination, setCsvDestination] = useState<string | null>(null);
  /** Mapped rows waiting for the new ledger's details. */
  const [pendingCsv, setPendingCsv] = useState<{
    rows: Record<string, unknown>[];
    config: ImportConfig;
  } | null>(null);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const isHomepageMobilePreview =
    searchParams.get("preview") === "homepage-mobile" ||
    (typeof window !== "undefined" && window.self !== window.top);

  useEffect(() => {
    if (isHomepageMobilePreview) {
      document.documentElement.classList.add("homepage-mobile-preview");
      return () => {
        document.documentElement.classList.remove("homepage-mobile-preview");
      };
    }
  }, [isHomepageMobilePreview]);

  useEffect(() => {
    if (searchParams.get("demo") !== "1") {
      handledDemoLink.current = false;
      return;
    }
    if (isLedgerLoading) return;

    // With no ledgers nothing would be replaced, so skip the warning and load
    // the demo straight away. With ledgers, the ERASE confirmation stays.
    // `handledDemoLink` stops a second run (Strict Mode, quick re-renders).
    if (handledDemoLink.current) return;
    handledDemoLink.current = true;
    requestDemoData();
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete("demo");
    setSearchParams(nextSearchParams, { replace: true });
    // requestDemoData is new every render; handledDemoLink makes this run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLedgerLoading, searchParams, setSearchParams]);

  const { check: checkDuplicates, duplicateDialog } = useDuplicateImportCheck();

  const handleImportCSVClick = () => {
    csvFileInputRef.current?.click();
  };

  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvImportFile(file);
    setCsvDestination(ledgers.length === 0 ? "new" : null);
    setIsMappingDialogOpen(true);
    e.target.value = ""; // Reset input
  };

  const runCsvImport = async (
    mappedData: Record<string, unknown>[],
    config: ImportConfig,
    target: Ledger | NewLedgerDetails,
  ) => {
    const existingId = "id" in target ? target.id : null;
    const title = t("ledgerEntry.progress.importingCsv", {
      defaultValue: "Importing CSV",
    });
    const description = t("ledgerEntry.progress.insertingTransactions", {
      defaultValue: "Inserting transactions...",
    });
    try {
      // Before anything is written: ask about rows the ledger already has.
      let chosen: Awaited<ReturnType<typeof csvTransactions>> | null = null;
      if (existingId && config.importMode !== "replace") {
        const parsed = await csvTransactions(
          dataProvider,
          existingId,
          mappedData,
          config,
          target.currency,
        );
        chosen = await checkDuplicates(
          parsed,
          parsed,
          await dataProvider.getTransactions(existingId),
        );
        if (!chosen) return;
        if (parsed.length > 0 && chosen.length === 0) {
          showSuccess(
            t("importDuplicates.nothingNew", {
              defaultValue: "Nothing new to import.",
            }),
          );
          return;
        }
      }
      setOperationProgress({
        title,
        description,
        stage: description,
        progress: 50,
        totalStages: 100,
      });

      // The dialogs are done: make the safety copy just before the first
      // write, so cancelling them makes no copy.
      const { result, backedUp } = await withSafetyBackup(
        dataProvider,
        { reason: "csv_import", entity: "transactions" },
        async () => {
          const transactions =
            chosen ??
            (await csvTransactions(
              dataProvider,
              existingId,
              mappedData,
              config,
              target.currency,
            ));
          // Checked first, so an unusable file never leaves an empty ledger.
          if (transactions.length === 0) return null;

          const ledgerId =
            existingId ??
            (
              await dataProvider.addLedger({
                name: target.name,
                currency: target.currency,
                icon: target.icon || "wallet",
                short_name: target.short_name,
              })
            ).id;
          try {
            const removeUnused = config.removeUnused ?? false;
            const recorded = await recordChanges(
              dataProvider,
              {
                ledgerId,
                action: "csv_import",
                countRemovalsOnly:
                  config.importMode === "replace" || removeUnused,
              },
              () =>
                writeCsvImport(dataProvider, ledgerId, transactions, {
                  mode: config.importMode,
                  removeUnused,
                }),
            );
            return recorded.result;
          } catch (error) {
            if (!existingId) await dataProvider.deleteLedger(ledgerId);
            throw error;
          }
        },
      );
      warnSafetyCopy(backedUp);

      if (!result) {
        showError(
          t("ledgerEntry.toasts.noValidTransactions", {
            defaultValue: "No valid transactions found after parsing.",
          }),
        );
        return;
      }

      showSuccess(
        t("importOptions.imported", {
          count: result.imported,
          name: target.name,
          defaultValue: 'Imported {{count}} transactions into "{{name}}".',
        }),
      );
      const tidied = result.tidied && tidyUpMessage(t, [result.tidied]);
      if (tidied) showSuccess(tidied);
      continuitySync.notifyChange();
      if (result.tidyFailed) {
        showError(
          t("importOptions.tidyFailed", {
            defaultValue: "Imported, but the tidy-up failed.",
          }),
        );
      }
      await refreshLedgers();
      await invalidateAllData?.();
    } catch (e) {
      console.error(e);
      showError(
        t("ledgerEntry.toasts.csvFailed", {
          defaultValue: "Failed to import CSV data.",
        }),
      );
    } finally {
      setOperationProgress(null);
    }
  };

  const handleMappingConfirmed = (
    rows: Record<string, unknown>[],
    config: ImportConfig,
  ) => {
    const ledger = ledgers.find((l) => l.id === csvDestination);
    if (ledger) {
      void runCsvImport(rows, config, ledger);
    } else if (csvDestination === "new") {
      setPendingCsv({ rows, config });
      setIsNewLedgerDialogOpen(true);
    }
  };

  const handleLedgerDetailsConfirmed = (values: NewLedgerDetails) => {
    setIsNewLedgerDialogOpen(false);
    if (!pendingCsv) return;
    setPendingCsv(null);
    void runCsvImport(pendingCsv.rows, pendingCsv.config, values);
  };

  const { importFile, backupImportDialogs } = useBackupImport(async () => {
    await refreshLedgers();
    await invalidateAllData?.();
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so the same file can be chosen again.
    e.target.value = "";
    if (file) void importFile(file);
  };

  const handleSelectLedger = async (id: string) => {
    if (isSelectionMode) {
      handleToggleSelect(id, !selectedLedgers.has(id));
      return;
    }

    localStorage.removeItem("userLoggedOut");
    await switchLedger(id);
  };

  const handleToggleSelect = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedLedgers);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedLedgers(newSelected);
  };

  // Opens the delete confirmation for one ledger. Shared by the desktop
  // Trash button, the card's swipe and its "…" menu: ledgers always confirm.
  const requestDeleteLedger = (id: string) => {
    setLedgerToDelete(id);
    setIsMassDelete(false);
    setIsDeleteAlertOpen(true);
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    requestDeleteLedger(id);
  };

  // The same ledger dialog Settings uses for "Edit Current Ledger", for any
  // ledger on this screen.
  const requestEditLedger = (ledger: Ledger) => {
    setLedgerToEdit(ledger);
    setIsEditOpen(true);
  };

  const handleMassDeleteClick = () => {
    setIsMassDelete(true);
    setIsDeleteAlertOpen(true);
  };

  const confirmDelete = async () => {
    try {
      if (isMassDelete) {
        // Delete multiple
        for (const id of Array.from(selectedLedgers)) {
          await deleteLedger(id);
        }
        setSelectedLedgers(new Set());
        setIsSelectionMode(false);
        showSuccess(
          t("ledgerEntry.toasts.deletedMany", {
            count: selectedLedgers.size,
            defaultValue: "Deleted {{count}} ledgers.",
          }),
        );
      } else if (ledgerToDelete) {
        await deleteLedger(ledgerToDelete);
        showSuccess(
          t("ledgerEntry.toasts.deletedOne", {
            defaultValue: "Ledger deleted.",
          }),
        );
      }
    } catch (error) {
      console.error(error); // Keep minimal error logging
      showError(
        t("ledgerEntry.toasts.deleteFailed", {
          defaultValue: "Failed to delete ledger.",
        }),
      );
    }
    setIsDeleteAlertOpen(false);
    setLedgerToDelete(null);
  };

  /** Loads the demo at once when no ledger exists, otherwise asks first. */
  const requestDemoData = () => {
    if (ledgers.length === 0) {
      void handleGenerateDemoData();
      return;
    }
    setIsGenerateConfirmOpen(true);
  };

  const handleGenerateDemoData = async () => {
    try {
      await backUpFirst(() =>
        runRequired((options) => generateDiverseDemoData(options)),
      );
    } catch {
      // Ignore error
    } finally {
      setIsGenerateConfirmOpen(false);
    }
  };

  const filteredLedgers = ledgers.filter(
    (l) =>
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l.short_name &&
        l.short_name.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case "home":
        return <Home className="h-6 w-6" />;
      case "globe":
        return <Globe className="h-6 w-6" />;
      case "baby":
        return <Baby className="h-6 w-6" />;
      case "wallet":
        return <Wallet className="h-6 w-6" />;
      case "landmark":
        return <Landmark className="h-6 w-6" />;
      default:
        return <Building2 className="h-6 w-6" />;
    }
  };

  const formatLastAccessed = (lastAccessed?: string) =>
    lastAccessed
      ? formatDisplayDate(lastAccessed, i18n.language)
      : t("ledgerEntry.lastAccessedNever", { defaultValue: "Never" });

  const toggleSelectionMode = () => {
    if (isSelectionMode) {
      setSelectedLedgers(new Set());
      setIsSelectionMode(false);
      return;
    }

    setIsSelectionMode(true);
  };

  const hasLedgers = ledgers.length > 0;
  // The big stacked logo is a welcome for a first visit. Once there are
  // ledgers to pick from, the name shrinks to one row.
  const compactHeading = hasLedgers && !isHomepageMobilePreview;

  return (
    <div
      className={cn(
        "min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900",
        isHomepageMobilePreview && "h-screen overflow-hidden",
      )}
    >
      <header className="sticky top-0 z-40 flex min-h-16 items-center justify-end border-b border-border/60 bg-gray-50/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur dark:bg-gray-900/90 sm:px-6">
        {/* ── Desktop icon row ── */}
        <div className="hidden items-center gap-2 sm:flex">
          {isHomepageMobilePreview ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
              aria-label={t("home.actions.home", { defaultValue: "Home" })}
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
              className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
            >
              <Link
                to="/"
                aria-label={t("home.actions.home", { defaultValue: "Home" })}
              >
                <Home className="h-5 w-5 text-slate-600 dark:text-gray-300" />
                <span className="sr-only">
                  {t("home.actions.home", { defaultValue: "Home" })}
                </span>
              </Link>
            </Button>
          )}
          {/* App-wide settings (AI, languages, backup) need no open ledger. */}
          {!isHomepageMobilePreview && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
            >
              <Link
                to="/settings"
                aria-label={t("layout.nav.settings", {
                  defaultValue: "Settings",
                })}
              >
                <Settings className="h-5 w-5 text-slate-600 dark:text-gray-300" />
              </Link>
            </Button>
          )}
          <LanguageSwitcher />
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
            onClick={() => openHelp()}
            aria-label={t("helpDrawer.open", { defaultValue: "Help" })}
            aria-haspopup="dialog"
          >
            <HelpCircle className="h-5 w-5 text-slate-600 dark:text-gray-300" />
            <span className="sr-only">
              {t("helpDrawer.open", { defaultValue: "Help" })}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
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
          <FeedbackLauncher triggerClassName="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input" />
        </div>

        {/* ── Mobile overflow menu (matches Layout's MobileHeaderActionsMenu) ── */}
        <div className="flex items-center gap-2 sm:hidden">
          <LanguageSwitcher />
          <FeedbackLauncher triggerClassName="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur shadow-sm hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-input"
                aria-label={t("ledgerEntry.moreActions", {
                  defaultValue: "More actions",
                })}
              >
                <MoreHorizontal className="h-5 w-5 text-slate-600 dark:text-gray-300" />
                <span className="sr-only">
                  {t("ledgerEntry.moreActions", {
                    defaultValue: "More actions",
                  })}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={10}
              className="w-[min(100vw-1.5rem,20rem)] rounded-2xl p-2 shadow-xl"
            >
              <div className="rounded-xl px-3 py-3">
                <p className="text-sm text-muted-foreground">
                  {t("ledgerEntry.quickActions", {
                    defaultValue: "Quick actions",
                  })}
                </p>
              </div>
              <DropdownMenuSeparator className="mx-1" />
              {!isHomepageMobilePreview && (
                <DropdownMenuItem
                  asChild
                  className="min-h-14 rounded-xl px-4 py-3 text-[1.05rem] font-medium text-foreground gap-3"
                >
                  <Link to="/">
                    <Home className="h-5 w-5" />
                    {t("home.actions.home", { defaultValue: "Home" })}
                  </Link>
                </DropdownMenuItem>
              )}
              {!isHomepageMobilePreview && (
                <DropdownMenuItem
                  asChild
                  className="min-h-14 rounded-xl px-4 py-3 text-[1.05rem] font-medium text-foreground gap-3"
                >
                  <Link to="/settings">
                    <Settings className="h-5 w-5" />
                    {t("layout.nav.settings", { defaultValue: "Settings" })}
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => openHelp()}
                className="min-h-14 rounded-xl px-4 py-3 text-[1.05rem] font-medium text-foreground gap-3"
              >
                <HelpCircle className="h-5 w-5" />
                {t("helpDrawer.open", { defaultValue: "Help" })}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                className="min-h-14 rounded-xl px-4 py-3 text-[1.05rem] font-medium text-foreground gap-3"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
                {resolvedTheme === "dark"
                  ? t("ledgerEntry.lightMode", { defaultValue: "Light mode" })
                  : t("ledgerEntry.darkMode", { defaultValue: "Dark mode" })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div
        className={cn(
          "flex flex-1 flex-col items-center justify-start p-4 pt-3",
          isHomepageMobilePreview && "overflow-y-auto overscroll-none",
        )}
      >
        <div
          className={cn(
            "w-full max-w-3xl",
            compactHeading ? "space-y-3" : "space-y-5",
            // Three columns of ledgers from 1280px need the room.
            hasLedgers && !isHomepageMobilePreview && "xl:max-w-5xl",
            isHomepageMobilePreview
              ? "motion-safe:animate-none"
              : "animate-in fade-in zoom-in duration-500",
          )}
        >
          <div
            className={cn(
              "px-2 text-center",
              compactHeading ? "space-y-1" : "space-y-2",
            )}
          >
            {/* The brand lockup is a picture of the name; this is the page's
            own title for screen readers, the same one the tab shows. The
            homepage preview already sits under the homepage's own title. */}
            {!isHomepageMobilePreview && (
              <h1 className="sr-only">
                {t("a11y.pageTitle.ledgers", { defaultValue: "Ledgers" })}
              </h1>
            )}
            {/* With ledgers to pick from, the name is a one-row heading (the
                big stacked logo pushed the first ledger past half the
                screen). A first visit keeps the big welcome. */}
            <BrandLockup
              size={compactHeading ? "mobile" : "hero"}
              className="justify-center"
              iconWrapperClassName={
                isHomepageMobilePreview
                  ? "h-40 w-40"
                  : compactHeading
                    ? "h-14 w-14"
                    : undefined
              }
              nameClassName={
                isHomepageMobilePreview
                  ? "text-5xl"
                  : compactHeading
                    ? "text-[min(1.6rem,7vw)] sm:text-3xl"
                    : undefined
              }
            />
            <p className="app-page-subtitle mx-auto flex max-w-xl items-center justify-center gap-1">
              {t("ledgerEntry.subtitle", {
                defaultValue: "Select a budget ledger to continue.",
              })}
              <FeatureHint id="ledger" />
            </p>
          </div>

          {ledgers.length === 0 && (
            // Everything was replaced, so reload to rebuild every context.
            <RestoreAfterReset onRestored={() => window.location.reload()} />
          )}

          <div className="sticky top-[calc(0.5rem+env(safe-area-inset-top))] z-20 rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:border-slate-800/80 dark:bg-slate-950/85">
            {/* Wraps at Larger text, so the search box keeps room to show its
                hint. */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[10rem] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("ledgerEntry.searchPlaceholder", {
                    defaultValue: "Search ledgers...",
                  })}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 bg-background/70 pl-10 pr-11 dark:border-input"
                />
                {searchTerm && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 rounded-full"
                    onClick={() => setSearchTerm("")}
                    aria-label={t("ledgerEntry.clearSearch", {
                      defaultValue: "Clear search",
                    })}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {/* Beside the search box, not on a row of its own. */}
              <Button
                variant={isSelectionMode ? "default" : "outline"}
                onClick={toggleSelectionMode}
                className="h-auto min-h-11 shrink-0 whitespace-normal rounded-xl px-4"
              >
                {isSelectionMode
                  ? t("ledgerEntry.doneManaging", {
                      defaultValue: "Done managing",
                    })
                  : t("ledgerEntry.manage", { defaultValue: "Manage" })}
              </Button>
            </div>

            {isSelectionMode ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {t("ledgerEntry.selectedCount", {
                    count: selectedLedgers.size,
                    defaultValue: "{{count}} selected",
                  })}
                </span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleMassDeleteClick}
                  disabled={selectedLedgers.size === 0}
                  className="rounded-full"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("ledgerEntry.deleteSelected", {
                    defaultValue: "Delete selected",
                  })}
                </Button>
              </div>
            ) : (
              // The heading already says it; kept for screen readers.
              <p className="sr-only">
                {t("ledgerEntry.tapToOpen", {
                  defaultValue: "Tap a ledger to open it.",
                })}
              </p>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept={backupFileAccept() || undefined}
          />
          <input
            type="file"
            ref={csvFileInputRef}
            onChange={handleCSVFileChange}
            className="hidden"
            accept=".csv"
          />

          <div
            className={cn(
              "",
              filteredLedgers.length === 0 && ledgers.length > 0
                ? "py-10 text-center text-muted-foreground"
                : "space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-3 md:space-y-0 xl:grid-cols-3",
            )}
          >
            {filteredLedgers.length === 0 && ledgers.length > 0 && (
              <p>
                {t("ledgerEntry.noMatch", {
                  defaultValue: "No ledgers match your search.",
                })}
              </p>
            )}

            {filteredLedgers.map((ledger) => {
              const isSelected = selectedLedgers.has(ledger.id);
              // One action list for the swipe, the "…" menu and long press.
              const editAction: CardAction = {
                id: "edit",
                label: t("management.actions.edit", { defaultValue: "Edit" }),
                ariaLabel: t("management.actions.editNamed", {
                  name: ledger.name,
                  defaultValue: "Edit {{name}}",
                }),
                icon: Pencil,
                onSelect: () => requestEditLedger(ledger),
              };
              const deleteAction: CardAction = {
                id: "delete",
                label: t("management.actions.delete", {
                  defaultValue: "Delete",
                }),
                ariaLabel: t("management.actions.deleteNamed", {
                  name: ledger.name,
                  defaultValue: "Delete {{name}}",
                }),
                icon: Trash2,
                destructive: true,
                onSelect: () => requestDeleteLedger(ledger.id),
              };
              return (
                <SwipeableCard
                  key={ledger.id}
                  className="rounded-2xl"
                  // The page colour: the card's gradient is translucent, so
                  // the sliding layer must be what it sat on before.
                  contentClassName="h-full bg-gray-50 dark:bg-gray-900"
                  leftAction={deleteAction}
                  rightAction={editAction}
                  menuActions={[editAction, deleteAction]}
                  menuButtonLabel={t("cardGestures.moreActionsFor", {
                    name: ledger.name,
                    defaultValue: "More actions for {{name}}",
                  })}
                  disabled={isSelectionMode}
                >
                  {({ menuButton }) => (
                    <ThemedCard
                      className={cn(
                        "group/card h-full cursor-pointer rounded-2xl border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-white dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-950",
                        "shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:hover:bg-emerald-900/35",
                        isSelected &&
                          "border-emerald-500 bg-emerald-100/80 dark:bg-emerald-900/60",
                      )}
                      onClick={() => handleSelectLedger(ledger.id)}
                    >
                      <ThemedCardContent className="p-3 sm:p-4">
                        {/* One compact row: icon, name with its details, then
                            the buttons. They wrap below the name rather than
                            starve it at Larger text on a small phone. */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          {isSelectionMode && (
                            <div onClick={(event) => event.stopPropagation()}>
                              <Checkbox
                                aria-label={t("ledgerEntry.selectLedger", {
                                  name: ledger.name,
                                  defaultValue: "Select ledger {{name}}",
                                })}
                                checked={isSelected}
                                onCheckedChange={(checked) =>
                                  handleToggleSelect(
                                    ledger.id,
                                    checked as boolean,
                                  )
                                }
                                className="touch-target h-5 w-5 border-primary/50 bg-background data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                              />
                            </div>
                          )}

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                            {getIcon(ledger.icon)}
                          </div>

                          <div className="min-w-[8rem] flex-1">
                            <h2 className="break-words text-lg font-semibold text-emerald-900 dark:text-emerald-200">
                              {/* The card opens with a click anywhere, but a
                                  <div> can't be reached by keyboard. This button
                                  is the keyboard (and screen reader) way in: its
                                  click bubbles to the card's own onClick, so the
                                  ledger opens once. In select mode the same
                                  click toggles the selection. */}
                              <button
                                type="button"
                                data-swipe-surface=""
                                className="rounded-sm border-0 bg-transparent p-0 text-left font-[inherit] text-inherit focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                              >
                                {ledger.name}
                              </button>
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                              {ledger.short_name && (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200">
                                  {ledger.short_name}
                                </span>
                              )}
                              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                {ledger.currency}
                              </span>
                              <span className="whitespace-nowrap text-sm text-muted-foreground">
                                {t("ledgerEntry.lastOpenedOn", {
                                  date: formatLastAccessed(
                                    ledger.last_accessed,
                                  ),
                                  defaultValue: "Last opened {{date}}",
                                })}
                              </span>
                            </div>
                          </div>

                          {!isSelectionMode ? (
                            <div className="relative ml-auto flex shrink-0 items-center gap-1">
                              <EditButton
                                label={editAction.ariaLabel!}
                                onEdit={() => requestEditLedger(ledger)}
                                className="text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="hidden h-9 w-9 rounded-full text-destructive-text hover:bg-destructive/10 hover:text-destructive-text sm:inline-flex"
                                onClick={(event) =>
                                  handleDeleteClick(ledger.id, event)
                                }
                                title={t("ledgerEntry.deleteLedger", {
                                  defaultValue: "Delete ledger",
                                })}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              {/* The "…" menu, for phones (wider screens keep
                                  the Trash button). On wider screens it stays
                                  in place but invisible, so a long press on a
                                  touch tablet still has an anchor. Clicks are
                                  stopped so the menu never opens the ledger. */}
                              <div
                                className="sm:invisible sm:absolute sm:right-0 sm:top-0"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {menuButton}
                              </div>
                              {/* Phones: the whole card is the target, so no
                                  chevron (the name keeps its room). */}
                              <div
                                data-open-hint=""
                                className={cn(
                                  // Hidden once ledgers sit three across
                                  // (xl): the card is narrower there and the
                                  // buttons would drop under the name.
                                  "hidden sm:flex xl:hidden",
                                  ledgerOpenHintClass,
                                )}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </div>
                            </div>
                          ) : (
                            <span className="ml-auto text-sm font-medium text-muted-foreground">
                              {isSelected
                                ? t("ledgerEntry.selected", {
                                    defaultValue: "Selected",
                                  })
                                : t("ledgerEntry.tapToSelect", {
                                    defaultValue: "Tap to select",
                                  })}
                            </span>
                          )}
                        </div>
                      </ThemedCardContent>
                    </ThemedCard>
                  )}
                </SwipeableCard>
              );
            })}

            {/* A button, not a half-empty card: one full-width row at the end
                of the list. */}
            <Button
              type="button"
              variant="outline"
              className={cn(
                "h-auto min-h-11 w-full justify-start gap-3 whitespace-normal rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 px-4 py-3 text-left hover:border-emerald-500 hover:bg-emerald-100/40 dark:border-emerald-800 dark:bg-emerald-950/15 dark:hover:bg-emerald-900/25",
                filteredLedgers.length === 0 && ledgers.length > 0
                  ? "mx-auto max-w-md md:col-span-2 xl:col-span-3"
                  : "md:col-span-2 xl:col-span-3",
              )}
              onClick={() => setIsCreateOpen(true)}
            >
              <Plus
                className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                <span className="text-base font-semibold text-foreground">
                  {t("ledgerEntry.createTitle", {
                    defaultValue: "Create new ledger",
                  })}
                </span>
                <span className="text-sm font-normal text-muted-foreground">
                  {t("ledgerEntry.createHint", {
                    defaultValue:
                      "Separate personal, family, or business budgets cleanly.",
                  })}
                </span>
              </span>
            </Button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/40">
            <div className="mb-3">
              <h2 className="text-base font-semibold">
                {t("ledgerEntry.setup.title", {
                  defaultValue: "Import and setup",
                })}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("ledgerEntry.setup.subtitle", {
                  defaultValue:
                    "Bring in a backup, start from CSV, or load demo data for testing.",
                })}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="outline"
                onClick={handleImportClick}
                className="h-auto justify-start rounded-xl px-4 py-4 text-left whitespace-normal"
              >
                <Upload className="mt-0.5 h-5 w-5" />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {t("ledgerEntry.setup.importBackup", {
                      defaultValue: "Import backup",
                    })}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {t("ledgerEntry.setup.importBackupHint", {
                      defaultValue:
                        "Add ledgers from a backup file: zip, JSON or encrypted.",
                    })}
                  </span>
                </span>
              </Button>

              <Button
                variant="outline"
                onClick={handleImportCSVClick}
                className="h-auto justify-start rounded-xl px-4 py-4 text-left whitespace-normal"
              >
                <FileText className="mt-0.5 h-5 w-5" />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {t("ledgerEntry.setup.importCsv", {
                      defaultValue: "Import transactions CSV",
                    })}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {t("ledgerEntry.setup.importCsvHint", {
                      defaultValue:
                        "Map columns with a mobile-friendly import flow.",
                    })}
                  </span>
                </span>
              </Button>

              <Button
                variant={ledgers.length > 0 ? "outline" : "default"}
                onClick={requestDemoData}
                className={cn(
                  "h-auto justify-start rounded-xl px-4 py-4 text-left whitespace-normal sm:col-span-2",
                  // With data present this wipes everything, so it must not look
                  // like the main call to action.
                  ledgers.length === 0
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border-destructive/40 text-destructive-text hover:bg-destructive/10 hover:text-destructive-text dark:border-red-400/70 dark:text-red-400 dark:hover:text-red-300",
                )}
              >
                <RotateCcw className="mt-0.5 h-5 w-5" />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {t("ledgerEntry.setup.demo", {
                      defaultValue: "Generate demo data",
                    })}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      ledgers.length === 0
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    {ledgers.length === 0
                      ? t("ledgerEntry.setup.demoHintEmpty", {
                          defaultValue:
                            "Populate the app quickly when you want sample ledgers.",
                        })
                      : t("ledgerEntry.setup.demoHintReplace", {
                          defaultValue:
                            "Replaces all existing data with sample ledgers.",
                        })}
                  </span>
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* The ledger list is an app screen: no footer on phones or in the apps
          (its links are in Settings, under About). */}
      {!isHomepageMobilePreview && !isAppBuild() && (
        <div className="hidden md:block">
          <SiteFooter />
        </div>
      )}

      <ManageLedgerDialog
        isOpen={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />

      <ManageLedgerDialog
        isOpen={isEditOpen}
        onOpenChange={setIsEditOpen}
        ledgerToEdit={ledgerToEdit}
      />

      {/* New Ledger Dialog for CSV Import */}
      <ManageLedgerDialog
        isOpen={isNewLedgerDialogOpen}
        onOpenChange={setIsNewLedgerDialogOpen}
        onConfirm={handleLedgerDetailsConfirmed}
        submitLabel={t("ledgerEntry.next", { defaultValue: "Next" })}
      />

      {duplicateDialog}

      {/* CSV Mapping Dialog */}
      <CSVMappingDialog
        isOpen={isMappingDialogOpen}
        onClose={() => {
          setIsMappingDialogOpen(false);
          setCsvImportFile(null);
        }}
        file={csvImportFile}
        requiredHeaders={MAPPABLE_CSV_HEADERS}
        onConfirm={handleMappingConfirmed}
        destination={{
          ledgers,
          value: csvDestination,
          onChange: setCsvDestination,
        }}
      />

      {backupImportDialogs}

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("ledgerEntry.delete.title", { defaultValue: "Are you sure?" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isMassDelete
                ? t("ledgerEntry.delete.many", {
                    count: selectedLedgers.size,
                    defaultValue:
                      "This will permanently delete {{count}} ledgers and all their data (transactions, budgets, settings).",
                  })
                : t("ledgerEntry.delete.one", {
                    defaultValue:
                      "This will permanently delete this ledger and all its data (transactions, budgets, settings).",
                  })}
              <br />
              <br />
              {t("ledgerEntry.delete.irreversible", {
                defaultValue: "This action cannot be undone.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} destructive>
              {t("ledgerEntry.delete.confirm", {
                defaultValue: "Delete permanently",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {continueWithoutCopyDialog}
      {backupFirstDialog}
      <EraseAllDataDialog
        ledgerCount={ledgers.length}
        isOpen={isGenerateConfirmOpen}
        onOpenChange={setIsGenerateConfirmOpen}
        onConfirm={handleGenerateDemoData}
        title={t("ledgerEntry.demoDialog.title", {
          defaultValue: "Generate new demo data?",
        })}
        description={t("backupFirst.demoWarning", {
          defaultValue:
            "Replaces all your data (ledgers, transactions, budgets) with demo data. A backup is saved first.",
        })}
        confirmText={t("ledgerEntry.demoDialog.confirm", {
          defaultValue: "Generate data",
        })}
      />

      <GlobalProgressDialog />
    </div>
  );
};

export default LedgerEntryPage;
