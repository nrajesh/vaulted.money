# Backlog

Work agreed for later releases. Move an item into a spec under `specs/` when it starts.

## After 2.6.0

- **Recurring transfers across currencies.** `addScheduledTransaction` and `updateScheduledTransaction` in `TransactionsContext.tsx` give the other leg `-amount` in the source currency, with no conversion, so a recurring EUR to USD transfer posts the wrong figure and currency. The recurring form needs a receiving amount (as the transaction dialog has), and the destination leg its own account's currency. Related to the one-off fix in #551, which does not repair transfers saved before it.
- **Repair cross-currency transfers saved before #551.** Receiving legs saved with the same sign, or the sending account's currency, stay wrong. Offer a check that lists such pairs (opposite-sign rule, currency differs from the account's) for the user to confirm.
- **Sync now button for laptops and browsers.** Put it in the header's "More actions" menu with its own icon (not the circular arrow that Reset uses), showing when it last synced. Phones already pull down to sync.
- **Show balance / Hide balance.** The Transactions button should read "Hide balance" while the Balance column is on.
- **Pager stays put.** On Transactions (and other paged tables) First, Previous, Next and Last move when a page has fewer rows. Keep the table at a steady height, or pin the pager, so it stays in one place on every page.
- **Linked transfers still say "No payee".** Two transactions linked as a transfer show the link icon in the list, but opening one in Edit transaction shows Payee as "Choose" (nothing set). A transfer has no payee, so the edit form should show the other account (for example "Transfer to Rajesh NRO") or hide the Payee row, and saving must not demand one. Check the list card too, which says "No payee" above a TRANSFER tag. Found on iPhone, 2.6.0.
- **Videos show the old menus.** The sync demo (one ledger, two devices, 0:03 of the laptop shot) shows the sidebar from before 2.6.0: Your data, Backup, Language and Currencies are listed, and "Support the project" is not "Support". Not worth re-rendering alone, because each film adds tens of MB to the public history. At the next planned video refresh, capture without the sidebar in frame (crop to the page, or collapse the menu) so menu changes never date the films. The showreel scenes do not use the old Backup page.

## 2.5.1

Agreed with the owner on 15 December 2026.

### Bug reports and feedback by email

GitHub issues are too technical for most people. In the app, "Report a bug" and "Send feedback" (`src/utils/feedbackLinks.ts`) open the person's own mail app with a filled-in email instead of a new GitHub issue: subject "[Vaulted Money x.y.z] Bug report" (or "Feedback"), plus the screen, platform (user agent) and time the diagnostics helper already gathers. The release version, build number, OS, device (Android) and browser are now gathered by `src/utils/environmentInfo.ts` and fill the GitHub bug template and the copied diagnostics; the email route is still to do. Nothing is sent until they press Send.

- Send to a separate alias (for example `feedback@imaginest.nl`, an alias of the iCloud mailbox), so it can be filtered or replaced without touching apps@. The owner sets up the alias.
- Build the address when the button is pressed, never as plain text in the page, so address-collecting bots cannot read it. No web form.
- Keep a small "or report it on GitHub" link for technical people. Security reports keep their own route and are never posted publicly.
- Test the mail link in a browser, the desktop app (Electron already allows `mailto:` in `electron/navigationGuard.ts`), iPhone and Android.
- Same address on the website, the docs site and the store listings; new text in all five languages.

### Release guard on pre-prod to main

The website (homepage, /privacy, docs and marketing pages) and the browser app under /ledgers are one site, deployed from `main` on every merge. The rule: website-only changes may reach `main` at any time; app changes reach `main` only as a release, promoted together with the store submission (the browser app does not wait for store review). Add a CI check on pull requests into `main` that lists files changed since the last release tag outside the website-only paths, and fails unless the pull request is marked as a release (a label or a "Release x.y.z" title).

### Build guide points at the latest release

The README and the docs site build guide tell people to build from the latest release tag (`git clone --branch vX.Y.Z`, or the GitHub "Latest release" page), not from `main`, so code builds match the stores and the browser app. Moving the repository to an Imaginest organisation is a separate, optional step: a transfer (not a mirror) keeps history, stars and old links working.

## 2.1

### Larger Text that meets Apple's bar

The app ignores the iPhone's text-size setting, and its own "Larger" setting stops at 125%. Apple's Larger Text accessibility label needs text to grow to 200%. Follow the system text size (Dynamic Type) and allow up to 200%, check every screen on a 360px phone, then declare Larger Text in App Store Connect → App Accessibility.

### Other accessibility labels

- **Voice Control:** test every common task by voice, then declare it.
- **Differentiate Without Color Alone:** the calendar marks money in and out by colour only. Add a sign or icon, then declare it.

### Exports on iPhone and Android: say where the file went

`saveFile` (`src/utils/backupUtils.ts`) writes exports to the app's own Documents folder and says "Saved to Documents", which people read as iCloud Drive › Documents. On iPhone the file is in Files › On My iPhone › Vaulted Money. Open the share sheet after saving (Capacitor Share) so people can choose iCloud, Mail and so on, and translate the message (it is hard-coded English).

### Android: shrink and optimise the release build (R8)

Play Console rates the 2.0.0 bundle's DEX optimisation "Low" and obfuscation 1%, because `android/app/build.gradle` has `minifyEnabled false`. `documentation/ANDROID_RULES.md` asks for R8 on release builds. Turn on `minifyEnabled` and `shrinkResources` with `proguard-android-optimize.txt`, add keep rules for the Capacitor bridge and every plugin, upload the R8 mapping file with each bundle, and test every plugin on a real device in the release build before shipping. Left off for 2.0.0 so the first Play build is the one already tested.

### Desktop: a "Check for updates" button

The desktop app is sold on Polar with no automatic updates, because a background check would have to phone home. Add a **Check for updates** button on the desktop app only (Electron). It should do nothing until someone clicks it, then open the Polar customer portal (https://polar.sh/imaginest/portal) in the browser, where buyers download new versions with the email they bought with. No background check, no version lookup and no data sent. Phones need nothing: the app stores update them, and the website is always current. Show the installed version next to the button, and translate the text into all five languages.

### Mac App Store

Try selling the desktop app on the Mac App Store, alongside or instead of Polar.

1. **Quick first step, no new build:** in App Store Connect, tick Vaulted Money under **iOS Apps on Mac Availability**. The iPhone app then appears on the Mac App Store for Apple-chip Macs (M1 and newer) at the same price. Do it only after iOS 2.0.0 (or the current version) has been approved, and try it first through TestFlight on an Apple-chip Mac. It runs like a phone app in a window: gestures, vibration and the bottom tab bar fit a Mac poorly, and Intel Macs are left out. It can be switched off again.
2. **Later, if it sells:** a native Mac build for the Mac App Store (sandboxing, its own review), alongside the Polar desktop app.

3. Build a Mac App Store version of the Electron app (`mas` target) with the App Sandbox on.
4. Check which desktop features survive the sandbox and adjust or drop the rest for that version:
   - the Local API (`electron/apiServer.ts`), which listens on localhost for scripts;
   - connecting outside AI apps (MCP, `mcp/`), which reach the app through that API;
   - cross-device sync to any folder the person picks (needs security-scoped bookmarks);
   - local AI models on the same Mac (network client entitlement).
5. Decide on pricing: a separate €9.99 Mac app, or one purchase for iPhone, iPad and Mac (universal purchase, same bundle ID).
6. Submit. If Apple approves it, decide whether Polar stays for Windows and Linux only.

Why it was not done for 2.0: the sandbox work, Apple's 15–30% fee against Polar's ~5%, and Polar covering Windows and Linux too.

## Inline editing in tables

Reuse `src/components/EditButton.tsx` (the ledger card pencil) on transaction and other list rows or cells: show it on hover, keyboard focus or a light press. Hover must never be the only route on touch or keyboard.

## Imported dates

- CSV import stores a date at local midnight, so the Local API can report it a day earlier east of UTC. Store noon, as other writes do.
- Dates imported on the Transactions screen before this fix may have day and month swapped (days 1 to 12). There is no automatic repair; re-import the file.

## Account currency lookup

`getAccountCurrency` searches an account's remarks for its name, so it nearly always answers `USD`. CSV import now resolves the currency through the payee record; fix the method and its other callers.

## Import follow-ups (review of the import changes)

- Report records skipped because their ledger is not in the file.
- Show progress during a backup import and block a second run.

## Change history follow-ups (review of the change history)

- A categorize write that fails partway also saves a second, empty "Failed" run.
- Undo: show an error if it fails, disable the buttons while it runs, and write large runs in bulk.
- Link "Open safety copies" to the copy made before the run (`safety_backup_id` is never filled in).
- Record linked transfers under the pairs' ledger if the ledger changed while the review window was open.
- Stop Retry from starting a second Categorize Missing while one runs.
- Move the `SafetyCompareDialog` import in `SafetyBackups.tsx` up with the others.

## UX and accessibility review (2026-12-03)

A quick pass over all 23 in-app screens at desktop width and at 360px with Larger text, against Vercel's Web Interface Guidelines. No page scrolls sideways at Larger text. One clickable `div` was found (item 9). Title Case for headings, from those guidelines, is not adopted: the app uses sentence case on purpose. Ordered by value:

1. **Landmarks and skipping.** Every in-app page has a `<main>` inside a `<main>`: the one in `Layout.tsx` sits inside `SidebarInset` (`ui/sidebar.tsx`), which is also a `<main>`. The pages add none. Make `SidebarInset` a `div` (or give it `asChild`) so one landmark is left. There is no "Skip to main content" link; add one first in the tab order.
2. **Page titles.** `document.title` is the same on every screen. Set it per route ("Transactions – Vaulted Money"); it also helps the Windows and Mac window lists and history.
3. **Headings.** No `<h1>` on Accounts, Categories, Payees and both Reports pages. Heading levels skip on Overview, Budgets, Currencies, Your data (twice), Backup, Support and Acknowledgments.
4. **Fields with only a placeholder.** The filter box on Transactions, the search boxes on Accounts, Categories, Payees and Budgets, nine inputs on Currencies, and the field and text area on Language have no label. Give each an `aria-label`.
5. **Repeated button names.** A screen reader hears the same name many times: "Delete Ledger" on every ledger, "Remove currency" ×9, "Edit/Delete budget" ×4, "Select card" ×10, "Open menu" ×10, "Go to Scheduled Transaction" ×20, "Unlink Transfer" ×8, "Show license text" ×86. Add the item name. One button on Spending insights has no name at all.
6. **Small tap targets.** Many controls under 24px: Upcoming bills (47), Transactions (17), Accounts, Categories, Payees and Budgets (9 to 13 each). Raise to 24px at least, 44px on phones where the row allows.
7. **Code rules.** 25 uses of `transition-all` (list the properties); 8 `outline-none` (check each has a focus replacement: popover, command, combobox, multi-select); no `touch-action: manipulation` outside the swipe cards; `toLocaleDateString()` without the app language in 4 places and `toFixed(2)` in `TransactionDetailPane.tsx` (use the shared date and money formatters); no warning before leaving a form with unsaved changes.
8. **Look and feel.** Check the gradient page titles for contrast in dark mode (they look faint on Transactions). The filter chips row clips at phone width ("Account:" is cut off): let it wrap. Three small clips at Larger text on 360px: a card on Spending insights, a link on Detailed reports, a label on Acknowledgments.
9. **Clickable `div`.** The account name in `Accounts.tsx` (the name cell, around line 56) is a `<div onClick>`: keyboard and screen-reader users cannot open it. Make it a `<button>`, as the other table cells are (see Accessibility in `documentation/CLAUDE.md`).

## Later

- **Two-finger drag to select:** on iPhone, a two-finger drag down a list selects several rows at once, as in Mail and Files. Consider it for the transaction and management lists. (Card swipe and long press shipped in 2.1.)
- **Gesture follow-ups:** check card swipes, the long-press haptic tap and the iOS back swipe on a real iPhone and Android phone, which the 2.1 checks could only emulate.
- **Search in other languages:** plain-English search only understands English phrases. Extend `src/utils/searchParser.ts` to the other app languages.
- **EU trader address:** switch the App Store and Google Play trader address from the home address to the Zeist postbox, using the KvK extract as proof (a change goes back to review, so do it between releases).
- **Light-mode control outlines below 3:1 (found 2026-12-12 in the attachments review):** outlined buttons and inputs measure about 1.2:1 against the page in light mode on every screen. Darken the light-mode `--input` (keep `--border` for cards) and recheck 3:1 everywhere.
- Demo data has no sample run for suggested schedules or budgets in Change history.
- **Shortcuts: add a transaction when a card is tapped to pay (owner idea, 2026-12-21).** On iPhone, a Shortcuts personal automation with the "Transaction" trigger runs when a Wallet card pays and hands over the merchant, amount and card name. Goal: that run adds a transaction to Vaulted Money without opening the app by hand. Everything stays on the device.
  - **Linking a card to an account (agreed).** The shortcut only knows the card's name as Wallet shows it (for example "Visa ••1234"), not our account. Proposal: a "Wallet card" field in the account's settings, holding the card name the shortcut reports (the person picks it from the card names a first run has seen, or types it). The shortcut passes the card name along; the app looks up the account whose field matches. No match means the transaction goes to a small "Needs an account" tray, never to a guessed account. The link is agreed (owner, 2026-12-21) and stays editable: changing or removing it affects only transactions the shortcut adds afterwards, and never edits or moves ones it already added, so the next tap of that card lands in the account now linked. One card per account at first; several cards for one account later if people ask. Store the link through `DataProvider` and check how it behaves in backups, sync and the Local API (the full API checklist applies if the account type gains a field). Do not store card numbers, only the name text.
  - **The "Needs an account" tray (owner, 2026-12-21).** It is a real part of Transactions, not a hidden list: a separate set at the top of the page, with a visible badge and count and a distinct look (not just colour, so it passes contrast in both themes and works at Larger text on a 360px phone), so the person's attention is drawn to it until it is empty. Items are not ledger transactions yet: they stay out of balances, budgets, reports, search and the Local API until an account is chosen. Edge cases to cover, each with a test:
    - **Choosing an account:** one tap assigns it (with the option to remember the card name for that account, which creates the link above), and the item becomes a normal transaction in that account, with its currency. Several items from the same card can be assigned together.
    - **Attachments:** any receipt or file attached to an item (see the attachment item above) stays with it while it waits, moves with it into the transaction, and is never lost on assign, cancel, backup or restore.
    - **Cancelling:** the person can discard an item (a payment that failed, a duplicate, or one they do not want recorded) with a confirmation, as for any delete; its attachments are discarded with it. Undo is available for a short time. A cancel never touches a transaction already saved.
    - **Payment reversed or declined later:** if the same tap arrives again as a refund or a repeat, show it as a possible duplicate rather than adding silently.
    - **Items that wait a long time:** they stay until dealt with (no automatic delete), and a gentle reminder count shows in the menu; the tray survives app updates, backup and restore (carried in backups, encrypted ones included) and sync between devices, and an item assigned on one device does not reappear on another.
    - **Account later deleted, renamed or merged:** an item never points at a name that no longer exists; deleting an account that a link uses clears the link and sends the next tap to the tray.
    - **Locked or closed app:** the intent only queues the item; App lock and encryption still apply when it is opened.
  - **Hand-over.** Prefer an App Intent ("Add transaction") that Shortcuts can call with amount, payee, account and date, over a URL scheme, so nothing is visible in a link. Needs a native iOS piece in the Capacitor project (see `documentation/IOS_RULES.md`); check what runs when the app is closed and the data is encrypted or locked (App lock), because the intent must not write around the lock.
  - **Review before saving.** Payee matches existing payees, category comes from the payee's last category, currency from the account. Saved straight in is a setting, off by default; the safe default queues each one for a tap to confirm. Skip duplicates (date, amount, payee) against what a bank import brings later.
  - **Local API and docs (the full checklist in `documentation/CLAUDE.md` applies; none of it is done yet).** The tray, the card link and the intake are entities, so they ship with their API in the same change, not afterwards.
    - **Routes** (new file `src/api/routes/walletInbox.ts`, registered in `routes/index.ts`; zod schemas, with a `body` and `query` descriptions for each): list the tray (`GET /ledgers/{id}/inbox`, paged, with a status filter: waiting, assigned, cancelled); add one item (`POST`, the same call the shortcut makes, taking amount, currency, payee, date, card name and optional attachment); read one; assign to an account (`POST .../assign`, with `remember_card: true|false` to create the link, and a bulk form that takes `dry_run` and reports what it would do); cancel (`DELETE`, requiring `confirm_delete: true`) and restore a cancelled one within the undo window. Card links: list, set, change and clear a link on an account (a `wallet_card_name` field on the account, or `/accounts/{id}/wallet-card`; decide which when building, and then change both reads and writes together). Errors: 400 for a bad amount or date, 404 for an unknown item or account, 409 when a card name is already linked to another account or an item was already assigned or cancelled, so a repeated call never doubles a transaction.
    - **Rules the API shares with the app:** assigning calls the same code as the Assign button (extract it, as `src/utils/transactionMaintenance.ts` does) and says so in the route summary; the duplicate check is the same one; attachments move through the existing attachments route and code, and a cancelled item's files are removed with it; deleting or merging an account clears its link, so the account delete and merge methods on `DataProvider` and their API routes are changed and tested together. Waiting items must not appear in transactions, search, analytics, insights, budgets or reports; add a test for each. No secrets are exposed, and a card name is the only card detail stored or returned.
    - **Tests:** `src/api/api.test.ts` (success, 400, 404 and 409 for every route; an item posted twice; assigning to an account in another ledger is refused; the app-hidden and locked states behave as for other writes) and `src/providers/DataProviderContract.test.ts` with two ledgers holding the same card name and account name, so one ledger never reaches into the other.
    - **Postman:** add the requests with test assertions to `documentation/postman/vaulted-money-local-api.postman_collection.json`, inside the throwaway-ledger flow, restoring anything they change; update the request counts and saved examples in `documentation/postman/README.md`; `postmanCoverage.test.ts` and `postmanRun.test.ts` must pass under `pnpm test:coverage`.
    - **OpenAPI and docs site:** `GET /openapi.json` and the docs site API reference are generated from the route table, so check the new section reads well there (`npm run openapi` in `docs-site/`). Update `documentation/API.md` (a new "Card payments inbox" section under Endpoints, and the Limitations section: the Local API is desktop-only, while the shortcut runs on iPhone, so say how the two meet: the shortcut queues on the phone and reaches the desktop through sync, not through the API), `documentation/API_COOKBOOK.md` (a recipe: list the tray and assign by card), the README "Using the Local API" section if the quick start changes, `documentation/DATA_FLOWS.md` and `documentation/ARCHITECTURE.md` (the new store and the intent path), `documentation/IOS_RULES.md` (the App Intent and Shortcuts setup), `documentation/USER_GUIDE.md` and the docs site user pages (how to set up the automation, link a card, work the tray), `documentation/DEMO_DATA.md`, and a privacy check of the policy text: nothing leaves the device, and the shortcut hands data only to this app.
    - **MCP server:** `mcp/` reaches the routes through `search_api` and `call_api`, so give every route a distinctive `summary` ("List card payments waiting for an account", not "Get all"); `mcp/coverage.test.ts` must pass. Consider a curated tool for the tray in `mcp/server.mjs` and `mcp/README.md`, and add the plugin skill text in `plugin/` (for example "assign my waiting card payments") only if people ask.
    - **Also with the feature:** every string in all five languages (`src/i18n/areas`), a demo scenario in `src/utils/demoDataPlan.ts` (a few waiting items, one with an attachment, a linked card; no real brand names, no hard-coded dates) with a test, the store release notes and listing in `documentation/STORE_LISTING.md`, a Change history entry, and the accessibility, Larger-text and contrast checks already listed for the tray.
  - **Other platforms.** Android has no Wallet tap trigger in Shortcuts; check Google Wallet notifications later, which needs notification access and is a bigger privacy question. Desktop and web do nothing here.
  - Demo scenario, tests and all five languages as usual.
- **Siri and voice-guided adding (owner idea, 2026-12-21).** "Hey Siri, add 12 euros for lunch to Vaulted Money": expose the same "Add transaction" App Intent to Siri, with spoken phrases in all five languages, and a spoken follow-up for what is missing ("Which account?", "Which category?"). Read the result back and ask the person to confirm before saving; nothing is saved on a mis-heard figure. Reuse the amount and date parsing in `src/utils/searchParser.ts` and `importUtils.ts` for spoken numbers ("twelve fifty"), not a new parser. Needs the native iOS piece above; Android Assistant actions and an in-app microphone button (the browser's speech recognition may send audio to a server, so use on-device recognition only, or say so plainly) come after. Same account choice as above: the default account, or the one the person names.
- **Attach a receipt or invoice to a transaction, and scan one into a new transaction (user request, 2026-12-09):** let people attach a PDF or photo (JPG/PNG) to a transaction, and offer "Scan receipt" to read date, payee and amount from it and prefill the transaction dialog for the person to check (never save without review). Currency comes from the account. Everything runs on the device, offline: no cloud OCR.
  - Libraries (open source, run in the browser, Electron and Capacitor): `pdfjs-dist` (Apache-2.0) for text inside PDFs; `tesseract.js` (Apache-2.0) for photos and scanned PDFs, with its language data bundled, not downloaded. Optionally the phone's own text recognition later (Apple Vision, Google ML Kit) for better photo accuracy.
  - Amounts: detect the document's own decimal separator from the number (last `.` or `,` followed by exactly two digits is the decimal; `1.234,56` and `1,234.56` both read as 1234.56), not from the ledger or account setting, and store the plain number so the account's format shows it. Reuse and extend the amount parsing in `src/utils/importUtils.ts` / `csvUtils.ts`; do not write a second parser. Ambiguous cases (`1,234` or `1.234`) are flagged for the person to confirm. Prefer the line marked Total / Totaal / Gesamt over other figures.
  - Dates: read several formats and use the ledger's date order to settle `03/04`; payee from the first prominent line, matched against existing payees.
  - Storage: keep a copy of the file in IndexedDB through `DataProvider` (links to files elsewhere don't reopen on iPhone and Android). Decide whether backups include attachments (size) and whether the Local API exposes them (then the full API checklist applies). Add a demo scenario and translate everything into all five languages.
  - Batch scan (owner, 2026-12-09): pick many files or a whole folder at once (desktop folder picker; phones multi-select through the system file picker, which also reaches Google Drive, Dropbox and iCloud without the app calling their servers). Pasted cloud share links stay out of scope at first: fetching them sends data off the device and needs per-request opt-in like AI calls. Flow: scan all files in the background with progress, then one review screen: confident rows ready to add, unclear ones (low OCR confidence, missing date/total/payee) show the bill beside the fields to fill in. Nothing is saved until the person confirms; skip duplicates by matching date + amount + payee against existing transactions. Reuse the import review screen's patterns where they fit.
  - Showing it (owner, 2026-12-09): a paperclip icon on each transaction row and card that has an attachment (none otherwise; a real button with an `aria-label`, `.touch-target`). It opens a viewer dialog that closes on X, a click outside or Escape. View only: the attachment is a reference, not editable.
  - Format and size (owner: as compatible and small as possible): convert photos to WebP (supported by every target: Chromium in Electron, iOS 14+ WebView, Android), long side at most 1600px, quality about 0.7, which brings a phone photo of 3–5 MB down to roughly 100–250 KB. Keep a PDF as PDF when it is small (text PDFs are often under 100 KB); render a large or scanned PDF to WebP pages instead. Show the stored size, and the total in Settings so people can see what attachments take.
  - Backups, export and import (owner: must be included): backups carry the attachments (a zip with the JSON plus an attachments folder, rather than base64 inside the JSON, which adds a third); restoring brings them back linked to their transactions. CSV export adds an attachment file name column and can export a zip of the files beside it; CSV import ignores the column unless the files are supplied with it. Old backups without attachments must still restore. Encrypted backups encrypt attachments too.
  - Missing files never break anything (owner, 2026-12-09): a missing, renamed or misplaced attachment (in a backup zip, a CSV import or storage) is skipped with no error; the transaction imports, restores and shows as normal, just without the clip icon. Import and restore end with a quiet count ("3 attachments not found"), never a failure. Tests cover a zip with files missing, renamed and in the wrong folder.
  - Optional: with transactions selected (the existing multi-select), "Download attachments" saves a zip of theirs named by date, payee and amount; "Attach files" matches several files to the selected transactions (by the scan's date + amount, otherwise the person pairs them on the review screen).
  - Password-protected PDFs (owner, 2026-12-13): today a locked PDF cannot be read (batch scan sends it to review as unreadable) and has no password prompt. Ask for the password when pdf.js reports one is needed (once per file; in a batch, try the last password given on the next locked file, since banks often reuse one); use it only to open the file, never store it. Store the attached copy unlocked so the preview works later; backup and sync encryption already protect it. Check what attaching a locked PDF does today (likely saved with no preview). The bank statement import below needs the same prompt.
  - Later: import a bank statement PDF (owner, 2026-12-12). Text PDFs: read words with their positions (pdf.js), rebuild the table rows by line and column, then hand the rows to the existing CSV import (column mapping, preview, duplicate check), so there is one import path. Remember the column layout per bank for next time. Same decimal-separator and date rules as bill scanning; debit/credit columns and running balances handled; balance check (opening + rows = closing) warns when a row was misread. Scanned (image) statements through OCR come after, flagged as less reliable. Password-protected PDFs ask for the password, never store it.
  - Before merging the first version: run it through the impeccable design review and act on its feedback, and run a screen-space audit (360px phone at Larger text, tablet, desktop, both themes) like the 2026-12 space audit batches.
- **AI permission dialog and status line polish (UI only, no behaviour change; next release, not 2.3.3 which Apple is reviewing):** files `src/components/dialogs/AiConsentDialog.tsx`, `src/components/ai/AiSharingNotice.tsx`, `src/i18n/areas/aiPermission.ts` and their tests. Do not touch what is sent, when permission is asked, the consent store, the privacy policy text, the Local API or the Postman collection.
  1. Left-align the whole dialog. The shared alert-dialog header is centred on phones, so sentences centre while the bullets sit left. Fix it in this dialog only, not in the shared component.
  2. Let the dialog scroll when taller than the screen (max height about 90% of the viewport, vertical scroll, contained overscroll). Check Larger text on a 360px phone: Allow and Don't allow must stay reachable.
  3. Hierarchy: provider name and address bold in the title and body. Show "Sent" and "Never sent" as two short, separate groups with a tick and a cross icon (decorative, `aria-hidden`). Same meaning, no new buttons or options.
  4. Status line: "Not allowed" is amber like a warning but is the safe default. Make it neutral (muted); keep green for "Allowed"; 14px text at default size. New wording: "Not allowed yet. Nothing is sent to {{destination}}." A provider whose name was typed by the person shows that name, not the company (for example "Test (api.openai.com)"), so consider showing the address first.
  5. Typography: curly apostrophes in the dialog text; a non-breaking space inside "AI & agents" so it never splits across lines. Keep sentence case, on purpose.
  6. Translations: every changed string in all five languages in `src/i18n/areas` (en, es, zh, nl, ta); run the i18n coverage guard; machine translations stay flagged for a native speaker.
     Verify: tests updated, lint, typecheck, format check, build; both themes at 4.5:1 text contrast; the dialog at 360px with Larger text and at desktop width; before and after screenshots in the PR. Never merge without the owner's go-ahead.

## Quick hide follow-ups (2026-12-04)

Built on desktop and the website. Nothing here changes data; the first one is needed before release.

- **Check on real machines (blocking release).** The website was checked in the browser pane (hide, reload while hidden, a dialog open under the cover, the card at 360px with larger text); the desktop app was not run. A Mac with Touch ID (cancel, wrong finger, lockout, lid closed on a dock), a Mac without it, Windows and Linux (click unlock), and the website passkey in Chrome, Safari and Firefox (set up, unlock, delete the passkey in the system settings, then "Erase and start fresh" and restore a backup). Also the Touch ID Watch or login-password fallback: Electron's docs do not say whether `promptTouchID` offers it.
- **Passkey follow-ups.** Confirm on a real Mac that the Touch ID sheet offers the login password after failed fingers (Electron's source says it asks for user presence). Offer a backup export when the website passkey is set up. A Mac whose Touch ID is unavailable right now (lid closed on a dock) gets a click, by design.
- **Windows Hello.** Try the website passkey inside Electron on Windows first (Chromium hands passkeys to Windows Hello); otherwise a small in-repo helper calling `UserConsentVerifier`.
- **Phone-width website.** The top-bar button is in the desktop-width bar only; at phone width use Settings → Quick hide → Hide now. Add it to the phone header menu.
- **Global shortcut.** The shortcut works only while the app has focus. A system-wide one would hide it from another app, but can clash with other programs.
- **Notifications and window title.** Plan says generic text while hidden. The desktop app sends no notifications today and the title and tray tooltip carry no amounts, so nothing to do until notifications exist.
- **Local API 423 in Postman.** No request can switch quick hide on. Revisit if the API ever gets a way to lock or unlock.
- **ESLint and `.cache`.** `pnpm lint` fails locally when a `.cache/ios-dd` build exists (it lints Capacitor's generated files). Add `.cache` to the ESLint ignores in a small PR.

## App lock follow-ups (2026-12-04)

Found while building phase 1 on phones. None of it changes the data; the first two matter before release.

- **Real-phone check (blocking release).** Face ID, the passcode fallback, removing the passcode, re-enrolling Face ID (iOS) and fingerprint, screen-lock fallback, removing the screen lock, adding a fingerprint (Android), and one Android 8 to 10 phone if available. The Simulator and Gradle only prove it compiles.
- **Open dialogs while locking: done with quick hide.** The cover now renders into `<body>`, hides and makes inert everything else on the page (dialogs, sheets, toasts) and stays clickable when a dialog has switched pointer events off. Checked on the website with a delete confirmation open. Still to see on a phone.
- **Android verification window.** With the lock on, reading a secret back to prove a write needs a recent authentication (30 seconds). A migration run outside that window keeps the old copy and tries again at the next unlock. Fine for now; revisit if it shows up as stuck secrets.
- **iOS session context.** `SecretStore.sessionContext` is touched from the main thread and the Keychain queue. Guard it with the queue.
- **Cover look.** Check `PrivacyCover` (background colour plus the Splash image) in light and dark mode on a device; use a plain brand screen if the Splash image does not fit.
- **Privacy wording.** Add the Keychain/Keystore sentence to the in-app privacy policy (five languages) and `.github/SECURITY.md`.

## After the 2.4.0 review (2026-12-07)

Agreed with the owner for later this week. Nothing here blocks the 2.4.0 submission.

- **Dashboard: say what the filters leave alone.** On Overview, the "Saved per month" and "Budget status" cards ignore the filter chips and the search box (they describe the whole ledger and the budgets), while Net, Income, Expenses, the category chart and the activity list follow them. Nothing says so, so it reads as a bug ("groceries last month" changes the lower figures only). Add a short label to both cards, such as "Not affected by filters", in all five languages, and check both themes and a 360px phone at Larger text. Needs a new build.
- **Rebuild the store images from the current UI.** The header image (`header.mjs`) and the store screenshots still show older wording on the dashboard cards ("Financial runway", "Total Savings" instead of "Saved per month", "Net worth"). Rebuild them after the dashboard labels change, then upload the header, iPhone, Duo and iPad sets again (and the Google Play and Microsoft Store sets). Keep the subtitle "Secure, private money tracker" on the header.
- **Play Data safety vs the Apple label.** Apple now declares Other Financial Info (see `documentation/STORE_LISTING.md`, App Privacy); Play still says "No data collected". Decide whether to match them.
