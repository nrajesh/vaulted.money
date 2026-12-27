# Store Readiness

The pre-submission audit for the Apple App Store (iOS and macOS) and Google Play (Android), written after the November 2026 UX polish. Use the checklist in section 3 on a real device before each submission.

Version checked: 2.5.0 (iOS `MARKETING_VERSION` 2.5.0, build 15; Android `versionCode` 20500, `targetSdkVersion` 36).

## 1. The five biggest friction points, and what changed

| #   | Friction point                                                                                                                                                                       | Fix                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Three hand-written menus (desktop sidebar, phone bottom bar, an unused phone sheet) drifted apart. "More" never showed as selected, and Calendar and AI were hard to find on phones. | One shared menu list (`src/components/navigation/navConfig.ts`) drives every menu, with one rule for which item is selected. "More" is selected when the page lives behind it. |
| 2   | Menus were grouped by how the app is built ("Management", "Configure", "Setup"), so Budgets sat under "Configure".                                                                   | Groups by intent: Everyday, Plan & understand, Organise, AI & connections, and More options (folded away).                                                                     |
| 3   | Technical labels: Vendors, Scheduled Transactions, Essential/Advanced, Analytics, Data, MCP.                                                                                         | Plain labels with 5–8 word subtitles: Payees, Scheduled transactions, Simple/Detailed reports, Charts, Your data, Connect other AI apps.                                       |
| 4   | Phone action bars held up to seven same-weight buttons, duplicating the floating + button.                                                                                           | One main button plus an "Actions ▾" menu in which every item has a one-line explanation (Reports use an "Export ▾" menu).                                                      |
| 5   | Help was a step-by-step tour that broke when buttons moved, and the app had no display settings.                                                                                     | A help drawer: tips for the current screen, User Guide previews, text size, high contrast and reduce motion, plus an "Ask AI" guide. ⓘ tips sit beside advanced features.      |

## 2. Store-specific items

### Done in code

- **Permissions:** the app asks for none. Files are opened and saved through the system document picker (`@capawesome/capacitor-file-picker`, `@capacitor/filesystem`), which needs no permission on iOS or Android. The Android manifest declares only `INTERNET`. The iOS privacy manifest declares no tracking and no collected data.
- **Donations** are hidden in the iOS and Android builds (`notNative` in the menu config), as the stores require their own payment systems for in-app payments.
- **Unfinished features:** the report "Excel" export only showed "not yet implemented", so it was removed (App Review 2.1). Report export stays hidden on phones, as before.
- **Accessibility:**
  - Every slide-up panel now has a real screen-reader name; it used to announce "Sheet Title".
  - Panel close buttons are 44×44px.
  - Icon buttons get a 48px touch area on touch screens.
  - Tips open with Enter and close with Escape, and focus returns to the ⓘ.
  - Text scales to 125%, and high contrast strengthens text, borders and control outlines.
- **Empty states** on Transactions, Accounts, Categories, Payees and Scheduled transactions say what to do next. Budgets already did.
- **CSV safety:** the report CSV export now neutralises spreadsheet formulas, like the other exports.

### Decided by the owner (November 2026)

1. **AI data sharing (App Review 5.1.1(i) and 5.1.2(i)): built, reworked after the 2.0.0 (5) rejection.** Apple's reviewer did not see the permission question in 2.0.0 (5): it only appeared after adding a provider with a working API key and starting "Categorize Missing", and it named the provider but not its address. Now:
   - **One permission screen per address** (`src/utils/aiConsent.ts`, `AiConsentDialog`): "Send data to {provider} ({address})?". It lists what would be sent (payee, category and sub-category names; the API key and a short test message), says who receives it (and warns when the address is one the person typed), says amounts, dates, accounts and notes are never sent (for **Ask AI** on a scanned bill it says instead that the bill's whole text is sent), and offers **Allow** or **Don't allow**.
   - **It comes before every send:** test connection and load models in the provider form, category suggestions (one payee or many), and the Local API's `use_ai`. The two functions that send (`categorizeVendorsBulk`, `fetchProviderModels`) also refuse an address that was not allowed.
   - **Easy to find without a key:** the permission screen appears on **Test Connection** (any text works as the key), **Load models** and the first category run; the provider form and every provider card show one status line ("Allowed for …" or "Using this provider sends … to <address>. You’ll be asked to allow it first.") and, once allowed, **Withdraw permission**; the AI & agents page has one sentence and a privacy-policy link.
   - **Withdraw:** the card button, removing the provider, or switching AI features off (forgets all answers). Permission is kept on the device, per address.
   - The privacy policy (`src/pages/PrivacyPolicyPage.tsx`) has a "Third-party AI services" section with what is sent, to whom, the providers and their policy links, how permission works, and that once data reaches a provider its own terms apply and Vaulted Money is not responsible for how it uses it.
   - Demo data has an uncategorised payee with no history ("Quillfeather Studio") so "Categorize Missing" always has something to ask a provider about.
   - AI is still off by default, uses the person's own key, and starts only from a button.
2. **Export compliance: declared exempt.** `ITSAppUsesNonExemptEncryption` is `NO` in `ios/App/App/Info.plist`. Encrypted backups use the platform's standard encryption (Web Crypto).
3. **Local network (iOS): not requested.** There is deliberately no `NSLocalNetworkUsageDescription`.
   - The phone and web AI setup says that models on your own computer or home network work in the Mac app only.
   - It refuses `localhost` and home-network addresses (192.168.x, 10.x, 172.16–31.x, `*.local`) with that message.

- **App size:** the store and desktop builds use `pnpm build:app`, which leaves out the website homepage, its demo videos and website-only files (34 MB down to about 5 MB of web content).
- **Prompts:** none on iOS or Android. Android declares only `INTERNET`, which installs without asking. On a Mac, macOS asks for Local Network access only if someone points the AI assistant at another computer on their network; `localhost` never asks.

### Before submitting

1. **Merge to `main`.** The help drawer's "Read more" links open `documentation/USER_GUIDE.md` on `main`, which only has the updated guide after the merge.
2. **Translations.** The Spanish, Chinese, Dutch and Tamil text added in this pass is machine-written. Have a native speaker review it if those store listings will be localised.
3. **Run the 60-second checklist below** on a real iPhone, Mac and Android device.

### App Review notes (paste into App Store Connect / Play Console)

> Vaulted Money has no account or sign-in. To explore every feature, open the app, choose **Generate demo data** on the first screen, then open any ledger. All data stays on the device. AI features are optional, off by default, and use the reviewer's own API key if they choose to try them. Connecting other AI apps is available in the Mac app only.

## 3. The 60-second checklist

Start from a fresh install with demo data generated. Each row should take a newcomer under 60 seconds on that platform. Tick a box only after trying it on a real device or simulator.

| Feature                             | What to try                                                                 | Pass when                                                                                                     | iOS | macOS | Android    |
| ----------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --- | ----- | ---------- |
| First launch                        | Open the app, generate demo data, open a ledger                             | The Overview shows balances and recent spending; the ⓘ beside the ledger picker explains ledgers              | ☐   | ☐     | ☐          |
| Navigation                          | Visit Overview, Transactions, Accounts, Budgets, then Calendar through More | The selected tab is marked (colour plus a bar); More is marked on Calendar; back returns to the previous page | ☐   | ☐     | ☐          |
| Add a transaction                   | Tap +, pick account, payee and category, save                               | It appears at the top of Transactions                                                                         | ☐   | ☐     | ☐          |
| Search                              | Type "groceries over 50 last month" in Transactions                         | The suggestions say what was understood; nothing applies until picked                                         | ☐   | ☐     | ☐          |
| Actions menu                        | Open Actions on Accounts                                                    | Every item shows a one-line explanation; Reconcile Balance opens                                              | ☐   | ☐     | ☐          |
| Budgets                             | Open Budgets, try Smart create                                              | Smart create suggests budgets to accept; each budget shows how much is left                                   | ☐   | ☐     | ☐          |
| Scheduled transactions and Calendar | Open Scheduled transactions, then Calendar                                  | Repeating bills show on the right days; the ⓘ explains how repeats work                                       | ☐   | ☐     | ☐          |
| Reports                             | Open Reports > Simple; on desktop open Export                               | The report renders; Export offers PDF and CSV only                                                            | ☐   | ☐     | n/a export |
| Help drawer                         | Tap ? in the top bar                                                        | Tips for the current screen; "Read more" opens a preview; Escape or swipe closes it                           | ☐   | ☐     | ☐          |
| Display settings                    | In the drawer set Larger, High contrast, Reduce motion                      | Text grows without clipping; the logo stays round; nothing animates; settings survive a restart               | ☐   | ☐     | ☐          |
| Ask AI                              | Open the Ask AI tab, copy a question                                        | Status rows are accurate; the copy confirms; "Set up AI & agents" opens setup                                 | ☐   | ☐     | ☐          |
| AI permission                       | Set up a provider, then use Categorize Missing                              | The first use asks "Send payee names to …?"; Not now sends nothing; after allowing, it is not asked again     | ☐   | ☐     | ☐          |
| Connect other AI apps               | AI & agents > agent section                                                 | Mac: the steps open. iOS/Android: says Mac app only                                                           | ☐   | ☐     | ☐          |
| Backup                              | Your data > Export JSON, then import it                                     | The file saves through the system picker and restores                                                         | ☐   | ☐     | ☐          |
| Screen reader                       | VoiceOver / TalkBack across the bottom bar, Actions menu and help drawer    | Every control has a spoken name; no "Sheet Title"                                                             | ☐   | ☐     | ☐          |
| Dark mode and offline               | Switch to dark mode; turn on airplane mode                                  | Everything above still works offline; text stays readable                                                     | ☐   | ☐     | ☐          |
