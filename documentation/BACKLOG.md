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
- **Settings tab bar with a ledger open:** the top tab bar (Settings, AI & Agents, Languages, Currencies, Backup) is the ledger-free shell in `src/components/AppShell.tsx`, so it only shows when no ledger is open. With a ledger open those pages are reached from the side panel or the phone menu. Found on the Windows app, where the bar makes moving between settings pages quick. Show the same bar on those pages when a ledger is open, without changing the ledger-free shell, and keep `navConfig.ts` as the one source of menu items. Check it at Larger text on a 360px phone and in the Mac, Windows and iPhone layouts.
- **AI permission status wording:** the provider form says "Not allowed. Nothing is sent to OpenAI (api.openai.com)." before the person has answered the permission question. "Not allowed" reads like the app is blocking them. Reword it to say the question is still open, for example "Not allowed yet. Nothing is sent to OpenAI (api.openai.com)." (`aiPermission.*` keys in `src/i18n/areas/aiPermission.ts`, all five languages, status line in `AiSharingNotice.tsx`). Do it in a normal release, not as its own build: Apple reviewed the current wording in 2.3.3 (13). A provider whose name was typed by the person shows that name, not the company, on the permission screen (for example "Test (api.openai.com)"), so consider showing the address first.
