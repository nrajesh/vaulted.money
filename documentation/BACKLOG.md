# Backlog

Work agreed for later releases. Move an item into a spec under `specs/` when it starts.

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
- Demo data has no sample run for suggested schedules or budgets in Change history.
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
