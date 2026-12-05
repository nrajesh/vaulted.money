# UI and wording audit (December 2026)

A review of every screen's layout and wording, made before any fixes so the owner can choose what to change. Nothing in the app was changed by this audit.

- **Code checked:** `pre-prod` at `22c4bad7`, web build, with "Generate demo data" (Home Budget ledger). The audit branch started from `main`, whose files were identical to `pre-prod` at the time; this report was then moved onto `pre-prod`.
- **Quick hide:** `feat/quick-hide` at `d41b96ea` ([#392](https://github.com/nrajesh/vaulted.money/pull/392), not in `pre-prod` yet) was checked separately, web build only. See [Quick hide](#quick-hide-392).
- **Homepage:** reviewed by Impeccable's design reviewer (findings 42 to 48).
- **Pages:** 25 routes at phone 360px light (default and Larger text), phone 360px dark, tablet 768px light, and desktop 1280px light and dark.
- **Dialogs, sheets and menus:** 19 tried, in light mode only, at phone 360px with Larger text (18 opened) and desktop 1280px (16 opened). Account, category and ledger details opened as pages, not dialogs.
- **Rubrics:** `documentation/UI_UX_STANDARDS.md`, WCAG 2.2 AA, Vercel's web interface and writing guidelines, and the rules of [Impeccable](https://github.com/pbakaus/impeccable) (its P0–P3 severity scale, audit dimensions and "refuse" list). Impeccable's scanner was not run at first; later its scanner has been run on the source and on 8 live pages (see [Impeccable critique](#impeccable-critique)).
- **Automatic checks per page:** sideways overflow, half-empty or stretched cards, unused side space, tap targets under 44px (24px hard minimum), text under 12px, measured text contrast, cut-off text, texts over 15 words.

## Summary

The app is in good shape on structure: one menu list, shared page parts, and no page wider than the screen at any size checked. The problems are mostly finish, and most of them repeat across screens, so a handful of shared fixes clear the majority.

- **Readability is the biggest issue.** Every page title in light mode is pale gradient text that fails contrast (1.7 to 2.7:1, needs 3:1). Small all-caps labels and faded sections fail too.
- **Larger text on a phone breaks five places**: the Add transaction form, suggested budgets, budget totals, Settings buttons and the Calendar month.
- **Desktop wastes space and attention**: seven header icons (one is "Log out" in an app with no account), a sidebar that starts as unlabelled icons, and card grids with half-empty rows.
- **Wording is long in places**: 89 English texts are over 15 words, 25 descriptions repeat their own heading, and page titles differ from the menu names.
- **One setting does nothing.** "Future Transactions" in Settings is saved but changes nothing except one sentence in Detailed reports (finding 35).
- **The phone footer comes and goes**: it sits at the bottom of short pages and only at the end of long ones (finding 36).
- **Impeccable's design review found worse than layout:** deleting budgets in bulk asks nothing and loses its Undo (49); the calendar, filter chips and table rows cannot be used with a keyboard (50 to 53); adding a transaction gives no confirmation (55); four screens show four spending totals for the same month (56).
- **The homepage, which customers see first,** has a headline that doesn't mention money, a film whose captions are covered, buy options led by "Coming soon" cards, and developer wording (42 to 48).
- **No P0 (blocking) problems were found.**

## Health score

Scored on Impeccable's audit dimensions, 0 (broken) to 4 (excellent). This is a judgement from the checks above, not a tool score.

| Dimension | Score | Why |
| --- | --- | --- |
| Accessibility | 1 | Title contrast fails on every page in light mode; the calendar, filter chips and table rows cannot be used with a keyboard; focus is lost after dialogs; small tap targets; five pages have no `h1`. |
| Theming | 2 | Faded (`opacity`) text in several places; the 404 page ignores dark mode; red used for a neutral choice. |
| Responsive | 2 | No overflow anywhere, but text is cut or split at Larger text, and wide screens leave large empty areas. |
| Implementation consistency | 3 | Shared components and one menu list, but about 350 hard-coded English strings and mixed date and number formats. |
| Performance | not scored | Not measured in this audit. |

## Top ten fixes

Ranked after Impeccable's design review: losing data, keyboard dead ends and totals that disagree come before layout polish.

1. **Confirm bulk deletes and offer one Undo** (49). Deleting 13 budgets asks nothing, and the Undo disappears.
2. **Remove keyboard dead ends**: calendar days, filter chips, table rows, and focus after closing dialogs (50 to 53).
3. **Make text readable**: page titles in light mode (the homepage's `--brand-accent-text` already passes and can be reused, still the owner's call under `DESIGN.md`), faded and all-caps labels, and the homepage buttons (1, 4, 42).
4. **Confirm a saved transaction and show it** (55).
5. **Make the totals agree**: leave out transfers by default everywhere and label each figure's period (56).
6. **Fix Larger text on phones**: the Add transaction form, budget figures, and the 16px close button shared by every dialog (2, 7, 8).
7. **Fix the homepage's first impression**: film captions, buy order, developer wording, the hidden fifth video (43 to 47).
8. **Build the owner's header**: Home, Hide the app, theme, then More. On phones it replaces the existing "…" menu instead of adding a third menu (3, 32, QH1, QH2).
9. **Open the desktop sidebar with labels by default** (11).
10. **Show the floating add button only where adding is the main task**, on desktop too (12).

Next after these: Settings as one list (9, 10), card grids (13, 14), the wording pass, Cmd+Z in text fields (54), and page titles with a skip link (58).

Before/after pictures of nine screens, covering all of these except the sidebar, were made with the fixes injected into the browser only. They were sent in the review session and are not stored in git. A second round, made on the Quick hide branch, shows the owner's header and Settings as one list in light and dark. They are mock-ups. Both rounds rename "Future Transactions", but that setting does nothing today, so no name is right yet (finding 35).

## All findings

**Severity** follows Impeccable: P1 fails WCAG AA or breaks a task, P2 is visibly wrong, P3 is polish. **Reach:** All = every page or user, Most = a main screen, Some = a secondary screen. **Effort:** S = under an hour, M = a few hours, L = a day or more.

| # | Finding | Page | Device | Sev. | Reach | Fix | Effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Gradient page titles 1.71–2.73:1 on white | Every page | All, light | P1 | All | Darken the light-mode title stops or use a solid colour (`--brand-title-*` in `globals.css`) | S |
| 2 | Labels collide with placeholders; "Sub-category" wraps; close button 20×20; picker search 25px tall | Add transaction dialog | Phone, Larger | P1 | Most | Label `flex: none`, value takes the rest; placeholder "Choose"; 44px close; 44px search | M |
| 3 | Seven header icons; "Log out" with no account; "Home" leaves for the website; "க" letter as the Language icon; book icon for Settings | Header | Desktop, tablet | P2 | All | Owner's choice: Home, Hide the app, theme switch if there is room, then "More" with Settings (gear icon), Language, Help, Feedback and Log out (renamed "Switch ledger"). In the apps Home opens the ledger list, the same place as Switch ledger, so the apps need only one of them | M |
| 4 | All-caps labels at 10–11px, faded with `opacity` (2.72:1 light, 2.40:1 dark) | Upcoming bills, Ledgers ("LAST OPENED"), Overview card labels | All | P1 | Most | Sentence case, 12px minimum, `text-muted-foreground`, no `opacity` | S |
| 5 | Section faded with `opacity` while "Browser Not Supported" (2.6:1 light, 3.4:1 dark) | Backup | All | P1 | Some | Hide the section, or one line saying why, at full contrast | S |
| 6 | Amounts faded (2.89–3.59:1) | Simple reports | Phone | P1 | Some | Full-contrast amounts | S |
| 7 | Totals split mid-number ("€4,801 / .14") in three narrow tiles | Budgets | Phone, Larger | P1 | Most | One panel, label and amount per line, `nowrap`, tabular figures | S |
| 8 | Amount boxes 49px wide show "6."; names cut; "Avg. Spend" overlaps "Budget" | Suggested budgets dialog | Phone, Larger | P1 | Some | Two-line rows: name, then average and a 7rem amount box | M |
| 9 | "Edit Current Ledger" / "Create New Ledger" cut off ("dit Current Ledge") | Settings | Phone, Larger | P1 | Some | Let buttons wrap (`h-auto whitespace-normal`), list layout | S |
| 10 | Card grid leaves half-empty rows; AI & agents and About cards use a third of their width; empty band under Cross-Device Continuity; sub-menu above the title | Settings | Desktop | P2 | Some | One settings list (title and help left, control right); sub-menu in a left column on desktop. Above 1280px keep the list at a readable width and centre the menu and list together, so wide screens share the space on both sides instead of leaving the right blank (the mock-up shows 1280px only). #392 does not fix the grid: Future Transactions still sits alone, with 768px empty beside it | M |
| 11 | Sidebar starts as unlabelled icons (`defaultOpen = false`) | All pages | Desktop | P2 | All | Open by default, remember the choice | S |
| 12 | Floating add button covers card content; it adds a transaction even on Settings and Budgets | Most pages | Phone; Settings at desktop | P2 | All | Show it only on transaction-led pages; add bottom padding equal to its height | S |
| 13 | Each account type has its own two-column row, leaving 561px empty beside single accounts; cards inside a card; search box a third of its panel | Accounts | Desktop, tablet | P2 | Most | Flow groups in two balanced columns, drop the outer card, full-width search | M |
| 14 | Top Account Activity card stretched to its neighbour; one-sided coloured border bars; edit icon overlaps a card corner; headings cut at Larger | Spending insights | All | P2 | Some | `items-start`, full tinted border, move the icon, let headings wrap | S |
| 15 | Five pages use `h2` for the page title (Accounts, Categories, Payees, Reports, Ledgers) | Those pages | All | P2 | Most | One `h1` per page | S |
| 16 | Titles differ from menu labels: "Essential Reports" / "Advanced Reports" vs Simple / Detailed; "Language and Localization" vs Language | Reports, Language | All | P2 | Some | Use the menu label as the title | S |
| 17 | 404 page ignores dark mode ("404" 1.06:1, link 2.38:1) | 404 | Dark | P2 | Few | Use theme tokens | S |
| 18 | Tap targets: select checkboxes 16–20px, Edit/Delete 36px, "Go to Scheduled" 26px, "Unlink Transfer" 20px | Accounts, Categories, Payees, Transactions | Phone | P2 | Most | 44px hit area (`.touch-target` or padding) | S |
| 19 | Group labels 4.30:1; "Delete" 4.08:1 | Phone More sheet; ledger edit dialog | Phone | P2 | Most | `-600`/`-700` shades per the contrast rules | S |
| 20 | Mixed dates (31/12/2026 vs "Dec 1 - Dec 31, 2026"); rate inputs show "1,0870" while amounts use "." | Overview, Currencies | All | P2 | Most | `formatDisplayDate` everywhere; one number format | M |
| 21 | About 350 hard-coded English strings in 52 files (baseline file); visible ones include the Sankey tip, the Detailed reports line and the licences intro | Reports, dialogs, Insights, Privacy | All, non-English | P2 | Some | Move to `t()` area by area, shrinking `hardcodedTextBaseline.json` | L |
| 22 | Money-flow (Sankey) chart labels overlap | Detailed reports | Phone | P2 | Some | Below 640px show a ranked list instead of the chart | M |
| 23 | Month name cut ("Decembe"); minus sign wraps away from its amount | Calendar | Phone, Larger | P2 | Most | Shorter month format at narrow widths; `nowrap` on amounts | S |
| 24 | Enabled-language chips cut off ("E…"); custom-language JSON form shown on the main screen | Language | Phone | P3 | Few | Wrap the chips; put the form behind "Add custom language" | S |
| 25 | Names cut at Larger; search placeholders cut | Upcoming bills, Currencies | Phone, Larger | P3 | Some | Let names wrap; shorter placeholders | S |
| 26 | Active budgets paginated 3 per page (Page 1 of 4); Insights paginated too | Budgets, Spending insights | Desktop | P3 | Some | Show all, or 12 per page | S |
| 27 | Red section for a neutral choice; all-caps field labels | Create budget dialog | All | P3 | Some | Neutral surface, sentence-case labels | S |
| 28 | About 60px gap above the date chip; sparkline in Budget status; "Savings are growing!" sentence; "OVERVIEW • DECEMBER 2026" repeats the title; Recent activity card 34% empty | Overview | Desktop | P3 | All | Close the gap, drop the sparkline and sentence, "December 2026", top-align | S |
| 29 | Tall ledger cards with floating icons, a duplicate "Edit Home Budget" button, "Create new ledger" card 54% empty | Ledgers | Desktop | P3 | All | Compact rows; one Edit; create as a button | M |
| 30 | "Coming soon" cards 44% empty | Support the project | Desktop | P3 | Few | One short list | S |
| 31 | Dialog headings centred in some dialogs, left in others | Dialogs | All | P3 | Most | Left-align all | S |
| 32 | Language button on every phone screen | Header | Phone | P3 | All | Move into the More menu | S |
| 33 | Categories search placeholder copied from Accounts ("Search by name, currency, e.g. 'negative'…") | Categories | All | P3 | Some | "Search categories" | S |
| 34 | 37 headings and buttons in Title Case, 105 in sentence case | Whole app | All | P3 | All | Sentence case everywhere | M |
| 35 | "Future Transactions" changes nothing. The value is saved (and offered by the Local API as `future_months`), but it only fills a sentence in Detailed reports ("next 2 months"). Reports always project scheduled transactions one year ahead (`useTransactionData`) | Settings, Detailed reports | All | P2 | Some | Owner decides: make it set how far ahead to project, or remove it (an API change). Name it after what it then controls | M |
| 36 | Footer on phones is 179px tall with a 76px blank band; the bottom safe area is added twice (footer padding plus the tab-bar spacer, read from the code). It shows at once on short pages and only at the end of long ones, so it seems to come and go between screens | Every page | Phone, apps | P2 | All | Remove it from app screens on phones and in the apps; its badges and links move to Settings, About | S |
| 37 | The app says "ledger" in 67 texts and "books" in 12 (Quick hide, sync, app lock; counted on the Quick hide branch). The project rules call ledgers "books" to the user, so this may be deliberate | Whole app | All | P3 | Some | Owner decides whether both words should stay; if not, use one everywhere | S |
| 38 | Faded green text on savings-goal budget cards (2.4–2.5:1, `text-emerald-700/60` and `/70`) | Budgets | All, light | P1 | Some | Full-colour `-700` text, no opacity (`BudgetCard.tsx` 447, 473, 552) | S |
| 39 | "Pace 46%" label is 10px and inherits `opacity-70` from its marker (about 3.5:1) | Budgets | All | P2 | Some | 12px label outside the faded marker (`BudgetCard.tsx` 517, 528) | S |
| 40 | Heading levels jump from `h1` to `h3`: `CardTitle` always renders an `h3` | Overview, Budgets | All | P3 | Most | Let `CardTitle` take the level, `h2` under the page title | S |
| 41 | Unused components with off-brand gradients: `MetricCard.tsx`, `Wealthometer.tsx`, `FinancialPulseDashboard.tsx` | None (dead code) | n/a | P3 | None | Delete them | S |
| 42 | Phone-menu "Try it" button and the Install "Web" tab are white on `--brand-accent` (2.74:1; the tab 2.05:1 in dark). "Buy Vaulted Money" is the only gradient heading (`HomeStoreLinks.tsx` 110), 1.71–2.73:1 at 24px | Homepage | Phone menu; all | P1 | Most | Navy fill like the header button; set the heading in `--brand-accent-text` like the others | S |
| 43 | The film's overlay title (repeating the main heading) and its "Full screen" button cover the film's own captions at 1, 8 and 14 seconds; unreadable at 390px (`HomePage.tsx` 617–640) | Homepage | All, worst on phone | P2 | All | Drop the overlay title; move the button to a top corner | S |
| 44 | On a first visit with no ledgers, "Try it with demo data" opens a red "Replaces all your data… can't be undone" warning. With ledgers present, the ERASE guard works well | Homepage, Ledgers | All | P2 | Most | With no ledgers, load the demo straight away | S |
| 45 | Two dashed "Coming soon" cards come before the only one you can buy, which is titled "Polar" (the payment firm); "Or get it free" links to GitHub releases; the only reason to pay is "supports continued development"; no Buy item in the menu | Homepage | All | P2 | Most | "Desktop app · €9.99 once" first, and say what paying adds | S |
| 46 | Developer wording: "Go to /ledgers", "Open /ledgers"; Install opens on `git clone` and `pnpm dev`; "Roadmap" lists only shipped releases; the "Snapshot" card is stretched and mostly empty | Homepage | All | P2 | Most | "Open the app"; installs by platform, building from source last; "What's new" | S |
| 47 | From 1024px the carousel fits exactly four cards (`HomeDemoCards.tsx` 122), so the fifth video (sync) is off-screen with no arrow or peek | Homepage | Desktop | P2 | Most | A grid of five, or a peek with arrows | S |
| 48 | "See them above" with nothing above; static examples labelled "Search in English" look like a search box; "starbuks" (a real brand); tiles "0 accounts required online" and "Auto backup rhythm"; "How it differs" wraps at 1280px. The main heading "Private Vault, Open Code" never says it is about money | Homepage | All | P3 | Most | Rewrite these lines; invented names; a headline that says what it does | S |
| 49 | Select All picked 13 budgets, about 9 of them on other pages; "Delete (13)" deleted them all with no confirmation (a single delete asks). Each Undo message was replaced by "Successfully deleted 13 budgets", which has no Undo (one message at a time, `use-toast.ts`; `Budgets.tsx` 204–242) | Budgets | All | P1 | Most | Confirm with the count; one Undo for the whole batch | S |
| 50 | Calendar days are clickable `div`s (`CalendarGrid.tsx` 193): none of the 35 can take keyboard focus, so a keyboard user cannot pick a day. Day colours and dots have no legend | Calendar | All | P1 | Most | A labelled button per day; a legend | S |
| 51 | Filter chips are clickable `Badge`s (`ActiveFiltersDisplay.tsx` 68): no focus, no role or name, 22px tall | Overview, Transactions, Reports | All | P1 | All | A button named "Remove filter: …", 44px on phones | S |
| 52 | Table rows open only on double-click (`TransactionTable.tsx` 173) despite a pointer cursor; a row's only tab stops are the checkbox and its inline links. Chart breakdown rows and sub-category links are clickable `div`s and `span`s | Transactions, Reports, Categories | Desktop | P2 | Most | One click or Enter opens the details | M |
| 53 | Closing Add transaction, Add account or Help with Escape leaves focus on the page body; Create budget never moves focus into the dialog (`AddEditBudgetDialog.tsx` 578) | Dialogs | All | P2 | All | Return focus to the button that opened it | M |
| 54 | Cmd/Ctrl+Z is caught for the whole window (`TransactionsContext.tsx` 401–408): in a text field it undoes the last delete instead of the typing | Forms | Desktop | P2 | Most | Ignore it while a text field has focus | S |
| 55 | No message after adding a transaction (`AddEditTransactionDialog.tsx` 422–487), and page 1 of Transactions is all future scheduled rows, so the new one is not visible | Transactions | All | P2 | All | A message with "Show"; open the list at today | M |
| 56 | Four spending totals for the same 1–31 December: Overview €2,674.91, Reports €2,723.51, Charts €2,109.86, Budget status €4,169.80. Overview counts transfers between your own accounts and Reports does not (a €520 income gap); Budget status ignores the date chip (`useBudgetStatus.ts`). Other causes not established | Overview, Reports, Budgets | All | P2 | Most | Leave out transfers by default everywhere; label each figure's period | M |
| 57 | Sub-category colours have no legend (commented out, `StackedCategoryChart.tsx` 167); charts take focus and are read out as their tick labels ("05070910…") | Overview, Reports | All | P2 | Most | A legend; a one-line summary label | S |
| 58 | Every route has the same browser tab title; two nested `main` areas (`sidebar.tsx` 362, `Layout.tsx` 738); no skip link, so about 27 tab stops before the content | All | All | P2 | All | A title per page; one `main`; a skip link | S |
| 59 | A payee's usual category is filled in only through the AI button, which shows only when an AI provider is set, though the lookup is local (`AddEditTransactionDialog.tsx` 278–300, 805, 1253) | Add transaction | All | P2 | Most | Fill it from history when the payee is chosen | S |
| 60 | "Financial Runway" shows a surplus (+€770.86 a month); "Total Savings" equals Net Worth on Reports; labels "Account (Sending)" and "Payee / Account (Receiving)" | Overview, Add transaction | All | P3 | Most | "Saved per month", "Net worth", plain labels | S |
| 61 | Real brands in the Upcoming bills placeholder ("Netflix") and the help drawer ("Starbucks"); a raw "2w" next to "Weekly" | Upcoming bills, Help | All | P3 | Some | Invented names; "Every 2 weeks" | S |
| 62 | Create budget's save button is below the dialog's fold at both sizes | Budgets | All | P3 | Some | A footer that stays visible | S |

## Shared patterns to fix once

Most findings above come from a few shared parts. Fixing these clears many rows at once.

- **Page header** (`app-page-header`, `app-gradient-title`): title colour (1), one `h1` (15), titles taken from `navConfig.ts` labels (16).
- **Eyebrow and fade styles**: replace `uppercase tracking-wider` small labels and `opacity-*` text with one muted label style at 12px or more (4, 5, 6, 19, 27, 28). The contrast rules in `UI_UX_STANDARDS.md` already forbid the fades.
- **Card grids**: grids holding cards of different heights get `items-start`; grouped lists flow in columns instead of one grid per group; no card inside a card (10, 13, 14, 28, 29, 30).
- **Settings rows**: one row component (title and help on the left, control on the right, wraps on phones) for Settings and the Settings sub-pages (9, 10).
- **Phone form rows** (the `min-h-14` picker rows in transaction dialogs): label never shrinks, value takes the rest, short placeholders (2).
- **Larger text**: buttons with long labels wrap (`h-auto whitespace-normal`), amounts never wrap, names wrap instead of truncating (7, 8, 9, 23, 25).
- **Tap targets**: one 44px hit-area rule for checkboxes, icon buttons, inline links and dialog close buttons (2, 18).
- **App chrome**: header actions, sidebar default and the floating add button are each one component (3, 11, 12, 32).

## Where the design review disagreed

Impeccable's design reviewer started from this report and challenged it. All of these were accepted.

- **1:** a passing colour already exists: the homepage headings use `--brand-accent-text`. Reuse it rather than invent a new title colour.
- **2:** understated. The close button is 16 by 16px at default text size in every dialog (`ui/dialog.tsx` 53), so fix it there. "Choose" is already the default text, but `resources.ts` lines 167 and 170 (and `areas/gaps.ts` 202 for Chinese) win, so change those.
- **3, 32, QH2:** phones already have two overlapping menus, "More actions" at the top and "More" in the tab bar, and the logo opens the same sheet under the untranslated name "Toggle Sidebar". The owner's More should replace "…", not add a third.
- **12:** understated. At 1280px the add button also covers the "% Spent" column on Reports.
- **20:** the cause is found. Transactions alone shows four date formats, because the table uses the browser's locale (`toLocaleDateString()`, `TransactionTable.tsx` 151 and 546), not the app's language.
- **26:** too low. Pagination hides most of the budgets that Select All deletes (49).
- **Overview's unnamed switch** (from the earlier review) has a name; one unnamed button does sit between the sidebar and the page on desktop.

## Wording

89 English texts in use are over 15 words (61 on screens, 21 built at run time, 7 possibly unused). Most long ones live in the help drawer and hints, which is the right place for them, so only on-screen texts are listed here.

**Where to edit:** keys in `src/i18n/resources.ts` win over the area files, so a key there is changed in all five languages in `resources.ts`, or replaced by a new key in an area file (see `documentation/I18N.md`). The recurrence, unlink and duplicate-removal texts are in both `resources.ts` and `areas/gaps.ts`.

### Long texts with shorter versions

| Key | Words | Suggested text |
| --- | --- | --- |
| `settings.cards.language.deleteActiveHint` | 34 | Delete custom languages with the bin icon. If it's the one in use, the app switches language. |
| `dialogs.recurrence.descriptionDeleteSelected` | 32 | {{count}} selected, some repeat. Delete only these, or their future ones too? |
| `settings.sync.passphrase.hint` | 31 | Stays on this device and out of backups. Use the same passphrase on every device. |
| `settings.sync.guide.step3` | 30 | Changes save to the folder as you work. If devices clash, you pick which copy stays. |
| `settings.api.description` | 28 | Lets apps on this computer use your data. AI agents send what they read to their provider. |
| `supportPage.help.payOnce` | 27 | Pay once for the desktop app, and for the phone apps when they launch. No subscription. |
| `dialogs.recurrence.descriptionEdit` | 25 | This repeats. Change only this one, or this and future ones? |
| `safetyBackups.restoreConfirmBody` | 25 | Replaces your data with this copy. A safety copy is made first, so you can undo it. |
| `settings.agent.demoTip` | 25 | Tip: try it on demo data first (Ledgers, then Generate demo data). It replaces your data. |
| `backup.run.unencryptedPaused` | 24 | Backup {{id}} is paused because it isn't encrypted. Set it up again with a password. |
| `dialogs.recurrence.descriptionDeleteOne` | 22 | This repeats. Delete only this one, or this and future ones? |
| `transactions.confirmations.unlinkDescription` | 22 | Unlink these transactions? They'll no longer count as a transfer. |
| `dialogs.recurrence.descriptionDeleteMany` | 21 | {{count}} repeating transactions selected. Delete only these, or their future ones too? |
| `transactions.confirmations.removeDuplicatesDescription` | 20 | Removes copies of the same scheduled transaction on the same date. You can't undo this. |
| `aiProviders.dialog.corsBlocked` | 18 | The provider blocked the connection (CORS). Try another provider or a proxy. |
| `appSettings.subtitle` | 18 | Remove: the section headings already say this. |
| `management.confirmDelete.description` | 17 | Delete the selected items? Related transactions may change. You can't undo this. |
| `feedback.dialogDescription` | 17 | Pick a topic. We'll open the matching GitHub page in a new tab. |
| `dialogs.missingCurrency.description` | 17 | Choose a currency for each new account. |
| `dataManagement.encrypt.description` | 17 | You'll need this password to restore the backup. |

### The other long on-screen texts

Every remaining on-screen text over 15 words, with a verdict.

| Key | Words | Suggested text, or verdict |
| --- | --- | --- |
| `home.platforms.intro` | 37 | Same books on every device. Automation needs the desktop app: only it can run a local server. |
| `settings.sync.status.unprotectedFile` | 26 | The sync file isn't encrypted. Set the passphrase on your other device and sync there first. |
| `settings.agent.codeSetupWhere` | 26 | Adds Vaulted Money to Claude Code in a terminal. For Plugins in the Claude app, see below. |
| `settings.agent.codeSetupReadyWhere` | 24 | Done. Type claude in a terminal and ask about your money. For the Claude app, see below. |
| `sync.conflict.keptAside` | 24 | The other copy is saved in your sync folder as {{file}}, so nothing is lost. |
| `settings.sync.guide.step2` | 23 | Use the same passphrase on each device. The cloud only ever sees encrypted files. |
| `aiHub.chat.blockNoLocal` | 22 | No local model yet. Add one under AI inside the app, or choose another way. |
| `aiHub.providers.empty` | 21 | No provider yet. Add one for category suggestions; local models (LM Studio, Ollama) need no key. |
| `aiHub.dialog.localMacOnly` | 21 | Local models such as LM Studio or Ollama work in the desktop app only. |
| `aiHub.dialog.modelHint` | 21 | Load models to pick one, or type a name. Leave blank for the provider's default. |
| `helpDrawer.ask.privacyNote` | 21 | Keep: help drawer. |
| `settings.api.desktopOnly` | 20 | The Local API needs the desktop app; web and phone apps can't run a local server. |
| `aiHub.chat.blockEmbedding` | 20 | Embedding models can't chat. Pick a chat model under AI inside the app. |
| `backup.run.passwordMissing` | 20 | Backup {{id}} is paused: its password isn't on this device. Set the schedule up again. |
| `importDuplicates.body` | 20 | {{count}} of {{total}} rows match a transaction already here (same date, account, payee and amount). |
| `aiHub.providers.removeBody` | 19 | Removes the provider and its key from this device. Transactions and categories stay as they are. |
| `settings.api.outdatedDesktop` | 18 | This desktop version has no Local API. Update the app to use it. |
| `settings.sync.status.newerVersion` | 18 | A newer version of Vaulted Money wrote this sync file. Update this app to keep syncing. |
| `home.milestones.desktopOnPolar.summary` | 18 | Keep: homepage. |
| `sync.conflict.body` | 18 | Both devices changed your books since the last sync. Choose which copy to keep. |
| `aiHub.providers.embeddingNote` | 18 | This looks like an embedding model, which can't chat or suggest categories. Pick a chat model. |
| `aiHub.chat.whereClaudeCode` | 18 | Open Claude Code (the Claude app, or claude in a terminal) and ask there. |
| `helpDrawer.ask.intro` | 18 | Keep: help drawer. |
| `supportPage.why.affordable` | 18 | Knowing what you earn, spend and have left shouldn't need a subscription. |
| `supportPage.why.onDevice` | 18 | Your money stays on your device. No account, no server. |
| `aiPermission.policy` | 18 | {{destination}} uses it under its own terms. Withdraw any time in AI & agents. |
| `safetyBackups.continueWithoutCopyBody` | 18 | No safety copy could be made, so you can't undo this. Continue? |
| `settings.sync.status.wrongPassphrase` | 17 | Wrong passphrase. Enter the one you set on your other device. |
| `settings.agent.localPrivacyLine` | 17 | With a model on this computer (such as LM Studio), your data stays here. |
| `home.hero.demoDescription` | 17 | Keep: homepage. |
| `home.stores.lead` | 17 | Keep: homepage. |
| `aiHub.summary.agentsNeedsComputer` | 17 | Needs Vaulted Money on a Mac, Windows or Linux computer; your agent connects there. |
| `aiHub.chat.whereLocal` | 17 | Open a chat in LM Studio with a model that can use tools, and ask there. |
| `aiHub.chat.notHere` | 17 | The chat happens in that app. Keep Vaulted Money open while you chat. |
| `safetyBackups.empty` | 17 | No safety copies yet. One is made before each import, AI change or sync. |
| `settings.agent.outdatedDesktop` | 16 | This desktop version can't connect agents. Update the app to use it. |
| `aiHub.dialog.unreachable` | 16 | Nothing answered at {{url}}. Check the server is running and allows other apps (CORS). |
| `aiHub.privacy.offBody` | 16 | No agent can read anything. Agents work with the desktop app only. |
| `backup.create.alwaysEncrypted` | 16 | Scheduled backups are always encrypted. You'll need this password to restore. |
| `supportPage.why.openSource` | 16 | Keep. |
| `appLock.card.secretsLost` | 16 | Your phone cleared saved secrets. Enter your AI keys, sync passphrase and backup passwords again. |

The other 28 long texts are built at run time or may be unused: the help drawer guides and hints (keep, the drawer is the place for detail), homepage milestones (keep), and the Language tour steps, which describe a custom-language form that should move behind a button (finding 24).

### Descriptions that repeat their heading

Remove these, or replace them with what the heading does not say. The standards already ask for this ("no card description that restates its own title").

| Key | Heading | Suggestion |
| --- | --- | --- |
| `dashboard.spendingByCategory.description` | Spending by Category | Remove |
| `settings.cards.currency.description` | Default Currency | Remove |
| `settings.cards.ledger.description` | Ledger Settings | Remove (the buttons say it) |
| `settings.cards.future.description` | Future Transactions | Wait for finding 35: the setting does nothing today, so the heading and text both mislead. |
| `management.entities.account.subtitle`, `.vendor.subtitle`, `.category.subtitle` | Accounts, Payees, Categories | Remove (3 keys) |
| `dataManagement.subtitle` | Data | Remove |
| `dataManagement.manual.description` | Manual Backup & Restore | "Save a backup file now, or restore one." |
| `dataManagement.demo.description` | Generate Demo Data | "Replaces all your data with sample data." (also matches the other demo-data text) |
| `dataManagement.encrypt.description` | Encrypt Backup | "You'll need this password to restore the backup." |
| `dialogs.missingCurrency.description` | Select Currency for New Accounts | "Choose a currency for each new account." |
| `scheduled.batch.description` | Schedule {{count}} Transactions | Remove |
| `budgets.page.confirmDescription` | (Delete budget) | Remove; the title can say "Delete this budget?" |
| `budgets.page.deletedMany.description` | Budgets deleted | One line: "{{count}} budgets deleted" |
| `budgets.smart.noneSelected.description` | No budgets selected | One line: "Select at least one budget" |
| `transactionsTable.duplicated.description` | Duplicated | One line: "{{count}} transactions duplicated" |
| `transactions.toasts.noDuplicates.description` | No Duplicates | One line: "No duplicates found" |
| `transactions.toasts.linked.description` | Transactions Linked | One line: "Linked as a transfer" |
| `transactions.toasts.unlinked.description` | Transactions Unlinked | One line: "Transfer link removed" |
| `transactions.toasts.scheduleCreated.description` | Schedule Created | One line: "Schedule created" |
| `transactions.toasts.scheduleUpdated.description` | Schedule Updated | One line: "Schedule updated" |
| `transactions.toasts.bulkCategorization.description` | Bulk Categorization | One line: "{{count}} transactions categorised" |
| `backup.undo.description` | Scheduled Backup Deleted | One line: "Backup schedule deleted" |
| Add transaction dialog description (`resources.ts`) | Add New Transaction | Remove "Quickly add a new transaction to your records." |

### Filler and consistency

- 12 texts start with "Please", 14 say "successfully", 4 ask "Are you sure", 9 say "cannot be undone". Drop the first three; use "You can't undo this." everywhere.
- 41 texts end in "...". Placeholders such as "Search accounts..." are used by tests to find fields, so change them together with the tests or leave them.
- "Every payment and deposit, easy to search." says "easy"; say what it does instead.
- Demo data is "Replaces all your data…" in one place and "Replaces all your transactions…" in another; it replaces all data.

### Renames the owner approved

The owner approved both, provided every device, the docs and the API say the same.

- **"Freq" becomes "Repeats"** for scheduled transactions. Three words are in use today: "Freq" and "Freq." (Upcoming bills table, `src/i18n/areas/scheduledScreens.ts`), "Frequency" (the schedule dialogs) and "Repeat" (phone Add transaction, `mobileRepeat` in `src/i18n/areas/shell.ts`). Use "Repeats" for all three, in all five languages, and in the User Guide. Keep the API field `frequency` as it is (renaming it breaks scripts); where `documentation/API.md` and the route summaries describe it in words, say "how often it repeats". Budgets also have a `frequency` (a budget period); leave that alone.
- **"Future Transactions"**: wait for finding 35. The setting does nothing today, so any name misleads. If it is made to set how far ahead the Upcoming bills list and the reports look, a name such as "Upcoming bills: months ahead" fits on every device. Keep the API field `future_months`; change its description in `src/api/routes/settings.ts`, `documentation/API.md`, `documentation/API_COOKBOOK.md`, the Postman collection and the OpenAPI summary, with `resources.ts`, `settingsScreen.ts` (five languages), `SettingsPage.test.tsx` and `api.test.ts`.

## Clutter by page

What could go, move or merge, page by page.

- **Overview:** all-caps card labels, the sparkline in Budget status, "Savings are growing!", the "Monthly Stats" box inside a card, the gap above the date chip.
- **Transactions:** many controls in the Actions menu are fine; the 26px "Go to Scheduled" link and 20px "Unlink Transfer" need real buttons.
- **Accounts, Categories, Payees:** an outer card around the list of cards, and a full-width panel holding a narrow search box.
- **Budgets:** two create buttons, a search panel and Select All all sit above the content; three summary tiles; pagination at 3 per page.
- **Spending insights:** coloured side bars on every card; pagination on a short list.
- **Settings:** sub-menu above the title, an 18-word subtitle, one card per setting.
- **Language:** the custom-language JSON form belongs behind a button.
- **Backup:** a whole faded section shown while it cannot work.
- **Ledgers:** a duplicate Edit button and floating icons on tall cards.
- **Support the project:** "Coming soon" cards mostly empty.
- **Header:** seven icons on desktop (eight with Quick hide); the Language button on every phone screen.
- **Footer:** on phones and in the apps (finding 36).

## Quick hide (#392)

Checked on `feat/quick-hide` at `d41b96ea`, web build, at phone 360px dark, phone 360px light with Larger text, tablet 768px light, and desktop 1280px light and dark. States: the Settings card, Hide, the cover with a one-click unlock, setting up a passkey, a passkey unlock that fails (a virtual passkey), the erase confirmation, and unlocking again. No sideways overflow and no text below contrast in any state.

What works:

- The card says plainly that it hides the screen and does not encrypt.
- Erasing needs a slide, has a keyboard route and a Cancel button.
- The cover has a real heading, and "Hide the app" is one press on desktop.

| # | Finding | Device | Sev. | Fix |
| --- | --- | --- | --- | --- |
| QH1 | The header grows to eight icons | Desktop | P2 | Finding 3's More menu; keep Hide as its own button |
| QH2 | On a phone-width browser, the only Hide button is in Settings (the phone header and its menu have none) | Phone | P2 | Put it in the phone header where the Language button is (finding 32) |
| QH3 | Unlock is 40px tall; Erase and Cancel are 38px | Phone | P2 | 44px |
| QH4 | Says "try again" twice: "Could not unlock. Try again." above "The passkey did not work. Try again, or erase…" | All | P3 | One line (see below); hide the top line when the help shows |
| QH5 | The whole erase box is red: text, border, background and slider | All | P3 | Neutral box; red only on the slider |
| QH6 | The keyboard hint shows to everyone, touch users too | All | P3 | Show it only while the slider has keyboard focus |
| QH7 | The floating add button covers the "Hide when this window loses focus" switch | Phone | P2 | Finding 12 (no add button on Settings) |
| QH8 | The "Passkey set up" message covers the tab bar | Phone | P3 | Raise messages above the tab bar |
| QH9 | Future Transactions still sits alone in its row, 768px empty beside it | Desktop | P2 | Settings as one list (finding 10) |
| QH10 | Ledger buttons still cut off | Phone, Larger | P1 | Finding 9 |
| QH11 | Long texts | All | P3 | Table below |

| Key (`quickHide.`) | Words | Suggested text |
| --- | --- | --- |
| `cover.eraseConfirm` | 17 | Deletes every ledger in this browser for good. You can restore a backup afterwards. |
| `card.description` | 16 | Covers the app at once, for when someone walks past. |
| `cover.eraseKeys` | 16 | Press the right arrow key to fill the slider. |
| `cover.passkeyFailedHelp` | 15 | The passkey didn't work. Try again, or erase this browser's data. |
| `card.note` | 15 | Hides the screen only. Your data is not encrypted. |
| `card.methodClick` | 12 | Anyone at this computer can unlock it with one click. |

Not covered: the desktop app (Touch ID, tray menu), the phone apps, a real passkey, and screen readers.

## Footer position

The owner asked for the footer to stay in one place instead of coming and going between screens.

- **Website at desktop width:** consistent. It always sits after the content, and on short pages it is pushed to the bottom of the window.
- **Phones:** it is 179px tall, including a 76px blank band, and sits above the tab bar. On short pages it shows at once; on long pages only after scrolling to the end. Switching tabs therefore makes it appear and disappear, which is what the owner noticed in TestFlight.
- **Measured** on the website at 390px; the doubled bottom safe area comes from reading the code, not from an iPhone.

Options:

- **A (owner's choice): no footer on app screens on phones and in the apps.** Its badges and links move to Settings, About (or the credits screen), so they are still present. The website keeps its footer.
- **B: keep it on phones,** with one bottom clearance instead of two. It will still show on short pages and not on long ones, so it keeps coming and going.

## Colours, logo and dark mode

- **The apps get the same colours.** iOS, Android and the desktop app are built from the same code and styles (`pnpm build:app`), so a colour change reaches all of them in the same release. App icons, splash screens and the tray icon are separate images in `assets/` and are not affected.
- **The light logo can stay as it is.** Its facets are peach (`#e19d72` to `#e6af8a`), the same family as today's pale light-mode titles. If titles move to the darker colour (`hsl(20 75% 36%)`, about `#a14517`), the logo still works: logos are exempt from contrast rules, and its navy outline stands out on white. A darker logo would only be for matching, so it is optional.
- **Editable logo files.** The logos the app shows are vector files: `src/assets/logo-mark-light.svg`, `logo-mark-dark.svg`, `logo-square-light.svg` and `logo-square-dark.svg`. `assets/brand/light-icon.png` and `dark-icon.png` (600 by 335 pixels, with the gold keyhole) look like the original artwork for the two logos; app icons and splash screens are PNGs in `assets/`. The repository has no PSD or other layered file. If the logo was first drawn in another tool, that original is not in the repository. The SVGs open in Illustrator, Affinity, Figma and Photoshop (Photoshop turns them into pixels). Once the title colour is decided, updated logos can be made as SVG and PNG, and as a PSD if wanted.
- **Dark mode needs no colour change for titles or the logo.** Dark titles pass (4.07 to 11.6:1) and the dark logo's teal matches them. Other dark-mode findings still stand: faded labels (4), the Backup section (5) and the 404 page (17). Tablet and dialogs were not checked in dark mode.

## Impeccable critique

Two parts, each run by its own agent: Impeccable's scanner, and its design reviewer. The design reviewer's new findings are 42 to 62 in the table, and its challenges are under "Where the design review disagreed".

### Scanner results

Impeccable engine 0.1.35 (`detect`) on `src/pages` and `src/components`, and on 8 live page scans with demo data: Overview, Transactions, Accounts, Budgets and Settings at 1280px; Overview and Settings at 390px; Overview in dark. Every scan found something; all findings are warnings. The scanner does not judge layout, and it saw each page at rest only (no menus, hover or dialogs).

| Scan | Findings |
| --- | --- |
| Source files | 4 "AI colour palette" gradients, all in code that never renders (finding 41) |
| Every light page title | Gradient text plus low contrast, one cause (finding 1) |
| Budgets, 1280px | Faded green text on the savings-goal card (38); a 10px "Pace" label (39); a skipped heading level (40) |
| Overview, light, dark and 390px | Skipped heading level (40); two contrast readings that are wrong (below) |
| Accounts, 1280px | Cards inside a card (confirms 13); its title is an `h2` (confirms 15) |
| Overview and Settings, 390px | The phone header name "Vaulted Money" at 2.7:1; as a logotype it may be exempt |
| Overview, dark | Gradient text flagged as a style only; contrast passes |

New findings, added to the table above:

- **38:** faded green text on savings-goal budget cards measures 2.4 to 2.5:1 (`text-emerald-700/60` and `/70` in `BudgetCard.tsx` lines 447, 473, 552).
- **39:** the "Pace 46%" label on budget cards is 10px and inherits `opacity-70` from its marker, about 3.5:1 (`BudgetCard.tsx` lines 517 and 528).
- **40:** Overview and Budgets jump from `h1` to `h3`, because the shared `CardTitle` always renders an `h3`.
- **41:** `MetricCard.tsx`, `Wealthometer.tsx` and `FinancialPulseDashboard.tsx` are not used anywhere; delete them.

Wrong readings: "Financial Runway" (1.9:1) and "Savings are growing!" (2.2:1) were measured against a hover tint that is invisible at rest. On the white card they pass (4.8 and 5.5:1).

### Design review

Impeccable's design reviewer, run as a separate agent. It reviewed the homepage first, then the app, at 1280px and 390px in light and dark, with demo data, and tried the main tasks: adding a transaction, creating and deleting budgets, search, dialogs and sheets.

| # | Heuristic | Score | Key issue | Next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Adding a transaction is silent; totals don't say their period | 55, 56 |
| 2 | Match with the real world | 2 | "/ledgers", "Polar", "Runway", "Sending", "2w", "Log out" | 46, 60, 3 |
| 3 | User control and freedom | 2 | Bulk delete with no visible Undo; Cmd+Z caught; focus lost | 49, 54, 53 |
| 4 | Consistency and standards | 2 | Four spending totals, four date formats, two phone menus | 56, 20 |
| 5 | Error prevention | 2 | Select All reaches other pages; bulk delete not confirmed | 49, 44 |
| 6 | Recognition rather than recall | 2 | Icon-only sidebar and header; calendar and charts use colour only | 11, 50, 57 |
| 7 | Flexibility and efficiency | 3 | Strong search and bulk actions; a payee does not fill its category | 59, 52 |
| 8 | Aesthetic and minimalist design | 2 | As the report, plus the film overlay | 3, 10, 43 |
| 9 | Recognising and recovering from errors | 3 | Field errors are specific ("Amount cannot be zero") | 49 |
| 10 | Help and documentation | 3 | Help on every page; the homepage's help is for developers | 46 |
| | **Total** | **23/40** | **Acceptable** (the earlier reduced review gave 27) | |

**Design specificity:** the app is stock shadcn: white cards, grey round icons, navy buttons and an indigo add button. Its only brand moments are the vault logo and the gradient titles, which fail contrast. The homepage has more character (rust headings, the film), but its main button is orange, so the product has three main colours. Use one passing brand colour for the selected menu item, main buttons and the focus ring, and drop the indigo.

**Cognitive load:** 4 of 8 checks fail, borderline high: too many choices (7 header icons; 9 fields at once in the desktop Add transaction form), weak hierarchy (pale titles), memory load (which total, period and transfer setting applies, 56), and no progressive disclosure (git commands on the homepage).

**Emotional journey:** a calm homepage, then a red "can't be undone" warning, then a polished Overview. The core task ends in silence, and the worst ending is "Successfully deleted 13 budgets" with no Undo.

**Personas** (only what the report did not already say):

- **Jordan, first-timer, homepage:** the headline never mentions money; meets "Polar", "/ledgers" and `pnpm dev`, then a warning about data they don't have.
- **Riley, stress tester, homepage:** the "Auto" backup tile overclaims (Backup is faded in Brave, finding 5, and the page's own table limits folder features to Chrome and Edge); free versus €9.99 is not explained.
- **Casey, one-handed phone:** film captions covered at 390px; the menu button at 2.74:1; the page is 8,013px tall and the buyable card comes third; in the app, chips are 22px, the close button 16px, and a new transaction is not on screen.
- **Alex, power user:** picks the category again for every payee unless AI is set up; Cmd+Z in a field doesn't undo typing; editing needs a double-click.
- **Sam, screen reader and keyboard:** cannot pick a calendar day, remove a filter chip or open a table row; focus drops to the page body; every page has the same title; charts read as strings of numbers.

### Run notes

- The engine was downloaded once from the `pbakaus/impeccable` GitHub releases, matched its published checksum, and ran with tracking off (`DO_NOT_TRACK=1`). It scanned the app on this computer only.
- Not used: the live overlay, hooks, `init`, and saving a critique snapshot. No repository file was changed by the tool.
- The design reviewer started from this report, which already held the scanner results, so the two were not as separate as Impeccable intends. A first design-review run was stopped early and replaced by this one.

## Batch plan

Each batch is one PR into `pre-prod`, checked at 360px with Larger text and at 1280px in both themes, with the usual checks (lint, types, tests, build). Wording changes cover all five languages.

1. **Readable everywhere** (S): title colour, eyebrow and fade styles, 404 dark mode, More sheet and Delete contrast, budget-card fades. Findings 1, 4, 5, 6, 17, 19, 38, 39. Needs the owner's decision on the title colour first.
2. **Larger text on phones** (M): Add transaction rows, suggested budgets, budget totals, Calendar, Language chips, cut names, 44px close buttons and pickers. Findings 2, 7, 8, 23, 24, 25.
3. **App chrome** (M): the owner's header, sidebar open by default, floating add button rules, Language off the phone header, footer off app screens. Findings 3, 11, 12, 32, 36, QH1, QH2, QH7.
4. **Card grids** (M): Accounts columns, Insights and Overview alignment, Ledgers rows, Support page, budget pagination, tap targets. Findings 13, 14, 18, 26, 28, 29, 30.
5. **Settings as a list** (M), after #392 merges, so the two do not conflict in `SettingsPage.tsx`. Includes the Quick hide card and the decision on the forecast setting; if that touches `future_months`, follow the Local API checklist. Findings 9, 10, 35, QH9, QH10.
6. **Wording pass** (M): titles from menu labels, one `h1`, sentence case, the tables above, filler. Findings 15, 16, 27, 31, 33, 34, 40.
7. **Consistency** (M to L, can be split): date and number formats, the phone fallback for the money-flow chart, hard-coded English area by area, the renames below, one word for ledger. Findings 20, 21, 22, 37, and deleting the unused components (41).
8. **Quick hide polish** (S), on #392 or right after it: 44px buttons, one "try again", a calmer erase box, the keyboard hint, toasts above the tab bar, the long texts. QH3 to QH6, QH8, QH11.
9. **Public demo names** (S): rename the three brands below and add them to the test's list, with the brands in 48 and 61.
10. **Safety and feedback** (S): confirm bulk deletes with one Undo, Cmd+Z only outside text fields, a message after adding a transaction. Findings 49, 54, 55.
11. **Keyboard and screen readers** (M): calendar days, filter chips, table rows, focus after dialogs, chart legends and labels, page titles, one `main`, a skip link. Findings 50 to 53, 57, 58.
12. **Homepage** (S to M): buttons and heading contrast, the film overlay, the first-visit demo, buy order, wording, the fifth video. Findings 42 to 48.
13. **Totals and labels** (M): one rule for transfers, periods on every figure, payee fills category, plain labels. Findings 56, 59, 60, 61, 62.

Start with 10 and 11, which the top ten ranks first. Batches 1 to 3 touch different files and can run in parallel; 4 and 5 both touch card layouts, so run them one after the other.

## Not covered

- The desktop app (Electron) and phone apps (iOS, Android) themselves, and the cards that only show there: app lock, Local API, connecting agents.
- The app with AI switched on.
- Tablet 768px in dark mode, desktop at Larger text, and every dialog in dark mode.
- The footer on a real phone: finding 36 was measured on the website at 390px; the doubled safe area was read from the code, not seen on an iPhone.
- These dialogs: transaction details at desktop size, account, category and ledger details (those opened as pages instead), duplicate removal, reconcile, and the AI provider dialog.
- Performance.
- Screen readers and keyboard-only use beyond the automatic checks (names, headings, contrast, target size).

## Noticed outside this audit

- **Real brand names in the public demo.** `src/utils/demoDataPlan.ts` puts "Premier Inn", "Pret A Manger" and "Transport for London" in the Home Budget ledger (a UK trip). They appear 5 times each in every generated demo, whatever the date or seed. Home Budget is the ledger the website's "Try it with demo data", the store screenshots and the videos use, so this is public, and the owner's rule for public demo data applies. Rename them and add them to the brand list in `src/utils/demoDataPlan.test.ts` (batch 9).
