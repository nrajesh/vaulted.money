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

## App lock follow-ups (2026-12-04)

Found while building phase 1 on phones. None of it changes the data; the first two matter before release.

- **Real-phone check (blocking release).** Face ID, the passcode fallback, removing the passcode, re-enrolling Face ID (iOS) and fingerprint, screen-lock fallback, removing the screen lock, adding a fingerprint (Android), and one Android 8 to 10 phone if available. The Simulator and Gradle only prove it compiles.
- **Open dialogs while locking.** The lock screen covers the app, but a Radix dialog or sheet that was open is rendered in a portal outside the hidden, inert wrapper, so a screen reader or keyboard could still reach it. Close open dialogs when the app locks.
- **Android verification window.** With the lock on, reading a secret back to prove a write needs a recent authentication (30 seconds). A migration run outside that window keeps the old copy and tries again at the next unlock. Fine for now; revisit if it shows up as stuck secrets.
- **iOS session context.** `SecretStore.sessionContext` is touched from the main thread and the Keychain queue. Guard it with the queue.
- **Cover look.** Check `PrivacyCover` (background colour plus the Splash image) in light and dark mode on a device; use a plain brand screen if the Splash image does not fit.
- **Privacy wording.** Add the Keychain/Keystore sentence to the in-app privacy policy (five languages) and `.github/SECURITY.md`.
