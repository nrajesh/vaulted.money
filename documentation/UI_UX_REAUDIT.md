# UI and wording re-audit (December 2026)

A second, stricter look at the whole app, made after the 12 fix PRs of the first audit ([UI_UX_AUDIT.md](UI_UX_AUDIT.md)). Nothing in the app was changed by this re-audit. It reports and proposes only.

- **Code checked:** `pre-prod` at `01826b7e` ([#407](https://github.com/nrajesh/vaulted.money/pull/407)), web build, served from the main checkout, with the demo data ("Try it with demo data", Home Budget ledger). `pre-prod` has since moved on: [#408](https://github.com/nrajesh/vaulted.money/pull/408) (scheduled rows, console errors) and [#409](https://github.com/nrajesh/vaulted.money/pull/409) (phone menu button) changed `TransactionTable.tsx`, `use-mobile.tsx`, `Layout.tsx` and the CSP script. They were **not** audited. Neither touches the chart, Overview or combobox code behind the top findings.
- **Owner decision kept:** finding 37 (the word "ledger") is not reported again.
- **Scanner:** Impeccable engine 0.1.35 on 454 live page and dialog states plus the source (see [Run notes](#run-notes)).
- **Design review:** a separate agent that was not given the old report or any scanner result (see [Design review](#design-review-independent)).
- **Severity** follows the first audit: P1 fails WCAG AA or breaks a task, P2 is visibly wrong, P3 is polish. The independent reviewer rated two findings **P0** (a task cannot be done at all with a keyboard). The scale used here starts at P1, so they appear as **P1 (reviewer: P0)** rather than being quietly lowered. **Reach:** All, Most, Some, Few. **Effort:** S under an hour, M a few hours, L a day or more.

## Summary

The first audit's fixes held. Of the 61 findings re-checked (62 minus the dropped 37), 41 are fixed, 17 are partly fixed, 3 were not re-checked (48, 61, 62), and none is still wholly open. Page titles are readable, the header is short, the sidebar opens with labels, bulk delete asks first and offers one Undo, the Settings page is one list, and the homepage reads well. Sideways overflow is rare now: the exceptions are the Overview (N1) and, at 360px with Larger text, the licences page, homepage and insights cards (N12, N13, N23).

**But one recent fix broke the main phone screen, and keyboard and screen-reader use is worse than the first audit could see.**

- **Overview is wider than a phone screen** (new, P1). The hidden chart table added in [#395](https://github.com/nrajesh/vaulted.money/pull/395) is 845px wide and stretches the page to about 880px at 390px. In an emulated phone the header's Hide, Help and More buttons and the tab bar's right-hand items sit off the screen. Seen only in an emulated phone, not on a real device.
- **Chart legends are unreadable in light mode** (new, P1, also from #395): the legend text uses the series colour, 1.7 to 2.8:1.
- **Adding a transaction cannot be finished with a keyboard** (P1; reviewer: P0). The account, payee and category pickers ignore the arrow keys and Enter. The same picker is used in the budget, payee and scheduled dialogs. This is old code, never covered by the first audit.
- **A ledger cannot be opened with a keyboard** (P1; reviewer: P0). Ledger cards are click-only.
- **The Amount field keeps its "0"**: typing 5 gives "05" on desktop and "50" on a phone. That is a ten-times mistake waiting to happen (P1).
- **The search box drops typed letters** when a keyboard user tabs to it and types: "groceries last month" arrives as "last month" (P1).
- **Dark mode:** the red "Delete 13 budgets" button has dark text on red (3.7:1).
- **Larger text** now holds on phones, but breaks the desktop calendar (day counts overlap the day numbers) and the licences page on a phone.

## Health score

Impeccable's 10 heuristics, 0 to 4. The earlier 23/40 came from a reviewer who had the scanner results and the report in hand, so the comparison is only a guide.

| # | Heuristic | Before | Now | Why |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | 3 | Toasts, "Understood as", chips, and totals now say their period. Focus is lost after several actions. |
| 2 | Match with the real world | 2 | 3 | Plain words ("Upcoming bills", "Saved per month", "Repeats"). |
| 3 | User control and freedom | 2 | 2 | Undo works (about 7.5 s, bulk too). A keyboard user cannot open a ledger or pick a picker value, and focus is dropped. |
| 4 | Consistency and standards | 2 | 2 | Two pickers for one job, "Remarks" and "Notes", sign differs between Add and Edit, toasts appear in different places. |
| 5 | Error prevention | 2 | 2 | Reset and bulk confirms are strong. The pre-filled "0" in Amount is a money risk. |
| 6 | Recognition rather than recall | 2 | 3 | Labelled sidebar and header. Text size lives only in the Help drawer. |
| 7 | Flexibility and efficiency | 3 | 2 | Good accelerators, but the main flow cannot be done by keyboard. |
| 8 | Aesthetic and minimalist design | 2 | 3 | Calm, one brand colour, grids fixed. A stray ring and a floating add button remain. |
| 9 | Recognising and recovering from errors | 3 | 3 | Inline, specific messages. Focus goes to the last bad field, not the first. |
| 10 | Help and documentation | 3 | 3 | Help drawer, tips, privacy text where needed. |
| | **Total** | **23/40** | **26/40** | **Acceptable**, up three. Cognitive load: 2 of 8 checks fail (was 4). |

| Dimension | Before | Now | Why |
| --- | --- | --- | --- |
| Accessibility | 1 | 2 | Contrast, names, headings and tab titles are much better. Keyboard dead ends in pickers, ledgers and search; legends; focus loss. |
| Theming | 2 | 3 | The 404 page and budget cards follow the theme. Dark destructive button, legends and the wordmark remain. |
| Responsive | 2 | 3 | Most screens fit at every size and Larger text holds on most phone screens. Exceptions: Overview is wider than the screen (N1), and at 360px Larger text the licences page, homepage and insights cards overflow (N12, N13, N23); the desktop calendar breaks at Larger text (N11). |
| Implementation consistency | 3 | 3 | One menu list, shared parts. Title Case and a few skipped headings remain. |
| Performance | not scored | not scored | Not measured. |

Design specificity is now high: a warm brown title colour, one dark primary button and the hexagon logo, which no longer reads as stock shadcn. The emotional journey is strong until the phone Overview (the landing screen) and the keyboard walls.

## Top ten fixes

1. **Stop the Overview from widening on phones** (N1). One wrapper around the hidden chart table.
2. **Make the pickers work with a keyboard** (N2), and remove the false "No results" beside valid options (N7).
3. **Make ledger cards real buttons** (N3).
4. **Select the Amount's "0" on focus** or leave it empty (N4).
5. **Legend text in the normal text colour** with a colour chip beside it; vary the series colours (N5).
6. **Open the search box from typing** (N6), and let Done work with Enter (N17).
7. **Return focus after save, delete, unlock, chip removal and Help** (finding 53 stays partly open; N14).
8. **Fix the desktop calendar at Larger text** and the licences page on phones (N11, N12).
9. **Dark-mode destructive button** text (N9) and **sidebar group labels** in light mode (N10).
10. **Put the theme choice back in the phone More menu** (N8).

## New findings

Each was seen on the build above. **Source** says what was verified: "reproduced" means I saw it myself, "reviewer" means only the independent reviewer reported it.

| # | Finding | Where | Sev. | Reach | Effort | File and line | Introduced by / source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| N1 | Overview is wider than the phone: the hidden chart table (`sr-only`) is 845px wide, so the page measures 883px at 390px, 942px at 768px and 1060px at 360px with Larger text. Header buttons and tab-bar items are pushed off-screen in an emulated phone (hiding the table brings the width back, per the reviewer). Reports and Charts are contained. Not seen on a real device | Overview, phone and tablet | P1 | Most | S | `ChartFigure.tsx` 38 | **Regression from #395** (finding 57's fix). Reproduced, and the reviewer found it independently |
| N2 | The pickers (account, payee, category, sub-category) do not respond to the arrow keys; Enter selects nothing; Tab away clears the text. Add transaction cannot be finished by keyboard (also Create budget, Payee and Scheduled dialogs) | Dialogs with a picker | P1 (reviewer: P0) | Some | M | `combobox.tsx` 126 (reviewer's likely cause: group not inside `CommandList`; not proven) | Old (January 2026). Never covered. Reproduced |
| N3 | Ledger cards cannot be opened by keyboard: Tab goes Edit, Delete, Edit, Delete. The card is a click-only `div` | Ledger list | P1 (reviewer: P0) | Some | S | `LedgerEntryPage.tsx` 865 | Old. Never covered. Reproduced |
| N4 | The Amount field starts with "0" that is not replaced on focus: typing 5 gives "05" (desktop) or "50" (phone); 12.34 gives "12.340" | Add and edit transaction | P1 | All | S | Add transaction dialog amount input | Old, not traced. Reproduced on desktop (en-US); phone per reviewer |
| N5 | Legend text uses the series colour: 1.67 to 2.8:1 on white (Gifts, Hotels, Coffee, Farmers Market…) and 2.2:1 on Reports; several series are near-identical blues | Overview, Reports, Charts | P1 | Most | S | `StackedCategoryChart.tsx` 197, `TrendsAndAnalytics.tsx` 206, 310 | **#395** turned the legends on. Scanner and reviewer |
| N6 | The search box is a button in the tab order: tab to it and type, and the letters are dropped; a space opens it mid-word ("groceries last month" becomes "last month") | Transactions, Overview, Reports | P1 | Most | S to M | `ConversationalSearchInput.tsx` 604 to 612 | Old, not traced. Reproduced |
| N7 | Every picker shows "No account found." (68px) next to valid options and a "Create…" row | Add transaction, budget, payee dialogs | P2 | Most | S | `combobox.tsx` 178 | Old. Reproduced |
| N8 | Phone More menu has Home, Settings, Language, Give feedback, Switch ledger and **no theme choice**, which the standards say it carries. Inside a ledger on a phone no theme control was found | Phone | P2 | Most | S | `Layout.tsx` / `navConfig.ts` | Likely the chrome batch ([#400](https://github.com/nrajesh/vaulted.money/pull/400)), not traced. Reproduced |
| N9 | Red "Delete 13 budgets" button in dark mode: dark text (`#0f172a`) on red, 3.7:1 | Bulk delete confirm, dark | P2 | Some | S | `ui/button` destructive variant, dark theme | Old shadcn variant. Measured from computed colours |
| N10 | Sidebar group labels ("Everyday", "Plan & understand", "Organise"…) are 12px at 4.31:1 in light mode, on every in-app page and in the phone More sheet. Dark passes | Whole app, light | P2 | All | S | sidebar group label style | Likely batch 1's muted label. Scanner and page audit |
| N11 | Desktop calendar at Larger text: the "N txns" circles overlap the day numbers and spill out of their cells, and the month toolbar is cut at the card edge. Phone Larger text shows the same clipped counts | Calendar | P2 | Most | M | `CalendarGrid.tsx` | Reproduced (screenshots) |
| N12 | Licences page on a 360px phone at Larger text: package names overflow their box by 43 to 112px and version numbers are cut | Open source licenses | P2 | Few | S | `AcknowledgmentsPage.tsx` | Scanner and screenshot |
| N13 | Homepage at 360px with Larger text is 21px wider than the screen (layout width 381) | Homepage | P2 | Some | S | homepage hero or carousel | Page audit |
| N14 | Focus is lost to the page body after saving an edit, deleting, unlocking Quick hide and removing a filter chip. Closing Help from the More menu also drops focus to the body (reproduced). Undo is reachable by keyboard only through the undocumented F8 | Many | P2 | Most | M | Radix dialog and toast focus | Help reproduced; the rest reviewer |
| N15 | Transactions details pane shows an item that is not highlighted in the list, and its date can differ from the row (list Dec 16, details Dec 30) | Transactions, desktop | P2 | Most | S | Transactions list and details | Seen in my screenshot; reviewer |
| N16 | Floating add button still covers content: the end of an amount on the Calendar's day list and the details pane on Transactions at 1280px | Calendar, Transactions | P2 | Most | S | floating add button in `Layout.tsx` | Screenshots |
| N17 | Search panel "Done" ignores Enter; only Escape closes the panel | Search panel | P2 | Some | S | `ConversationalSearchInput.tsx` 689 | Reviewer only |
| N18 | Create budget: keyboard focus keeps resetting to the dialog box, and the Active checkbox and Create budget button were not reached in 36 Tab presses | Create budget | P2 | Some | M | not found | Reviewer only; my run did not reproduce it |
| N19 | Toasts appear top, bottom-centre or bottom-right depending on the message | Phone and desktop | P2 | Most | S | toast config | Reviewer only |
| N20 | Add shows an expense amount positive and Edit shows it negative; "Remarks" on desktop, "Notes" on phone; the date field follows the browser locale (06/12/2026) while lists say "Dec 06, 2026" | Add and edit transaction | P2 | Most | M | transaction dialog | Reviewer; locale part reproduced |
| N21 | Charts and Detailed reports render `svg role="application" tabindex=0` with an empty title (unnamed focus stop); 9 currency rate inputs have no accessible name | Charts, Reports, Currencies | P2 | Some | S | chart wrappers, currencies table | Reviewer only |
| N22 | Quick hide: the browser tab title still reads "Overview · Vaulted Money" while hidden; focus lands on the page, not Unlock | Quick hide | P3 | Some | S | Quick hide overlay | Reviewer only. (Reproduced: the page behind is inert and Tab cycles on Unlock) |
| N23 | Spending insights cards at 360px Larger overflow by 30px; at 1280px a name breaks mid-word ("Entertainmen / t") | Insights | P2 | Some | S | insights cards | Page audit; reviewer |
| N24 | Text size, High contrast and Reduce motion live only in the Help drawer, not in Settings | Settings | P2 | Most | M | `HelpDrawer.tsx`, `SettingsPage.tsx` | Reviewer |
| N25 | The wordmark "Vaulted Money" (sidebar, phone header, ledger list, homepage) is still a pale gradient, 2.6 to 2.7:1. It is a logotype, so it may stay | Every page | P3 | All | S | `.app-brand-wordmark` | Scanner (212 hits, one cause) |
| N26 | Small text that is never scaled: category tags on Transactions are 10px upper case (about 20 per page); tab-bar labels, chart ticks, report legends and calendar weekdays are 11px and stay 11px at Larger text | Transactions, tab bar, charts | P3 | Most | S | `TransactionTable.tsx` 589, 593; `CalendarGrid.tsx` 178 | Scanner (undersized-ui-text) |
| N27 | The faint ring behind the "% used" pill on Overview covers up to half of the text; the card has a large empty gap under the figures | Overview | P3 | Most | S | budget status card | Scanner (text-occlusion) and screenshots |
| N28 | Heading levels still skip: Create budget h2 to h4, Your data h2 to h5, licences h1 to h3 (one h3 per package, over 100). Data management also has an indigo heading (`text-indigo-600`) | Dialogs, Data, Licences | P3 | Some | S | several | Scanner |
| N29 | Categories shows "1 to 10 of 20" in pages; the standard says short lists show whole | Categories | P3 | Some | S | Categories page | Reviewer; my button count agrees (10 cards) |
| N30 | The ledger list and homepage header still use the Tamil "க" letter for Language and a different icon set; the list says "Tap a ledger to open it" and "mobile-friendly import flow" on desktop; four "Delete ledger" buttons share one name | Ledger list, homepage | P3 | Some | S | `LedgerEntryPage.tsx` | Screenshot; reviewer |
| N31 | Smart schedule creation cuts payee and account names at 360px with Larger text | Smart schedule dialog | P3 | Few | S | Smart schedule dialog | Page audit |
| N32 | "Test connection" shows a green check before anything was tested | Add AI provider | P3 | Few | S | AI provider dialog | Reviewer |
| N33 | Privacy page: lines of 160 to 170 characters, a tracked-caps label above the title, tight heading spacing, orphaned last words; the licences tab title says "Acknowledgments" but the heading says "Open source licenses" | Privacy, Licences | P3 | Few | S | `PrivacyPolicyPage.tsx` 184 | Scanner |
| N34 | Footer links are 15 to 16px tall on desktop; the "\|" separator measures 1.55:1 (decorative) | Footer | P3 | All | S | site footer | Page audit |
| N35 | Demo payees that differ only by case ("Albrecht Foods" and "ALBRECHT FOODS") and "Create 'x'" in the pickers can mint a duplicate | Demo data, pickers | P3 | Some | S | `demoDataPlan.ts` | Reviewer, and visible in my Payees list. May be on purpose for the duplicates demo |

### Noise (not reported)

- "Saved per month" at 2.5:1 on Overview: a hover tint, the same false reading as the first audit.
- Overview and desktop-Larger "page 122px wider": the hidden table clipped inside a wider desktop window. Not an overflow.
- Phone "tap target" counts under 24px: hit areas are 44px (`.touch-target`; checked 20px from the centre). Only "Go to scheduled transaction" (26px) is a little short.
- "Unnamed switch" on Overview, Settings and others: it is labelled with `label for`. A helper false alarm.
- The dark-mode `#2563eb` on `#020817` reading is the Coffee and Mortgage legend text (part of N5).
- The scanner's "column running 221% of the viewport" at desktop Larger text: a long page beside a fixed sidebar.

## Every earlier finding

**Fixed** = evidence the problem is gone. **Partly** = better, with the leftover named. Evidence is from this run unless it says "reviewer".

| # | Status | Evidence |
| --- | --- | --- |
| 1 | Fixed | Titles use `--brand-accent-text`; no page title flagged. The wordmark is left (N25) |
| 2 | Fixed | Phone Larger form fits; close button 44 by 44; pickers read "Choose" |
| 3 | Partly | App header is Home, Hide, theme, More (4 icons); phone Hide, Help, More. The ledger list and homepage keep the old icons (N30); the phone More menu lost its theme choice (N8) |
| 4 | Partly | "Last opened" and Upcoming bills labels are sentence case. Sidebar labels 4.31:1 (N10); 10px upper-case tags (N26) |
| 5 | Fixed | Backup page: no faded text, plain "Browser not supported" |
| 6 | Fixed | Reports amounts pass. Legends fail (N5) |
| 7 | Fixed | Budgets at 360px Larger: no cut or split text |
| 8 | Fixed | Smart budget dialog at 360px Larger: nothing cut |
| 9 | Fixed | Settings at 360px Larger: buttons wrap, nothing cut |
| 10 | Partly | One settings list, no empty grid. The sub-menu still sits above the title; the title is indented about 100px more than sibling tabs (reviewer) |
| 11 | Fixed | Sidebar opens with labels |
| 12 | Partly | The button shows only on Overview, Transactions and Calendar. It still covers amounts and the details pane (N16) |
| 13 | Fixed | Accounts flow in two columns, no outer card |
| 14 | Partly | Not re-checked in detail. Insights cards still overflow at 360px Larger and break a word at 1280px (N23) |
| 15 | Fixed | One `h1` on all 24 routes |
| 16 | Fixed | "Reports: Simple", "Reports: Detailed" in menu and tab. Licences tab title differs (N33) |
| 17 | Fixed | 404 passes in dark |
| 18 | Fixed | Phone hit areas are 44px (checked). Desktop checkboxes stay 16px by design |
| 19 | Partly | Ledger edit "Delete" passes. Phone More sheet group labels 4.31:1 (N10) |
| 20 | Partly | Lists use "Dec 06, 2026" and `toLocaleDateString()` is gone. The date field follows the browser (N20) |
| 21 | Partly | `hardcodedTextBaseline.json` holds 45 entries (was about 350 strings in 52 files). Not re-counted by text |
| 22 | Fixed | Money-flow chart has a ranked-list fallback on narrow screens (`SankeyChart.tsx`) |
| 23 | Partly | Month name fits. Day counts are clipped at Larger text, desktop and phone (N11) |
| 24 | Fixed | Language page at 390px: nothing cut |
| 25 | Fixed | Upcoming bills and Currencies at 360px Larger: no cut names |
| 26 | Partly | Budgets show all 13. Categories still page 10 at a time (N29) |
| 27 | Fixed | Create budget dialog has no red section (screenshot) |
| 28 | Partly | Gap above the chip, sparkline and "Savings are growing!" are gone. The ring behind "% used" and the empty gap remain (N27) |
| 29 | Fixed | Compact ledger rows. They cannot be opened by keyboard (N3) |
| 30 | Fixed | Support page has no half-empty cards at 1280px |
| 31 | Fixed | Dialog headings are left-aligned |
| 32 | Fixed | No Language button in the phone header |
| 33 | Fixed | Categories has its own placeholder |
| 34 | Partly | Several Title Case names remain: "Add Account", "Add Payee", "Create New Ledger", "Remove Duplicate Transactions?" |
| 35 | Fixed | `future_months` is gone from the app and API; `API.md` says it was removed |
| 36 | Fixed | No footer on phone app screens; badges sit in Settings, About |
| 38 | Fixed | No contrast flag on budget cards |
| 39 | Fixed | No small-text flag on Budgets |
| 40 | Partly | `CardTitle` takes a level. Three skips remain (N28) |
| 41 | Fixed | The three unused components are deleted; source scan clean |
| 42 | Fixed | Buy heading and menu buttons pass; only the wordmark remains (N25) |
| 43 | Fixed | "Full screen" sits in the top corner; captions are clear |
| 44 | Fixed | "Try it with demo data" loads the demo at once with no warning |
| 45 | Partly | The desktop app card comes first with its price. "Coming soon" cards follow; "Checkout by Polar" stays. Not re-checked in detail |
| 46 | Partly | The headline names money; "Go to /ledgers" and "Open /ledgers" are still in `homeTranslations.ts`, and the install commands `git clone`, `pnpm dev` remain in `HomePage.tsx` |
| 47 | Fixed | Five demo videos in a grid |
| 48 | Not re-checked | The headline now says "money tracker"; the rest of the old wording was not read again |
| 49 | Fixed | Confirm "Delete 13 budgets?" with the count; Undo restored all 13 (reviewer). Dark button contrast (N9) |
| 50 | Fixed | Calendar days are buttons with names and a legend |
| 51 | Fixed | "Remove filter: …" buttons; 44px on phones (22px on desktop) |
| 52 | Fixed | Table rows are real buttons with names; the list opens details by click. Pane and highlight (N15) |
| 53 | Partly | Add transaction and Create budget return focus to their button. Help from the menu, save, delete, unlock and chips do not (N14) |
| 54 | Fixed | Cmd+Z in a field does not trigger the app's undo; no toast |
| 55 | Fixed | A toast appears after add and delete (reviewer). Position varies (N19) |
| 56 | Fixed | Overview and Charts both show €2,741.15 for 1 to 31 December. Reports shows €3,211.27 and says "Includes €470.12 of scheduled expenses that have not happened yet", which is the exact gap |
| 57 | Partly | Tables for screen readers and legends were added, but they caused N1 and N5, and chart `role="application"` stops are unnamed (N21) |
| 58 | Fixed | A title per route, one `main`, a skip link as the first Tab stop |
| 59 | Fixed | Choosing a payee fills category and sub-category |
| 60 | Fixed | "Saved per month", "Net worth", "Payee or account" |
| 61 | Not re-checked | `netflix` is only a demo schedule key; help-drawer and placeholder brands were not searched again |
| 62 | Not re-checked | Create budget footer visibility not re-measured |

### Quick hide

| # | Status | Evidence |
| --- | --- | --- |
| QH1 | Fixed | Header is 4 icons on desktop |
| QH2 | Fixed | "Hide the app" is in the phone header |
| QH3 | Fixed for Unlock | Unlock is 160 by 44. Erase and Cancel were not reached |
| QH4 | Not re-checked | Needs a failed passkey |
| QH5 | Not re-checked | Needs the erase screen |
| QH6 | Not re-checked | Needs the erase screen |
| QH7 | Fixed | No floating add button on Settings |
| QH8 | Not re-checked | Toast over the tab bar not triggered; toasts move around (N19) |
| QH9 | Fixed | Settings is one list |
| QH10 | Fixed | Ledger buttons wrap at 360px Larger |
| QH11 | Not re-checked | Long texts in `quickHide.ts` not re-counted |

Quick hide itself works well: the cover is a modal dialog, the app behind it is inert, Tab stays on Unlock, and Unlock is one big button.

## Scanner results

Impeccable's scanner (`detect`) ran in three ways. Every live scan ran; the tool never failed on a page.

| Scan | Result |
| --- | --- |
| Source, `src/pages` and `src/components`, strict | **0 findings.** The gradient findings from the first run are gone with the deleted components. This scan is regex-only, so rules that need a rendered page did not run on it |
| 26 routes, 7 settings (1280 light, dark and Larger text; 768 dark; 390 light and dark; 360 Larger text), at rest: 182 scans | Rules that fired: low-contrast, gradient-text, undersized-ui-text, nested-cards, straggler, skipped-heading, line-length, heading-rhythm, text-occlusion, text-overflow, unbalanced-heading, repeated-container-text, tiny-text, hero-eyebrow-chip, kicker-above-heading, ai-color-palette, first-viewport-column-overflow |
| Dialogs, sheets, menus, focus and hover: 272 scans | Add transaction, transaction details, Actions menu, reconcile, duplicate removal, detect transfers, CSV import, calendar day, add and details for account, category and payee, Create budget, Smart create, bulk delete, add scheduled, Smart schedule, AI provider, Quick hide cover, More menu, Help, feedback, ledger create and edit, Manage ledgers, demo-data and reset confirms, encrypted export, keyboard focus, hover. On desktop (light, dark, Larger), phone (light, dark, Larger) and tablet (dark) |

What the scanner agreed with: the old contrast problems are gone (page titles, budget cards, backup, 404). What it added: N5, N9, N10, N12, N26 to N28. Mostly one cause each: 212 gradient hits are one wordmark, 445 contrast hits are mostly the sidebar labels and the wordmark, and 524 small-text hits are the 10px tags.

Per-page checks run alongside (not Impeccable's): sideways overflow, tap targets, text under 12px, measured contrast, cut text, headings, tab titles. Page width was measured against the true layout width, which is how N1 was caught: the page's own overflow test stays at zero when the browser widens itself.

## Design review (independent)

A separate agent followed Impeccable's critique rubric. It was not given the old report or any scanner result, and was told not to read them. It drove the app with the keyboard only at 1280px and by touch at 390px, in light, dark and Larger text: homepage to demo, add, edit and delete a transaction (with Undo), create, edit, delete and bulk-delete budgets, search, reports, calendar, accounts, categories, payees, settings, Quick hide, the AI page and Data and Backup (confirms opened, then cancelled). Its full report is in the session's shared notes, not in git.

What it found works well:

- One press from the homepage to a populated ledger list; a skip link; one `h1` and a unique title per page.
- Phone add and edit: full-screen pickers, 56px rows, a large primary button.
- Delete is forgiving: a 7.5 s Undo, bulk delete names the count and Undo restored all 13; reset keeps a safety copy and focuses Cancel.
- Plain-English search with "Understood as", partial apply and clear chips; specific inline errors; Larger text and dark mode hold on phones.

Personas, only what the lists above do not say: **Jordan (first-timer)** lands on a phone Overview that is off to the right. **Riley (stress tester)** can type "5" and save 50, and can mint a duplicate payee by case. **Casey (one hand)** finds the add button over amounts and the bulk-delete bar scrolled away. **Alex (power user)** loses the accelerators because the main flow cannot be done by keyboard. **Sam (keyboard, screen reader)** cannot open a ledger or choose from a picker, and loses focus after most actions.

## Run notes

- **Engine:** Impeccable 0.1.35, reused from the first run (a newer 0.1.38 exists; not used, so the two runs compare). Its checksum matched the one saved at download, not a fresh download. `DO_NOT_TRACK=1`, telemetry off.
- **Flags:** `detect --no-config --no-inline-ignores --no-design-system --json` (nothing waived, DESIGN.md not read), without `--no-advisory`. Live pages were scanned through `--cdp` on a local test browser (Brave) that held the demo data, one page state at a time. The four `design-system-*` rules need a DESIGN.md context and so did not run. The tool has no other "strict" option.
- **Not used:** hooks, live mode, `init`, saved critique snapshots, any source edit by the tool. Nothing left this computer.
- **Demo data:** amounts differ a little per run, so only figures from one session are compared.
- **Reviewer:** a general agent following Impeccable's rubric files, not Impeccable's own agent, and it could technically read the repo. Its final score of 26 replaces an interim 29.
- **Server:** the checkout was served at `01826b7e`; the audit worktree sat on the same commit.

## Not covered

- The Electron desktop app and the iOS and Android apps themselves (Touch ID, tray, app lock, Local API cards, safe areas). N1 was seen in an emulated phone only.
- The app with AI switched on (needs keys and a network); the AI provider dialog was opened and read, with nothing entered.
- Real screen-reader use. Statements about names, roles and focus come from the page's own accessibility data.
- Edit dialogs for budgets, accounts and payees, the phone pickers beyond Add transaction, and toast and Undo states (the reviewer saw them; the scanner did not).
- Most hover states (only the sidebar was tried), other languages, the real passkey and erase flows, and performance.
- The reviewer did not complete the keyboard budget edit, delete and bulk flow (blocked by N2 and N18).

## Suggested batches

Same rules as before: one PR each into `pre-prod`, checked at 360px Larger and 1280px in both themes.

1. **Regressions from #395** (S): wrap the hidden chart table; legend text in the foreground colour; check Overview at 390px by layout width. N1, N5.
2. **Keyboard entry** (M): pickers, "No results" text, ledger cards as buttons, search from typing, Done with Enter, focus returns. N2, N3, N6, N7, N14, N17, N18.
3. **Money entry and dark button** (S): the Amount's "0", sign and label match between Add and Edit, dark destructive text. N4, N9, N20.
4. **Larger text** (M): the calendar, the licences page, insights, the homepage width, un-scaled small text. N11, N12, N13, N23, N26.
5. **Contrast polish** (S): sidebar labels, wordmark decision, tags, pill ring. N10, N25, N26, N27.
6. **Chrome and consistency** (S to M): theme in the phone More menu, toast place, details pane, add button over content, display settings in Settings, headings, Title Case. N8, N15, N16, N19, N24, N28.
7. **Leftovers** (S): everything marked P3 and "Not re-checked".

Do N1 first, then N2 to N4.
