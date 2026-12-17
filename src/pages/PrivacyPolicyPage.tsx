import { Link } from "react-router-dom";
import { useTheme } from "@/components/theme-provider";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Database,
  ExternalLink,
  FolderArchive,
  Globe,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";
import SiteFooter from "@/components/SiteFooter";
import BrandLockup from "@/components/BrandLockup";
import {
  GITHUB_REPO_ISSUES_URL,
  GITHUB_REPO_URL,
  SECURITY_POLICY_URL,
} from "@/utils/feedbackLinks";

import {
  aiDataFlows,
  aiProviders,
  aiSection,
  contactSection,
  policySections,
  privacyHero,
  privacySummary,
  type ContactLinkKey,
} from "@/data/privacyPolicyContent";

// The words live in `src/data/privacyPolicyContent.ts`, which the website
// build also writes out as plain HTML (`dist/privacy.html`).
const sectionIcons: Record<string, LucideIcon> = {
  Overview: ShieldCheck,
  "What the app stores locally": Database,
  "What Vaulted Money collects, and how": Database,
  "Optional AI categorization": Brain,
  "When data may leave your device": Globe,
  "Backups, exports, and sync": FolderArchive,
  "Retention, deletion and withdrawing consent": Trash2,
  "Security and your choices": Lock,
};

const contactLinks: Record<ContactLinkKey, string> = {
  repo: GITHUB_REPO_URL,
  issues: GITHUB_REPO_ISSUES_URL,
  security: SECURITY_POLICY_URL,
};

const subheading = "text-base font-semibold text-slate-900 dark:text-slate-100";

/** `embedded`: shown inside a dialog, so no page header, back button or footer. */
const PrivacyPolicyPage = ({ embedded = false }: { embedded?: boolean }) => {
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
              aria-label="Vaulted Money home"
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
                aria-label="Toggle theme"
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
                  Open app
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
                Back
              </Link>
            </Button>
          )}

          <div className="max-w-6xl">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              {privacyHero.eyebrow}
            </p>
            <h1 className="app-gradient-title max-w-4xl text-4xl font-black leading-[1.02] tracking-normal sm:text-5xl">
              {privacyHero.title}
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
              {privacyHero.updated}
            </p>
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 shadow-sm dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-50">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/80 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-200">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold">
                    {privacySummary.title}
                  </h2>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">
                    {privacySummary.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:py-12">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          {policySections.map((section) => {
            const Icon = sectionIcons[section.title] ?? ShieldCheck;
            return (
              <article
                key={section.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <Icon className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                  </div>
                  <h2 className="app-gradient-title text-xl font-semibold">
                    {section.title}
                  </h2>
                </div>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      <section
        id={aiSection.id}
        className="px-4 pb-10 sm:pb-12"
        aria-labelledby="third-party-ai-title"
      >
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
              <Brain className="h-5 w-5 text-slate-800 dark:text-slate-100" />
            </div>
            <h2
              id="third-party-ai-title"
              className="app-gradient-title text-2xl font-bold"
            >
              {aiSection.title}
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            <p>{aiSection.intro}</p>

            <h3 className={subheading}>{aiSection.flowsHeading}</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-900 dark:border-slate-700 dark:text-slate-100">
                    <th scope="col" className="py-2 pr-4 font-semibold">
                      {aiSection.flowColumns[0]}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-semibold">
                      {aiSection.flowColumns[1]}
                    </th>
                    <th scope="col" className="py-2 font-semibold">
                      {aiSection.flowColumns[2]}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {aiDataFlows.map((flow) => (
                    <tr
                      key={flow.when}
                      className="border-b border-slate-100 align-top dark:border-slate-800"
                    >
                      <th scope="row" className="py-2 pr-4 font-medium">
                        {flow.when}
                      </th>
                      <td className="py-2 pr-4">{flow.what}</td>
                      <td className="py-2">{flow.who}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              <strong>{aiSection.neverSent.label}</strong>{" "}
              {aiSection.neverSent.text}
            </p>

            <h3 className={subheading}>{aiSection.providersHeading}</h3>
            <p>{aiSection.providersIntro}</p>
            <ul className="space-y-1">
              {aiProviders.map((provider) => (
                <li key={provider.name}>
                  <strong>{provider.name}</strong>{" "}
                  <span className="font-mono text-xs">{provider.address}</span>{" "}
                  <a
                    href={provider.policyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4"
                  >
                    privacy policy
                  </a>
                </li>
              ))}
              <li>
                <strong>{aiSection.customProvider.label}</strong>{" "}
                {aiSection.customProvider.text}
              </li>
            </ul>

            <h3 className={subheading}>{aiSection.permissionHeading}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {aiSection.permissionPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <h3 className={subheading}>{aiSection.protectionHeading}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {aiSection.protectionPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <h3 className={subheading}>{aiSection.afterHeading}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {aiSection.afterPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <h3 className={subheading}>{aiSection.agentHeading}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {aiSection.agentPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50 px-4 py-10 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl">
          <h2 className="app-gradient-title text-2xl font-bold tracking-normal sm:text-3xl">
            {contactSection.title}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {contactSection.cards.map((card) => (
              <a
                key={card.key}
                href={contactLinks[card.key]}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{card.title}</h3>
                  <ExternalLink className="h-4 w-4 text-slate-500" />
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {card.text}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {!embedded && <SiteFooter />}
    </main>
  );
};

export default PrivacyPolicyPage;
