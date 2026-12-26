# Vaulted Money on the command line

Read your books and add transactions from a terminal. It talks to the desktop app on the same computer, so the app must be running with **Settings, AI & agents, Allow agents to connect** switched on. Nothing leaves your computer.

It needs Node.js 18 or newer and behaves the same on macOS, Windows and Linux.

```bash
node cli/vaulted.mjs ledgers
node cli/vaulted.mjs accounts --ledger "Home Budget"
node cli/vaulted.mjs transactions --search bakery --limit 10
node cli/vaulted.mjs add --account "Joint Checking" --payee "Corner Bakery" --category Food --amount -4.50
node cli/vaulted.mjs budgets
node cli/vaulted.mjs api GET /ledgers
```

The installed desktop app carries the tool too, as `cli/vaulted.mjs` in its resources folder.

`--json` prints the raw answer for scripts. A failed command exits with code 1. `--help` lists every option.

The token is read from the desktop app's own settings, as the [agent server](../mcp/README.md) does, or from `VM_TOKEN`.
