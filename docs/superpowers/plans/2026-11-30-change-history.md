# Change History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A saved, undoable history of bulk transaction changes, plus the categorize fixes.

**Architecture:** One wrapper reads the ledger's transactions before and after a bulk action and stores the difference, so every caller (screens and Local API) records the same way. Runs live in a new Dexie table behind `DataProvider`.

**Tech Stack:** React 19, TypeScript, Dexie, Vitest, zod.

**Spec:** docs/superpowers/specs/2026-11-30-change-history-design.md

## Global Constraints

- Newest 50 runs and at most 20,000 rows per ledger; oldest dropped first; latest always kept.
- Never in backups, exports or sync.
- Actions: categorize, link transfers, cleanup duplicates, transaction CSV import.
- Five languages through `t()`; `formatDisplayDate` for dates.
- Components never import `@/lib/dexieDB`.
- Recording failure never blocks or fails the action itself.
- Work on `pre-prod`; stage only this feature's files and hunks; no push.

## Review Focus

- Row edited after the run: undo skips it and reports the count.
- Action fails halfway: the rows already changed are still recorded, outcome `failed`.
- Undo of cleanup or import when the account was since renamed or deleted: row skipped, never recreates the account.
- Backup restore clears history; a sync import does not (undo's skip rule keeps it safe). This narrows the spec's wording to explicit restores.
- Import larger than 20,000 rows: saved as the only run, app stays responsive.

---

### Task 1: First-run consent flow and AI fixes

**Files:** Modify `src/pages/Transactions.tsx` (`handleBulkCategorize`), `src/hooks/useAutoCategorize.ts`; Test `src/pages/Transactions.categorize.test.tsx`, `src/hooks/useAutoCategorize.test.ts`

**Produces:** `categorizeVendorsBulk` handles `ANTHROPIC` (same signature).

- [ ] Reproduce: test "first-time consent sends and applies in one go": render the page with an unconsented default provider, click Categorize Missing, click "Send payee names"; assert `fetch` called once and the returned category is saved. Add cases: AI returns `{}`, AI returns `{"results": {...}}`, AI returns keys with different spacing.
- [ ] Run `pnpm exec vitest run src/pages/Transactions.categorize.test.tsx`. Find the cause with superpowers:systematic-debugging before editing; if it does not reproduce, say so to the owner.
- [ ] Test "history matches plus failed AI call shows an error with Retry": history rows saved, destructive toast contains the error, Retry calls `handleBulkCategorize` again.
- [ ] Test "bulk categorize calls Anthropic": URL is `provider.baseUrl`, headers include `x-api-key`, `anthropic-version`, and the direct browser access header; parsed result returned.
- [ ] Check that header name in Anthropic's documentation (expected `anthropic-dangerous-direct-browser-access`); use it in single and bulk.
- [ ] Implement, run both test files (PASS), commit `fix: categorize reports AI failures and supports Anthropic`.

### Task 2: Storage

**Files:** Create `src/types/changeHistory.ts`; Modify `src/types/dataProvider.ts`, `src/lib/dexieDB.ts` (`version(12)`: `change_runs: "id, ledger_id, created_at"`), `src/providers/LocalDataProvider.ts`, `src/utils/safetyBackup.ts`, `src/utils/backupUtils.ts`; Test `src/providers/DataProviderContract.test.ts`

**Produces:**
```ts
type ChangeAction = "categorize" | "link_transfers" | "cleanup_duplicates" | "csv_import";
type ChangeOutcome = "changed" | "no_changes" | "cancelled" | "failed";
interface ChangeRow {
  transaction_id: string;
  kind: "changed" | "added" | "removed";
  date: string; vendor: string; account: string; amount: number; currency: string;
  before?: { category: string; sub_category: string; transfer_id: string | null };
  after?: { category: string; sub_category: string; transfer_id: string | null };
  removed?: Transaction;            // full record, removed rows only
  source?: "history" | "ai";
  undone?: boolean;
}
interface ChangeRun {
  id: string; ledger_id: string; created_at: string;
  action: ChangeAction; outcome: ChangeOutcome;
  rows: ChangeRow[]; removed_count: number; undoable: boolean;
  provider?: string; unanswered?: string[]; error?: string; safety_backup_id?: string;
}
// DataProvider
saveChangeRun(run: Omit<ChangeRun, "id" | "created_at">): Promise<ChangeRun>;
listChangeRuns(ledgerId: string): Promise<ChangeRun[]>;   // newest first
getChangeRun(id: string): Promise<ChangeRun | undefined>;
updateChangeRun(run: ChangeRun): Promise<void>;
clearChangeRuns(ledgerId?: string): Promise<void>;
```

- [ ] Contract tests: save/list is newest first and ledger-scoped (two ledgers, same names); 51st run drops the oldest; rows over 20,000 drop oldest runs; a single 20,001-row run is kept; `deleteLedger` removes its runs; `exportData` and `generateBackupData` contain no `change_runs`; backup restore and safety-copy restore clear them.
- [ ] Run (FAIL), implement, run (PASS), commit `feat: store change history`.

### Task 3: Record and undo

**Files:** Create `src/utils/changeHistory.ts`; Test `src/utils/changeHistory.test.ts`

**Consumes:** Task 2.

**Produces:**
```ts
recordChanges<T>(dp, meta: { ledgerId: string; action: ChangeAction; provider?: string;
  unanswered?: string[]; sources?: Record<string, "history" | "ai">;
  countRemovalsOnly?: boolean }, run: () => Promise<T>): Promise<{ result: T; runId: string | null }>;
recordOutcome(dp, meta, outcome: "no_changes" | "cancelled" | "failed", error?: string): Promise<string | null>;
undoRun(dp, runId: string, transactionIds?: string[]): Promise<{ undone: number; skipped: number }>;
```
`recordChanges` diffs `dp.getTransactions` before and after on `category`, `sub_category`, `transfer_id`. `countRemovalsOnly` stores `removed_count`, no removed rows, `undoable: false`.

- [ ] Tests: records changed, added and removed rows; no difference gives `no_changes`; throwing `run` saves `failed` and rethrows; a failing `saveChangeRun` still returns `result`; undo restores category and sub-category; undo of a linked row restores both legs; undo of cleanup re-adds with the same id; undo of import removes added rows; edited row is skipped; missing account is skipped; second undo does nothing.
- [ ] Run (FAIL), implement, run (PASS), commit `feat: record and undo bulk changes`.

### Task 4: Wire up the app

**Files:** Modify `src/pages/Transactions.tsx`, `src/contexts/TransactionsContext.tsx` (`cleanUpDuplicates`, `linkTransferPairs`), `src/hooks/transactions/useTransactionPageActions.ts` (`executeImport`), `src/pages/LedgerEntryPage.tsx` (`runCsvImport`); Test the matching test files

- [ ] Tests: each of the four actions saves one run with the right rows; declined consent saves `cancelled`; AI failure saves `failed` or lists `unanswered`; replace or tidy import has `undoable: false`; cleanup that also removes a transfer's other leg records both.
- [ ] Wrap each write with `recordChanges`; success toasts get a "View changes" action to `/change-history?run=<id>`.
- [ ] Run (PASS), commit `feat: record bulk actions in the app`.

### Task 5: Change history screen

**Files:** Create `src/pages/ChangeHistoryPage.tsx`, `src/i18n/areas/changeHistory.ts`; Modify `src/App.tsx` (route `/change-history`), `src/components/transactions/TransactionPageHeader.tsx` (Actions item "Change history"); Test `src/pages/ChangeHistoryPage.test.tsx`

- [ ] Tests: lists runs newest first; empty state; `?run=` opens that run; row shows before and after and its source; opening a row shows that transaction; Undo row and Undo all ask for confirmation, then report undone and skipped; non-undoable run shows the removed count and a link to safety copies.
- [ ] Build list and detail (cards on phones, rows are buttons), render rows in pages of 100.
- [ ] Run page test and `src/i18n/coverageGuard.test.ts` (PASS), commit `feat: change history screen`.

### Task 6: See what changed since a safety copy

**Files:** Create `src/utils/safetyCompare.ts`; Modify the safety copy list component (find with `grep -rn listSafetyBackups src/components src/pages`); Test `src/utils/safetyCompare.test.ts`

**Produces:** `categoryDifferences(copyPayload: string, current: Transaction[], ledgerId: string): ChangeRow[]`

- [ ] Tests: returns only transactions whose category or sub-category differ; ignores other ledgers, added and deleted transactions; reads the payload through `unwrapBackupEnvelope` (backup rows carry `ledger_id`).
- [ ] Add "See what changed" on `ai_categorize` copies: read-only list, with a note that later manual edits are included.
- [ ] Run (PASS), commit `feat: compare a safety copy with current data`. This recovers the owner's 3 transactions.

### Task 7: Local API

**Files:** Modify `src/api/routes/maintenance.ts`, `src/api/routes/csvTransfer.ts`; Create `src/api/routes/history.ts`; Modify `src/api/api.test.ts`, Postman collection, `documentation/API.md`, `mcp/` as `documentation/CLAUDE.md` "Local API changes" requires

**Produces:** `GET /ledgers/{ledgerId}/history` (runs without rows) and `GET /ledgers/{ledgerId}/history/{runId}`, summaries "List the change history of bulk actions" and "Get one change history run with its transactions". No undo over the API.

- [ ] Tests: categorize, detect transfers, cleanup and import each add a run; `dry_run` adds none; 404 for unknown ledger and for a run of another ledger.
- [ ] Implement with `recordChanges`; run `pnpm exec vitest run src/api mcp` (PASS), commit `feat: change history in the Local API`.

### Task 8: Demo data, docs, verification

**Files:** Modify `src/utils/demoDataPlan.ts` and generator, `documentation/USER_GUIDE.md`, `documentation/DEMO_DATA.md`

- [ ] Test: demo data leaves one categorize run whose rows point at real demo transactions; dates derive from `now`. Implement.
- [ ] Measure one stored row's size and correct the spec's estimate.
- [ ] Run every command under "Quality checks" in `documentation/CLAUDE.md`; all pass.
- [ ] Check the screen in the browser (light, dark, 360px at Larger text), then build desktop, iOS and Android and verify there.
- [ ] Commit `docs: change history`.
