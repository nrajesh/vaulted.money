# Improve imports: design

## Why
Importing should never lose data by surprise, a CSV should be able to go into an
existing ledger, and renaming a ledger should be easy to find. Screens must stay
short on a phone.

## Goals
1. A visible way to rename a ledger on the ledgers screen.
2. CSV import: pick an existing ledger or a new one, add or replace, optional tidy-up.
3. JSON import adds ledgers and keeps existing ones unless "Reset Current Data" is ticked.
4. The Local API, OpenAPI, Postman collection, API docs and MCP server match.

## Non-goals and anti-goals
- No change to automatic sync or safety-copy restore.
- No pages of explanation and no chain of popups.
- Nothing is deleted unless the person chose Replace, Reset or tidy-up.

## Approaches
- **A. One window with all choices (chosen):** fewest popups; each choice is one line.
- **B. Step-by-step popups:** simpler screens, more taps. Fallback only if a choice
  could not fit in one line, and never more than two windows.
- **C. Import, then offer tidy-up:** shows what would go, but adds a popup.

## Screens

Every choice has at most one line of text and must fit a 360px phone at Larger text.

### Ledger cards
A pencil button beside the bin opens the existing edit window. Tapping elsewhere on
the card, name included, still opens the ledger. Swipe and long press are unchanged.

The pencil is one small shared "edit" button, built for reuse: it only says what it edits
and what to do when pressed. Later it can appear on table rows and cells (transactions and
other lists) on mouse hover, keyboard focus or a light press. That later work is not part
of this change; hover-only showing must never be the sole route on touch or keyboard.

### CSV import
```
Into:  [Family Finances v]        (last entry: + New ledger)
(•) Add   ( ) Replace transactions
[ ] Remove unused payees & categories
...column matching as today...                    [Import]
```
- Choosing "+ New ledger" opens the existing ledger-details window (two windows in all).
  Add/Replace is hidden for a new ledger.
- On the ledgers screen nothing is preselected when ledgers exist; with none, "New ledger"
  is preselected.
- On the Transactions page the ledger is the open one, so there is no "Into" line.
- Defaults: Add, tidy-up off.

### JSON import (ledgers screen and Data page)
```
Adds 2 ledgers. Yours stay.
[ ] Reset Current Data
[ ] Remove unused payees & categories
                                       [Import]
```
- Ticking Reset changes the first line to "Replaces all current data."
- An encrypted file asks for its password first, then shows this window.
- A version mismatch warning is one line in this window, not a separate popup.

## Behaviour

### Adding ledgers from JSON
- Existing ledgers and app settings (theme, AI providers, backup schedules) are untouched.
- Currencies and exchange rates are added only where missing.
- A name already in use gets a counter: "Family Finances (01)", then "(02)".
- Imported records never overwrite existing ones, even when the file came from this device.
- A single-ledger file holds no ledger name: it becomes "Imported ledger" (with a counter),
  and can be renamed with the pencil.

### Reset Current Data
Behaves like today's restore.

### Replace (CSV)
Swaps the ledger's transactions only. Scheduled payments and
budgets are kept. Today "Replace" on the Transactions page also deletes both.

### Tidy-up (off by default)
Runs after the import, only on ledgers the import wrote to.
- Removes payees, categories and sub-categories that have no transactions, including
  ones created before the import.
- Accounts are never removed. "Others" and "Transfer" are kept.
- A scheduled payment that uses a removed or missing item is kept, with its end date set
  to yesterday, so nothing future appears.
- A scheduled payment whose items all still exist is left exactly as it was.
- Budgets for removed items are deleted.
- A scheduled payment that has not happened yet counts as unused, so it is ended.
- The success message says how many items and budgets were removed and schedules ended.

### Safety copy
One is made before the first change, as today. Reset needs it (or an explicit
"continue without"). A failed import leaves no half-added ledger.

## Local API
Existing calls behave as before; the new options are opt-in.
- `POST /backups/import`: choose add or replace (default replace, with the current
  confirmation), plus tidy-up. Adding needs no replace confirmation. Reports the ledgers
  added with their final names.
- `POST /ledgers/{id}/transactions/import`: choose add or replace, plus tidy-up.
  Replace and tidy-up need explicit confirmation; `dry_run` reports what would happen.
- Update unit tests, Postman requests and assertions, `documentation/API.md`, OpenAPI
  descriptions and the MCP import tool.

## Constraints
- All data access goes through `DataProvider`, with contract tests.
- Name matching is scoped to one ledger.
- All new text in five languages.
- One shared tidy-up used by screens and API.
- Demo data already includes unused payees; no change expected.

## Left to the builder
Method names, API field names, component layout details, and sharing one CSV import path
between the two screens.
