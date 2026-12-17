# Wasted space audit (December 2026)

A look at the whole app for screen space that does nothing: empty strips beside a lone button, headers that stack when they could share a row, cards much bigger than what is in them, and long lists that scroll when they could sit in columns. Nothing in the app was changed. This report finds, measures and proposes only.

It was triggered by one screen: on a phone, the Transactions page puts the **Actions** button on its own row under the title, with about two thirds of that row empty. The audit asks where else the app does the same, and what else wastes room.

- **Code checked:** `pre-prod` at `02db47d0` ([#444](https://github.com/nrajesh/vaulted.money/pull/444)), web build served from Vite, with the demo data (Home Budget ledger).
- **Screens:** every route in `src/App.tsx` (24 routes, 23 distinct screens: the AI hub has two routes that show the same page), light and dark, at 360, 390, 768, 1024, 1280 and 1600px wide, plus 360px with **Larger text**. That is 336 page states, each measured and photographed (one dark screenshot, Your data at 1024px, timed out; its measurements were taken).
- **Also covered:** seven dialogs and sheets at 390 and 1280px (Add transaction, Create budget, Add account, Add scheduled, the Actions menu, the phone More sheet, Help on phone), the Impeccable scanner (engine 0.1.35) on 168 live page states, and an independent design review that was not shown this report or the scanner output.
- **Trigger case:** a separate task, "Phone header: Actions beside the title" (task_83a7bbea), may fix the Transactions header. No pull request for it existed when this audit ran, so finding F1 lists Transactions as the trigger and the batch plan keeps it separate.
- **Owner decisions kept:** the word "ledger" stays, no em dashes, sentence case.
- **Severity:** P1 is a large saving on a main screen at a common size, P2 is a clear saving on a screen people use less or a smaller saving on a main one, P3 is polish. **Effort:** S under an hour, M a few hours, L a day or more.
- **Source of each figure:** **measured** means a script read the box sizes from the live page (px are CSS pixels, percentages are of the viewport height or width as stated). **seen** means I measured it from the screenshot. **reviewer** means only the independent reviewer reported it and I did not re-measure it; those numbers are estimates by eye.

## Summary

The app is generally tight on desktop. The waste is concentrated in five places:

- **Phone page tops.** Under the title a phone shows up to four stacked rows (an Actions button, a date chip, a search box, a switch and Reset) before the first row of data. On Transactions that is 256px, 30% of an iPhone screen, before the first transaction.
- **Rows with one thing in them.** A lone button on its own row (Actions, Export, Reset, Select all, Manage, the layout toggle) appears on about ten screens. Each costs 32 to 44px of height and leaves 60% to 70% of the row empty.
- **Grids and tables that do not use their width.** The Budgets grid leaves 217px holes beside goal cards, Reports: Simple leaves 450px empty beside a clipped table, Currencies puts 650px between a name and its rate.
- **Long single-column lists.** The licences page is 13,084px tall (87 libraries at about 150px each). Spending insights is about 2,200px of cards on a phone.
- **Summary tiles inside cards.** Three bordered tiles stacked on a phone cost about 115px each for one number.

Dialogs are fine. Every one that does not scroll fills its box to within 13 to 49px at the bottom; the only one worth a look is Create budget (finding F25).

Nothing overflows sideways at any width, including 360px with Larger text, and dark mode matches light (see [Theme](#theme)).

### Ranked findings

| #   | Screen                                                     | Width            | What is wasted                                                            | Measured gap                                                         | Proposal in one line                                               | Effort | Priority |
| --- | ---------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------ | ------ | -------- |
| F1  | Transactions (trigger), Reports: Simple, Reports: Detailed | 360 to 639       | Lone Actions or Export button on its own row                              | 64px tall band, 230 to 267px empty beside it (64% to 69% of width)   | Put the button on the title row, wrapping when it does not fit     | S      | P1       |
| F2  | Upcoming bills, Overview, Charts, Reports (done)           | all              | Three to five stacked filter rows                                         | Upcoming bills 160px of rows for one search; desktop chip row 44px   | One row for search and Reset; chip joins the switch row from 640px | S to M | P1       |
| F3  | Budgets                                                    | 768 to 1600      | Grid row stretched by a goal card                                         | 217px hole under short cards at 1280 (27% of height)                 | CSS columns with `break-inside-avoid`                              | S      | P1       |
| F4  | Reports: Simple                                            | 768 to 1600      | Income table beside a much taller Expenses table; Variance column cut off | About 450px empty, 70% of the Expenses block                         | Stack Income over Expenses, or a 1 to 2 split                      | S      | P1       |
| F5  | Overview, Reports: Simple                                  | 360, 390         | Three stacked tiles for three numbers                                     | About 115px per tile, 340px to 455px in all                          | One card, three 44px rows                                          | S      | P1       |
| F6  | Spending insights (done)                                   | 360, 390         | One 184px card per budget                                                 | About 2,200px, 297% of the screen                                    | 100px rows, period beside the name                                 | M      | P1       |
| F7  | Open source licences (done)                                | all              | One 147px card per library                                                | 13,084px, 87 libraries                                               | One 52px row each, two columns from 1024px                         | S      | P2       |
| F8  | Currencies (done)                                          | 360, 1280        | Delete icon alone on a row; name far from rate                            | About 40px per row on phones; 650px gap on desktop                   | Icon beside the rate; two columns from 1024px                      | S      | P2       |
| F9  | Ledger list                                                | 360 to 1600      | Large logo block before the first ledger; narrow centred column           | First ledger at 62% to 66% of the screen; 52% of width empty at 1600 | Compact heading, three columns from 1280px                         | S      | P2       |
| F10 | Settings                                                   | 360, 768 to 1600 | Centred 768px column; two-row tab strip on phones                         | 288px blank each side at 1600; 78px strip                            | Left aligned, two columns from 1024px; one-row tabs                | M      | P2       |
| F11 | Categories, Payees                                         | 1280             | Paged by 10 with room for more                                            | 109 payees need 11 pages                                             | Three columns, 25 or all per page                                  | S      | P2       |
| F12 | Transactions (done)                                        | 768              | One column of 670px cards, 40% empty                                      | About 700px of extra scrolling                                       | Two cards per row from 640px                                       | M      | P2       |
| F13 | Reports: Detailed                                          | 1280, 1600       | Trend chart mostly blank; Money flow sized by a fixed height              | About 400px                                                          | Crop the axis to the data; size by node count                      | M      | P2       |
| F14 | Transactions cards (done)                                  | 360, Larger text | Right column steals width and leaves blank under the amount               | 30 to 40px per card                                                  | Menu on the amount line, tags full width                           | M      | P2       |
| F15 | Upcoming bills cards (done)                                | 360              | Cards 170 to 215px for four facts                                         | About 900px over ten cards                                           | One fixed 110px layout                                             | M      | P2       |
| F16 | Overview                                                   | 768 to 1600      | Budget status card stretched to match its neighbour                       | 105px empty in the card (36% of 291px)                               | Bar under the amount; use the room                                 | S      | P3       |
| F17 | Calendar                                                   | 360, 1280        | Two header rows; day panel taller than its list                           | About 100px of header; 235px empty (34% of the panel)                | One header row; panel ends with its list                           | S      | P3       |
| F18 | Transactions                                               | 768 to 1600      | Layout toggle alone on a row                                              | 52px tall, 789px empty at 1280 (62%)                                 | Move it into the switch row                                        | S      | P3       |
| F19 | Upcoming bills table (done)                                | 768, 1024        | Date wraps onto three lines, rows 80 to 90px                              | About 40px extra per row                                             | Date column does not wrap                                          | S      | P3       |
| F20 | Budgets                                                    | 360              | Select all alone on a row; goal card icons on their own row               | About 50px at the top; 45px per goal card                            | Icon in the search row; icons beside the figure                    | S      | P3       |
| F21 | Your data, Settings                                        | 360              | Buttons one per row at 40% width                                          | 135 to 165px empty beside each                                       | Two-column button grid                                             | S      | P3       |
| F22 | AI and agents                                              | all              | A switch bar and a status card for one setting                            | About 60px; card 976px wide with 30% filled                          | Put the switch inside the card                                     | S      | P3       |
| F23 | Backup                                                     | 360, 1280        | Card that only says "No active backups."                                  | 165px                                                                | One line inside the create card                                    | S      | P3       |
| F24 | Accounts, Categories, Payees cards                         | 360, Larger text | Edit and delete icons on their own row                                    | About 45px per card                                                  | Icons in the top right corner                                      | S      | P3       |
| F25 | Create budget dialog (done)                                | 1280             | Single column that scrolls inside a 720px box                             | 512px wide box, scrolls                                              | Two columns from 1024px                                            | M      | P3       |
| F26 | Charts (done)                                              | 1280, 1600       | By-category rows with 65% empty                                           | About 320px                                                          | Proportion bar or two columns                                      | S      | P3       |
| F27 | Homepage (done)                                            | 360, 1280        | Empty slot in the video grid; film below the fold on phones               | One 420 by 280px cell; film at 66% of the screen                     | Fill the slot; shorter hero                                        | S      | P3       |

## Findings

Screenshots are named `<text size>/<theme>/<width>/<page>.png` inside the capture folder (see [Run notes](#run-notes)). They are kept out of git and can be regenerated.

### F1 Phone header: a lone button on its own row (trigger case)

- **Where:** Transactions (Actions), Reports: Simple and Reports: Detailed (Export). Same shape, different alignment: Actions sits right, Export sits left.
- **Seen in:** `default/light/390/transactions.png`, `default/light/360/transactions.png`, `default/light/360/reports-simple.png`, `default/light/360/reports-detailed.png`, `larger/light/360/transactions.png`. Dark is identical.
- **Measured:**
  - Transactions at 390px: title `y` 80 to 116, Actions button at `x` 272, `y` 136, 106 by 44px. The 260px to its left is empty (67% of the width). The band the row adds is 64px (44px button plus a 20px gap), 7.6% of an 844px screen. At 360px the empty strip is 230px (64%) and the band is 8.6% of 740px.
  - Reports: Simple and Detailed at 390px: Export at `x` 12, 99px wide, so 267px to its right is empty (68%). Same 64px band.
  - At Larger text and 360px the band grows to 80px (10.8% of 740px).
- **Why:** `.app-page-header-row` is `flex-col` below 640px (`src/globals.css` line 386), and `PageActionBar` is `w-full justify-end`, so the button always drops to its own row. On Transactions the phone also hides the primary button (`hidePrimaryOnPhone`), so the row holds one button and nothing else. Reports use their own header in `src/pages/reports/ReportLayout.tsx` (line 382: `flex-col items-start`, which is why Export sits left).
- **Proposal:** on phones let the title row wrap instead of stack: `flex-row flex-wrap items-center justify-between gap-x-2 gap-y-2` on `.app-page-header-row` (and the same change in `ReportLayout`), and `w-auto` on the bar. The button then sits beside the title when it fits and drops under it when it does not.
- **Does it fit?** At 360px and default text there are 336px of row. Transactions needs 172px (title) + 44px (the info button) + 8px gap + 106px (Actions) = 330px, so it fits by 6px. Reports: Simple needs 317px and Reports: Detailed needs 336px, which is exactly full. At Larger text and in longer translations the sums fail, and `flex-wrap` falls back to today's layout, so nothing overflows and nothing is lost. Never force one row.
- **Standards check:** `UI_UX_STANDARDS.md` says the title must not share a row with _dense action groups_ on mobile. A lone menu button is not a dense group, so this stays inside the rule. The button keeps its 44px height. Accounts, Categories, Payees, Budgets and Upcoming bills have two buttons (245 to 300px) and cannot share a row with a 128 to 197px title at 360px (the sums come to more than 380px), so they correctly stay on two rows. At Larger text, Budgets and Upcoming bills stack their two buttons (each about 180px of 330px). Make those two equal full-width buttons so the empty strip on the left goes; the height does not change.
- **Effort and priority:** S, P1. Transactions is also the subject of task_83a7bbea; if that lands first, keep the change in `.app-page-header-row` and drop the Transactions edit.
- **Status:** done. Reports' Export in #448; Transactions (the trigger case) in the Filters button change: `TransactionPageHeader` opts in with `besideTitleOnPhone`, and `scripts/check-page-tops.mjs` asserts it (beside the title at 390px, under it at 360px with Larger text).

### F2 Filter rows: stacked, with a status line and a lone Reset

- **Where:** Upcoming bills (worst), and the shared filter block on Overview, Charts, Reports: Simple and Detailed, Transactions.
- **Seen in:** `default/light/390/scheduled.png`, `default/light/1280/scheduled.png`, `default/light/1280/overview.png`, `default/light/390/overview.png`.
- **Measured:**
  - Upcoming bills at 390px: after the buttons come a "No filters applied" line (about 20px), the search box (44px) and a right-aligned Reset row (32px). The title ends at `y` 116 and the first bill starts at `y` 360, so 244px (29% of the screen) sits above the data. At 1280px the Reset row is 32px tall and 877px of it is empty (68%).
  - Transactions at 390px: title bottom 116, first card top 372, so 256px (30%).
  - Overview at 390px: 224px (27%). At 1280px the three filter rows run from the title (`y` 142) to the first card (`y` 333): 191px, 24% of 800px, of which the date chip row is 32px high and 729px empty (57%).
- **Why:** the standards ask for "one search and filter area per screen" and "controls that belong together share one row". The area is one block, but it is built from separate rows: status text, search, chip, switch, Reset.
- **Proposal:**
  - Upcoming bills: keep the "No filters applied" row, because `UI_UX_STANDARDS.md` keeps it always mounted so nothing shifts when the first filter is added (the "empty selection bar" rule is about bulk selection, not this). Instead make Reset an icon button inside the search row, which removes the separate 32px Reset row. Saves about 40px on phones (5%), not the 100px first estimated.
  - From 640px up, put the date chip on the same row as "Exclude transfers" and Reset (switch left, chip in the middle, Reset right). Saves 44px (5.5% of 800px) on five screens.
  - Phones, optional and larger (L): one **Filters** button next to the search box that opens the chips and the switch in a sheet, leaving one row. Needs an owner decision because it hides the date chip; the owner is keeping the chip visible until then (see Owner decisions).
- **Standards check:** Reset as an icon keeps a 44px hit area and an `aria-label`. Do not hide the date chip without a replacement, because totals depend on it.
- **Effort and priority:** S for the first two, L for the sheet. P1.
- **Status:** the Upcoming bills Reset icon is done (#448). The phone part is done as the Filters button the owner chose (see Owner decisions): one shared `PhoneFilters` on Transactions, Overview, Charts, Reports and Upcoming bills. Measured from the title's top to the bottom of the filter block at default text: Transactions 276px to 108px (360px) and 276px to 108px (390px), Overview 212 to 104 and 212 to 104, Charts 204 to 96 and 204 to 96, Reports 196 to 104 and 212 to 88, Upcoming bills 216 to 168 at both widths (its two buttons stay on their own row). At 360px with Larger text: Transactions 345 to 210, Overview 265 to 130, Charts 255 to 120, Reports 340 to 205, Upcoming bills 327 to 275. At 768px nothing changes. The desktop part is done too: from 640px the applied-filter chips share the switch row (switch left, chips in the middle, Reset right) on Transactions, Overview, Charts and Reports, and the search row on Upcoming bills, so they no longer take a row above the search box (`TransactionSearchBox` `toolbar`). Measured from the title's top to the bottom of the filter block at default text: 196 to 198px before, 148 to 150px from 1024px (Transactions from 1280px), so 48px saved; at 640 and 768px, and Transactions at 1024px, 168 to 170px, so about 28 to 30px, because two chips wrap inside the middle zone there. Upcoming bills 156 to 108px (768px and wider), 196 to 148px at 640px. With nothing applied the saving is the full 48px at every width from 640px. Tab order is now search box, switch, chips, Reset (chips used to come first); removing the last chip returns focus to the search box. `scripts/check-page-tops.mjs` measures the block at 640, 768, 1024, 1280 and 1600px and at 640px with Larger text.

### F3 Budgets: holes beside goal cards

- **Seen in:** `default/light/1280/budgets.png`, `default/light/1600/budgets.png`, `default/light/768/budgets.png`.
- **Measured:** at 1280px the first row of cards is 187px, 187px and 404px tall (the third is a savings goal). The two short cards leave a 217px hole under each (27% of 800px), about 315px wide (the reviewer counted four such holes on the full page). At 1600px the same hole is about 420px wide. Columns would take back up to 217px per tall card.
- **Why:** `BudgetCardGrid` uses `items-start` correctly (a stretched card would be worse), but the row height still follows the tallest card, so every short neighbour sits above blank space.
- **Proposal:** `md:columns-2 lg:columns-3` with `break-inside-avoid` on each card, as the standards already ask for grouped lists. Keep each card's own tab order by leaving the DOM order alone.
- **Standards check:** no card inside a card, `items-start` stays for any remaining grid. The "Active budgets" heading is not affected.
- **Effort and priority:** S, P1.

### F4 Reports: Simple on desktop: a short Income table next to a tall Expenses table

- **Seen in:** `default/light/1280/reports-simple.png`, `default/light/768/reports-simple.png`.
- **Measured (seen):** the Income table has two rows and the Expenses table eleven, so about 450px of the left half is empty (70% of the Expenses block). The Expenses table is squeezed into the right half: at 1280px the Variance column is cut off ("Variance" then a clipped column) and large variances wrap onto two lines. At 768px the Budget column is cut too.
- **Why:** two equal columns regardless of how much each holds.
- **Proposal:** stack Income over Expenses at full width, or a 1 to 2 split (`lg:grid-cols-[1fr_2fr]`). Either removes the clipping as well.
- **Effort and priority:** S, P1. (Also an overflow bug at 768px; worth fixing even if the layout stays.)

### F5 Phone summary tiles

- **Seen in:** `default/light/360/overview.png` (Net, Income, Expenses), `default/light/360/reports-simple.png` (Net worth statement), `larger/light/360/overview.png`.
- **Measured (seen):** each tile is about 115px for a label and one figure. Overview's three tiles take about 455px at 360px and about 500px at Larger text. Reports: Simple's three bordered tiles inside the Net worth card take about 485px. The scanner flags the Reports tiles as a card inside a card (`nested-cards`, flagged on Reports: Simple).
- **Proposal:** one card, three 44px rows (label left, figure right, no inner borders). About 140px in all. Saves 315px on Overview (43% of 740px) and about 340px on Reports. Let the figure wrap under the label at Larger text, and stop "+€1,127.29 / month" breaking across two lines (`whitespace-nowrap tabular-nums` on the figure with the label above).
- **Standards check:** removes a nested card; amounts keep `whitespace-nowrap tabular-nums`.
- **Effort and priority:** S, P1.

### F6 Spending insights on phones (done, batch 4)

- **Seen in:** `default/light/360/insights.png`, `default/light/390/insights.png`.
- **Measured (seen):** 12 budget cards at about 184px each (title, period, spent line, bar, status line), about 2,200px, 297% of a 740px screen.
- **Proposal:** expandable cards (owner decision): a closed card is a 100px row, name and period on one line, "Spent €408 of €330" and the bar below, status as a colour word. Saves about 1,000px. From 768px the grid already uses two or four columns well (see [Where space is used well](#where-space-is-used-well)).
- **Effort and priority:** M, P1. Keep the red, amber and green states and their text (colour alone is not enough).

### F7 Open source licences (done, batch 4)

- **Seen in:** `default/light/1280/acknowledgments.png`, `default/light/360/acknowledgments.png`.
- **Measured:** 87 libraries. Page height 15,672px at 360px (2,118% of 740px), 15,409px at 390px, and 13,084px at every width from 768px up (1,636% of 800px at 1280px). Each card is 147px tall from 768px up and 171px at 360px, holding a name, a version, a licence word and a "Show license text" button on its own 60px row; 531px to 1,155px of that row is empty on desktop.
- **Proposal:** one 52px row per library: name and version left, licence right, the text opens in place. Two columns from 1024px. Roughly 4,900px in one column and 2,500px in two.
- **Standards check:** at Larger text the scanner reports names overflowing their card by up to 67px (`text-overflow`), so rows must wrap names rather than truncate.
- **Effort and priority:** S, P2 (a rarely opened page, but the largest saving in the app).

### F8 Currencies (done, batch 4)

- **Seen in:** `default/light/360/currencies.png`, `default/light/1280/currencies.png`.
- **Measured (seen):** at 360px each row is about 110px because the delete icon sits alone under the name, leaving about 40px of blank; about 400px over ten rows. The list also scrolls inside its card. At 1280px the name is far left and the rate and delete icon far right, with about 650px empty between them (70% of the 925px table).
- **Proposal:** delete icon beside the rate field (row about 64px); from 1024px a two-column grid of rows (saves about 310px). Remove the inner scroll so the page scrolls once.
- **Standards check:** the delete icon keeps a 44px hit area; two small controls within 44px of each other need `gap-1` or more.
- **Effort and priority:** S, P2. The scanner also flags the Currencies cards as nested; the grid proposal removes the inner "Add new currency" card.

### F9 Ledger list

- **Seen in:** `default/light/360/ledgers.png`, `default/light/1280/ledgers.png`, `default/light/1600/ledgers.png`.
- **Measured:** the logo, the wordmark and the tagline take about 270px at 360px before the search box, so the first ledger card starts at about `y` 460 (62% of 740px); reviewer estimate for 1280px is `y` 528 (66% of 800px). "Manage" sits alone under the search box (36px tall, 507px empty at 1280). "Last opened Nov 20, 2026" wraps to two lines even in 380px cards. At 1600px the list is a centred 768px column with 832px (52%) blank, and the ledgers sit in two 370px columns.
- **Proposal:** once a ledger exists, a compact heading (logo and wordmark on one row, about 90px), "Manage" beside the search box, the date on one line, and three columns from 1280px (`max-w-5xl`). This is the screen shown every time the app opens, so it reaches every user.
- **Effort and priority:** S, P2.
- **Done (batch 5, `scripts/check-settings-space.mjs`):** With ledgers, the name is a one-row heading (a 48px logo beside the wordmark), "Manage" sits in the search row, "Last opened" stays on one line, and the list runs three across from 1280px (`max-w-5xl`; the chevron is hidden there so the buttons stay beside the name). First ledger now starts at 36% of a 740px phone and 32% of an 800px screen (was 62% to 66%). A first visit with no ledgers keeps the big welcome.

### F10 Settings

- **Seen in:** `default/light/1600/settings.png`, `default/light/1280/settings.png`, `default/light/360/settings.png`.
- **Measured:** on desktop the cards sit in a `max-w-3xl` (768px) column centred in a 1344px content area: 288px blank on each side (43% in all), while the tab strip above spans the full width and the page title is indented to the column edge (an inconsistency with every other page). The page is 1,318px tall from 768px up. On phones the five-tab strip wraps to two rows (78px, 10.5% of 740px) with only two tabs on the second row.
- **Proposal:** left align the content with the tab strip and put "This ledger" and "Every ledger on this device" side by side from 1024px (about 800px tall). On phones use a single scrolling tab row with the active tab scrolled into view, about 40px saved; at Larger text it wraps to as many rows as it needs.
- **Effort and priority:** M, P2.
- **Done (batch 5, `scripts/check-settings-space.mjs`):** Content is left aligned with the tab strip (no centred 768px column); "This ledger" and "Every ledger on this device" sit side by side from 1024px. The phone tab strip is one scrolling row of about 50px (was two rows, 78px) with the selected tab scrolled into view; at Large and Larger text it wraps. Tabs keep a 48px tap area (`touch-target`).

### F11 Categories and Payees

- **Seen in:** `default/light/1280/categories.png`, `default/light/1280/payees.png`.
- **Measured:** 20 categories are shown 10 at a time ("Showing 1 to 10 of 20") in two columns of 80px cards. Payees: 109 payees, 11 pages of 10 (reviewer).
- **Why it matters:** `CLAUDE.md` says to show a short list whole, not in pages (Budgets once showed three at a time, and Select All then deleted budgets nobody had seen).
- **Proposal:** three columns from 1280px, 25 per page for payees, all of the categories on one page. About 40% less height.
- **Effort and priority:** S, P2.

### F12 Transactions at 768px (done, batch 6)

- **Seen in:** `default/light/768/transactions.png`.
- **Measured (seen):** the list and details split needs a 720px list area (`SPLIT_MIN_WIDTH`), and at 768px the area is 672px, so the page shows one column of 670px cards about 140px tall with about 40% of each empty on the right. The list runs about 1,500px for ten rows.
- **Proposal:** two cards per row from 640px, or the table at 768px. Saves about 700px.
- **Effort and priority:** M, P2.

### F13 Reports: Detailed charts

- **Seen in:** `default/light/1280/reports-detailed.png`.
- **Measured:** the Money flow card shows four to six zero-flow labels (Brokerage, Savings, UK Account) stacked at the top right with no ribbons; seen. The net income trend (reviewer): the line occupies the left 5% of the plot and the axis runs to May 2027, so about 95% of a 250px chart is blank; not re-measured.
- **Proposal:** crop the x axis to the data plus the forecast actually drawn, drop nodes with no flow, and size Money flow by node count (about 500px instead of 880px). Saves about 400px.
- **Effort and priority:** M, P2.

### F14 Transaction cards on phones (done, batch 6)

- **Seen in:** `default/light/360/transactions.png`, `larger/light/360/transactions.png`.
- **Measured (seen):** the scheduled icon and the three-dot button stack in a 40px right column beside the amount, with blank under the amount. At Larger text the text column shrinks to about 190px and cards run about 210px with three to five wrapped lines.
- **Proposal:** the three-dot menu on the amount line, the scheduled icon inline with the date, notes and tags at full card width. Saves 30 to 40px per card.
- **Standards check:** the menu button stays 44px; `SwipeableCard` rules (`min-w-0`, opaque layer) unchanged.
- **Effort and priority:** M, P2.

### F15 Upcoming bills cards on phones (done, batch 6)

- **Seen in:** `default/light/360/scheduled.png` (reviewer, confirmed by eye).
- **Measured (reviewer):** cards are 170 to 215px for four facts, because Date and Repeats sit side by side on some cards and stacked on others. Ten cards cost about 2,000px.
- **Proposal:** expandable cards (owner decision), one fixed closed layout of about 110px: payee and amount, then date, repeat and account on one line, then chips. Saves about 900px over ten cards.
- **Effort and priority:** M, P2.

### F16 Overview: Budget status card stretched

- **Seen in:** `default/light/1280/overview.png`, `default/light/1600/overview.png`.
- **Measured:** at 1600px the card is 640 by 291px with a 105px gap (36% of its height) between "remaining" and the progress bar. Its neighbour, Saved per month, has a largest inner gap of 29px.
- **Proposal:** put the bar directly under the amount and use the freed room for the top two over-budget categories, or let the cards end at their own height. Do not stretch the neighbour to match.
- **Effort and priority:** S, P3.

### F17 Calendar

- **Seen in:** `default/light/360/calendar.png`, `default/light/1280/calendar.png`.
- **Measured:** on phones the month and year pickers (44px, centred, about 140px empty each side) and the Today and arrow row (40px) take about 100px before the weekday labels, which start at about `y` 300 (190px below the title, 26% of 740px). At 1280px the day panel is 480 by 691px and its content ends at 456px, leaving 235px blank (34% of the panel).
- **Proposal:** one row on phones: previous, "Nov 2026", next, Today (about 330px, fits at 360px, wraps at Larger text; saves about 55px). On desktop let the panel end with its list (`lg:h-auto`).
- **Effort and priority:** S, P3. The scanner reports the calendar cards as nested; the header change does not add any.

### F18 Transactions: layout toggle on its own row

- **Seen in:** `default/light/1280/transactions.png`, `default/light/1600/transactions.png`.
- **Measured:** "List and details" and "Table" sit on a right-aligned row 36px tall with a 16px margin: 52px, 6.5% of 800px, with 789px empty beside it at 1280px (62%) and 1,109px at 1600px (69%).
- **Proposal:** move the two buttons to the end of the "Exclude transfers" and Reset row. Saves 52px.
- **Effort and priority:** S, P3.

### F19 Upcoming bills table at 768 and 1024px (done, batch 6)

- **Seen in:** `default/light/768/scheduled.png`, `default/light/1024/scheduled.png`.
- **Measured (seen):** dates break onto three lines ("Nov / 22, / 2026") and payee and account onto three, so rows are 80 to 90px instead of about 48px. This is the reverse of the others: too little width in some columns while the Repeats and Category columns have room.
- **Proposal:** Date column `whitespace-nowrap`, let Payee take the slack, and move Sub-category under Category below 1100px. Saves about 40px per row.
- **Effort and priority:** S, P3.

### F20 Budgets on phones

- **Seen in:** `default/light/360/budgets.png`.
- **Measured:** "Select all" sits alone on its own row under the search box (130px wide, 40px tall, 66% of the row empty). Goal cards put edit and delete on their own 45px row, while ordinary cards put them on the "remaining" line.
- **Proposal:** a select-all icon button inside the search row (44px hit area); the same bottom line on goal cards.
- **Effort and priority:** S, P3.

### F21 Buttons one per row on phones

- **Seen in:** `default/light/360/data-management.png`, `default/light/360/settings.png`.
- **Measured:** Export JSON (151px), Export encrypted and Import JSON each take a 40px row of a 336px width, leaving 135 to 187px empty (37% to 48%); Reset all data and Generate data also take a row each. From 768px they already share a row. On Settings the "Edit current ledger" and "Create new ledger" pair stacks at 360px (147px empty, 41%) but shares a row at 390px.
- **Proposal:** a two-column button grid on phones. Saves about 48px per page.
- **Effort and priority:** S, P3.
- **Done (batch 5, `scripts/check-settings-space.mjs`):** Your data: Export JSON and Export encrypted share a row, Import JSON fills the row below (two rows instead of three). Settings: Edit current ledger and Create new ledger are a two-column grid at every phone width. The Reset and Generate cards are separate cards with their own text, so they were left alone.

### F22 AI and agents: two bars for one setting

- **Seen in:** `default/light/1280/ai.png`, `default/light/360/ai.png` (`/ai-providers` and `/connect-agent` render the same page).
- **Measured:** the "AI features" switch sits in its own 42px bar (191 to 1,151px of empty width, 53% to 72%) above an "AI is off" card that carries a "Turn on AI" button for the same setting. At 1280px the card is 976px wide and 30% filled.
- **Proposal:** put the switch inside the card's header and keep one control for the setting.
- **Effort and priority:** S, P3.
- **Done (batch 5, `scripts/check-settings-space.mjs`):** The switch and the "AI is off" message are one card (the message sits 21px under the switch, was 78 to 90px apart in two boxes). "Turn on AI" stays inside that card because the App Review notes, store listing and the showreel scripts click it by name.

### F23 Backup: an empty card

- **Seen in:** `default/light/360/backup.png`, `default/light/1280/backup.png` (reviewer).
- **Measured (reviewer):** "Active schedules" is a 165px card that says only "No active backups." At 1280px the password and Start button each take a full row.
- **Proposal:** a one-line empty state inside the create card (56px) and the password beside the other two fields. Saves about 110px on phones and 180px on desktop.
- **Effort and priority:** S, P3.
- **Done (batch 5, `scripts/check-settings-space.mjs`):** With nothing scheduled the "Active schedules" card is gone: "No active backups." is one line beside the Start button in the create card, and the password sits beside Frequency and Target folder from 768px (the always-encrypted note spans the row below). Where scheduling is not possible (browser without folder access) the card stays, because there is no create card to hold the line. Backup is 190px shorter at 360px.

### F24 Entity cards at Larger text

- **Seen in:** `larger/light/360/accounts.png`, `larger/light/360/categories.png`.
- **Measured (seen):** at Larger text the edit and delete icons drop onto their own row (about 45px, mostly empty on the left), making each Accounts card about 190px.
- **Proposal:** keep the two icons in the top right corner (44px each) and let the text wrap around them. Saves about 45px per card (24%).
- **Effort and priority:** S, P3.

### F25 Create budget dialog on desktop (done, batch 6)

- **Seen in:** `dialogs/1280-create-budget.png`.
- **Measured:** 512 by 720px box (90% of an 800px window), one column, and the body scrolls inside. Add transaction (672 by 720px) uses two columns and does not scroll.
- **Proposal:** the same two-column body as Add transaction from 1024px.
- **Effort and priority:** M, P3.

### F26 Charts: by-category rows (done, batch 4)

- **Seen in:** `default/light/1280/charts.png` (reviewer).
- **Measured (reviewer):** ten 64px rows with the name far left and the amount far right, about 65% of each row empty, about 320px in all.
- **Proposal:** a thin proportion bar between name and amount, or two columns.
- **Effort and priority:** S, P3.

### F27 Homepage (done, batch 6)

- **Seen in:** `default/light/1280/home.png`, `default/light/360/home.png`.
- **Measured:** five videos in three columns leave one 420 by 280px cell empty (reviewer). On phones the two stacked hero buttons push the film to `y` 490 (66% of 740px).
- **Proposal:** a "Try the demo" tile in the fifth slot; a shorter hero on phones.
- **Effort and priority:** S, P3.

## Where space is used well

Leave these alone:

- **Accounts at 1280px:** groups flow into columns under their headings, so a group of one card leaves no hole.
- **Calendar and Upcoming bills at 1280px:** the month and day list sit side by side, and the bills table uses its width for six real columns. The Transactions list and details split is also good.
- **Spending insights and Your data at 1280px:** dense, even cards; two action cards side by side.

## Dialogs and sheets

Measured at 390 and 1280px (`dialogs/<width>-<name>.png`). "Empty below" is the gap between the last control and the box.

| Dialog             | 390px box                  | Empty below | 1280px box           | Empty below |
| ------------------ | -------------------------- | ----------- | -------------------- | ----------- |
| Add transaction    | 374 by 713                 | 17px        | 672 by 720           | 49px        |
| Create budget      | 374 by 760, scrolls        | 17px        | 512 by 720, scrolls  | 25px        |
| Add account        | 374 by 614                 | 17px        | 512 by 630           | 25px        |
| Add scheduled      | 374 by 760, scrolls        | scrolls     | 672 by 674           | 25px        |
| Actions menu       | 320 by 351                 | 13px        | 320 by 351           | 13px        |
| Help (phone)       | full width, 717px, scrolls | scrolls     | not captured         |             |
| More sheet (phone) | 336 by 844, scrolls        | scrolls     | not shown on desktop |             |

No dialog wastes room except Create budget on desktop (F25). Add transaction's last row holds only the submit button, right aligned (about 60px), which is normal for a dialog footer.

## What the scanner says

Impeccable 0.1.35 has no rule for empty space, so it cannot find any of the findings above. It was run to guard the proposals and to catch things seen on the way:

- **`nested-cards`:** 98 hits across Home, Calendar, Reports: Simple, Spending insights, Reports: Detailed, Language, Your data, Backup and Currencies. No proposal here adds a card inside a card; F5 and F8 remove some.
- **`straggler`:** 49 hits (a single word alone on the last line of a paragraph, on Licences, Backup, Charts, Your data, Home, Overview, both Reports pages and Settings). This is wasted space inside a block. `text-wrap: pretty` on body copy would fix most of them in one rule; not given its own finding.
- **Seen in passing, not about space:** `undersized-ui-text` (10px tags on Transactions, 96 hits), `low-contrast` on the gradient figure "Saved per month" (2.5:1), `skipped-heading` on Your data and Licences, `text-overflow` on Licences at Larger text, and `text-occlusion` on the "62% used" badge on Overview. These belong to the contrast and wording batches, not this one.
- **Not run:** the source scan the earlier re-audit also used; this run scanned live pages only.

## Theme

Dark mode has the same layout as light. Across 144 light and dark pairs (24 screens by 6 widths), page heights, overflow and the lists of lone rows match in 143. The one difference is Categories at 1024px (949px light, 768px dark), which looks like a capture taken before the list loaded, not a layout difference. Every finding therefore applies to both themes.

## Not covered

- Real devices, Electron and the native iOS and Android shells (safe areas, the iPhone Duo, the desktop window chrome). All captures are a browser at the stated width; phone widths use mobile emulation.
- The Help drawer on desktop (the capture did not find its button at 1280px), toasts, and the phone pickers beyond Add transaction.
- Other languages. Dutch, Spanish, Tamil and Chinese are longer or taller than English, so F1's single row will wrap for some of them (that is what the wrapping fallback is for).
- AI turned on (needs keys), the encrypted-data screens and the app lock.
- Hover and focus states; real use of the pages with other data sizes (the demo ledger is mid-sized).
- The Local API cards that appear only in the desktop app.

## Owner decisions (after the first review)

- **Text size:** no global font shrink. Only secondary text (dates, helper lines, card captions) may go down one step, never below 12px, and only where it saves a lot. Everything else is fixed by rearranging.
- **Tall cards (F6 Insights, F15 Upcoming bills, Budgets):** expandable cards. Each card shows its name, amount and bar in one short row; tapping it opens the rest, and tapping it again closes it. Add a "Collapse all" button where a list is long. Expanding is never the only route to something important: status and the amount stay visible when closed. Hover to reveal is for desktop only, never the only route (touch has no hover).
- **F2 Filters button on phones:** decided, built. (Mockup: `.cache/space-audit/mockups/F02-filters-button.png`, not committed.) The owner liked the mockup, with two conditions, both kept: a page that opens with saved filters must show them at once (the button's count and the sheet read the saved ledger filters on load, so nothing is hidden silently), and Import and Export stay reachable and unchanged in the Actions menu. The owner also wants one filter style everywhere: if phones get the Filters button, Reports, Overview, Charts, Upcoming bills and Transactions all use it instead of loose chips, so the app stays consistent. That makes F2's phone part one shared component, built once and used on every screen with the filter block.
- **Where the fixes go:** `pre-prod` only, one pull request per batch, nothing merged without the owner's go-ahead and green checks. Transactions' header was left to task_83a7bbea, which never landed; it was done with the Filters button.
- **Languages:** before shots exist in English, Dutch and Tamil (Tamil and Dutch text is longer; check every change in both).
- **Where the shots live:** `.cache/space-audit/` in the project (gitignored). English shots are in `before/en/`, Dutch in `before/nl/`, Tamil in `before/ta/`, the scripts in `scripts/`, the full capture of every route in `audit/`.

## Batch plan

One pull request each into `pre-prod`, checked at 360px, 360px with Larger text and 1280px in both themes, as in the earlier audits.

1. **Phone page tops** (S to M): F1, the Upcoming bills part of F2, F20, F17's phone header. All edit `.app-page-header-row`, `PageActionBar`, `ScheduledSearchFilterBar` and the calendar header, so they conflict if split. Transactions is task_83a7bbea's: do it there, or drop it here.
2. **Grids and cards** (S): F3, F11, F16, F24, F18. Layout changes to `BudgetCardGrid`, `EntityCardGrid`, the Overview cards and the Transactions toolbar. Add `documentation/UI_UX_STANDARDS.md` notes on columns for lists with unequal cards.
3. **Reports and summary tiles** (S to M): F4, F5, F13 (one theme: "Reports"). Touches `ReportLayout`, Overview summary cards, and the chart components.
4. **Long lists** (S): F7, F8, F26, F6 (phone Insights). All turn tall cards into rows. Each is a separate screen, so they can be split if a reviewer prefers. **Done.** Measured with `scripts/check-long-lists.mjs`: Insights closed cards 184px to about 100px at 360px (12 budgets, about 2,200px to about 1,240px); licences 147px to 54px a row, page 13,084px to 3,031px at 1280px (two columns) and 15,672px to 5,845px at 360px; currencies rows 110px to 53px at 360px, delete icon beside the rate, list no longer scrolls inside itself, two columns from 1024px; by-category rows carry a proportion bar from 640px.
5. **Settings family, ledgers and small cards** (M): F9, F10, F21, F22, F23. Mostly Settings, AI hub, Backup, Your data and the ledger list. **Done.**
6. **Tablet and wide** (M): F12, F14, F15, F19, F25, F27 and the desktop part of F2 (chip row). Needs viewing at 768, 1024 and 1280px. **Done, except F2's desktop chip row**, which waits for the phone Filters button ([#452](https://github.com/nrajesh/vaulted.money/pull/452)) to reach `pre-prod`. Measured with `scripts/check-tablet-wide.mjs`:
   - F12: at 768px the cards sit two to a row (330px wide) and ten cards take 745px instead of about 1,500px; at 360px they stay in one column. The rule is a container query (576px of list width), so the narrow list inside the list and details split stays one column.
   - F14: the "…" menu shares the amount's line and the tags, date and notes use the card's full width (10 of 10 cards at 360, 390 and Larger text). The scheduled icon sits beside the date.
   - F15: Upcoming bills cards on a phone are about 105 to 125px (146px when a payee wraps) instead of 170 to 215px; ten cards about 1,290px instead of about 1,900px. Payee, amount and menu share the first line; date, repeat and account flow on the next; no card is expandable because they are short enough closed.
   - F19: dates stay on one line at 768 and 1024px and rows are 73 to 81px instead of up to 113px. Below 1100px the Repeats column moves under the date and Sub-category under Category, so Payee keeps its room.
   - F25: Create budget from 1024px is two columns in a 768px box, 527px tall instead of 720px, with nothing scrolling inside it.
   - F27: the video grid has six tiles (a "Try it yourself" tile fills the empty slot) and the phone hero is shorter (film top at 430px, was about 490px).

Do batches 1 and 2 first: they cover the trigger case and F1 to F3, the largest repeat offenders. Each batch should add a test or a Playwright check that measures the changed gap (for example, the Actions button shares the title's row at 390px and wraps at Larger text), and none changes behaviour.

## Run notes

- **Capture recipe** (the scripts are not committed; this is enough to rebuild them):
  - Serve the app (`pnpm exec vite --host 127.0.0.1 --port 8081`) and use Playwright's Chromium through `marketing/shared/capture.mjs` (`loadChromium`, `openDemoLedger`, `seedRandom`, `FIXED_NOW`, `SEED`), the same set-up as `marketing/readme/make.mjs`.
  - One browser context per width, with `isMobile` and touch on at 360 and 390px; random numbers seeded and the clock fixed so "Generate data" gives the same ledgers every run.
  - Theme: `localStorage["vite-ui-theme"]` and `emulateMedia({ colorScheme })`. Larger text: `localStorage["vm.displayPreferences"] = {"textSize":"larger"}`.
  - For each route, `goto`, wait for `networkidle` (8s cap, because the homepage never settles), wait 1.3s, run a measuring function in the page (document and main box sizes, lone-control rows, sibling gaps, sparse cards), then `screenshot({ fullPage: true })`.
  - Viewports: 360 by 740, 390 by 844, 768 by 1024, 1024 by 768, 1280 by 800, 1600 by 900.
  - Routes: `/dashboard`, `/transactions`, `/accounts`, `/budgets`, `/calendar`, `/scheduled`, `/reports/essential`, `/reports/advanced`, `/insights`, `/analytics`, `/categories`, `/vendors`, `/ai-providers`, `/connect-agent`, `/settings`, `/language`, `/data-management`, `/backup`, `/currencies`, `/change-history`, `/acknowledgments`, `/donate`, `/ledgers` and `/`.
- **Scanner:** `impeccable detect --cdp <port> --target 127.0.0.1:8081 --json --no-config --no-inline-ignores --no-design-system`, with `DO_NOT_TRACK=1`, on a Chromium started with `--remote-debugging-port`. Engine 0.1.35, the same as the earlier re-audit; nothing left the computer. 168 page states: 7 settings of width, theme and text size, 24 screens each.
- **Reviewer:** a general agent given only the screenshots and Impeccable's critique and layout lens, with no repository access and none of this report or the scanner output. It viewed 54 screenshots. Its ranked list agreed with what I saw and measured on F3, F4, F6, F7 and F8, and added F13, F14, F15, F23 and F26, which are marked "reviewer" where I did not re-measure.
- **Caveats:** full-page captures show the fixed bottom tab bar and the round + button mid-page; they are not layout faults. The measuring script flags right-aligned buttons in a header as a "lone control", so every flagged row was checked against its screenshot before it went into this report. Demo amounts are seeded, so figures match between runs.
- **Screenshots** are kept out of git (`CLAUDE.md`: reproducible outputs stay out of the repository) in `.cache/space-audit/`, which is gitignored. The full capture is `audit/out/<text size>/<theme>/<width>/<page>.png` (Larger text in `audit/out-larger/`, dialogs in `audit/out/dialogs/`). One before shot per finding is in `before/<en|nl|ta>/`, with `INDEX.md` and `manifest.json`; `scripts/finding-shots.mjs` retakes them (`LANG_CODE=nl EN_DIR=<en folder> OUT=<folder>`) and `scripts/compare.py` makes before and after pairs. The folder is rebuilt by the scripts, so delete it when the work is done.

> **Update (2.6.0):** Your data and Backup became one page, **Backup & data** (`/backup`), with three tabs: Automatic, Manual, Reset & demo. `/data-management` redirects to `/backup?tab=manual`. The findings above name the old pages.
