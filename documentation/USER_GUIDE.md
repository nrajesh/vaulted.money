# User Guide

This page explains Vaulted Money as an app, not as a code project.

## Core Concepts

| Term        | Meaning                                                             |
| ----------- | ------------------------------------------------------------------- |
| Ledger      | A separate money book, such as Personal, Business, or Joint.        |
| Transaction | One money event: income, expense, or transfer.                      |
| Account     | Where money lives, such as checking, savings, cash, or credit card. |
| Payee       | Who the money went to or came from (shops, people, employers).      |
| Category    | What the money was for.                                             |
| Budget      | A limit, goal, or plan for a category over time.                    |
| Backup      | A file copy of your local data.                                     |

## Basic Flow

1. Create a ledger.
2. Add accounts.
3. Add transactions manually or import a CSV.
4. Categorize transactions.
5. Create budgets.
6. Review the Overview, Charts, Reports and Spending insights.
7. Export backups regularly.

## Ledgers

Use ledgers when you want clean separation. For example:

- Personal spending
- Family or joint expenses
- Freelance or business finances
- A travel budget

Each ledger can have its own currency, accounts, transactions, budgets, and reports.

## Transactions

Transactions are the heart of the app. A useful transaction usually has:

- Date
- Account
- Payee
- Category
- Amount
- Optional remarks

Expenses are stored as negative amounts. Income is stored as positive amounts.

Type cents with a comma or a dot, whichever your keypad offers: `4,50` and `4.50` are the same amount, and `1,234` is a thousand and more. When you leave the box, it shows the amount the way it was read. If it cannot be read, as with `12.50.5`, the box says so and nothing is guessed.

**Sums in an amount box.** Every amount box works out a sum: type `12.50+8.20` and `= 20.70` appears under it. You can use `+`, `-`, `*` and `/`; multiplying and dividing go first, as in school. On a phone or tablet a row with **+ - × ÷ =** sits just above the keypad while you are in the box. Saving uses the result, so pressing **=** is optional.

**Fill in the decimals for me.** Turn this on under **Settings → Typing amounts** and digits fall into place from the right: `1234` becomes 12.34. A pasted amount keeps its value, and the number after × or ÷ is taken as you type it, so `12.34 × 3` means three. It is off to begin with and applies to this device only. Exchange rates are typed as before.

**Decimals.** On **Automatic**, each currency gets the decimals it needs: 2 for the euro, 0 for the yen, 3 for the Kuwaiti dinar. Choose 2, 3 or 4 in the same place if you want more. A currency never shows fewer than it needs.

**Days and totals.** While the list is sorted by date, each day is a heading with what came in minus what went out that day. Transfers are left out, as in every other total. A day in one currency keeps it; a day with several is converted to your display currency. The total follows your filters, so with one account picked it is that account's day. When a day does not fit on one page, a line such as **More from this day on the previous page** takes you to the rest of it; the total is always that of the whole day.

**Colours for payments to come.** A payment that is still to come says how soon it is. It turns **orange** when it is due within 3 days, and **red** when it leaves its account below its limit at the end of that day (see [Account limits](#account-limits-and-closed-accounts)). The app looks a month ahead.

## Scheduled Payments

A transaction that comes back on a schedule has a **Repeats** setting (for example every month, or every 2 weeks). The same word is used on the Add transaction screen and in the Scheduled transactions list.

**Which day of the month.** A schedule that repeats every so many months or years also asks **On the**:

- **Date** with a number, **1** to **31**: the same day each time. For the 17th of every third month, set **Repeats** to 3 months and pick **Date** and **17**. The schedule's date moves along with your choice. For the 29th, 30th and 31st, a shorter month uses its last day, and the next month goes back to the 30th.
- **First**, **Second**, **Third**, **Fourth** or **Last**, together with a day: **Monday** to **Sunday**, **Weekday** (Monday to Friday) or **Weekend day**. So the last weekday, or the second Tuesday. **Last** also has **Day**, the last day of the month.
- **If it's a weekend** moves a payment that falls on a Saturday or Sunday to the **Friday before** or the **Monday after**. The month after, it is back on its own day. When a month ends on a Sunday, **Monday after** therefore gives the 1st of the next month. It works with any date, not only the 31st.

A schedule in weeks asks **On** for the day of the week instead.

The window shows the next three dates with their weekdays, so you can see that you picked the right thing. If you use the app on more than one device, update all of them to 2.8.0 or later: an older version does not know these choices and would use the plain day of the month.

**Missed payments.** Scheduled payments are added when the app is open. If one came due while it was closed, it waits at the top of Transactions under **Missed payments**. Tap one to see its category, notes and how often it repeats, and what arrives on the other side of a transfer. **Add** records it on the day it was due, and **Skip** leaves it out (it asks first). **Add all** and **Skip all** answer every one at once. A payment you already typed in yourself for that day is not asked about, and a transfer is asked about once. With sync on, answering on one device is enough. What you added is listed in **Change history**; undoing it there puts the question back. To try it without waiting, **Generate demo data**: every demo ledger has some.

**Starting a schedule late.** A new schedule can start up to a year ago. When you save it, the app asks whether to record the payments it missed as well: **Record and schedule** adds them on their own days, **Only schedule** leaves them out (choose this if you entered them yourself). Either way the schedule carries on from its next date.

**Skip date or Delete series.** When you skip or delete one entry of a schedule, in Transactions or in Scheduled transactions, the app asks what you mean: **Skip date** leaves out that day only, and **Delete series** ends the whole schedule. For a transaction already made, the first choice is **Only this one**. Transactions it already made stay. For a transfer, both sides follow. **Undo** in the message brings everything back.

**Smart schedule creation** (Scheduled transactions screen) looks through your last year for payments that really repeat: weekly, every 2 weeks, monthly (at least 4 payments, or 3 in consecutive months), every 3 months, or yearly (two payments about a year apart). It judges the spacing between payments, not the average, so purchases that merely average out to monthly are not suggested. Amounts must be consistent (strictest for shopping, food and groceries, looser for bills and income), payments that stopped long ago are left out, and a schedule you already have is skipped. Money you move between your own accounts every month (a loan payment, savings) is suggested as one transfer, also when your bank export gave it no payee and nobody linked the two sides. Strong matches are ticked under **Likely repeats**; weaker ones sit unticked under **Possible repeats (check these)** for you to review.

## Attached Bills

You can keep a photo or PDF of a bill with a transaction.

- Open the transaction (or add a new one) and choose **Attach file**. Pick a photo or a PDF, up to 25 MB.
- Or, when adding a transaction, choose **Scan bill** to pick a photo or PDF and read the date, total and payee on this device. The bill is attached and the fields are filled in for you to check; nothing is saved until you press Save. Photos are read the same way on every device; Tamil print is not supported. On a bill in a currency with three decimals, such as the Kuwaiti dinar, `12.500` is read as twelve and a half; if the bill names no currency, the ledger's decides. If the bill shows no date, the date already filled in is kept and a note says so. If the exact same file is already attached to another transaction, a note tells you which one.
- To add several at once, open **Transactions → Actions → Scan bills** and pick the photos or PDFs (on a computer you can pick a folder). They are read one by one on this device; you can stop at any time and review what was read so far. On the review screen, rows marked **Check** need you first (an unclear or missing date, total or payee). A payee you have not used before gets a note and is added to your payees when you save. The same file picked twice, or one already attached to a transaction, starts unticked. A bill with the same date, payee and amount as an existing purchase is only a note and stays ticked, because repeat purchases happen. Choose the account and category once at the top, then **Add**. The whole batch appears in **Change history**, where one Undo removes it.
- Or drop a file on a transaction in the list (desktop app, website, and iPhone or iPad when you drag a file in from another app). If it already has a bill, you are asked before it is replaced.
- A bill's amount never has to match the transaction: a shared lunch or a part payment is fine.
- A clip appears on the transaction in the list. Tap or click it to view the bill. From there you can **Download** it.
- In the transaction, **Replace** swaps the file and **Remove** deletes it (you are asked first).

How bills are stored:

- The app keeps its own copy on this device. Nothing is uploaded. If the original file is moved or deleted later, the copy is still there.
- Photos are made smaller (to about 1600 pixels on the long side, WebP or JPEG). Small PDFs (up to 500 KB) are kept as they are; bigger ones are kept as an image of their first five pages.
- Deleting a transaction deletes its bill. **Undo** in the message after a delete brings both back. Undoing **Delete all** in Change history brings the transactions back without their bills. Duplicating a transaction does not copy the bill.
- **Backup & data → Manual** shows how much space this ledger's bills use, and warns when the device's storage is nearly full. The first time you attach a bill, the app asks the browser to keep its storage (so it is not cleared to free space).
- If a bill's file cannot be found, the viewer says so; the transaction itself is never affected.

## Searching And Filtering

The search box above your transactions, on the Overview, Charts, Reports and Scheduled transactions screens, understands plain sentences. Type what you want and the box lists what it understood, for example:

- `groceries over 50 last month`
- `corner roast cofee expenses since 2020` (typos are fine)
- `between 2025 jul and sep`, `2 weeks from today`, `in 3 months`
- `€100`, `between 10 and 20`, `top 5 expenses`, `the largest expense coming up in next 2 weeks in checking account`

Each understood piece is its own chip with an icon, in one row that scrolls sideways: date, amount, income or expense, account, category, payee and leftover text. Pick one to apply it, and the others stay on offer until you press **Done** or **Clear**. **Apply all** takes whatever is left. Applied filters show as chips in a row above the box (it reads "No filters applied" when there are none); click a chip to remove it. Nothing is applied until you pick it.

Naming an account ("in checking account") narrows the search to that account instead of adding it to the accounts the page already has selected; naming a second account adds it. "Largest" or "smallest" with no number means just one.

**Tapping an account, a budget, a payee or a report line** opens Transactions with filters for just that. **Filtered by reference** then shows under the search box; its × puts back the filters you had before.

How filters combine: **a transaction must match every filter you apply** (for example the payee _and_ the date). Several of the same kind, such as two payees, match either. The box does not read "or" between different kinds of filter.

Names match singular and plural ("grocery" finds Groceries) and tolerate small typos; a name matched that way is marked "matched ...". If you press Enter without choosing, **Search text** looks for your words in the payee, category, account and remarks.

The Accounts list has its own search with the same reading: `negative`, `savings`, `over 1000`, `between 100 and 500`, or part of a name.

## Renaming A Ledger And Importing A Backup

On the ledger screen, the pencil on a ledger renames it.

Importing a backup file **adds** its ledgers and keeps yours; a name already in use gets a number, such as "Home (01)". Tick **Reset current data** only if the file should replace everything.

## CSV Import

When you add a file to a ledger that already has some of its rows (same date, account, payee and amount), the app asks first: **Skip those**, **Import all** or **Cancel**.

Dates such as 12/11/2026 are read as day then month, unless some date in the file can only be month first.

Use CSV import when you already have bank history. The app lets you map CSV columns to fields like date, amount, account, payee, category, and notes.

Before mapping, choose:

- **Into**: an existing ledger or a new one (asked on the ledger screen).
- **Add** or **Replace transactions**. Replace swaps the transactions only; scheduled payments and budgets stay.
- **Remove unused payees & categories** (off by default): tidies up after the import. Scheduled payments that use a removed item are ended.
- **Amount sign convention**: whether spending appears as negative or positive numbers. The app suggests one from your file; you can change it.

After importing, check a few rows manually so you trust the mapping before making decisions from the reports.

## Importing Accounts

**Accounts > Actions > Import CSV** adds many accounts at once. After you pick the file, a column picker opens before anything is saved:

- Each detail (account name, currency, starting balance, remarks, account type, group) shows the column it was matched to by name. Change any that are wrong, or choose **Not in this file**. Only the account name is required.
- **Amounts look like** reads `1.234,56` and `1,234.56` alike; it detects the format from the file, or you can pick one.
- The account type comes from a type column (Checking, Savings, Credit Card, Investment or Other, in English). Without one, a group column that names a type (Savings, Investments) is used, then the account name (CC, Loan, Fund). Anything else becomes Checking, and you can change it later.
- The preview shows the first accounts with their type and balance, how many will be added, and how many rows have no name (such as a totals line) and will be skipped.

Accounts that already exist are left unchanged. Any delimiter works (`,`, `;` or tab). **Export CSV** writes `Account Name,Currency,Starting Balance,Remarks,Hidden,Type,Closed,Warn Below`, and importing that file brings all of it back.

## Account Limits And Closed Accounts

Each account on the **Accounts** page shows its next payment of the coming week ("Funkelnetz in 2 days · €45.90"), or that nothing is due. Its colour tells you whether the money is there:

- **Red**: the account is below its limit, or a payment of the next 7 days takes it there. The card says on which day and what is left.
- **Orange**: it stays above the limit, but only just.
- **Grey**: the account is closed.

**The limit** is **Warn me below** in the account's edit window. Left empty it is 0, for a credit card its credit limit, and for a loan (an account of type Other that starts below zero) there is none, so a loan is not red all the time. Set your own, such as 250, to be warned earlier. The app looks at the balance at the end of each day, so a salary and a rent on the same day do not cause a false warning.

**Closing an account.** Choose **Close account** in its **…** menu, or switch on **Closed account** when you edit it.

- It moves to a grey **Closed** group and is no longer offered when you add a transaction or a schedule, import a statement or scan bills.
- Its past transactions stay, and you can still search and filter for them.
- Scheduled payments on it keep running until you delete them. The edit window tells you how many there are.
- **Reports** leave it out, with its transactions. **Include closed accounts** on the Reports pages brings it back, and so does picking it in the filter.
- **Reopen account** in the same menu undoes it.

Hiding is different: a hidden account only leaves the Accounts page, and counts everywhere else. When you pick an account for a transaction, hidden ones are listed last, under **Hidden accounts**.

## Changing The Order Of Accounts

- **With a mouse:** drag an account by the dots beside its checkbox.
- **On a phone or tablet:** tap **Rearrange** in the bar at the bottom of the Accounts page, drag the dots, and tap **Done**. Until you do, the dots are hidden, so scrolling never moves an account.

## Editing Several Accounts At Once

Tick the accounts you want on the **Accounts** page (the checkbox on each card), then press **Edit** in the bar that appears. You can tick a whole group, such as everything a CSV import put under Checking.

- **For all** sets one account type or currency on every selected account at once.
- Below that, each account has its own **Account type**, **Currency** and **Starting balance**, so you can fix balances one by one in the same place.
- A **Credit card** also gets a **Credit limit**. Leave it empty for no limit. The limit only applies to credit cards.
- Changing an account's currency also changes the currency of its transactions and recurring payments, as editing one account does. The dialog says how many transactions that is.
- **Warn me below** sets each account's limit, and **Closed** closes it (see [Account limits](#account-limits-and-closed-accounts)).
- **Save changes** saves every account in one go. If one can't be saved, none are. The count beside it shows how many accounts you changed.

Names and remarks are still changed one account at a time with the account's own edit button. The Local API does the same with `PATCH /ledgers/{id}/accounts` (see the API docs).

## Bank Statement Import

**Transactions > Actions > Import bank statement** reads a statement PDF downloaded from your bank. The PDF is read on your device and never sent anywhere; a password, if it has one, only opens it and is not saved.

1. **Choose statement PDF.** The app finds every transaction and whether money went in or out, using the balance column when there is one.
2. **Pick the account** the statement belongs to, and a category for all rows if you like.
3. **Check the rows.** Each row has a date, payee, amount, category and sub-category you can change. The payee field offers your existing payees as you type, or adds a new one (marked **new payee**).
   - Rows already in the account (same day and amount) start unticked.
   - Rows in **red** need a look and say why: in or out is unclear, day and month may be swapped, no payee, no date or no amount. **Go to first** jumps to one; **Only rows that need a look** hides the rest. The red mark goes once you fix the row.
   - **Select all** ticks or unticks the rows shown.
   - A payee you categorized before keeps that category (**as before**).
4. **Suggest categories for ticked rows** (optional) asks your AI provider about ticked rows that are still Uncategorized. Only payee, category and sub-category names are sent, 25 payees at a time; categories fill in as each batch answers (**AI**). **Stop** keeps what has arrived.
5. **Add N transactions.** If the button is off, a note says why: a ticked row has no payee, date or amount. Fix or untick the red rows. The whole import is one entry in Change History, so it can be undone.

The desktop Local API does the same with `POST /ledgers/{id}/statements/import` (see the API docs).

## Budgets And Reports

Budgets help you compare your plan with your actual spending. Reports help you answer questions like:

- How much did I spend this month?
- Which categories changed over time?
- What is my net worth?
- How much income came in?
- Are savings improving or shrinking?

**Financial alerts** (Reports: Detailed) follow the same rules as the Accounts page: your real balances today and a month ahead, whatever dates you filter on. Loans and closed accounts are left out. **Money flow** is a chart from the width of a phone turned sideways, and a list of the biggest flows on anything narrower.

**One rule for every total.** Overview, Reports, Charts and Budget status all leave out transfers (the **Transfer** category) because moving money between your own accounts is neither income nor spending, and each says which dates it covers. The **Exclude Transfers** switch only changes which rows the lists show, never these totals. Reports leaves out closed accounts until you switch on **Include closed accounts**. It also counts scheduled expenses that have not happened yet, and says how much of its total they make up. Budget status adds up each budget over its own month, quarter or year, so it follows the budgets, not the date filter.

## Optional AI Categorization

Vaulted Money can use a provider you configure to help categorize transactions. This is bring-your-own-key: you choose the provider and enter your own API key.

Supported provider types include Gemini, OpenAI, Anthropic, Mistral, Perplexity, and custom OpenAI-compatible endpoints.

API keys stay local and are not exported in backups. You must re-enter keys on a new device.

Each provider card says where payee names go: **Local** (this computer or your home network) or **Cloud** (a company's servers). Before anything is sent to a provider's address (testing the connection, loading its models, or asking for category suggestions) the app shows a permission screen that names the provider and its address and lists what would be sent: payee names, category and sub-category names, and your API key with a short test message. Choose **Allow** or **Don't allow**; nothing is sent unless you allow it. Every card in **AI & agents** shows whether sending is allowed and has **Withdraw permission**; removing a provider or turning AI features off withdraws it too. Every bulk run also says how many payee names it is sending and to whom. Amounts, dates, accounts and notes are never sent, with one exception you ask for: **Ask AI** on a scanned bill sends the text read from that bill (including its amount and date), and the permission screen says so first.

Everything AI is on one page, **AI & agents**, in the menu. It holds a master **AI features** switch and two bars you can open and close, each green when ready: **AI inside the app** (providers, their API keys and models, used by Auto-categorize) and **Chat with your money using an external AI agent** (Claude, Codex or a local model, plus the Local API port and token). The two are independent: **Allow agents to connect** switches agent access and the Local API on and off, and does not affect AI inside the app. Connecting an agent needs the desktop app, so on the web that section says so. The local-model option is offered in the desktop app only. A phone or tablet has no model server of its own, and browsers do not let a website call a server on your own computer, so the website and the iOS and Android apps do not show it; they offer "Another OpenAI-compatible service" for hosted services instead. A model running on your own computer needs no API key: choose **Custom (OpenAI Compatible)**, enter its address, click **Load models** and select your model.

**Settings** shows the open ledger's own settings first, then the ones that apply to every ledger on the device. Settings, AI & agents, Languages, Currencies and Backup also open with no ledger open: use the **Settings** button on the ledger screen.

## Categorize missing

If some uncategorized transactions look like money moved between your own accounts, **Categorize missing** first lists those pairs. Tick the real transfers and link them, or choose **Continue without linking**. Linked pairs get the **Transfer** category and are left out of categorizing; nothing is linked unless you tick it. Closing the window cancels. Pairs that are already categorized are found with **Detect transfers**.

Both windows have **Keep my categories**, on to start with: linked rows keep the category you gave them, and reports still count them there (blank ones become **Transfer**). Switch it off to set both sides to **Transfer**, which reports leave out.

Saving one side of a transfer changes the other only where you changed something, so it stays in its own account.

Linking two selected transactions by hand also keeps their categories, as does editing a transfer later: the category changes only if you change it or pick a different account as the payee.

## Change History

**Transactions → Actions → Change history** lists what Categorize Missing, transfer linking, duplicate cleanup, transaction CSV imports, suggested schedules and budgets and added missed payments changed in the open ledger, newest first. It is also in the side menu under **More options**. The message after most of these also has **View changes**.

- Open a run to see each transaction before and after. For Categorize Missing it says whether the answer came from your history or the AI, and which payees got no answer.
- Tap a transaction to open it.
- **Undo** one row or **Undo all**. Transactions edited since then are left alone, and a linked pair is undone together. Undoing suggested schedules or budgets removes them, except ones you changed since; transactions a schedule already created stay.
- An import that replaced or tidied up data can't be undone here; use its safety copy.
- The history stays on this device. It is not in backups, exports or sync, and restoring a backup clears it. The newest 50 runs per ledger are kept, with at most 20,000 transactions.

On a "Before an AI change" safety copy (**Backup & data → Automatic**), **See what changed** lists the categories in the open ledger that differ from that copy, including your own later edits.

## Backups

Because Vaulted Money is local-first, backups matter.

**Backup & data** is one page with three tabs: **Automatic** (scheduled backups and safety copies), **Manual** (export and import a file) and **Reset & demo**. The old **Your data** address opens its Manual tab.

Use backup exports before:

- Clearing browser data
- Switching devices
- Reinstalling the app
- Trying a major upgrade
- Importing a large CSV

Encrypted backups are recommended when the file may live in cloud storage or on a shared computer.

**Attached bills in backups.** **Export backup** saves a `.json` file or, when you have attached bills, a `.zip`: the usual backup plus every bill. The message afterwards says how many bills are in it and, on a phone, where the file is. A `bills` folder in your sync folder can hold more files than that, because files of removed bills stay there for 30 days (see sync below). Encrypted exports and scheduled backups stay `.lock` files and carry the bills inside. **Import** takes `.json`, `.zip` and `.lock` files. If a bill in the file is missing, renamed or damaged, or its transaction is not in the backup, it is skipped and the import says how many; nothing else is affected. Older `.json` backups still restore (they have no bills); bills of transactions that come back are kept.

**Scheduled backups** are always encrypted: you choose a password when you set one up, and you need it to restore any of its files. The password stays on this device and is never put in a backup or export, so after restoring onto another device, set the schedule up again there. A schedule made before this rule without a password is paused; delete it and create it again.

### Demo data

**Generate demo data** (under **Reset & demo**, or on the ledgers screen) replaces everything in the app with four made-up ledgers, dated so that they end today. Use it on a device without your own books, or save a backup first. Besides years of history, each ledger has something waiting:

| Ledger           | Missed payments                                                      | Repeats worth opening                                                                                     |
| ---------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Home Budget      | Three: a quarterly one, a transfer to savings and a one-time payment | The 31st, the second Tuesday, and a lesson that moves to the Friday before a weekend                      |
| Child Budget     | Seven weeks of swimming lessons (**Show all**, **Add all**)          | The first Saturday, and the last day of the month                                                         |
| Offshore         | One in rupees and a transfer from euros to rupees                    | The last weekday, the fourth Thursday once a year, and a service that moves to the Monday after a weekend |
| Freelance Studio | A fee you receive and the accountant's bill                          | The last Friday, the first Monday every two months, and one that is due every day                         |

### Safety copies

Some actions change a lot of your data at once. Just before one of them, the app quietly saves a full copy of your data, so you can go back if the result isn't what you wanted. A copy is made before:

- importing a CSV file of transactions, accounts, payees or categories (with sub-categories), including imports made through the Local API
- an AI change, such as **Categorize missing**
- a sync that brings in changes from another device (a sync that changes nothing makes no copy)
- **Generate demo data**
- **Reset all data**
- restoring a backup file or a safety copy

The copies are listed under **Automatic safety copies** under **Backup & data → Automatic**, newest first, with why and when each was made and how many ledgers it holds. The app keeps the last 5 and deletes older ones by itself.

- **Restore** replaces all your current data with the copy. Before it does, the app saves a copy of your current data, so you can undo the restore. The app then reloads.
- **Save as file** keeps a copy as a backup file you can store wherever you like.
- **Delete** (in the **⋯** menu) removes one copy. To remove several, tap **Select**, tick the ones you want and delete them together.

**A backup file in your own folder.** Before **Generate demo data**, **Reset all data** or an import that replaces everything, the app also saves a full backup file, attached bills included, in a folder you choose. It asks for the folder the first time and uses the same one after that, or the folder of a scheduled backup if you have one (that file is encrypted with the schedule's password). A file in a folder you picked yourself is not encrypted. You can go on without a file, or cancel. Some browsers can't save to a folder; there, export a backup first. Unticking **Keep a safety copy on this device** in the reset window also skips this file.

Things to know:

- Copies stay on this device. They are never sent anywhere, and they are deleted along with the app. To keep something safe for longer, use **Save as file** or export a backup.
- **Reset all data** keeps a safety copy unless you untick **Keep a safety copy on this device**, which erases the copies too. With the box unticked, a button lets you save a backup file by hand first. Afterwards, the empty ledgers screen offers **Restore what you had** (scheduled backups need setting up again). **Generate demo data** keeps the copies too.
- Copies never include your AI API keys. Restoring a copy keeps the AI providers and keys already set up on this device, and this device's backup settings too: your scheduled backups, their folders and your backup password stay as they are now.
- If a copy can't be made (for example, because the device is full), an import, AI change or sync still goes ahead and the app warns you. A restore or **Generate demo data** replaces everything, so the app asks before going on without a copy.

## Syncing Between Devices

**Settings → Cross-device continuity** keeps devices in step through a folder that your own cloud service (iCloud Drive, Google Drive, Dropbox, Nextcloud) already syncs. There is no Vaulted Money server involved.

1. On each device, switch it on and choose the same folder. On the web this needs Chrome or Edge.
   - Pick a cloud service whose folder every one of your devices can open. Android does not offer iCloud Drive. On an iPhone, a cloud app whose folders are greyed out in the folder list does not let other apps use them.
2. Set the same **sync passphrase** on each device. The file (`ledger.json`) is encrypted on the device before your cloud service ever sees it. The passphrase stays on the device and is never put in a backup.
3. Work as usual. Changes are written to the folder as you go and picked up when you open or return to the app on another device.

**It syncs by itself.** You don't have to do anything: the app syncs when you open it, when you turn sync on, when you come back to it (on a computer: when you click into its window), and a moment after each change. When it opens it brings in your other devices' changes first and only then adds scheduled payments that are due, so those never cause a question about which copy to keep. If the folder does not answer within 20 seconds, for example without internet, the app carries on and syncs later. Your cloud service still has to carry the file between devices, which can take a minute or so.

**Pull down to sync now.** This is optional, for when you don't want to wait. On a touch screen, pull down from the top of any screen and let go: this device's changes go to the folder and the other device's come in, and a short message says **Data updated** or **Already up to date**. Do the same on the other device to bring its copy up to date. It only works while Cross-device continuity is on, never starts while a sync is running, and leaves text fields and swipeable cards alone. It does not make a backup; backups keep their own schedule.

When a sync brings in changes from another device, a short message says so.

If both devices changed since they last synced, the app asks which copy to keep, and shows how many ledgers and transactions each one holds and when the other was saved. The copy you do not choose is saved in the same folder as `ledger-conflict-<date-time>.json`, so nothing is lost; you can import it from **Backup & data → Manual** if you need it.

**Importing a backup while syncing.** With **Reset current data** ticked, the imported books replace the ones in the sync folder too, and so on your other devices, without a question; the folder's previous copy is kept as a `ledger-conflict-` file. Another device with changes of its own still asks before it takes them. Without that tick, the imported ledgers are added and synced like any other change.

**Attached bills** sync too, so partners sharing a ledger see the same bills. Each bill travels in a file of its own (`vm-bill-<id>.json`, encrypted with the same passphrase), written once into a `bills` folder inside your sync folder, so `ledger.json` stays easy to find. Bill files that an earlier version left next to `ledger.json` are still read. Big photos may reach the other device a little after the transaction: until then the clip is there and the bill opens once it has arrived. Removing a bill on one device removes it on the other. The file of a removed or replaced bill stays in the folder for at least 30 days, in case you change your mind, and is then deleted by a device that knew the bill. If you put a removed bill back, the device you did that on keeps an eye on its file and writes it to the folder again if another device deleted it. Files no device knows are never deleted: if old `vm-bill-` files remain (in `bills`, or beside `ledger.json` for older ones), you can delete them yourself when no device is syncing. Every device needs this version of the app: an older one stops with "made by a newer version" instead of dropping the bills.

If a device says the file is encrypted or the passphrase is wrong, enter the passphrase you set on the other device. If the passphrase is lost everywhere, choose an empty folder to start again.

## Local API (Desktop App)

The desktop app can run a local API so you can manage your data with scripts, Postman or your own interface instead of the GUI. It is off by default. Turn it on in Settings, copy the token, and see [API.md](API.md) and [API_COOKBOOK.md](API_COOKBOOK.md) for what you can do. For quick look-ups and changes from a terminal there is also a ready-made [command line tool](../cli/README.md), which needs no token. The API only accepts connections from your own computer and is not available in the web or mobile apps.

## App Icon Shortcuts And Siri (Phones)

Press and hold the app icon for **Add transaction**, **Add account** and **Search transactions**. On iPhone you can also ask Siri, or use the "Add transaction" action in Shortcuts. The form opens; nothing is saved until you press Save.

**Using Siri (iPhone).**

1. Open Vaulted Money once after installing or updating it, and give the phone a minute.
2. Ask Siri with one of the phrases below, including the app's name.
3. The first time, your iPhone asks **Turn on "Vaulted Money" shortcuts with Siri?** Tap **Turn On**.
4. The form opens. Fill in the amount and details, then press **Save**.

Siri only knows these exact wordings. Other wordings get a reply that Vaulted Money has not added support for that. Use the phrases for your phone's language.

| Language | Say one of these                                                                                                                                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| English  | "Add a transaction to Vaulted Money", "Add a transaction in Vaulted Money", "Record a transaction in Vaulted Money", "Add a payment to Vaulted Money", "Add a payment in Vaulted Money", "Record a payment in Vaulted Money"                         |
| Spanish  | "Añadir un movimiento en Vaulted Money", "Añadir un movimiento a Vaulted Money", "Anotar un movimiento en Vaulted Money", "Añadir un pago a Vaulted Money", "Añadir un pago en Vaulted Money", "Anotar un pago en Vaulted Money"                     |
| Dutch    | "Voeg een transactie toe aan Vaulted Money", "Zet een transactie in Vaulted Money", "Noteer een transactie in Vaulted Money", "Voeg een betaling toe aan Vaulted Money", "Zet een betaling in Vaulted Money", "Noteer een betaling in Vaulted Money" |
| Chinese  | "添加交易到 Vaulted Money", "在 Vaulted Money 中添加交易", "记录交易到 Vaulted Money", "添加付款到 Vaulted Money", "在 Vaulted Money 中添加付款", "记录付款到 Vaulted Money"                                                                         |

**Note a payment by hand (iPhone).** In the Shortcuts app, make a shortcut with the Vaulted Money action **Record expense** (or **Record income** for money received) and run it. It asks for the amount on a number keypad, keeps the app closed, and the entry waits under **Payments to check** (described below). **Discard all** clears every waiting entry at once.

**Tap to pay (iPhone).** Your iPhone can note a purchase each time you pay with a card in Apple Wallet. This needs an automation: an ordinary shortcut with the same action only runs when you start it yourself.

1. In the Shortcuts app, open **Automation** and add a new one.
2. Choose **Transaction** (called **Wallet** on some iOS versions).
3. Under **When I tap**, tick the cards you pay with. If there are categories, leave them all ticked.
4. Choose **Run Immediately**, then continue to a new, blank automation.
5. Add the Vaulted Money action **Record card payment**. No other action is needed.
6. Tap **Amount**, choose **Shortcut Input**, then tap it again and pick **Amount**. Do the same for **Payee** (pick **Merchant**) and **Card** (pick **Card or Pass**). Left empty, the action has no amount to note.

Paying then notes the purchase without opening the app. Next time you open Transactions it waits under **Payments to check**: press **Review**, check the form and save, or **Discard** it. Paying with a watch can note one payment twice: the same card, payee and amount within 10 minutes show once, with "Noted 2 times, shown once" below. If you really paid twice, such as two coffees in a row, press **I paid 2 times** before you save, and each shows on its own. The app remembers which account you used for each card. Only the number is kept, not the currency, so check the amount after paying in another currency. Waiting payments stay on this iPhone only: they are not in backups or sync, and they join whichever ledger is open when you save them.

If nothing appears after paying, check that the automation is on and still set to run immediately, and that Wallet may use mobile data (Settings > Apps > Wallet). The iPhone starts the automation, not Vaulted Money, and it sometimes runs late or not at all.

**Quick note (Android).** Press and hold the app icon and choose **Quick note**, or drag it from that menu to your home screen. Choose **Expense** or **Income**, type the amount, and the payee if you like, then press **Save**. The app stays closed. Next time you open Transactions the note waits under **Payments to check**: press **Review**, choose the account, check the form and save, or **Discard** it (**Discard all** clears them at once). Waiting notes stay on this phone only: they are not in backups or sync. Android does not tell apps about tap to pay purchases the way the iPhone does, so note those by hand.

## Swipe And Long Press

On a touch screen, the cards in these lists answer to a finger:

| List                          | Swipe left | Swipe right |
| ----------------------------- | ---------- | ----------- |
| Ledgers                       | Delete     | Edit        |
| Transactions                  | Delete     | Duplicate   |
| Scheduled transactions        | Delete     | Duplicate   |
| Budgets                       | Delete     | Edit        |
| Accounts, payees, categories  | Delete     | Edit        |
| Currencies                    | Delete     | —           |
| Safety copies (Backup & data) | Delete     | —           |

Where a list shows as a table instead of cards, nothing swipes. Scheduled transactions are cards only on narrow screens such as a phone; an iPad shows them as a table. Transactions are cards on a phone and in the list beside the details panel, but not in the full table.

- **A swipe only shows a button.** Nothing happens until you tap the button it reveals. Delete still asks you to confirm wherever it did before (ledgers, budgets, accounts, payees, categories and safety copies). To close a card without doing anything, tap anywhere else, scroll, or swipe it back.
- **Long press** a card to open its menu, the same one the **…** button opens. In the iPhone and Android apps you feel a light tap.
- **The buttons still work.** The **…** menu and the Edit and Delete buttons on the cards do everything the gestures do, so you never need to swipe. Screen readers, Voice Control and keyboards use them.
- Swiping works with a finger or a pen, not a mouse. It does not start inside a text field (so you can still select or edit text, such as an exchange rate), or right at the left edge of the screen (where iPhone's back swipe lives).
- Cards don't swipe while you are selecting several items or editing one. The built-in "Others" payee and category can't be deleted, so they don't swipe at all.
- The Budgets page shows every budget in one list, so there are no pages to turn. **Select All** picks every budget on the page, and Delete asks you to confirm with the count first.

**Selecting several:** on a touch screen, drag down a list with two fingers to tick every row you pass.

## Help And Display Settings

The **?** button at the top of every screen opens the help drawer.

- **Help & display** shows short tips for the screen you are on, each with a preview of the matching part of this guide. It also holds the display settings: text size (Default, Large, Larger, Huge, Largest), high contrast, and reduce motion (which follows your device until you change it). These settings are saved on this device only.
- **Ask AI** shows whether AI is switched on and set up, lists questions you can copy into an AI app connected to Vaulted Money (desktop app only), and links to the setup on **AI & agents**.

The small ⓘ buttons beside some page titles explain a feature in place. **Got it, hide this tip** hides one on this device; **Show hidden tips again** in the help drawer brings them back.

## App Lock (iPhone And Android)

App lock asks for Face ID, a fingerprint or your phone's passcode before the app shows anything. It is off until you turn it on.

- Turn it on in **Settings → App lock**. The phone asks you to confirm.
- Choose how long you can be away before it locks again: 2, 5, 15 or 30 minutes. The default is 2.
- The phone's own passcode always works if Face ID or the fingerprint fails. There is no separate app PIN.
- You need a passcode on your phone. Without one the switch is unavailable.
- If you remove your phone's passcode later, App lock turns itself off and the phone clears your saved AI keys, sync passphrase and backup passwords. Enter them again.
- It stops someone using your unlocked phone. It does not encrypt your books.
- The app is also hidden in the app switcher, whether App lock is on or off.

## Quick Hide (Desktop And Website)

Quick hide covers the whole app with one press, for when someone walks past or you step away. Nothing is closed: backups and the Local API carry on behind the cover.

- Press the eye button in the top bar, choose **View → Quick Hide** (Ctrl or Cmd+Shift+L) or the tray icon's **Quick Hide**, or use **Settings → Quick hide → Hide now**. Hiding is instant and never asks.
- **Unlocking** depends on the computer:
  - **Mac with Touch ID:** the Touch ID sheet.
  - **Website:** a passkey you set up in **Settings → Quick hide**. The browser asks for your fingerprint, face or PIN. The key stays on your device and nothing is sent anywhere. Setting it up shows a yellow warning: if the passkey is lost, restore a backup.
  - **Everything else (Windows, Linux, a Mac without Touch ID, a browser without passkeys):** one click on **Unlock**, so anyone at that computer can unlock it. The card says so. Windows Hello is planned.
- Nothing asks until you press **Unlock**, so a Touch ID sheet never appears over a window you are not looking at.
- **There is no way past the unlock method**, on the website or the Mac. If the website passkey does not work (a slow fingerprint, a cancelled prompt), press **Unlock** again; your device then offers its PIN. A Mac's Touch ID sheet likewise falls back to your login password. A button that skipped it would let anyone at the screen in, so there is none.
- If the website passkey is truly gone, the cover offers **Erase and start fresh**. It asks you to slide a control all the way across (a tap does nothing; with a keyboard, use the right arrow key), then deletes every book in that browser and reloads empty, and you restore a backup.
- If your device has no Touch ID, passkey support or screen lock, unlocking is a click: quick hide follows the choice you made for the whole device. The Settings card says so.
- Optional: hide when the window loses focus, and after 2, 5, 15 or 30 minutes idle. Choosing a folder or a file never hides the app halfway.
- It stays hidden after you quit and reopen the app.
- While hidden, the **Local API answers `423 locked`**, so a script or an AI agent cannot read what the screen hides. Unlock the app and try again.
- It is a privacy screen for someone looking at an unlocked computer. It does not encrypt your books, and someone with developer tools open on the website can step round it.

## Terms of use

The terms live at `/terms` (https://vaulted.money/terms), linked next to "Privacy policy" in the website footer and under Settings > About. In plain words they say the app is provided as it is, that backups (scheduled backups and exports) and access to your own devices, passwords and passphrases are your responsibility, that we are not liable for lost data or access to the extent the law allows (mandatory consumer rights stay), and that nothing in the app is financial, tax or legal advice. The text is in `src/i18n/areas/termsOfUse.ts`; the page is `src/pages/TermsOfUsePage.tsx`.

## Privacy Model

By default, Vaulted Money stores data locally in browser storage or the Electron app's local storage. There is no hosted Vaulted Money account and no central Vaulted Money server.

The Local API (desktop app, off by default) listens only on your own computer.

On iPhone and Android, your AI keys, sync passphrase and backup passwords are kept in the phone's secure store (Keychain or Keystore), not in the app's own storage.

The main exception is optional AI categorization. If you configure and use it, relevant categorization data is sent to your selected AI provider.
