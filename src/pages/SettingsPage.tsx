import { AmountEntryCard } from "@/components/settings/AmountEntryCard";
import { AppLockCard } from "@/components/security/AppLockCard";
import { QuickHideCard } from "@/components/security/QuickHideCard";
import * as React from "react";
import {
  SettingsGroup,
  SettingsLinkRow,
  SettingsRow,
} from "@/components/settings/SettingsList";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrency } from "@/contexts/CurrencyContext";
import { showSuccess } from "@/utils/toast";
import { ManageLedgerDialog } from "@/components/dialogs/ManageLedgerDialog";
import { useLedger } from "@/contexts/LedgerContext";
import { useSyncConfig } from "@/hooks/useSyncConfig";
import { SyncSecurityPanel } from "@/components/settings/SyncSecurityPanel";
import { Switch } from "@/components/ui/switch";
import {
  Info,
  FolderOpen,
  ShieldAlert,
  Scale,
  Heart,
  Download,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { SiteFooterContent } from "@/components/SiteFooter";
import { cn } from "@/lib/utils";
import { isAppBuild } from "@/utils/appBuild";
import { isElectron } from "@/utils/electron";
import { getAppVersion } from "@/utils/appVersion";
import { BrowserHint } from "@/components/BrowserHint";
import { useTranslation } from "react-i18next";
import { folderLabel } from "@/lib/nativeFolder";

const SettingsPage = () => {
  const { t } = useTranslation();
  const { selectedCurrency, setCurrency, availableCurrencies } = useCurrency();
  const { activeLedger, updateLedgerDetails } = useLedger();
  const syncConfig = useSyncConfig();

  const [isManageLedgerOpen, setIsManageLedgerOpen] = React.useState(false);
  const [isCreateLedgerOpen, setIsCreateLedgerOpen] = React.useState(false);

  const handleCurrencyChange = async (value: string) => {
    setCurrency(value);
    if (activeLedger) {
      try {
        await updateLedgerDetails(activeLedger.id, { currency: value });
      } catch (error) {
        console.error("Failed to update ledger currency:", error);
      }
    }
    showSuccess(
      t("settings.page.currencySet", {
        currency: value,
        defaultValue: "Default currency set to {{currency}}.",
      }),
    );
  };

  return (
    <div className="page-container">
      {/* Left aligned with the tab strip above. From 1024px the two sections
          sit side by side, so a wide screen is used instead of left empty. */}
      <div className="w-full space-y-8">
        <div className="app-page-header flex flex-col items-start justify-between md:flex-row md:items-center">
          <div>
            <h1 className="app-gradient-title app-page-title">
              {t("layout.nav.settings", { defaultValue: "Settings" })}
            </h1>
            <p className="app-page-about">
              {t("appSettings.subtitle", {
                defaultValue:
                  "Settings for the open ledger come first, then the ones that apply to every ledger on this device.",
              })}
            </p>
          </div>
        </div>

        <div className="space-y-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
          <section
            aria-labelledby="settings-this-ledger"
            className="min-w-0 space-y-3"
          >
            <h2 id="settings-this-ledger" className="text-lg font-semibold">
              {activeLedger
                ? t("appSettings.thisLedger", {
                    name: activeLedger.name,
                    defaultValue: "This ledger: {{name}}",
                  })
                : t("appSettings.thisLedgerNone", {
                    defaultValue: "This ledger",
                  })}
            </h2>
            {activeLedger ? (
              <SettingsGroup>
                <SettingsRow
                  title={t("settings.cards.currency.title", {
                    defaultValue: "Default currency",
                  })}
                  htmlFor="settings-currency"
                  control={
                    <Select
                      value={selectedCurrency}
                      onValueChange={handleCurrencyChange}
                    >
                      <SelectTrigger
                        id="settings-currency"
                        className="w-full sm:w-[220px] bg-white/80 dark:bg-slate-950/50 border-slate-300 dark:border-input text-slate-900 dark:text-slate-100"
                      >
                        <SelectValue
                          placeholder={t(
                            "dialogs.missingCurrency.selectCurrency",
                            { defaultValue: "Select currency" },
                          )}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {availableCurrencies.map((currency) => (
                          <SelectItem key={currency.code} value={currency.code}>
                            {currency.name} ({currency.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  }
                />
                <SettingsRow
                  title={t("settings.cards.ledger.title", {
                    defaultValue: "Ledger settings",
                  })}
                  control={
                    // Side by side on a phone too: stacked, each button left
                    // 40% of its row empty.
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                      <Button
                        onClick={() => setIsManageLedgerOpen(true)}
                        className="h-auto min-h-11 whitespace-normal bg-primary text-primary-foreground"
                      >
                        {t("settings.cards.ledger.edit", {
                          defaultValue: "Edit current ledger",
                        })}
                      </Button>
                      <Button
                        onClick={() => setIsCreateLedgerOpen(true)}
                        variant="outline"
                        className="h-auto min-h-11 whitespace-normal"
                      >
                        {t("settings.cards.ledger.create", {
                          defaultValue: "Create new ledger",
                        })}
                      </Button>
                    </div>
                  }
                />
              </SettingsGroup>
            ) : (
              <SettingsGroup>
                <SettingsRow
                  title={t("appSettings.noLedger", {
                    defaultValue:
                      "No ledger is open. Open one to change its currency and details.",
                  })}
                  control={
                    <Button
                      asChild
                      variant="outline"
                      className="h-auto min-h-11 whitespace-normal"
                    >
                      <Link to="/ledgers">
                        {t("appSettings.chooseLedger", {
                          defaultValue: "Choose a ledger",
                        })}
                      </Link>
                    </Button>
                  }
                />
              </SettingsGroup>
            )}
            {/* Sync. The id is a stable hook for the marketing video scripts
                (marketing/search-demo/videos/sync*.json). */}
            <SettingsGroup id="settings-sync">
              <SettingsRow
                title={t("settings.sync.title", {
                  defaultValue: "Cross-device continuity",
                })}
                description={t("settings.sync.description", {
                  defaultValue:
                    "Keep your data in sync across devices by choosing a shared location.",
                })}
                control={
                  syncConfig.folderSyncSupported ? (
                    <Switch
                      aria-label={t("settings.sync.toggle", {
                        defaultValue: "Automatically sync across devices",
                      })}
                      checked={syncConfig.config.autoSyncEnabled}
                      onCheckedChange={(checked) =>
                        syncConfig.toggleAutoSync(checked)
                      }
                    />
                  ) : undefined
                }
              >
                {/* No folder picker here (Safari, Firefox, most phone
                    browsers): the location field, the steps and the
                    passphrase panel would all be dead ends, so only the
                    reason is shown. */}
                {!syncConfig.folderSyncSupported && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.sync.unsupported", {
                        defaultValue:
                          "Your browser does not support local folder sync. Please use Chrome, Edge, or the Vaulted Money desktop app.",
                      })}
                    </p>
                    <BrowserHint className="text-sm text-muted-foreground" />
                  </>
                )}
                {syncConfig.folderSyncSupported &&
                  syncConfig.config.autoSyncEnabled && (
                    <div className="space-y-4">
                      <div className="max-w-xl space-y-2">
                        <Label>
                          {t("settings.sync.location", {
                            defaultValue: "Sync location",
                          })}
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant={
                              syncConfig.config.syncDirectoryHandle
                                ? "secondary"
                                : "outline"
                            }
                            onClick={async () => {
                              if (await syncConfig.selectFolder()) {
                                showSuccess(
                                  t("settings.sync.folderUpdated", {
                                    defaultValue:
                                      "Sync folder location updated.",
                                  }),
                                );
                              }
                            }}
                            className="h-auto min-h-11 min-w-0 flex-1 justify-start whitespace-normal font-normal"
                          >
                            <FolderOpen className="mr-2 h-4 w-4 shrink-0" />
                            <span className="min-w-0 break-all text-left">
                              {syncConfig.config.syncDirectoryHandle
                                ? syncConfig.isElectron ||
                                  syncConfig.isCapacitor
                                  ? folderLabel(
                                      syncConfig.config
                                        .syncDirectoryHandle as unknown as string,
                                    )
                                  : (
                                      syncConfig.config
                                        .syncDirectoryHandle as FileSystemDirectoryHandle
                                    ).name
                                : t("settings.sync.selectFolder", {
                                    defaultValue: "Select folder",
                                  })}
                            </span>
                          </Button>

                          {syncConfig.needsPermission && (
                            <Button
                              variant="destructive"
                              onClick={async () => {
                                if (await syncConfig.requestPermission()) {
                                  showSuccess(
                                    t("settings.sync.accessRestored", {
                                      defaultValue:
                                        "Access restored to sync folder.",
                                    }),
                                  );
                                }
                              }}
                              className="h-auto min-h-11 animate-pulse whitespace-normal"
                            >
                              <ShieldAlert className="mr-2 h-4 w-4" />
                              {t("settings.sync.grantAccess", {
                                defaultValue: "Grant access",
                              })}
                            </Button>
                          )}
                        </div>
                      </div>
                      <SyncSecurityPanel />
                    </div>
                  )}
              </SettingsRow>
            </SettingsGroup>
          </section>

          <section
            aria-labelledby="settings-all-ledgers"
            className="min-w-0 space-y-3"
          >
            <h2 id="settings-all-ledgers" className="text-lg font-semibold">
              {t("appSettings.allLedgers", {
                defaultValue: "Every ledger on this device",
              })}
            </h2>
            <div className="space-y-4">
              <AmountEntryCard />
              <AppLockCard />
              <QuickHideCard />
            </div>
          </section>
        </div>

        {/* About is short and wide: it runs under both columns so the page
            ends level instead of leaving the left column half empty. */}
        <div className="mt-8">
          <SettingsGroup
            title={t("settings.about.title", { defaultValue: "About" })}
            icon={Info}
          >
            {/* Selectable, so a reader can copy it into a bug report. */}
            <div
              className={cn(
                "flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6",
              )}
            >
              <span className="font-medium">
                {t("settings.about.version", { defaultValue: "Version" })}
              </span>
              <span
                className="select-text tabular-nums text-muted-foreground"
                data-testid="app-version"
              >
                v{getAppVersion()}
              </span>
            </div>
            {isElectron() && (
              // The desktop app never checks by itself: this only opens the
              // buyer's download page in the browser when asked.
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left text-sm font-medium hover:bg-accent sm:px-6"
                onClick={() =>
                  window.open("https://polar.sh/imaginest/portal", "_blank")
                }
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t("housekeeping.checkUpdates", {
                  defaultValue: "Check for updates",
                })}
              </button>
            )}
            <SettingsLinkRow to="/acknowledgments" icon={Scale}>
              {t("settings.about.licenses", {
                defaultValue: "Open source licenses",
              })}
            </SettingsLinkRow>
            {!Capacitor.isNativePlatform() && (
              <SettingsLinkRow to="/donate" icon={Heart}>
                {t("settings.about.support", {
                  defaultValue: "Support development",
                })}
              </SettingsLinkRow>
            )}
            {/* The footer's badges and links. Phones and the apps have no
                  footer, so they are here; the website's desktop footer
                  already shows them. */}
            <div
              className={cn("px-4 py-4 sm:px-6", !isAppBuild() && "md:hidden")}
            >
              <SiteFooterContent legalInDialog />
            </div>
          </SettingsGroup>
        </div>
      </div>

      <ManageLedgerDialog
        isOpen={isManageLedgerOpen}
        onOpenChange={setIsManageLedgerOpen}
        ledgerToEdit={activeLedger || undefined}
      />

      <ManageLedgerDialog
        isOpen={isCreateLedgerOpen}
        onOpenChange={setIsCreateLedgerOpen}
        ledgerToEdit={undefined}
      />
    </div>
  );
};

export default SettingsPage;
