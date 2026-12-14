# Microsoft Store

Windows users can install Vaulted Money from the Microsoft Store or buy the desktop edition on Polar. Microsoft signs Store packages itself, so the Store version opens without the SmartScreen "unknown publisher" warning and is updated by the Store. Polar provides the paid Windows installers.

## Account

| Item                   | Value                                                                      |
| ---------------------- | -------------------------------------------------------------------------- |
| Partner Center account | Company account, publisher **Imaginest** (verified 3 December 2026)        |
| Reserved name          | Vaulted Money                                                              |
| Package name           | `Imaginest.VaultedMoney`                                                   |
| Publisher              | `CN=0CBBB59C-D7E2-4DB3-A52F-96BEF0A09D81`                                  |
| Publisher display name | Imaginest                                                                  |
| Tax forms              | Complete (confirmed 12 December 2026)                                      |
| Package family name    | `Imaginest.VaultedMoney_nkgx02g7emyvc` (Windows derives it from the above) |

These values are on Partner Center → Apps and games → Vaulted Money → Product identity. They are public: every Store package carries them. They live in `package.json` under `build.appx`.

## How the package is made

The release workflow's **Microsoft Store package** job (`.github/workflows/release.yml`) runs on every published release and on dry runs:

1. `scripts/make-store-tiles.ps1` draws the Start menu and Store tiles from `assets/brand/mac-icon.png` into `build/appx/` (generated, so git-ignored).
2. `pnpm run electron:build:store` builds two packages, `Vaulted-Money-<version>-store-x64.appx` and `-store-arm64.appx`. The version gets `.0` on the end (2.3.1 → 2.3.1.0), as the Store requires.
3. `scripts/check-store-package.ps1` checks each manifest carries the identity above and the right version, then installs the x64 package with a throwaway self-signed certificate, checks the package family name, starts it and waits for its settings file in the package folder, and removes it. Before that, `scripts/check-windows-start.ps1` starts the unpacked app the same way.
4. The workflow validates the packages but does not publish them as artifacts. The Store packages are unsigned and cannot be installed directly.

The packages only build on Windows (they need the Windows SDK), which is why they have their own script instead of being a target in `build.win`.

## Build the packages on a Windows PC

The release workflow checks the Store packages but does not keep them, so build them on a Windows PC for each release. Open **Windows PowerShell as administrator**. It works from any folder and needs no Git: it downloads the tag as a zip.

```powershell
winget install --id OpenJS.NodeJS -e; winget install --id Microsoft.WindowsSDK.10.0.26100 -e
```

Close PowerShell and open it again after winget installs anything, so it finds the new tools. Then paste this, with the version changed:

```powershell
$ProgressPreference = 'SilentlyContinue'
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
npm install -g pnpm@10.10.0
$v = '2.5.0'
cd $HOME
Invoke-WebRequest "https://github.com/nrajesh/vaulted.money/archive/refs/tags/v$v.zip" -OutFile "vm-$v.zip"
Expand-Archive "vm-$v.zip" -DestinationPath . -Force
cd "vaulted.money-$v"
pnpm install --frozen-lockfile
powershell -ExecutionPolicy Bypass -File scripts/make-store-tiles.ps1
pnpm run electron:build:store
explorer release
```

The `release` folder that opens holds `Vaulted-Money-<version>-store-x64.appx` and `-store-arm64.appx`.

What tripped up the 2.5.0 build:

- **Windows SDK:** the installer is small but then downloads several gigabytes; allow 10 to 30 minutes the first time.
- **No corepack:** Node 25 and later no longer include `corepack`, so install pnpm with npm at the version in `package.json` (`packageManager`). Ignore pnpm's "Update available" box.
- **"Running scripts is disabled":** PowerShell blocks `npm.ps1` by default. The `Set-ExecutionPolicy -Scope Process` line allows it for that window only; run it again in a new window.
- **Slow download:** the tag zip is about 410 MB (the committed marketing videos). Windows PowerShell 5.1 downloads it very slowly while it draws its progress bar; `$ProgressPreference = 'SilentlyContinue'` turns that off.
- **No Git needed:** the zip replaces `git clone`, so Git does not have to be installed.

## Uploading a new version

1. Build the packages on a Windows PC (see above).
2. Partner Center → Vaulted Money → **Start update** (or the first submission).
3. **Packages:** upload both `.appx` files; the old version's packages show crossed out. Wait until "Analyzing package" is gone (a few minutes per file) before Save turns on, and do not reload the page while it analyses. Tick Windows 10/11 desktop. Leave "Roll out update gradually" and "Make this update mandatory" unticked. A "Status: OK, FaultCode: undefined" message at the bottom can appear meanwhile; reload the submission afterwards to check the packages were kept.
4. Check the other sections (below), then **Submit for certification**. Certification usually takes a few hours to three business days.

A new submission needs a higher version than the last one, so upload the packages from a new release, never an older run.

## First submission

| Section                  | What to enter                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pricing and availability | All markets. Price is the owner's choice: the Netherlands price is €9.99; paid prices vary by country. The Store takes 15% of app sales                                                                                                                                                                                                                             |
| Properties               | Category **Personal finance**. Privacy policy `https://vaulted.money/privacy`. Website `https://vaulted.money`. Support: the GitHub issues page                                                                                                                                                                                                                     |
| Age ratings              | Fill in the IARC questionnaire: no violence, no user-to-user communication, no purchases inside the app. It should come out as the lowest rating (3+ / PEGI 3)                                                                                                                                                                                                      |
| Store listing            | Reuse the Google Play text in `STORE_LISTING.md` (description and short description). Add the warning under "Things to know" to the description                                                                                                                                                                                                                     |
| Screenshots              | At least one desktop screenshot, 1366×768 or larger. The `windowsStore` set from `pnpm marketing:screenshots --set windowsStore` (2560×1440): the app in a Windows 11 window. Do not use the `desktop` set here: the Store rejected its laptop and Mac-style images on 8 December 2026 (policy 10.1.1.3, "Inaccurate Representation": no non-Windows UI or devices) |
| Submission options       | **Restricted capabilities:** the package declares `runFullTrust`, which every desktop (Win32) app packaged for the Store needs. Explain: "Vaulted Money is an Electron desktop app. It runs as a full-trust desktop process, like any packaged Win32 app, and stores its data only on the device."                                                                  |
| Notes for certification  | No account or sign-in is needed. On the Ledgers screen, "Generate demo data" fills the app with sample data.                                                                                                                                                                                                                                                        |

## Things to know

- **Uninstalling can delete the data.** On a PC that never had the `.exe` version, Windows keeps the Store version's data in a private package folder (`%LOCALAPPDATA%\Packages\Imaginest.VaultedMoney_nkgx02g7emyvc\LocalCache\Roaming\Vaulted Money`) and removes it when the app is uninstalled. Vaulted Money's data lives only on the device, so the Store description tells users to make a backup (Backup in the menu) before uninstalling or moving PCs.
- **Shared with the `.exe` version when it was there first.** If `%APPDATA%\Vaulted Money` already exists, because the `.exe` version ran on that PC, Windows lets the Store version read and write that folder directly. Both versions then use the same data and settings, and that data is not removed when the Store version is uninstalled. Checked on a GitHub Windows machine on 3 December 2026 with a test install of the package. Because the app allows one running copy per data folder, starting the second version should bring the first to the front (not checked).
- **Claude and Codex.** The MCP server that Claude and Codex run finds the app's settings (`api-config.json`) in the normal AppData folder and, for the Store version, in the package's own folder (`%LOCALAPPDATA%\Packages\Imaginest.VaultedMoney_nkgx02g7emyvc\LocalCache\Roaming\Vaulted Money`). Codex's copy of the server is kept in `%USERPROFILE%\.vaulted-money\mcp\` for the Store version, because Windows hides new files the app writes under AppData from other programs. Both changes must be in a published release before the Store version goes live, so that users' Claude extension and plugin can find it.
- **The data folder was renamed in 2.3.3.** Until 2.3.2 it was named after the project's old package name, `vite_react_shadcn_ts` (`%APPDATA%\vite_react_shadcn_ts`, and the same name on macOS and Linux). From 2.3.3 the desktop app renames that folder to `Vaulted Money` the first time it starts, so ledgers and settings come along (`electron/appName.ts`). The Store version never renames it: if the `.exe` left an old-name folder, the Store version keeps reading it until the `.exe` moves it. Codex, if it was set up before the move, needs **Set up Codex** again, because its settings point at the old folder.
- **Every Windows build before 2.3.2 crashed at start.** The build wrote `dist-electron/package.json` with a shell `echo` that keeps its quotes on Windows, so the file was not valid JSON ("Invalid package config"). It is written from Node now (`scripts/mark-electron-commonjs.mjs`), and both Windows release jobs start the app before anything is uploaded.
- **Check on a real PC before the first submission.** Install the package (Developer Mode, then `Add-AppxPackage -Register AppxManifest.xml` from the unzipped package) and check that it opens, that a backup works, and that Claude can connect.
