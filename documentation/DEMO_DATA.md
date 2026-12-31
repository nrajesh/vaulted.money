# Demo data

**Settings → Data → Generate demo data** (and the button on the ledger screen) wipes the app and writes four ledgers that show what Vaulted Money can do. It exists so that someone trying the app, or a screenshot, sees a believable life instead of an empty screen.

- `src/utils/demoDataPlan.ts` decides **what** the ledgers contain. It is pure: no database, no clock, and randomness only from a seed.
- `src/utils/demoDataGenerator.ts` only **saves** that plan.
- Every date is relative to the moment the button is clicked: each ledger starts 3 to 5 years back and ends today. Nothing is hard-coded to a year. Today's transactions are never dated later than the current time.

## The four ledgers

| Ledger           | Years | Currency  | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ----- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home Budget      | ~5    | EUR       | Two salaries with yearly raises, paid in the first days of the month (so the month in view always has income beside its spending), a rent contract that ends and a mortgage that starts, a credit card paid in full each month (the payment equals last month's card spending), cash withdrawals, a USD brokerage fed by an EUR→USD transfer, a GBP pension account, summer trips, December gifts, a returned jacket, refunds |
| Child Budget     | ~3    | EUR       | Weekly allowance, saving for a console, birthday money, chores, a savings goal                                                                                                                                                                                                                                                                                                                                                |
| Offshore         | ~4    | EUR + INR | A rented flat in INR, a two-month vacancy, quarterly EUR→INR remittances with a different amount on each leg, fixed-deposit interest, property tax                                                                                                                                                                                                                                                                            |
| Freelance Studio | ~3    | USD       | Irregular client invoices (some paid late), a retainer, quarterly "set aside 25%" transfers and estimated tax, an owner's draw, a chargeback, a business card                                                                                                                                                                                                                                                                 |

## Features each part is there to show

- **Account types**: Checking, Savings, Credit Card (with a limit), Investment, Other.
- **Account limits and closed accounts**: a joint account with a limit of 500, a UK account that a cottage booking in five days takes under its limit (red on Accounts and Transactions), and a closed rental deposit.
- **Currencies**: EUR, USD, GBP, INR; cross-currency transfers.
- **Transfers**: linked pairs, scheduled transfer pairs, and a refund that _looks_ like a transfer but is not (so **Detect Transfers** has a decision to make).
- **Budgets**: category, sub-category, vendor, account and account-type scopes; Monthly, Quarterly, Yearly and One-time (one finished, one running); over budget, near the limit and untouched; an inactive budget; savings goals with and without a target date.
- **Schedules**: Weekly, Monthly, `2w`, `3m`, Yearly, One-time (upcoming), `2m` and Daily, an ended schedule, a skipped occurrence, income and transfers.
- **Days a schedule falls on**: the 31st, first Saturday and first Monday, second Tuesday, fourth Thursday (once a year), last weekday, last Friday and last day, and one moved off a weekend each way (its day is chosen so that the next one really falls on a Saturday).
- **Missed payments**, in every ledger: a quarterly one, a transfer and a one-time payment (Home Budget), seven weekly ones for **Show all** and **Add all** (Child Budget), one in rupees and a transfer between two currencies (Offshore), and an income and a bill (Freelance Studio). The daily payment in Freelance Studio shows it for real: leave the app closed for two days.
- **Payments to check** has no demo: those notes are made by the phone itself (the shortcut on iPhone, the quick note on Android), so note one there.
- **Clean-up tools**: uncategorised imports (**Categorize missing**; "Quillfeather Studio" has no history, so it is the payee an AI provider would be asked about and the way to reach the AI permission screen), a double-posted scheduled charge (**Cleanup duplicates**), vendors that differ only by case or punctuation (**De-duplicate**), an unused category and vendors (**Cleanup Unused**).
- **Safety copies**: generating the demo saves a "Before generating demo data" copy first and keeps it through the wipe, so **Backup → Automatic safety copies** is never empty (asserted in `src/api/demoData.test.ts`).
- **Text handling**: emoji, accented names (Café, Bäckerei, TÜV), `&`, quotes, `<angle brackets>`, `%`, currency symbols, and remarks that start with `=`, `+`, `-` or `@` (the CSV export must neutralise those).

## Change history

Every ledger has one sample "Categorize Missing" run over its newest everyday expenses, so **Actions → Change history** shows rows from both history and AI, with undo. `src/api/demoData.test.ts` checks it.

## Keeping it meaningful

When you add a feature, give the demo a scenario that uses it:

1. Add the scenario to `demoDataPlan.ts`.
2. Assert it in `src/utils/demoDataPlan.test.ts`, or, if a tool in the app should find it, in `src/api/demoData.test.ts`, which writes the demo into the real database and runs the app's own tools against it.
3. Use `sim.planned()` for a schedule that has no past: it leaves the ledger's history, and so the figures in the pictures, as they are. `sim.recurring()` writes its past payments too.
4. Keep balances believable: the plan raises opening balances so cash accounts never go negative, and credit cards stay within their limit. The tests check this.

Change `seed` (not the code) to see another variation of the same story.
