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

const policySections = [
  {
    icon: ShieldCheck,
    title: "Overview",
    body: [
      "Vaulted Money is a privacy-first, local-first finance tracker. It is designed so that your ledgers, transactions, budgets, categories, and most preferences stay on your device rather than on our servers.",
      "We do not require you to create a Vaulted Money account to use the app. We also do not run a hosted cloud ledger service for your financial records.",
    ],
  },
  {
    icon: Database,
    title: "What the app stores locally",
    body: [
      "Depending on which features you use, Vaulted Money can store ledger names, accounts, transactions, budgets, scheduled transactions, categories, sub-categories, app preferences, exchange-rate caches, AI provider settings, and backup configuration on your device.",
      "In the web app, this data is primarily stored in your browser storage, including IndexedDB and local storage. In desktop and mobile app shells, local data may also be stored through the app container and local filesystem features you choose to enable.",
    ],
  },
  {
    icon: Database,
    title: "What Vaulted Money collects, and how",
    body: [
      "The developer of Vaulted Money collects nothing. The app has no analytics, advertising or tracking code, no Vaulted Money account and no server of ours that receives your data.",
      "The information the app works with is what you type or import: ledgers, accounts, transactions, payees, categories, budgets, scheduled transactions and your settings. It is stored only on your device and is used only to show you your books, reports and budgets.",
      'Data leaves your device only through the features listed under "When data may leave your device", each of which you start yourself. The only exchange with a third party that involves your records is the optional AI feature, which needs your permission first.',
    ],
  },
  {
    icon: Brain,
    title: "Optional AI categorization",
    body: [
      "AI features are off until you turn them on, and nothing is sent to any AI service until you have added a provider and allowed it on a screen that names the provider and lists exactly what would be sent.",
      'Vaulted Money has no AI service of its own and no server that receives your data. Requests go straight from your device to the provider you chose. The full details are in "Third-party AI services" below.',
    ],
  },
  {
    icon: Globe,
    title: "When data may leave your device",
    body: [
      "Your data can leave your device when you choose features that require external communication: AI category suggestions (only after you allow them, see below), refreshing exchange rates from Frankfurter (this sends no ledger data, only the base currency code), exporting backups, or using a cloud-synced folder that you control for continuity.",
      "If you open GitHub links for support, bug reports, or security disclosures, any information you submit there is governed by GitHub and whatever details you choose to share.",
    ],
  },
  {
    icon: FolderArchive,
    title: "Backups, exports, and sync",
    body: [
      "Vaulted Money lets you create plain or encrypted backups and import them later. If you export a backup, save a file to a shared folder, or use a cloud-synced directory, that copy is stored wherever you place it and is governed by that storage provider or device setup.",
      "You are responsible for protecting exported files, backup passwords, and access to any folders you connect to the app.",
    ],
  },
  {
    icon: Lock,
    title: "Security and your choices",
    body: [
      "No software can promise perfect security. Local-first storage reduces server exposure, but your data can still be affected by device compromise, shared-device access, browser resets, or deletion of local storage.",
      "You can limit data sharing by keeping AI features disabled, withdrawing your permission for any AI provider, removing stored API keys, deleting ledgers you no longer need, clearing local app data, and removing exported backup files under your control.",
    ],
  },
];

const aiDataFlows = [
  {
    when: "You ask for category suggestions",
    what: "Payee names (for example “Corner Cafe”) and the names of your categories and sub-categories. In the list you are told how many names are sent.",
    who: "The AI provider you chose and allowed, at the address shown on the permission screen.",
  },
  {
    when: "You test a connection",
    what: "Your API key and a short test message (“Say Success if you can read this”).",
    who: "The same provider.",
  },
  {
    when: "You load a provider's list of models",
    what: "Your API key.",
    who: "The same provider.",
  },
];

const aiProviders = [
  {
    name: "OpenAI",
    address: "api.openai.com",
    policyUrl: "https://openai.com/policies/privacy-policy",
  },
  {
    name: "Google Gemini",
    address: "generativelanguage.googleapis.com",
    policyUrl: "https://policies.google.com/privacy",
  },
  {
    name: "Anthropic",
    address: "api.anthropic.com",
    policyUrl: "https://www.anthropic.com/legal/privacy",
  },
  {
    name: "Mistral",
    address: "api.mistral.ai",
    policyUrl: "https://legal.mistral.ai/terms/privacy-policy",
  },
  {
    name: "Perplexity",
    address: "api.perplexity.ai",
    policyUrl: "https://www.perplexity.ai/hub/legal/privacy-policy",
  },
];

const PrivacyPolicyPage = () => {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <main className="min-h-screen bg-background pt-20 text-foreground sm:pt-24">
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
            <Button asChild variant="outline" className="hidden sm:inline-flex">
              <Link to="/ledgers">
                Open app
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-[linear-gradient(180deg,hsl(var(--background)),rgba(248,250,252,0.72))] px-4 py-10 dark:border-slate-800 dark:bg-[linear-gradient(180deg,hsl(var(--background)),hsl(var(--secondary)/0.45))]">
        <div className="mx-auto max-w-6xl">
          <Button asChild variant="ghost" className="mb-4 -ml-3">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>

          <div className="max-w-6xl">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Privacy Policy
            </p>
            <h1 className="app-gradient-title max-w-4xl text-4xl font-black leading-[1.02] tracking-normal sm:text-5xl">
              How Vaulted Money handles your data
            </h1>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
              Last updated on December 3, 2026. This policy is based on the
              current behavior of Vaulted Money as a local-first budgeting and
              finance app.
            </p>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
              The short version: your financial records stay local by default.
              If you optionally enable a third-party AI provider to suggest
              categories, the payee names and category names involved can be
              sent directly from your device to that provider, but only after
              you allow it on a screen that names the provider and says what
              would be sent.
            </p>
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 shadow-sm dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-50">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/80 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-200">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold">
                    Local-first privacy statement
                  </h2>
                  <p className="mt-2 text-sm leading-7">
                    Vaulted Money is designed without centralized financial-data
                    collection, without a required Vaulted Money sign-in, and
                    without transfer of personally identifiable information to a
                    Vaulted Money server. You keep ownership and control of the
                    information you enter.
                  </p>
                  <p className="mt-2 text-sm leading-7">
                    Vaulted Money does not claim ownership of, control, or
                    accept responsibility for information you choose to share
                    with any third-party app, browser extension, plugin, AI
                    provider, storage service, or other external tool.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:py-12">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          {policySections.map((section) => (
            <article
              key={section.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                  <section.icon className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                </div>
                <h2 className="app-gradient-title text-xl font-semibold">
                  {section.title}
                </h2>
              </div>
              <div className="space-y-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        id="third-party-ai"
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
              Third-party AI services
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
            <p>
              This section is about the one place where Vaulted Money can send
              part of your records to a company other than you. It is optional,
              off by default, and never starts on its own.
            </p>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              What is sent, and to whom
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-900 dark:border-slate-700 dark:text-slate-100">
                    <th scope="col" className="py-2 pr-4 font-semibold">
                      When
                    </th>
                    <th scope="col" className="py-2 pr-4 font-semibold">
                      What is sent
                    </th>
                    <th scope="col" className="py-2 font-semibold">
                      Who receives it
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
              <strong>Never sent:</strong> amounts, dates, balances, account
              names, notes, or any other part of your ledger.
            </p>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              The providers you can choose
            </h3>
            <p>
              The app sends requests only to the address of the provider you
              added. Its name and address are shown on the permission screen.
            </p>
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
                <strong>A custom address</strong> that you type in, for a model
                you run yourself or a service of your choice. Whoever runs that
                address receives the data. A model on your own computer or home
                network is available in the desktop app only.
              </li>
            </ul>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Your permission comes first
            </h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                AI is off until you turn it on and add a provider. Hosted
                providers need your own API key.
              </li>
              <li>
                Before anything is sent, a screen names the provider and its
                address, lists what would be sent, and asks Allow or Don&apos;t
                allow. If you don&apos;t allow, nothing is sent.
              </li>
              <li>
                Your answer stays on your device and applies to that address.
              </li>
              <li>
                Withdraw it any time under AI &amp; agents (Withdraw permission
                on the provider). Removing the provider or turning AI off
                withdraws it too.
              </li>
              <li>
                Each category run says how many payee names it sends, and to
                whom.
              </li>
            </ul>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              How your data is protected
            </h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Only the data listed above is sent, only with your permission.
              </li>
              <li>
                It goes straight from your device to the provider&apos;s
                address, over HTTPS for the providers listed. No Vaulted Money
                server is in between.
              </li>
              <li>
                Your API key stays on your device and is left out of exports.
              </li>
              <li>
                We expect each provider to give this data the same or equal
                protection as this policy: keep it confidential, use it only to
                answer your request, and not sell it. We cannot verify or
                control this.
              </li>
            </ul>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              After it is sent
            </h3>
            <p>
              Once data reaches a provider, that provider&apos;s own terms apply
              (linked above for the listed providers; for a custom address, ask
              whoever runs it). Vaulted Money does not run these services and
              does not control, and is not responsible for, how a provider
              stores, uses (including to improve its products) or shares the
              data. Terms can differ by plan, so check yours before you allow
              sending.
            </p>
            <p>
              For full control, use a model on your own computer (desktop app).
              It sends nothing to a third party.
            </p>

            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Connecting an AI agent (desktop app only)
            </h3>
            <p>
              The desktop app can run a local interface that an AI agent on the
              same computer, such as Claude or Codex, can use if you turn it on.
              Vaulted Money does not send anything to that agent. The agent app
              reads what you ask it to read, and then sends it to its own AI
              provider under that provider&apos;s terms. This is not available
              in the iPhone, iPad or Android apps.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50 px-4 py-10 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl">
          <h2 className="app-gradient-title text-2xl font-bold tracking-normal sm:text-3xl">
            Contact and transparency
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Source code</h3>
                <ExternalLink className="h-4 w-4 text-slate-500" />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Review the public repository, roadmap, and implementation
                details.
              </p>
            </a>

            <a
              href={GITHUB_REPO_ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Support and feedback</h3>
                <ExternalLink className="h-4 w-4 text-slate-500" />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Report bugs, request features, or ask product questions through
                GitHub.
              </p>
            </a>

            <a
              href={SECURITY_POLICY_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Security disclosures</h3>
                <ExternalLink className="h-4 w-4 text-slate-500" />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                Use the security policy for responsible disclosure of
                vulnerabilities.
              </p>
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
};

export default PrivacyPolicyPage;
