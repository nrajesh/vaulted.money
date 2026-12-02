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
- AI provider keys, the sync passphrase and the scheduled-backup password are also stored on the device, unencrypted.
- Backups, exports, sync files and Local API responses **never contain** AI keys, the sync passphrase or the scheduled-backup password. Restoring a file never brings one in: a restored AI provider whose address changed loses its stored key, and an encrypted backup schedule restored on another device pauses until you set its password again.
- A backup is plain JSON unless you choose to encrypt it.

## Downloads and the website

- Download the apps only from the [GitHub Releases page](https://github.com/nrajesh/vaulted.money/releases) or the app's official App Store and Google Play listings.
- The macOS app is signed with our Apple Developer ID and notarized by Apple. The Android APK on GitHub is signed with our GitHub release key; its fingerprint is in the release notes. The Windows and Linux builds are not code-signed, so your system may warn when you open them.
- Every release lists a SHA-256 checksum for each file in `SHA256SUMS.txt`; compare it with your download. Files from releases after 2.2.2 also carry a GitHub build attestation, which you can check with `gh attestation verify <file> -R nrajesh/vaulted.money`.
- The website is served over HTTPS only. Its DNS is signed (DNSSEC) and traffic between the CDN and the site's origin is encrypted and certificate-checked.

## Bug bounty

There is no bug bounty. We appreciate responsible disclosure and will credit you if you would like.
