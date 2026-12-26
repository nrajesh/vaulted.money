# 036 — Transaction attachments and bill scanning

> **Changed 26 December 2026:** photos are read with PP-OCRv6 models through `onnxruntime-web`, not tesseract.js. Mentions of Tesseract below describe the first version.

Source: user request (2026-12-09) plus the owner's notes, recorded in `documentation/BACKLOG.md` → Later. This plan replaces that backlog entry once work starts.

## Goal

1. Attach a bill (PDF or photo) to a transaction and view it from a clip icon.
2. Scan one bill or a whole batch into new transactions, with a review screen for anything unclear.
3. Keep attachments small, in backups and exports, and never let a missing file break anything.

All offline, on the device. Nothing leaves it.

## Decisions

| Topic         | Decision                                                                                                                                                                                                                                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Storage       | Copy of the file in IndexedDB (own table), never a link to a file elsewhere (links don't reopen on iPhone/Android).                                                                                                                                                                                                     |
| Format        | Photos → WebP, long side ≤ 1600px, quality ~0.7. PDFs kept as PDF when ≤ 500 KB; larger or scanned PDFs rendered to WebP pages (≤ 5 pages).                                                                                                                                                                             |
| Text reading  | `pdfjs-dist` for PDF text; `tesseract.js` for photos and image-only PDFs, worker and language data bundled (en, nl, es, zh, ta follow later), loaded only when scanning starts.                                                                                                                                         |
| Amounts       | Decimal separator taken from the document, not the ledger. Extend the parser in `src/utils/importUtils.ts` / `csvUtils.ts`; no second parser.                                                                                                                                                                           |
| Saving        | Never without review. Scan only prefills.                                                                                                                                                                                                                                                                               |
| Missing files | Skipped silently, counted in a quiet summary. The transaction is unaffected.                                                                                                                                                                                                                                            |
| Cloud links   | Out of scope in v1. The system file picker already reaches Drive/Dropbox/iCloud.                                                                                                                                                                                                                                        |
| Local API     | Every phase that touches what the API exposes (e.g. a `has_attachment` field on transactions, backup format) updates the API, its tests, Postman, OpenAPI and `API.md` in the same PR. The attachment endpoints are phase 5.                                                                                            |
| Identity      | Every attachment has its own UUID and a SHA-256 of the original file. Files are stored and zipped by that id, never by date/payee/amount, so two bills with the same date, payee and amount never collide. Same date + payee + amount is **not** a duplicate: only the same file hash (the same bill scanned twice) is. |
| Older devices | Oldest supported: Android 8 (API 26), iOS 16. Decode big images downscaled (`createImageBitmap` with resize, or step-down) so no full-size canvas is made (iOS canvas limit); one file at a time; free memory between files. Keep 25 MB if it holds on the oldest test devices, else lower it on phones only.           |
| Languages     | PDFs with text work in any language (no OCR). For photos, Tesseract "fast" data: Latin script (covers English, Dutch, Spanish, French, German and other Latin-alphabet languages) and Simplified + Traditional Chinese, bundled. Tamil later. Total keywords per language in the field extractor.                       |
| Help          | Info (i) tooltips on the clip icon, scan screen and duplicate note; a help-tour step and a user docs page on attaching, scanning, storage and backups.                                                                                                                                                                  |

## Phase 1 — Storage and data layer

- `src/lib/dexieDB.ts`: version 13, table `attachments: "id, transaction_id, ledger_id, created_at"`. Fields: `id`, `transaction_id`, `ledger_id`, `file_name`, `mime_type` (`image/webp` or `application/pdf`), `size_bytes`, `data` (Blob), `created_at`. Kept out of the transactions table so lists stay fast.
- `src/types/dataProvider.ts` + `LocalDataProvider`: `addAttachment`, `getAttachment`, `listAttachmentIds(transactionIds)` (for the clip icon, no blobs), `deleteAttachment`, `getAttachmentStorageTotal(ledgerId)`.
- Deleting a transaction or a ledger deletes its attachments in the same Dexie transaction. Duplicating a transaction does not copy the attachment.
- Tests in `src/providers/DataProviderContract.test.ts`, including two ledgers (scoping) and cascade deletes.

## Phase 2 — Converting files

- `src/utils/attachments/convertAttachment.ts`: image → canvas → WebP (`OffscreenCanvas` where available, `<canvas>` otherwise); HEIC from iPhone via the WebView's own decode (fallback: keep JPEG). PDF size check and page rendering through pdf.js.
- Reject files over 25 MB before converting; show the size after saving.
- Tests with fixture files: the output type, size limits, a corrupt file failing cleanly.

## Phase 3 — Clip icon and viewer

- Transaction table row and phone card: a clip button only when the transaction has an attachment (`useAttachmentIds` query, one call per visible page). `<button>` with `aria-label`, `.touch-target`, `gap-1` from neighbours.
- `AttachmentViewerDialog`: image `<img>` or PDF in pdf.js canvas pages (never an `<iframe>` of a blob: Electron's CSP and iOS). Closes on X, outside click, Escape. 44px close button. Scrolls on a 360px phone at Larger text.
- In the transaction dialog: "Attach file" / "Replace" / "Remove" (with confirm).
- Settings → Data: total space used by attachments.
- Translations in all five languages; demo data gets a few attachments (made-up payees, dates from `now`).

## Phase 4 — Scanning

- `src/utils/billScan/extractBillFields.ts`: text → `{ date, amount, payee, confidence per field }`.
  - Amount: prefer a line labelled Total / Totaal / Gesamt / Total a pagar / 合计 / மொத்தம்; otherwise the largest money figure. Separator rules: the last `.` or `,` followed by exactly two digits is the decimal; `1.234,56` and `1,234.56` → 1234.56; `1,234` or `1.234` is ambiguous and flagged.
  - Date: several formats; `03/04` settled by the ledger's date order, else flagged. Built with `new Date(y, m, d, 12)`.
  - Payee: first prominent line, fuzzy-matched to existing payees; a new name is flagged.
  - Table-driven tests with fixed text samples (Dutch, US, Indian formats).
- Single scan: "Scan bill" in the add-transaction menu → pick a file → prefilled dialog, attachment already attached.
- Batch scan: "Scan bills" → pick several files (desktop: also a folder) → background queue with progress (one Tesseract worker, cancellable) → review screen:
  - Ready rows (all fields confident), editable inline.
  - "Needs you" rows: the bill beside the empty or doubtful fields.
  - Same bill scanned twice (same file hash as an existing attachment): marked and unticked. Same date + payee + amount with a different file: a gentle note only, ticked, because repeat purchases are real.
  - Account picked once at the top (currency follows it). "Add N transactions" saves the ticked rows with their attachments in one go, recorded in Change history so it can be undone.
- Reuse the import review screen's patterns (`014-import-progress-modal`) where they fit.

## Phase 5 — Backups, export, import, bulk actions

- Backup: a zip (`fflate`, small and fast) holding the current JSON plus `attachments/<id>.<ext>` and a manifest mapping ids to transactions. Encrypted backups encrypt the whole zip. Plain JSON backups still restore (no attachments). Bump `SYNC_SCHEMA_VERSION`.
- Restore: attachments whose file or transaction is missing, renamed or misplaced are skipped; summary "N attachments not found". Tests cover each case.
- CSV export: an `attachment` file-name column, plus an optional zip of the files. CSV import: reattaches when the zip is given, matching by file name; otherwise ignores the column.
- Bulk (optional): selection bar → "Download attachments" (zip, files named `date_payee_amount_<short id>` so equal names never overwrite) and "Attach files" (paired by scanned date + amount, the rest paired by hand on the review screen).
- Local API (optional): `GET/POST/DELETE /ledgers/{id}/transactions/{id}/attachment`, with the full checklist (tests, Postman, `API.md`, OpenAPI, MCP summary).

## Phase 6 — Reviews and checks

- Impeccable design review of the attachment viewer, scan review screen and clip icon; act on its feedback (install it first; it isn't in this repo's skills yet).
- Screen-space audit: 360px phone at Larger text, tablet, desktop, wide; both themes; 4.5:1 text and 3:1 outline contrast.
- Real devices: iPhone (camera photo, HEIC, Files from Drive), Android (Drive/Dropbox in the picker), desktop folder pick.
- Oldest devices: an Android 8 phone and an iOS 16 iPhone with a 25 MB photo and a 25 MB PDF, single and a batch of 20.
- Docs: help (i) text, help tour and user docs updated; API changes in sync with Postman, OpenAPI and `API.md`.
- Bundle size: Tesseract and pdf.js are loaded only when needed; check the app build size before and after.
- `pnpm lint`, `format:check`, `tsc --noEmit`, `test:coverage`, `build`, `build:app`, `audit`.

## Shipping order

1. Phases 1–3 (attach and view): answers the user's request on its own.
2. Phase 5 backup/restore part (must ship with 1–3, or attachments would be lost on restore).
3. Phase 4 (scanning, single then batch).
4. Rest of phase 5 (CSV, bulk, API).

Each step is its own PR into `pre-prod`, with phase 6 checks before each merge.

## Risks

- Photo reading of crumpled receipts will be weak; the review screen carries that.
- Storage growth: shown in Settings; IndexedDB quota on iOS can be tight, so ask for persistent storage and warn near the limit.
- Tesseract language data adds megabytes (Latin + Chinese fast data, roughly 10–15 MB): check the app download size and store limits; load it only when scanning.
