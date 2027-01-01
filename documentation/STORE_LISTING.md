# Store Listing Text

Copy for the App Store and Google Play listings, version 2.0.0. Paste each block into the field named in its heading. Character limits are in brackets.

Rules both stores enforce:

- Apple text must not mention Android or Google Play, and Google text must not mention iPhone, iPad, Mac or the App Store.
- No prices, "free" claims or "best/#1" claims in the app name, subtitle or short description.
- No real company or product names other than the AI services the app connects to.

---

## Apple App Store

### Name [30]

```
Vaulted Money
```

### Subtitle [30]

```
Secure, private money tracker
```

### Promotional Text [170]

In use from 2.7.0 (set by the owner, seen live on 28 December 2026):

```
New year, new budget. Scan bills, import bank statement PDFs and plan every month right on your device. No sign-up, no cloud, no ads. AI only when you ask.
```

Used from 2.5.0 (14 December 2026):

```
New: scan a pile of bills and import bank statement PDFs, read right on your device. Still no sign-up, no cloud, no ads, and AI only when you ask.
```

Evergreen version, for when bills are no longer new:

```
Track spending, set budgets and search in plain English. Everything stays on your device: no sign-up, no cloud, no ads. AI is optional and off by default.
```

### Description [4000]

```
Vaulted Money is a personal finance app that keeps your money to yourself. There is no account to create and no server to trust: your books live on your device and work fully offline.

TRACK EVERYTHING IN ONE PLACE
• Accounts, transactions, payees, categories and sub-categories
• Several separate ledgers, for example personal and household
• Many currencies, with totals in the currency you choose
• Import bank statements from PDF or CSV, and export to CSV or PDF

BILLS AND STATEMENTS, READ ON YOUR DEVICE
• Scan a pile of bills at once: date, shop and total are filled in for you, and each bill stays attached to its transaction
• Import a bank statement PDF, even a password-protected one. Rows to check are marked in red and say why
• Read on your device. Only if you tap Ask AI on a bill is its text sent, and the app asks first

STAY AHEAD OF YOUR SPENDING
• Budgets that warn you before you overspend
• Smart create suggests budgets from your own history
• Scheduled transactions and a calendar for repeating payments
• Charts and simple reports that show where your money really goes

SEARCH THE WAY YOU TALK
Type "groceries over 50 last month" or "rent this year" and Vaulted Money works out what you mean, right on your device. It shows what it understood, and nothing is applied until you pick it. Plain-language search currently understands English.

PRIVATE BY DESIGN
• No sign-up, no tracking, no ads
• Encrypted backups you save wherever you like
• Optional sync between your own devices through a cloud folder you already use. Set a passphrase and the file is encrypted before it leaves the device, so the cloud service cannot read it. If two devices both changed, you choose which copy to keep.

AI ONLY WHEN YOU ASK
AI features are off by default. Switch them on to sort uncategorised payees with your own key from a provider you choose, or with a model running on your own Mac. Before anything is sent, Vaulted Money tells you exactly what goes and asks first: only payee and category names, never amounts, dates, accounts or notes. Ask AI to read a scanned bill and it sends that bill's text instead, again only after you say yes.

MADE FOR EVERYONE
• English, Spanish, Chinese, Dutch and Tamil. Possibility to port your own language
• Larger text, high contrast and reduced motion
• Full VoiceOver support
• Light and dark mode
• Made for iPad and iPhone Duo: open it up for list and details side by side

Vaulted Money is open source. You can read every line of code that handles your money.
```

### iPhone Duo launch wording (optional)

In use from launch until 2.5.0 (160 of 170 characters). Promotional text can change at any time without a new version, so switch back to the text above once Duo is no longer new:

```
Track spending and budgets privately: no sign-up, no cloud, no ads, AI is optional. Built for iPhone Duo too: open it up for your list and details side by side.
```

**Featuring → Nominations** in App Store Connect lets you ask Apple's editors to consider the app. Nominate "App Launch" for 2.0.0, either in the form or by importing Apple's CSV template (filled-in copy kept outside the repo; the app's Apple ID is 6837669703). Name: "Vaulted Money 2.0 launch". Platforms: iPhone and iPad. Short pitch:

```
Vaulted Money 2.0 is a private, offline money manager built for iPhone Duo: when opened, transactions and their details sit side by side, and the layout adapts when you open or close it. No account, no tracking; everything stays on the device. Plain-English search and optional AI with the user's own key.
```

Avoid "Ready for Duo" badges or Apple logos in images, and keep "iPhone Duo" out of the keywords: Apple's names may be mentioned in text, but not used as a badge or as search keywords.

### Keywords [100]

Separate with commas, no spaces. Words already in the name or subtitle are left out, since Apple indexes those anyway.

```
budget,expense,personal finance,spending,ledger,bills,savings,cash flow,privacy,categories,net worth
```

### URLs

| Field              | Value                                           |
| ------------------ | ----------------------------------------------- |
| Support URL        | https://github.com/nrajesh/vaulted.money/issues |
| Marketing URL      | https://vaulted.money                           |
| Support email      | apps@imaginest.nl                               |
| Privacy Policy URL | https://vaulted.money/privacy                   |
| Terms of use URL   | https://vaulted.money/terms                     |

The Terms of use page (`/terms`) can be added to store listings: put the URL in the description or the "License Agreement / EULA" field on the App Store, in the description on Google Play and the Microsoft Store, and on the Polar product page. The website build also writes a plain HTML copy (`dist/terms.html`), so crawlers that run no scripts can read it. It is optional and not yet entered anywhere. Have a lawyer check the wording first.

### Other fields

| Field              | Value                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------- |
| Copyright          | 2026 Rajesh Narayanan                                                                        |
| Primary category   | Finance                                                                                      |
| Secondary category | Productivity                                                                                 |
| Price              | €9.99 base price (Netherlands); paid apps need the Paid Apps agreement, bank and tax details |
| Availability       | All countries except China mainland (needs an ICP filing first)                              |
| Version            | 2.0.0, build 5                                                                               |

### App Privacy

**Published 7 December 2026 (with 2.4.0, build 14):** Data collected = Yes; Financial Info → Other Financial Info; not linked to the user; not used for tracking; purpose App Functionality only. The product page shows "Data Not Linked to You: Financial Info". It was "No, we do not collect data" before, which sat badly next to the AI disclosure after the rejections under 5.1.1(i) and 5.1.2(i). The reason for "Yes": payee, category and sub-category names go directly from the device to a provider the user picks, with the user's own key, after the user agrees, and the developer never receives them, but Apple may still count that as collection. The label is edited in App Store Connect and needs no build. See `documentation/APP_REVIEW_AI_CONSENT.md`.

### Age rating

Answer **None / No** to every question, including the extra questions in Apple's newer questionnaire (in-app controls, capabilities, medical or wellness topics). The app has no user-generated content shared with others, no web browsing, no gambling and no mature content. The result is **4+**.

### App Accessibility

Declare only what works for every common task:

| Feature                           | Declare | Why                                                                                                     |
| --------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| VoiceOver                         | Yes     | Labelled controls throughout                                                                            |
| Dark Interface                    | Yes     | Full dark theme                                                                                         |
| Sufficient Contrast               | Yes     | Text measured at 4.5:1 and outlines at 3:1 in both themes                                               |
| Reduced Motion                    | Yes     | Follows the system setting, with an in-app switch                                                       |
| Larger Text                       | No      | Apple asks for 200%; the app ignores the iPhone text size and its own setting stops at 125%. Fix in 2.1 |
| Voice Control                     | No      | Not tested yet                                                                                          |
| Differentiate Without Color Alone | No      | The calendar marks money in and out by colour only                                                      |
| Captions, Audio Descriptions      | No      | No video or audio content in the app                                                                    |

Apple lets you publish these only after a version is live: open App Accessibility and press **Publish** on launch day (the iPhone and iPad drafts are saved).

### Other App Store Connect answers

| Item                          | Answer                                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copyright                     | 2026 Rajesh Narayanan                                                                                                                                             |
| Content Rights                | No third-party content                                                                                                                                            |
| Export compliance             | Uses non-exempt encryption: No (standard OS encryption only); already answered by the build                                                                       |
| Version release               | Manual                                                                                                                                                            |
| Review contact                | The owner's own name, phone and email (filled in App Store Connect, not kept here)                                                                                |
| Apple Silicon Mac, Vision Pro | Off: the desktop app is sold on Polar, and the iPhone app is not tested on either                                                                                 |
| Apple School Manager discount | On (Apple's default; schools buying in volume pay half)                                                                                                           |
| DSA trader status             | Verified (November 2026) with the owner's private address. The KvK extract shows the Zeist postbox; switch to it after launch, since a change goes back to review |
| App Compliance (China)        | Security Assessment and AI-Generated Content say "Missing info" for China mainland; ignore them while China is not available                                      |

### App Review Information

- **Sign-in required:** No.
- **Contact:** the owner's own name, phone and email (kept in App Store Connect).
- **Attachment:** a screen recording from a physical iPhone, starting at launch (Apple asked for it after the first submission, Guideline 2.1 "Information Needed").
- **Notes** (answers Apple's six questions; 4000-character limit):

```
1. SCREEN RECORDING
Sent with an earlier version: recorded on a physical iPhone, with spoken commentary, from launch. It shows demo data, the dashboard, plain-English search, adding a transaction, budgets, the calendar, a CSV export, and the AI permission screen (see 7). There is no account, login, user-generated content or in-app purchase: it is a one-time paid download.

2. PURPOSE AND AUDIENCE
Vaulted Money is a private personal money manager for adults. It keeps transactions, accounts, budgets, recurring payments, a cash-flow calendar and reports on the device, with no account and no server.

3. HOW TO ACCESS THE MAIN FEATURES
No login or files are needed. Open the app, choose "Generate demo data", then open the ledger.
- Transactions: tap the search box, type "groceries in checking last month over 25", tap "Apply all", then "Done".
- Budgets, Calendar, Accounts, Reports, Backup: from the tabs and the menu.

4. EXTERNAL SERVICES
None are needed; the core features work offline. Optional, only when the person chooses:
- An AI provider the person picks, with their own API key (a hosted AI provider or a custom address), to suggest categories. See 7.
- Frankfurter (api.frankfurter.dev): exchange rates. No personal data is sent.
- The person's own cloud folder for sync, encrypted on the device first.
There is no developer server, analytics, advertising or payment processor.

5. REGIONAL DIFFERENCES
None. Available in English, Spanish, Chinese, Dutch and Tamil. Not offered in China mainland.

6. REGULATED INDUSTRY
A personal record-keeping tool. It does not connect to banks, hold or move money, or give advice, so no financial licence applies. Developer: Imaginest (sole trader, Netherlands, Chamber of Commerce no. 42086797).

7. AI DATA SHARING (Guidelines 5.1.1(i), 5.1.2(i))
AI is optional and off by default. Nothing is sent to an AI service until the person adds a provider and taps "Allow" on a short permission screen. It names the provider they picked and its address, lists what is sent (payee, category and sub-category names; the API key and a test message) and says amounts, dates, accounts and notes are never sent.
One exception the person asks for: "Ask AI" on a scanned bill sends the text read from that bill (including its amount, date and shop) to their provider, after its own permission screen that says so. The image or PDF itself is never sent.
To see it, no API key is needed:
a) Generate demo data and open the ledger.
b) More > "AI & agents" > "Turn on AI" > "Add AI provider".
c) Type any text as the API key and tap "Test Connection". The permission screen appears before any request. "Don't allow" sends nothing.
Permission can be withdrawn on the provider's card, by removing the provider, or by turning AI off. Privacy policy: https://vaulted.money/privacy ("Third-party AI services").

8. APP LOCK
Settings > "App lock" is off by default, so a reviewer never meets a lock screen unless they turn it on. When on, it asks for Face ID, a fingerprint or the device passcode (LocalAuthentication) before opening the app and before using the saved AI keys and passwords. Nothing is sent anywhere; Face ID data never leaves the device.

9. BILL SCAN AND STATEMENT IMPORT (new in 2.5.0)
Transactions > Actions > "Scan bills" reads photos or PDFs of bills on the device and fills in date, shop and total for the person to check. Transactions > Actions > "Import bank statement" reads a statement PDF on the device; a password, if the PDF has one, only opens it and is not saved. Nothing is sent anywhere unless the person taps "Ask AI" (see 7).
```

### App lock (in 2.4.0)

The App Review notes above already carry it as item 8 (Settings → App lock, off by default; Face ID, fingerprint or passcode through LocalAuthentication; nothing is sent anywhere). App lock itself changes nothing in App Privacy (nothing leaves the device; the label is set by the optional AI feature, see App Privacy above). Google Play Data safety is unchanged; the `USE_BIOMETRIC` permission needs no declaration form. Add a screenshot of the lock screen or the card if the listing mentions it.

### Quick hide (desktop and website, not released yet)

Not an iPhone or Android feature, so the App Store and Play listings do not change. For the Polar page, the Microsoft Store listing and the next GitHub release notes, add one line: "Quick hide: cover the whole app with one press (Ctrl or Cmd+Shift+L); unlock with Touch ID on a Mac, a passkey on the website, or a click. The Local API pauses while hidden." Privacy answers are unchanged (nothing leaves the device). Do not call it encryption or security: it is a privacy screen.

### What's New

Apple does not show this field for a first release. For the next version, use "Release notes for 2.4.0" in the Google Play section below.

### Screenshots and preview video

Where each file goes on the version page, tab **App Previews and Screenshots**. Paths are under `marketing/`. Each device slot takes up to 3 previews and 10 screenshots; upload screenshots in number order, because the first three show in search results.

| Slot in App Store Connect                | Files                                                                                    | How to make them                                  |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------- |
| iPhone with Dynamic Island: App Previews | `app-preview/out/vaulted-money-app-preview.mp4`                                          | `pnpm marketing:preview`                          |
| iPhone with Dynamic Island: Screenshots  | `store-screenshots/out/iphone63/en/` 01–07                                               | `pnpm marketing:screenshots`, then resize (below) |
| iPhone Duo                               | `store-screenshots/out/duoInner/en/` 01–07, then `duoOuter/en/` 01–03 (10 in total)      | `pnpm marketing:screenshots`                      |
| iPad 13" display                         | `store-screenshots/out/ipad13/en/` 01–07                                                 | `pnpm marketing:screenshots`                      |
| Apple Watch                              | Leave empty (no Watch app)                                                               |                                                   |
| Header and Search Results tab: Universal | `store-screenshots/out/appStoreHeader/universal.png` or `universal-swap.png` (5244×2950) | `node marketing/store-screenshots/header.mjs`     |

- **Remade 31 December 2026 for 2.8.0 and uploaded the same day (see "Status of 2.8.0"):** the iPhone, iPhone Duo, iPad and Google Play screenshot sets and the App Store header. They show day headings with totals, the next payment on each account, and red, orange and closed accounts. The box about missed payments is answered before the pictures are taken. The preview video and every film were remade from 2.8.0 as well, except the Siri video, which is a recording of a real iPhone and still true.
- **Remade 28 December 2026 for 2.7.0 and uploaded the same day (see "Status of 2.7.0"):** every screenshot set, the header, the preview video, the share card and all films. They match the current app, share one pretend date (Friday 18 December 2026) and one set of figures (`marketing/shared/pretend.json`), and keep the side menu out of frame. New: an image of payments waiting to be checked (last in the iPhone and Android phone sets) and store-only cuts of the film for Google Play and the Microsoft Store.
- **What each image shows:** 01 Overview, 02 plain-English search, 03 Accounts, 04 AI & agents, 05 Budgets, then on iPad 06 list and details side by side, and last the Calendar (06 on iPhone and the closed Duo, 07 on iPad and the open Duo). The iPhone ends with 07, "Paid? Note it now, sort it later." The open Duo set puts the closed and the open Duo together second, then search to Budgets (03–06) and the Calendar (07).
- **7 December 2026 (later):** the subtitle became "Secure, private money tracker", the homepage line since 3 December ("money tracker" is what people search for; "Private Vault, Open Code" said nothing about money). The header image and the Google Play feature graphic say it too. The lens now shows only on phones, and the iPad and Duo images leave out the two callouts under the AI caption so the screen has room. Calendar days show the bare count, as on phones. The open-Duo set's second image now shows the closed and the open Duo together (list when closed, list and details when open), in place of the list-and-details image. The desktop set (folder `desktop`, was `mac`) shows the app on a plain laptop with a keyboard and no maker's marks, for Polar, the Microsoft Store and the website alike.
- **Remade 6 December 2026** after the UI and wording audit (More menu, sidebar, settings tabs, "Repeats", invented payees). Each image now enlarges the feature it is about in a ringed lens over a soft teal and amber glow. The header and the preview video were remade too. Uploaded to Google Play on 7 December 2026 (see Graphics below); not yet to the App Store, whose review was still running. The Google Play promo video is now the new film; the old YouTube videos are unlisted.
- **Preview video (under 30 s):** brand opening → Overview → search "groceries in checking last month over 25" applied to the list → Budgets, tapping the first budget with spending through to its transactions → Calendar → AI switched on and the Add AI provider form → brand close. A short chapter card covers each cut.
- **iPhone Duo:** optional. Without it, Apple shows the iPhone images on Duo. Inner and outer images share one slot of 10: upload the open (`duoInner`) set 01–07 first, then the closed (`duoOuter`) 01–03. No Duo preview video or half-open (tabletop) images are needed.
- **Header and search results:** one universal image covers both: the app icon, name and subtitle in Apple's safe area, with app screens either side that may be cropped. Run `pnpm marketing:screenshots` first (it makes the captures), then `CHROME=… node marketing/store-screenshots/header.mjs`. Apple reviews these images separately; they show on iOS 27 and later.
- **Share card:** the link-preview image (`public/og-image.png`, also the Twitter card, 2400×1260) says "Secure, private money tracker" like the subtitle. It shows the Overview on a big light screen with the dark phone in front (a plain-English search turned into two filters), and lists the main points and the supported devices. Its address ends `?v=4` so sites that cached an older image fetch the new one; raise the number when the image changes again. `node marketing/readme/make.mjs --only share` remakes it.
- **Poster frame:** in Edit Poster Frame, pick a frame in the first two seconds, where the app icon and name show. The opening card says "Secure, private money tracker", like the subtitle. It cannot be changed after Apple approves the preview.
- **6.3" iPhone images:** App Store Connect asks for 1206×2622, while the tool makes 1320×2868 (`iphone69`). Resize with `for f in marketing/store-screenshots/out/iphone69/en/*.png; do sips -s format png -z 2622 1206 "$f" --out marketing/store-screenshots/out/iphone63/en/$(basename "$f"); done`.
- Apple uses the iPhone set for every smaller iPhone size.
- If the screenshot tool's own browser fails to start, run it with `CHROME="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"` in front.

---

## Google Play

**Current app (from 24 November 2026):** package `com.vaultedmoney.android`, in the **organisation** developer account "Imaginest, NL" (Google account admin@imaginest.nl, verified with D-U-N-S 473960705 and the imaginest.nl website through a DNS TXT record in Vercel; keep that record). Organisation accounts need no closed test, so the first release goes straight to Production. New app: https://play.google.com/console/u/2/developers/4878850358013753151/app/4975167201219820004/app-dashboard (developer ID 4878850358013753151, app ID 4975167201219820004, created as Paid; the account is the third signed-in Google account, `/u/2/`).

**Public listing:** https://play.google.com/store/apps/details?id=com.vaultedmoney.android

- Status on 24 November 2026: store settings, listing text, privacy policy, app access, ads, content rating (all "No"; same ratings as the old app), target audience 18+, government, financial features, health, Data safety, advertising ID, trader status and 173 countries (as the old app's closed test: all except China, Cuba, Iran, Sudan and Rest of World) are entered. Since then: payments profile (organisation, Imaginest), account group with the personal account and the 15% service fee, all 174 prices entered per country as in the old app, graphics uploaded. Family Library needs no setting: apps bought after July 2016 are shared automatically. Then: screenshots reordered to headline order, AI asset labels, promo video https://youtu.be/yE3uL3M3eL4, and a Production release draft (bundle 20000 from the library, Play App Signing, no closed test since organisation accounts are exempt). A read-only check of all 11 changes in Publishing overview found nothing blocking. The bank account in the payments profile was still "Verification pending" (needed for payouts, not for review). Pre-launch report languages: en-US, es-ES, zh-CN, nl-NL, ta-IN (neither app had a pre-launch report before review). Sent for review on 24 November 2026 (11 changes, Production full rollout of 2.0.0) with managed publishing on, so approval publishes nothing until "Publish" is clicked.

- Tax forms (payments profile → Manage tax information), **complete** on 12 December 2026: United States W-8BEN, approved (individual; Imaginest as DBA; treaty Netherlands, Article 13(1) copyright royalties 0% and Article 7(1) services 0%; paperless). Ireland, accepted (individual entrepreneur / sole proprietor, no treaty claim for now; switch to the treaty and upload a Belastingdienst _verklaring fiscale woonplaats_ once it arrives). Taiwan left empty (optional).
- Build the first release from the `v2.0.0` tag (what App Store build 5 is) with `applicationId "com.vaultedmoney.android"`; `pre-prod` and later versions already use it. The Java namespace and the iOS bundle ID stay `com.vaultedmoney.app`. Bundle: `release/android/VaultedMoney-2.0.0-20000-com.vaultedmoney.android.aab`, signed with the same upload key.
- Every setting below is entered again in the new app: listing, graphics, App content answers, prices per country, trader status, Family Library.

**Developer page (organisation account):** header image `2-brand-dark.jpg` (from the Imaginest desktop folder, not in the repository), website https://imaginest.nl, promotional text [140]:

```
Imaginest is an independent studio for photography, bespoke websites and privacy-friendly, offline-first apps. Made in the Netherlands.
```

**Old app (to retire):** "Imaginest" **personal** account, app ID 4973580024893380928, package `com.vaultedmoney.app`, which Play never lets another app use. Personal accounts must run a closed test with at least 12 opted-in testers for 14 days in a row before Production. Once the new app is live, stop its closed test, unpublish it and send testers the new link (they back up in the old app and restore in the new one, since the two cannot see each other's data). Leave the personal account dormant; rename it later so the organisation account can be called "Imaginest".

- **13 December 2026:** unpublished (Advanced settings → App availability), so no new user can find or install it. The closed test (Alpha) is paused; that change was sent for review the same day. Testers who already have it keep it but get no updates. Still to do: send testers the new link.

### App name [30]

```
Vaulted Money
```

The app is a money manager and account tracker, not only a budget app, so the name carries no tagline; the short description and tags cover budgeting.

### Short description [80]

```
Secure, private money tracker: budgets, bills, statements. Offline, no sign-up.
```

### Full description [4000]

```
Vaulted Money is a personal finance app that keeps your money to yourself. There is no account to create and no server to trust: your books live on your phone and work fully offline.

TRACK EVERYTHING IN ONE PLACE
• Accounts, transactions, payees, categories and sub-categories
• Several separate ledgers, for example personal and household
• Many currencies, with totals in the currency you choose
• Import bank statements from PDF or CSV, and keep encrypted backups

BILLS AND STATEMENTS, READ ON YOUR PHONE
• Scan a pile of bills at once: date, shop and total are filled in for you, and each bill stays attached to its transaction
• Import a bank statement PDF, even a password-protected one. Rows to check are marked in red and say why
• Read on your phone. Only if you tap Ask AI on a bill is its text sent, and the app asks first

STAY AHEAD OF YOUR SPENDING
• Budgets that warn you before you overspend
• Smart create suggests budgets from your own history
• Scheduled transactions and a calendar for repeating payments
• Charts and simple reports that show where your money really goes

SEARCH THE WAY YOU TALK
Type "groceries over 50 last month" or "rent this year" and Vaulted Money works out what you mean, right on your phone. It shows what it understood, and nothing is applied until you pick it. Plain-language search currently understands English.

PRIVATE BY DESIGN
• No sign-up, no tracking, no ads
• Encrypted backups you save wherever you like
• Optional sync between your own devices through a cloud folder you already use. Set a passphrase and the file is encrypted before it leaves the phone, so the cloud service cannot read it. If two devices both changed, you choose which copy to keep.

AI ONLY WHEN YOU ASK
AI features are off by default. Switch them on to sort uncategorised payees with your own key from a provider you choose. Before anything is sent, Vaulted Money tells you exactly what goes and asks first: only payee and category names, never amounts, dates, accounts or notes. Ask AI to read a scanned bill and it sends that bill's text instead, again only after you say yes.

MADE FOR EVERYONE
• English, Spanish, Chinese, Dutch and Tamil. Possibility to port your own language
• Larger text, high contrast and reduced motion
• Full TalkBack support
• Light and dark mode
• Tablet layout with list and details side by side

Vaulted Money is open source. You can read every line of code that handles your money.
```

### Release notes for 2.0.0 [500]

```
First release on Google Play.
• Budgets, bills, charts and reports, fully offline
• Search in plain English, right on your phone
• Encrypted sync through your own cloud folder; you choose which copy to keep if two devices changed
• Optional AI sorts payees with your own key, and asks before sending anything
• English, Spanish, Chinese, Dutch and Tamil. Possibility to port your own language
```

### Release notes for 2.8.0 [500]

Same text for the App Store and Google Play; the Microsoft Store gets the PC version. Polar uses the GitHub release notes. The version is 2.8.0: Android `versionCode` 20800, iOS build 39.

**App Store and Google Play**

```
Your calculator can take the day off.

Amounts
• Type 12.50+8.20 in the box, get the sum
• The right decimals for every currency

Scheduled
• Repeat on the 17th, or the last Friday
• Weekend? Move it to Friday or Monday
• Missed one? Add it, skip it or undo it

Accounts
• A warning before you dip below your limit
• Close old accounts, keep their history
• Daily totals, to see which day did it

Comfier
• Syncs when you open the app
• Plus security and usability updates under the hood
```

**Microsoft Store**

```
Your calculator can take the day off.

Amounts
• Type 12.50+8.20 in the box, get the sum
• The right decimals for every currency

Scheduled
• Repeat on the 17th, or the last Friday
• Weekend? Move it to Friday or Monday
• Missed one? Add it, skip it or undo it

Accounts
• A warning before you dip below your limit
• Close old accounts, keep their history
• Daily totals, to see which day did it

Comfier
• Syncs when you return to the app
• Plus security and usability updates under the hood
```

**Status of 2.8.0 (31 December 2026):** the GitHub release `v2.8.0` is published.

- **App Store:** submitted 31 December 2026, "Waiting for Review". Build 39 with every text above, checked on a freshly loaded page: the new header, 7 iPhone, 10 iPhone Duo and 7 iPad pictures, and the new preview (`app-preview-280.mp4`, cover image: the opening card). It goes live by itself after approval. 2.7.0 is the version on sale until then. Apple took about 15 minutes to process the preview; the cover image can only be chosen after that.
- **Google Play:** approved and published 31 December 2026 (4 changes): Production 20800 (2.8.0) to everyone with the 2.8.0 notes, and the phone and both tablet screenshot sets (names such as `play-phone-01-280.png`; picture 4 of each set is unchanged, so Play kept its older name). The texts, icon, feature graphic and promo video are unchanged. No device lost support. Google says it can take about an hour to show.
- **Microsoft Store:** 2.7.0 is skipped. Still to do on the draft of submission 4: packages of 2.8.0 built on the Windows PC, the 2.8.0 notes for PC, the new `windowsStore` screenshots and the new trailer (`vaulted-money-film-windows.mp4`), then submit.
- **YouTube:** every film is the 2.8.0 cut since 31 December 2026: the main film (https://youtu.be/HEs_pUwJAdY), "Vaulted Money for Android" (https://youtu.be/SePTb0cNSoA), the phone-and-desk film and ten demos; Siri is unchanged. All are public and in the playlist, in the same order as before. The 2.7.0 versions are unlisted and out of it. YouTube cannot swap the file behind a link, so every new upload has a new link. The New Year 2027 message is a Short of its own (https://www.youtube.com/shorts/5inS-zOsaX4, `marketing/showreel/final/vaulted-money-new-year-2027.mp4`).
- **Google Play promo video:** still the 2.7.0 Android film (https://www.youtube.com/watch?v=v6S0qjEAXlI, unlisted). A new link goes through Google's review like any listing change, so change it to https://www.youtube.com/watch?v=SePTb0cNSoA with the next release. Do not delete the old film before that.

### Release notes for 2.7.0 [500]

The App Store and Google Play get their own text, because Siri is iPhone only and Apple rejects mentions of Android. The Microsoft Store gets a PC version. Polar uses the GitHub release notes. The version is 2.7.0: Android `versionCode` 20700, iOS build 30.

**The bill photo reader is new** since 2.6.1 (the app is about 13 MB bigger and Tamil print is not read). Try a bill scan on a real Android phone, Windows and Linux before release.

**App Store**

```
Less typing, fewer "where did that go?" moments.

Adding
• Siri adds transactions. Well, opens the form
• Paid in a rush? Note it, sort it later
• Icon shortcuts, for the impatient
• One window for now and later

Bills
• Scheduled: see future balances, no crystal ball
• Photo scan is far better at totals; locked PDFs open

Safer
• Backup offered before a reset. Oops-proofing

Comfier
• Bigger text, for arms that won't grow
• Plus security and usability updates under the hood
```

**Google Play**

```
Less typing, fewer "where did that go?" moments.

Adding
• Paid in a rush? Quick note it, sort it later
• Icon shortcuts, for the impatient
• One window for now and later
• Duplicate, tweak, done. Hello, coffee

Bills
• Scheduled: see future balances, no crystal ball
• Photo scan is far better at totals; locked PDFs open

Safer
• Backup offered before a reset. Oops-proofing

Comfier
• Bigger text, for arms that won't grow
• Plus security and usability updates under the hood
```

**Microsoft Store**

```
Less typing, fewer "where did that go?" moments.

Adding
• One window for now and later
• Duplicate, tweak, done. Hello, coffee
• Commas welcome in amounts

Bills
• Scheduled: see future balances, no crystal ball
• Photo scan is far better at totals; locked PDFs open

Safer
• Backup offered before a reset. Oops-proofing

Comfier
• A command line tool, for people who think in terminals
• Bigger text, for arms that won't grow
• Plus security and usability updates under the hood
```

### Release notes for 2.6.1 [500]

Same text for Google Play ("Release notes") and the App Store ("What's New"). Polar and the Microsoft Store: use the GitHub release notes. 2.6.0 was submitted to all three stores on 17 December 2026.

**One native plugin changed** since 2.6.0: `@capawesome/capacitor-file-picker` went from 8.1.1 to 9.0.0 (Capacitor 9.2.0 and Electron are as before). The app uses it only to choose the backup and sync folder, so after any build with it, check on a real iPhone and Android phone that choosing a folder still works and the folder is still there after restarting the app. The iOS and Android builds must be made after `pnpm build:app` and `cap sync`. The version is 2.6.1: Android `versionCode` 20601, iOS build 17.

```
Same money, fewer surprises.

Dates and schedules
• Travel without losing a day
• Schedules that start today run today
• Editing a repeat keeps expenses as expenses
• Scheduled transfers post once

Transfers
• New switch: a payee named like your account can be a normal payment
• One-off currency transfers post correctly
• Linked transfers name the other account

Clearer
• Long notes show in full on phones
• Messages disappear on their own
• Plus security and usability updates under the hood
```

**Status of 2.7.0 (28 December 2026):** the GitHub release `v2.7.0` is published. Every field was checked on a freshly loaded page.

- **App Store:** waiting for review (submitted 28 December 2026): build 30, the description, What's New, keywords and review notes for 2.7.0, seven iPhone, ten iPhone Duo and seven iPad pictures, the new header and the new preview video with its opening card as the poster frame. Set to go live automatically after approval (owner's choice; it was manual before).
- **Apple featuring nomination:** submitted 28 December 2026 as "Vaulted Money v2.7.0: private money, less typing" (App Enhancements). The dates were changed the same day to 29 December 2026 to 5 January 2027, because the app goes live as soon as it is approved.
- **Google Play:** in review (sent 28 December 2026, 6 changes): Production 20700 (2.7.0) with the 2.7.0 notes, the full description, phone and both tablet screenshot sets, and the Android film. Managed publishing is on, so approval publishes nothing until "Publish". One warning: a larger download; no device lost support. **Update 29 December 2026:** Play Console shows nothing in review and "Last published on December 28, 2026", so 2.7.0 is live. A test build of 2.8.0 (version code 20790) is on **internal testing** for two testers; 20800 is kept for the release. 20791 and 20792 were built but not uploaded. **Update 31 December 2026:** 20794 (the same code as iPhone build 38 on TestFlight) is live on internal testing, after 20793 earlier that day.
- **Microsoft Store:** submission 4 is a draft, not submitted. Saved: the description ("Scheduled transactions and a calendar for repeating payments"), the 2.7.0 notes for PC, the screenshots, hero picture and trailer. Still to do: replace the 2.6.0 packages with 2.7.0 ones built on the Windows PC, then submit. After certification it waits for "Publish now".
- **YouTube:** 13 new videos are public since 28 December 2026, and the playlist the homepage links to holds only current ones. The six demos of 14 December 2026 they replace are private. **31 December 2026:** "Phone for every day, desktop for big ideas" (https://youtu.be/n9HFFLBG6-0, the wide `marketing/showreel/final/vaulted-money-pocket-desk.mp4`) is public and in the playlist. The vertical cut is not uploaded.

**Status of 2.6.1 (26 December 2026):** done in the App Store and Google Play; the Microsoft Store packages wait for the Windows PC. the GitHub release `v2.6.1` is published (on `main` commit `c4e19b0f`) and Polar has the Mac and Linux files. The pictures, name, subtitle and keywords are unchanged: the iPhone and iPad slots keep the 2.6.0 pictures.

- **App Store:** submitted 25 December 2026 and approved by Apple on 26 December 2026 (App Store Connect notification: "The status of version 2.6.1 has changed to Ready for Distribution"; the live page shows iOS 2.6.1 (17) with the new What's New): version 2.6.1 with build 17 and the What's New above. Version 2.6.0 was released, so 2.6.1 was created first with the + next to iOS App.
- **Google Play:** submitted 25 December 2026 (submission 6, Production 20601): bundle `app-release.aab` built in Android Studio with the upload key, release notes as above between the `<en-US>` tags. Approved by Google and published the same day (Submission activity shows "Published"; managed publishing, so the owner pressed Publish). The store listing was not changed.
- **Microsoft Store:** 2.6.0 passed certification on 25 December 2026 and the owner published it (Partner Center showed submission 3 "In publishing"). Not built for 2.6.1: the Windows PC is away for about one to two weeks, so the 2.6.1 packages wait until then.

### Release notes for 2.6.0 [500]

Same text for Google Play ("Release notes") and the App Store ("What's New"). Polar and the Microsoft Store: use the GitHub release notes. 2.5.0 is live on Google Play (published 16 December 2026) and the Microsoft Store; Apple has approved 2.5.0 too, so iPhone 2.6.0 (build 16) can be submitted.

**Native dependency:** 2.6.0 adds `@capacitor/device` (exact device model and OS version in the diagnostics and bug report). The iOS and Android builds must be made after `pnpm build:app` and `cap sync`, so they include it. The model stays on the device and goes nowhere unless the user pastes it, so the privacy answers (App Privacy, Data safety) do not change.

```
Fewer chores, more answers.

Smarter money
• Smart schedules spot repeating bills and say how sure they are
• Budget ideas from what you spend, one tap to accept
• A Balance column after each transaction
• Search understands how you talk

Backup and sync
• Pull down to sync your devices
• Backup and data on one tidy page
• Scheduled backups reach your chosen folder

Clearer
• Terms of use in plain words
• Bug reports carry your exact version
• Plus security and usability updates under the hood
```

**Status of 2.6.0 (17 December 2026):** the GitHub release `v2.6.0` is published and Polar has the Mac and Linux files. Every field was checked on a freshly loaded page before each submit.

- **App Store:** submitted 17 December 2026, approved and released the same day (App Store Connect shows "Ready for Distribution"): version 2.6.0 with build 16 (App Information name and subtitle and the keywords unchanged, What's New as above). The standard Apple EULA stays; the Terms page is not linked from the listing.
- **Google Play:** submitted 17 December 2026 (submission 5, Production 20600): bundle built in Android Studio with the upload key. Managed publishing is on, so click Publish after approval. Published the same day: Play Console shows 20600 (2.6.0) "Available on Google Play", full rollout.
- **Microsoft Store:** submitted 17 December 2026 (submission 3): the 2.6.0 x64 and arm64 `.appx` packages, 2.5.0 packages removed, "What's new" and seven search terms entered. Passed certification and published on 25 December 2026.

### Release notes for 2.5.0 [500]

Written to the release-notes standard in `documentation/CLAUDE.md` (Builds and releases): what users get, with a smile.

Paste the same text into Google Play ("Release notes") and the App Store ("What's New"). Polar and the Microsoft Store: use the GitHub release notes.

```
A fresh new look, and that shoebox of receipts can finally retire.

Bills and statements
• Scan a pile of bills at once: date, shop and total fill themselves in, and each bill stays with its transaction
• Drop in a bank statement PDF, password and all; anything fishy turns red and says why
• Both are read on your device; AI joins in only if you ask

A new coat of paint
• Tidier, roomier screens: less scrolling, one Filters button on phones
• Plus security and usability updates under the hood
```

#### Send with 2.5.0 (one review per store)

Sent on 14 December 2026; every field was checked on a freshly loaded page against this file before each submit.

- **App Store:** in review (submitted 14 December 2026). Subtitle "Secure, private money tracker" (App Information, not the version page; it was missed on the first submit, so 2.5.0 was pulled and resubmitted), keywords as above (the live list still had "expense tracker" and no "net worth"), the 2.5.0 description, promotional text and What's New, the remade iPhone, iPad and Duo screenshots, header, a new preview video (28.4 s; the old one opened with the retired tagline "Private Vault, Open Code") and build 15. Release option left as it was for 2.4.0. The poster frame cannot change after approval.
- **Google Play:** in review (sent 14 December 2026, 8 changes): Production release 20500 (2.5.0) with the 2.5.0 notes, plus the listing draft of 13 December 2026 (tagline in the short description, full description, feature graphic, phone and tablet images, new promo video). Managed publishing is on, so approval publishes nothing until "Publish". Data safety already matches Apple's label (checked 14 December 2026, see below). Play warned that the download grew (about 18 MB to 24 MB, the bill and statement reading); no device lost support.
- **Microsoft Store:** in certification (submitted 14 December 2026, submission 2): the 2.5.0 x64 and arm64 `.appx` packages (built on Windows, see `MICROSOFT_STORE.md`), the description in PC wording with the backup note, the 2.5.0 notes adapted for PC, the tagline as short description and first feature, and the three `windowsStore` screenshots. After certification it waits for "Publish now".
- **Polar:** live with 2.5.0 since 14 December 2026: Mac (Apple silicon and Intel) and Linux (deb and AppImage, x64 and arm64) installers and `SHA256SUMS.txt`; the nine 2.4.0 files are archived. The release run's own upload failed (Polar refused `organization_id` with an organization token), so the installers were rebuilt from the tag and sent with **Upload an earlier build to Polar** (see `SETUP.md`). The Polar product text says macOS and Linux.
- The camera text for bill scanning is already in the iOS app (`NSCameraUsageDescription`).
- **Privacy:** "Ask AI" on a scanned bill sends that bill's text (amount, date, shop, any account numbers) to the person's own provider after they allow it. The privacy policy (updated 14 December 2026) and the App Review notes now say so. Before submitting, review Apple's App Privacy label: consider adding **Purchases → Purchase History** (not linked, no tracking, App Functionality) next to Financial Info. Match Google Play's Data safety (Financial info → Purchase history) at the same time. Not added for 2.5.0: both stores declare Other financial info only.

### Release notes for 2.4.0 [500]

Paste the same text into Google Play ("Release notes") and the App Store ("What's New"). Polar has no release-notes field: desktop buyers see the GitHub release notes. 2.4.0 is the first version after 2.3.3, which went to review only (the store listings still show 2.0.0 until a version is approved).

```
Your money, safer and easier to read.
• App lock on iPhone and Android: Face ID, fingerprint or passcode
• AI asks first: a short screen names who gets your data before anything is sent, and you can withdraw it any time
• Clearer screens, larger text that fits on phones, and better keyboard and screen-reader support
• Totals now say which period they cover
• Search keeps its own filters for each ledger
• Backups never carry your AI keys or passwords
```

### Store settings

| Field          | Value                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------- |
| Category       | Finance                                                                                         |
| Tags           | Personal finance, Finance (Play has no budgeting, expense, money or accounting tags)            |
| Email          | apps@imaginest.nl                                                                               |
| Phone          | None                                                                                            |
| Website        | https://vaulted.money                                                                           |
| Privacy policy | https://vaulted.money/privacy                                                                   |
| Paid           | Chosen when creating the app; once published, a free Play app can never become paid             |
| Countries      | All Play offers (China has no Google Play); the "Select countries" task unlocks after a release |

### Prices

Play prices match the App Store price of each country, taxes included: €9.99 in the euro countries, £8.99 in the UK, $8.99 in the US, CHF 8.00, ¥1,500, R$39.90 and so on. The source is the App Store Connect price export (three CSVs: current prices that may adjust automatically, manually adjusted prices, and prices ending on Dec 3, 2026).

**Family sharing:** one purchase covers the family on both stores, at the same price. Neither store has a separate family price for a paid app. On the App Store, Family Sharing is always on for paid apps. On Play, the listing shows "Eligible for Family Library" (checked on Nov 23, 2026), so it is on, and Play does not let it be switched off again. A family price would need a free app with two in-app purchases, which is not planned.

- Do not set one euro base price and let Play convert it. Play treats it as the price before tax, so €9.99 became €11.99 in every country with VAT. Edit each country instead.
- Where Play bills in another currency than Apple (Apple's USD countries such as Algeria, Argentina, Kenya and Ukraine, and Bosnia and Serbia, where Apple uses euros), Play's converted price is kept.
- Countries Play sells in that the App Store export lacks follow the nearest App Store price: Monaco, San Marino and Vatican City €9.99, Liechtenstein CHF 8.00, Gibraltar £8.49, and $8.99 in Aruba, Comoros, Djibouti, Eritrea, Guinea, Haiti, Samoa and Somalia. Montenegro (€7.99 on the App Store) is not in Play's price table.

### Testing a paid app

Testers in closed and open tests must buy a paid app; only internal testers install it free. A country's price cannot be €0. To let the 12 closed testers in for free, use promo codes (Monetize with Play → Promo codes; up to 500 a quarter). The page is open before launch, but whether codes work while the app is still a draft is unconfirmed. Fallback: set the lowest allowed price in the testers' countries during the test, then restore the prices above before applying for Production.

Status (22 November 2026): version 2.0.0 (version code 20000) is live on **internal testing** (list "Vaulted Money internal"); it installs and runs from Play on a Pixel emulator. Production needs the closed test first.

The store listing, App content declarations and category were first sent for review on 22 November 2026; that submission was cancelled automatically when the closed test was submitted, and everything went into one review (submission 2, 22 November 2026, "In review"), with managed publishing off. Approval publishes nothing publicly: it replaces "Unrated" with PEGI 3 and the temporary name with Vaulted Money for testers, and makes the closed test live for its testers. Submission 2 was published on 22 November 2026.

Submission 4 (23 November 2026, store listing only; submission 3 was cancelled and replaced by it) changes the app icon to the opaque one and the phone and tablet screenshots. It was published on 23 November 2026. The old app was never in Production, so it has no Unpublish option; it is visible only to its internal and closed testers. To retire it, pause the Closed testing – Alpha and Internal testing tracks (track → Manage track → Pause track); testers keep the installed app and their data. Both tracks were paused on 24 November 2026.

**12 testers for 14 days** applies to each new app on this personal account, not once per account. An app that has production access does not need it again for updates. An organisation account (for example under Imaginest's KvK number) is exempt.

**Organisation account (in verification).** On 23 November 2026 an organisation developer account was opened for Imaginest. It uses the Google account admin@imaginest.nl (no Gmail inbox; mail goes to the imaginest.nl mailbox), the developer name "Imaginest, NL" ("Imaginest" is taken by the personal account), contact email apps@imaginest.nl, and D-U-N-S 473960705 (Imaginest, Kwikstaartlaan 42 Box G0996, 3704 GS Zeist; found free with Apple's D-U-N-S lookup). The KvK extract was sent as proof of the organisation, with the owner's passport for identity. The personal account was declared as another account used with Play Console.

Plan once it is approved: move Vaulted Money there with Play's app transfer (the package name cannot be reused in a new app, so a transfer is the only way), then rename the personal account and call the organisation account "Imaginest". Check whether a transfer before the 14-day test ends would skip the test; otherwise launch first and transfer afterwards. Apple most likely won't accept an eenmanszaak as an organisation. On 23 November 2026 Apple Developer Support was asked (Membership and Account → Other Membership or Account Questions) whether it can convert the individual membership for Imaginest, and asked not to convert before Vaulted Money is released. Until Apple answers, the App Store account stays individual.

**Closed testing – Alpha:** 173 countries (all Play offers), release "Vaulted Money v2.0.0" with bundle 20000 from the library and the same notes, full rollout to the email list "Vaulted Money closed testers", feedback to apps@imaginest.nl. Opt-in link: https://play.google.com/apps/testing/com.vaultedmoney.app. The internal list keeps only the owner's account, so every tester follows one path: opt-in link, promo code, install. Only closed-test testers count towards the 12 testers for 14 days, and each tester's 14 days start when they opt in.

**Message to testers** (one code each; send only after the closed test is approved):

> Thanks for helping! Vaulted Money is my private money-manager app: accounts, budgets and bills, fully offline, no sign-up. Google needs 12 people to test it for 14 days in a row before it can go on the Play Store.
>
> 1. Join the test on your Android phone, in Chrome: https://play.google.com/apps/testing/com.vaultedmoney.app and tap Become a tester. Use the same Google account in Chrome and in the Play Store.
> 2. Get the app free with your personal code (it normally costs €9.99): https://play.google.com/redeem?code=[CODE], or Play Store → profile picture → Payments & subscriptions → Redeem code. Please don't share the code.
> 3. Install from the link in step 1.
>
> Open it now and then over the next 14 days (Generate demo data on the first screen lets you try everything), please don't leave the test before [date], and tell me anything odd or broken (reply, or apps@imaginest.nl). If Play says "Item not found", wait an hour and try again.

- **Testers must be adults.** An unsupervised under-18 account on a certified Pixel 10a saw "This item isn't available", while an adult account on the same phone got the Install button. Until Google reviews the app it shows as "Unrated", and it is paid; Google limits both for minors.
- **Chrome and the Play Store must use the same Google account** when opening the test link; mixing accounts gives "Item not found" or a blank sheet. A tester who leaves and rejoins may see "Something went wrong on our end" for a while.
- Promo codes: batch "Vaulted Money Promo 1", 25 codes, valid until 31 December 2026 (codes kept outside the repository). Internal testers don't need one.

Console links (old app): the personal account is the second signed-in Google account in the browser, so links use `/u/1/` (for example https://play.google.com/console/u/1/developers/9063481855871569660/app/4973580024893380928/tracks/internal-testing).

### App content answers

| Page               | Answer                                                                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Privacy policy     | https://vaulted.money/privacy                                                                                                                       |
| Ads                | No                                                                                                                                                  |
| App access         | "No part of your app is restricted". This option has no instructions field, so the Apple review note is not used.                                   |
| Content rating     | Category "All Other App Types"; No to everything; email apps@imaginest.nl. Result: PEGI 3, ESRB Everyone, USK 0.                                    |
| Target audience    | 18 and over                                                                                                                                         |
| Data safety        | Financial info → Other financial info, collected, not shared, optional, App functionality; encrypted in transit. Matches Apple. See the note below. |
| Financial features | "My app doesn't provide any financial features". Play lists no budgeting option; its categories are banking, loans, payments, trading and advice.   |
| Trader status      | Yes (the account is a trader); Terms of Service URL left empty.                                                                                     |
| Government app     | No                                                                                                                                                  |
| Health             | "My app does not have any health features"                                                                                                          |

**Data safety.** Google counts data "transmitted off device from your app" as collected, "irrespective of whether data is transmitted to you or a third-party server"; only on-device and end-to-end encrypted data are exempt. The optional AI feature sends payee and category names to the provider the user picks, so a reviewer may call that collection. Play first said "none". On 14 December 2026 the live Play page was checked and already declares the same as Apple's label (7 December 2026): Financial info → Other financial info; collected, not shared (the user starts the transfer after an in-app consent); optional; not ephemeral; for App functionality; encrypted in transit; deletion requests No.

### Graphics

Made by `pnpm marketing:screenshots`, in `marketing/store-screenshots/out/`:

| Play asset                 | Folder             |
| -------------------------- | ------------------ |
| App icon 512×512           | see the note below |
| Feature graphic 1024×500   | `playFeature/en/`  |
| Phone screenshots          | `playPhone/en/`    |
| 7-inch tablet screenshots  | `playTablet7/en/`  |
| 10-inch tablet screenshots | `playTablet10/en/` |

**App icon:** use the iOS icon, made 512×512 and opaque, so the listing shows the same dark navy square as the home screen and TestFlight. Do not upload `public/icon-512.png`: it is transparent, so Play shows a small mark on white. Make it with `sips -s format png -Z 512 ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png --out play-icon-512.png` (that icon has no transparent pixels).

The images were remade on 6 and 7 December 2026 after the UI and wording audit. The 7 December set was not in fact on Play: on 13 December the live listing still had the 24 November images and the old video. That day the `store-uploads-2026-12-07b.zip` set (feature graphic, phone and both tablet sets, uploaded with names such as `phone-01-1213.png` so the sets can be told apart in the asset library) and the new film (https://www.youtube.com/watch?v=mHIwJSJ8LEU) were saved to the listing as a **draft**, not sent for review. The owner will send them for review together with the next release.

**AI asset declaration** (Store listing → Review): "Label assets as created or edited using AI", with only the **icon** labelled. Until 14 December 2026 every asset was labelled; feedback was that a "made with AI" line on screenshots puts people off, and the screenshots and feature graphic are captures of the real app with written headlines, so from 2.5.0 they carry no label. Foldable screenshots are left empty.

On 14 December 2026 (2.5.0) the phone and both tablet sets were replaced with that day's captures (names such as `phone-01-1214.png`), in headline order; the feature graphic was unchanged. Saved to the listing, not sent for review: it goes with the 2.5.0 release.

Upload screenshots in headline order: 1 "Your money never leaves your device", 2 "Ask it like you'd say it", 3 "Your money. Your labels. Your rules.", 4 "AI when you want it", 5 "Every budget at a glance", 6 "Room to breathe on big screens" (tablets only), 7 "Bills on the calendar". The phone set skips 6 and ends with "Paid? Note it now, sort it later."

**Remade 28 December 2026 for 2.7.0:** all three screenshot sets, sent for review that day. The feature graphic came out identical to the live one, so it was left alone. The promo video for Google Play is now its own cut, `marketing/showreel/final/vaulted-money-film-android.mp4`, which shows only an Android phone and tablet. It is on YouTube (public) since 28 December 2026: https://www.youtube.com/watch?v=v6S0qjEAXlI. The listing sent for review uses that address, in place of the film above, whose video is now unlisted. Do not delete the old video until 2.7.0 is published.

**Remade 31 December 2026 for 2.8.0:** all three screenshot sets, sent for review that day. The feature graphic came out identical again and was left alone. Uploading a set at once shuffles its order: untick the pictures and tick them again in headline order, then press the attach button.

---

## Microsoft Store

Windows packages for the Microsoft Store, published by Imaginest. Account, package identity, how the package is built and how to submit it: `MICROSOFT_STORE.md`.

| Field          | Value                                                                |
| -------------- | -------------------------------------------------------------------- |
| Name           | Vaulted Money (reserved 3 Dec 2026)                                  |
| Category       | Personal finance                                                     |
| Description    | The Google Play full description, plus the backup note below         |
| Privacy policy | https://vaulted.money/privacy                                        |
| Price          | €9.99 in the Netherlands, one-time; paid prices vary by country      |
| Status         | Live; public listing: https://apps.microsoft.com/detail/9PHL3WTBL6C4 |

Backup note for the end of the description: "Your data is stored only on this PC. Make a backup (Backup in the menu) before you uninstall the app or move to a new PC, because uninstalling removes the app's data."

**Images and video, made 28 December 2026 for 2.7.0, saved in the draft of submission 4:** the three `windowsStore` screenshots, a 16:9 hero picture (3840×2160, the shield and two Windows windows, without the app's name, which Microsoft requires before a trailer can play at the top), and a trailer that shows only a Windows window, `marketing/showreel/final/vaulted-money-film-windows.mp4` (1920×1080, 49 seconds; the uploaded copy is compressed to 9 MB), with its closing card as the thumbnail. Never use the main film here: it shows other systems' devices (policy 10.1.1.3).

## Desktop app on Polar

The desktop app for macOS and Linux is sold only through Polar; Windows is sold only through the Microsoft Store (from 2.5.0), not the Mac App Store. The Mac App Store is planned for 2.1. Polar is the merchant of record and handles EU VAT. Seller: Imaginest (eenmanszaak, Netherlands), support apps@imaginest.nl.

### Product

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Name         | Vaulted Money Desktop                                                                                                                          |
| Type         | One-time purchase, no subscription                                                                                                             |
| Price        | €9.99 in the Netherlands, **tax included**; paid prices vary by country (set on the price itself, not left to the organisation default)        |
| Delivery     | Polar file downloads: Mac (Apple Silicon and Intel), Linux (Windows: Microsoft Store only, from 2.5.0)                                         |
| Licence keys | None. The app is MIT-licensed and free to build, and there is no Vaulted Money licensing or update server, so there is no in-app licence check |
| Updates      | Buyers download new versions from their Polar customer portal. There is no automatic in-app updater, because it would have to phone home       |

Description: One-time purchase of the Vaulted Money desktop app for macOS and Linux. Private and offline: your data stays on your computer. On Windows, get Vaulted Money from the Microsoft Store. (Then the YouTube link and "Which file do I download?", a list of the Mac and Linux files.)

Pictures and film (28 December 2026, for 2.7.0): the three pictures of the `desktop` screenshot set, in order, then the app icon. Polar takes pictures only, no video, so the description links to the YouTube playlist, which opens with the main film: https://www.youtube.com/playlist?list=PLPfgQfQ1__k8. Pictures 2 and 3 were redrawn that day without a pale frame around the laptop; use a fresh `pnpm marketing:screenshots --set desktop`, not the copies in the 2.7.0 release zip.

### Price check (sandbox, checked 22 Nov 2026)

A Dutch buyer saw subtotal €9.99, taxes (included) €1.73, total €9.99. This matches the App Store and Google Play. Google Play first added Dutch VAT on top (€11.99), so check the total again in the live checkout before announcing it.

### Live setup

| Item                     | Value                                                                     |
| ------------------------ | ------------------------------------------------------------------------- |
| Live checkout link       | https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB |
| Buyer portal (downloads) | https://polar.sh/imaginest/portal                                         |

### Status

| Step                                                                              | Status                                                                                                                                                                |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sandbox product, file downloads and test purchase                                 | Done (22 Nov 2026)                                                                                                                                                    |
| Installers from `main` (2.0.0, App Store build 5)                                 | Done: Mac signed and notarised, Windows and Linux built on GitHub's machines (Windows unsigned, SmartScreen warns on first launch)                                    |
| Live product and checkout link                                                    | Created; €9.99 tax included in the Netherlands, prices vary by country                                                                                                |
| Live file downloads (8 installers)                                                | Uploaded                                                                                                                                                              |
| Polar organisation review                                                         | Approved (22 Nov 2026)                                                                                                                                                |
| README link, "which file" guide and website buy button                            | In the PR to `pre-prod`; live after it reaches `main`                                                                                                                 |
| Live checkout total for a Dutch buyer                                             | Checked 22 Nov 2026: subtotal €9.99, taxes (included) €1.73, total €9.99                                                                                              |
| In-app "Check for updates" (opens the buyer portal on click, no background check) | Idea for 2.1                                                                                                                                                          |
| Polar files for the latest release                                                | Uploaded by the release workflow: Mac and Linux installers and `SHA256SUMS.txt` (no Windows from 2.5.0); first automatic upload was 2.5.0, through the retry workflow |

GitHub releases 2.1.0 to 2.3.3 are published (1–3 December 2026). From 2.3.0 the Mac apps are notarized; from 2.3.1 the DMGs are too, and the Android APK is signed with the GitHub release key. 2.3.2 fixes the Windows app, which crashed at start in every earlier release. 2.3.3 adds the AI permission screen for App Review and renames the desktop app and its data folder to "Vaulted Money". The App Store, Google Play and Polar still offer 2.0.0.

### Desktop file names (from 2.1)

From 2.1 the desktop files have no spaces: `Vaulted-Money-<version>-mac-arm64.dmg`, `Vaulted-Money-<version>-win-x64.exe`, `Vaulted-Money-<version>-x86_64.AppImage` (the Linux files leave out the system name, which AppImage catalogues ask for). The 2.0.0 files on Polar keep their old names; upload the new names as the 2.1 files and remove the old ones.
