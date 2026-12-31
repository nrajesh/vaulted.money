# Architecture

How Vaulted Money is put together, starting with the picture a non-developer needs and getting more technical as you scroll.

**On this page**

| If you want to know… | Read |
| --- | --- |
| Where my data lives and who can see it | [The 60-second version](#the-60-second-version) |
| How one codebase becomes a web, desktop and phone app | [One app, three shells](#one-app-three-shells) |
| What happens when I add a transaction | [Data flow](#data-flow) |
| How search understands a sentence | [Search](#search) |
| How scripts and AI agents talk to the app | [Local API](#local-api-desktop-only) and [AI & agents hub](#ai--agents-hub) |
| Why it was built this way | [Architectural decisions](#architectural-decisions) |

**Colour key used in every diagram**

| Colour | Means |
| --- | --- |
| 🟦 Blue | What you see: screens and windows |
| 🟪 Purple | App logic |
| 🟩 Teal and green | The data layer, and data stored on your device |
| 🟧 Amber | The desktop or phone shell |
| 🟥 Red | Outside your device, reached only if you opt in |
| ⬛ Slate | Files and build outputs |

---

## The 60-second version

Most finance apps are a thin screen in front of somebody else's database. Vaulted Money is the opposite: the whole app, and the only copy of your data, sit on your own device. There is no Vaulted Money server to send anything to.

```mermaid
flowchart LR
    You(["👤 You"]):::ui

    subgraph Device["🔒 Your device"]
        direction LR
        App["Vaulted Money<br/>browser tab, desktop app<br/>or phone app"]:::logic
        Ledger[("Your ledger<br/>IndexedDB")]:::store
        Backup["Encrypted backup file<br/>in a folder you choose"]:::out
        App <--> Ledger
        App -- "you export" --> Backup
    end

    AI["AI provider<br/>your own API key"]:::ext
    Agent["Your AI agent<br/>desktop app only"]:::ext
    None["Vaulted Money servers<br/>none exist"]:::off

    You --> App
    App -. "only if you switch AI on" .-> AI
    Agent -. "only if you allow it" .-> App
    App -. "nothing to send to" .-x None

    style Device fill:none,stroke:#0f766e,stroke-width:3px
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    classDef ext fill:#be123c,stroke:#fda4af,stroke-width:2px,color:#ffffff
    classDef out fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#ffffff
    classDef off fill:#64748b,stroke:#cbd5e1,stroke-width:2px,color:#ffffff,stroke-dasharray:6 4
    linkStyle default stroke:#64748b,stroke-width:2px
```

Solid arrows always happen. Dotted arrows happen only after you switch something on.

---

## One app, three shells

> **In plain words:** the app is written once, as a web page. The desktop and phone versions are that same web page wrapped in a thin "shell" that gives it a window, an icon and access to files.

```mermaid
flowchart TB
    Code["One React codebase<br/>src/"]:::logic
    Dist["Web bundle<br/>dist/"]:::out
    Code -- "pnpm build" --> Dist

    Dist --> Web["🌐 Web<br/>any static host"]:::ui
    Dist --> Desktop["🖥️ Desktop<br/>Electron shell"]:::native
    Dist --> Mobile["📱 Phone<br/>Capacitor shell"]:::native

    Desktop --> DOut["DMG · EXE · AppImage"]:::out
    Mobile --> AOut["Android APK"]:::out
    Mobile --> IOut["iOS app"]:::out
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    classDef out fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

Every command and the file it produces is drawn in [Setup and Builds](SETUP.md#what-each-command-builds).

### Inside the browser

> **In plain words:** a stack of layers. You touch the top one; your data sits in the bottom one. Each layer only talks to its neighbours.

```mermaid
flowchart TB
    subgraph Browser["🌐 Browser tab or app window"]
        direction TB
        UI["React UI<br/>shadcn/ui + Tailwind"]:::ui
        Router["React Router<br/>which screen is showing"]:::ui
        Contexts["Context providers<br/>Ledger · Transactions · Filter<br/>Currency · Theme · User"]:::logic
        State["TanStack Query<br/>state and cache"]:::logic
        DP["DataProvider<br/>the only door to storage"]:::data
        DB["Dexie.js<br/>IndexedDB wrapper"]:::data
        IDB[("IndexedDB<br/>on your device")]:::store
    end

    UI --> Router --> Contexts --> State --> DP --> DB --> IDB

    style Browser fill:none,stroke:#2563eb,stroke-width:2px
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef data fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

### Routes

The application uses `react-router-dom` with two distinct route trees:

| Route | Component | Needs an open ledger? | Purpose |
|---|---|---|---|
| `/` | `HomePage.tsx` | No | Public landing page: trust signals, store links, developer build commands, links to `/ledgers` |
| `/ledgers` | `LedgerEntryPage.tsx` | No | Ledger selector, the entry point to the app |
| `/dashboard`, `/transactions`, `/budgets`, etc. | `Layout` (nested) | Yes | Dashboard, transactions, budgets, reports, settings |

On Electron and Capacitor, the app uses `HashRouter` so native shells can boot directly into `/#/ledgers` without server-side route handling. The browser build uses `BrowserRouter`.

`HomePage.tsx` lives outside the `Layout` route so it never triggers the active-ledger redirect. It retains the language switcher and light/dark toggle but has its own header rather than the app sidebar.

### The desktop shell (Electron)

> **In plain words:** the desktop app is a private browser window plus a small helper program. The window shows the app; the helper is the only part allowed to touch your files, and the window has to ask it politely.

```mermaid
flowchart TB
    subgraph Electron["🖥️ Electron shell"]
        direction TB
        subgraph Renderer["Window (Chromium)"]
            direction TB
            WebApp["React web app<br/>same as the web version"]:::ui
            Bridge["window.electron<br/>contextBridge API"]:::logic
        end
        Preload["Preload script<br/>electron/preload.ts"]:::logic
        IPC{{"IPC channels<br/>the only way across"}}:::data
        Main["Main process<br/>electron/main.ts"]:::native
        FS[("Files on disk<br/>Node.js fs")]:::store
        Dialog["Native dialogs<br/>folder picker"]:::native
    end

    WebApp --> Bridge --> Preload
    Preload -- "ipcRenderer.invoke" --> IPC
    IPC -- "ipcMain.handle" --> Main
    Main --> FS
    Main --> Dialog

    style Electron fill:none,stroke:#b45309,stroke-width:2px
    style Renderer fill:none,stroke:#2563eb,stroke-width:2px,stroke-dasharray:6 4
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef data fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

The main process checks every file request: the filename is reduced to its base name, the extension must be on an allowlist, and the folder must be one the user picked in a dialog.

### The phone shell (Capacitor)

> **In plain words:** on a phone the same web bundle runs inside the system's built-in web view. Capacitor plugins stand in for the things a browser cannot do, such as saving a backup to the Documents folder.

```mermaid
flowchart TB
    Build["Web bundle<br/>dist/"]:::out
    Sync["cap sync<br/>copies the bundle into each project"]:::logic
    Build --> Sync

    subgraph IOS["🍎 iOS app"]
        direction TB
        Xcode["Xcode project<br/>ios/App"]:::native
        WK["Capacitor WKWebView<br/>runs the React app"]:::ui
        IPlug["Plugins<br/>Filesystem · File Picker"]:::data
        IDocs[("iOS Documents")]:::store
        IAssets["Asset catalog<br/>AppIcon · Splash"]:::out
        Xcode --> WK --> IPlug --> IDocs
        Xcode --> IAssets
    end

    subgraph Android["🤖 Android app"]
        direction TB
        Gradle["Gradle module<br/>android/app"]:::native
        Act["MainActivity + WebView<br/>runs the React app"]:::ui
        APlug["Plugins<br/>Filesystem · File Picker"]:::data
        AStore[("App sandbox<br/>Documents access")]:::store
        ARes["Launcher resources<br/>mipmaps · adaptive icon"]:::out
        Gradle --> Act --> APlug --> AStore
        Gradle --> ARes
    end

    Sync --> Xcode
    Sync --> Gradle

    style IOS fill:none,stroke:#b45309,stroke-width:2px
    style Android fill:none,stroke:#15803d,stroke-width:2px
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef data fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    classDef out fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

Native builds use `HashRouter`. Platform rules live in [IOS_RULES.md](IOS_RULES.md) and [ANDROID_RULES.md](ANDROID_RULES.md).

#### App lock and secure secrets (iPhone and Android)

> **In plain words:** the app can ask for Face ID, a fingerprint or your phone's passcode before it shows anything, and your AI keys, sync passphrase and backup passwords live in the phone's own secure store instead of app storage.

- **One interface:** everything that needs a secret calls `getSecret`, `setSecret` and `removeSecret` in `src/lib/secureSecrets.ts`. Web and desktop keep today's storage behind it. On phones, `startSecureSecrets()` (`src/lib/secureSecretsStartup.ts`, run before the first screen) swaps in `src/lib/nativeSecretsBackend.ts`.
- **In-repo plugin `VaultedLock`:** the typed contract is `src/lib/nativeLock.ts`. iOS uses LocalAuthentication and the Keychain (`SecretStore.swift`, `VaultedLockPlugin.swift`). Android uses `androidx.biometric` and the Keystore (`SecretVault.java`, `VaultedLockPlugin.java`). It is registered in `VaultedBridgeViewController` (iOS) and `MainActivity` (Android), not through `node_modules`.
- **Reads are synchronous, so secrets sit in memory.** They are loaded when the app starts, or when it is unlocked, and emptied when it locks. Writes update memory first, then go to the phone in order. While the store is loading or locked, `secretsAvailable()` is false and an empty read means "not known", never "no secret" (scheduled backups wait instead of pausing a schedule).
- **The lock** is `src/lib/appLock.ts` (`AppLockController`): opt-in, locks on launch and after 2, 5, 15 or 30 minutes away (default 2), no app PIN, the phone's passcode is the fallback. `LockGate` covers the app while locked; it stays mounted but hidden and inert, so a half-filled form survives. The Settings card is `AppLockCard`.
- **Moving secrets:** `src/lib/secretsMigration.ts` copies each secret from localStorage, has the phone prove it can read the same value back from the real store, and only then removes the old copy. The backup password moves out of its database row the same way (`LocalDataProvider`), and only on phones. Switching the lock on or off re-keys the store natively: write everything into the idle copy in the new mode, read it back, flip, delete the old copy.
- **Android:** the lock-on key can only decrypt for 30 seconds after the person authenticates, and encrypting uses the public half, so saving never prompts. There is no `CryptoObject`, because Android 10 and older cannot combine one with the screen lock; on Android 8 to 10 the system "confirm your screen lock" screen is used instead of the fingerprint prompt.
- **App switcher:** iOS covers every window when the scene leaves the foreground (`PrivacyCover.swift`, lock on or off). Android 13 and newer hide the recents thumbnail (`setRecentsScreenshotEnabled(false)`); before that `FLAG_SECURE` is used only while the lock is on.

#### Quick hide (desktop and website)

> **In plain words:** one press covers the whole app, and only unlocking asks for anything. It stops someone looking at, or sitting at, an unlocked computer. It does not encrypt the books.

- **One controller, two shells.** `src/lib/quickHide.ts` (`QuickHideController`) holds the rules and is plain TypeScript with its collaborators passed in. A shell supplies the hidden state and the unlock: `quickHideDesktopShell.ts` forwards to the main process, `quickHideWebShell.ts` keeps the state in `localStorage` (other tabs follow through the `storage` event). `startQuickHide()` runs before the first screen, so a page that was hidden never flashes its content. The phones have the app lock instead.
- **The cover** is `QuickHideGate`, built on the same `LockCover` as the phone lock: the app stays mounted but hidden and inert, so backups, the Local API and half-filled forms carry on. `LockCover` renders into `<body>` and hides and disables everything else on the page, including dialogs, sheets and toasts (a modal dialog switches pointer events off on the page; the cover sets them back on itself). Nothing asks by itself; the prompt appears only when the person presses Unlock (a browser can refuse a passkey prompt without a click, and a Touch ID sheet should not appear over a background window).
- **Desktop state lives in the main process** (`electron/quickHide.ts`), because the Local API lives there. Hiding writes `quick-hide.json` first and then flips memory; showing flips memory first and writes after, so a crash always errs on the hidden side. The file is read before the API server starts. The page can ask to hide (`quickHide.hide`) and can show the app again only through `unlock` (Touch ID via `systemPreferences.promptTouchID` on a Mac that has it, otherwise a click) or `unlockWithout`. There is no "set hidden" channel.
- **Local API:** `ApiServer` answers `423 locked` after the host, origin and token checks and after the request body is read (answering first leaves the body on a kept-alive connection). The MCP server tells the agent to ask the person to unlock.
- **Website passkey** (`quickHidePasskey.ts`): the browser makes a platform passkey; unlocking signs a fresh challenge and the page verifies it with WebCrypto (challenge, origin, domain hash, user-verified flag; ES256 and RS256). Tests make real keys and signatures.
- **Decided at unlock time, never stuck:** the unlock method is worked out when the cover shows. A passkey the browser cannot use, or Touch ID that is not there, falls back to a click; there is no way past it on desktop either: Electron's Touch ID call asks for "user presence", so the system sheet falls back to the login password. The website passkey has no way past it, because the browser reports a cancelled prompt and a deleted passkey the same way, so a skip button would let a stranger in with two clicks. The cover offers to try again or to erase the browser's data (a slide-to-confirm control, also usable by keyboard; safety copies not kept) and reload empty, ready for a backup restore. A recovery code was built first and dropped: users are unlikely to save a long code, and the device PIN already is the fallback.
- **Focus loss and idle** (optional): hide when the window loses focus, and after 2, 5, 15 or 30 idle minutes, compared by timestamps because timers are throttled in the background. Native pickers (a folder dialog, `<input type="file">`) pause focus-loss hiding until the window returns.

#### Refreshing icons and splash screens

Phones cache launcher icons aggressively, so a changed icon needs a clean reinstall.

```mermaid
flowchart LR
    A["Brand asset update<br/>icons · splash"]:::out --> B["Generate native files<br/>iOS asset catalog<br/>Android mipmaps"]:::logic
    B --> C["pnpm run mobile:refresh"]:::logic
    C --> D["cap sync ios"]:::native
    C --> E["cap sync android"]:::native
    D --> F["Uninstall, then rebuild<br/>in the Xcode simulator"]:::ui
    E --> G["adb uninstall, Gradle clean,<br/>then rebuild"]:::ui
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    classDef out fill:#334155,stroke:#94a3b8,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

### One way to save a file, three engines

> **In plain words:** "save this backup" means something different in a browser, on a desktop and on a phone. The app asks one adapter, and the adapter picks the right engine.

```mermaid
flowchart TD
    A["React hooks and state<br/>backups, scheduled backups, sync"]:::ui
    B{{"fs-adapter.ts<br/>one API for every platform"}}:::logic

    C["fs-electron.ts"]:::data
    D["fs-capacitor.ts"]:::data
    E["fs-web.ts"]:::data

    F[("Node fs module")]:::store
    G[("Capacitor Filesystem API")]:::store
    H[("Web File System Access API")]:::store

    A -- "cross-platform calls" --> B
    B -- "isElectron()" --> C --> F
    B -- "Capacitor.isNativePlatform()" --> D --> G
    B -- "otherwise" --> E --> H
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef data fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

---

## Data flow

> **In plain words:** when you add a transaction the screen updates at once, then the app writes it to your device and re-reads it to be sure the screen and the stored copy agree. Nothing in this loop leaves the device.

```mermaid
sequenceDiagram
    autonumber
    actor U as 👤 You
    participant UI as React UI
    participant Ctx as Context providers
    participant TQ as TanStack Query
    participant Dex as Dexie.js
    participant IDB as IndexedDB

    U->>UI: Add a transaction
    UI->>Ctx: Dispatch action
    rect rgba(37, 99, 235, 0.12)
    Note over Ctx,TQ: Instant feedback
    Ctx->>TQ: Optimistic update
    TQ-->>UI: Screen shows the new row
    end
    rect rgba(21, 128, 61, 0.14)
    Note over Ctx,IDB: Saved on your device
    Ctx->>Dex: Persist data
    Dex->>IDB: Write to local store
    IDB-->>Dex: Confirmation
    end
    Dex-->>TQ: Invalidate and refetch
    TQ-->>UI: Render the confirmed view
```

Names act as links between records: a transaction stores the vendor, account and category *names*. Renames and deletes therefore go through `DataProvider` methods that update every record holding the name, inside one ledger and one database transaction.

---

## Search

> **In plain words:** type "groceries over 50 last month" and the app works out that you mean a category, an amount and a date range. This is ordinary code reading the sentence, not AI, so it works offline and gives the same answer every time.

One parser reads every typed query, whichever screen or channel it comes from:

```mermaid
flowchart LR
    Q(["Typed phrase<br/>groceries over 50 last month"]):::ui
    E["Your names<br/>accounts · vendors · categories<br/>buildSearchEntities"]:::store
    P{{"parseSearchQuery<br/>searchParser.ts"}}:::logic
    I["interpretQuery<br/>searchInterpretation.ts"]:::logic
    U["Search box<br/>suggestion rows and chips"]:::ui
    A["Local API<br/>/search/interpret"]:::native
    L["Accounts list<br/>filterAccounts"]:::ui

    Q --> P
    E --> P
    P --> I
    I --> U
    I --> A
    P --> L
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef store fill:#15803d,stroke:#86efac,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    linkStyle default stroke:#64748b,stroke-width:2px
```

- `src/utils/searchParser.ts` turns text into a filter: dates (relative, ranges, "since", "2 weeks from today", year or month first), amounts, income/expense, "top N", and names. Names match exactly, then by singular/plural, then (only when the caller shows the result for confirmation) with typos, using `src/utils/fuzzyMatch.ts`.
- `src/utils/searchInterpretation.ts` splits the result into pieces the user can accept one at a time, and describes it as plain JSON for the API. The search box and the API both call `interpretQuery`, so they cannot disagree.
- `src/utils/searchFilters.ts` applies the text part (word by word) and the Accounts-list search. There is no second parser.
- Filters combine with AND across kinds; several values of one kind match either.
- Typo matching is off unless asked for, so a screen that applies results as you type never guesses.

---

## Local API (desktop only)

> **In plain words:** the desktop app can open a private door on your own computer so your scripts can read and change your ledger. The door is closed until you open it, only answers programs on the same computer, and needs a password (a token).

The data lives in the window's IndexedDB, so the main process owns only the network socket and relays each request to the window, which runs it against the same data layer the screens use. See [API.md](API.md) for the endpoint reference.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client<br/>curl · Postman · script
    participant M as Main process<br/>electron/apiServer.ts
    participant R as Renderer<br/>src/api/ApiBridge.tsx
    participant H as Route table<br/>src/api/routes/*
    participant D as LocalDataProvider<br/>Dexie · IndexedDB

    C->>M: HTTP request + Bearer token
    rect rgba(190, 18, 60, 0.12)
    Note over M: Gatekeeping: loopback Host only, no Origin header,<br/>token compared in constant time, 64 MiB body cap
    end
    M->>R: IPC api:request
    R->>H: handleApiRequest (zod validation)
    rect rgba(21, 128, 61, 0.14)
    H->>D: Same data layer as the UI
    D-->>H: Result
    end
    H-->>R: ApiResponse
    R-->>M: IPC api:response
    M-->>C: JSON, CSV or file download
    Note over R: After a write: invalidate React Query,<br/>refresh ledgers, reload the UI if data was replaced
```

Key points:

- **Off by default.** The user turns it on in Settings, which stores the port and a generated token in `api-config.json` (mode `0600`) under the app data folder.
- **Loopback only, no browser access.** Requests carrying an `Origin` header are refused, so web pages cannot call it.
- **One route table.** `src/api/routes/index.ts` is the source of truth for the router, the generated `/openapi.json`, and the Postman coverage test.
- **Shared logic with the UI.** Searching is one of these: `GET /ledgers/{id}/search/interpret` calls the same `interpretQuery` as the search box (see [Search](#search)). Renames, transfer detection, duplicate detection and AI categorization live in shared code (the rename and delete methods on `DataProvider`, `src/utils/transactionMaintenance.ts`, `useAutoCategorize`) so the UI and the API behave the same.
- **Safe by default.** Secrets (AI keys, backup password hashes) are never returned. Deletions need `confirm_delete`, restores need `confirm_replace`, bulk operations support `dry_run`, and AI use is opt-in per request.
- **Not available on web or mobile**, which cannot host a local server.

---

## AI & agents hub

> **In plain words:** AI is a single switch, and it starts off. Switching it off also shuts the door that agents use.

One sidebar entry, **AI & agents**, opens one page (`src/pages/AiHubPage.tsx`) with two sections: **AI inside the app** (bring-your-own-key or local-model categorization) and **Chat with your data from an AI agent** (Claude, Codex or a local model, plus the Local API controls). `/ai-providers` and `/connect-agent` both show it; the second scrolls to the agent section. The page reads the Local API status once (`useLocalApi`) and shares it with both the agent steps and the Local API card.

```mermaid
flowchart TB
    S{"Master switch<br/>AI features<br/>useAiFeatures"}:::logic
    P["AI inside the app<br/>+ AI categorization<br/>useAIConfig"]:::ui
    C["Agent section"]:::ui
    X["Nothing is sent to a provider<br/>Local API is switched off"]:::off
    IPC["Electron IPC<br/>api:get-config · api:get-connect-info<br/>claude:detect · claude:setup-code-plugin<br/>codex:detect · codex:setup"]:::native
    MCP["mcp/server.mjs<br/>talks to the Local API"]:::data

    S -- "on" --> P
    S -- "on" --> C
    S -- "off" --> X
    C --> IPC --> MCP
    classDef ui fill:#2563eb,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef logic fill:#7c3aed,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef data fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef native fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    classDef off fill:#64748b,stroke:#cbd5e1,stroke-width:2px,color:#ffffff,stroke-dasharray:6 4
    linkStyle default stroke:#64748b,stroke-width:2px
```

- **The master switch is a per-device privacy choice**, not ledger data, so it lives in `localStorage` (`vaulted.aiFeatures`). Until the user chooses, it follows what they already use: on if an AI provider exists or the Local API is enabled, off on a fresh install. Switching it off also closes the Local API to agents (`setApiConfig`). With it off, the hub shows only the switch.
- **Connect agent needs the desktop app.** Agents reach the app through the Local API and the MCP server, which only the desktop build can host. The steps show only where the Electron bridge exists (`getApiConfig`); on the web and mobile the section says the Local API needs the desktop app.
- **Setup runs in the main process.** The page asks Electron to detect Claude Code or Codex and set them up, and shows copyable configuration for Claude Desktop (`.mcpb`) and local models such as LM Studio.
- The same tools an agent uses are described in [mcp/README.md](../mcp/README.md); the endpoints behind them in [API.md](API.md).

### AI auto-categorization (bring your own key)

> **In plain words:** if you ask for it, the app sends vendor names and your category list straight from your device to the AI company you chose, using your own key. There is no Vaulted Money server in the middle to keep a copy.

```mermaid
sequenceDiagram
    autonumber
    actor U as 👤 You
    participant UI as React UI<br/>useAutoCategorize
    participant Dex as Dexie.js<br/>IndexedDB
    participant API as AI provider<br/>Gemini · OpenAI · others

    U->>UI: Start auto-categorize (one or many)
    UI->>Dex: Fetch API key and provider settings
    Dex-->>UI: Local key and URL
    rect rgba(190, 18, 60, 0.12)
    Note over UI,API: The only step that leaves your device.<br/>HTTPS straight from the app to the provider.
    UI->>API: Prompt with categories and vendor names
    API-->>UI: AI text (often messy JSON)
    end
    Note over UI: parseAIResponse()<br/>1. Strips markdown<br/>2. Finds first { and last }<br/>3. Parses safely to JSON
    UI->>U: Show categorized results
```

---

## Architectural decisions

Each entry records why something was built the way it was, and what it cost.

- **[2026-10] Opt-in local REST API served by the Electron main process**
    - **Context**: Users want to script the app, import and export data without the GUI, and build their own interfaces. All data lives in the renderer's IndexedDB, which the main process cannot read.
    - **Decision**: The main process hosts a loopback-only HTTP server and relays requests over IPC to the renderer, which executes them against the same data layer as the UI. It is off by default and protected by a bearer token.
    - **Consequences**:
        - **Pros**: No second data store to keep in sync. UI and API behave identically. The API itself sends nothing off the machine; an AI agent connected to it sends what it reads to its AI provider, unless it is a local model.
        - **Cons**: The app window must be running (the API answers `503 ui_not_ready` otherwise). Desktop only. The API is a public contract, so changes must update tests, docs and the Postman collection (see `documentation/CLAUDE.md`).
- **[2024-03] Direct browser-to-AI-provider communication**
    - **Context**: We want users to be able to use AI features without creating a centralized backend that could store their API keys or financial data, maintaining the "local-first" privacy ethos.
    - **Decision**: Implemented BYOK (Bring Your Own Key) where the React app communicates directly with AI provider APIs (Gemini, Anthropic, Mistral, etc.).
    - **Consequences**:
        - **Pros**: Complete privacy for the user. No backend infrastructure required. Zero server costs.
        - **Cons**: Susceptible to CORS issues with certain providers if they don't allow browser requests, requiring users to sometimes handle configuration quirks.
- **[2024-03] Robust client-side JSON parsing for AI outputs**
    - **Context**: Different AI models have wildly varying tendencies to wrap requested JSON in markdown or add conversational fluff ("Sure, here is your JSON:").
    - **Decision**: Added a central `parseAIResponse` utility that manually extracts substrings between `{` and `}` if standard `JSON.parse` fails.
    - **Consequences**: Reduces the rate of categorization failures significantly across different LLM providers without needing complex prompt engineering for every single model type.

- **[2026-12] App lock and secure secrets on phones, with the phone's own passcode as the fallback**
    - **Context**: Someone holding an unlocked phone could open the app, and secrets sat in app storage that a device backup can copy.
    - **Decision**: An opt-in lock (Face ID, fingerprint or passcode) and secrets in the Keychain or Keystore through one `SecureSecrets` interface, with an in-repo plugin. No app PIN: a short app PIN can be guessed offline, while the phone rate-limits its passcode in hardware. Files that leave the device (backups, the sync file) keep their password or passphrase; the lock only guards that password.
    - **Consequences**:
        - **Pros**: Nothing new leaves the device. Few dependencies (only `@capacitor/app` and Google's `androidx.biometric`).
        - **Cons**: Removing the phone's passcode makes protected secrets unreadable, so they must be entered again. It is a lock, not encryption: the books are not encrypted (that is phase 2). The native code needs a real phone to verify.

- **[2026-12] Quick hide is a privacy screen, with a way past a broken unlock method**
    - **Context**: People look at their books in places where others can see the screen, on a computer that stays unlocked. The books are not encrypted, so a lock on the screen cannot be a security boundary.
    - **Decision**: One press covers the app on desktop and the website; unlocking uses Touch ID or a passkey where the device has one, otherwise a click. The Local API answers `423 locked` while hidden. The hidden state lives where the API lives, and survives a restart. There is no way past Touch ID or the passkey (the OS falls back to the PIN or password); a website passkey that is lost means erasing that browser's data and restoring a backup.
    - **Consequences**:
        - **Pros**: Nothing new leaves the device and no dependency was added. Nobody is shut out of their own data.
        - **Cons**: A lost website passkey costs that browser's books unless a backup exists (the set-up card warns), anyone at the screen can erase a browser's books from the cover (not read them), a device with no screen lock gets only a click, and developer tools on the website can step round the cover, so it must never be described as security. Windows Hello and the Mac Watch or password fallback are not built.

- **[2026-12] Account warnings are worked out on the device each time, never saved**
    - **Context**: People want to see which account runs short, and when, before it happens.
    - **Decision**: `accountOutlook.ts` adds the scheduled payments of the coming days to today's balance whenever Accounts or Transactions is drawn. Only the person's own choices are stored: `min_balance` and `closed` on the account. It judges the balance at the end of a day, and gives loans no limit unless one is set.
    - **Consequences**:
        - **Pros**: Nothing to keep in step after an edit, import or sync, and both screens always agree. Older backups and synced devices need no migration.
        - **Cons**: It looks only 7 days (accounts) or 31 days (payments) ahead, and shows in the app only: there is no notification.

- **[2026-12] Amount boxes are text boxes that work out sums**
    - **Context**: People want to add up a few prices while entering an amount, and to type digits without a decimal key. A number box refuses both, and shows the page's decimal mark instead of the device's.
    - **Decision**: One `AmountInput` for every amount, read by `amountEntry.ts`. A row of operator keys sits above the phone's own keypad; there is no keypad of our own. Filling in the decimals is a device setting and off by default. The decimals follow the currency.
    - **Consequences**:
        - **Pros**: Paste, autofill and screen readers keep working. Forms receive a finished amount and know nothing about sums.
        - **Cons**: The row depends on how each phone reports its keyboard's height, so it needs a check on real phones.

- **[2026-12] A schedule entered late asks about the payments it missed**
    - **Context**: Past start dates were blocked, because missed dates are never posted by themselves. Someone a few days late had to start a month later.
    - **Decision**: A new schedule can start up to a year ago. Saving asks whether to record the missed days, then the schedule is saved with its next date.
    - **Consequences**:
        - **Pros**: Nothing is posted without being asked for, and recorded payments belong to the series.
        - **Cons**: Editing a saved schedule still only moves it forward.

- **[2026-12] Payments missed while the app was closed wait for an answer**
    - **Context**: There is no server, so nothing is posted while the app is closed. Such a day was passed over without a word, and people found a payment missing weeks later.
    - **Decision**: The day is kept on the schedule (`missed_dates`) and Transactions asks: Add or Skip. It is never posted by itself, because the person may have typed it in, or not paid it.
    - **Consequences**:
        - **Pros**: Nothing is lost or invented, and the question syncs with the schedule, so one device answers for all.
        - **Cons**: Days missed before this version are not known. A device on an older version does not ask.
    - **When the clock was wrong**: A "missed" day later than today can only come from a device clock that ran ahead. It is not shown, and the schedule goes back to it (`clockWentBack`).

- **[2026-12] One rule works out every schedule date**
    - **Context**: Adding a month to 31 January gave 3 March, and the schedule stayed on the 3rd. Screens, forecast and posting each did their own sums.
    - **Decision**: `repeatRule.ts` works out every date. The day a schedule aims for (`repeat_on`) is saved apart from its next date.
    - **Consequences**:
        - **Pros**: Month ends, named days and weekends agree everywhere, also in the Local API.
        - **Cons**: A device on an older version ignores the rule until it is updated.

<!--
Template for a new entry:

- **[YYYY-MM] Decision title**
    - **Context**: Why was this decision needed?
    - **Decision**: What was decided?
    - **Consequences**: What are the pros and cons?
-->
