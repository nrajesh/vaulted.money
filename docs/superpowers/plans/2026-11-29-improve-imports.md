# Improve Imports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visible ledger rename button, CSV import into any ledger, JSON import that adds instead of erases, and an optional tidy-up, in the app and the Local API.

**Architecture:** Two new `DataProvider` methods (tidy-up, add-from-backup) hold all data rules. Screens and API only collect choices and call them. The CSV writing that lives inside `LedgerEntryPage` and `useTransactionPageActions` becomes one shared module.

**Tech Stack:** React 19, TypeScript, Dexie, shadcn/ui, i18next, zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-29-improve-imports-design.md`

## Global Constraints

- Read `documentation/CLAUDE.md`; its Data integrity, Local API, Translations and Accessibility rules apply to every task.
- Production code uses `DataProvider`, never `@/lib/dexieDB`; new methods get tests in `src/providers/DataProviderContract.test.ts`.
- All text via `t(key, { defaultValue })`, in all five languages, in a new area module `src/i18n/areas/importOptions.ts`.
- One line of text per choice; fits a 360px phone at Larger text; at most two windows (a password prompt is extra).
- Defaults: Add, tidy-up off, Reset off. API defaults keep today's behaviour.
- Work on branch `feature/improve-imports` from `pre-prod`.

## Review Focus

1. Importing this device's own backup with "Add": originals stay byte-for-byte unchanged (Task 3).
2. An overdue schedule that tidy-up ends must generate nothing, past or future (Task 2).
3. Same names in two ledgers: tidy-up of one never touches the other (Task 2).
4. A CSV or file with nothing usable, with Replace chosen: nothing is deleted (Task 4).
5. A write failing halfway through "Add": no half-added ledger remains (Task 3).

---

### Task 1: Reusable edit button and ledger pencil

**Files:**
- Create: `src/components/EditButton.tsx`
- Modify: `src/pages/LedgerEntryPage.tsx` (card actions, next to the bin around line 1095)
- Test: `src/tests/LedgerCardGestures.test.tsx`

**Interfaces:**
- Produces: `EditButton({ label: string; onEdit: () => void; className?: string })`: ghost icon button, pencil icon, `label` is the accessible name and tooltip, stops click propagation. It knows nothing about ledgers, so tables can reuse it; hover-reveal styling is left to the caller's `className`.

- [ ] Write failing tests: button named `Edit <ledger name>` exists on a card; clicking it opens the edit dialog and does **not** call `switchLedger`; clicking the name still calls `switchLedger`.
- [ ] Run `pnpm vitest run src/tests/LedgerCardGestures.test.tsx`; expect failure.
- [ ] Implement. Visible on all widths (no `hidden sm:` on this one), reusing `requestEditLedger` and the `management.actions.editNamed` key; hidden in selection mode. Keep the swipe and long-press actions.
- [ ] Run again; expect pass. Commit `feat: visible rename button on ledger cards`.

### Task 2: Tidy-up in the data provider

**Files:**
- Modify: `src/types/dataProvider.ts`, `src/providers/LocalDataProvider.ts`
- Test: `src/providers/DataProviderContract.test.ts`

**Interfaces:**
- Produces:
```ts
interface TidyUpResult {
  vendors: string[]; categories: string[]; sub_categories: string[]; // names removed
  schedules_ended: number; budgets_removed: number;
}
removeUnusedEntities(ledgerId: string, options?: { dryRun?: boolean; now?: Date }): Promise<TidyUpResult>;
```

**Rules:**
- Unused vendor: `is_account` false and no transaction in the ledger has that `vendor`. Accounts are never removed.
- Unused category: no transaction has that `category`; keep `Others` and `Transfer`. Its sub-categories go with it.
- Unused sub-category: no transaction has that (category, sub_category) pair.
- A schedule is ended when its account, vendor, category or sub-category is not among what remains (an account name is a valid vendor; `Transfer` and `Others` always count as present).
- Ending sets `end_date` to noon of the earlier of: the day before `now`, the day before the schedule's `date`. Never move an existing earlier `end_date` later.
- Delete budgets pointing at a removed category, sub-category (only if no same-named sub-category remains) or vendor, by id and by `budget_scope_name`.
- One Dexie transaction; every match scoped to `ledgerId`; `dryRun` returns the same result and writes nothing.

- [ ] Write failing tests with `now = new Date(2026, 10, 29, 12)`: each rule above; a schedule whose items all remain is deep-equal to before; an overdue schedule (`date` 2026-09-01) ends 2026-08-31 and `hasScheduleEnded(end_date, new Date(2026, 8, 1, 12))` is true; second ledger with identical names unchanged; `dryRun` leaves tables unchanged.
- [ ] Run `pnpm vitest run src/providers/DataProviderContract.test.ts`; expect failure.
- [ ] Implement (do not call `deletePayee`/`deleteCategory`: they delete schedules).
- [ ] Run again; expect pass. Commit `feat: tidy up unused payees and categories`.

### Task 3: Add ledgers from a backup

**Files:**
- Create: `src/utils/backupMerge.ts` (pure: renaming and id remapping), `src/utils/backupMerge.test.ts`
- Modify: `src/types/dataProvider.ts`, `src/providers/LocalDataProvider.ts`, `src/utils/backupUtils.ts`
- Test: also `src/providers/DataProviderContract.test.ts`

**Interfaces:**
- Produces:
```ts
// backupMerge.ts
uniqueLedgerName(name: string, taken: string[]): string; // "X", "X (01)", "X (02)"; ignores case and outer spaces
prepareBackupForAdding(data: unknown, taken: string[], newId: () => string): BackupRows;
// DataProvider
addLedgersFromBackup(data: unknown): Promise<{ id: string; name: string }[]>;
// backupUtils.ts
importBackup(data: unknown, provider: DataProvider,
  options: { reset: boolean; removeUnused: boolean; continueWithoutCopy?: boolean }
): Promise<{ added: { id: string; name: string }[]; tidied: TidyUpResult[] }>;
```

**Rules:**
- Every ledger, record id and cross-reference gets a new value, consistently: `user_id`/`ledger_id`, vendor `account_id`, `category_id`, `sub_category_id`, `transfer_id`, `recurrence_id`.
- Data with no `ledgers` list becomes one ledger named `Imported ledger`, currency from its first account, else `EUR`.
- Not imported when adding: theme, AI providers, backup configs. `active_currencies` are unioned; exchange rates fill only missing codes.
- All writes in one Dexie transaction; invalid data throws `Invalid data format` before writing.
- `importBackup`: `reset` uses `restoreWithSafetyCopy`; otherwise a non-required safety copy (reason `restore_file`) then `addLedgersFromBackup`. `removeUnused` then tidies the imported ledgers only.

- [ ] Write failing tests: counter names; importing `exportData()` back doubles ledgers, originals unchanged, new copy's references resolve within the copy; single-ledger export; settings untouched; forced `bulkAdd` failure leaves ledger count unchanged; `reset: true` matches today's result.
- [ ] Run both test files; expect failure. Implement. Run; expect pass. Commit `feat: add ledgers from a backup without replacing data`.

### Task 4: One CSV import with destination, mode and tidy-up

**Files:**
- Create: `src/utils/csvImport.ts`, `src/utils/csvImport.test.ts`, `src/i18n/areas/importOptions.ts`
- Modify: `src/utils/csvUtils.ts` (`ImportConfig` gains `removeUnused?: boolean`), `src/components/transactions/CSVMappingDialog.tsx`, `src/pages/LedgerEntryPage.tsx`, `src/hooks/transactions/useTransactionPageActions.ts`, `src/pages/Transactions.tsx`, `src/i18n/areas/index.ts`
- Test: also `src/tests/safetyBackupTriggers.test.ts`, new `src/components/transactions/CSVMappingDialog.test.tsx`

**Interfaces:**
- Consumes: `removeUnusedEntities`.
- Produces:
```ts
writeCsvImport(provider, ledgerId, transactions: ParsedTransaction[],
  options: { mode: "append" | "replace"; removeUnused: boolean }
): Promise<{ imported: number; tidied: TidyUpResult | null }>;
// replace = clearTransactions only; throws before clearing when transactions is empty
// CSVMappingDialog props: replaces isNewLedger with
destination?: { ledgers: Ledger[]; value: string | "new" | null; onChange(v: string | "new"): void };
```

**Rules:**
- Dialog shows `Into` (only with `destination`; last entry `+ New ledger`), `Add` / `Replace transactions` (hidden for new), checkbox `Remove unused payees & categories`. Import disabled until a destination is chosen. Remove the long mode hints.
- Ledgers screen: file → mapping window → (new only) `ManageLedgerDialog` → import. Preselect `new` only when there are no ledgers.
- Rows without a currency use the account's, else the chosen ledger's.
- Transactions page keeps its row handling (transfer accounts, currency prompts); it stops clearing budgets and schedules on replace, refuses replace when no row is usable, and tidies at the end.
- `LedgerEntryPage` keeps sub-categories (use `uniqueSubCategoryPairs`; today's path drops them).
- Success message adds one line: `Removed {{items}} unused items, ended {{schedules}} schedules`.

- [ ] Write failing tests: replace keeps schedules and budgets and the other ledger; empty input with replace deletes nothing; tidy runs only when ticked; dialog shows or hides each control per rule; one safety copy per import.
- [ ] Run; expect failure. Implement. Run `pnpm test:coverage`; expect pass (including `coverageGuard`). Commit `feat: choose ledger and options when importing CSV`.

### Task 5: One JSON import window

**Files:**
- Create: `src/components/dialogs/ImportBackupDialog.tsx` and test
- Modify: `src/pages/LedgerEntryPage.tsx`, `src/pages/DataManagementPage.tsx`, `src/utils/backupUtils.ts`, `src/i18n/areas/importOptions.ts`
- Test: also `src/pages/DataManagementPage.test.tsx`

**Interfaces:**
- Consumes: `importBackup`.
- Produces:
```ts
readBackup(content: string, password?: string): Promise<
  | { type: "encrypted" }
  | { type: "ready"; data: unknown; ledgerCount: number; versionMismatch: boolean }
  | { type: "error"; message: string }>;
ImportBackupDialog({ open, ledgerCount, versionMismatch, onCancel,
  onImport(choices: { reset: boolean; removeUnused: boolean }) })
```

**Copy:** `Adds {{count}} ledgers. Yours stay.` / `Replaces all current data.`; `Reset Current Data`; `Remove unused payees & categories`; `Made by another app version.`; `Import`.

- Both screens: pick file → password if encrypted → window → `importBackup`, inside `runRequired` for Reset. Delete the screens' own restore code. Ledgers screen calls `refreshLedgers`; Data page reloads as today.
- Update the "Restore a JSON or encrypted export." hint and the Data page warning that say import replaces data.
- `processImport`/`processEncryptedImport` stay for the API.

- [ ] Write failing tests: picking a file writes nothing until Import; Reset off keeps existing ledgers; Reset on replaces; wrong password shows an error and no window; Cancel writes nothing.
- [ ] Run; expect failure. Implement. Run `pnpm test:coverage`; expect pass. Commit `feat: JSON import adds ledgers unless reset is chosen`.

### Task 6: Local API, Postman and docs

**Files:**
- Modify: `src/api/routes/backups.ts`, `src/api/routes/csvTransfer.ts`, `src/api/api.test.ts`, `documentation/postman/vaulted-money-local-api.postman_collection.json`, `documentation/postman/README.md`, `documentation/API.md`

**Interfaces:**
- `POST /backups/import`: `mode: "replace" | "add"` (default `replace`), `remove_unused: boolean` (default false). `confirm_replace` required only for `replace`. `add` with `ledger_id` is 400. Response `{ restored: true, ledgers_added?: {id,name}[], tidied?: TidyUpResult[] }`.
- `POST /ledgers/:ledgerId/transactions/import`: `mode: "append" | "replace"` (default `append`), `remove_unused` (default false), `confirm_delete: true` required for either destructive option unless `dry_run`. `dry_run` adds `would_remove_transactions` and, when `remove_unused`, `would_tidy` (computed on current data, and the docs say so). Response adds `tidied`.
- Replace requires at least one valid row, checked before clearing.
- Give both routes distinctive `summary` text so OpenAPI and MCP `search_api` find them.

- [ ] Write failing API tests: success and each 400 above; existing calls unchanged.
- [ ] Run `pnpm vitest run src/api`; expect failure. Implement.
- [ ] Add Postman requests with assertions inside the throwaway-ledger flow; any ledger added by `add` is deleted afterwards. Update counts and docs.
- [ ] Run `pnpm test:coverage`; expect pass (`postmanCoverage`, `postmanRun`). Commit `feat: import options in the Local API`.

### Task 7: MCP tool and final checks

**Files:**
- Modify: `mcp/server.mjs` (`import_csv` gains `mode`, `remove_unused`, `confirm_delete`, passed through; destructive annotation true), `mcp/README.md`, MCP tests, `documentation/BACKLOG.md` (note: reuse `EditButton` for table inline editing)

- [ ] Write a failing MCP test that the new arguments reach the API; implement; run.
- [ ] Run all checks: `pnpm lint && pnpm format:check && pnpm exec tsc --noEmit && pnpm test:coverage && pnpm build && pnpm audit --prod --audit-level=moderate`; expect all pass.
- [ ] Try in the browser at 360px with Larger text: ledger card, both import windows, dark mode.
- [ ] Commit `feat: import options in the MCP server` (include regenerated acknowledgments if changed).
