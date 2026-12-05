# App lock and encrypted data (iOS and Android): plan

**Status:** phase 1 for phones is built on branch `feat/app-lock` (draft PR 382), compile-checked on the iOS simulator and with Gradle, not yet tried on a real phone (2026-12-04). Phase 1 on phones is merged (PR 382). Quick hide for desktop and the website is built on branch `feat/quick-hide` (2026-12-04): shared cover, desktop state and Local API `423`, Mac Touch ID, website passkey. Windows Hello is not built. Phase 2 waits for a spike.

**Goal:** someone holding an unlocked phone cannot open Vaulted Money without Face ID, a fingerprint or the phone's passcode. The app's secrets (AI keys, backup password, sync passphrase) live in the phone's secure storage (iOS Keychain, Android Keystore) instead of app storage. A later, separate phase may encrypt the books themselves.

**Desktop and website:** a quick-hide switch with Touch ID, Windows Hello or a passkey to unlock (see "Desktop and website: quick hide"). Desktop secrets move to Electron `safeStorage` (SECURITY_REVIEW.md, VM-02 options).

## Decisions already made in chat

- Build "lock plus encrypted data", in phases, so it can stop after any phase.
- **App lock is opt-in** (off for new and existing installs).
- **Lock timeout:** choices of 2, 5, 15 or 30 minutes away; **default 2 minutes**. No "immediately" option.
- **Quick hide covers desktop and the website** too, and **pauses the Local API** while hidden (`423 locked`).
- **Write the Face ID / fingerprint plugin ourselves** (one in-repo plugin for both phones).
- **Upgrade to Capacitor 9 as part of phase 1**, in the same release as the lock, as its own first commit so a problem can be traced to it.
- **Keep dependencies minimal:** add a package only where writing it ourselves is riskier (see "Dependencies").
- **Architecture and design docs are part of the work** (see "Docs to update").
- **Unlocking must not slow the app down.** Search (the typed, natural-language search), phone-wide search and Shortcuts must keep working on payees, notes, categories and budgets (see "Search, phone search and Shortcuts").
- **Passwords that protect files leaving the phone stay.** A key guarded by Face ID or the passcode can never leave that phone, by design. A backup or sync file locked with it could not be opened on a new or replacement phone, which defeats a backup. So:
  - backup files and the sync file keep their password or passphrase;
  - the phone's lock _guards that password_, so the user types it once and Face ID unlocks it afterwards.

## What the phone already does

| Threat                                                             | Already covered by                                          | Gap this plan closes                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------ |
| Other apps reading the data                                        | App sandbox (iOS and Android)                               | none                                       |
| Browser extensions                                                 | Not possible in the phone apps                              | none                                       |
| Lost or stolen phone that is **locked**                            | OS storage encryption tied to the passcode                  | none                                       |
| Someone with the **unlocked** phone                                | nothing                                                     | **App lock (phase 1)**                     |
| Secrets in app storage, copied by a device backup or forensic tool | Android: backups off. iOS: device backups include app data. | **Secrets in Keychain/Keystore (phase 1)** |
| Books copied by a device backup or forensic tool                   | iOS backup encryption (if on); Android backups off          | **Encrypted books (phase 2)**              |

## Phase 1: app lock and secrets in secure storage (about 1.5 to 2 weeks with the in-repo plugin)

### Behaviour

- **Settings → Security → App lock**: off by default. Turning it on asks for Face ID, fingerprint or passcode once, to confirm.
- **Lock:** on launch, and on return after N minutes away (2, 5, 15 or 30 minutes; default 2).
- **App switcher:** covered whenever the app is in the background, lock on or off (see "App switcher: never show values").
- **Fallback:** the phone's own passcode always works when biometrics fail. There is no app-specific PIN in this phase: a 4–6 digit app PIN can be guessed offline, unlike the phone's passcode, which the phone rate-limits in hardware.
- **Secrets:** on phones, AI keys, the backup password and the sync passphrase move from app storage to Keychain/Keystore. That happens whether or not the lock is on. With the lock on, reading them needs the unlock.
- **Unlock once per session:** after unlocking, secrets stay in memory until the app locks again, so scheduled backups and sync never prompt on every run. On phones both only run while the app is open.

### No phone passcode set

- The App lock switch is unavailable, with the message "Set a passcode in your phone's settings to use App lock".
- The app works exactly as today. Secrets still go to Keychain/Keystore, without a lock requirement.
- No app-own PIN is offered in this phase (see Fallback).

### The passcode removed later, or biometrics changed

These were checked against Apple's SDK headers and Google's Android documentation on 2026-12-03. Device behaviour is still to be confirmed on real phones.

- **iOS (header comments, Security framework):**
  - Items saved with `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` become permanently unreadable when the passcode is removed. The app detects this by a failed read, not by the item being gone.
  - Access control `kSecAccessControlUserPresence` (Face ID, Touch ID or the passcode) keeps the item readable when fingers are added or removed or Face ID is re-enrolled. `kSecAccessControlBiometryCurrentSet` would invalidate it, so it is **not used**.
- **Android (developer.android.com):**
  - A Keystore key that requires user authentication is irreversibly invalidated once the secure lock screen is disabled.
  - `DEVICE_CREDENTIAL` alone needs Android 11 (API 30), and `BIOMETRIC_STRONG | DEVICE_CREDENTIAL` is unsupported on API 28-29 (the guide says "Android 10 and lower" for the combinations list). A `CryptoObject` cannot be combined with device credentials in `authenticate()`. The app's minimum is Android 8 (API 26).
  - Biometric-only keys are invalidated when a new fingerprint is enrolled (default `setInvalidatedByBiometricEnrollment(true)`). Keys that also allow the device credential are therefore preferred.
- **Design that follows (Android):** no `CryptoObject`. The secrets are encrypted with a Keystore AES key that needs user authentication with a short validity window (a few seconds, `setUserAuthenticationParameters(seconds, BIOMETRIC_STRONG | DEVICE_CREDENTIAL)` on Android 11+; `setUserAuthenticationValidityDurationSeconds` with the system "confirm device credential" screen on Android 8-10, where only the screen lock, not the fingerprint, is offered). The app prompts, then loads every secret into memory inside the window. Reads after that come from memory until the app locks.
- **Toggling the lock** changes the key, not the secrets: the app decrypts with the old key, encrypts with the new one, reads it back, and only then removes the old one. A crash in between leaves the old copy, so the next start repeats it.

In phase 1 the worst case is re-entering AI keys, the backup password and the sync passphrase. The books are not affected. The app detects missing secrets and says what to re-enter.

### Built (phones), and where it differs from the plan

- Lock off on iOS stores items as `WhenUnlockedThisDeviceOnly`, not "only while a passcode is set": the stricter flag would only lose secrets when the passcode is removed, with nothing gained while the lock is off. Lock on uses `.userPresence` with `WhenPasscodeSetThisDeviceOnly`.
- Android uses the validity-window design above, with a 30 second window.
- The backup password moves into the secure store only on phones. On web and desktop it stays where it is until their own secure backend (Electron `safeStorage`) exists.
- Not done yet: the in-app privacy policy and `.github/SECURITY.md` wording, and a screenshot for the store listing.

### Work

- **Native pieces:**
  - one small in-repo plugin for Face ID / fingerprint and Keychain/Keystore;
  - `@capacitor/app` for resume events;
  - an in-repo app-switcher cover.
  - See "Dependencies" for the candidates checked and why.
- **iOS:** `NSFaceIDUsageDescription` in `Info.plist`, in all five languages through `InfoPlist.strings`.
- **Android:** `USE_BIOMETRIC` permission; the `BiometricPrompt` path with device-credential fallback.
- **App code:**
  - a `SecureSecrets` module with one interface: native secure storage on phones, today's storage on web and desktop;
  - move the AI key, backup password and sync passphrase reads and writes behind it;
  - a lock screen component;
  - a settings card.
- **Migration:** on first run of the new version, copy secrets into secure storage, verify each read-back, then delete the old copy. If the app is killed part-way, the old copy is still there, so the next run repeats safely.
- **Translations:** every string in en, es, zh, nl, ta.
- **Tests:**
  - unit tests with the native plugin mocked: lock on resume, timeout, fallback, no passcode, missing secrets after a reset;
  - the existing backup/restore AI test must still pass;
  - device checks on one iPhone and one Android phone, following `documentation/IOS_RULES.md` and `ANDROID_RULES.md`.
- **Store forms:** App Store review notes mention Face ID use. Data safety and App Privacy are unchanged, because nothing leaves the device.
- **Demo data:** none needed (a settings switch), but add a screenshot to the store set if the listing mentions it (`documentation/STORE_LISTING.md`).

## Search, phone search and Shortcuts

These are requirements on both phases, not extra phases.

### In-app search stays as fast as today

- The typed search already runs **in memory** on the loaded list (`src/utils/searchFilters.ts`, `matchesTransactionText` over vendor, category, sub-category, account and notes). It never queries the database field by field.
- So the rule for phase 2 is: **decrypt once, when the app unlocks, then search plain data in memory.** Never decrypt per keystroke or per row during a search.
- Phase 1 changes nothing here (the books are not encrypted).
- The phase-2 spike must measure "unlock to ready" with a large book (for example 20,000 transactions) on a mid-range Android phone. Target: under 1 second. Options that decrypt row by row on load (A) must pass this; page-level encryption (B) and OS protection (C) should not notice.

### Phone-wide search (iOS Spotlight, Android equivalent)

- Today the app adds nothing to phone search. Adding it is new work, and it puts data **outside the app**: whatever is indexed can be read from the home screen without opening the app, even with App lock on.
- So:
  - **Opt-in**, its own switch ("Show in phone search"), off by default.
  - **Nothing is indexed by default** (owner's decision). Turning the switch on asks which fields to include: payees, categories, accounts, budgets, amounts, notes, each unticked.
  - Tapping a result opens the app **behind the lock**, then the matching list.
  - Turning the switch off, turning App lock on, or deleting a ledger **removes** its entries from the phone's index.
  - iOS: Core Spotlight, with the index's file protection set to "complete" where the API allows it _(to confirm)_. Android: on-device AppSearch, where the launcher supports it _(to confirm; coverage varies by phone maker)_.
- The index is fed from the decrypted data in memory, never by giving the OS the data key.

### Shortcuts (Apple) when a payment is made

- iOS Shortcuts can run an automation when you pay with Apple Pay (the Wallet "Transaction" trigger passes merchant, amount and card). An **"Add transaction" App Intent** can take those and record the payment.
- **This needs a native inbox whatever we decide about encryption.** The books live in the web view's IndexedDB, which native Swift code cannot write to, and an automation may run while the app is closed. So:
  - the intent writes the payment to a small **inbox** in the app's container (native code, no web view);
  - the app merges the inbox into the books the next time it opens, through `DataProvider`, and shows what it added.
- **Locking and encryption:**
  - adding through the inbox **never needs an unlock** (write-only: the intent cannot read the books);
  - with phase-2 encryption, inbox entries are encrypted with a key the intent can use while the phone is locked but cannot use to read the books (for example, a public key whose private half is guarded by the app lock) _(design in the spike)_;
  - intents that **read** (for example "How much is left in my Groceries budget?") require the phone to be unlocked and, with App lock on, Face ID or the passcode (`authenticationPolicy`, _to confirm_).
- Android: an equivalent (App Actions, or a share/quick-tile entry) can reuse the same inbox later.
- Demo data and store screenshots: add a scenario once the intent ships.

## App switcher: never show values

- **Phones, always** (not only with App lock on): the screen is covered the moment the app leaves the foreground, so the app switcher never shows amounts.
  - iOS: cover the web view when the app resigns active.
  - Android: hide the recents thumbnail only (`setRecentsScreenshotEnabled(false)`, Android 13+), so the user can still take screenshots. On older Android the only full option, `FLAG_SECURE`, also blocks screenshots and screen recording; use it only while App lock is on there _(to confirm on devices)_.
- **Desktop:** macOS Mission Control and Windows Alt-Tab and taskbar previews show the live window, and an app cannot opt out of that. The quick-hide option "Hide when the window loses focus or is minimised" covers it (see below).

## Desktop and website: quick hide (owner's proposal, feasibility checked)

**Idea:** a switch in the top bar (and the menu, the tray and a keyboard shortcut) that hides every value at once. Unlocking needs Touch ID, an Apple Watch, Windows Hello or the computer's password.

**Feasible: yes, on macOS, Windows and the website; partly on Linux.**

| Platform | Unlock with                                                              | How                                                                                                                                                                                                                                                                                                                | Status                                                                            |
| -------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| macOS    | Touch ID, Apple Watch, Mac login password                                | Electron 45 has `systemPreferences.canPromptTouchID()` and `promptTouchID()` built in (no plugin). Whether it falls back to the Watch and password depends on the policy Electron uses; if not, a ~50-line native module using Apple's "device owner" policy covers all three.                                     | Built-in Touch ID: available. Watch and password fallback: _to confirm on a Mac_. |
| Windows  | Windows Hello (face, fingerprint, PIN)                                   | Not in Electron's own API, and no maintained package exists (checked 2026-12-02). Try the website's passkey route inside Electron first, since Chromium on Windows hands passkeys to Windows Hello; otherwise a small in-repo native helper calling `UserConsentVerifier`.                                         | Feasible. Passkey route inside Electron: _to confirm on Windows_.                 |
| Linux    | none standard                                                            | No common system prompt across distributions.                                                                                                                                                                                                                                                                      | Hide works; unlock is a plain click (privacy screen only).                        |
| Website  | Touch ID, Face ID, Windows Hello, Android fingerprint, or a phone nearby | A **passkey** made for this purpose on the device (WebAuthn, built into every current browser, no package). Unlock asks the browser to sign with it, which needs the fingerprint, face or PIN. Works offline: nothing is sent to a server; the app checks the signature itself with the browser's built-in crypto. | Feasible. Browsers without a passkey-capable lock: hide works, unlock is a click. |

**Behaviour:**

- **Hide is instant and never asks.** Flipping the switch (or the shortcut, the tray item or the menu item) swaps the screen for a cover straight away. Only unlocking asks.
- Optional automatic hiding: when the window loses focus or is minimised, and after N minutes idle (same 2/5/15/30 choices as the phones).
- While hidden:
  - the window title and the tray tooltip show no amounts;
  - notifications are generic (see "Notifications");
  - the **Local API answers `423 locked`** (owner's decision; API, Postman and docs change together), so a script cannot read what the screen hides. Scheduled backups keep running, because they write only encrypted files.

**On the website, a passkey is also the key to phase 2.** Most current browsers can derive a secret from a passkey (the WebAuthn "PRF" extension), which could unlock encrypted books on the web without a password _(browser support to confirm in the spike)_.

**Be honest about what it is:** a privacy screen for someone looking at or sitting at an unlocked computer. It does not encrypt the books. Other programs running as the same user can still read the app's files (SECURITY_REVIEW.md threat model). Phase 2 is what changes that, and on desktop it would reuse the same unlock.

**Effort:** shared switch, cover and Local API lock plus macOS Touch ID: 3 to 4 days (switch, cover, shortcut, menu and tray items, auto-hide, the Local API lock, tests, five languages). Website passkey: 2 to 3 more days. Windows Hello: about 3 more days. Watch and password fallback on macOS, if the built-in call lacks it: about 2 more days.

### Built (desktop and website), and where it differs

Owner's choices: one PR for desktop and the website; quick hide persists across restarts (the app starts hidden if it was hidden at quit).

- **Hide never asks; unlocking asks only on the Unlock click.** No auto-prompt, unlike the phone lock: a browser can refuse a passkey prompt without a user gesture, and a Touch ID sheet should not pop up over a background window.
- **The unlock method is decided at unlock time.** Touch ID can be unavailable later (lid closed on a dock, biometry locked out), and a passkey can be deleted from the system, which the browser reports the same way as a cancel. So the website passkey is strict (decided 2026-12-04 over an "Unlock without it" button, which any stranger could press after cancelling the prompt, and over a recovery code, which people would not save): after a failure the cover offers to try again or to erase the browser's data and start fresh (a slide-to-confirm control), and set-up warns "If this passkey is lost, restore a backup." Touch ID is strict too: Electron's prompt uses "user presence", so the system sheet falls back to the Mac's login password (read from Electron's source, 2026-12-04; to confirm on a real Mac). A device with no biometrics or screen lock gets a click, which respects the owner's choice for the whole device. This follows the phone rule, "dropped, not locked out". Quick hide is still a privacy screen: developer tools can step round it. Anyone at the screen can also erase a browser's books from the cover (one deliberate slide); they cannot read them.
- **Shell-agnostic controller.** One `QuickHideController`; the desktop shell forwards to the main process, the website shell uses `localStorage`. Focus loss and idle (2/5/15/30 minutes, off by default) run in the page for both.
- **Desktop:** state in `electron/quickHide.ts` (file first when hiding, memory first when showing, so a crash errs on hidden; read before the API starts); View menu item (Ctrl or Cmd+Shift+L) and tray item; Local API `423 locked` after the token check, once the body is read. Touch ID uses Electron's `canPromptTouchID` and `promptTouchID`; whether that falls back to the Watch or the login password is **not confirmed** (Electron's docs do not say). Without Touch ID, unlock is a click.
- **Website:** platform passkey (ES256 or RS256), verified with WebCrypto against the challenge, origin, domain and user-verified flag. Browsers that cannot hand over the public key get no passkey and a click.
- **Not built:** Windows Hello (try the passkey route inside Electron first), a global shortcut, generic desktop notifications (there are none yet), a top-bar button in the phone-width website layout (the Settings card has Hide now). See BACKLOG.md "Quick hide follow-ups".

## Dependencies: add few, write the small parts ourselves

Searched the npm registry and GitHub on 2026-12-02 (popularity, licence, last activity, what each pulls in). **Capacitor 9 came out on 2026-11-30**; the app is on 8, and several current plugins already require 9.

| Need                                   | Best candidates found                                                                                                                                                                                                                                                               | Recommendation                                                                                                                                                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resume/background events (phones)      | `@capacitor/app` (official)                                                                                                                                                                                                                                                         | **Add.** First-party, no extra dependencies, and needed later for notifications and Shortcuts anyway.                                                                                                                                                                 |
| App switcher cover (phones)            | `@capacitor-community/privacy-screen` 8.0 (MIT, ~100 stars, active); official `@capacitor/privacy-screen` 3.0 needs Capacitor 9                                                                                                                                                     | **Write it ourselves:** about 20 lines per platform (a cover view in `SceneDelegate.swift`; `setRecentsScreenshotEnabled` in `MainActivity.java`). This also keeps screenshots allowed, as decided.                                                                   |
| Face ID / fingerprint + secure storage | `@aparajita/capacitor-biometric-auth` (MIT, ~230 stars, last release Feb 2026) plus `@aparajita/capacitor-secure-storage` (MIT, ~180 stars): two plugins. `@capgo/capacitor-native-biometric` (MPL-2.0, ~90 stars, very active, both in one; its current release needs Capacitor 9) | **Write it ourselves** as one small in-repo plugin (iOS `LocalAuthentication` + Keychain; Android `BiometricPrompt` + Keystore with Google's `androidx.biometric`), about 300–400 lines. Fallback if that slips: Capgo's plugin, on a Capacitor 8-compatible release. |
| Windows Hello (desktop)                | No maintained package (top results have 0–4 stars or are 2019-era bindings)                                                                                                                                                                                                         | **Write it ourselves**, after trying the passkey route (see quick hide).                                                                                                                                                                                              |
| Touch ID (desktop)                     | Built into Electron                                                                                                                                                                                                                                                                 | **Nothing to add.**                                                                                                                                                                                                                                                   |
| Passkey (website)                      | Built into browsers                                                                                                                                                                                                                                                                 | **Nothing to add.** Verify signatures with the browser's own crypto, not a library.                                                                                                                                                                                   |
| Local notifications (later)            | `@capacitor/local-notifications` (official)                                                                                                                                                                                                                                         | **Add when notifications are built.** Desktop and web use the built-in `Notification` API.                                                                                                                                                                            |

Net: **one new package for phase 1** (`@capacitor/app`), plus Google's `androidx.biometric` inside the Android project. Security-sensitive native code we write ourselves gets its own tests and a review before release.

## Docs to update (architecture and design)

Each is updated in the same change as the code it describes:

- `documentation/ARCHITECTURE.md`:
  - "One app, three shells": a lock layer in each shell (phone: native lock; desktop: Touch ID / Windows Hello; web: passkey).
  - "The desktop shell (Electron)": unlock over IPC, the hidden state, the Local API `423 locked`.
  - "The phone shell (Capacitor)": the in-repo lock plugin, the app-switcher cover, and later the Shortcuts inbox and phone-search index.
  - "Data flow": secrets through `SecureSecrets`; with phase 2, unlock, then decrypt once into memory.
  - "Search": still in memory; phone-wide search is fed from memory and is opt-in.
  - "Local API": the locked state.
  - "AI & agents hub": AI keys read through `SecureSecrets`.
  - "Architectural decisions": new entries: quick hide is a privacy screen, not encryption; no app PIN; passwords stay on files that leave the device; decrypt once at unlock; nothing in phone search by default; notifications on the device only; dependencies kept minimal (in-repo native code).
- `THREATMODEL.md` and `SECURITY_REVIEW.md` (if kept): the new controls and what they do not cover.
- `.github/SECURITY.md` "How your data is handled", and the in-app privacy policy (`src/pages/PrivacyPolicyPage.tsx`, all five languages).
- `README.md` diagram and the `documentation/README.md` map, if a new doc is added.
- `documentation/USER_GUIDE.md`: App lock, quick hide, phone search, notifications.
- `documentation/API.md`, the Postman collection and `src/api/api.test.ts`: `423 locked`.
- `documentation/IOS_RULES.md`, `ANDROID_RULES.md`, `DEVELOPER_GUIDE.md`: the in-repo native plugin and how to build and test it.
- `documentation/STORE_LISTING.md` and `STORE_READINESS.md`: Face ID use, review notes, screenshots.
- `documentation/DESIGN.md` and `UI_UX_STANDARDS.md`: the lock and cover screens (logo on the theme background, no amounts), the top-bar switch, contrast in both themes.
- `documentation/CLAUDE.md`: lessons learned once built.

## Notifications (planned: low balances, budgets near their limit)

None exist today. When they are added:

- **On the device only.** They are scheduled by the app itself, never sent from a server, so nothing leaves the device.
- **Off until the user turns them on,** one switch per kind (low balance, budget near limit), with the threshold per account or budget.
- **No spam:**
  - one notification each time a threshold is **crossed**, not on every change while it stays crossed;
  - at most one per account or budget per day;
  - one combined notification when several fire together ("3 budgets need attention");
  - quiet hours (default 21:00–08:00).
- **Locked means generic.** With App lock or quick hide on, the text is generic: "Vaulted Money: a budget needs your attention." Names and amounts appear only after unlocking, inside the app. With the lock off, the text may name the budget, but never shows amounts on a locked phone screen. iOS and Android already hide previews on the lock screen when the user sets "Show previews: when unlocked"; this is the app's own rule on top.
- **When they can fire:** balances change only when the user adds or imports something (including the Shortcuts inbox), so the check runs at that moment. "Budget near its limit by month end" can be scheduled ahead as a local notification. Nothing needs to run in the background.
- **Demo data:** a scenario with one account just under its threshold and one budget near its limit.

## Phase 2: encrypted books (decide after a 1–2 day spike, run once phase 1 ships)

### Why it needs its own decision

Payee, account and category **names are indexed** in the database (`src/lib/dexieDB.ts`: transactions are indexed on `vendor`, `account`, `category`), because names act as foreign keys. That leaves three ways to encrypt:

| Option                                   | How                                                                                                                                 | Effort     | Downside                                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| A. Field encryption with "blind" indexes | Encrypt each row's fields with a data key; replace indexed names with keyed hashes for matching                                     | 3–5 weeks  | Every name query in `LocalDataProvider` (about 1,800 lines) changes; sorting and prefix search on names must move to memory |
| B. Encrypted native database             | A phone-only `DataProvider` on an encrypted SQLite (SQLCipher), behind the existing `DataProvider` interface and its contract tests | 4–6+ weeks | A second storage engine to maintain; migration of existing data                                                             |
| C. Lean on the OS                        | Use iOS "complete" file protection for the app's data, plus keeping device backups encrypted or excluding the data from them        | days       | The spike must confirm WebKit's storage honours it; this is not app-controlled encryption                                   |

**Spike (1–2 days):** a short, time-boxed experiment that answers questions before committing weeks of work. Its output is a recommendation, not shipped code:

- check whether option C covers WebKit's storage on iOS, and what a Finder backup and an Android device copy actually contain;
- measure unlock-to-ready time for A and B on a large book (see "In-app search stays as fast as today");
- sketch the Shortcuts inbox key (write while locked, read only after unlock);
- then pick A, B, C or stop.

### Rules any phase-2 option must follow

- **Key loss is data loss.** The data key is wrapped twice: by the phone's secure storage, and by a **recovery key** shown once at setup (or by the user's backup password). Turning encryption on requires a fresh backup first.
- **Every store is covered:**
  - all Dexie tables;
  - safety-copy payloads (`safety_backups`);
  - change history (`change_runs`);
  - the `keyval-store` database;
  - anything left in localStorage.
- **Migration is crash-safe:** encrypt into new records, switch over in one transaction, then delete the plain ones. A crash before the switch leaves the plain data in place.
- **Sync, export and restore stay compatible:** they read through the `DataProvider`, so files keep their current format and password.

## Open questions for the owner

None at the moment.
