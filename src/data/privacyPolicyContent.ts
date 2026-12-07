/**
 * The words of the privacy policy, kept apart from how they are shown.
 *
 * Two things read this file:
 * - `src/pages/PrivacyPolicyPage.tsx` draws the page people see.
 * - `scripts/staticPrivacyPolicy.ts` writes the same words as plain HTML into
 *   the website build (`dist/privacy.html`), so a checker that does not run
 *   scripts (a store reviewer's crawler, a search engine, a link preview) still
 *   reads the policy. The app is a script-rendered page, so without that copy
 *   `/privacy` is an empty shell to them.
 *
 * Plain data only: no React, no aliased imports. The build config loads it.
 */

export const PRIVACY_LAST_UPDATED = "December 7, 2026";

export const privacyHero = {
  eyebrow: "Privacy Policy",
  title: "How Vaulted Money handles your data",
  paragraphs: [
    `Last updated on ${PRIVACY_LAST_UPDATED}. This policy is based on the current behavior of Vaulted Money as a local-first budgeting and finance app.`,
    "The short version: your financial records stay local by default. If you optionally enable a third-party AI provider to suggest categories, the payee, category and sub-category names involved can be sent directly from your device to that provider, but only after you allow it on a screen that names the provider and says what would be sent.",
  ],
};

export const privacyStatement = {
  title: "Local-first privacy statement",
  paragraphs: [
    "Vaulted Money is designed without centralized financial-data collection, without a required Vaulted Money sign-in, and without transfer of personally identifiable information to a Vaulted Money server. You keep ownership and control of the information you enter.",
    "Vaulted Money does not claim ownership of, control, or accept responsibility for information you choose to share with any third-party app, browser extension, plugin, AI provider, storage service, or other external tool.",
  ],
};

export type PrivacySection = { title: string; body: string[] };

export const policySections: PrivacySection[] = [
  {
    title: "Overview",
    body: [
      "Vaulted Money is a privacy-first, local-first finance tracker. It is designed so that your ledgers, transactions, budgets, categories, and most preferences stay on your device rather than on our servers.",
      "We do not require you to create a Vaulted Money account to use the app. We also do not run a hosted cloud ledger service for your financial records.",
    ],
  },
  {
    title: "What the app stores locally",
    body: [
      "Depending on which features you use, Vaulted Money can store ledger names, accounts, transactions, budgets, scheduled transactions, categories, sub-categories, app preferences, exchange-rate caches, AI provider settings, and backup configuration on your device.",
      "In the web app, this data is primarily stored in your browser storage, including IndexedDB and local storage. In desktop and mobile app shells, local data may also be stored through the app container and local filesystem features you choose to enable.",
    ],
  },
  {
    title: "What Vaulted Money collects, and how",
    body: [
      "The developer of Vaulted Money collects nothing. The app has no analytics, advertising or tracking code, no Vaulted Money account and no server of ours that receives your data.",
      "The information the app works with is what you type or import: ledgers, accounts, transactions, payees, categories, budgets, scheduled transactions and your settings. It is stored only on your device and is used only to show you your books, reports and budgets.",
      'Data leaves your device only through the features listed under "When data may leave your device", each of which you start yourself. The only exchange with a third party that involves your records is the optional AI feature, which needs your permission first.',
    ],
  },
  {
    title: "Optional AI categorization",
    body: [
      "AI features are off until you turn them on, and nothing is sent to any AI service until you have added a provider and allowed it on a screen that names the provider and lists exactly what would be sent.",
      'Vaulted Money has no AI service of its own and no server that receives your data. Requests go straight from your device to the provider you chose. The full details are in "Third-party AI services" below.',
    ],
  },
  {
    title: "When data may leave your device",
    body: [
      "Your data can leave your device when you choose features that require external communication: AI category suggestions (only after you allow them, see below), refreshing exchange rates from Frankfurter (this sends no ledger data, only the base currency code), exporting backups, or using a cloud-synced folder that you control for continuity.",
      "If you open GitHub links for support, bug reports, or security disclosures, any information you submit there is governed by GitHub and whatever details you choose to share.",
    ],
  },
  {
    title: "Backups, exports, and sync",
    body: [
      "Vaulted Money lets you create plain or encrypted backups and import them later. If you export a backup, save a file to a shared folder, or use a cloud-synced directory, that copy is stored wherever you place it and is governed by that storage provider or device setup.",
      "You are responsible for protecting exported files, backup passwords, and access to any folders you connect to the app.",
    ],
  },
  {
    title: "Retention, deletion and withdrawing consent",
    body: [
      "The developer holds none of your data, so there is nothing on our side to keep or delete. Your records stay on your device until you remove them: delete a ledger, clear the app’s data, or uninstall the app.",
      "You can withdraw your permission for an AI provider at any time under AI & agents (Withdraw permission on the provider). Removing the provider or turning AI off withdraws it too.",
      "Data a provider has already received is held under that provider’s own terms. To ask for it to be deleted, contact that provider; its privacy policy is linked in “Third-party AI services” below. We cannot delete it for you because we never receive it.",
    ],
  },
  {
    title: "Security and your choices",
    body: [
      "No software can promise perfect security. Local-first storage reduces server exposure, but your data can still be affected by device compromise, shared-device access, browser resets, or deletion of local storage.",
      "You can limit data sharing by keeping AI features disabled, withdrawing your permission for any AI provider, removing stored API keys, deleting ledgers you no longer need, clearing local app data, and removing exported backup files under your control.",
    ],
  },
];

export const aiDataFlows = [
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

export const aiProviders = [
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

export const aiSection = {
  id: "third-party-ai",
  title: "Third-party AI services",
  intro:
    "This section is about the one place where Vaulted Money can send part of your records to a company other than you. It is optional, off by default, and never starts on its own.",
  flowsHeading: "What is sent, and to whom",
  flowColumns: ["When", "What is sent", "Who receives it"],
  neverSent: {
    label: "Never sent:",
    text: "amounts, dates, balances, account names, notes, or any other part of your ledger.",
  },
  providersHeading: "The providers you can choose",
  providersIntro:
    "The app sends requests only to the address of the provider you added. Its name and address are shown on the permission screen.",
  customProvider: {
    label: "A custom address",
    text: "that you type in, for a model you run yourself or a service of your choice. Whoever runs that address receives the data. A model on your own computer or home network is available in the desktop app only.",
  },
  permissionHeading: "Your permission comes first",
  permissionPoints: [
    "AI is off until you turn it on and add a provider. Hosted providers need your own API key.",
    "Before anything is sent, a screen names the provider and its address, lists what would be sent, and asks Allow or Don’t allow. If you don’t allow, nothing is sent.",
    "Your answer stays on your device and applies to that address.",
    "Withdraw it any time under AI & agents (Withdraw permission on the provider). Removing the provider or turning AI off withdraws it too.",
    "Each category run says how many payee names it sends, and to whom.",
  ],
  protectionHeading: "How your data is protected",
  protectionPoints: [
    "Only the data listed above is sent, only with your permission.",
    "It goes straight from your device to the provider’s address, over HTTPS for the providers listed. No Vaulted Money server is in between.",
    "Your API key stays on your device and is left out of exports.",
    "We expect each provider to give this data the same or equal protection as this policy: keep it confidential, use it only to answer your request, and not sell it. We cannot verify or control this.",
  ],
  afterHeading: "After it is sent",
  afterParagraphs: [
    "Once data reaches a provider, that provider’s own terms apply (linked above for the listed providers; for a custom address, ask whoever runs it). Vaulted Money does not run these services and does not control, and is not responsible for, how a provider stores, uses (including to improve its products) or shares the data. Terms can differ by plan, so check yours before you allow sending.",
    "For full control, use a model on your own computer (desktop app). It sends nothing to a third party.",
  ],
  agentHeading: "Connecting an AI agent (desktop app only)",
  agentParagraph:
    "The desktop app can run a local interface that an AI agent on the same computer, such as Claude or Codex, can use if you turn it on. Vaulted Money does not send anything to that agent. The agent app reads what you ask it to read, and then sends it to its own AI provider under that provider’s terms. This is not available in the iPhone, iPad or Android apps.",
};

export type ContactLinkKey = "repo" | "issues" | "security";

export const contactSection = {
  title: "Contact and transparency",
  cards: [
    {
      key: "repo" as ContactLinkKey,
      title: "Source code",
      text: "Review the public repository, roadmap, and implementation details.",
    },
    {
      key: "issues" as ContactLinkKey,
      title: "Support and feedback",
      text: "Report bugs, request features, or ask product questions through GitHub.",
    },
    {
      key: "security" as ContactLinkKey,
      title: "Security disclosures",
      text: "Use the security policy for responsible disclosure of vulnerabilities.",
    },
  ],
};
