# Vaulted Money UI/UX Standards

These standards keep screens predictable across financial modules. When a page needs an exception, prefer creating a named variant instead of one-off spacing, borders, or action layouts.

For the core brand philosophy, logo geometry, and color strategy, refer to the [**Brand Identity Manual (DESIGN.md)**](./DESIGN.md).

## Page Structure

Every standard module should follow this order:

1. Page title block with `app-page-header`, `app-gradient-title`, and `app-page-title`. Despite the class name, the title is a solid `--brand-accent-text` (7.2:1 on white, 7.4:1 on the dark page), not a gradient; the pale gradient measured 1.7:1 to 2.7:1 in light mode. Only the logo wordmark (`app-brand-wordmark`) keeps the gradient.
2. Page action panel with `app-action-panel` when actions are available.
3. Search and filters in a dedicated filter area, directly above the data surface.
4. Content surface or table/list shell with `app-table-shell`.
5. Pagination, totals, or secondary table metadata at the bottom of the same surface.

The page title is the page's one `h1`, and it is the menu's own wording (`navConfig.ts`): the Reports pages read "Reports: Simple" and "Reports: Detailed", the same text the browser tab shows. A page whose title is a picture (the ledger chooser) carries a screen-reader-only `h1`.

### Show, don't explain

A screen is a title and its content. Sentences that explain a screen belong in the help drawer, not on the screen:

- **No visible subtitle under a page title.** Put the one-line description in an element with `app-page-about` (screen readers still read it) and list it in `SCREEN_ABOUT` in `src/components/help/helpTopics.ts`, which the help drawer shows under "On this screen".
- **No card heading that repeats the page title** ("Manage Your Accounts" on Accounts), and no card description that restates its own title or button.
- **Status is a figure and a colour**, such as "€20.26 over budget" in red, not a sentence about it.
- **Controls that belong together share one row** (the transfers switch and Reset), and an empty selection bar is hidden.
- **Reset is an icon in the search row, shown only while a filter is set** (Scheduled transactions, from 640px; `TransactionSearchBox` takes it as `trailing`). It is 44px with an `aria-label`. The "No filters applied" row stays mounted. On phones Reset lives in the Filters sheet (see Search And Filters).
- **Select all on a phone is an icon beside the search box** (Budgets), named by `aria-label`; from 640px it shows its words.
- **Lists of things are cards, not tables**, at every size (`EntityCardGrid`): a name, one figure and one quiet line. Mark a column `card: "primary"` or `card: "meta"`; the rest shows in the details that open when the card is clicked.
- How-to text ("Open Actions, then…") goes in a `FeatureHint` (the ⓘ beside a title) or a help card, never inline.

The title/tagline must not share a row with dense action groups on mobile. A bar with **one button** is not a dense group: a page can opt in with `besideTitleOnPhone` (Reports' Export and Transactions' Actions do): `PageActionBar` then sizes itself to the button (`data-lone-button`) and `.app-page-header-row` wraps, so the button sits beside the title when it fits and falls under it when it does not (long title, Larger text, Dutch, Tamil). A bar with two or more buttons stays full width on its own row. `scripts/check-page-tops.mjs` measures this in a browser. Keep the title aligned to the same left edge as the filter and table shell.

## AI & Agents Pages

Everything AI is one page (`src/pages/AiHubPage.tsx`) under the sidebar entry "AI & agents": the master **AI features** switch, then two collapsible bars, "AI inside the app" and "Chat with your data from an AI agent". Each bar shows its own state, turns green only when that part can really do its job, says that it is independent of the other, and stays mounted while closed so its status stays current. Do not split AI settings across pages or put an API key anywhere but the provider dialog. Both sections read the same state, so they can never disagree; the agent steps open on the choice that matches the provider in use. With AI off only the switch and a "Turn on AI" button show. Where a section cannot work (agents on the web) say why in one line instead of hiding it.

Settings that are not about one ledger must open with no ledger open. List their routes in `src/constants/ledgerFreeRoutes.ts`; `AppShell` shows them in a slim frame that leads back to the ledger list.

## Action Buttons

Use this order for module actions:

1. Maintenance actions, such as reconcile, detect transfers, clean up, de-duplicate, or auto-categorize.
2. Import.
3. Export.
4. Primary create action, such as Add transaction or Add account.
5. Refresh as an icon-only utility at the end when present.

Desktop actions may use icon plus label. Mobile secondary actions should be icon-first or icon-only with `title`, `aria-label`, and screen-reader text. The primary create action should keep its label because it is the main task entry point.

Import/export should stay local to the module when the data type is module-specific. Global backup, restore, and full-data import/export belong under Data or Settings.

## Search And Filters

Search belongs above the table/list surface, not inside the table header, card body, or page action panel.

Use one search/filter area per screen:

- Transactions, Dashboard, Analytics, Reports, and Scheduled: the shared `TransactionSearchBox` (the search box, its "Understood as" suggestions, and the chips for what is applied). Scheduled passes its own filter state and a placeholder; nothing else differs.
- Management modules: `app-filter-panel` with the module search input. The Accounts list reads its query with the same parser (`filterAccounts` in `src/utils/searchFilters.ts`).

The applied-filters row sits **directly above** the search box and is always there: it reads "No filters applied" when empty, so nothing shifts when the first filter is added (only a long list wrapping onto more rows moves the page). It goes above the box, not below, so a pick shows where the eyes already are and the suggestion list opening under the box never covers it. Every applied filter (date, accounts, categories, vendors, amount, income/expense, top-N, text) has a chip that removes it.

**One filter style on phones: the Filters button.** Below 640px every screen with a filter block (Transactions, Overview, Charts, Reports, Scheduled transactions) shows the search box with one **Filters** button beside it (`PhoneFilters`, built into `TransactionSearchBox`, so no screen has loose chips). The button is 44px, shows a count of what is applied (one per chip, plus the "Exclude transfers" switch when it is on) and is named "Filters, N applied". It opens a bottom sheet titled "Filters" with the applied chips (wrapped, the date chip included), the "Exclude transfers" switch (not on Scheduled transactions), **Reset filters** and **Done**. Rules:

- The count and the sheet read the page's current filters (the ledger's saved set, or Scheduled transactions' own), so a page that opens with saved filters shows the count at once; nothing is hidden silently. Never keep a second copy of the filters for the sheet.
- The count comes from the same list as the chips (`useActiveFilterItems`), so the two cannot disagree.
- From 640px the page keeps the inline chips row, switch and Reset exactly as before; the phone pieces are `sm:hidden` and the inline ones `hidden sm:...`, so a screen never shows both.
- The sheet starts focused on itself (not on a chip, so one keypress cannot remove a filter), and removing the last chip moves focus to Done.
- Import and Export are not filters: they stay in the page's Actions menu.
- `scripts/check-page-tops.mjs` checks all five screens at 360px, 390px and 360px with Larger text: the button shares the search row, the count shows saved filters on load, the sheet fits and its controls are 44px, and at 768px the inline row is back.

The suggestion list never applies anything on its own. Picking a piece applies only that piece and keeps the rest on offer; **Apply all** takes what is left and **Clear** / **Done** end the interaction. Say how filters combine in as few words as possible, on the "Understood as" line itself ("all filters must match"); the fuller explanation belongs in the user guide, not on screen.

## Text Contrast

Every piece of text meets WCAG AA (4.5:1, or 3:1 for large text) in **both** themes.

- Pair every light-mode text colour with a `dark:` colour. A colour that is fine on white (`text-green-500`) can be unreadable on a dark card, and the dark theme's `destructive` red is far too dark to use as text on a dark surface (use `text-red-600 dark:text-red-400`).
- Use `-700` for green, emerald and amber text on light surfaces, and `-600` for red, rose, blue and indigo. `text-slate-400` is not body text in light mode.
- Do not fade rows or text with `opacity-*` to mean "inactive" or "future": it drops text below 4.5:1. Use italics, a tint or a dashed border (as future transactions and ended schedules do).
- Pale brand colours are for fills and icons. For text on a tint use `--brand-accent-text`.
- Small captions above a value or a column use one style, `app-muted-label` (12px, medium weight, `text-muted-foreground`): sentence case, no `uppercase tracking-wider`, no `opacity-*`, nothing under 12px.
- Buttons on `--destructive` keep 4.5:1 on hover as well (the hover is the colour at 90% over the page, which is paler).
- Chart legends use the foreground colour, not the series colour.

Boundaries need contrast too (WCAG 1.4.11): the outline of an input, select, search box or outline button, and the off state of a switch, reach **3:1** against the page. They use `--input`, which is deliberately separate from the quieter `--border` used for cards and table rules. Measure both text and outlines when checking a theme; in dark mode `--input` was once 1.05:1, so the search box had no visible edge.

## App Chrome (header, sidebar, footer, add button)

- **The desktop header is short:** Home, (Hide the app, with Quick hide), the theme switch, then one **More** menu. More holds Settings, Language, Help, Give feedback and Switch ledger. New header actions go into More, not into a new icon. Settings and Language come from `navConfig.ts` (`HEADER_MORE_ITEM_IDS`); the actions live in `HeaderMoreMenu.tsx`.
- **On phones the More menu is the only "…" menu.** It also carries Home and the theme choice, and the header keeps its own Help button. Language is not a header button.
- **In the apps there is no Home button or menu item.** It would open the ledger list, the same place as Switch ledger. `isAppBuild()` tells the two builds apart.
- **The sidebar opens with labels** and remembers a collapse (`sidebar:state` in localStorage).
- **The floating add button shows only where adding a transaction is the main task** (`addButton` in `navConfig.ts`: Overview, Transactions, Calendar). The page gets bottom padding equal to the button's height plus its gap, so it never covers content.
- **No footer on phones and in the apps.** The website keeps it at desktop width. Its badges and links are in Settings, under About (`SiteFooterContent`).
- A menu item that opens a dialog or drawer parks focus on the menu button first, so closing it returns the keyboard user there.

## Phones

- **Rows of buttons are centred** on small screens (`flex flex-wrap justify-center`, left-aligned from `sm:` up) and share the space (`flex-1` with a small `basis`/`max-w`). Do not use an `auto-fit` grid for a row whose last item spans the full width: it keeps an empty column, so the buttons sit left with a gap at the right.
- **A page is never wider than the screen.** The sidebar's inset area is a flex item and needs `min-w-0` (it has it); any flex or grid child that holds text needs `min-w-0` and `truncate`/wrapping too. One unwrappable line (a long remark, a long placeholder) otherwise stretches the whole page past the screen, which also makes centred content look off-centre. Check by emulating a 390 px phone and comparing `document.documentElement.scrollWidth` with the window width on every screen.

## Gestures

Phone cards swipe and long press through one shared component, `SwipeableCard` (`src/components/cards/`). Use it for every new list of cards; do not write another gesture handler.

- **Reveal, then tap.** A swipe slides the card to show one button; the action runs only when that button is tapped. A swipe never deletes or changes anything on its own, and there is no full-swipe shortcut.
- **Left is Delete, right is harmless.** Swipe left reveals Delete; swipe right reveals the card's most useful harmless action (Duplicate or Edit), or nothing. Never put a destructive action on the right. Delete keeps the confirmation the menu already has.
- **One action list.** Build the card's `CardAction` list once and pass it to the swipe buttons and the menu, so a gesture can never offer something the menu does not. Give revealed buttons an `ariaLabel` that names the item ("Delete Everyday Checking").
- **Gestures are never the only route.** Keep a visible "…" button or inline Edit/Delete buttons on every card. Long press opens the same menu as the "…" button.
- **Don't fight the system.** Vertical scrolling wins: the card claims a drag only after 12px sideways movement that is at least 1.5 times the vertical movement. Touches that start within 20px of the left screen edge belong to the iOS back swipe. Presses that start on an input, textarea, link, button or `[data-selectable-text]` element neither swipe nor long-press. Only touch and pen swipe; a mouse keeps its buttons.
- **Off when it would surprise.** Cards don't swipe in select mode, while the item is being edited, or when it can't be deleted.
- **Reduced motion.** With reduce motion on (the app's setting or the device's), the card jumps open and shut without sliding.
- **Contrast.** White text on the revealed button: `bg-red-700 dark:bg-red-600` for Delete (6.4:1 and 4.8:1), `bg-blue-700 dark:bg-blue-600` for the others. The revealed button is at least 44px tall and its label wraps at Larger text.
- **Opaque sliding layer.** The sliding layer must be the colour the card sits on (`contentClassName`, e.g. `bg-card` inside a Card), and the wrapper takes the card's corner radius, so no mismatched rectangle shows behind a card while it moves.

## Tables And Lists

Every selectable data surface should include:

- A visible outer shell using `app-table-shell`.
- A persistent selection toolbar using `app-table-toolbar`, even when zero rows are selected.
- Disabled bulk actions at zero selections.
- Icon-first bulk actions on mobile, with labels returning on wider screens.
- Consistent selected-row styling with `app-row-selected`.

Desktop tables can use table rows. Mobile tables should render cards, but selection behavior must remain visually equivalent: the selected state should outline all edges of the row/card. Avoid dashed borders for normal data rows because they read like inconsistent selection or incomplete data.

**Long lists of small facts are rows, not cards.** A list of dozens of items with a name and one or two values (Open source licences, Currencies) is a column of short rows, in two columns from 1024px, with `items-start` so an opened row does not stretch its neighbour. The list never scrolls inside itself: the page scrolls once. Keep each row's controls beside the name (Currencies keeps the delete icon next to the rate) and let long names wrap. On Spending insights a closed budget is a phone-only short row (name, status word, amounts, bar) that opens by a real chevron button with `aria-expanded`; "Collapse all" closes them. `scripts/check-long-lists.mjs` measures these in a browser.

## Card Grids With Unequal Cards

A CSS grid makes every card in a row as tall as the tallest, so one tall card leaves a hole under each short neighbour (Budgets once had two 187px cards beside a 404px savings goal: a 217px hole under each). Pick the fix by what makes the cards unequal:

- **One kind of card is much taller than the rest (a goal among budgets):** make it expandable. Closed, it shows what the other cards show (name, amount, bar, status) and is about their height; the rest waits in the details. Keep `items-start` so an open card does not stretch its neighbours. See `BudgetCard` and `BudgetCardGrid`.
  - The toggle is a real `<button>` with `aria-expanded`, `aria-controls` and a name that says what it opens ("Show details for Savings"), with the 48px hit area of `Button size="icon"`. A swipe or long press is never the only route.
  - The state lives in the grid, so a "Collapse all" button can close every card at once. Show it only while a card is open.
  - Status stays text as well as colour when closed ("Off track" badge, "29.7% complete").
  - Edit and Delete stay in the closed card; do not hide an action behind the toggle.
- **A list grouped under headings, or items of unpredictable height:** flow it in CSS columns (`md:columns-2`, `break-inside-avoid` on each group and card, `pb-*` instead of a margin for the gap), as `EntityCardGrid` does for Accounts. Columns read down then across, so use them only where the order is by group, not a ranking the eye follows row by row.
- **Equal cards:** keep the grid. Do not use columns for it, and do not stretch cards to fill a row.
- **A card stretched to match its neighbour (Overview):** put its content together (the bar right under the amount) and use the room for something real, such as the two budgets closest to their limit, from tablet width up. On a phone the card stays as short as its content.

A card's own buttons stay in its top right corner at every text size (`self-start`, no `flex-wrap` on the row); the name and amount wrap in the room that is left. Do not let them drop onto a row of their own at Larger text.

Short lists are shown whole: Categories has no pager. Long ones (payees, 25 a page) fill three columns from 1280px. A control that belongs to a page's content (the Transactions layout switch) shares the filter row with Reset instead of getting a row of its own.

`scripts/check-grid-gaps.mjs` measures these gaps in a browser against the demo ledger (see its header); run it when you change a card grid.

## Section Cards

Section cards should use a visible header divider through `app-section-header`. Section titles should use `app-section-title`, which is intentionally smaller than `app-page-title`.

Headings never skip a level. A card straight under the page's `h1` passes `as="h2"` to `CardTitle` (or `ThemedCardTitle`); the default `h3` is for a card inside a section that already has its own `h2`.

Use card titles for section names, not page-scale headings. Reserve the page-title style (`app-gradient-title`, now a solid brand colour) for page headers and major report headers only.

## Wording

- **Sentence case** for headings, buttons, menu items, tabs, dialog titles and field labels: only the first word and proper names (Claude, GitHub) or acronyms (AI, CSV, API) take a capital. "Create budget", not "Create Budget".
- An action keeps one name through the whole flow: the button that opens a dialog, the dialog's title and its submit button say the same thing.
- A search box says what it searches ("Search categories"), never text copied from another page.
- Dialog, alert and sheet headings are left-aligned at every width.

## Borders And Surfaces

Use these shared classes before adding new surface styles:

- `app-action-panel` for page actions.
- `app-filter-panel` for search and filters.
- `app-table-shell` for bordered data surfaces.
- `app-card` for every card (`Card` and `ThemedCard` already have it): corners, outline and background.
- `app-mobile-row` for mobile row cards: the same look with padding.
- `app-row-selected` for selected row/card state.
- `app-section-header` and `app-section-title` for section cards.

Avoid local combinations of `rounded-xl border bg-white/50 dark:bg-black/20` when one of the shared classes fits. This keeps light and dark mode borders from drifting independently.

## Implementation Checklist

Before shipping a module screen, check:

- The title, action panel, search/filter area, and table shell are vertically ordered.
- Import appears before export, and both sit after maintenance actions.
- Search is above the data shell.
- Text passes 4.5:1 in light and dark mode (see Text Contrast), including empty and "inactive" states.
- Selectable tables show a zero-selection toolbar.
- Mobile bulk actions do not create horizontal scrolling.
- Phone cards use `SwipeableCard`, with a visible "…" or inline buttons as well (see Gestures).
- Selected mobile rows/cards have a full perimeter highlight.
- `app-warn-red`, `app-warn-amber` and `app-closed` tint a card or row, with `app-warn-text` for the sentence that says why. Never use the tint without that sentence: colour alone says nothing to many people. All is well has no colour.
- Section headings are smaller than page headings.
- Section headers use the same border treatment.

## Public Landing Page

The root homepage (`/`) is the only page that does not follow the standard module structure. It is designed for conversion and trust:

1. **Hero Section**: Must clearly state the "Privacy-first, Data local, Open sourced" mission.
2. **Social Proof/Trust**: Use badges (MIT, CircleCI) and feature previews to build credibility.
3. **Action Orientation**: Primary CTA should always lead to `/ledgers`. Secondary CTA for local installation.
4. **Theme Consistency**: Must support both light and dark modes, using the same semantic colors as the app but with more expressive typography and spacing.
5. **Guidance**: Explicitly mention the importance of backups and CSV imports to set clear expectations for local-first users.
