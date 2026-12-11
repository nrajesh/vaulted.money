# Install and check your download

The app is the same everywhere. The web edition is free; store apps and desktop installers are paid one-time purchases that fund development.

## Pick your file

| Where           | How to get it                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser         | Open the [free browser edition](https://vaulted.money/ledgers). Nothing to install.                                                                                                                                                                                                                                                                                                                                               |
| Desktop         | [![Polar store mark](store-icons/polar.svg)](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) [Buy on Polar](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) or [![Microsoft Store mark](store-icons/microsoft-store.svg)](https://apps.microsoft.com/detail/9PHL3WTBL6C4) [Microsoft Store](https://apps.microsoft.com/detail/9PHL3WTBL6C4). Paid; price varies by country. |
| Android         | [![Google Play mark](store-icons/google-play.svg)](https://play.google.com/store/apps/details?id=com.vaultedmoney.android) [Google Play](https://play.google.com/store/apps/details?id=com.vaultedmoney.android). Paid; price varies by country; not available in mainland China.                                                                                                                                                 |
| iPhone and iPad | [![Apple App Store mark](store-icons/apple-app-store.svg)](https://apps.apple.com/app/vaulted-money/id6837669703) [Apple App Store](https://apps.apple.com/app/vaulted-money/id6837669703). Paid; price varies by country; not available in mainland China.                                                                                                                                                                       |
| From source     | See [Setup and builds](SETUP.md).                                                                                                                                                                                                                                                                                                                                                                                                 |

Polar provides the paid macOS, Windows and Linux installers. The Microsoft Store app is also paid; prices vary by country. GitHub Releases keep source code, the MCP bundle and store screenshots.

Which Polar desktop file:

- **Mac with an Apple chip (M1 or newer):** `mac-arm64.dmg`. **Intel Mac:** `mac-x64.dmg`.
- **Windows:** `win-x64.exe` for most PCs, `win-arm64.exe` for Windows on Arm. Windows may warn on first launch: choose **More info**, then **Run anyway**.
- **Linux:** `.deb` for Debian and Ubuntu, `.AppImage` for other systems. Most PCs need `amd64` (`.deb`) or `x86_64` (`.AppImage`); Arm needs `arm64`.

Windows desktop installers and checksums are in the Polar customer portal. The Microsoft Store listing is also paid; prices vary by country. GitHub Releases provide the MCP bundle and store screenshots, not installers.

## Where each feature works

Your books work the same on every device. Automation needs the desktop app, because phones and browsers don't let an app run a server or talk to other programs on your computer.

| Feature                                      |       Web       | iPhone, iPad, Android | Desktop app |
| -------------------------------------------- | :-------------: | :-------------------: | :---------: |
| Accounts, transactions, budgets and reports  |       ✅        |          ✅           |     ✅      |
| Plain-English search, offline                |       ✅        |          ✅           |     ✅      |
| Encrypted sync through your own cloud folder | ✅ Chrome, Edge |          ✅           |     ✅      |
| AI categories with your own cloud AI key     |       ✅        |          ✅           |     ✅      |
| AI on your own computer (LM Studio, Ollama)  |        —        |           —           |     ✅      |
| Connect an AI agent (MCP)                    |        —        |           —           |     ✅      |
| Local API for scripts                        |        —        |           —           |     ✅      |

What each of these sends, and to whom: [Where your data goes](DATA_FLOWS.md).

## Check a Polar desktop download

This is optional. Polar desktop downloads have two kinds of proof:

- **A checksum** in `SHA256SUMS.txt`: a fingerprint for every file. If yours matches, you have exactly the file that was published.
- **A build attestation**: a signed record from GitHub that this repository's release workflow built the file.

Download `SHA256SUMS.txt` from Polar into the same folder as your installer. In the commands below, replace `<version>` with the version in your file's name, such as `2.3.3`.

**Checksum**

- **macOS:** `grep mac-arm64.dmg SHA256SUMS.txt | shasum -a 256 -c -` should print `OK`. Use the part of your file's name after the version.
- **Linux:** `sha256sum -c --ignore-missing SHA256SUMS.txt` should print `OK` for your file.
- **Windows (PowerShell):** `(Get-FileHash .\Vaulted-Money-<version>-win-x64.exe).Hash` should match that file's line in `SHA256SUMS.txt`. Upper or lower case doesn't matter. The installers and checksum file are downloaded from the Polar customer portal.

**Build attestation** (any system; needs the [GitHub CLI](https://cli.github.com/), signed in)

```bash
gh attestation verify <file> -R nrajesh/vaulted.money
```

It should end with `Verification succeeded!` and name `release.yml` at your version's tag. Historical installers may have attestations; current Polar downloads are accompanied by `SHA256SUMS.txt`.

**macOS signature** (the app from 2.3.0, the DMG from 2.3.1)

- Before opening the DMG: `spctl -a -vv -t open --context context:primary-signature Vaulted-Money-<version>-mac-arm64.dmg`
- After dragging the app to Applications: `spctl -a -vv "/Applications/Vaulted Money.app"`

Both should say `source=Notarized Developer ID`.

**If the checksum fails,** the file changed after it was built. Delete it and report it through [private vulnerability reporting](https://github.com/nrajesh/vaulted.money/security/advisories/new).

## Updates

The app never checks for updates, because there is no Vaulted Money server to ask.

- **Bought on Polar:** download new versions from your [Polar customer portal](https://polar.sh/imaginest/portal) with the email you bought with.
- **Microsoft Store, App Store and Google Play:** the store updates the app for you.
