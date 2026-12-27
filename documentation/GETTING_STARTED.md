# Getting Started

This page is for trying Vaulted Money without needing to understand the codebase.

## The Big Idea

Vaulted Money is like a notebook for your money, but searchable and visual. A ledger is one notebook. A transaction is one line in that notebook. Categories explain what the money was for. Budgets help you compare what you planned with what actually happened.

## Who it is for

- People who want a simple, private place to track income, spending, accounts and budgets.
- People who don't want to upload bank exports to a cloud finance service.
- Families, freelancers and small projects that want separate ledgers.
- Developers who want a finance app they can read and script.

## What it can do

| Area         | In plain words                                                                                |
| ------------ | --------------------------------------------------------------------------------------------- |
| Ledgers      | Keep separate money books, such as Personal, Business or Joint.                               |
| Transactions | Record money coming in or going out.                                                          |
| Accounts     | Track where money lives: checking, savings, cash or credit.                                   |
| Categories   | Say what the money was for.                                                                   |
| Budgets      | Set limits or goals and see progress.                                                         |
| Imports      | Bring in bank CSV exports.                                                                    |
| Search       | Type "groceries over 50 last month" and pick what it understood.                              |
| Reports      | See income, spending, net worth and trends.                                                   |
| Backups      | Export JSON or encrypted backups. Safety copies are made before imports, AI changes and sync. |
| Sync         | Keep devices in step through your own cloud folder, encrypted with your passphrase.           |
| Optional AI  | Use your own API key, or a model on your own computer, to suggest categories.                 |

You don't need to install anything to try it: open [vaulted.money](https://vaulted.money/ledgers?demo=1) for a ledger full of demo data. To install it on a computer or phone, see [Install and check your download](INSTALL.md). The rest of this page is for running it from source.

## Before You Start

Install these once on your computer:

| Tool        | Why You Need It                  |
| ----------- | -------------------------------- |
| Node.js 18+ | Runs the app development server. |
| pnpm 8+     | Installs the app's packages.     |
| Git         | Downloads the project.           |

If you already have Node.js, install pnpm with:

```bash
npm install -g pnpm
```

## Run In A Browser

```bash
# Build the latest release, which matches the stores and the browser app.
# Its tag is on https://github.com/nrajesh/vaulted.money/releases/latest
git clone --branch vX.Y.Z https://github.com/nrajesh/vaulted.money.git
cd vaulted.money
pnpm install
pnpm dev
```

Open [http://localhost:8081](http://localhost:8081).

If the terminal shows a different local address, use the address shown there.

## Run As A Desktop App

```bash
pnpm run electron:dev
```

Use this instead of running `pnpm dev` separately. The desktop command already starts the local web server before opening Electron.

## Your First Five Minutes

1. Open Vaulted Money.
2. Create a ledger, such as `Personal`.
3. Choose your main currency.
4. Go to Transactions.
5. Add a transaction with a date, account, payee, category, and amount.
6. Add a few more transactions or import a CSV from your bank.
7. Visit Dashboard, Budgets, Analytics, and Reports to see what changed.
8. Export a backup before relying on the data long term.

## What To Remember

- Local-first means private, but it also means you must keep backups.
- Clearing browser site data can remove your ledger.
- Browser private/incognito windows are not a safe place to keep finance data.
- The desktop app is usually a better choice if you want a dedicated local app window.

## Common Fixes

If install fails:

```bash
rm -rf node_modules
pnpm install
```

If the browser cannot open the app, check the terminal for the actual Vite URL.

If Electron says the port is already in use, stop any old `pnpm dev` process and run:

```bash
pnpm run electron:dev
```
