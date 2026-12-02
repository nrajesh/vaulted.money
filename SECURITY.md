# Security

The security policy, including how to report a vulnerability and how data is handled, is in [.github/SECURITY.md](.github/SECURITY.md). Report problems privately at <https://github.com/nrajesh/vaulted.money/security/advisories/new>.

## Security review guidelines

This section is for code reviewers. Review against the "Security — lessons learned" and "Architecture principles" sections of [documentation/CLAUDE.md](documentation/CLAUDE.md):

- Data stays on the device unless the user exports it, syncs it to a folder they chose, or uses an AI feature (payee names only, to the provider they set up, after consent).
- AI keys, the sync passphrase and the scheduled-backup password never appear in exports, backups, sync files or Local API responses, and are never taken from a restored or synced file. The Local API accepts an AI key when one is set, but never returns it.
- With a sync passphrase set, an unencrypted sync file is never loaded.
- The Electron window only shows the app's own page; it opens no other windows, and privileged IPC channels refuse other senders.
- Renderer-supplied paths and filenames are validated in Electron, and destructive operations need an explicit confirmation.
