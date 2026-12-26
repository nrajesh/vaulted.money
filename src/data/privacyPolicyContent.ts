/**
 * The words of the privacy policy, kept apart from how they are shown.
 *
 * Two things read this file:
 * - `src/pages/PrivacyPolicyPage.tsx` draws the page people see.
 * - `src/data/staticPrivacyPolicyHtml.ts` writes the same words as plain HTML into
 *   the website build (`dist/privacy.html`), so a checker that does not run
 *   scripts (a store reviewer's crawler, a search engine, a link preview) still
 *   reads the policy. The app is a script-rendered page, so without that copy
 *   `/privacy` is an empty shell to them.
 *
 * Plain data only: no React, no aliased imports. The build config loads it.
 */

export const PRIVACY_LAST_UPDATED = "December 14, 2026";

export const privacyHero = {
  eyebrow: "Privacy Policy",
  title: "How Vaulted Money handles your data",
  updated: `Last updated on ${PRIVACY_LAST_UPDATED}.`,
};

export const privacySummary = {
  title: "In short",
  points: [
    "Your money records stay on your device.",
    "There is no Vaulted Money account and nothing to sign in to.",
    "No tracking, no analytics and no ads.",
    "Nobody at Vaulted Money can see your records.",
    "AI help is optional and off until you turn it on.",
    "If you use it, payee, category and sub-category names go straight from your device to the AI company you pick, and only after you say yes.",
    "You can say no, or take your permission back, at any time.",
  ],
};

export type PrivacySection = { title: string; points: string[] };

export const policySections: PrivacySection[] = [
  {
    title: "Overview",
    points: [
      "Vaulted Money is a finance tracker that keeps your data on your device.",
      "Your ledgers, transactions, budgets, categories and settings are not kept on our servers.",
      "You do not need an account to use it.",
      "We do not run a cloud service that holds your records.",
    ],
  },
  {
    title: "What the app stores locally",
    points: [
      "Ledgers, accounts, transactions, budgets, scheduled transactions, categories and sub-categories.",
      "Your settings, saved exchange rates, AI provider settings and backup settings.",
      "On the web this lives in your browser’s storage. In the desktop and phone apps it may also live in the app’s own storage and in folders you choose to use.",
    ],
  },
  {
    title: "What Vaulted Money collects, and how",
    points: [
      "We collect nothing. The app has no analytics, ads or tracking.",
      "The only information the app works with is what you type or import yourself.",
      "It stays on your device and is used only to show you your books, reports and budgets.",
      "Data leaves your device only through the features listed under “When data may leave your device”. You start each one yourself.",
      "The only one that involves your records and a third party is the optional AI feature, which asks your permission first.",
    ],
  },
  {
    title: "Optional AI categorization",
    points: [
      "AI is off until you turn it on.",
      "Nothing is sent until you add a provider and allow it on a screen that names the provider and lists what would be sent.",
      "Vaulted Money has no AI of its own. Requests go straight from your device to the provider you chose.",
      "The details are under “Third-party AI services” below.",
    ],
  },
  {
    title: "When data may leave your device",
    points: [
      "AI category suggestions, only after you allow them (see below).",
      "Refreshing exchange rates from Frankfurter. This sends only a currency code, never your records.",
      "Exporting a backup, or saving one in a cloud-synced folder that you control.",
      "Opening GitHub links for support, bug reports or security reports. What you post there is governed by GitHub and by what you choose to share.",
    ],
  },
  {
    title: "Backups, exports, and sync",
    points: [
      "You can make plain or password-protected backups and restore them later.",
      "A backup or export is stored wherever you put it. That place’s own rules apply, not ours.",
      "Keeping exported files, backup passwords and connected folders safe is up to you.",
    ],
  },
  {
    title: "Retention, deletion and withdrawing consent",
    points: [
      "We hold none of your data, so there is nothing on our side to keep or delete.",
      "Your records stay on your device until you remove them: delete a ledger, clear the app’s data, or uninstall the app.",
      "You can take back your permission for an AI provider at any time under AI & agents (Withdraw permission on the provider). Removing the provider or turning AI off does the same.",
      "Data a provider has already received is kept under that provider’s own terms. To ask for it to be deleted, contact that provider; its privacy policy is linked in “Third-party AI services” below.",
      "We cannot delete it for you, because we never receive it.",
    ],
  },
  {
    title: "Security and your choices",
    points: [
      "No software is perfectly secure. Keeping data on your device means no server of ours can be breached, but a lost, shared or compromised device, or cleared browser storage, can still affect your data.",
      "To share less: keep AI off, withdraw permission for any provider, remove stored API keys, delete ledgers you no longer need, clear local app data, and delete exported backups you no longer want.",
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
    when: "You tap Ask AI on a scanned bill",
    what: "The text read from that one bill, with everything printed on it: amounts, dates, the shop's name and any account or card numbers. The picture or PDF itself is not sent. The permission screen says this each time.",
    who: "The same provider.",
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
    "This is the one place your records can go to another company. It is optional, off by default, and never starts on its own.",
  flowsHeading: "What is sent, and to whom",
  flowColumns: ["When", "What is sent", "Who receives it"],
  neverSent: {
    label: "Never sent:",
    text: "amounts, dates, balances, account names, notes, or any other part of your ledger. The one exception is the text of a bill you ask AI to read, described above.",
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
    "Your API key stays on your device and is left out of exports. iPhone keeps it in the Keychain and Android protects it with the Keystore; the web and desktop apps keep it unencrypted in the app’s storage.",
    "We expect each provider to give this data the same or equal protection as this policy: keep it confidential, use it only to answer your request, and not sell it. We cannot verify or control this.",
  ],
  afterHeading: "After it is sent",
  afterPoints: [
    "Once data reaches a provider, that provider’s own terms apply. They are linked above for the listed providers; for a custom address, ask whoever runs it.",
    "Vaulted Money does not run these services. It does not control, and is not responsible for, how a provider stores, uses (including to improve its products) or shares the data.",
    "Terms can differ by plan, so check yours before you allow sending.",
    "For full control, use a model on your own computer (desktop app). It sends nothing to a third party.",
  ],
  agentHeading: "Connecting an AI agent (desktop app only)",
  agentPoints: [
    "The desktop app can run a local interface that an AI agent on the same computer, such as Claude or Codex, can use if you turn it on.",
    "Vaulted Money sends nothing to that agent. The agent reads what you ask it to read, then sends it to its own AI provider under that provider’s terms.",
    "This is not available in the iPhone, iPad or Android apps.",
  ],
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
