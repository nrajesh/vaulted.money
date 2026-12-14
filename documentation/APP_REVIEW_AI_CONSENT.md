# App Review: AI data sharing (Guidelines 5.1.1(i) and 5.1.2(i))

Apple rejected 2.0.0 (build 5) on 3 December 2026 because the app appeared to share personal data with a third-party AI without clearly saying what is sent, to whom, and asking first. This file holds the findings, the data-flow table, the drafts for Apple (nothing here has been sent) and the release steps.

## Was the permission screen in build 5?

Build 5 is commit `7c9923f` (2.0.0, build 5). The consent code arrived in `8174937`, which is an ancestor of it, and `AiConsentDialog` was mounted at the app root. So it existed. A reviewer could not reach it, because:

- AI is off by default, and "Categorize missing" first checks that a provider with a working API key exists (`Transactions.tsx`, before `requestAiConsent`). With no key the reviewer got "AI Not Configured" and never saw the question.
- The first thing a provider form could send was the **connection test** and **model list**, which sent the API key with no question at all.
- The question named the provider but not its address ("Send payee names to OpenAI?"), and said "categories" although sub-category names are sent too.
- The demo data had no payee without history, so even with a key, "Categorize missing" matched everything from history and asked nothing.

Verdict: present, not reachable without the reviewer's own key, and incomplete. A reply alone would not have fixed it; a new build is needed.

## Data-flow table (after this change)

| #   | Route                                             | What is sent                                                                  | Who receives it                                              | Permission before the first send                                                                    | Code                                                                                 |
| --- | ------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Transactions → Categorize Missing                 | Payee names, category and sub-category names                                  | The default AI provider's address                            | Yes. Build 5: yes, but only behind a working key                                                    | `Transactions.tsx:621`, send in `useAutoCategorize.ts:181` (`categorizeVendorsBulk`) |
| 2   | One payee, "Auto-categorize" in Add/Edit          | One payee name, category and sub-category names                               | Same                                                         | Yes (`ensureAiConsent`). Same as build 5                                                            | `AddEditTransactionDialog.tsx:348`, `useAutoCategorize.ts:370`                       |
| 3   | Local API `POST …/categorize` with `use_ai: true` | Payee names, category and sub-category names                                  | Same                                                         | Must already be allowed in the app, else `409 ai_permission_needed`                                 | `maintenance.ts:201`, send in `useAutoCategorize.ts:181`                             |
| 4   | Provider form → Test connection                   | API key and the text "Say 'Success' if you can read this."                    | The address typed in the form                                | Yes. Build 5: **no**                                                                                | `AddEditAIProviderDialog.tsx:262`, request at `:287`                                 |
| 5   | Provider form → Load models                       | API key                                                                       | The address typed in the form                                | Yes. Build 5: **no**                                                                                | `AddEditAIProviderDialog.tsx:224`, request in `aiModels.ts:69`                       |
| 6   | Connect to agent / MCP (desktop app only)         | Nothing from the app. The agent reads what it is asked through a local server | The agent app on the same computer, then its own AI provider | Not asked by the app; the person turns it on and sets the agent up. Disclosed in the privacy policy | `ConnectToAgentPanel.tsx`, `mcp/server.mjs`                                          |
| 7   | A local model whose address is another machine    | Same as 1 to 5                                                                | Whoever runs that address                                    | Yes. The screen shows the address and warns it is "an address you entered"                          | `consentDestination` and `PendingAiConsent.custom` in `aiConsent.ts`                 |
| 8   | AI Hub, Insights, summaries                       | Nothing. These screens make no network call                                   | None                                                         | Not needed                                                                                          | `AiHubPage.tsx`, `Insights.tsx`                                                      |

Not AI, listed for completeness: exchange rates (`api.frankfurter.dev`, base currency code only) and the person's own sync folder.

Phones and the website refuse `localhost` and home-network addresses for a local model (`localModels.ts`), so on iPhone and iPad route 7 only reaches a public address the person typed.

The two functions that actually send, `categorizeVendorsBulk` and `fetchProviderModels`, now also refuse an address that was not allowed, so a future caller cannot skip the question.

## What changed

- One permission screen per address, naming the receiver and the data. "Allow" or "Don't allow".
- Asked before the connection test, the model list and every category run.
- One status line in the provider form and on every provider card ("Allowed for …" / "Not allowed. Nothing is sent to …"). **Withdraw permission** appears once allowed. No other buttons: "Allow" is on the permission screen, which any key text and **Test Connection** will open.
- The AI & agents page has one sentence ("Nothing is sent until you allow it for a provider.") and a privacy-policy link.
- Removing a provider withdraws its permission.
- Answers saved by older versions are ignored, so everyone sees the fuller question once.
- The privacy policy has a "Third-party AI services" section. On-screen text is kept short on purpose.
- Demo data has "Quillfeather Studio", an uncategorised payee with no history.
- The Local API's `ai_permission_needed` message now points to AI & agents.

## Draft reply to Apple (not sent)

> Hello,
>
> Thank you for the review. For 5.1.1(i) and 5.1.2(i) we changed the app and the privacy policy in version 2.3.2 (12).
>
> **Sent only if the person allows it.** AI is off by default. If a person adds an AI provider with their own API key, the app can send that provider: payee, category and sub-category names (for category suggestions), and the API key with a test message (when testing the connection or loading models). Amounts, dates, accounts and notes are never sent, with one exception the person asks for: tapping "Ask AI" on a scanned bill sends the text read from that bill (which includes its amount and date), after a permission screen that says so. The image or PDF itself is never sent. We have no server and receive nothing.
>
> **Who gets it.** Only the provider the person chose. The permission screen shows its name and address.
>
> **Protection.** Data goes straight from the device to that provider over HTTPS. We have no server in between. The privacy policy says we expect the provider to give it the same or equal protection as the policy, and lists each provider's own privacy terms.
>
> **Permission first.** A short screen asks "Send data to <provider (address)>?", lists what is sent, and offers "Allow" or "Don't allow". It can be withdrawn on each provider card, by removing the provider, or by turning AI off.
>
> **To see it (no API key needed):**
>
> 1. "Generate demo data", open "Home Budget".
> 2. More, "AI & agents", "Turn on AI", "Add AI provider".
> 3. In the form, type any text as the API key and tap "Test Connection". The permission screen appears before any request.
>
> **Privacy policy:** https://vaulted.money/privacy, "Third-party AI services". A screen recording from a physical iPhone is attached.

Before sending: make sure the live privacy page already shows the "Third-party AI services" section (the website is served from `main`, so this PR must be promoted first), and attach the recording.

## Draft App Review notes

The new notes are in `documentation/STORE_LISTING.md`, "App Review Information" (about 2,850 of the 4,000 characters).

## Screen recording (about 90 seconds, physical iPhone, voice-over)

1. Launch the app. Say: "No account, no sign-in." Choose **Generate demo data**, open **Home Budget**.
2. Tap **More**, then **AI & agents**. Say: "AI is off until the person turns it on." Show **AI is off**, tap **Turn on AI**.
3. Read the one-line note and tap **Add AI provider**.
4. In the form, show the provider and its address, then the status line ("Using this provider sends payee, category and sub-category names to <address>. You’ll be asked to allow it first.").
5. Type any text as the API key, tap **Test Connection**. Pause on the permission screen. Read the receiver and its address, the data, and "Never sent".
6. Tap **Don't allow**. Say: "Nothing was sent."
7. Close the form. Open the privacy policy from the link on this page. Scroll to **Third-party AI services**.
8. Optional, only if a real key is available: add the provider, tap **Allow**, run **Transactions → Categorize Missing**, point out "Sending 1 payee names to …", then open the card and tap **Withdraw permission**.

## Release steps

| Item                | Value                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Version             | **2.3.2** (new code means a new build; going back to 2.0.0 would ship an old app)                    |
| iOS build           | **12** (`CURRENT_PROJECT_VERSION`; main is at 11)                                                    |
| Android             | `versionName 2.3.2`, `versionCode 20302` (keep the stores in step)                                   |
| Other version files | `package.json`, `mcpb/manifest.json`, `plugins/vaulted-money/.claude-plugin/plugin.json`, store docs |

Order:

1. Merge this PR into `pre-prod` after the Codex review, then promote `pre-prod` to `main` with a merge commit.
2. Check the live privacy page shows "Third-party AI services".
3. Do the 2.3.2 bump (its own release commit), build 12 from `main`, upload it.
4. In App Store Connect, open the 2.0.0 version record. Change its version number to 2.3.2 and select build 12 (check: the version number is editable while the version is in the rejected state; if the field is locked, remove the 2.0.0 submission and create a 2.3.2 version).
5. Paste the new App Review notes, attach the recording, and review the App Privacy answers (check: Apple may count data sent to a third-party AI as collected; the Play listing already notes this risk).
6. Reply to the rejection in the Resolution Center with the draft above, then submit for review.

## Needs the owner's decision

- **"Same or equal protection".** Apple asks the policy to confirm it. The policy says "We expect each provider to give this data the same or equal protection as this policy… We cannot verify or control this", and keeps the line that Vaulted Money is not responsible for how a provider stores, uses (including to improve its products) or shares data. "Expect" is deliberate: a flat "they give" would be a promise we cannot keep (some free plans may use data to improve products). If Apple pushes back, the answer is that the person picks the provider and uses their own key, and a model on their own computer (desktop) sends nothing to a third party.
- **Provider names in the policy.** Apple needs the receivers named, so the policy lists the five providers and their addresses. Everywhere else (App Review notes, Apple reply, recording) the text says "the provider the person picked"; the permission screen names the one selected.
- **English-only policy.** The new policy text is English only, like the rest of that page, so `hardcodedTextBaseline.json` allows 26 hard-coded strings instead of 11. A machine translation of legal text could change its meaning.
- **Machine-written translations** of the permission screen (es, zh, nl, ta) need a native speaker's review before they are relied on.

## Second rejection: 2.3.3 (13), 7 December 2026

Apple rejected build 13 on an iPad Air 11-inch (M3) under the same two guidelines, with no new detail. The permission screen does appear on iPad (checked on an iPad Air simulator with the 2.3.3 build). Likely causes, none confirmed by Apple:

- **A line that read as a contradiction.** The provider form said "Not allowed. Nothing is sent to OpenAI" in an amber warning, on the screen whose whole job is setting up a provider that receives data. Now: a neutral line saying what using the provider sends, to which address, and that the person is asked first. The AI & agents page says the same before any provider exists.
- **The App Privacy label.** It says "No, we do not collect data", while names are sent to a third-party AI the person picked. The owner decides the answer (see "App Privacy" in `STORE_LISTING.md`); it can be changed in App Store Connect without a new build.
- **A privacy policy that is empty without scripts.** The site is script-rendered, so a crawler saw a blank shell at `/privacy`. The website build now also writes the policy as plain HTML (`dist/privacy.html`, served at `/privacy`), from the same words as the page (`src/data/privacyPolicyContent.ts`). The policy also gained a "Retention, deletion and withdrawing consent" section, which 5.1.1(i) asks for.
- iPad layout of the AI & agents page was untidy (the desktop-only agent card was squeezed into a narrow column). Fixed.

Needs a new build (2.4.0, build 14: the owner chose 2.4.0 over 3.0.0 because nothing in it breaks backups, data or the Local API), then a reply in the Resolution Center that points to the iPad screenshots and asks for a call.
