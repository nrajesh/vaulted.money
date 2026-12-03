<p align="center">
  <a href="https://vaulted.money/ledgers?demo=1">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="documentation/readme/hero-dark.png">
      <img src="documentation/readme/hero-light.png" alt="Vaulted Money: Private Vault, Open Code. The app turning the sentence 'groceries over 50 last month' into date, amount and category filters." width="820" />
    </picture>
  </a>
</p>

<h1 align="center">Vaulted Money</h1>

<p align="center">
  <b>A money tracker that lives on your device, not on someone else's server.</b><br/>
  No account. No cloud. Open source. Search it in plain English, with no AI needed.
</p>

<p align="center">
  <a href="https://vaulted.money/ledgers?demo=1"><b>▶ Try it with demo data</b></a>
  &nbsp;·&nbsp;
  <a href="marketing/search-demo/final/vaulted-money-search.mp4">Watch the search demo</a>
  &nbsp;·&nbsp;
  <a href="documentation/GETTING_STARTED.md">Getting started</a>
  &nbsp;·&nbsp;
  <a href="documentation/README.md">All docs</a>
</p>

[![CircleCI Build](https://img.shields.io/circleci/build/github/nrajesh/vaulted.money/main?logo=circleci&style=for-the-badge)](https://app.circleci.com/pipelines/github/nrajesh/vaulted.money)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/nrajesh/vaulted.money)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=electron&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

## How It Differs

|                              | Most finance apps                   | Vaulted Money                                                    |
| ---------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| 🔒 **Where your data lives** | On the company's servers            | On your device. It leaves only when you export it.               |
| 👤 **Signing up**            | Email, password, often a bank login | Nothing. Open it and start.                                      |
| 🔎 **Finding things**        | Filters and dropdowns               | Type "groceries over 50 last month". No AI or cloud involved.    |
| 🤖 **AI**                    | Increasingly built in by default    | Off until you switch it on, with your own key or your own agent. |
| 🧰 **Automation**            | Rarely scriptable                   | A desktop Local API with OpenAPI and a Postman collection.       |
| 📖 **Trust**                 | Take their word for it              | Read the code. MIT licensed.                                     |

## How It Works, In One Picture

```mermaid
flowchart LR
    You(["👤 You"]):::ui

    subgraph Device["🔒 Your device"]
        direction LR
        App["Vaulted Money<br/>browser, desktop or phone"]:::logic
        Ledger[("Your ledger")]:::store
        Backup["Encrypted backup file"]:::out
        App <--> Ledger
        App -- "you export" --> Backup
    end

    AI["AI provider<br/>your own key"]:::ext
    Agent["Your AI agent<br/>desktop only"]:::ext

    You --> App
    App -. "only if you switch AI on" .-> AI
    Agent -. "only if you allow it" .-> App

    style Device fill:none,stroke:#0f766e,stroke-width:3px
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    classDef ext fill:#be123c,stroke:#fda4af,stroke-width:2px,color:#ffffff
    classDef out fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

Solid arrows always happen. Dotted arrows happen only after you switch something on. There is no Vaulted Money server in the picture because there isn't one. More diagrams are in [Architecture](documentation/ARCHITECTURE.md).

## What Is Vaulted Money?

Vaulted Money is a personal finance app you run on your own device. You create a ledger, add or import transactions, group them into accounts and categories, set budgets, and review reports.

The important bit: your data stays local by default. There is no hosted Vaulted Money account, no central database, and no subscription wall around basic budgeting.

## Who Is It For?

- People who want a simple private place to track income, expenses, accounts, and budgets.
- People who are uncomfortable uploading bank exports to a cloud finance service.
- Developers and self-hosters who want an auditable local-first finance app.
- Families, freelancers, or small projects that want separate ledgers for different money contexts.

## What Can It Do?

| Area         | Plain-English Meaning                                                                         |
| ------------ | --------------------------------------------------------------------------------------------- |
| Ledgers      | Keep separate money books, such as Personal, Business, or Joint.                              |
| Transactions | Record money coming in or going out.                                                          |
| Accounts     | Track where money lives, such as checking, savings, cash, or credit.                          |
| Categories   | Understand what the money was for.                                                            |
| Budgets      | Set limits or goals and see progress.                                                         |
| Imports      | Bring in bank CSV exports.                                                                    |
| Search       | Type a sentence such as "groceries over 50 last month" and pick what it understood.           |
| Reports      | See income, spending, net worth, trends, and summaries.                                       |
| Backups      | Export JSON or encrypted backups. Safety copies are made before imports, AI changes and sync. |
| Sync         | Keep devices in step through your own cloud folder, encrypted with your passphrase.           |
| Optional AI  | Bring your own API key, or run a model on your own computer, to help categorize transactions. |

## What Works Where

Your books work the same on every device. Automation needs the desktop app, because phones and browsers do not let an app run a server or talk to other programs on your computer.

| Feature                                      |       Web       | iPhone, iPad, Android | Desktop app |
| -------------------------------------------- | :-------------: | :-------------------: | :---------: |
| Accounts, transactions, budgets and reports  |       ✅        |          ✅           |     ✅      |
| Plain-English search, offline                |       ✅        |          ✅           |     ✅      |
| Encrypted sync through your own cloud folder | ✅ Chrome, Edge |          ✅           |     ✅      |
| AI categories with your own cloud AI key     |       ✅        |          ✅           |     ✅      |
| AI on your own computer (LM Studio, Ollama)  |        —        |           —           |     ✅      |
| Connect an AI agent (MCP)                    |        —        |           —           |     ✅      |
| Local API for scripts                        |        —        |           —           |     ✅      |

Cloud AI is labelled as cloud everywhere it appears. Before each run the app says how many payee names it is about to send and to whom; amounts, dates and notes are never sent.

## Quick Setup

You need three tools first:

- [Node.js](https://nodejs.org/) 24 or newer
- [pnpm](https://pnpm.io/) 8 or newer
- [Git](https://git-scm.com/)

Then run:

```bash
git clone https://github.com/nrajesh/vaulted.money.git
cd vaulted.money
pnpm install
pnpm dev
```

Open [http://localhost:8081](http://localhost:8081) in your browser.

For the desktop app:

```bash
pnpm run electron:dev
```

That starts the local web app, compiles the Electron files, and opens the desktop window.

## Read Next

The README is intentionally short. Use these pages for the details, or open the [documentation map](documentation/README.md) to see every page and how they connect.

| Page                                                           | Best For                                                                         |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [Getting Started](documentation/GETTING_STARTED.md)            | A non-technical first run and first ledger walkthrough.                          |
| [Setup and Builds](documentation/SETUP.md)                     | Full web, desktop, Android, iOS, and release commands.                           |
| [User Guide](documentation/USER_GUIDE.md)                      | What the app does and how to use the main workflows.                             |
| [Developer Guide](documentation/DEVELOPER_GUIDE.md)            | Project structure, quality checks, AI provider notes, and contribution workflow. |
| [Local API](documentation/API.md)                              | Desktop REST API for scripts: manage data and generate reports and backups.      |
| [API cookbook](documentation/API_COOKBOOK.md)                  | Recipes for using the app without the GUI, and for building your own interface.  |
| [Architecture](documentation/ARCHITECTURE.md)                  | How it fits together, in pictures, starting with a 60-second version.            |
| [Documentation map](documentation/README.md)                   | Every page, who it is for, and how they link to each other.                      |
| [Why Vaulted Money Exists](documentation/WHY_VAULTED_MONEY.md) | Motivation, privacy stance, and project philosophy.                              |
| [Support](documentation/SUPPORT.md)                            | How to get help.                                                                 |

## Using the Local API (desktop)

The desktop app can expose a REST API on your own computer, so scripts and tools can manage your ledgers, accounts, transactions, recurring transactions, budgets, categories, vendors, currencies, languages and AI providers, and generate analytics, insights, reports and backups. It is off by default, listens on `127.0.0.1` only and needs a token. The web and mobile apps do not have it.

1. Open **Settings**, scroll down to the **Local API** card (desktop app only), switch it on, and copy the token.
2. Call it with any HTTP client:

```bash
export VM="http://127.0.0.1:47821/api/v1"
export VM_TOKEN="<token from settings>"
AUTH="Authorization: Bearer $VM_TOKEN"

# list ledgers, then add a transaction to one
curl -H "$AUTH" $VM/ledgers
curl -H "$AUTH" -H "Content-Type: application/json" -X POST $VM/ledgers/$LEDGER/transactions \
  -d '{"date":"2026-01-15","amount":-42.5,"account":"Checking","vendor":"Grocer","category":"Food"}'

# download a CSV report and a password-protected backup
curl -H "$AUTH" -OJ "$VM/ledgers/$LEDGER/reports/income-expense?format=csv"
curl -H "$AUTH" -H "Content-Type: application/json" -X POST -OJ $VM/backups/export \
  -d '{"password":"a long passphrase"}'
```

`GET $VM` lists every endpoint. The app must be running (closing the window only hides it). Restoring a backup replaces data and needs `"confirm_replace": true`.

Beyond basic data entry the API covers the app's clean-up tools (detect transfers, remove duplicates, categorize, reconcile balances, merge and clean up accounts/vendors/categories), CSV import and export, settings, and an OpenAPI description at `GET $VM/openapi.json` for generating your own client. The full guide, with every endpoint, filters, error format and the security model, is in [Local API](documentation/API.md); [recipes for scripts, month-end routines and building your own interface](documentation/API_COOKBOOK.md) are in the cookbook. Scripts can also hand the API a plain sentence: `GET $VM/ledgers/$LEDGER/search/interpret?q=starbuks over 20 last month` returns the same structured filters the app's search box builds, plus the matching transactions query. To try it from Postman, import the [ready-made collection](documentation/postman/README.md).

## Use with an AI agent

You can let an AI agent such as Claude read your money manager and help with it, for example "Where is my money going this month?" or "Import this bank statement". The desktop app must be running (closing the window only hides it; on Windows and Linux, reopen it from the tray icon). Setup is one switch.

1. Open **AI & agents** (in the sidebar, or the Settings button on the ledger screen) and, under **Chat with your data from an AI agent**, switch on **Allow agents to connect**. The app tells agents how to find it, so there is no token to copy.
2. Then pick your agent:

- **Claude Desktop:** download `vaulted-money.mcpb` from the [Releases page](https://github.com/nrajesh/vaulted.money/releases), double-click it and confirm the install. Nothing else is needed, not even Node.js.
- **Claude Code:** on the AI & agents page, choose **Claude Code** and click **Set up Claude Code for me**. The app finds Claude Code on your computer and sets the plugin up (or updates it), and links to the download if it is not installed. Prefer to do it yourself? Paste this into a normal terminal (needs [Node.js](https://nodejs.org/) 18 or newer), or run the two `/plugin` commands inside Claude Code:

  ```
  claude plugin marketplace add nrajesh/vaulted.money
  claude plugin install vaulted-money@vaulted-money
  ```

  Inside Claude Code the same two steps are `/plugin marketplace add nrajesh/vaulted.money` and `/plugin install vaulted-money@vaulted-money`.

- **Codex:** on the AI & agents page, choose **Codex** and click **Set up Codex for me**. The app finds Codex on your computer and registers the server with it (needs [Node.js](https://nodejs.org/) 18 or newer). Not installed yet? The page shows the install command (`npm install -g @openai/codex`). Prefer to do it yourself? Use **Copy config** and paste it into `~/.codex/config.toml`.
- **A local model (for example LM Studio):** use **Copy setup** under **A private model on this computer** and paste it into the app's `mcp.json`. Choose a model that supports tool calling. Needs Node.js 18 or newer.

**Privacy, honestly.** The plugin and the server upload nothing. But when you ask a question, whatever the agent reads to answer it, such as transactions, vendors and balances, is sent to the AI provider (Anthropic, for Claude). Only ask about data you are happy to share that way. A local model keeps everything on your device. The claude.ai website is not supported, because it cannot reach software on your computer.

**Staying safe.** Keep your agent's approval prompts switched on for adding, deleting and importing. Deletions need an explicit confirmation, and it is wise to make a backup before you let an agent work on real data. Switching **Allow agents to connect** off cuts off every connected agent and script until you switch it on again. They then reconnect on their own, with no copy-paste. To lock out anything that kept a copy of the token, use **Generate new token** under **Local API → Advanced**. More detail is in the [MCP server guide](mcp/README.md).

## Support the Project

Vaulted Money is free and open-source under the MIT license. If you find it useful and want to support development, you have several options:

| Channel                                                                                                                    | Status      |
| -------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Buy on Apple App Store (€9.99 one-time)                                                                                    | Coming soon |
| Buy on Google Play Store (€9.99 one-time)                                                                                  | Coming soon |
| [Buy the desktop app on Polar](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) (€9.99 one-time) | Active      |
| [GitHub Sponsors](https://github.com/sponsors/nrajesh)                                                                     | Active      |

**Which desktop file do I download?** One purchase includes macOS, Windows and Linux, and you get every file. Download new versions from your Polar customer portal (https://polar.sh/imaginest/portal) with the email you bought with. There is no automatic update check: the app has no Vaulted Money server to contact. It only reaches the internet for optional features you turn on, such as AI categorization with a provider you choose.

- **Mac with an Apple chip (M1 or newer):** `mac-arm64.dmg`. **Mac with an Intel chip:** `mac-x64.dmg`.
- **Windows:** `win-x64.exe` for most PCs, `win-arm64.exe` for Windows on Arm. Windows may warn on first launch: choose More info, then Run anyway.
- **Linux:** `.deb` for Debian and Ubuntu, `.AppImage` for other systems (`amd64` in the `.deb`, `x86_64` in the `.AppImage` for most PCs; `arm64` for Arm).
- **Android (free, from GitHub releases):** `android.apk`. It installs as its own app, next to a copy from Google Play, so make a backup before switching between them.

**Check your download (optional).** Every GitHub release lists a SHA-256 checksum for each file in `SHA256SUMS.txt`, and each file carries a GitHub build attestation proving this repository's release workflow built it. Put `SHA256SUMS.txt` in the same folder as your download, then:

- **macOS:** `grep mac-arm64.dmg SHA256SUMS.txt | shasum -a 256 -c -` should print `OK` (use the part of your file's name after the version). From 2.3.0 the app inside the DMG is also signed and notarized: after dragging it to Applications, `spctl -a -vv "/Applications/Vaulted Money.app"` should say `source=Notarized Developer ID`. From 2.3.1 the DMG itself is notarized too, so you can check it before opening it: `spctl -a -vv -t open --context context:primary-signature Vaulted-Money-2.3.1-mac-arm64.dmg`.
- **Linux:** `sha256sum -c --ignore-missing SHA256SUMS.txt` should print `OK` for your file.
- **Windows (PowerShell):** `(Get-FileHash .\Vaulted-Money-2.3.0-win-x64.exe).Hash` should match the line for that file in `SHA256SUMS.txt` (ignore upper or lower case).
- **Build attestation (any system, needs the [GitHub CLI](https://cli.github.com/) signed in):** `gh attestation verify <file> -R nrajesh/vaulted.money` should end with `Verification succeeded!`.

A file that fails either check was not built by this repository's release workflow, or was changed afterwards: delete it and report it through [private vulnerability reporting](https://github.com/nrajesh/vaulted.money/security/advisories/new).

The same app is free: use it in your browser at [vaulted.money](https://vaulted.money), download the desktop and Android files from the [latest release](https://github.com/nrajesh/vaulted.money/releases/latest), join the [iPhone and iPad beta on TestFlight](https://testflight.apple.com/join/U96ZgPyY), or build any version from source. Store purchases exist to make installation simpler for non-technical users and to support continued development.

## Privacy In One Paragraph

Vaulted Money stores financial data in your browser or local app storage. Nothing is sent to a Vaulted Money server because there is no Vaulted Money server. If you enable optional AI categorization, only the data needed for that action is sent to the provider you configure with your own API key. If you connect an AI agent, what the agent reads is sent to that agent's provider (see [Use with an AI agent](#use-with-an-ai-agent)). Because the app is local-first, backups are your responsibility.

## License

Vaulted Money is released under the [MIT License](LICENSE).

Made for calmer, more private money management.
