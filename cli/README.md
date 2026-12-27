# Vaulted Money on the command line

Check a balance, find a payment or record a coffee without leaving your terminal. `vaulted` talks to the Vaulted Money desktop app on the same computer, so you see the same books in both, and what you add in one appears in the other.

- **One small tool, nothing to install with it.** It needs [Node.js](https://nodejs.org) 18 or newer and works the same on macOS, Windows and Linux.
- **Private.** It only talks to the app on your own computer and sends nothing anywhere else.
- **Made for scripts too.** Add `--json` to any command and pass the answer on.

It comes with the desktop app from version 2.6.2.

> On [docs.vaulted.money/cli](https://docs.vaulted.money/cli/) you can practise in the page itself: the simple examples below have a **Try it** button that runs them on made-up books.

## Before you start

| You need | Good to know |
| --- | --- |
| **The Vaulted Money desktop app**, 2.6.2 or newer | [Get it](../documentation/INSTALL.md) for macOS, Windows or Linux. It is a paid app. The website and the phone apps can't answer the tool. |
| **At least one ledger** in that app | No books yet? **Generate demo data** in the app gives you some to practise on. Only do this in an empty app: it replaces everything already there. |
| **The app running** on the same computer, under the same user | The tool asks the app for everything, so it can't work on its own or from another computer. |
| **[Node.js](https://nodejs.org)** 18 or newer | Free. [Step 2](#2-check-nodejs) shows how to see whether you have it. |
| **A terminal** | Already there: Terminal on macOS and Linux, PowerShell on Windows. |

**Optional:** [jq](https://jqlang.org), for most of the [recipes](#recipes). On a Mac with [Homebrew](https://brew.sh), `brew install jq` gets it.

You don't need an account, an API key or an internet connection to use it. Only the downloads need one.

Just curious? On [docs.vaulted.money/cli](https://docs.vaulted.money/cli/) the practice terminal needs none of this.

## Set it up

### 1. Let the app answer

Open the desktop app, go to **AI & agents** in the menu and switch on **Allow agents to connect**. The same switch covers scripts and this tool. Leave the app running; closing its window is fine, quitting it is not.

There is no token to copy: the tool finds the app's own settings.

### 2. Check Node.js

```bash
node --version
```

You need `v18` or higher. If the command is not found, install Node.js from [nodejs.org](https://nodejs.org) and open a new terminal.

### 3. Give the tool a short name

This makes `vaulted` work from any folder. Do it once.

**macOS** (app in the Applications folder)

```zsh
echo 'vaulted() { node "/Applications/Vaulted Money.app/Contents/Resources/cli/vaulted.mjs" "$@"; }' >> ~/.zshrc
source ~/.zshrc
```

**Linux, installed from the `.deb`**

```sh
echo 'vaulted() { node "/opt/Vaulted Money/resources/cli/vaulted.mjs" "$@"; }' >> ~/.bashrc
source ~/.bashrc
```

**Linux AppImage.** An AppImage moves its files on every start, so keep your own copy of the tool. It is two files, and they must stay in these two folders:

```sh
mkdir -p ~/vaulted-cli/cli ~/vaulted-cli/mcp
curl -fL https://raw.githubusercontent.com/nrajesh/vaulted.money/main/cli/vaulted.mjs -o ~/vaulted-cli/cli/vaulted.mjs
curl -fL https://raw.githubusercontent.com/nrajesh/vaulted.money/main/mcp/server.mjs -o ~/vaulted-cli/mcp/server.mjs
echo 'vaulted() { node "$HOME/vaulted-cli/cli/vaulted.mjs" "$@"; }' >> ~/.bashrc
source ~/.bashrc
```

**Windows.** In PowerShell, keep your own copy of the same two files:

```powershell
mkdir -Force "$HOME\vaulted-cli\cli", "$HOME\vaulted-cli\mcp"
iwr https://raw.githubusercontent.com/nrajesh/vaulted.money/main/cli/vaulted.mjs -OutFile "$HOME\vaulted-cli\cli\vaulted.mjs"
iwr https://raw.githubusercontent.com/nrajesh/vaulted.money/main/mcp/server.mjs -OutFile "$HOME\vaulted-cli\mcp\server.mjs"
if (!(Test-Path $PROFILE)) { New-Item -Force $PROFILE }
Add-Content $PROFILE 'function vaulted { node "$HOME\vaulted-cli\cli\vaulted.mjs" @args }'
. $PROFILE
```

If Windows says that running scripts is disabled, allow your own with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` and open a new window.

Your own copy does not update with the app. Run the download lines again after an update.

**From the source code.** In a clone of the repository, use `node cli/vaulted.mjs` wherever this page says `vaulted`.

### 4. Say hello

```bash
vaulted ledgers
```

If your ledgers appear, you are done. If not, see [When something goes wrong](#when-something-goes-wrong).

## Your first five minutes

**What do I have?**

```bash
vaulted accounts
```

```text
Account         Type         Balance  Currency
Everyday Card   Credit Card  -193.45  EUR
Joint Checking  Checking     3320.15  EUR
Rainy Day       Savings      6211.80  EUR
```

**Where did it go?** Newest first, 20 at a time.

```bash
vaulted transactions
```

**When was I last at the bakery?**

```bash
vaulted transactions --search bakery
```

**Record something.** Minus is money out, plus is money in.

```bash
vaulted add --account "Joint Checking" --payee "Corner Bakery" --category Food --amount -4.50
```

**Am I still within budget?**

```bash
vaulted budgets
```

**Oops, that was 5.20.** Every transaction in the list starts with its ID. Use it to change or delete that one.

```bash
vaulted edit transaction a78dde6c --amount -5.20
```

## The commands

| Command | What it does |
| --- | --- |
| [`vaulted ledgers`](#ledgers) | Lists your ledgers |
| [`vaulted accounts`](#accounts) | Accounts and their balances |
| [`vaulted transactions`](#transactions) | Finds transactions, newest first |
| [`vaulted add`](#add) | Adds one transaction |
| [`vaulted budgets`](#budgets) | What you spent against each budget and savings goal |
| [`vaulted edit`](#edit) | Changes a transaction, or the target of a budget |
| [`vaulted delete`](#delete) | Deletes a transaction, budget or savings goal, after asking you |
| [`vaulted api`](#api) | Sends any other request to the app |
| `vaulted --help` | Shows every option |

Two options work with all of them except `api`:

| Option | What it does |
| --- | --- |
| `--ledger NAME` | Which ledger to use. Needed only when you have more than one. Capitals don't matter. |
| `--json` | Prints the full raw answer instead of a table |

Put names with spaces in quotes: `--account "Joint Checking"`.

### ledgers

```bash
vaulted ledgers
```

Shows each ledger's name and currency. Use the name with `--ledger` in the other commands.

### accounts

```bash
vaulted accounts --ledger "Home Budget"
```

Balances are in each account's own currency and count transactions up to today, as the app does.

### transactions

| Option | What it does |
| --- | --- |
| `--search TEXT` | Finds the text in the payee, category, sub-category, account or note |
| `--from DATE` | From this day on, as `YYYY-MM-DD` |
| `--to DATE` | Up to and including this day |
| `--account NAME` | One account. Type the name exactly, capitals included. |
| `--limit N` | How many to show: 20 unless you say otherwise, 1000 at most |

Options add up, so this finds food paid from one account:

```bash
vaulted transactions --search food --account "Joint Checking" --limit 5
```

`--search` looks for the exact text. It does not read phrases such as "last month" the way the app's search box does; use `--from` and `--to` for dates.

### add

| Option | What it does |
| --- | --- |
| `--account NAME` | Required. The account it belongs to |
| `--payee NAME` | Required. Who you paid, or who paid you |
| `--category NAME` | Required. The category |
| `--amount N` | Required. `-12.50` is money out, `12.50` is money in. Use a dot, not a comma. |
| `--date DATE` | The day, as `YYYY-MM-DD`. Today if you leave it out |
| `--note TEXT` | A note |

```bash
vaulted add --account "Joint Checking" --payee "Maple Street Studio" --category Salary --amount 2650 --note "This month"
```

> **Check the spelling of names.** As in the app, an account, payee or category that doesn't exist yet is created. A typo in `--account` gives you a new account.

The answer ends with the new transaction's ID, so you can [change](#edit) or [delete](#delete) it straight away.

### budgets

```bash
vaulted budgets
```

`Spent` counts the budget's current period, in the budget's currency. Savings goals are in the same list.

### edit

**A transaction.** Take its ID from the first column of `vaulted transactions`, and give only what should change. The options are those of [`add`](#add): `--account`, `--payee`, `--category`, `--amount`, `--date` and `--note`.

```bash
vaulted transactions --search bakery
vaulted edit transaction a78dde6c --amount -5.20 --note "With a croissant"
```

**A budget or savings goal.** Use its name or its ID. `--amount` is the new target.

```bash
vaulted edit budget Food --amount 450
```

You see the old and the new line, so a slip is easy to spot and put back.

- **Keep the minus.** `--amount 5.20` turns an expense into income.
- **Check the spelling of names** here too: a new account, payee or category is created if it doesn't exist.
- **Transfers stay in step.** What you change on one side is carried over to the other, as in the app.

### delete

```bash
vaulted delete transaction adaa66d1
```

```bash
vaulted delete budget Fun
```

It shows what you are about to delete and asks. Only `y` or `yes` deletes; anything else leaves your books alone.

- **There is no undo.** Look at the line it shows before you answer.
- **Deleting one side of a transfer deletes both,** and an attached bill goes with its transaction. It tells you so before asking.
- **Deleting a budget keeps the transactions** it counted.
- **In a script nobody can answer,** so it refuses. Add `--yes` (or `-y`) to delete without the question.

The first characters of an ID are enough, four at least. If they fit more than one, or two budgets share a name, nothing happens and you see the ones to choose from.

### api

The commands above cover the everyday things. `vaulted api` reaches everything else the app can do: reports, transfers, scheduled transactions, imports and backups.

```bash
vaulted api GET /ledgers
```

The pattern is `vaulted api METHOD /path [JSON]`. Every path is in the [Local API guide](../documentation/API.md), and `vaulted api GET /` lists them for your version of the app.

> **`api` does what you ask, at once.** There is no "are you sure?". `DELETE /ledgers/…` removes that ledger and everything in it. Many bigger changes accept `"dry_run": true`, which shows the result without changing anything. Use it first.

Most paths need the ledger's id. Look it up once and reuse it:

```sh
LEDGER=$(vaulted ledgers --json | jq -r '.data[] | select(.name == "Home Budget") | .id')
vaulted api GET "/ledgers/$LEDGER/insights"
```

In PowerShell:

```powershell
$LEDGER = (vaulted ledgers --json | ConvertFrom-Json).data | Where-Object name -eq "Home Budget" | ForEach-Object id
vaulted api GET "/ledgers/$LEDGER/insights"
```

### Edit or delete anything else

> On [docs.vaulted.money/cli](https://docs.vaulted.money/cli/), **Build a command by filling in a form** writes most of these for you.

Accounts, payees, categories, scheduled transactions and ledgers have no command of their own. Use `api` for them: `PATCH` changes, `DELETE` deletes. It takes two steps.

1. **Find the ID** in the full list, for example the accounts:

   ```sh
   vaulted api GET "/ledgers/$LEDGER/accounts"
   ```

2. **Change or delete it.** Put that ID where it says `ID`:

| To do this | Type this |
| --- | --- |
| Rename an account | `vaulted api PATCH "/ledgers/$LEDGER/accounts/ID" '{"name": "Main Account"}'` |
| Delete an account | `vaulted api DELETE "/ledgers/$LEDGER/accounts/ID"` |
| Rename a payee | `vaulted api PATCH "/ledgers/$LEDGER/vendors/ID" '{"name": "Corner Bakery"}'` |
| Rename a category | `vaulted api PATCH "/ledgers/$LEDGER/categories/ID" '{"name": "Groceries"}'` |
| Change a scheduled transaction | `vaulted api PATCH "/ledgers/$LEDGER/scheduled-transactions/ID" '{"amount": -45}'` |
| Delete a scheduled transaction | `vaulted api DELETE "/ledgers/$LEDGER/scheduled-transactions/ID"` |
| Create a budget | `vaulted api POST "/ledgers/$LEDGER/budgets" '{"category": "Food", "target_amount": 400}'` |
| Change more of a budget | `vaulted api PATCH "/ledgers/$LEDGER/budgets/ID" '{"frequency": "Yearly"}'` |
| Edit a transaction | `vaulted api PATCH "/ledgers/$LEDGER/transactions/ID" '{"amount": -5.20}'` |
| Delete a transaction | `vaulted api DELETE "/ledgers/$LEDGER/transactions/ID"` |

**Good to know:**

- **These happen at once,** without a question. `null` means a deletion worked.
- **`api` needs the whole ID,** not only its first characters. `--json` shows it in full, for example `vaulted budgets --json`.
- **A new name follows through.** Transactions, scheduled transactions and budgets that use the old name get the new one.
- **Deleting an account** also deletes its scheduled transactions and budgets. Its past transactions stay.
- **Deleting a scheduled transaction** keeps the transactions it already made.
- **For one quick fix,** `vaulted edit`, `vaulted delete` or the app itself is easier.

### Schedules, reports and settings

These go through `api` too, and the form on the docs site writes them as well.

| To do this | Type this |
| --- | --- |
| List scheduled transactions | `vaulted api GET "/ledgers/$LEDGER/scheduled-transactions"` |
| Schedule a transaction | `vaulted api POST "/ledgers/$LEDGER/scheduled-transactions" '{"date": "2026-04-01", "frequency": "Monthly", "amount": -980, "account": "Joint Checking", "vendor": "Harbour Rentals", "category": "Housing"}'` |
| Skip one date | `vaulted api POST "/ledgers/$LEDGER/scheduled-transactions/ID/skip" '{"date": "2026-05-01"}'` |
| Income and expenses | `vaulted api GET "/ledgers/$LEDGER/reports/income-expense?from=2026-03-01&to=2026-03-31"` |
| Net worth on a day | `vaulted api GET "/ledgers/$LEDGER/reports/net-worth?to=2026-03-31"` |
| Month by month | `vaulted api GET "/ledgers/$LEDGER/reports/trends?from=2026-01-01"` |
| See the settings | `vaulted api GET /settings` |
| Change the default currency | `vaulted api PATCH /settings '{"base_currency": "EUR"}'` |
| Change the language | `vaulted api PATCH /settings '{"language": "nl"}'` |

**Good to know:**

- **How often** is `Daily`, `Weekly`, `Monthly`, `Yearly`, `One-time`, or a number with `d`, `w`, `m` or `y`: `2w` is every two weeks.
- **Reports as a table:** add `format=csv` to the address and `> report.csv` at the end of the line to save one for a spreadsheet.
- **`/settings` covers** the default currency, the language and the default AI provider. Exchange rates, ledger names, scheduled backups and more have their own addresses in the [Local API guide](../documentation/API.md).

## Recipes

These are for macOS and Linux, and most use [jq](https://jqlang.org), a small tool that picks values out of JSON. They use `$LEDGER` from the step just above.

### Show only the budgets you have broken

```sh
vaulted budgets --json |
  jq -r '.data[] | select((.is_goal | not) and .spent_amount > .target_amount)
    | "\(.category_name): \(.spent_amount) of \(.target_amount) \(.currency)"'
```

### Add up what you spent somewhere

```sh
vaulted transactions --search bakery --from 2026-01-01 --limit 1000 --json |
  jq '[.data[].amount] | add'
```

### Move money between accounts

`add` records one side only. A transfer needs both, linked:

```sh
vaulted api POST "/ledgers/$LEDGER/transactions/transfer" \
  '{"from_account": "Joint Checking", "to_account": "Rainy Day", "amount": 200, "date": "2026-03-02"}'
```

### Export to a spreadsheet

```sh
vaulted api GET "/ledgers/$LEDGER/transactions/export?from=2026-01-01&delimiter=," > transactions.csv
```

### Get a month's income and expenses

```sh
vaulted api GET "/ledgers/$LEDGER/reports/income-expense?from=2026-03-01&to=2026-03-31"
```

### Add a list of expenses

With a file `expenses.csv` holding lines such as `2026-03-02,Corner Bakery,Food,-4.50`:

```sh
while IFS=, read -r date payee category amount; do
  vaulted add --account "Joint Checking" --date "$date" --payee "$payee" --category "$category" --amount "$amount"
done < expenses.csv
```

For a real bank statement, use the app's own import: it spots duplicates and lets you check first.

### Undo what you added

`add` ends with the new ID. By hand, pass that to `vaulted delete transaction`. In a script, `--json` gives you the ID to keep:

```sh
ID=$(vaulted add --account "Joint Checking" --payee "Corner Bakery" --category Food --amount -4.50 --json | jq -r .id)
vaulted delete transaction "$ID" --yes
```

### Save a backup

```sh
(umask 077; vaulted api GET /backups/export > vaulted-backup.json)
```

This file is **not encrypted** and holds all your books, so keep it somewhere safe. `umask 077` makes it readable by you only. Attached bills are not in it; for encrypted backups with bills, use the app.

## Use it in scripts

- **Success or failure:** the exit code is `0` when it worked and `1` when it didn't.
- **Output and errors are separate:** answers go to standard output, error messages to standard error.
- **The same everywhere:** dates are `YYYY-MM-DD` and amounts use a dot, whatever your computer's language.
- **Lists in JSON** are under `data`. Payees are called `vendor` there, and notes `remarks`.

```sh
if ! vaulted accounts --json > balances.json; then
  echo "Could not reach Vaulted Money"
fi
```

In scheduled jobs (cron, launchd) your `vaulted` shortcut isn't loaded, so write the full paths of `node` and `vaulted.mjs`. The app must be running at that moment.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| `Vaulted Money is not running` | Open the desktop app and try again. |
| `Vaulted Money's Local API is off` | Switch on **Allow agents to connect** on the **AI & agents** page. |
| `Could not find Vaulted Money` | Open the desktop app once on this computer, as the same user. |
| `Vaulted Money is hidden` | Quick hide is on. Unlock the app and try again. |
| `Say which ledger with --ledger` | You have several. Add `--ledger` and one of the names it lists. |
| `Missing --payee` (or another option) | `add` needs an account, payee, category and amount. |
| `Nothing was deleted. Add --yes` | `delete` had nobody to ask, as in a script. Add `--yes` if you are sure. |
| `No transaction "…"` | Check the ID in `vaulted transactions`, and `--ledger` if you have several. |
| `fits 2 transactions` (or budgets) | Use the longer ID it shows. |
| `must be a number like -12.50` | Write the amount with a dot and no currency sign. |
| `must be a date (YYYY-MM-DD)` | Write dates like `2026-03-02`. |
| `Nothing to show.` | Nothing matched. Check the dates and the exact account name. |
| `argument is ambiguous` | The value starts with a dash. Tie it to its option: `--payee="-name"`. |
| `command not found: vaulted` | Open a new terminal, or repeat [step 3](#3-give-the-tool-a-short-name). |
| `Cannot find module` | The app moved, or your own copy is missing one of its two files. Repeat [step 3](#3-give-the-tool-a-short-name). |

Two more for Windows:

- **Git Bash** rewrites paths such as `/ledgers`. Put `MSYS_NO_PATHCONV=1` before `vaulted api`, or use PowerShell.
- **Windows PowerShell 5** drops the double quotes inside JSON. Use PowerShell 7.3 or newer for `vaulted api POST` and `PATCH`.

## Settings for special cases

You normally need none of these. They are environment variables:

| Variable | What it does |
| --- | --- |
| `VM_TOKEN` | Uses this token instead of looking it up. Find it under **Local API → Advanced** on the **AI & agents** page. |
| `VM_BASE_URL` | The app's address, if it isn't `http://127.0.0.1:47821/api/v1`. A port changed in the app is found without it. |
| `VM_CONFIG_FILE` | Reads the app's settings from this file |

The token opens all your books. Don't put it in a script you share. **Generate new token** on the same page makes the old one useless.

## Good to know

- **To change or delete,** use `vaulted edit` and `vaulted delete` for transactions and budgets, and [`vaulted api`](#edit-or-delete-anything-else) for everything else.
- **`vaulted delete` asks first. `vaulted api DELETE` doesn't.** Neither can be undone, so [save a backup](#save-a-backup) before you delete a lot.
- The tool never keeps a copy of your books. It asks the app, prints the answer and stops.
- Switch **Allow agents to connect** off and the tool gets no answers, until you switch it on again.
- What you pass on to other programs is up to you. Files you export are ordinary files.

**Where next:** the [API cookbook](../documentation/API_COOKBOOK.md) has longer recipes, the [Local API guide](../documentation/API.md) lists everything `vaulted api` can reach, and [AI agents](../mcp/README.md) shows how to ask about your books in plain words.
