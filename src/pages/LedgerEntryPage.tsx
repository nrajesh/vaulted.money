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
import {
  ImportConfig,
  parseImportedData,
  MAPPABLE_CSV_HEADERS,
} from "@/utils/csvUtils";
import { ManageLedgerDialog } from "@/components/dialogs/ManageLedgerDialog";
import CSVMappingDialog from "@/components/transactions/CSVMappingDialog";
import { useDataProvider } from "@/context/DataProviderContext";
import { decryptData } from "@/utils/crypto";
import {
  restoreWithSafetyCopy,
  unwrapBackupEnvelope,
  type RestoreFileOptions,
} from "@/utils/backupUtils";
import {
  SafetyBackupFailedError,
  withSafetyBackup,
} from "@/utils/safetyBackup";
import { useSafetyBackupWarning } from "@/hooks/useSafetyBackupWarning";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { showSuccess, showError } from "@/utils/toast";
import PasswordDialog from "@/components/dialogs/PasswordDialog";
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
import EraseAllDataDialog from "@/components/dialogs/EraseAllDataDialog";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { FeedbackLauncher } from "@/components/feedback/FeedbackLauncher";
import SiteFooter from "@/components/SiteFooter";
import BrandLockup from "@/components/BrandLockup";
import { EditButton } from "@/components/EditButton";
import { SwipeableCard } from "@/components/cards/SwipeableCard";
import type { CardAction } from "@/components/cards/cardActions";
import type { Ledger } from "@/types/dataProvider";

/** The round chevron that says "tap to open" on a ledger card. */
const ledgerOpenHintClass =
  "h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 dark:border-emerald-800 dark:bg-slate-950/70 dark:text-emerald-300";

const LedgerEntryPage = () => {
  const { t } = useTranslation();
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
  const { generateDiverseDemoData, setOperationProgress } = useTransactions();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isGenerateConfirmOpen, setIsGenerateConfirmOpen] = useState(false);
  const warnSafetyCopy = useSafetyBackupWarning();
  // Restores and demo data need a safety copy; ask before going on without one.
  const { runRequired, continueWithoutCopyDialog } = useContinueWithoutCopy();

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
  const [isImportPasswordOpen, setIsImportPasswordOpen] = useState(false);
  const [tempImportFile, setTempImportFile] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  // Advanced CSV Import State
  const [csvImportFile, setCsvImportFile] = useState<File | null>(null);
  const [isNewLedgerDialogOpen, setIsNewLedgerDialogOpen] = useState(false);
  const [isMappingDialogOpen, setIsMappingDialogOpen] = useState(false);
  const [newLedgerDetails, setNewLedgerDetails] = useState<{
    name: string;
    currency: string;
    icon?: string;
    short_name?: string;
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
    if (isLedgerLoading || searchParams.get("demo") !== "1") return;

    setIsGenerateConfirmOpen(true);
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete("demo");
    setSearchParams(nextSearchParams, { replace: true });
  }, [isLedgerLoading, searchParams, setSearchParams]);

  const handleImportCSVClick = () => {
    csvFileInputRef.current?.click();
  };

  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvImportFile(file);
    // Open Ledger Details Dialog first
    setIsNewLedgerDialogOpen(true);
    e.target.value = ""; // Reset input
  };

  const handleLedgerDetailsConfirmed = (values: {
    name: string;
    currency: string;
    icon?: string;
    short_name?: string;
  }) => {
    setNewLedgerDetails(values);
    setIsNewLedgerDialogOpen(false);
    // Open Mapping Dialog next
    setIsMappingDialogOpen(true);
  };

  const handleMappingConfirmed = async (
    mappedData: Record<string, unknown>[],
    config: ImportConfig,
  ) => {
    if (!newLedgerDetails) return;

    try {
      setOperationProgress({
        title: t("ledgerEntry.progress.importingCsv", {
          defaultValue: "Importing CSV",
        }),
        description: t("ledgerEntry.progress.creatingLedger", {
          defaultValue: "Creating ledger...",
        }),
        stage: t("ledgerEntry.progress.creatingLedger", {
          defaultValue: "Creating ledger...",
        }),
        progress: 0,
        totalStages: 100,
      });

      // The ledger-details and mapping dialogs are done: make the safety copy
      // just before the first write, so cancelling them makes no copy.
      const { result: importedCount, backedUp } = await withSafetyBackup(
        dataProvider,
        { reason: "csv_import", entity: "transactions" },
        async () => {
          // 1. Create New Ledger
          const newLedger = await dataProvider.addLedger({
            name: newLedgerDetails.name,
            currency: newLedgerDetails.currency,
            icon: newLedgerDetails.icon || "wallet",
            short_name: newLedgerDetails.short_name,
          });

          const ledgerId = newLedger.id;

          // 2. Parse and Import Transactions
          const transactions = parseImportedData(
            mappedData,
            config,
            newLedgerDetails.currency,
          );

          if (transactions.length === 0) return null;

          // Step A: Payees/Accounts
          setOperationProgress({
            title: t("ledgerEntry.progress.importingCsv", {
              defaultValue: "Importing CSV",
            }),
            description: t("ledgerEntry.progress.settingUpAccounts", {
              defaultValue: "Setting up accounts...",
            }),
            stage: t("ledgerEntry.progress.settingUpAccounts", {
              defaultValue: "Setting up accounts...",
            }),
            progress: 15,
            totalStages: 100,
          });

          const uniqueAccounts = [
            ...new Set(transactions.map((t) => t.account).filter(Boolean)),
          ];
          for (const accName of uniqueAccounts) {
            const t = transactions.find((tx) => tx.account === accName);
            const accCurrency = t?.currency || newLedgerDetails.currency;
            await dataProvider.ensurePayeeExists(accName, true, ledgerId, {
              currency: accCurrency,
            });
          }

          setOperationProgress({
            title: t("ledgerEntry.progress.importingCsv", {
              defaultValue: "Importing CSV",
            }),
            description: t("ledgerEntry.progress.settingUpVendors", {
              defaultValue: "Setting up payees...",
            }),
            stage: t("ledgerEntry.progress.settingUpVendors", {
              defaultValue: "Setting up payees...",
            }),
            progress: 40,
            totalStages: 100,
          });

          const uniqueVendors = [
            ...new Set(transactions.map((t) => t.vendor).filter(Boolean)),
          ];
          for (const vendName of uniqueVendors) {
            await dataProvider.ensurePayeeExists(vendName, false, ledgerId);
          }

          // Step B: Categories
          setOperationProgress({
            title: t("ledgerEntry.progress.importingCsv", {
              defaultValue: "Importing CSV",
            }),
            description: t("ledgerEntry.progress.settingUpCategories", {
              defaultValue: "Setting up categories...",
            }),
            stage: t("ledgerEntry.progress.settingUpCategories", {
              defaultValue: "Setting up categories...",
            }),
            progress: 60,
            totalStages: 100,
          });

          const uniqueCategories = [
            ...new Set(transactions.map((t) => t.category).filter(Boolean)),
          ];
          for (const catName of uniqueCategories) {
            await dataProvider.ensureCategoryExists(catName, ledgerId);
          }

          // Step C: Insert Transactions
          setOperationProgress({
            title: t("ledgerEntry.progress.importingCsv", {
              defaultValue: "Importing CSV",
            }),
            description: t("ledgerEntry.progress.insertingTransactions", {
              defaultValue: "Inserting transactions...",
            }),
            stage: t("ledgerEntry.progress.insertingTransactions", {
              defaultValue: "Inserting transactions...",
            }),
            progress: 80,
            totalStages: 100,
          });

          const transactionsToInsert = transactions.map((t) => ({
            user_id: ledgerId,
            date: t.date,
            account: t.account,
            vendor: t.vendor,
            category: t.category,
            amount: t.amount,
            remarks: t.remarks,
            currency: t.currency,
            transfer_id: t.transfer_id,
            is_scheduled_origin: t.is_scheduled_origin,
            recurrence_frequency: t.recurrence_frequency,
            recurrence_end_date: t.recurrence_end_date,
          }));

          await dataProvider.addMultipleTransactions(transactionsToInsert);
          return transactionsToInsert.length;
        },
      );
      warnSafetyCopy(backedUp);

      if (importedCount === null) {
        showError(
          t("ledgerEntry.toasts.noValidTransactions", {
            defaultValue: "No valid transactions found after parsing.",
          }),
        );
        setOperationProgress(null);
        return;
      }

      setOperationProgress({
        title: t("ledgerEntry.progress.importingCsv", {
          defaultValue: "Importing CSV",
        }),
        description: t("ledgerEntry.progress.importComplete", {
          defaultValue: "Import complete!",
        }),
        stage: "Complete",
        progress: 100,
        totalStages: 100,
      });

      showSuccess(
        t("ledgerEntry.toasts.csvImported", {
          count: importedCount,
          name: newLedgerDetails.name,
          defaultValue:
            'Imported {{count}} transactions into new ledger "{{name}}".',
        }),
      );
      await refreshLedgers();
    } catch (e) {
      console.error(e);
      showError(
        t("ledgerEntry.toasts.csvFailed", {
          defaultValue: "Failed to import CSV data.",
        }),
      );
    } finally {
      setTimeout(() => setOperationProgress(null), 500);
      setIsMappingDialogOpen(false);
      setCsvImportFile(null);
      setNewLedgerDetails(null);
    }
  };

  /**
   * Restores a plain backup file. A safety copy is required first; when it
   * cannot be made this rethrows SafetyBackupFailedError (nothing changed) so
   * `runRequired` can ask whether to continue without one.
   */
  const restorePlainBackup = async (
    parsed: unknown,
    options: RestoreFileOptions,
  ) => {
    try {
      setOperationProgress({
        title: t("ledgerEntry.progress.importingData", {
          defaultValue: "Importing Data",
        }),
        description: t("ledgerEntry.progress.importingBackup", {
          defaultValue: "Importing backup data...",
        }),
        stage: "Importing...",
        progress: 50,
        totalStages: 100,
      });

      await restoreWithSafetyCopy(
        dataProvider,
        unwrapBackupEnvelope(parsed),
        options,
      );

      setOperationProgress({
        title: t("ledgerEntry.progress.importingData", {
          defaultValue: "Importing Data",
        }),
        description: t("ledgerEntry.progress.importComplete", {
          defaultValue: "Import complete!",
        }),
        stage: "Complete",
        progress: 100,
        totalStages: 100,
      });

      showSuccess(
        t("ledgerEntry.toasts.dataImported", {
          defaultValue: "Data imported successfully!",
        }),
      );

      // Instant refresh instead of reload
      await refreshLedgers();
      setTimeout(() => setOperationProgress(null), 500);
    } catch (error) {
      setOperationProgress(null);
      if (error instanceof SafetyBackupFailedError) throw error;
      showError(
        t("ledgerEntry.toasts.invalidFile", {
          defaultValue: "Invalid file format.",
        }),
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      let parsed: { ciphertext?: unknown; iv?: unknown; salt?: unknown };
      try {
        // Optimize: Parse once
        parsed = JSON.parse(content);
      } catch {
        showError(
          t("ledgerEntry.toasts.invalidFile", {
            defaultValue: "Invalid file format.",
          }),
        );
        return;
      }

      if (parsed.ciphertext && parsed.iv && parsed.salt) {
        // It's encrypted
        setTempImportFile(content);
        setIsImportPasswordOpen(true);
      } else {
        // Assume plain text
        await runRequired((options) => restorePlainBackup(parsed, options));
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = "";
  };

  const handleImportEncryptedParams = (password: string) =>
    runRequired((options) => importEncryptedBackup(password, options));

  const importEncryptedBackup = async (
    password: string,
    options: RestoreFileOptions,
  ) => {
    if (!tempImportFile) return;
    try {
      setOperationProgress({
        title: t("ledgerEntry.progress.importingEncrypted", {
          defaultValue: "Importing Encrypted Data",
        }),
        description: t("ledgerEntry.progress.decrypting", {
          defaultValue: "Decrypting backup...",
        }),
        stage: "Decrypting...",
        progress: 25,
        totalStages: 100,
      });

      const decryptedParams = await decryptData(tempImportFile, password);
      const data = unwrapBackupEnvelope(JSON.parse(decryptedParams));

      setOperationProgress({
        title: t("ledgerEntry.progress.importingEncrypted", {
          defaultValue: "Importing Encrypted Data",
        }),
        description: t("ledgerEntry.progress.importingData2", {
          defaultValue: "Importing data...",
        }),
        stage: "Importing...",
        progress: 50,
        totalStages: 100,
      });

      await restoreWithSafetyCopy(dataProvider, data, options);

      setOperationProgress({
        title: t("ledgerEntry.progress.importingEncrypted", {
          defaultValue: "Importing Encrypted Data",
        }),
        description: t("ledgerEntry.progress.importComplete", {
          defaultValue: "Import complete!",
        }),
        stage: "Complete",
        progress: 100,
        totalStages: 100,
      });

      showSuccess(
        t("ledgerEntry.toasts.encryptedImported", {
          defaultValue: "Encrypted data imported successfully!",
        }),
      );
      setTempImportFile(null);

      // Instant refresh instead of reload
      await refreshLedgers();
      setTimeout(() => setOperationProgress(null), 500);
    } catch (e) {
      setOperationProgress(null);
      if (e instanceof SafetyBackupFailedError) throw e;
      const message =
        e instanceof Error
          ? e.message
          : t("ledgerEntry.toasts.unknownError", {
              defaultValue: "Unknown error",
            });
      showError(
        t("ledgerEntry.toasts.importFailed", {
          message,
          defaultValue: "Import failed: {{message}}",
        }),
      );
    }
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

  const handleGenerateDemoData = async () => {
    try {
      await runRequired((options) => generateDiverseDemoData(options));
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
    lastAccessed ? new Date(lastAccessed).toLocaleDateString() : "Never";

  const toggleSelectionMode = () => {
    if (isSelectionMode) {
      setSelectedLedgers(new Set());
      setIsSelectionMode(false);
      return;
    }

    setIsSelectionMode(true);
  };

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
            "w-full max-w-3xl space-y-5",
            isHomepageMobilePreview
              ? "motion-safe:animate-none"
              : "animate-in fade-in zoom-in duration-500",
          )}
        >
          <div className="space-y-2 px-2 text-center">
            <BrandLockup
              size="hero"
              className="justify-center"
              iconWrapperClassName={
                isHomepageMobilePreview ? "h-40 w-40" : undefined
              }
              nameClassName={isHomepageMobilePreview ? "text-5xl" : undefined}
            />
            <p className="app-page-subtitle mx-auto flex max-w-xl items-center justify-center gap-1">
              {t("ledgerEntry.subtitle", {
                defaultValue: "Select a budget ledger to continue.",
              })}
              <FeatureHint id="ledger" />
            </p>
          </div>

          <div className="sticky top-[calc(0.5rem+env(safe-area-inset-top))] z-20 rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:border-slate-800/80 dark:bg-slate-950/85">
            <div className="relative">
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

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                variant={isSelectionMode ? "default" : "outline"}
                size="sm"
                onClick={toggleSelectionMode}
                className="rounded-full"
              >
                {isSelectionMode
                  ? t("ledgerEntry.doneManaging", {
                      defaultValue: "Done managing",
                    })
                  : t("ledgerEntry.manage", { defaultValue: "Manage" })}
              </Button>
              {isSelectionMode ? (
                <>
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
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("ledgerEntry.tapToOpen", {
                    defaultValue: "Tap a ledger to open it.",
                  })}
                </p>
              )}
            </div>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept=".json,.lock"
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
                : "space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0",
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
                  contentClassName="bg-gray-50 dark:bg-gray-900"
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
                        "group/card cursor-pointer rounded-2xl border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-white dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-950",
                        "shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:hover:bg-emerald-900/35",
                        isSelected &&
                          "border-emerald-500 bg-emerald-100/80 dark:bg-emerald-900/60",
                      )}
                      onClick={() => handleSelectLedger(ledger.id)}
                    >
                      <ThemedCardContent className="p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          {isSelectionMode && (
                            <div
                              className="pt-1"
                              onClick={(event) => event.stopPropagation()}
                            >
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
                                className="h-5 w-5 border-primary/50 bg-background data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                              />
                            </div>
                          )}

                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                            {getIcon(ledger.icon)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h2 className="break-words text-lg font-semibold text-emerald-900 dark:text-emerald-200">
                                  {ledger.name}
                                </h2>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  {ledger.short_name && (
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200">
                                      {ledger.short_name}
                                    </span>
                                  )}
                                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                    {ledger.currency}
                                  </span>
                                </div>
                              </div>

                              {!isSelectionMode && (
                                <div className="relative flex items-center gap-2">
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
                                      defaultValue: "Delete Ledger",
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
                                  {/* On phones the chevron sits in the
                                  "Last opened" row instead, so the name keeps
                                  room beside the "…" button at Larger text. */}
                                  <div
                                    data-open-hint=""
                                    className={cn(
                                      "hidden sm:flex",
                                      ledgerOpenHintClass,
                                    )}
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="mt-4 flex items-end justify-between gap-3">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/80 dark:text-emerald-300/80">
                                  {t("ledgerEntry.lastOpened", {
                                    defaultValue: "Last opened",
                                  })}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {formatLastAccessed(ledger.last_accessed)}
                                </p>
                              </div>
                              {!isSelectionMode && (
                                <div
                                  data-open-hint=""
                                  className={cn(
                                    "flex sm:hidden",
                                    ledgerOpenHintClass,
                                  )}
                                >
                                  <ChevronRight className="h-4 w-4" />
                                </div>
                              )}
                              {isSelectionMode && (
                                <span className="text-sm font-medium text-muted-foreground">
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
                          </div>
                        </div>
                      </ThemedCardContent>
                    </ThemedCard>
                  )}
                </SwipeableCard>
              );
            })}

            <ThemedCard
              className={cn(
                "cursor-pointer rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 transition-all hover:border-emerald-500 hover:bg-emerald-100/40 dark:border-emerald-800 dark:bg-emerald-950/15 dark:hover:bg-emerald-900/25",
                filteredLedgers.length === 0 && ledgers.length > 0
                  ? "mx-auto w-full max-w-md md:col-span-2"
                  : "",
              )}
              onClick={() => setIsCreateOpen(true)}
            >
              <ThemedCardContent className="flex items-center gap-4 p-4 sm:p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                  <Plus className="h-6 w-6" />
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-base font-semibold text-foreground">
                    {t("ledgerEntry.createTitle", {
                      defaultValue: "Create new ledger",
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("ledgerEntry.createHint", {
                      defaultValue:
                        "Separate personal, family, or business budgets cleanly.",
                    })}
                  </p>
                </div>
              </ThemedCardContent>
            </ThemedCard>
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
                      defaultValue: "Restore a JSON or encrypted export.",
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
                onClick={() => setIsGenerateConfirmOpen(true)}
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

      {!isHomepageMobilePreview && <SiteFooter />}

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
        isNewLedger={true}
      />

      <PasswordDialog
        isOpen={isImportPasswordOpen}
        onOpenChange={setIsImportPasswordOpen}
        onConfirm={handleImportEncryptedParams}
        title={t("ledgerEntry.decrypt.title", {
          defaultValue: "Decrypt Backup",
        })}
        description={t("ledgerEntry.decrypt.description", {
          defaultValue:
            "This file is encrypted. Please enter the password to restore your data.",
        })}
        confirmText={t("ledgerEntry.decrypt.confirm", {
          defaultValue: "Decrypt & Import",
        })}
      />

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
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("ledgerEntry.delete.confirm", {
                defaultValue: "Delete Permanently",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {continueWithoutCopyDialog}
      <EraseAllDataDialog
        ledgerCount={ledgers.length}
        isOpen={isGenerateConfirmOpen}
        onOpenChange={setIsGenerateConfirmOpen}
        onConfirm={handleGenerateDemoData}
        title={t("ledgerEntry.demoDialog.title", {
          defaultValue: "Generate new demo data?",
        })}
        description={t("ledgerEntry.demoDialog.description", {
          defaultValue:
            "Replaces all your data (ledgers, transactions, budgets) with demo data. This can't be undone.",
        })}
        confirmText={t("ledgerEntry.demoDialog.confirm", {
          defaultValue: "Generate Data",
        })}
      />

      <GlobalProgressDialog />
    </div>
  );
};

export default LedgerEntryPage;
