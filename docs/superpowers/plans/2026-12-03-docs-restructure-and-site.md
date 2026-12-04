# Docs Restructure and Docs Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the README one screen long, give every reader one obvious place to go, show exactly where data can leave the device, then publish the same Markdown as a Starlight docs site on Cloudflare Pages that links back to GitHub.

**Architecture:** Phase 1 is Markdown only and ships on its own (a PR into `pre-prod`). Phase 2 adds `docs-site/`, a self-contained Astro Starlight package that copies the repository's Markdown into its content folder at build time, the way `marketing/` is a self-contained npm package. The words stay in `README.md`, `documentation/` and `mcp/README.md`; the site only arranges them. No file in `documentation/` is moved or renamed.

**Tech Stack:** Markdown and Mermaid (Phase 1). Astro + `@astrojs/starlight`, Node's built-in test runner, Cloudflare Pages (Phase 2).

**Spec:** this plan. Source requests: the owner's notes of 2026-12-03 (README too chatty; "Support the Project" mixes buying, installing and download checks; a Starlight site like the Jai Hind Grocery docs, but no health check, no live data, no Owner/Developer switch; one data-flow picture of what reaches outside services).

## Global Constraints

- **No moves or renames in `documentation/`.** The shipped 2.3.3 apps link to `documentation/API.md`, `SETUP.md`, `USER_GUIDE.md`, `GETTING_STARTED.md`, `WHY_VAULTED_MONEY.md`, `ARCHITECTURE.md`, `API_COOKBOOK.md` and `MICROSOFT_STORE.md` on GitHub (`src/components/help/helpTopics.ts`, `src/i18n/areas/supportPage.ts`, `public/llms.txt`). `CLAUDE.md` imports `documentation/CLAUDE.md`. The Postman tests read `documentation/postman/`. New pages are allowed; old paths keep working.
- **One branch, no new folder.** Work in `/Users/nrajesh/GitHub/vaulted.money` itself. Phase 1 branch: `docs/restructure` off `origin/pre-prod`. Phase 2 branch: `docs/site` off `origin/pre-prod` after Phase 1 merges. Do not create a worktree.
- **Do not touch** the three untracked files at the repository root (`MANUAL_CHECKLIST.md`, `SECURITY_REVIEW.md`, `THREATMODEL.md`). They belong to another piece of work.
- **The docs site never joins the app's dependencies.** `docs-site/` has its own `package.json` and lockfile. Nothing is added to the root `package.json`, so `pnpm audit --prod`, `src/data/acknowledgments.generated.ts` and `pnpm build:app` are unaffected.
- **Every generated path is gitignored and added to the table in `documentation/CLAUDE.md`:** `docs-site/node_modules/`, `docs-site/dist/`, `docs-site/.astro/`, `docs-site/src/content/docs/`.
- **Internal pages stay off the site:** `BACKLOG.md`, `STORE_LISTING.md`, `STORE_READINESS.md`, `APP_REVIEW_AI_CONSENT.md`, `MICROSOFT_STORE.md`, `MIGRATION_SPECS.md`, `CODE_REVIEW.md`, `docs/superpowers/**`, `specs/**`. They stay readable on GitHub.
- **Nothing copied from the client's site** (`~/GitHub/jhg/docs-site`): no code, styles, fonts or images. Use it only as the idea for the layout.
- **Writing style:** short sentences, sentence-case headings, one idea per paragraph, no "In this section we will". Run the `writing-guidelines` skill on each new or rewritten page.
- **Privacy claims are facts, checked against code.** Every arrow in the data-flow picture needs a code location (see Task 1).
- **House rules:** Codex review limits, merge `pre-prod` to `main` with a merge commit, and `pnpm format:check` passes (Prettier formats Markdown).

## Review Focus

1. **A vendor missing from the picture.** Someone adds a new outside call later and the data-flow page goes stale. The test in Task 1 fails when a host constant in `src/` is not named on the page.
2. **Broken links on the site.** A relative link such as `../mcp/README.md` or `postman/README.md` points at a file the site doesn't publish. The collect test in Task 4 turns those into GitHub links and fails on any link that resolves to nothing.
3. **README anchors used elsewhere.** `#use-with-an-ai-agent` is linked from the privacy paragraph. Task 2 greps for every `README.md#` anchor before removing a heading.
4. **Phone-width reading.** The site's data-flow map must work at 360px. Task 5 renders it as a stacked list below 640px.
5. **The app's docs links.** Help links inside shipped apps keep pointing at GitHub files, which still exist. Task 2 checks that none of them break.

---

## Phase 1: Markdown (one PR into `pre-prod`)

### Task 1: "Where your data goes" page, with a guard test

**Files:**

- Create: `documentation/DATA_FLOWS.md`
- Create: `src/tests/dataFlowsDoc.test.ts`
- Modify: `README.md` (privacy paragraph, Task 2 finishes it)

**Interfaces:**

- Produces: `documentation/DATA_FLOWS.md` with one `## <Vendor>` heading per flow, in this order, and one Mermaid `flowchart LR` at the top. Task 5 reads the same vendor names.

The flows, with the code that proves each one. Re-check each against the code on `pre-prod` before writing; correct this table if the code differs.

| Heading                       | What leaves the device                                                  | When                                                                 | Code                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Your AI provider              | The transaction text needed for the request you made, with your own key | Only after you add a provider and give permission (withdrawable)     | `src/hooks/useAutoCategorize.ts`, `src/components/management/AddEditAIProviderDialog.tsx` |
| Exchange rates (Frankfurter)  | Currency codes only, no amounts or names                                | Only when you press refresh rates                                    | `src/contexts/CurrencyContext.tsx:172`, `src/constants/frankfurter.ts`                    |
| Your own cloud folder         | The encrypted sync file (with a sync passphrase)                        | Only if you turn on sync; your cloud app moves the file              | `src/utils/continuitySync.ts`                                                             |
| Your AI agent                 | Whatever the agent asks for through the Local API                       | Desktop only, only if you turn on the Local API and connect an agent | `electron/apiServer.ts`, `mcp/server.mjs`                                                 |
| Files you export              | Backups, CSV reports                                                    | Only when you export                                                 | `src/utils/backupUtils.ts`                                                                |
| The website host (Cloudflare) | Nothing from your ledger; it only serves the app's files                | Every visit to vaulted.money                                         | `public/_redirects`                                                                       |

- [ ] **Step 1: Write the failing test** `src/tests/dataFlowsDoc.test.ts`:
  - `it("names every outside host the app calls")`: collect host names from `FRANKFURTER_API_BASE_URL` (`src/constants/frankfurter.ts`) and from every `endpoint` in `PROVIDER_DOCS` (`src/components/management/AddEditAIProviderDialog.tsx`; export it, or move it to `src/constants/aiProviders.ts` and import it from both places). Assert that `documentation/DATA_FLOWS.md` mentions each host's provider name (`Frankfurter`, `OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `Perplexity`).
  - `it("has one heading per flow")`: assert the six `##` headings above exist in order.
- [ ] **Step 2: Run it.** `pnpm vitest run src/tests/dataFlowsDoc.test.ts`. Expected: FAIL (file missing).
- [ ] **Step 3: Write `documentation/DATA_FLOWS.md`.** Open with one sentence: "Your ledger stays on your device. These are the only ways anything leaves it, and each one is off until you turn it on." Exception: the website host, which is always on and never sees ledger data. Then the Mermaid picture (You → device box → one arrow per flow, each labelled with what travels), then one short section per heading: what, when, how to turn it off. End with a link to `APP_REVIEW_AI_CONSENT.md`'s user-facing wording, but don't copy its text.
- [ ] **Step 4: Fix the README privacy paragraph.** It currently says nothing is sent anywhere except AI and agents, but leaves out exchange rates and sync. Make it two sentences plus a link to `documentation/DATA_FLOWS.md`.
- [ ] **Step 5: Run the test again.** Expected: PASS.
- [ ] **Step 6: Commit.** `docs: where your data goes, with a test that keeps it current`

### Task 2: README on one screen; install and download checks get their own page

**Files:**

- Create: `documentation/INSTALL.md` ("Install and check your download")
- Modify: `README.md`, `.github/SECURITY.md`, `documentation/README.md`, `documentation/SETUP.md` (link only)
- Modify: `src/components/navigation/AppSettingsTabs.tsx:8` (the one-word comment fix carried from `fix/ai-page-polish`: "AI & agents" → "AI & Agents")

**Interfaces:**

- Produces: `documentation/INSTALL.md` with the headings `## Pick your file`, `## Where each feature works`, `## Check your download`, `## Updates`. Task 4 routes it to `/install/`.

Target README (about 350 words, in this order):

1. Hero image, name, one-line pitch, links: **Try it** · **Download** · **Docs** · **Watch the demo**. Badges: keep CI and licence; drop the five tech-stack badges (that list is in `ARCHITECTURE.md`).
2. "How it differs" table (unchanged).
3. "Get it": a four-row table: Browser (free) / Desktop (free on GitHub, or buy on Polar) / Android (free APK, Play coming) / iPhone and iPad (TestFlight, App Store coming). One link to `INSTALL.md`.
4. "Docs": four links: Getting started, User guide, Where your data goes, Local API and AI agents.
5. "Support the project": the Polar, App Store, Play and Sponsors table only, plus one sentence: the app is free everywhere; buying makes installing easier and funds development.
6. Privacy (two sentences, from Task 1), licence.

Moves (nothing is deleted without a new home):

- "Which desktop file", "Check your download", the platform matrix ("What works where") → `INSTALL.md`. Keep the macOS `spctl` checks, but use `<version>` instead of a fixed `2.3.1`/`2.3.0`.
- "How it works, in one picture" → replaced by the `DATA_FLOWS.md` picture.
- "What is it / Who is it for / What can it do" → the first screen of `GETTING_STARTED.md` (merge, don't duplicate).
- "Quick setup" (developer commands) → already in `SETUP.md`; link from "Docs".
- "Using the Local API" and "Use with an AI agent" → already in `API.md` and `mcp/README.md`; one link each.

- [ ] **Step 1: Before cutting anything, grep for the README's anchors:** `git grep -n "README.md#"` and the in-file `](#` links. Expected: only `#use-with-an-ai-agent` (used in the privacy paragraph), which Task 1 replaces.
- [ ] **Step 2: Write `INSTALL.md` from the moved sections.** `.github/SECURITY.md` keeps one line plus a link to `INSTALL.md#check-your-download`. `SETUP.md` keeps the maintainer view (how the workflow makes checksums and attestations) and links to `INSTALL.md` for the user view.
- [ ] **Step 3: Rewrite `README.md` to the target above.** Check: `wc -w README.md` is under 450.
- [ ] **Step 4: Update `documentation/README.md` (the docs map).** Add `INSTALL.md` and `DATA_FLOWS.md` under "Using the app". Add an "Internal" table listing the pages excluded from the site (see Global Constraints), so nobody mistakes them for user docs.
- [ ] **Step 5: Carry the comment fix** in `AppSettingsTabs.tsx`.
- [ ] **Step 6: Check links.** Every relative link in the changed files resolves: `npx --yes markdown-link-check@3.13.7 -q README.md documentation/INSTALL.md documentation/DATA_FLOWS.md documentation/README.md`. Expected: no dead links. Then confirm the app's help links still resolve: `git grep -ohE "documentation/[A-Za-z_]+\.md" -- src public | sort -u | xargs ls`. Expected: every file listed, no "No such file".
- [ ] **Step 7: Run the full checks once:** `pnpm lint`, `pnpm format:check`, `tsc --noEmit`, `pnpm test:coverage`. Expected: all pass.
- [ ] **Step 8: Commit, push and open a PR into `pre-prod`.** `docs: README on one screen; install and download checks get their own page`. Follow the Codex review rules in `CLAUDE.md`.

### Task 3 (optional, separate PR later): tighten the user pages

Run the `writing-guidelines` skill on `GETTING_STARTED.md`, `USER_GUIDE.md`, `SUPPORT.md` and `WHY_VAULTED_MONEY.md`. Cut repetition and chatty asides. Don't change what the pages promise. Ship only if the owner wants it before Phase 2.

---

## Phase 2: Starlight site (one PR into `pre-prod`, after Phase 1 merges)

### Task 4: `docs-site/` package and the collect step

**Files:**

- Create: `docs-site/package.json`, `docs-site/package-lock.json`, `docs-site/astro.config.mjs`, `docs-site/tsconfig.json`, `docs-site/README.md`
- Create: `docs-site/scripts/routes.mjs`, `docs-site/scripts/collect.mjs`, `docs-site/scripts/test/collect.test.mjs`
- Create: `docs-site/src/styles/brand.css` (colours from `documentation/DESIGN.md`)
- Create: `docs-site/public/` logo and favicon, copied at build time from `assets/` or `src/assets/` by `collect.mjs`, not committed twice
- Modify: `.gitignore`, `documentation/CLAUDE.md` (generated-files table), `eslint.config.js` and `.prettierignore` (ignore `docs-site/`), `.circleci/config.yml` (run `npm ci --prefix docs-site && npm test --prefix docs-site`)

**Interfaces:**

- Produces: `routes.mjs` exports `ROUTES: Array<{ repoPath: string, route: string, group: "start" | "use" | "automate" | "build", title?: string }>` and `EXCLUDED: string[]`.
- Produces: `collect.mjs` exports `collect({ root: string, outDir: string }): { pages: number, rewrittenLinks: number }` and runs it when executed directly.

Sidebar (from `ROUTES`, matching the existing docs map's groups):

- **Start here:** `README.md` → `/`
- **Use it:** Getting started, Install and check your download, User guide, Where your data goes, Why Vaulted Money, Support
- **Automate it:** Local API, API cookbook, Postman collection (`documentation/postman/README.md`), AI agents (`mcp/README.md`)
- **Build it:** Setup and builds, Developer guide, Architecture, Contributing, Translations, Demo data, UI/UX standards, Brand design, iOS rules, Android rules, AI agent rules (`documentation/CLAUDE.md`)

`collect.mjs` behaviour:

- Copies each `ROUTES` file to `src/content/docs/<route>.md`. It takes the first `# ` heading as the `title` front matter and removes it from the body.
- Sets `editUrl: https://github.com/nrajesh/vaulted.money/edit/main/<repoPath>` per page, so every page has "Edit on GitHub".
- Rewrites relative links. A link to a routed file becomes its site route (keeping `#anchors`). Any other repository file becomes `https://github.com/nrajesh/vaulted.money/blob/main/<path>`. Images under `documentation/readme/` are copied to `public/readme/`.
- Strips the `<p align="center">` HTML wrapper from the README hero but keeps the image.

- [ ] **Step 1: Write the failing tests** in `docs-site/scripts/test/collect.test.mjs` (`node --test`):
  - `every route points at a tracked file`: each `ROUTES[].repoPath` is in `git ls-files`.
  - `excluded pages are not published`: after `collect()` into a temp folder, no output file comes from `EXCLUDED`.
  - `relative links resolve`: in the collected output, every Markdown link that is neither `http(s):` nor `#` matches a route in `ROUTES`.
  - `unrouted repo files become GitHub links`: a fixture page linking `../mcp/server.mjs` comes out as `https://github.com/nrajesh/vaulted.money/blob/main/mcp/server.mjs`.
  - `edit links point at the source file`: the `editUrl` for `documentation/USER_GUIDE.md` ends in `/edit/main/documentation/USER_GUIDE.md`.
- [ ] **Step 2: Run** `npm test --prefix docs-site`. Expected: FAIL (modules missing).
- [ ] **Step 3: Scaffold** `npm create astro@latest -- --template starlight --no-git --no-install docs-site`. Pin exact versions in `package.json`. Add `"collect": "node scripts/collect.mjs"`, `"dev": "npm run collect && astro dev"`, `"build": "npm run collect && astro build"`, `"test": "node --test scripts/test/"`.
- [ ] **Step 4: Implement `routes.mjs` and `collect.mjs`** to the interfaces above. Configure Starlight with `title: "Vaulted Money docs"`, `social: [{ icon: "github", label: "GitHub", href: "https://github.com/nrajesh/vaulted.money" }]`, the four sidebar groups, and `customCss: ["./src/styles/brand.css"]`. Render Mermaid with a small remark plugin that turns ` ```mermaid ` blocks into `<pre class="mermaid">`, plus the `mermaid` package loaded client-side.
- [ ] **Step 5: Run the tests and the build.** `npm test --prefix docs-site && npm run build --prefix docs-site`. Expected: tests pass; the build ends with no warnings about missing links; `docs-site/dist/index.html` exists.
- [ ] **Step 6: Look at it.** `npm run preview --prefix docs-site`, open `http://localhost:4321`. Check the sidebar groups, search, a Mermaid diagram, "Edit on GitHub", dark and light, and a 360px width.
- [ ] **Step 7: Commit.** `feat(docs-site): Starlight site built from the repo's Markdown`

### Task 5: Clickable data-flow map on "Where your data goes"

**Files:**

- Create: `docs-site/src/components/DataFlowMap.astro`, `docs-site/src/data/flows.mjs`
- Modify: `docs-site/scripts/collect.mjs` (inject the component on the `DATA_FLOWS.md` route by writing that page as `.mdx` with an import)
- Test: `docs-site/scripts/test/flows.test.mjs`

**Interfaces:**

- Consumes: the six `##` headings from Task 1.
- Produces: `flows.mjs` exports `FLOWS: Array<{ id: string, heading: string, sends: string, when: string, offByDefault: boolean }>`.

Like the grocery map's "click a box", but simpler: no health check, no live data, no Owner/Developer switch.

- **Layout:** "You" and "Your device (ledger)" sit on the left, the six outside boxes on the right. Clicking a box (a `<button>`) lights its single arrow and shows that flow's `sends` and `when` in a side panel, with a link to its section below. Everything else fades.
- **Off-by-default flows** have a dashed arrow, and a legend says so. Below 640px the map becomes a list of the same buttons.
- **Without JavaScript,** the static Mermaid picture from `DATA_FLOWS.md` is still on the page.

- [ ] **Step 1: Write the failing test** `flows.test.mjs`: `it("matches the page headings")` asserts that `FLOWS.map(f => f.heading)` equals the `##` headings of `documentation/DATA_FLOWS.md`, in order. Also assert that only "The website host (Cloudflare)" has `offByDefault: false`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement `flows.mjs` and `DataFlowMap.astro`.** Use inline SVG for the arrows and HTML buttons for the boxes. Use `aria-pressed` on the selected box, and give the side panel `aria-live="polite"`.
- [ ] **Step 4: Run** `npm test --prefix docs-site && npm run build --prefix docs-site`. Expected: PASS.
- [ ] **Step 5: Check it in the browser** at desktop and 360px widths, by keyboard only (Tab, Enter), in both themes.
- [ ] **Step 6: Commit.** `feat(docs-site): clickable map of where data can go`

### Task 6: Publish on Cloudflare Pages, linked to GitHub

**Owner decisions needed before this task:**

1. **Address:** `docs.vaulted.money`, or `vaulted.money/docs`? Recommended: `docs.vaulted.money`, a separate Pages project. The app's `_redirects` catch-all would fight a `/docs` path.
2. **Who creates the Pages project:** you, in the Cloudflare dashboard. Claude does not create accounts or projects.

Settings to enter (Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → `nrajesh/vaulted.money`):

- Production branch: `main`. Preview branches: `pre-prod`.
- Build command: `npm ci --prefix docs-site && npm run build --prefix docs-site`. Output directory: `docs-site/dist`. Root directory: `/` (the collect step needs the whole repository).
- Environment variable: `NODE_VERSION=24`.
- Build watch paths: `README.md`, `documentation/**`, `mcp/README.md`, `docs-site/**`.

- [ ] **Step 1: Add the site link** to `README.md` ("Docs") and `documentation/README.md`, once the address exists. Leave the app's in-app help links on GitHub: shipped apps already point there, and GitHub keeps working.
- [ ] **Step 2: Document publishing** in `docs-site/README.md`: how to run it locally, how Cloudflare builds it, and how to add a page (add a row to `routes.mjs`).
- [ ] **Step 3: Run the full checks once,** then commit, push and open a PR into `pre-prod`. After the merge, check that the Cloudflare preview of `pre-prod` builds, then promote to `main` with a merge commit.
