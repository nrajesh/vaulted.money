import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/components/theme-provider";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  FileText,
  FolderArchive,
  KeyRound,
  Moon,
  Scale,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";
import SiteFooter from "@/components/SiteFooter";
import BrandLockup from "@/components/BrandLockup";
import { formatDisplayDate } from "@/utils/dateFormat";
import {
  TERMS_LAST_UPDATED,
  termsSections,
  termsSummaryKeys,
} from "@/data/termsContent";

const sectionIcons: Record<string, LucideIcon> = {
  asIs: FileText,
  backups: FolderArchive,
  access: KeyRound,
  liability: Scale,
  advice: AlertTriangle,
  who: Building2,
};

/** `embedded`: shown inside a dialog, so no page header, back button or footer. */
const TermsOfUsePage = ({ embedded = false }: { embedded?: boolean }) => {
  const { t, i18n } = useTranslation();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <main
      className={
        embedded
          ? "bg-background text-foreground"
          : "min-h-screen bg-background pt-20 text-foreground sm:pt-24"
      }
    >
      {!embedded && (
        <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/70 bg-white/90 pl-[calc(1rem+var(--safe-area-left))] pr-[calc(1rem+var(--safe-area-right))] shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/90">
          <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 sm:h-24">
            <Link
              to="/"
              className="flex min-w-0 items-center gap-3"
              aria-label={t("terms.page.home", {
                defaultValue: "Vaulted Money home",
              })}
            >
              <BrandLockup size="header" />
            </Link>

            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 rounded-full border border-slate-200 bg-white/80 shadow-sm backdrop-blur hover:bg-white dark:border-slate-700 dark:bg-slate-900/80 dark:hover:bg-slate-800"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                aria-label={t("terms.page.toggleTheme", {
                  defaultValue: "Toggle theme",
                })}
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-5 w-5 text-amber-400" />
                ) : (
                  <Moon className="h-5 w-5 text-slate-600" />
                )}
              </Button>
              <Button
                asChild
                variant="outline"
                className="hidden sm:inline-flex"
              >
                <Link to="/ledgers">
                  {t("terms.page.openApp", { defaultValue: "Open app" })}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </header>
      )}

      <section className="border-b border-slate-200 bg-[linear-gradient(180deg,hsl(var(--background)),rgba(248,250,252,0.72))] px-4 py-10 dark:border-slate-800 dark:bg-[linear-gradient(180deg,hsl(var(--background)),hsl(var(--secondary)/0.45))]">
        <div className="mx-auto max-w-6xl">
          {!embedded && (
            <Button asChild variant="ghost" className="mb-4 -ml-3">
              <Link to="/">
                <ArrowLeft className="h-4 w-4" />
                {t("terms.page.back", { defaultValue: "Back" })}
              </Link>
            </Button>
          )}

          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
            {t("terms.hero.eyebrow", { defaultValue: "Terms of use" })}
          </p>
          <h1 className="app-gradient-title max-w-4xl text-4xl font-black leading-[1.02] tracking-normal sm:text-5xl">
            {t("terms.hero.title", {
              defaultValue: "Using Vaulted Money, in plain words",
            })}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
            {t("terms.hero.updated", {
              defaultValue: "Last updated on {{date}}.",
              date: formatDisplayDate(TERMS_LAST_UPDATED, i18n.language),
            })}
          </p>
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950 shadow-sm dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-50">
            <h2 className="text-base font-semibold">
              {t("terms.summary.title", { defaultValue: "In short" })}
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">
              {termsSummaryKeys.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:py-12">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          {termsSections.map((section) => {
            const Icon = sectionIcons[section.id] ?? FileText;
            return (
              <article
                key={section.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <Icon className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                  </div>
                  <h2 className="app-gradient-title break-words text-xl font-semibold">
                    {t(`terms.sections.${section.id}.title`)}
                  </h2>
                </div>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {section.points.map((key) => (
                    <li key={key}>{t(key)}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {!embedded && <SiteFooter />}
    </main>
  );
};

export default TermsOfUsePage;
