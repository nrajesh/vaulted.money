/**
 * What the help drawer shows for each screen. Text is translated under
 * `helpDrawer.*` in `src/i18n/areas/helpDrawer.ts`; the English here is the
 * fallback. Each card may point at a section of the User Guide, which the
 * drawer previews in place (offline) with a link to the full guide.
 */

export const USER_GUIDE_URL =
  "https://github.com/nrajesh/vaulted.money/blob/main/documentation/USER_GUIDE.md";

export interface GuideSection {
  /** Heading anchor in USER_GUIDE.md. */
  anchor: string;
  title: string;
  summary: string;
}

export const GUIDE_SECTIONS = {
  core: {
    anchor: "core-concepts",
    title: "Core ideas",
    summary:
      "A ledger is a separate money book. Accounts are where money lives, payees are who it goes to or comes from, and categories say what it was for.",
  },
  transactions: {
    anchor: "transactions",
    title: "Transactions",
    summary:
      "Each transaction has a date, account, payee, category and amount. Spending is stored as a negative amount and income as positive.",
  },
  limits: {
    anchor: "account-limits-and-closed-accounts",
    title: "Limits and closed accounts",
    summary:
      "Edit an account to set Warn me below or to close it. An account turns red when it is under its limit, or when a payment of the coming week takes it there. Left empty the limit is 0, or a card's credit limit.",
  },
  schedules: {
    anchor: "scheduled-payments",
    title: "Scheduled payments",
    summary:
      "A schedule adds its payment on the day it is due, when the app is open. One that came due while it was closed waits at the top of Transactions for Add or Skip. Monthly and yearly ones can fall on a day such as the last weekday.",
  },
  order: {
    anchor: "changing-the-order-of-accounts",
    title: "Changing the order of accounts",
    summary:
      "On a touch screen the dots show only after you tap Rearrange, so scrolling never moves an account. Tap Done when you are finished.",
  },
  search: {
    anchor: "searching-and-filtering",
    title: "Searching in plain words",
    summary:
      'Type a sentence such as "groceries over 50 last month". The box lists what it understood, and nothing is applied until you pick it. Every filter you apply must match.',
  },
  csv: {
    anchor: "csv-import",
    title: "Importing bank files",
    summary:
      "Export a CSV file from your bank, then match its columns to date, amount, account, payee and category. Check a few rows afterwards before trusting the reports.",
  },
  budgets: {
    anchor: "budgets-and-reports",
    title: "Budgets and reports",
    summary:
      "Budgets compare your plan with what you actually spent. Reports answer questions like how much you spent this month or whether your savings are growing.",
  },
  ai: {
    anchor: "optional-ai-categorization",
    title: "Optional AI",
    summary:
      "AI can suggest categories using a service you choose and your own key. Only payee names are sent. Your key stays on this device and is never in backups.",
  },
  attachments: {
    anchor: "attached-bills",
    title: "Attached bills",
    summary:
      "Attach a photo or PDF of a bill to a transaction, or use Scan bill when adding one to read the date, total and payee on this device. Tap the clip on the row to view it.",
  },
  backups: {
    anchor: "backups",
    title: "Backups",
    summary:
      "Your data lives only on this device, so keep a backup before clearing browser data, switching devices or importing a large file. Encrypt it if it will sit in the cloud.",
  },
  sync: {
    anchor: "syncing-between-devices",
    title: "Syncing between devices",
    summary:
      "Each device reads and writes one folder that your own cloud service keeps in step. Set the same passphrase on each so the file is encrypted. The file of a bill you removed stays in that folder for 30 days, then goes.",
  },
  localApi: {
    anchor: "local-api-desktop-app",
    title: "Connecting other apps",
    summary:
      "The desktop app can let AI apps and your own scripts reach your data through a connection that only works on your own computer. It is off until you switch it on.",
  },
  privacy: {
    anchor: "privacy-model",
    title: "Your privacy",
    summary:
      "There is no Vaulted Money account or server. Your data stays on this device unless you export it or switch on an AI feature.",
  },
} satisfies Record<string, GuideSection>;

export type GuideSectionId = keyof typeof GUIDE_SECTIONS;

export interface HelpCard {
  guide: GuideSectionId | null;
  title: string;
  body: string;
}

export const HELP_CARDS = {
  glance: {
    guide: "core",
    title: "Your money at a glance",
    body: "The cards show your balances, recent spending and what's coming up next.",
  },
  search: {
    guide: "search",
    title: "Search in plain words",
    body: 'Try "groceries over 50 last month". Nothing is applied until you pick it.',
  },
  addTransaction: {
    guide: "transactions",
    title: "Add a transaction",
    body: "Use the + button. Pick the account and payee, then the category it was for.",
  },
  typeAmounts: {
    guide: "transactions",
    title: "Do the sum in the box",
    body: "Type 12.50+8.20 as an amount and the result is saved. Settings, Typing amounts, can fill in the decimals: 1234 becomes 12.34.",
  },
  attachBill: {
    guide: "attachments",
    title: "Keep the bill with it",
    body: "Open a transaction and use Attach file, or use Scan bill when adding one to read the date, total and payee.",
  },
  importBank: {
    guide: "csv",
    title: "Bring in your bank history",
    body: "Actions, then Import CSV, reads a bank file. Add its rows or replace your transactions.",
  },
  accounts: {
    guide: "core",
    title: "Where your money lives",
    body: "Add each bank account, card and cash wallet. Every transaction belongs to one account.",
  },
  accountColours: {
    guide: "limits",
    title: "What the colours mean",
    body: "Red: below its limit now or within a week. Orange: getting close. Grey: closed. Set the limit with Warn me below when you edit an account.",
  },
  dayTotals: {
    guide: "transactions",
    title: "Each day added up",
    body: "A day shows its total, without transfers. A payment to come is orange when it is due within 3 days, and red when it takes its account below the limit.",
  },
  reconcile: {
    guide: null,
    title: "Match your bank's balance",
    body: "If a balance is off, Actions, then Reconcile balance, adds one adjustment to fix it.",
  },
  setBudget: {
    guide: "budgets",
    title: "Set a limit",
    body: "Create a budget for a category, account or payee and watch how much is left.",
  },
  smartBudget: {
    guide: "budgets",
    title: "Let the app suggest budgets",
    body: "Smart create looks at your past spending and suggests realistic limits.",
  },
  calendar: {
    guide: "budgets",
    title: "Read the calendar",
    body: "Each day shows money in and out. Open a day to see the transactions behind it.",
  },
  repeats: {
    guide: "transactions",
    title: "Add it once, it repeats",
    body: "Set how often a bill or payday repeats. Starting it late is fine: you choose whether the missed payments are recorded too.",
  },
  missedPayments: {
    guide: "schedules",
    title: "Payments you missed",
    body: "If a scheduled payment came due while the app was closed, it waits at the top of Transactions. Add records it on its own day, Skip leaves it out.",
  },
  repeatDay: {
    guide: "schedules",
    title: "Pick the exact day",
    body: "Under Repeats, On the sets a day such as the last weekday or the second Tuesday. A payment on the 31st uses the last day of a shorter month.",
  },
  rearrange: {
    guide: "order",
    title: "Change the order",
    body: "On a phone or tablet, tap Rearrange at the bottom, drag the dots and tap Done. With a mouse, just drag the dots.",
  },
  reports: {
    guide: "budgets",
    title: "Simple or Detailed",
    body: "Simple reports answer everyday questions; Detailed ones break things down further. Both export to PDF or CSV.",
  },
  insights: {
    guide: "budgets",
    title: "Plan versus reality",
    body: "See which budgets are on track and where most of your money went.",
  },
  charts: {
    guide: "search",
    title: "Chart just what you need",
    body: 'Pick dates, or type a search like "dining this year", to focus the charts.',
  },
  categories: {
    guide: "core",
    title: "Categories and sub-categories",
    body: "Group spending like Food, then Groceries. Renaming one updates every transaction that uses it.",
  },
  payees: {
    guide: "core",
    title: "Keep payees tidy",
    body: 'Merge duplicates like "Corner Cafe" and "CORNER CAFE #12" so your reports add up.',
  },
  aiOptional: {
    guide: "ai",
    title: "AI is optional",
    body: "Nothing is sent until you switch AI on and set it up. You can turn it off at any time.",
  },
  connectApps: {
    guide: "localApi",
    title: "Use Claude or ChatGPT",
    body: "In the desktop app, connect an AI app and ask questions about your money in that app.",
  },
  demo: {
    guide: "core",
    title: "Try it with demo data",
    body: "Generate demo data to explore every feature with sample numbers. Reset clears everything.",
  },
  backup: {
    guide: "backups",
    title: "Back up before big changes",
    body: "Your data lives only on this device. Save a copy before switching devices or reinstalling.",
  },
  backupHolds: {
    guide: "attachments",
    title: "What a backup holds",
    body: "Every ledger and every bill still attached to a transaction. With bills it is a zip file. On a phone, the message afterwards says where it was saved.",
  },
  syncDevices: {
    guide: "sync",
    title: "Use it on several devices",
    body: "Switch on Cross-device continuity on each device and choose the same cloud folder. Removed bills leave that folder after 30 days.",
  },
  currencies: {
    guide: "core",
    title: "More than one currency",
    body: "Add the currencies you use. Totals convert using the rates on this page.",
  },
  ledgers: {
    guide: "core",
    title: "One ledger per set of books",
    body: "Keep Home, Business or Travel apart. The pencil renames one; importing a backup adds to them.",
  },
  privacy: {
    guide: "privacy",
    title: "Your data stays here",
    body: "No account, no server. Nothing leaves this device unless you export it or switch on AI.",
  },
} satisfies Record<string, HelpCard>;

export type HelpCardId = keyof typeof HELP_CARDS;

/**
 * Cards per screen, matched in order. A path ending in "/*" matches the
 * section and everything under it.
 */
const SCREEN_CARDS: Array<{ paths: string[]; cards: HelpCardId[] }> = [
  { paths: ["/dashboard"], cards: ["glance", "search"] },
  {
    paths: ["/transactions"],
    cards: [
      "addTransaction",
      "missedPayments",
      "dayTotals",
      "typeAmounts",
      "attachBill",
      "search",
      "importBank",
    ],
  },
  {
    paths: ["/accounts"],
    cards: ["accounts", "accountColours", "rearrange", "reconcile"],
  },
  { paths: ["/budgets"], cards: ["setBudget", "smartBudget"] },
  { paths: ["/calendar"], cards: ["calendar", "repeats"] },
  {
    paths: ["/scheduled"],
    cards: ["repeats", "repeatDay", "missedPayments", "calendar"],
  },
  { paths: ["/reports/*"], cards: ["reports", "search"] },
  { paths: ["/insights"], cards: ["insights", "setBudget"] },
  { paths: ["/analytics"], cards: ["charts", "search"] },
  { paths: ["/categories"], cards: ["categories"] },
  { paths: ["/vendors"], cards: ["payees"] },
  {
    paths: ["/ai-providers", "/connect-agent"],
    cards: ["aiOptional", "connectApps"],
  },
  {
    paths: ["/backup", "/data-management"],
    cards: ["backup", "backupHolds", "demo"],
  },
  { paths: ["/settings"], cards: ["syncDevices", "privacy"] },
  { paths: ["/currencies"], cards: ["currencies"] },
  { paths: ["/ledgers"], cards: ["ledgers", "demo"] },
];

/**
 * The one-line description of each screen. Screens no longer print it under
 * their title; the help drawer shows it instead ("On this screen").
 */
const SCREEN_ABOUT: Array<{ path: string; key: string; text: string }> = [
  {
    path: "/dashboard",
    key: "pages.overview.subtitle",
    text: "Where your money stands, and what's next.",
  },
  {
    path: "/transactions",
    key: "pages.transactions.subtitle",
    text: "Every payment and deposit, easy to search.",
  },
  {
    path: "/accounts",
    key: "pages.accounts.subtitle",
    text: "Your bank accounts, cards and cash.",
  },
  {
    path: "/budgets",
    key: "pages.budgets.subtitle",
    text: "Spending limits, and how much is left.",
  },
  {
    path: "/calendar",
    key: "pages.calendar.subtitle",
    text: "See which days money comes and goes.",
  },
  {
    path: "/scheduled",
    key: "pages.scheduled.subtitle",
    text: "Bills, paydays, and transfers that repeat.",
  },
  {
    path: "/insights",
    key: "pages.insights.subtitle",
    text: "Where your money went, versus your budgets.",
  },
  {
    path: "/analytics",
    key: "pages.charts.subtitle",
    text: "Spending and trends for any period.",
  },
  {
    path: "/categories",
    key: "pages.categories.subtitle",
    text: "Groups like Groceries that make spending clear.",
  },
  {
    path: "/vendors",
    key: "pages.payees.subtitle",
    text: "Who you pay, and who pays you.",
  },
  {
    path: "/ai-providers",
    key: "pages.ai.subtitle",
    text: "Optional, and off until you turn it on.",
  },
  {
    path: "/backup",
    key: "backupData.subtitle",
    text: "Back up, export, reset or try demo data.",
  },
  {
    path: "/currencies",
    key: "pages.currencies.subtitle",
    text: "Currencies you use and their exchange rates.",
  },
];

export const screenAboutForPath = (pathname: string) =>
  SCREEN_ABOUT.find(({ path }) => path === pathname) ?? null;

const FALLBACK_CARDS: HelpCardId[] = ["privacy", "ledgers"];

const matches = (pattern: string, pathname: string) =>
  pattern.endsWith("/*")
    ? pathname.startsWith(pattern.slice(0, -1))
    : pathname === pattern;

export const helpCardsForPath = (pathname: string): HelpCardId[] =>
  SCREEN_CARDS.find(({ paths }) =>
    paths.some((pattern) => matches(pattern, pathname)),
  )?.cards ?? FALLBACK_CARDS;

export const guideUrl = (section: GuideSectionId) =>
  `${USER_GUIDE_URL}#${GUIDE_SECTIONS[section].anchor}`;

/** Sample questions for the Ask AI tab (helpDrawer.ask.q1..q5). */
export const SAMPLE_QUESTIONS = [
  {
    key: "helpDrawer.ask.q1",
    text: "What did I spend on eating out last month?",
  },
  {
    key: "helpDrawer.ask.q2",
    text: "Which subscriptions do I pay for, and what do they cost a year?",
  },
  { key: "helpDrawer.ask.q3", text: "Am I over budget anywhere this month?" },
  {
    key: "helpDrawer.ask.q4",
    text: "Which bills are due before my next payday?",
  },
  {
    key: "helpDrawer.ask.q5",
    text: "How has my spending changed since last month?",
  },
] as const;
