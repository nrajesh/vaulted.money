# Security policy

## Reporting a vulnerability

Report security problems **privately** through GitHub:

**[Report a vulnerability](https://github.com/nrajesh/vaulted.money/security/advisories/new)**

Please do not use public issues, pull requests or Discussions for security problems. Only the maintainer can see a private report. You will get a reply there, and the fix is released before the details are made public.

Include:

- the app and version (for example, desktop 2.2 on macOS, or the website);
- the steps that show the problem;
- what you expected, and what happened.

This covers the website (vaulted.money), the web, desktop, Android and iOS apps, the desktop Local API and the MCP server in this repository.

## Supported versions

Security fixes go into the latest release of the app and the website. Older releases are not patched.

## How your data is handled

Vaulted Money keeps your data on your device. Nothing is sent anywhere unless you:

- export a backup or a CSV file;
- turn on continuity sync, which writes a file to a folder you choose (encrypted when you set a sync passphrase; with a passphrase set, an unencrypted file in that folder is never loaded);
- use an AI feature, which sends payee names to the AI provider you set up, after asking you first; or
- turn on the desktop Local API, which is off by default and listens only on this computer (127.0.0.1) with a token.

What is stored on the device, and how:

- Your books are stored **unencrypted** in the app's storage (IndexedDB). They are protected by your device's own security (your account password, disk encryption), not by the app. Other software running as you, such as a browser extension with access to the site, can read them.
- AI provider keys, the sync passphrase and the scheduled-backup password are also stored on the device: in the Keychain on iPhone and protected by the Keystore on Android, and unencrypted in the web and desktop apps.
- Backups, exports, sync files and Local API responses **never contain** AI keys, the sync passphrase or the scheduled-backup password. Restoring a file never brings one in: a restored AI provider whose address changed loses its stored key, and an encrypted backup schedule restored on another device pauses until you set its password again.
- A backup is plain JSON unless you choose to encrypt it.

## Downloads and the website

- Get the iPhone and iPad apps from the [Apple App Store](https://apps.apple.com/app/vaulted-money/id6837669703), the Android app from [Google Play](https://play.google.com/store/apps/details?id=com.vaultedmoney.android), and the Windows Store app from the [Microsoft Store](https://apps.microsoft.com/detail/9PHL3WTBL6C4). Desktop installers for macOS and Linux are available through [Polar](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB). Store apps and desktop installers are paid; prices vary by country.
- GitHub Releases contain source code, the MCP bundle and store screenshots, not app installers or a direct-install Android APK.
- Polar desktop downloads include `SHA256SUMS.txt`; desktop installers from releases after 2.2.2 also carry a GitHub build attestation. The macOS app is signed with our Apple Developer ID and notarized by Apple. Polar Linux installers are not code-signed, so your system may warn when you open them. Microsoft signs and updates the Store edition of the Windows app.
- [Check a Polar desktop download](../documentation/INSTALL.md#check-a-polar-desktop-download) explains how to verify its checksum, build attestation and macOS signature.
- The website is served over HTTPS only. Its DNS is signed (DNSSEC) and traffic between the CDN and the site's origin is encrypted and certificate-checked.

## Bug bounty

There is no bug bounty. We appreciate responsible disclosure and will credit you if you would like.
