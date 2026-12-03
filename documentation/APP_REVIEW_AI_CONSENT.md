# App Review: AI data sharing (Guidelines 5.1.1(i) and 5.1.2(i))

Apple rejected 2.0.0 (build 5) on 3 December 2026 because the app appeared to share personal data with a third-party AI without clearly saying what is sent, to whom, and asking first. This file holds the findings, the data-flow table, the drafts for Apple (nothing here has been sent) and the release steps.

## Was the permission screen in build 5?

Build 5 is commit `7c9923f` (2.0.0, build 5). The consent code arrived in `8174937`, which is an ancestor of it, and `AiConsentDialog` was mounted at the app root. So it existed. A reviewer could not reach it, because:

- AI is off by default, and "Categorize Missing" first checks that a provider with a working API key exists (`Transactions.tsx`, before `requestAiConsent`). With no key the reviewer got "AI Not Configured" and never saw the question.
- The first thing a provider form could send was the **connection test** and **model list**, which sent the API key with no question at all.
- The question named the provider but not its address ("Send payee names to OpenAI?"), and said "categories" although sub-category names are sent too.
- The demo data had no payee without history, so even with a key, "Categorize Missing" matched everything from history and asked nothing.

Verdict: present, not reachable without the reviewer's own key, and incomplete. A reply alone would not have fixed it; a new build is needed.

## Data-flow table (after this change)

| #   | Route                                             | What is sent                                                                  | Who receives it                                              | Permission before the first send                                                                    | Code                                                                                 |
| --- | ------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | Transactions → Categorize Missing                 | Payee names, category and sub-category names                                  | The default AI provider's address                            | Yes. Build 5: yes, but only behind a working key                                                    | `Transactions.tsx:621`, send in `useAutoCategorize.ts:181` (`categorizeVendorsBulk`) |
| 2   | One payee, "Auto-categorize" in Add/Edit          | One payee name, category and sub-category names                               | Same                                                         | Yes (`ensureAiConsent`). Same as build 5                                                            | `AddEditTransactionDialog.tsx:348`, `useAutoCategorize.ts:370`                       |
| 3   | Local API `POST …/categorize` with `use_ai: true` | Payee names, category and sub-category names                                  | Same                                                         | Must already be allowed in the app, else `409 ai_permission_needed`                                 | `maintenance.ts:201`, send in `useAutoCategorize.ts:181`                             |
| 4   | Provider form → Test Connection                   | API key and the text "Say 'Success' if you can read this."                    | The address typed in the form                                | Yes. Build 5: **no**                                                                                | `AddEditAIProviderDialog.tsx:262`, request at `:287`                                 |
| 5   | Provider form → Load models                       | API key                                                                       | The address typed in the form                                | Yes. Build 5: **no**                                                                                | `AddEditAIProviderDialog.tsx:224`, request in `aiModels.ts:69`                       |
| 6   | Connect to agent / MCP (desktop app only)         | Nothing from the app. The agent reads what it is asked through a local server | The agent app on the same computer, then its own AI provider | Not asked by the app; the person turns it on and sets the agent up. Disclosed in the privacy policy | `ConnectToAgentPanel.tsx`, `mcp/server.mjs`                                          |
| 7   | A local model whose address is another machine    | Same as 1 to 5                                                                | Whoever runs that address                                    | Yes. The screen shows the address and warns it is "an address you entered"                          | `consentDestination` and `PendingAiConsent.custom` in `aiConsent.ts`                 |
| 8   | AI Hub, Insights, summaries                       | Nothing. These screens make no network call                                   | None                                                         | Not needed                                                                                          | `AiHubPage.tsx`, `Insights.tsx`                                                      |

Not AI, listed for completeness: exchange rates (`api.frankfurter.dev`, base currency code only) and the person's own sync folder.

Phones and the website refuse `localhost` and home-network addresses for a local model (`localModels.ts`), so on iPhone and iPad route 7 only reaches a public address the person typed.

The two functions that actually send, `categorizeVendorsBulk` and `fetchProviderModels`, now also refuse an address that was not allowed, so a future caller cannot skip the question.

## What changed

- One permission screen per address, naming the receiver and the data. "Allow sending" or "Don't allow".
- Asked before the connection test, the model list and every category run.
- A "Data sharing" notice in the provider form and on every provider card, with a **Review and allow sending** button that works without any API key, and **Withdraw permission**.
- The AI & agents page explains what is shared and links to the privacy policy.
- Removing a provider withdraws its permission.
- Answers saved by older versions are ignored, so everyone sees the fuller question once.
- The privacy policy has a "Third-party AI services" section.
- Demo data has "Quillfeather Studio", an uncategorised payee with no history.
- The Local API's `ai_permission_needed` message now points to AI & agents.

## Draft reply to Apple (not sent)

> Hello,
>
> Thank you for the review. For Guidelines 5.1.1(i) and 5.1.2(i) we changed the app and the privacy policy in version 2.3.2 (build 12).
>
> **What can be sent.** AI is optional and off by default. If a person adds an AI provider with their own API key, the app can send that provider: payee names and the names of their categories and sub-categories (when they ask for category suggestions), and their API key with a short test message (when they test the connection or load the model list). Amounts, dates, accounts, notes and the rest of the ledger are never sent. Vaulted Money has no server and receives none of it.
>
> **Who receives it.** Only the provider the person chose: OpenAI, Anthropic, Google Gemini, Mistral, Perplexity, or an address they type in. The permission screen shows the provider's name and address.
>
> **Permission.** Before anything is sent, a screen asks "Allow Vaulted Money to send data to <provider (address)>?", lists what would be sent, and offers "Allow sending" or "Don't allow". Nothing is sent unless it is allowed. It can be withdrawn on each provider ("Withdraw permission"), by removing the provider, or by turning AI off.
>
> **How to see it (no API key or account needed):**
>
> 1. Open the app and choose "Generate demo data", then open the "Home Budget" ledger.
> 2. Tap More, then "AI & agents", then "Turn on AI".
> 3. Tap "Add AI Provider". The form shows "Data sharing: Not allowed yet. Nothing is sent to OpenAI (api.openai.com) until you allow it."
> 4. Tap "Review and allow sending" to see the permission screen. "Don't allow" sends nothing.
> 5. Alternatively type any text as the API key and tap "Test Connection": the permission screen appears before any request is made.
>
> The same screen appears before "Categorize Missing" (Transactions, with a provider set up).
>
> **Privacy policy.** https://vaulted.money/privacy, section "Third-party AI services", lists the data, the receivers with their addresses and policies, how permission works, and how the providers protect the data. It also says what the app collects and how.
>
> A screen recording from a physical iPhone is attached. Thank you.

Before sending: make sure the live privacy page already shows the "Third-party AI services" section (the website is served from `main`, so this PR must be promoted first), and attach the recording.

## Draft App Review notes

The new notes are in `documentation/STORE_LISTING.md`, "App Review Information" (about 2,850 of the 4,000 characters).

## Screen recording (about 90 seconds, physical iPhone, voice-over)

1. Launch the app. Say: "No account, no sign-in." Choose **Generate demo data**, open **Home Budget**.
2. Tap **More**, then **AI & agents**. Say: "AI is off until the person turns it on." Show **AI is off**, tap **Turn on AI**.
3. Scroll to **What is shared, and with whom**. Read it aloud. Tap **Add AI Provider**.
4. In the form, show the provider (OpenAI) and the address. Scroll to **Data sharing**: "Not allowed yet. Nothing is sent until you allow it."
5. Tap **Review and allow sending**. Pause on the permission screen. Read the receiver (OpenAI, api.openai.com), the data, and "Never sent".
6. Tap **Don't allow**. Say: "Nothing was sent."
7. Type any text as the API key, tap **Test Connection**: the screen appears again before any request. Tap **Don't allow**.
8. Close the form. Open the privacy policy from the link on this page. Scroll to **Third-party AI services**.
9. Optional, only if a real key is available: add the provider, tap **Allow sending**, run **Transactions → Categorize Missing**, point out "Sending 1 payee names to …", then open the card and tap **Withdraw permission**.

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

- **Provider protection wording.** Apple asks the privacy policy to confirm that third parties provide the same or equal protection. The policy says the app only includes providers with published privacy terms and that the developer expects them to protect the data at least as well as the policy does. It also names a difference that was checked: Google's free Gemini API use may be used to improve its products, and Mistral describes a similar difference for its free plan. Confirm this is a statement you are comfortable making, and re-check each provider's current terms.
- **English-only policy.** The new policy text is English only, like the rest of that page, so `hardcodedTextBaseline.json` allows 22 hard-coded strings instead of 11. A machine translation of legal text could change its meaning.
- **Machine-written translations** of the permission screen (es, zh, nl, ta) need a native speaker's review before they are relied on.
