# Install and check your download

The app is the same everywhere. Buying it from a store or Polar makes installing easier and funds development, but every version is also free.

## Pick your file

| Where           | How to get it                                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Browser         | Open [vaulted.money](https://vaulted.money). Nothing to install.                                                                                                                                             |
| Desktop         | Free from the [latest release](https://github.com/nrajesh/vaulted.money/releases/latest), or [buy on Polar](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) (€9.99, all systems). |
| Android         | Free `android.apk` from the [latest release](https://github.com/nrajesh/vaulted.money/releases/latest). Google Play is coming soon.                                                                          |
| iPhone and iPad | Join the [TestFlight beta](https://testflight.apple.com/join/U96ZgPyY). The App Store is coming soon.                                                                                                        |
| From source     | See [Setup and builds](SETUP.md).                                                                                                                                                                            |

Which desktop file:

- **Mac with an Apple chip (M1 or newer):** `mac-arm64.dmg`. **Intel Mac:** `mac-x64.dmg`.
- **Windows:** `win-x64.exe` for most PCs, `win-arm64.exe` for Windows on Arm. Windows may warn on first launch: choose **More info**, then **Run anyway**.
- **Linux:** `.deb` for Debian and Ubuntu, `.AppImage` for other systems. Most PCs need `amd64` (`.deb`) or `x86_64` (`.AppImage`); Arm needs `arm64`.

The Android APK installs as its own app, next to a copy from Google Play. Make a backup before switching between them.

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

## Check your download

This is optional. Each release has two kinds of proof:

- **A checksum** in `SHA256SUMS.txt`: a fingerprint for every file. If yours matches, you have exactly the file that was published.
- **A build attestation**: a signed record from GitHub that this repository's release workflow built the file. Nobody can create one from outside that workflow.

Put `SHA256SUMS.txt` in the same folder as your download. In the commands below, replace `<version>` with the version in your file's name, such as `2.3.3`.

**Checksum**

- **macOS:** `grep mac-arm64.dmg SHA256SUMS.txt | shasum -a 256 -c -` should print `OK`. Use the part of your file's name after the version.
- **Linux:** `sha256sum -c --ignore-missing SHA256SUMS.txt` should print `OK` for your file.
- **Windows (PowerShell):** `(Get-FileHash .\Vaulted-Money-<version>-win-x64.exe).Hash` should match that file's line in `SHA256SUMS.txt`. Upper or lower case doesn't matter.

**Build attestation** (any system; needs the [GitHub CLI](https://cli.github.com/), signed in)

```bash
gh attestation verify <file> -R nrajesh/vaulted.money
```

It should end with `Verification succeeded!` and name `release.yml` at your version's tag. Releases after 2.2.2 have attestations.

**macOS signature** (the app from 2.3.0, the DMG from 2.3.1)

- Before opening the DMG: `spctl -a -vv -t open --context context:primary-signature Vaulted-Money-<version>-mac-arm64.dmg`
- After dragging the app to Applications: `spctl -a -vv "/Applications/Vaulted Money.app"`

Both should say `source=Notarized Developer ID`.

**If a check fails,** the file was changed after it was built, or wasn't built here. Delete it and report it through [private vulnerability reporting](https://github.com/nrajesh/vaulted.money/security/advisories/new).

## Updates

The app never checks for updates, because there is no Vaulted Money server to ask.

- **Bought on Polar:** download new versions from your [Polar customer portal](https://polar.sh/imaginest/portal) with the email you bought with.
- **From GitHub:** download the [latest release](https://github.com/nrajesh/vaulted.money/releases/latest).
- **Stores and TestFlight:** they update the app for you.
