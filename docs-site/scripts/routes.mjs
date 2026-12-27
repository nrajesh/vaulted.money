/**
 * Which repository files the docs site publishes, at which address, and under
 * which menu group. This is the only place the site's structure is decided:
 * the files themselves stay where they are in the repository (shipped apps
 * link to them on GitHub), and the menu is built from this list.
 *
 * To add a page: add a row here. To keep a file off the site, leave it out
 * (and list it in EXCLUDED if it lives next to published pages, so a test
 * can make sure nobody adds it by accident).
 */

/** Menu groups, in the order the sidebar shows them. */
export const GROUPS = [
  { id: "start", label: "Start here" },
  { id: "use", label: "Use it" },
  { id: "automate", label: "Automate it" },
  { id: "build", label: "Build it" },
];

/**
 * `route` is the page's address without slashes ("" is the home page).
 * `title` replaces the file's first heading when that heading is too long
 * or missing; `label` is a shorter name for the menu.
 */
export const ROUTES = [
  { repoPath: "README.md", route: "", group: "start", title: "Vaulted Money", label: "Overview" },
  { repoPath: "documentation/README.md", route: "all-pages", group: "start", title: "All pages" },

  { repoPath: "documentation/GETTING_STARTED.md", route: "getting-started", group: "use" },
  { repoPath: "documentation/INSTALL.md", route: "install", group: "use", label: "Get the app" },
  { repoPath: "documentation/USER_GUIDE.md", route: "user-guide", group: "use" },
  { repoPath: "documentation/DATA_FLOWS.md", route: "data-flows", group: "use" },
  { repoPath: "documentation/WHY_VAULTED_MONEY.md", route: "why", group: "use" },
  { repoPath: "documentation/SUPPORT.md", route: "support", group: "use" },
  { repoPath: ".github/SECURITY.md", route: "security", group: "use" },

  { repoPath: "documentation/API.md", route: "api", group: "automate", label: "Local API" },
  { repoPath: "documentation/API_COOKBOOK.md", route: "api-cookbook", group: "automate", title: "API cookbook" },
  { repoPath: "documentation/postman/README.md", route: "postman", group: "automate", label: "Postman" },
  { repoPath: "mcp/README.md", route: "ai-agents", group: "automate", title: "AI agents (MCP server)", label: "AI agents" },
  { repoPath: "plugins/vaulted-money/README.md", route: "claude-plugin", group: "automate", label: "Claude plugin" },
  // Last in the group, so it sits right above the generated "API reference".
  { repoPath: "cli/README.md", route: "cli", group: "automate", title: "Command line", label: "Command line (CLI)" },

  { repoPath: "documentation/SETUP.md", route: "setup", group: "build", title: "Setup and builds" },
  { repoPath: "documentation/DEVELOPER_GUIDE.md", route: "developer-guide", group: "build" },
  { repoPath: "documentation/ARCHITECTURE.md", route: "architecture", group: "build" },
  { repoPath: "CONTRIBUTING.md", route: "contributing", group: "build", label: "Contributing" },
  { repoPath: "CODE_OF_CONDUCT.md", route: "code-of-conduct", group: "build", title: "Code of conduct" },
  { repoPath: "documentation/I18N.md", route: "translations", group: "build" },
  { repoPath: "documentation/DEMO_DATA.md", route: "demo-data", group: "build" },
  { repoPath: "documentation/UI_UX_STANDARDS.md", route: "ui-ux-standards", group: "build", title: "UI/UX standards" },
  { repoPath: "documentation/DESIGN.md", route: "brand", group: "build", title: "Brand identity" },
  { repoPath: "documentation/IOS_RULES.md", route: "ios-rules", group: "build", title: "iOS rules" },
  { repoPath: "documentation/ANDROID_RULES.md", route: "android-rules", group: "build", title: "Android rules" },
  { repoPath: "documentation/CLAUDE.md", route: "ai-agent-rules", group: "build", title: "AI agent rules" },
];

/** Working notes that sit next to published pages but stay on GitHub only. */
export const EXCLUDED = [
  "documentation/BACKLOG.md",
  "documentation/STORE_LISTING.md",
  "documentation/STORE_READINESS.md",
  "documentation/APP_REVIEW_AI_CONSENT.md",
  "documentation/MICROSOFT_STORE.md",
  "documentation/MIGRATION_SPECS.md",
  "documentation/CODE_REVIEW.md",
  "documentation/UI_UX_AUDIT.md",
];

/** The site address for a route: "" → "/", "api" → "/api/". */
export const routeUrl = (route) => (route ? `/${route}/` : "/");

/** The content file Starlight reads for a route ("" → index.md). */
export const routeFile = (route) => `${route || "index"}.md`;
