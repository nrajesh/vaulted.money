# Account limits, next payments and daily totals

Approved by the owner on 29 December 2026 from samples in the light and dark theme.

**Why:** see at a glance what each day cost, what is due next, and which account is about to run short, before it happens.

## What it does

- **Daily totals.** While Transactions is sorted by date, each day has a heading with its total. Transfers between own accounts are left out, as in every other total. The total covers the whole filtered day, also when a page of the list ends inside it.
- **Next payment.** Each account shows its next scheduled payment of the coming 7 days ("Hillside Rentals in 3 days · €900.00"), or "Nothing due this week".
- **Limit per account** (`min_balance`, "Warn me below"). Not set: 0; for a credit card, its credit limit as a minus; no limit for a card without one, or for an account of type Other that starts below zero (a loan).
- **Account colours.** Red: below the limit now, or on any day of the coming week. Amber: less than a tenth of the balance (or of the limit) is left above it. Nothing otherwise.
- **Transaction colours**, for money going out that is still to come. Red: the account ends that day below its limit (up to 31 days ahead). Amber: due within 3 days. Nothing otherwise.
- **Closed accounts** (`closed`). Grey, in a group of their own at the end, gone from every list where an account is picked for a new entry, still in search. Reports leave them out unless "Include closed accounts" is on, or the account is picked in the filter.

Colour never stands alone: an icon and a sentence say the same.

## Not included

- No green for "all okay": when everything is coloured, a warning is not noticed.
- No "overdue": scheduled payments are recorded on their date by the app itself.
- Closing an account does not stop its schedules; the form says how many keep running.

## Approaches

- **Worked out on screen from schedules and balances (chosen).** Always right after an edit, nothing extra to store, back up or sync.
- Saved warnings, refreshed in the background. Can be out of date, and needs syncing.
- Reusing the row balances of Transactions for the warnings. A salary and a rent on one day would warn or not depending on which was saved first, so the balance at the end of the day is used instead.
