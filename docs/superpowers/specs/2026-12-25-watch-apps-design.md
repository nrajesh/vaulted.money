# Apple Watch and Wear OS apps: design

Status: approved by the owner (25 December 2026).
Mockups: https://claude.ai/artifact/P4e5k4yXrzipTCZQy89e4j (private; amounts are made up).

## Intent

The owner sometimes shops with only a watch. The watch app must record a purchase, show balances and answer a simple search with no phone nearby, then hand new entries to the phone later. Widgets give a glance without opening the app.

## Goals

- Add a transaction by voice or by taps, check it, save it, all on the watch.
- See balances and recent transactions of the accounts that are not hidden.
- Search recent transactions.
- Four widgets: quick add, money rings, balance graph, coming week.
- Look like the person's phone app: same light or dark choice, same icon.
- Apple Watch and Wear OS.

## Not goals

- Editing or deleting older transactions, budgets, schedules or settings on the watch.
- Reports, bill scan, attachments, AI features.
- Any server, account or cloud copy. Watch and phone talk to each other only.
- Wear OS paired with an iPhone.

## Anti-goals

- An entry that is lost, or recorded twice.
- A mis-heard amount saved without the person seeing it.
- Figures that look live when they are old.
- A hidden account appearing on the watch.

## Constraints

- The phone's data lives in IndexedDB inside the web view. A watch cannot run the web app, so both watch apps are native (SwiftUI; Kotlin with Compose for Wear OS).
- The phone can exchange data with that store only while the app is running. A native layer holds what arrives until then.
- Privacy first and works offline (see `documentation/CLAUDE.md`).
- `Account` has no hidden field today.

## Approaches

| Approach | Trade-off |
| --- | --- |
| Simple recorder: the watch keeps what was said, the phone reads it later | Quick to build, but no check at the till |
| **Independent watch (chosen by the owner)**: the watch understands, checks and saves; syncs later | Most work, especially voice on two platforms |
| Taps first, voice later | Works alone, but more taps |

## Prerequisite: hide accounts

Build the backlog item "Hide accounts and put them in your own order" first (design agreed 19 December 2026). The watch adds no switch of its own: hidden accounts are never sent to it, and it follows the same manual account order. On the phone, hiding stays the soft, visual toggle already agreed.

## Turning it on

- Off by default: Settings, "Use on watch". Turning it on explains that a copy of balances and recent transactions is kept on the watch, outside the phone's App lock.
- Turning it off wipes the watch copy. If entries are still waiting, say how many and ask before discarding.
- Restore, reset or deleting the ledger on the phone replaces or wipes the watch copy.

## What the phone sends

A snapshot, replaced each time, for the ledger open on the phone:

- shown accounts (id, name, type, currency, balance), in the manual order
- categories, sub-categories and recent payees with their last category
- transactions of the last 90 days in shown accounts
- scheduled transactions for the next 60 days in shown accounts
- this month's budget totals
- light or dark choice, language, date and currency format, and the time of the snapshot

Sent when the app opens, goes to the background and after changes.

## What the watch sends

Each new entry carries a unique id, ledger id, account id, amount, date, payee, category and the watch's creation time.

- It waits on the watch until the phone confirms it was saved.
- The phone saves it through `DataProvider` when the app is next open and unlocked. A repeated delivery of the same id does nothing.
- Names are looked up from the ids at that moment, so a renamed account still works.
- If the account or ledger no longer exists, the entry goes to a "Needs an account" list on the phone (shared with the card tap idea in the backlog). Never guess an account.
- The phone shows "3 added from your watch".

## Screens

1. **Home:** Add, Balances, Search, and the number of entries waiting.
2. **Add:** speak, or tap amount then payee then account. Always a check screen (amount, payee, account, category, date) before Save, with Change and, after saving, Undo while the entry is still on the watch.
3. **Balances:** shown accounts; tap one for its recent transactions. Figures are the last snapshot plus waiting entries, with "as of" and the time.
4. **Search:** speak or pick a recent payee or category, optionally with today, this week, last month and the like. Shows the total per currency and the latest matches, marked "last 90 days".

## Voice

- The watch's own dictation turns speech into text. It may be processed by Apple or Google; say so where voice is turned on, and check what each platform does on device.
- A small on-watch reader pulls out amount, payee or category, account and date. Anything missing or unclear is asked for, never filled with a guess.
- English first. In other languages the buttons are translated and entry is by taps.
- Swift and Kotlin each have a reader. One shared file of example phrases and expected results tests both.
- This reader and watch search are separate from `src/utils/searchParser.ts`, which cannot run on the watch. That is a deliberate exception to "one parser"; share the example phrases so the two do not drift.

## Widgets

On Apple Watch: Smart Stack widgets and watch face complications. On Wear OS: tiles and complications.

**Quick add:** a microphone button and up to three "usual" purchases (payee, amount and account repeated most in the last 90 days). Either opens the check screen; nothing is saved from the widget itself. It is the only thing a widget can add.

**Money rings** (this month, three rings):

| Ring | Fills with | Label |
| --- | --- | --- |
| Budget | spent out of budgeted | amount left in budgets |
| Upcoming | bills paid out of all due this month | amount still due |
| Available | (balance of shown accounts minus bills still due) out of that balance | amount available |

Budget figures include all spending, as on the phone. A ring with nothing to measure (no budgets, no bills) is drawn empty with "None". Over budget is marked with a sign as well as colour. Available excludes credit card limits.

**Balance graph:** last 30 days, one line. Total of shown accounts by default, or one chosen account.

**Coming week:** seven days starting today, laid out like the Moon phase widget: date, bars, weekday letter. Money in is a green bar above the middle line, money out a red bar below it, so it reads without colour. Uses scheduled transactions, plus today's actual ones.

Money in different currencies is converted to the ledger's currency the same way the phone does it. Widgets show the snapshot's age when it is over a day old. Upcoming items are sent ahead, so the week stays useful away from the phone.

## Look

- Follows the app's light or dark choice, using the app's brand accent for buttons and highlights: neon blue (`--brand-accent`) with dark text in dark, brick red (`--brand-accent-text`) with white text in light. Neither watch platform imposes a button colour. Watch faces may tint complications; that cannot be overridden.
- The icon is the phone app's artwork, fitted to a round shape. It does not change with the theme.

## Privacy and safety

- Amounts are hidden when the wrist is down and on a locked watch.
- Watch storage uses the platform's protected storage. Recommend a watch passcode when turning it on.
- Update the privacy policy, store privacy answers and `documentation/DATA_FLOWS.md`.

## Testing

- Phone side: snapshot contents (no hidden accounts, one ledger only), saving entries once, renamed and deleted accounts, two ledgers with identical names.
- Watch side: the phrase file, balance arithmetic, ring and week figures, queue kept across restarts.
- Real watches with the phone switched off, then back on.
- Text at the largest watch size; small and large, round and rectangular screens.

## Also needed

Five-language strings, a demo data scenario with a hidden account, user guide and docs site, store listings and watch screenshots. The Local API is unaffected apart from the hide accounts work.

## Order of work

1. Hide accounts.
2. Phone to watch link, and balances on Apple Watch.
3. Adding by taps, then voice.
4. Search.
5. Widgets.
6. Wear OS, reusing the same snapshot and entry formats.

## Calls made for the owner to check

- Ring definitions above.
- 90 days of history, 60 days of upcoming items.
- Green above and red below the line, not one stacked column.
- Voice in English first.
- Apple Watch before Wear OS.
- Off by default.

## Left to the builder

Minimum watchOS and Wear OS versions, the native transfer mechanism and storage, project layout, and exact sizes and spacing.
