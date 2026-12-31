# Watch apps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apple Watch and Wear OS apps that record purchases and show balances without the phone.

**Architecture:** The phone's web code builds a snapshot and applies watch entries (all money rules in TypeScript, through `DataProvider`). A small in-repo Capacitor plugin moves both between phone and watch and holds them while the web view is closed. Each watch app is native, with its logic in a testable library fed by the shared fixtures in `watch/fixtures/`.

**Tech Stack:** TypeScript, Vitest, Dexie; SwiftUI, WidgetKit, WatchConnectivity; Kotlin, Compose for Wear OS, Tiles, Wear Data Layer.

**Spec:** `docs/superpowers/specs/2026-12-25-watch-apps-design.md`

**Stages:** A (hide accounts) ships alone. B and C ship together (Apple Watch). D (Wear OS) follows. Each stage is its own branch and PR into `pre-prod`.

## Global Constraints

- Read `documentation/CLAUDE.md`, `documentation/IOS_RULES.md` and `documentation/ANDROID_RULES.md` first.
- Data only through `DataProvider`; new methods get a case in `src/providers/DataProviderContract.test.ts` with two ledgers holding identical names.
- No server or network use; watch and phone talk only to each other. "Use on watch" is off by default.
- Hidden accounts never reach the watch.
- 90 days of past transactions, 60 days of upcoming items.
- Dark: `--brand-accent` with dark text. Light: `--brand-accent-text` with white text.
- Every user-visible string in all five languages; voice reading is English only.
- Amounts hidden when the wrist is down and on a locked watch.
- Before each PR: `pnpm validate`, `pnpm format:check`, `pnpm test:coverage`, `pnpm build`, `pnpm audit --prod --audit-level=moderate`.
- Every task: write the failing test, see it fail, implement, see it pass, commit.

## Review Focus

- The same entry delivered twice, or again after a crash mid-save: one transaction. (B2)
- Account deleted or renamed while an entry waits: follows the rename, or goes to "Needs an account". (B2)
- Watch and phone in different time zones: the purchase keeps the watch's calendar day. (B2)
- "Twelve fifty", "12,50", "1250": read correctly or asked, never guessed. (C4)
- Snapshot published while entries are unacknowledged: balance counts each once. (C2)

## Stage A: hide accounts (on the phone, desktop and web)

### A1: Data
**Files:** `src/types/dataProvider.ts`, `src/providers/LocalDataProvider.ts`, `src/utils/accountUtils.ts`, contract test.
**Produces:** `Account.hidden?: boolean`, `Account.sort_order?: number`; `AccountDetailsChanges.hidden?: boolean`; `reorderAccounts(ledgerId: string, vendorIds: string[]): Promise<void>`; `compareAccounts(a, b)` over `{ type?, sort_order?, name }` (type, then order, then name).
**Tests:** hide and unhide persist; reorder persists; another ledger unchanged; a foreign id throws and changes nothing; old accounts with neither field sort by name.

### A2: Local API
**Files:** `src/api/routes/accounts.ts`, `src/api/api.test.ts`, Postman collection, `documentation/API.md`, `mcp/`.
**Produces:** `hidden` and `sort_order` in account responses; `hidden` in PATCH; `PUT /ledgers/:ledgerId/accounts/order` with `{ accountIds: string[] }`.
**Tests:** 200, 400 (duplicate id), 404 (foreign id); `postmanCoverage`, `postmanRun` and `mcp/coverage` pass.

### A3: Accounts screen
**Files:** `src/pages/Accounts.tsx`, a new area file in `src/i18n/areas/`, `src/pages/Accounts.test.tsx`.
Follow the agreed design in `documentation/BACKLOG.md` ("Hide accounts"): toggle, "Visible balance" or "Total balance", "2 hidden", eye-off mark with the word "Hidden", card menu and swipe.
**Tests:** hidden rows and their money leave the visible figure and return with the toggle; search, reports and net worth totals unchanged.

### A4: Manual order
**Files:** `src/pages/Accounts.tsx`, the account picker in the transaction dialog, tests.
Move up and down in the menu, a 44px drag handle (`@dnd-kit`), and keyboard with announcements. Pickers list shown accounts first, in this order.
**Tests:** menu and keyboard give the same saved order; picker order follows.

### A5: Carry it everywhere
**Files:** `src/utils/backupUtils.ts`, account CSV export and import, `src/utils/demoDataPlan.ts`, user guide, docs site.
**Tests:** backup and CSV round trips keep both fields; old files import; the demo has one hidden dormant account.

## Stage B: phone side of the watch

### B1: Snapshot
**Files:** Create `src/watch/types.ts`, `src/watch/snapshot.ts`, `src/watch/snapshot.test.ts`, `watch/fixtures/snapshot.json`.
**Produces:**
- `WatchSnapshot { version: 1; takenAt; ledgerId; currency; rates; language; theme: "light"|"dark"; dateFormat; accounts; categories; payees; transactions; upcoming; budget: { budgeted; spent } }`
- `WatchEntry { id; ledgerId; accountId; amount; currency; date: "YYYY-MM-DD"; payee; categoryId?; subCategoryId?; createdAt }` (negative amount is money out)
- `buildWatchSnapshot(provider: DataProvider, ledgerId: string, settings: WatchSettings, now: Date): Promise<WatchSnapshot>`

**Tests:** no hidden account or its rows anywhere; one ledger only; day 90 in, day 91 out; day 60 in, day 61 out; no API keys or notes; the fixture matches the output.

### B2: Applying entries
**Files:** `src/lib/dexieDB.ts` (version 14, `watch_entries: "id, status"`), `DataProvider`, `LocalDataProvider`, `src/utils/backupUtils.ts`, "Needs an account" list on Transactions, tests.
**Produces:** `applyWatchEntry(entry: WatchEntry): Promise<"saved"|"duplicate"|"needs_account">` in one Dexie transaction; `getUnassignedWatchEntries()`, `assignWatchEntry(id, accountId)`, `discardWatchEntry(id)`.
**Tests:** second apply returns "duplicate"; renamed account saved under its new name; deleted account or ledger returns "needs_account" and stays out of balances; date saved with `toStoredDate` of the given day under `TZ=Pacific/Auckland` and `TZ=America/Los_Angeles`; waiting entries survive backup and restore.

### B3: Bridge and setting
**Files:** Create `src/lib/nativeWatch.ts`, `src/watch/useWatchSync.ts`; Settings card.
**Produces:** plugin `VaultedWatch`: `status()`, `publish({ snapshot })`, `pending(): { entries }`, `ack({ ids })`, `wipe()`.
**Tests (fake plugin):** nothing sent while off; publishes on open, background and data change; applies pending then acks only saved, duplicate or parked ones; nothing applied while locked; turning off with entries waiting asks first; restore, reset and ledger delete wipe or replace; "3 added from your watch" shown.

## Stage C: Apple Watch

Logic lives in a Swift package `ios/VaultedWatchKit` (tests: `swift test --package-path ios/VaultedWatchKit`). Screens live in a new watch target in `ios/App/App.xcodeproj`.

### C1: Plugin and empty app
**Files:** `ios/App/App/VaultedWatchPlugin.swift`, watch target, app icon from `assets/`, `documentation/IOS_RULES.md`.
**Consumes:** B3 method names. **Produces:** Codable `WatchSnapshot` and `WatchEntry` matching B1.
**Tests:** `snapshot.json` decodes. Check: simulator pair receives a snapshot; an entry sent while the phone app is closed is returned by `pending()` later.

### C2: Balances and queue
**Produces:** `EntryQueue.add/remove/ack`, `balance(accountId, snapshot, queue) -> Decimal`. Screens: Home, Balances, account detail; theme; "as of"; amounts hidden when dimmed.
**Tests:** queue survives reload; a waiting entry counts once, and not at all once acknowledged.

### C3: Add by taps
Amount, payee, account, check, Save, Undo.
**Produces:** `Draft { amount?, payee?, accountId?, categoryId?, subCategoryId?, date }`, `entry(from: Draft, snapshot) throws -> WatchEntry`.
**Tests:** missing amount or account throws; category comes from the payee's last one; output matches B1's shape.

### C4: Voice
**Files:** `watch/fixtures/voice-phrases.json`, reader in the package.
**Produces:** `read(_ phrase: String, snapshot, today) -> Draft`; absent fields stay nil and are asked for.
**Tests:** every fixture row, at least: "12 euros lunch cash" → 12, Lunch, Cash; "twelve fifty at the bakery yesterday" → 12.50, bakery, yesterday; "lunch" → no amount; two amounts → no amount; "got 50 from Sam" → money in.

### C5: Search
**Produces:** `search(_ text, snapshot, queue, today) -> (totalsByCurrency, matches)`.
**Tests:** payee, category, today, this week, this month, last month; label "last 90 days".

### C6: Widgets
Quick add, money rings, balance graph, coming week, as Smart Stack widgets and complications; taps open the app's check screen.
**Files:** widget extension target, `watch/fixtures/widgets.json`.
**Produces:** `usualPurchases`, `rings`, `balanceSeries`, `week`.
**Tests:** top three repeats; no budgets or bills gives "None"; over budget flagged; credit limits excluded; seven days from today; currencies converted with `rates`; age shown after one day.

### C7: Ship
Watch screenshots, privacy policy, `documentation/DATA_FLOWS.md`, store listing, user guide. Test on a real watch with the phone off, then on. Build the watch target in the release workflow.

## Stage D: Wear OS

### D1: Plugin and app
**Files:** `VaultedWatchPlugin.java`, register in `MainActivity.java`; new Gradle modules `android/wear` (screens) and `android/watchkit` (Kotlin logic); same application id and signing key as the phone.
**Tests:** `./gradlew :watchkit:test` decodes `snapshot.json`; the C1 device check on emulators.

### D2: Screens, voice and search
Repeat C2 to C5 in Kotlin against the same fixtures and test cases.

### D3: Tiles, complications and ship
Repeat C6 and C7; add the Wear OS form factor in Play Console.
