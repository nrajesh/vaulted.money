# 036 — Tasks

Breakdown of `plan.md` in its shipping order. Each PR goes into `pre-prod` from its own branch. Nothing is promoted to `main` until PR A and PR B are both in `pre-prod` (attachments without backup support would be lost on restore).

## Done list for every PR

- [ ] `pnpm lint`, `pnpm format:check`, `tsc --noEmit`, `pnpm test:coverage`, `pnpm build`, `pnpm build:app`, `pnpm audit --prod --audit-level=moderate` pass.
- [ ] Anything the Local API exposes changed → route, `src/api/api.test.ts`, Postman collection (with assertions), OpenAPI, `documentation/API.md`, MCP summary, all in the same PR.
- [ ] Help (i) text, help tour and user docs updated for what the PR adds.
- [ ] All new text in five languages (`src/i18n/areas/`), no hard-coded English.
- [ ] Demo data has a scenario for the new feature, asserted in a test.
- [ ] Screen-space audit: 360px phone at Larger text, tablet, desktop, wide; both themes; 4.5:1 text, 3:1 outlines, 44/48px targets.
- [ ] Impeccable design review done and acted on (install it first).
- [ ] Desktop, iOS and Android builds checked, not only the website.
- [ ] Codex review read and handled under the rules in `documentation/CLAUDE.md`.

## Before PR A — checks that change the build

- [x] T0.1 iOS 16 WebView: does `canvas.toBlob("image/webp")` return WebP? If not, fall back to JPEG (quality 0.75) and keep `mime_type` open to `image/jpeg`. Test the output type, never assume it.
- [x] T0.2 pdf.js: pick the build that runs on iOS 16 Safari and Android 8 Chrome (legacy build if needed); load the worker through a Vite import so it works under Electron `file://`; check the build-time CSP allows the worker and `blob:` images.
- [x] T0.3 Blob round trip in `fake-indexeddb` (used by the contract tests). If Blobs don't survive, store `ArrayBuffer` and wrap on read.
- [x] T0.4 Camera: iOS offers "Take Photo" for any `image/*` file input, and without a camera reason in `Info.plist` choosing it crashes the app. So PR A adds `NSCameraUsageDescription` (five languages). The OS asks only when someone picks Take Photo; nothing new is collected. Android shows the picker without a camera permission.
- [ ] T0.5 Record app build size (`pnpm build:app`) as the baseline.

## PR A — Phases 1–3: attach and view

### Storage (phase 1)

- [x] A1 `dexieDB.ts` version 13: table `attachments: "id, transaction_id, ledger_id, sha256, created_at"` (details) and `attachment_files: "id"` (bytes, same id), so lists, totals and restores never read file data. Fields `id` (UUID), `transaction_id`, `ledger_id`, `file_name`, `mime_type` (`image/webp`, `image/jpeg`, `application/pdf`), `size_bytes`, `original_size_bytes`, `sha256` (of the original file), `data`, `created_at`. The hash index is added now so scanning needs no second migration.
- [x] A2 `DataProvider` + `LocalDataProvider`: `addAttachment`, `replaceAttachment`, `getAttachment`, `listAttachmentIds(transactionIds)` (no blobs), `findAttachmentByHash(ledgerId, sha256)`, `deleteAttachment`, `getAttachmentStorageTotal(ledgerId)`. One attachment per transaction in v1.
- [x] A3 Cascades, each in the same Dexie transaction: `deleteTransaction`, `deleteTransactionByTransferId`, bulk delete, `deleteLedger`, demo-data reset, restore that replaces a ledger. Duplicate does not copy the attachment. Merges move transactions, so attachments stay with them.
- [ ] A4 Undo in Change history: undoing a delete brings the transaction back without its file (the file is gone). The undo entry says so; no silent loss of anything else.
- [x] A5 Contract tests: two ledgers with the same names (scoping), every cascade in A3, hash lookup scoped to the ledger.
- [x] A6 Local API: list and get return `has_attachment` (read-only); delete summaries say the bill goes too (deletes still answer 204, no count). Full API checklist, MCP `find_transactions` included.

### Converting (phase 2)

- [x] A7 `src/utils/attachments/convertAttachment.ts`: reject over 25 MB before reading; hash the original (SHA-256, `crypto.subtle`); decode downscaled (`createImageBitmap` with resize, else step-down) so no full-size canvas is made; long side ≤ 1600px; WebP ~0.7 or JPEG fallback (T0.1). HEIC: decode through the WebView, else keep the JPEG the picker hands over, else a clear "can't read this file" error.
- [x] A8 PDFs: ≤ 500 KB kept as PDF; larger ones rendered to WebP pages (≤ 5 pages) through pdf.js, stacked into one image. One file at a time; release bitmaps and canvases after each.
- [x] A9 Tests: size rules and limits, output type, corrupt file fails cleanly, hash is stable (pure logic in Vitest; real encoding in the browser checks of the test plan).

### Clip icon and viewer (phase 3)

- [x] A10 `useAttachmentIds(visibleTransactionIds)`: one query per visible page, invalidated on add/replace/delete.
- [x] A11 Clip `<button>` on the table row and phone card only when there is an attachment: `aria-label`, `.touch-target`, `gap-1` from neighbours, info (i) tooltip text.
- [x] A12 `AttachmentViewerDialog`: `<img>` for images, pdf.js canvas pages for PDFs (no `<iframe>`), "Download" button, 44px close, Escape and outside click close, scrolls at 360px Larger text. A missing or unreadable file shows a quiet "file not available" message.
- [x] A13 Transaction dialog: "Attach file", "Replace", "Remove" (with confirm); shows name and size after saving.
- [x] A14 Settings → Data: space used by attachments for this ledger; ask for persistent storage (`navigator.storage.persist`) on first attach; warn near the quota.
- [x] A15 Five languages; help (i) beside the Bill field and on the storage line; a help-drawer card on Transactions (the app has no help tour) and a guide section; user docs page on attaching and storage.
- [x] A16 Demo data: a few transactions with generated attachments (made-up payees, dates from `now`), asserted in `demoDataPlan.test.ts`.

## PR B — Phase 5 backup and restore

- [x] B1 Backup becomes a zip (`fflate`) when there are bills: `backup.json` (current format), `attachments/<id>.<ext>`, `manifest.json` (details plus a hash of the stored bytes). Without bills it stays JSON. `SYNC_SCHEMA_VERSION` 8 → 9 in PR B2, where sync starts carrying bills.
- [x] B2 Encrypted backups encrypt the whole zip with the existing scheme, carried as base64 text, so `.lock` files and scheduled backups stay text.
- [x] B3 Restore reads zip or plain JSON (old backups restore without attachments). Skipped silently and counted ("N attachments not found"): file missing, renamed, wrong place, transaction missing, hash mismatch.
- [x] B4 (manual export, import, scheduled backups; sync carries bills (PR B2); safety copies keep the bills of transactions that come back) Every user of the backup format checked: `BackupManager`, `useBackupImport`, `safetyBackup` / `SafetyBackups` / `safetyCompare`, `backupMerge`, `continuitySync`, `transferSync`, `DataManagementPage`, the backups API route. Default: safety backups include attachments; sync carries them only if the owner agrees (see open question). A restore or merge without attachments never deletes ones already on the device for transactions that survive.
- [x] B5 Electron: not needed. Scheduled backups stay `.lock` text; the manual `.zip` export is a normal download.
- [x] B6 Local API backups: documented JSON-only mode (no bills); restoring keeps bills of returning transactions.
- [x] B7 Docs: user docs on backups with attachments; `API.md`.

## PR C — Phase 4: single scan

- [x] C1 Add `pdfjs-dist` text extraction and `tesseract.js` (worker + fast data for Latin and Simplified/Traditional Chinese bundled, loaded only on scan). Check the app build size against T0.5.
- [x] C2 `src/utils/billScan/extractBillFields.ts`: amount (Total keywords per language, separator taken from the document, ambiguous `1,234` flagged), date (ledger date order breaks ties, `new Date(y, m, d, 12)`), payee (fuzzy match to existing payees, new name flagged), confidence per field. Amount parsing extends the existing parser, no second one.
- [x] C3 Table-driven tests: Dutch, US, Indian, Spanish, German, Chinese samples.
- [x] C4 "Scan bill" in the add menu → prefilled dialog with the file attached. Never saves on its own.
- [x] C5 Same-hash check: "this bill is already attached to …" note. Same date + payee + amount is not flagged.

## PR D — Phase 4: batch scan

- [x] D1 "Scan bills": several files (desktop: a folder too); one Tesseract worker, cancellable, progress.
- [x] D2 (a category is also picked once at the top; "Paid from" defaults to the account most used for spending) Review screen: ready rows (editable), "Needs you" rows beside the bill, same-hash rows unticked, same date + payee + amount only a note (ticked). Account picked once at the top.
- [x] D3 "Add N transactions" saves in one go with attachments, one Change history entry that undoes it.
- [ ] D4 Old devices: batch of 20 on Android 8 and iOS 16 (see test plan).

## PR E — Rest of phase 5

- [ ] E1 CSV export: `attachment` column + optional zip; CSV import reattaches by file name when the zip is given.
- [ ] E2 Bulk: "Download attachments" (names `date_payee_amount_<short id>`), "Attach files" paired by date + amount, the rest by hand.
- [ ] E3 Local API `GET/POST/DELETE /ledgers/{id}/transactions/{id}/attachment`, full checklist.
- [ ] E4 Remove the plan's entry from `documentation/BACKLOG.md` → Later.

## Open questions for the owner

1. Sync between devices: carry attachments too (bigger sync file), or leave them on the device they were added on for now?
2. PR A and PR B as two PRs held back from `main` until both land (proposed), or one PR?

Answered 2026-12-09: two PRs, not promoted until both are in. Corrected 2026-12-10: the owner wants sync to carry bills (partners sharing a ledger see the same bills); done in PR B2, stacked on B, held with A and B. `SYNC_SCHEMA_VERSION` 8 → 9 there, so an older partner app stops instead of dropping bills.

## Owner rule (2026-12-09)

A bill's amount never has to match its transaction (group lunch, part payment, team event). Attaching, dropping or replacing a file never compares amounts, warns or blocks. Only scanning (PR C/D) reads an amount, and then only to prefill a new transaction.
