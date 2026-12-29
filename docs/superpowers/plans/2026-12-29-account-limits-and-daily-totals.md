# Account limits, next payments and daily totals: plan

**Spec:** `docs/superpowers/specs/2026-12-29-account-limits-and-daily-totals-design.md`. Carried out in the session that wrote it (the owner asked for it to be built straight away).

- [x] **Data:** `min_balance?: number`, `closed?: boolean` on `Account`, `AccountDetailsChanges`, `ensurePayeeExists` options, `Payee`; contract tests.
- [x] **Rules:** `src/utils/accountOutlook.ts` with `accountLimit`, `accountOutlooks`, `paymentWarnings`; `src/utils/dayTotals.ts` with `dayTotals`. Unit tests, also for a one-time schedule, two entries on one day, other time zones.
- [x] **Accounts page:** outlook lines, colours, Closed group, close and reopen, edit window, bulk edit, CSV.
- [x] **Transactions:** day headings in cards and table, warnings on rows.
- [x] **Closed accounts:** out of the pickers (transaction, statement, bill scan, default filter), Reports switch.
- [x] **API:** accounts fields, `include_closed` on reports, tests, Postman, `API.md`, MCP.
- [x] **Five languages, demo data, user guide, help, agent rules.**
- [x] **Checks:** all of `documentation/CLAUDE.md`, plus both themes, Larger text at 360px, desktop.

## Most likely to go wrong

1. Rent and salary on the same day: no false warning.
2. A one-time schedule must not repeat.
3. Editing an old transaction of a closed account keeps that account.
4. A day split over two pages shows the same total on both.
5. A day with two currencies is converted, not added up.
