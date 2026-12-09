# 036 — Test plan

Three layers. Vitest runs in jsdom with no real canvas or WebView, so anything that encodes images or renders PDFs is checked in a real browser and on devices.

## 1. Automated (Vitest, CI)

| Area             | Cases                                                                                                                                                                       | Where                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Storage          | add, get, replace, delete; `listAttachmentIds` returns ids only; storage total                                                                                              | `DataProviderContract.test.ts`                                                         |
| Scoping          | two ledgers with identical names and files: nothing crosses ledgers; hash lookup scoped                                                                                     | same                                                                                   |
| Cascades         | delete transaction, delete by transfer id, bulk delete, delete ledger, demo reset, replacing restore remove the files; duplicate does not copy; merge keeps them            | same                                                                                   |
| Identity         | same date + payee + amount, different files → two attachments, no duplicate flag; same file twice → same hash found                                                         | same, `extractBillFields.test.ts`                                                      |
| Conversion logic | 25 MB limit rejects before reading; target size maths (long side 1600); PDF ≤ 500 KB kept; > 5 pages capped; corrupt file → clean error; WebP unsupported → JPEG            | `convertAttachment.test.ts` (canvas mocked)                                            |
| Backup           | zip has `backup.json`, `manifest.json`, `attachments/<id>.<ext>`; encrypted zip round trip; plain JSON backup still restores                                                | `backupUtils.test.ts`                                                                  |
| Restore skips    | file missing, renamed, in the wrong folder, transaction missing, hash mismatch → skipped and counted, rest restored                                                         | `backupUtils.test.ts`                                                                  |
| Sync and safety  | safety backup keeps attachments; restore or merge without attachments never deletes ones on the device                                                                      | `safetyBackup.test.ts`, `backupMerge.test.ts`                                          |
| Electron         | `.zip` accepted; `.sh`, `.bat`, traversal still rejected                                                                                                                    | Electron IPC tests                                                                     |
| Field extraction | table of text samples: Dutch `1.234,56`, US `1,234.56`, Indian `1,23,456.78`, ambiguous `1,234`, Total keywords per language, Chinese 合计, date orders, payee match vs new | `extractBillFields.test.ts`                                                            |
| UI               | clip button only when attached, has `aria-label`, opens viewer; viewer closes on X/Escape/outside; missing file message; attach/replace/remove with confirm                 | component tests                                                                        |
| Review screen    | ready vs needs-you rows, same-hash unticked, same date/payee/amount ticked with note, "Add N" saves ticked rows, undo removes them                                          | component tests                                                                        |
| API              | `has_attachment`; backup route; attachment endpoints (200/400/404/409); Postman run and coverage                                                                            | `api.test.ts`, `postmanRun.test.ts`, `postmanCoverage.test.ts`, `mcp/coverage.test.ts` |
| i18n, demo       | no missing keys or hard-coded English; demo has attachments with dates from `now`                                                                                           | `coverageGuard.test.ts`, `demoDataPlan.test.ts`                                        |

## 2. Real browser (preview pane, each PR)

- Attach a JPEG, a PNG, a small PDF, a large PDF: stored type and size shown are right; viewer shows each.
- 25.1 MB file refused with a clear message; 24.9 MB accepted.
- Backup with attachments → wipe → restore: files back. Delete one file from the zip → restore says "1 attachment not found".
- Screen-space audit at 360px Larger text, tablet, desktop, wide, both themes; contrast measured.
- Bundle: pdf.js and Tesseract load only when the viewer or scan opens (network tab); app build size vs baseline.

## 3. Devices (before promotion to `main`)

| Device                              | Checks                                                                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| iPhone (current iOS)                | photo from library (HEIC), file from Files/Drive, viewer, backup to Files and restore               |
| iOS 16 iPhone                       | WebP or JPEG fallback works; 25 MB photo and 25 MB PDF single; batch of 20; no crash or reload      |
| Android (current)                   | Drive/Dropbox in picker, viewer, backup and restore                                                 |
| Android 8 phone                     | 25 MB photo and PDF single; batch of 20; memory holds. If not, lower the phone limit and record it  |
| Desktop (Electron, Mac and Windows) | attach, viewer under `file://` with CSP, `.zip` backup save and restore, folder pick for batch scan |

Scanning (PRs C and D) adds: a crumpled receipt, a Dutch supermarket bill, a US restaurant bill, an Indian invoice, a Chinese receipt, an image-only PDF, a text PDF. Each lands in "Needs you" when unsure and never saves without review.
