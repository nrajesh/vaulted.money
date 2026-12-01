# Change history for bulk actions

Status: awaiting approval.

## Intent

After "Categorize Missing", the owner could not tell which transactions changed.
Bulk actions need a record that can be reopened, checked and reversed.

## Goals

- A saved history of every run of Categorize Missing, transfer linking,
  Cleanup Duplicates and transaction CSV imports, listing each affected transaction before and after.
- Every categorize attempt ends visibly and is recorded: changed, nothing to
  change, cancelled or failed.
- Categorize Missing works with Anthropic providers.
- Find the changes made by runs that happened before this feature.

## Non-goals

- Logging single manual edits, sync, backup restores, or CSV imports of payees,
  accounts and categories.
- A full audit trail or multi-step undo of the whole ledger.

## Approaches

1. Review screen after each run. Quick, but lost once closed.
2. Saved history. More work (new storage). **Chosen by the owner.**
3. "Recently categorized" filter. Simple, but shows no before and after.

Where to open it: a link only on the safety copy was considered. Rejected as the
main route because only five copies are kept, imports and restores push older
ones out, and transfer linking and duplicate cleanup make no copy.

## Design

### Where it appears

- The result message of each run has "View changes".
- Transactions > Actions > "Change history" (route in `src/App.tsx`).
- "Before an AI change" safety copies get "See what changed".

### What a run shows

- Date, action, outcome, counts, and for AI runs the provider.
- One row per transaction: date, payee, amount, before and after.
- Categorize rows say whether the answer came from history or the AI, and list
  payees that got no answer.
- A row opens its transaction.
- Undo, per row or whole run, with confirmation:
  - categorize: restores the earlier category and sub-category;
  - linking: unlinks the pair and restores the earlier categories;
  - cleanup: puts the deleted transactions back;
  - import (add): removes the added transactions. Payees, accounts and
    categories it created stay.
- An import that replaced transactions, or tidied up, shows how many were removed
  and points to its safety copy instead of offering undo.
- Undo skips any row edited since the run, and says so.

### Storage

- New Dexie table, reached only through `DataProvider`, with contract tests.
- Per ledger, newest 50 runs and at most 20,000 rows, oldest runs dropped first.
  The latest run is always kept. Deleted with its ledger.
- Rows hold only what display and undo need (full record only for deletions).
- A typical changed row measured about 0.37 KB as text, so roughly 7.5 MB per
  ledger at the cap. Deleted rows hold the full record and take somewhat more.
- Names are kept as they were at the time; renames do not rewrite history.
- Device-only: not in backups, exports or sync (guarded by a
  test). Restoring a backup or safety copy clears
  it, because its rows may no longer match.

### Comparing an older safety copy

Read-only list of transactions whose category differs between the copy and now.
It includes any later manual edits, and the screen says so.

### Fixes

- A failed AI request is reported even when history matches were applied, with a
  retry.
- Add the missing Anthropic branch to bulk categorize. Check the browser access
  header in both Anthropic requests against Anthropic's documentation.
- First run did nothing, with no error: cause unknown. Reproduce with a test of
  the whole first-time consent flow before changing anything.

### Also required

- Local API runs are recorded too, plus a read-only history endpoint, with
  tests, Postman, `documentation/API.md` and MCP discovery.
- Five languages, demo data scenario, user guide, desktop and mobile builds.

## Left to the builder

Table layout, screen layout on phone and desktop, wording.
