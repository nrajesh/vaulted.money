# Release 2.6.2: clear the whole backlog

Status: **approved by the owner on 25 December 2026.** Source of detail: `documentation/BACKLOG.md` (checked against the code on 25 December 2026).

## Goal

Every backlog item is closed when 2.6.2 goes live. "Closed" means one of:

- **Built** and tested,
- **Checked** on a real device, with anything found fixed, or
- **Decided** by the owner (including "we will not do this"), and recorded.

Items that wait on a store's review count as closed once submitted.

## Approach

Chosen by the owner: one release with the whole list. Alternative considered: ship the four money bugs first and the rest later (fixes arrive sooner, but the list stays open).

Work goes into `pre-prod` in small batches. Nothing reaches the live site until the release.

## Batches, in order

1. **Money and data bugs:** repeating entries create a schedule; new account currency; account currency lookup; budget percentage; bill scan amount and tax total; hand-processed schedule link; repeating currency transfers; repair of older transfers; imported dates; time-zone date shift (changes how dates are stored, so it goes early and gets its own testing).
2. **Adding transactions:** the Add/Edit redesign (includes date fields, long notes, notes editor, iPhone dialog, category picker); scan warnings and "Scan complete"; "Show" reveals the new entry; Reset filters; the + button per page; recurring-schedule wording.
3. **Screens and accessibility:** contrast standard and check; larger text to 200%; Voice Control and colour-independent calendar; screen reader items (headings, labels, button names, tap targets, clickable names, code rules); balance button and card balances; smart schedule on phones; hide and reorder accounts; standard-height rows (below); iPhone edge swipe to go back; pager; editing in tables; two-finger selection; AI permission window.
4. **New ways in:** statement import from Accounts; receipt passwords and other attachment follow-ups; app icon shortcuts; Siri; tap to pay; search in other languages; feedback by email; Sync now in the top menu.
5. **Desktop and housekeeping:** Check for updates; command-line tool; export location message; app lock and Quick hide gaps; import and change history follow-ups; sample suggestion history in demo data; unused Android resources; release safeguard; build guide; privacy wording.
6. **Watches:** Apple Watch (another session is designing it) and Wear OS; Mac App Store build.
7. **Device checks:** gestures (iPhone swipes for Duplicate and Delete on ledgers, transactions, accounts and budgets, pull to sync and scrolling passed on 25 December 2026; long press, the other lists and Android are still to check), app lock, Quick hide, passkeys, Windows Hello, layout and visual points.
8. **Release:** version bump, screenshots and videos (once), bill scan re-rating, store text, featuring nomination, submit.

Every batch includes tests, all five languages, and where relevant the Local API checklist and demo data.

## Standard-height rows (added 25 December 2026)

Every account and transaction row or card has the same height as its neighbours.

- Long names and notes are cut to one line with "…". Amounts are never cut.
- Tapping the card opens it to show the full name, notes and tags (builder's proposal). On accounts, the existing way to see an account's transactions stays.
- A transaction without notes or tags keeps the same height as one with them.
- This replaces the "let names wrap" rule in `documentation/CLAUDE.md` for these lists; update the rule in the same change.
- Check a 360px phone at Larger text, both themes, desktop, keyboard and screen reader.

## Needs the owner

- Decided 25 December 2026: the Gift budget keeps subtracting money received, worded clearly (for example "€87.22 more received than spent").
- Decide: Overview search bar (parked: keep or remove); two-finger selection; Mac App Store route and price; Android watch in or out.
- Do: real-device checks; trader address change; feedback email alias; store sign-ins and submissions; Windows builds.

## Risks

- This is a large feature release, not a fix release: the money fixes reach users only when the last item is done. The wait is mostly device checks, watch apps and store reviews, not writing code.
- Watch apps and the Mac App Store are the slowest and least predictable.
- A release this size suits the number 2.7 better than 2.6.2, and then qualifies for a featuring nomination (submit at least 3 weeks before the date).

## Not decided here

Task-by-task plans are written per batch after approval.

## Owner decisions, 25 December 2026 (evening)

- Work through the whole list without intermediate reviews; screens and accessibility first. `pre-prod` only, with a test list at the end.
- Future repeats in Transactions: "Make happen today" instead of "Copy to today".
- Click-to-filter ("Show only this payee / category / account", right-click and long press) instead of editing in tables, which is parked.
- Command-line tool: wanted tonight if it behaves the same on Windows, macOS and Linux.
- Grouping by date (one currency): handy, not now. Overview search box: keep. Two-finger selection: yes if it helps mass selection. Mac App Store: not now.
- Screenshots and videos: only once the screen changes are in.
