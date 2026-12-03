/**
 * The boxes on the clickable map at the top of "Where your data goes".
 * `heading` must match a "## " heading in documentation/DATA_FLOWS.md, in the
 * same order (scripts/flows.test.mjs checks), so the map and the page can't
 * drift apart. Keep `sends` and `when` short: the page below has the detail.
 */
export const FLOWS = [
  {
    id: "ai",
    heading: "Your AI provider",
    box: "Your AI provider",
    arrow: "names, after you allow it",
    sends: "Payee names and your category names. Never amounts, dates, balances, account names or notes.",
    when: "Only after you turn AI on, add a provider with your own key, and press Allow.",
    offByDefault: true,
  },
  {
    id: "rates",
    heading: "Exchange rates (Frankfurter)",
    box: "Exchange rates",
    arrow: "no ledger data",
    sends: "No ledger data: a request for the currency list and today's rates against the US dollar.",
    when: "When you open the currency screens, pick a currency, or press refresh.",
    offByDefault: true,
  },
  {
    id: "cloud",
    heading: "Your own cloud folder",
    box: "Your cloud folder",
    arrow: "sync file",
    sends: "One sync file with your books, encrypted if you set a sync passphrase.",
    when: "Only if you turn on sync and pick a folder.",
    offByDefault: true,
  },
  {
    id: "agent",
    heading: "Your AI agent",
    box: "Your AI agent",
    arrow: "what it asks for",
    sends: "Whatever the agent asks the Local API for; the agent passes it to its own AI provider.",
    when: "Desktop app only, after you turn on the Local API and connect an agent.",
    offByDefault: true,
  },
  {
    id: "exports",
    heading: "Files you export",
    box: "Files you export",
    arrow: "backups, reports",
    sends: "Backups (plain or password-protected) and CSV reports.",
    when: "Only when you export.",
    offByDefault: true,
  },
  {
    id: "host",
    heading: "The website host (Cloudflare)",
    box: "Website host",
    arrow: "app files only",
    sends: "Nothing from your ledger. It serves the app's files and sees your IP address, like any web host.",
    when: "Every visit to vaulted.money. The desktop and phone apps don't need it.",
    offByDefault: false,
  },
];

/** The anchor GitHub and Starlight give a heading: "Exchange rates (Frankfurter)" → "exchange-rates-frankfurter". */
export const headingAnchor = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
