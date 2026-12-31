# Local REST API

Vaulted Money's desktop app can expose its data over a local HTTP API, so scripts and tools on the same computer can manage ledgers, transactions and settings, and generate reports and backups.

- **Desktop (Electron) only.** The web and mobile builds have no process that can listen on a socket.
- **Off by default.** Turn it on from the **AI & agents** page (**Allow agents to connect**); the port and token are under **Local API → Advanced** on the same page.
- **The app must be running.** Closing the window only hides it, so the API keeps working until you quit the app.
- **Local-first.** The server binds to `127.0.0.1` and is never reachable from the network. The API itself sends nothing off the device, but an AI agent you connect to it sends what it reads to its AI provider (Anthropic, for Claude). A local model keeps everything on the device.

Prefer a terminal? The [command line guide](../cli/README.md) covers `vaulted`, which wraps the common requests (list, add, edit and delete) and needs no token.

## Quick start

1. Open **AI & agents**, switch on **Allow agents to connect**, and copy the token under **Local API → Advanced**. The section appears in every build, but it only has controls in the desktop app.
2. Call it:

```bash
export VM_TOKEN="<token from settings>"
export VM="http://127.0.0.1:47821/api/v1"

curl -H "Authorization: Bearer $VM_TOKEN" $VM/ledgers
curl -H "Authorization: Bearer $VM_TOKEN" $VM            # list every endpoint
```

`GET /api/v1` returns the full, current route table, and `GET /api/v1/openapi.json` an [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) description generated from the code (request bodies included), so they are always the authoritative reference.

Want an AI agent or model runner on this computer to use it (for example LM Studio with a local model, or Claude Code, which sends what it reads to Anthropic)? See the [MCP server](../mcp/README.md): twelve small tools instead of about 100, with previews before anything changes.

`GET /api/v1/health` answers `{"status": "ok", "version": "2.6.0"}`. The second field is the app version, the same number Settings > About shows, so a script can check which release it is talking to.

Prefer a GUI? A ready-made [Postman collection](postman/README.md) covers every endpoint. Building your own app or scripts? See the [API cookbook](API_COOKBOOK.md) and the machine-readable spec at `GET /api/v1/openapi.json`.

## Conventions

|           |                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------- |
| Base URL  | `http://127.0.0.1:<port>/api/v1` (default port `47821`)                                           |
| Auth      | `Authorization: Bearer <token>` on every request                                                  |
| Bodies    | JSON (`Content-Type: application/json`)                                                           |
| Lists     | `{ "data": [...] }`, transactions add `total`, `limit`, `offset`                                  |
| Errors    | `{ "error": { "code", "message", "details?" } }` with 400/401/403/404/405/409/413/423/502/503/504 |
| Deletes   | `204 No Content`                                                                                  |
| Downloads | `Content-Disposition: attachment` (see below)                                                     |

Dates must be real calendar days, either `YYYY-MM-DD` or a full ISO 8601 timestamp: `2026-02-30`, `03/04/2026` and bare numbers are rejected with `400`, and so is a garbage `from`/`to` filter. Currency codes are three letters (`EUR`; lower case is upper-cased). Custom frequencies and budget intervals need a positive number (`2w`, not `0w`), and a recurring transaction or budget cannot end before it starts.

Ledger data is addressed explicitly (`/ledgers/{ledgerId}/...`); the API never depends on which ledger is open in the UI. The open UI is refreshed after each change made through the API.

**Dates.** A transaction or schedule date is a calendar day with no time zone. Send `YYYY-MM-DD`; replies give `YYYY-MM-DDT12:00:00` (no `Z`), so the day is the same wherever it is read. A full timestamp is accepted and counts as the day it is on the computer running the app.

Transactions, recurring transactions and budgets refer to accounts, vendors, categories and sub-categories by **name**. Renames and deletes therefore update or remove those records too, but only in the ledger in the path: another ledger that uses the same name is never changed. A rename to a name already in use returns `409` and changes nothing. The app's own edit and delete buttons do exactly the same.
**Decimals.** Worked-out amounts (balances, totals, averages) are rounded to the decimals of their currency: 2 for euro, 0 for yen, 3 for Kuwaiti dinar, or more if Settings asks for more. Percentages have 2.

### While the app is hidden

**Quick hide** covers the app on screen. While it is on, every request that carries a valid token is answered `423` with `{ "error": { "code": "locked", "message": "Vaulted Money is hidden. Unlock it in the app, then try again." } }`, and nothing is read or changed. A request with a wrong or missing token still gets `401`. Scripts should stop and ask the person to unlock the app (Touch ID, or a click, depending on the computer), then retry; polling does not help. Scheduled backups keep running, because they write only encrypted files. The MCP server passes this on to the agent, which tells it to ask the person to unlock.

The check lives in the desktop app's server, not in a route, so `423` is not part of the Postman collection (no request can switch quick hide on); it is covered by `electron/apiServer.test.ts`.

## Endpoints

### Ledgers

|                                  |                                                      |
| -------------------------------- | ---------------------------------------------------- |
| `GET /ledgers` · `POST /ledgers` | list · create `{name, currency, short_name?, icon?}` |
| `GET/PATCH/DELETE /ledgers/{id}` | read · update · delete **with all its data**         |

Ledger names are unique, ignoring case and surrounding spaces: creating or renaming to a taken name returns `409`. Ledgers that already shared a name can still be updated as long as the name is not changed.

### Accounts

Under `/ledgers/{ledgerId}/accounts`. Accounts include a `balance` (starting balance plus transactions dated today or earlier, in the account's currency).

|                                 |                                                                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET` · `POST`                  | list · create `{name, currency, starting_balance?, type?, credit_limit?, remarks?, hidden?, closed?, min_balance?, sort_order?}`                                                                                                                       |
| `GET/PATCH/DELETE /{accountId}` | A new name propagates to the account's transactions, recurring transactions and budgets; a new currency to its transactions and recurring transactions. Deleting keeps past transactions but removes the account's recurring transactions and budgets. |

`type` is one of `Checking`, `Savings`, `Credit Card`, `Investment`, `Other`.

`hidden` leaves an account off the Accounts page until **Show hidden**; its transactions still count everywhere. `sort_order` (0 or more) is its place among accounts of the same type, as **Move up** and **Move down** set it.

`closed` marks an account that is no longer used: the app shows it in grey, no longer offers it for new entries and leaves it out of Reports. The API still accepts transactions on it. `min_balance` is **Warn me below**: the app marks the account when its balance, or a payment of the coming week, goes under it. `null` means the app's own limit (0, or a credit card's credit limit); send `null` in a `PATCH` to go back to that.

**Bulk edit.** `PATCH /ledgers/{ledgerId}/accounts` changes several accounts at once, as **Edit selected** on the Accounts page does. Send `{"updates": [{"id": "…", "type": "Credit Card", "currency": "EUR", "starting_balance": -111.97, "credit_limit": 3750, "hidden": false, "closed": false, "min_balance": 250}], "dry_run": false}`. Each update names an account `id` and only the fields to change. `credit_limit: null` or `min_balance: null` clears a limit. A new currency is copied to that account's transactions and recurring transactions, as a single `PATCH` does. Names and remarks are changed one account at a time, so they are refused here (`400`), like any other unknown field. The change is all or nothing:

- an id that is not an account of this ledger: `404`;
- an id listed twice, or an empty `updates` list: `400`;
- an invalid value, such as an unknown type or a negative limit: `400`.

The answer is `{dry_run, updated, unchanged, changes: [{id, name, changes}]}`. `changes` lists only the fields that actually change, and fields that already hold the value count as `unchanged`. With `dry_run: true` nothing is saved.

### Vendors

Under `/ledgers/{ledgerId}/vendors`.

|                                |                                                                                                                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET` · `POST`                 | list (`?include_accounts=true` to include accounts) · create `{name}`                                                                                                                                                                               |
| `GET/PATCH/DELETE /{vendorId}` | Rename propagates to transactions, recurring transactions and budgets. Vendors and accounts share names, so renaming to an account's name is a `409`. Deleting keeps past transactions but removes the vendor's recurring transactions and budgets. |
| `POST /merge`                  | `{target, sources: [...]}`: moves the sources' transactions to the target, then deletes the sources **with their recurring transactions and budgets**                                                                                               |

### Categories and sub-categories

Under `/ledgers/{ledgerId}/categories`.

|                                                     |                                                                                                                                                                                                                                    |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET` · `POST`                                      | list with nested `sub_categories` · create `{name, sub_categories?: [...]}`                                                                                                                                                        |
| `GET/PATCH/DELETE /{categoryId}`                    | Rename propagates to transactions, recurring transactions and budgets. Delete also removes the category's sub-categories and the recurring transactions and budgets that use it; past transactions keep the name.                  |
| `POST /merge`                                       | `{target, sources: [...]}`: moves the sources' transactions and sub-categories to the target (a sub-category the target already has is folded into it), then deletes the sources **with their recurring transactions and budgets** |
| `GET` · `POST /{categoryId}/sub-categories`         | list · create `{name}`                                                                                                                                                                                                             |
| `PATCH/DELETE /{categoryId}/sub-categories/{subId}` | Rename propagates like a category rename (`409` if the category already has the name). Delete clears the tag on transactions and recurring transactions and removes budgets scoped to it.                                          |

### Transactions

Under `/ledgers/{ledgerId}/transactions`.

|                                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`                               | Filters: `from`, `to` (`YYYY-MM-DD`), `account`, `vendor`, `category`, `sub_category`, `min_amount`, `max_amount`, `type=income\|expense`, `search`, `exclude_transfers`, `limit` (default 100, max 1000), `offset`                                                                                                                                                                                                                                                                                                                                                |
| `POST`                              | `{date, amount, account, vendor, category, sub_category?, remarks?, currency?}`. Negative amounts are expenses. `currency` defaults to the account's. Unknown accounts, vendors and categories are created, as in the UI. Optional `recurrence_frequency` (`None`, `Daily`, `Weekly`, `Monthly`, `Quarterly`, `Yearly`) and `recurrence_end_date` also create a linked schedule, as **Repeats** does: it starts at the first later occurrence that is today or in the future, and none is made when the end date has passed. The reply's `recurrence_id` names it. |
| `POST /bulk`                        | `{transactions: [...]}` (up to 1000)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `POST /transfer`                    | `{from_account, to_account, amount, date, to_amount?, remarks?}`: two linked legs. `to_amount` is required when the currencies differ and rejected (`400`) when they match and the amounts differ.                                                                                                                                                                                                                                                                                                                                                                 |
| `DELETE /transfer/{transferId}`     | delete both legs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GET/PATCH/DELETE /{transactionId}` | On a linked transfer the other leg follows only what you changed: date, category, remarks, and the amount when both legs share a currency. Its account moves only when the new payee is an account, and its own payee text is kept. Deleting one leg deletes both. Both match the app. `DELETE …?series=true` also deletes the recurring transaction it came from (the app's **Delete series**); earlier transactions stay, and a transaction that came from none is a `400`.                                                                                      |

**Balance after.** `GET` (the list), `GET /{transactionId}`, `POST`, `POST /bulk` and `PATCH` include `balance_after`: the account's balance, in its own currency, right after that transaction (the app's optional Balance column). It starts from the account's starting balance and adds the account's transactions oldest first; same-day transactions keep the order they were saved in. It is worked out from the whole ledger, so a filter or page never changes it, and future-dated transactions count in date order. It is `null` only if the transaction cannot be placed.

**Attached bills.** `GET` (the list) and `GET /{transactionId}` include `has_attachment`: `true` when a bill (photo or PDF) is attached. Other routes that return transactions (create, update, search) do not include the field. Deleting a transaction, both legs of a transfer, all of a ledger's transactions or the ledger also deletes the attached bills.

A transaction has at most one bill, at `/{transactionId}/attachment`:

|          |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUT`    | `{file_name, content_base64, content_type?}`: attach a bill, replacing any it has. Same rules as the Bill field in the app: PDF or photo (JPEG, PNG, WebP, HEIC), up to 25 MB, small PDFs kept as they are, photos and large PDFs made smaller. Returns `201` with the stored details (`id`, `file_name`, `mime_type`, `size_bytes`, `original_size_bytes`, `sha256`) and `also_attached_to`, the other transactions holding the same file. `400` for anything that is not a readable PDF or photo, `413` over 25 MB. |
| `GET`    | Downloads the stored file. `?format=json` returns its details instead. `404` when there is no bill, or its file has not arrived from another device yet.                                                                                                                                                                                                                                                                                                                                                              |
| `DELETE` | `{confirm_delete: true}`: removes the bill; the transaction stays.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

```bash
curl -X PUT "$VM/ledgers/$LEDGER/transactions/$TX/attachment" \
  -H "Authorization: Bearer $VM_TOKEN" -H "Content-Type: application/json" \
  -d "{\"file_name\": \"bill.pdf\", \"content_base64\": \"$(base64 < bill.pdf | tr -d '\n')\"}"
curl -o bill.pdf "$VM/ledgers/$LEDGER/transactions/$TX/attachment" -H "Authorization: Bearer $VM_TOKEN"
```

### Reading bills

`POST /ledgers/{ledgerId}/bills/read` reads a bill the way **Scan bills** does and reports what it found. It saves nothing: add the transaction with `POST /transactions` and attach the file with `PUT /transactions/{id}/attachment`.

Body: `{file_name, content_base64, content_type?, date_order?, language?, use_ai?, include_text?}`.

- The bill is read on this computer: a PDF's text directly, a photo or scanned PDF with the built-in text reader, which handles Latin-script languages and Chinese at once (`language` is still accepted but no longer changes anything). `date_order` (`DMY` default, or `MDY`) settles dates like 03/04/2026.
- The answer: `date` (`YYYY-MM-DD`), `payee`, `payee_is_new`, `amount`, `confidence` for each (`high` or `low`), `needs_check` (as a row marked Check in the app), `source` (`device` or `ai`) and `currency` (only from AI). Missing values are `null`.
- `use_ai: true` sends the bill's text (not the file) to the default AI provider, and only when the device reading is unsure. Its text includes amounts, dates and any account numbers. It needs a configured provider (`400 ai_not_configured`) that is allowed in the app (`409 ai_permission_needed`).
- `include_text: true` also returns the text read, for your own parsing.
- `400` for anything that is not a readable PDF or photo, `413` over 25 MB.

### Importing bank statements

`POST /ledgers/{ledgerId}/statements/import` reads a bank statement PDF the way **Import bank statement** does and adds its transactions to one account.

Body: `{file_name, content_base64, account, password?, category?, sub_category?, date_order?, dry_run?, include_duplicates?}`.

- The PDF is read on this computer, nothing is sent anywhere. It needs a text layer: a scanned (image-only) statement gives `400`. A protected PDF needs `password`, which is only used to open it and is never stored (`400 password_needed`, `400 wrong_password`).
- Every row with a date and a money figure is a transaction. In or out comes from a printed sign (`Dr`/`Cr`, minus, brackets), else the running balance (oldest-first or newest-first), else the Withdrawal/Deposit column. On a `Credit Card` account the balance is money owed, so a rising balance counts as spending. The day/month order is settled from the whole statement; `date_order` (`DMY` default) only decides when no date does. Opening and closing balance lines are skipped.
- `account` must be an account of the ledger (`404`); `category` (default `Uncategorized`) must exist (`404`); `sub_category`, if given, must belong to that category (`404`). The response repeats `category` and `sub_category`.
- Rows already in the account (same day and amount; each existing transaction answers for one row) are skipped unless `include_duplicates: true`. Rows with no payee name are skipped and counted.
- `dry_run: true` reports without adding. Otherwise the rows are added as one Change history entry (`action` `statement_import`) that can be undone in the app.
- The answer: `found`, `would_add`, `added`, `skipped_already_in_account`, `skipped_without_payee` and `rows`, each `{date, payee, amount, description, already_in_account, needs_check, check_reasons}`. `needs_check` matches a row the app marks in red; `check_reasons` says why, in the app's order: `sign` (in or out is unclear), `date` (day and month may be swapped), `payee` (no payee found; the row is not added).
- `400` for a file that is not a readable PDF, has no transactions or has more than 100 pages (it is refused, never imported in part), `413` over 40 MB.

### Search (natural-language phrases)

Under `/ledgers/{ledgerId}/search`. This is the code behind the search box in the app, so a script and the app read a phrase the same way.

|                        |                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /interpret?q=...` | Reads a phrase such as `starbuks over 20 last month` and changes nothing. Optional: `today=YYYY-MM-DD` (what "today" means, for repeatable results), `typos=false` (match names exactly). Prefix a name with `payee:` or `account:` (e.g. `payee:zerodha`) to say which kind it is when one name is both. Common phrases in Spanish, Dutch, Chinese and Tamil (periods, months, expenses, income, over, under) are read too. |

The response has three parts:

- `filters`: what was understood. `date_range` (`from` is `null` for "before 2019"), `all_time`, `min_amount` / `max_amount` (the **size** of an amount, sign ignored, as in the app), `type` (`income` or `expense`), `accounts`, `categories`, `sub_categories`, `vendors` (names), `text` (the words left over), `limit` / `sort` (for "top 5"), and `corrections` (names matched despite a typo or a plural, with what was typed). `combine` is always `"all"`: **every filter must match, and several values of one kind (two vendors) match either**.
- `params`: the query for `GET /transactions` that gives the same result, where that endpoint can express it. Amounts are converted to its signed `min_amount` / `max_amount` when the phrase says income or expense.
- `unmapped`: filters `GET /transactions` cannot express, each with the reason: several values of one kind (it takes one), a size without income or expense, and "top N".

It reads names from the ledger's own accounts, vendors, categories and sub-categories, so "grocery" finds `Groceries` and "corner roast cofee" finds `Corner Roast Coffee`. It understands dates ("last month", "2 weeks from today", "between 2025 jul and sep", "since 2020"), amounts ("over 50", "between 10 and 20", "€100", "=801" for exactly that amount, ">=100 <=200"; `≥` and `≤` work too, ">" and "<" include the number itself, and "801,50" is read as 801.50), income and expense words, account types ("savings") and "top 5".

### Recurring (scheduled) transactions

Under `/ledgers/{ledgerId}/scheduled-transactions`. `date` may be in the past, as in the app's dialog: the schedule then carries on from its next date on or after today (earlier dates are not added; those on or after the day the schedule was made are kept in `missed_dates`). `end_date` must not be before `date`; send `end_date: null` to remove an end.

|                                   |                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET` · `POST`                    | list · create `{date, amount, account, vendor, category, frequency, sub_category?, end_date?, remarks?, currency?, ignored_dates?, single_sided?, repeat_on?, weekend_rule?}`                                                                                                                                                                                                           |
| `GET/PATCH/DELETE /{scheduledId}` | Responses include `next_date`, the next day it comes back (`null` when none are left). Deleting a schedule keeps the transactions it already created; of a transfer, both sides go.                                                                                                                                                                                                     |
| `POST /{scheduledId}/skip`        | `{date?}`: skip one occurrence, the next one when `date` is left out (the app's **Skip date**). A day the schedule doesn't have, or a one-time or ended schedule, is a `400`. Of a transfer, both sides skip it.                                                                                                                                                                        |
| `POST /{scheduledId}/missed`      | `{action: "add"\|"skip", date?}`: answer the days in `missed_dates`, all of them when `date` is left out (**Missed payments** in the app). `add` records each on the day it was due, except one that is already recorded (posted on another device, or typed in by hand), which is only taken off the list. Returns `{settled, schedule}`. A day not in the list is a `400`.            |
| `GET /suggestions`                | Recurring transactions found in the last year of history (three or more regular payments with the same payee, category and account, and no schedule yet), as **Auto-Schedule** does. Changes nothing; send a suggestion to `POST` to create it. Money moved between two of your accounts, also when nobody linked it and it has no payee, is one suggestion from the account it leaves. |

- In the app, skipping or deleting one part of a schedule asks **Skip date** or **Delete series**. The API never asks: a script chooses by calling `skip` or `DELETE`. The command line's `vaulted skip` does ask.
- `date` is the day the schedule is counted from; `next_date` is the next one after skipped days. The app turns due schedules into real transactions itself, whenever it is running, exactly as for schedules created in the UI.
- A schedule whose `vendor` has the same name as an account is posted as a transfer between the two accounts. Send `single_sided: true` to post it as a normal payment instead, as the app's **Transfer between my accounts** switch does when it is off (responses carry the field only when it is true).
- `frequency` (how often it repeats; the app calls it **Repeats**): `Daily`, `Weekly`, `Monthly`, `Yearly`, `One-time`, or a duration like `2w` (`d`, `w`, `m`, `y`; the number must be at least 1). A `One-time` schedule posts on its own date only and is then ended.
- `repeat_on` (frequencies in months or years) names the day: `"1"` to `"31"`, which is the last day of a shorter month, or `first`, `second`, `third`, `fourth` or `last` with a weekday name, `day`, `weekday` (Monday to Friday) or `weekend`, such as `"first-monday"` or `"last-weekday"`. `date` moves to the first such day on or after it. Without it the day of `date` counts, and the app fills it in for the 29th to 31st. A new `date` sent without `repeat_on` takes its own day of the month along. `null` clears it.
- `weekend_rule`: `"before"` moves a day of the month that falls on a weekend to the Friday before, `"after"` to the Monday after. This holds for `date` too: Sunday 17 January with `"before"` is saved as Friday 15 January. It needs a day of the month: sent for a schedule on a named day such as `"last-weekday"` it is a `400`, and naming a day later clears it.
- `missed_dates` lists the due days that passed while the app was closed. They are not posted until someone answers them in the app or through `/missed`.
- Accounts, vendors and categories that do not exist yet are created; `currency` defaults to the account's.

### Budgets

Under `/ledgers/{ledgerId}/budgets`. Responses include the computed `spent_amount`.

`spent_amount` leaves out transfers (category `Transfer`, in any capitalisation) so that moving money between your own accounts never counts as spending. Two exceptions: a savings goal (`is_goal`) counts what is moved into it, and a budget on the `Transfer` category itself tracks them.

`POST` body: `{budget_scope?, category?, sub_category?, scope_name?, target_amount, currency?, frequency?, start_date?, end_date?, is_active?, is_goal?, target_date?, monthly_contribution?, goal_context?, account_scope_values?}`

- `budget_scope`: `category` (default), `sub_category`, `account`, `vendor`.
- `category` scope needs an existing `category` (and optionally `sub_category`); the other scopes need `scope_name`.
- `frequency`: `Monthly` (default), `Quarterly`, `Yearly`, `One-time`, or a duration such as `3m`.

`GET/PATCH/DELETE /{budgetId}`.

`GET /suggestions?period=3&limit=10` proposes monthly budgets from past spending, as **Smart budget creation** does, and changes nothing. `period` is the number of whole months to look back (`1`, `3`, `6`, `12`) or `all`; the current month is left out. Each suggestion has `category`, `sub_category`, `suggested_amount` (a whole number in the ledger's currency), `typical_monthly_spend`, `average_monthly_spend`, and `transaction_count`. A category or sub-category that already has a running monthly budget (not a savings goal, switched off or ended) is left out, as in the app. Amounts are converted to the ledger's currency first, refunds reduce spending, income and transfers are left out, and `suggested_amount` is based on the **median** month, so one big purchase does not set the budget (`average_monthly_spend` shows what a plain average would have said). Create the ones you want with `POST`.

`GET /history?periods=6` shows which budgets you keep missing: for every active recurring budget (monthly, quarterly or yearly) it returns `spent` against the target for each of the last `periods` periods (1-24, default 6), oldest first, with `over_by` and `missed`, plus a `summary` (`periods_counted`, `periods_missed`, `miss_rate_pct`, `average_spent`, `worst_overspend`). Periods before the budget's start date are left out, and the period still running is shown with `in_progress: true` but not counted. Savings goals and switched-off budgets are not listed; one-time and custom-range budgets are listed under `skipped` with the reason. Spending is calculated exactly as for `spent_amount`.

### Currencies

|                                        |                                                                                                                                                |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /currencies` · `POST /currencies` | list with rates · add `{code, name, symbol, rate}` (rate is relative to USD)                                                                   |
| `GET/PATCH/DELETE /currencies/{code}`  | `PATCH {name?, symbol?, rate?}`. The base currency cannot be deleted.                                                                          |
| `PUT /currencies/base`                 | `{code}`                                                                                                                                       |
| `POST /currencies/refresh-rates`       | Fetch the latest rates from Frankfurter. This is the only call that contacts the internet, and it does so exactly as the Currencies page does. |

### AI providers

|                                         |                                                                     |
| --------------------------------------- | ------------------------------------------------------------------- |
| `GET` · `POST /ai-providers`            | `{name, type, baseUrl, model?, description?, isDefault?, api_key?}` |
| `GET/PATCH/DELETE /ai-providers/{id}`   |                                                                     |
| `PUT /ai-providers/{id}/default`        |                                                                     |
| `PUT/DELETE /ai-providers/{id}/api-key` | `{api_key}`                                                         |

API keys are **write-only**: responses report `has_api_key` but never the key. They stay on the device and are never included in backups.

### Languages

|                                                              |                                         |
| ------------------------------------------------------------ | --------------------------------------- |
| `GET /languages`                                             | available languages and the current one |
| `PUT /languages/current`                                     | `{code}`                                |
| `POST /languages/custom` · `DELETE /languages/custom/{code}` | `{code, name, translations}`            |

### Backups

|                                        |                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /backups/export`                  | Download an unencrypted backup. `?ledger_id=` limits it to one ledger; `?include_attachments=true` adds attached bills. |
| `POST /backups/export`                 | `{ledger_id?, password?, include_attachments?}`. With a password the download is an encrypted `.lock` file.             |
| `POST /backups/import`                 | Import a backup. `mode: "add"` keeps existing data; the default `"replace"` is **destructive**. See below.              |
| `GET /backups/schedules`               | scheduled backup configurations (no secrets)                                                                            |
| `PATCH/DELETE /backups/schedules/{id}` | `{is_active?, frequency_ms?}`                                                                                           |
| `GET /backups/safety`                  | Automatic safety copies, newest first: `{items: [{id, reason, entity, created_at, ledger_count}]}`. Never the content.  |
| `POST /backups/safety/{id}/restore`    | `{confirm_restore: true, continue_without_safety_copy?}` → `{restored: id}`. **Destructive**: see below.                |
| `DELETE /backups/safety/{id}`          | `{confirm_delete: true}` → `{deleted: 1}`                                                                               |

Attached bills: by default API backups are JSON (or `.lock`) without them. With `include_attachments` the download is the same `.zip` the app's Export makes (or a `.lock` with the zip inside when a password is given); with no bills it stays JSON. To import a `.zip`, send it as base64 in `content_base64` instead of `content`; app-made `.lock` files with bills import through `content` as usual. The response then includes `attachments: {restored, not_found}`; a bill whose file is missing or damaged, or whose transaction is not in the backup, is skipped and counted. Restoring a backup without bills keeps the bills of transactions that come back with the same id.

Scheduled backups are always encrypted. `PATCH /backups/schedules/{id}` with `is_active: true` returns `409` for a schedule that is not encrypted (made before this rule) or whose password is not on this device (for example after a restore); the app pauses such schedules too.

Backups never contain secrets: AI keys and the scheduled-backup password stay on the device. Importing or restoring a backup never takes a password or an AI key from the file; if it changes an AI provider's address, that provider's stored key is removed and must be entered again.

`mode` chooses what a backup does:

- `"replace"` (default) restores: it **replaces** existing data (everything, or the target ledger with `ledger_id`), so `confirm_replace: true` is required.
- `"add"` puts the backup's ledgers beside the existing ones. Nothing existing changes, no confirmation is needed, and `ledger_id` must be left out (`400`). A name already in use gets a counter (`Family (01)`), a single-ledger export becomes `Imported ledger`, and app settings are not imported (only missing currencies and exchange rates). The response lists `ledgers_added: [{id, name}]`.

`remove_unused: true` then [tidies](#tidy-up-after-an-import) the imported ledgers and returns `tidied`, one result per ledger. In `add` mode, if the tidy-up fails after the ledgers were added, the response still succeeds and carries `tidy_failed: true`.

Body: either `content` (the backup file text) or `backup` (a parsed object), plus `password` for encrypted files and `force: true` to accept a backup from a different app/schema version. The UI reloads after a restore.

Before restoring, the API keeps a safety copy of all current data (reason `restore_file`), as restoring a file in the app does. If that copy cannot be made (for example, storage is full), nothing is restored and the API answers `409 safety_copy_failed`. Send `continue_without_safety_copy: true` to restore without one.

#### Safety copies

The app keeps the last 5 automatic safety copies of all data, made just before something changes data in bulk. They are the **Automatic safety copies** on the Backup screen. `reason` says what came next:

| `reason`              | Made before                                                                                                    | Through the API                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `csv_import`          | a CSV import; `entity` is `transactions`, `accounts`, `payees` (vendors) or `categories` (with sub-categories) | each `…/import` route, except with `dry_run: true`                    |
| `ai_categorize`       | Categorize missing writing AI results                                                                          | `categorize-missing` with `use_ai: true`, except with `dry_run: true` |
| `restore_file`        | restoring a backup file                                                                                        | `POST /backups/import`                                                |
| `restore_safety_copy` | restoring a safety copy (the undo copy)                                                                        | `POST /backups/safety/{id}/restore`                                   |
| `sync`                | applying changes from another device                                                                           | app only                                                              |
| `demo_data`           | Generate demo data                                                                                             | app only                                                              |
| `reset`               | Reset all data (when a safety copy is kept)                                                                    | app only                                                              |
| `delete_all`          | deleting all transactions of a ledger                                                                          | `POST …/transactions/clear`, except with `dry_run: true`              |

`entity` is `null` except for CSV imports. Copies hold everything, including other ledgers, but never AI provider keys. Each new copy removes the oldest beyond 5, so imports made through the API can push out older copies.

For imports and AI changes a failed copy never stops the operation: the operation still runs, and the failure is logged, not reported in the response. Restores are different: they replace everything, so a failed copy stops them with `409 safety_copy_failed` unless you send `continue_without_safety_copy: true`.

Restoring a safety copy (it mirrors **Restore** on the Backup screen) replaces all data with the copy, so `confirm_restore: true` is required. It first makes an undo copy (`restore_safety_copy`), so the restore can itself be undone; the copy being restored is never pruned. AI providers and keys on the device are kept, because copies have none. The device's backup settings (`/backups/schedules`: schedules, folders and backup password settings) are kept too, exactly as they were before the restore, because a copy has no folder access and may predate schedules or a password change. The UI reloads afterwards. Unknown ids return `404`.

Passwords are never accepted in the URL; use `POST` for encrypted exports.

### Maintenance (the clean-up buttons)

API versions of the maintenance buttons in the app. **Every operation that changes data accepts `dry_run: true` to preview it, and deletions also need `confirm_delete: true`.** Do the dry run first, read the result, then repeat without it.

| App button                                         | Endpoint                                                                                                                              | Body                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Transactions → **Detect transfers**                | `POST /ledgers/{id}/transactions/detect-transfers`                                                                                    | `{dry_run?, keep_categories?}`                                                                                   |
| Transactions → **Cleanup duplicates**              | `POST /ledgers/{id}/transactions/cleanup-duplicates`                                                                                  | `{dry_run?, confirm_delete?}`                                                                                    |
| Transactions → **Categorize missing**              | `POST /ledgers/{id}/transactions/categorize-missing`                                                                                  | `{dry_run?, use_ai?}`                                                                                            |
| Accounts → **Reconcile balance**                   | `POST /ledgers/{id}/accounts/reconcile`                                                                                               | `{adjustments:[{account, actual_balance}], date?, dry_run?}`                                                     |
| Accounts → select → **Edit selected**              | `PATCH /ledgers/{id}/accounts`                                                                                                        | `{updates:[{id, type?, currency?, starting_balance?, credit_limit?, hidden?, closed?, min_balance?}], dry_run?}` |
| Accounts / Vendors / Categories → **De-duplicate** | `GET …/accounts\|vendors\|categories/duplicates` (suggestions), then `POST …/accounts/merge`, `…/vendors/merge`, `…/categories/merge` | `{target, sources:[…]}`                                                                                          |
| Vendors / Categories → **Cleanup unused**          | `GET …/vendors\|categories/unused`, then `POST …/vendors\|categories/cleanup`                                                         | `{ids?, dry_run?, confirm_delete?}`                                                                              |

How each behaves:

- **Detect transfers** pairs transactions on different accounts, at most one day apart, that cancel out in the same currency or look like a transfer (swapped account/vendor, both `Transfer`, or both vendors mentioning transfer). It links them with a shared `transfer_id`. The same code runs behind the app's button.
- **Cleanup duplicates** removes extra copies of a recurring transaction created twice on the same day, keeping the oldest.
- **Categorize missing** (the app first offers to link likely transfers; the API does not, so call `detect-transfers` first) gives uncategorized transactions the category last used with the same vendor. **AI is opt-in:** with `use_ai: true` it also asks your default AI provider about vendors with no history. That sends vendor names (never amounts) to the provider and fails with `400 ai_not_configured` if no default provider is set, or it has no key. A custom (OpenAI-compatible) provider, such as a model running on your own computer, needs no key. It also needs the app's one-time permission for that provider at its current address: until someone has chosen "Allow" in the app's permission screen (Transactions → Categorize missing with AI, or Test Connection in the provider form under AI & agents), it fails with `409 ai_permission_needed` and sends nothing. The permission is per address, so changing a provider's `baseUrl` (or restoring a file that does) asks again, and it can be withdrawn at any time in AI & agents. The default is `false`, so nothing leaves the device unless you ask. When `use_ai` is true (and it is not a dry run), a [safety copy](#safety-copies) (reason `ai_categorize`) is kept before the changes are written.
- **Detect transfers** keeps each side's category by default (blank ones become `Transfer`), so reports still count them there. Send `keep_categories: false` to set both to `Transfer`, which reports leave out.
- **Reconcile balance** compares the real balance you give with the app's balance (as of `date`, default today) and creates one `Balance Adjustment` transaction (category `Adjustment`) for the difference. Accounts that already match are left alone.
- **Duplicate suggestions** group names that are identical after ignoring case, accents, punctuation and spacing, and suggest which to keep. (The app makes you pick duplicates by hand; the merge itself is the same.)
- **Merging** keeps the target and moves past transactions onto it. The merged-away names' recurring transactions and budgets are deleted, not moved: with duplicates there is no telling which schedule or budget you still want. Re-create any you need on the target.
- **Unused** is stricter than the app: a vendor or category counts as unused only if no transaction, recurring transaction or budget refers to it, so cleanup never silently deletes schedules or budgets. `Others` and `Transfer` are never listed. `ids` may only name currently-unused entries.

### Change history

What bulk actions changed (categorize, transfer linking, duplicate cleanup, transaction CSV imports, deleting all transactions, batch bill scans in the app, `action` `bill_scan`, bank statement PDF imports in the app, `action` `statement_import`, and missed payments that were added, `action` `missed_payments`), whether they ran in the app or through the API. A `dry_run` records nothing. Undo is only in the app, under **Transactions → Actions → Change history**. The history is per device: it is not in backups, exports or sync, and a restore clears it. The newest 50 runs and at most 20,000 transactions are kept per ledger.

| Endpoint                            | Result                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /ledgers/{id}/history`         | Newest first: `{items: [{id, action, outcome, created_at, transaction_count, removed_count, undoable, provider?, unanswered?, error?}]}`                                                                                                                                                                                                          |
| `GET /ledgers/{id}/history/{runId}` | The same plus `rows`: each transaction with `kind` (`changed`, `added`, `removed`), `before`, `after` and, for categorize, `source` (`history` or `ai`). Suggested schedules and budgets (`action` `generate_schedules` / `generate_budgets`, app only) list rows with `item` (`schedule` or `budget`), whose `transaction_id` is that item's id. |

### CSV import and export

Exactly the formats of the app's **Import CSV / Export CSV** buttons, so files move freely between the app and the API.

|              | Export                                                                             | Import (body `{csv, dry_run?}`)                                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transactions | `GET /ledgers/{id}/transactions/export` (same filters as the list; `?delimiter=,`) | `POST …/transactions/import` also takes `delimiter?`, `detect_transfers?` (default false), `keep_categories?` (default true), `mode?`, `remove_unused?` and `confirm_delete?` |
| Accounts     | `GET …/accounts/export`                                                            | `POST …/accounts/import` also takes `columns?` and `decimal_separator?`, the choices of the column picker in the app                                                          |
| Vendors      | `GET …/vendors/export`                                                             | `POST …/vendors/import`                                                                                                                                                       |
| Categories   | `GET …/categories/export`                                                          | `POST …/categories/import`                                                                                                                                                    |

- Transaction files use `;` as the delimiter and `DD/MM/YYYY` dates, with the columns `Date;Account;Vendor;Category;Sub Category;Amount;Remarks;Currency;transfer_id;is_scheduled_origin;Frequency;End Date`. `Sub Category` is optional on import; missing sub-categories are created under their category. Accounts are exported as `Account Name,Currency,Starting Balance,Remarks`. On import only a name column is required, and columns are matched loosely, ignoring case and punctuation (`Name`, `Account`; `Opening Balance`, `Balance`; `Notes`, `Description`; `Ccy`). Any delimiter works, amounts such as `1.234,56` are read in the file's own format, and rows with no name (a totals line) count as `invalid`. An optional `Type` column (`Checking`, `Savings`, `Credit Card`, `Investment`, `Other`) sets the account type; without one the type comes from a `Group Name` column that names a type (`Savings`, `Investments`), else from the account name (`CC`, `Loan`, `Fund`), else `Checking`. To choose columns yourself, as the column picker on the Accounts page does, send `columns`: `{ "name": "Label", "currency": "Ccy", "starting_balance": "Opening", "remarks": "Memo", "type": "Kind", "group": "Bank" }`, where only `name` is required, a field left out is not read, and a header the file does not have is a 400. `decimal_separator` (`.` for `1,234.56`, `,` for `1.234,56`) overrides the detected amount format. Vendors are `Vendor Name`; categories `Category Name,Sub Category Name`.
- Imports create missing accounts, vendors and categories, never overwrite existing ones, and report `imported`/`created`, `already_existed` and skipped row numbers. Use `dry_run` to validate a file first.
- Transaction imports take `mode: "append"` (default) or `"replace"`. Replace removes the ledger's transactions only (recurring transactions and budgets stay), and only once the file has at least one valid row. `mode: "replace"` and `remove_unused: true` need `confirm_delete: true`. With `dry_run: true` the response adds `would_remove_transactions` and `would_tidy`; `would_tidy` is judged on the ledger as it will be once the rows are imported.

- **Duplicates:** an appending `dry_run` reports `possible_duplicates`: rows with the same day, account, vendor and amount as a transaction already in the ledger (each stored one counts once). Send `skip_duplicates: true` to leave them out; the response then adds `skipped_duplicates`. Without it every row is imported.

#### Deleting all transactions

`POST /ledgers/{id}/transactions/clear` removes every transaction of one ledger. Accounts, payees, categories, recurring transactions and budgets stay. Preview with `{"dry_run": true}` (`would_delete`), then send `{"confirm_delete": true}` (`deleted`). Unknown fields are refused. A safety copy (reason `delete_all`) is kept first; if it cannot be made, nothing is deleted and the answer is `409 safety_copy_failed`. The run appears in the change history as `delete_all`.

#### Tidy-up after an import

`remove_unused: true` deletes payees, categories and sub-categories that have no transactions in the ledger (never accounts, `Others` or `Transfer`), and budgets that tracked them. Recurring transactions that used one are kept but ended (end date yesterday, or before the next due date if that is past). The result is `{vendors, categories, sub_categories, schedules_ended, budgets_removed}`. Unlike the [clean-up routes](#maintenance-the-clean-up-buttons), it does not keep an item just because a recurring transaction or budget uses it.

- Each import that is not a `dry_run` first keeps a [safety copy](#safety-copies) of all data (reason `csv_import`). A failed copy does not stop the import.
- Exports escape cells starting with `=`, `+`, `-`, `@`, a tab or a carriage return so spreadsheets do not run them as formulas.
- CSV is for spreadsheets and bank exports. For a complete, lossless copy (budgets, schedules, sub-category tags, settings) use [Backups](#backups).

### Settings

`GET /settings` and `PATCH /settings`: the Settings page as one resource.

| Field                    | Settings page       | Notes                                            |
| ------------------------ | ------------------- | ------------------------------------------------ |
| `base_currency`          | Default Currency    | Must be an active currency with a rate           |
| `language`               | Language            | Built-in or custom language code                 |
| `default_ai_provider_id` | Default AI Provider | A provider id, or `null` for **None (Disabled)** |

Send any subset; all values are validated first, so a bad value changes nothing. The old `future_months` field (the "Future Transactions" setting) was removed because it changed nothing: it is no longer returned, and a script that still sends it is not rejected, the value is ignored. Per-ledger settings (name, currency, icon) are on `/ledgers/{id}`. _Cross-Device Continuity_ needs an operating-system folder grant, so it can only be set up in the app.

## Generating analytics, insights and reports

These are computed on demand from the ledger's data. Every one accepts the same output options:

- default: JSON in the response body
- `?download=true`: the same JSON as a file
- `?format=csv`: a flat CSV table as a file (spreadsheet formula prefixes in user data are escaped)

|                                    |                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /ledgers/{id}/analytics`      | `from`, `to`, `group_by=day\|week\|month` (default `month`), `currency`, `include_transfers`. Totals, spend by category/vendor/account, and a time series. Future-dated transactions are excluded. Transfers (category `Transfer`, in any capitalisation) are left out unless `include_transfers=true`, the same rule as the app's Overview, Reports and Charts. |
| `GET /ledgers/{id}/insights`       | Budget health (`good`/`warning`/`critical`) and the biggest vendor-spending and account-activity changes over the latest 30 days versus the 30 before.                                                                                                                                                                                                           |
| `GET /reports`                     | report types                                                                                                                                                                                                                                                                                                                                                     |
| `GET /ledgers/{id}/reports/{type}` | `income-expense`, `net-worth` (`to` = as-of date), `trends` (monthly series). Accept `from`, `to`, `currency` and `include_closed` (`false` leaves out closed accounts with their transactions, as the Reports pages do; default `true`). `income-expense` and `trends` leave out transfers (category `Transfer`).                                               |

`currency` defaults to the ledger's currency; amounts are converted with the exchange rates stored in the app.

```bash
curl -H "Authorization: Bearer $VM_TOKEN" -OJ \
  "$VM/ledgers/$LEDGER/reports/income-expense?from=2026-01-01&format=csv"

curl -H "Authorization: Bearer $VM_TOKEN" -X POST -OJ \
  -H "Content-Type: application/json" -d '{"password":"correct horse battery"}' \
  $VM/backups/export
```

## Security model

The API can read and change all financial data, so it is locked down:

- **Opt-in and loopback-only.** Disabled until enabled in Settings; listens on `127.0.0.1` only.
- **Bearer token.** 256 random bits, compared in constant time, stored in `api-config.json` in the app's user-data folder with owner-only permissions. Regenerate it any time from Settings; the old token stops working immediately.
- **No browser access.** Requests carrying an `Origin` header are refused (no CORS), and the `Host` header must be loopback plus the configured port, which blocks DNS-rebinding attacks. Use `curl`, scripts or other non-browser clients.
- **Bounded input.** Request bodies are capped at 64 MiB and validated before use.
- **Secrets stay local.** AI API keys are never returned; backup passwords are never accepted in a URL.

Anything running as your user on the same computer can read the token file, so treat the API like any other local credential.

## Limitations

- Desktop only, and only while the app is running.
- Scheduled-backup folders must be chosen in the app (they need an OS folder grant), so the API can pause, resume, retime and remove schedules but not create them.
- Only one app instance serves the API; if the port is taken, pick another in Settings.
- Cross-device continuity (shared sync folder) can only be configured in the app.
- AI-based categorization needs a default AI provider and key in the app (the API never returns keys).

## How it works

```
curl ──HTTP──▶ electron/apiServer.ts ──IPC──▶ src/api/ApiBridge.tsx ──▶ src/api/* ──▶ DataProvider ──▶ IndexedDB
 (auth, framing, limits)            (renderer owns the data)      (router, validation, calculations)
```

Any change to what the API exposes must also update the tests, this document and the [Postman collection](postman/README.md); `src/api/postmanCoverage.test.ts` enforces the collection part.

IndexedDB lives in the renderer, so the main process only owns the socket and security, and relays each authorised request to the renderer. `src/api` is transport-agnostic and fully unit-tested against the real Dexie provider; add an endpoint by adding a `RouteDef` to the relevant file in `src/api/routes/`.
