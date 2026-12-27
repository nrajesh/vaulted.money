# 038: Add and Edit transaction redesign

Status: approved 25 December 2026. All five steps are built.
Background: the "Redesign Add and Edit transaction" entry in `documentation/BACKLOG.md`.

## Goal

Adding or editing a transaction is clear: you can see what you are doing (expense,
income or transfer), Save and Cancel are always reachable, and fewer fields are
ambiguous.

## Decided by the owner (19 December 2026)

- Phones get a full-screen sheet for every add and edit window: fixed top bar with
  Cancel and Save inside the safe areas, a title that names the action, a scrolling
  body and no corner X. Desktop keeps dialogs with the same field order.
- Category and sub-category become one searchable "Category:Sub-category" field.
  New names cannot contain ":".

## Proposed

- A three-way type switch: **Expense, Income, Transfer**. Transfer shows
  "From account" and "To account" (and "Amount received" when the currencies
  differ). Saving stores the same linked pair as today, so reports, the Local API
  and backups do not change. Editing either side of a transfer opens it as Transfer.
- The scheduled transaction window keeps its old switch until step 5.
- Choosing an account under Payee stops meaning "transfer" on phones and desktop:
  the payee list holds payees only.
- Rows with label left and value right; pickers open full screen with search and
  "New, added when you save".
- Hints and scan warnings sit under the field they are about.
- "Use a recent transaction" is left out of the first version.

## Order of work

Each step is usable on its own and goes to pre-prod by itself.

1. Type switch with Transfer.
2. Phone sheet with Cancel and Save, for transactions.
3. One Category field.
4. Field rows, pickers and hints under fields.
5. Move the other add and edit windows onto the same sheet.

## Every step

Tests, five languages, a demo-data scenario where it applies, both themes, a 360px
phone at Larger text, iPhone landscape and screen reader labels. Store screenshots
and videos are redone once, at release.
