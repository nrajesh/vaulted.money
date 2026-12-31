# Backlog

Only what is still open. Finished items are removed; their history is in git.
Move an item into a spec under `specs/` when work on it starts.

Trimmed on 26 December 2026. The plan (written as 2.6.2, released as 2.7.0) is `specs/037-release-2-6-2/plan.md`.

## Decide: build for 2.7.0 or later

- **Bill scan: read payment QR codes.** A till receipt's barcode holds no total or shop name, but invoice codes (the European "BCD" payment code, Swiss QR bills) hold payee and amount and could fill both in exactly.
- **Siri follow-up questions.** Siri does not yet ask for a missing amount, payee or account.
- **Tap to pay, further parts.** Built: "Record card payment" notes a payment without opening the app, a waiting list at the top of Transactions, and the card-to-account memory, on the iPhone only. Not built:
  - waiting payments in backups, sync and the Local API (full API checklist in `documentation/CLAUDE.md`);
  - a "Wallet card" field in account settings to view, change or clear the link (agreed by the owner, 21 December 2026; card names only, never card numbers);
  - a count in the menu, assigning several at once, attachments on a waiting payment, undo after Discard;
  - a possible-duplicate warning for refunds, repeats and later bank imports;
  - an optional "save straight in" setting, off by default;
  - a demo scenario.
- **Change history.** Write large undo runs in bulk. Record linked transfers under the pairs' ledger if the ledger changed while the review window was open.
- **Attachments and statements.** Download the attachments of selected transactions as a zip; attach several files to selected transactions; import scanned (image-only) bank statements.
- **Bill scan in Tamil.** Tamil print is not read.

## Test on real devices (before release)

- **iPhone:** Tap to pay, Siri, app icon shortcuts, bill scan, backup before replace and reset, share after export, two-finger selection, card swipes, long press and its haptic tap, edge swipe back.
- **Android:** app icon shortcuts, bill scan, share after export, gestures, and a release build with unused resources removed (icons, splash, notifications).
- **App lock:** Face ID and fingerprint, passcode or screen-lock fallback, removing and re-enrolling each, one Android 8 to 10 phone if available, the cover over open dialogs, and the cover's look in light and dark (`PrivacyCover`).
- **Quick hide:** a Mac with Touch ID (cancel, wrong finger, lockout, lid closed on a dock, password fallback), a Mac without it, Windows, Linux, and the website passkey in Chrome, Safari and Firefox (set up, unlock, delete the passkey, "Erase and start fresh", restore a backup).
- **Feedback email:** the mail link on phones and in the desktop app.
- **Amount boxes:** the + - × ÷ = row on an iPhone and an Android phone (just above the keypad, the keypad stays open after a tap, turned sideways, in a window that scrolls), a comma-only keypad, and pasting an amount.

## Found while filming (28 December 2026)

- **Scan bills, while saving:** for a moment every row says "A purchase with the same date, payee and amount exists", because the check runs again on the entries just added (2.8.0, seen 31 December 2026). Stop checking once Add is pressed.
- **Search on a phone:** with a long sentence and several filters understood, "Apply all" can sit above the visible part of the short suggestion list, so it has to be scrolled to.

## Accessibility still to finish

- **Declare in App Store Connect → App Accessibility** after testing on a phone: Larger Text (built up to 200%) and Differentiate Without Color Alone (built).
- **Voice Control:** test every common task by voice, then declare it.
- **Re-check from the 3 December 2026 review** (not confirmed fixed): heading levels that skip; fields with only a placeholder (Currencies, Language); controls under 24px; filter chips clipped at phone width; `touch-action: manipulation` outside swipe cards.

## Owner

- Trader address in App Store Connect and Google Play: change to the Zeist postbox, between releases.
- Enter apps@imaginest.nl as the support email in the store consoles. Add spam filtering only if the address gets spam.
- Windows builds and checks, including trying Windows Hello with the website passkey inside Electron.
- A native speaker check of the Spanish, Dutch, Chinese and Tamil texts.

## At release time

- Version number, store text and submission.
- Upload the store screenshots, preview video and films remade for 2.7.0 (which file goes where: `documentation/STORE_LISTING.md`), and note there what was sent.
- Add a 2.7.0 chapter to the journey film once 2.7.0 is out.
- Re-rate bill scan on real bills (shop receipt, energy invoice, Dutch supermarket, US restaurant, Indian invoice, image-only PDF).
- Featuring nomination for a headline update, not a fix release: at least 3 weeks' notice, lead with privacy. Candidates: the command-line tool and watch apps.

## Set aside

- **Watch apps:** handled in a separate session.
- **Mac App Store:** not for now (owner, 25 December 2026). A no-build option is ticking "iOS Apps on Mac Availability" in App Store Connect; a native build needs a sandbox review of the Local API, MCP, folder sync and local AI.
- **Editing in tables:** parked in favour of click-to-filter.
- **Grouping transactions by date:** handy, not now.
- **Overview search box and filters:** kept as they are.
- **System-wide Quick hide shortcut:** only works while the app has focus; a global one can clash with other programs.
- **Quick hide in the Local API tests:** no request can switch it on; revisit if the API gets a way to lock.
- **Android verification window:** a secret migration run more than 30 seconds after unlocking waits for the next unlock; revisit if secrets get stuck.

## Known limits

- PDF bank statements in a currency with three decimals (Kuwaiti dinar) are not read: the reader looks for amounts with two. Use the bank's CSV file.
- Dates imported on the Transactions screen before the 2.7.0 fix may have day and month swapped (days 1 to 12). There is no automatic repair; re-import the file.
