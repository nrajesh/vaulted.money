# Where your data goes

Your ledger stays on your device. There is no Vaulted Money server and no account. This page lists every way anything can leave your device. Apart from the website itself, each one happens only when you use that feature.

```mermaid
flowchart LR
    You(["You"])

    subgraph Device["Your device"]
        Ledger[("Your ledger")]
    end

    AI["Your AI provider"]
    FX["Frankfurter<br/>exchange rates"]
    Cloud["Your own cloud folder"]
    Agent["Your AI agent<br/>(desktop only)"]
    Files["Files you export"]
    Host["vaulted.money host<br/>(Cloudflare)"]

    You --> Ledger
    Ledger -. "payee, category and sub-category names,<br/>after you allow it" .-> AI
    Ledger -. "no ledger data:<br/>a request for USD rates" .-> FX
    Ledger -. "encrypted sync file" .-> Cloud
    Ledger -. "what the agent asks for" .-> Agent
    Ledger -. "backups, CSV reports" .-> Files
    Host -- "app files only" --> Device
```

Dashed arrows happen only when you use that feature. The solid arrow runs on every visit to the website and carries no ledger data.

## Your AI provider

- **What is sent:** payee names and the names of your categories and sub-categories, when you ask for category suggestions. Testing a connection or loading a model list sends your API key. Amounts, dates, balances, account names and notes are never sent, except when you tap **Ask AI** on a scanned bill: that sends the text read from that one bill (its amount, date, shop and any account numbers, not the file), after a permission screen that says so.
- **When:** only after you turn AI on, add a provider with your own key, and press **Allow** on a screen that names the provider and its address.
- **Who receives it:** the provider you chose, directly from your device:
  - OpenAI (`api.openai.com`)
  - Google Gemini (`generativelanguage.googleapis.com`)
  - Anthropic (`api.anthropic.com`)
  - Mistral (`api.mistral.ai`)
  - Perplexity (`api.perplexity.ai`)
  - a custom address you type in, such as a model on your own computer (desktop app), which sends nothing to a third party.
- **Turn it off:** withdraw permission under **AI & Agents**, remove the provider, or turn AI off.

The in-app privacy policy has the full wording.

## Exchange rates (Frankfurter)

- **What is sent:** no ledger data. The app asks for the list of currencies and for today's rates against the US dollar (`base=USD`, whatever your own currency is). Like any web service, Frankfurter sees your IP address.
- **When:** the currency list is fetched when you open the Currencies screen or the currency conversion dialog. Rates are fetched when you pick a currency to add, when you press refresh, or when a script asks the desktop Local API to refresh rates.
- **Who receives it:** [Frankfurter](https://frankfurter.dev), a free, open exchange-rate service (`api.frankfurter.dev`).

## Your own cloud folder

- **What is sent:** one sync file with your books. With a sync passphrase it is encrypted, and the cloud service can't read it. Without one, it can. The passphrase itself is never in the file; on iPhone and Android it is kept in the phone's Keychain or Keystore.
- **When:** only if you turn on sync and pick a folder.
- **Who receives it:** whichever service keeps that folder in step, such as iCloud Drive, Google Drive, Dropbox or Nextcloud. Vaulted Money only writes the file. Your cloud app moves it.

## Your AI agent

- **What is sent:** whatever an agent on the same computer (such as Claude or Codex) asks the Local API for. The agent then sends it to its own AI provider under that provider's terms.
- **When:** desktop app only, and only if you turn on the Local API and connect an agent. Not available on iPhone, iPad or Android.
- **More:** [Local API](API.md), [MCP server](../mcp/README.md).

## Files you export

- **What is sent:** backups (plain or password-protected) and CSV reports.
- **When:** only when you export.
- **Who receives it:** wherever you save the file. Treat a plain backup like a bank statement.

## The website host (Cloudflare)

- **What is sent:** nothing from your ledger. When you open [vaulted.money](https://vaulted.money), Cloudflare serves the app's files and sees what any web host sees: your IP address and which files were loaded. The site has no analytics or tracking code.
- **When:** every visit to the website. The desktop and phone apps don't need it.
