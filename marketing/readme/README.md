# README images and share card

`make.mjs` makes, from the real app:

- `documentation/readme/hero-light.png` and `hero-dark.png` (2400×1260), the
  README's opening picture, chosen by the reader's theme;
- `public/og-image.png` (2400×1260), the share card (big light screen, dark phone), shown when vaulted.money
  or the repository is shared (upload it as the GitHub social preview too);
- `documentation/readme/add-transaction-flow.gif`, adding one expense
  through the real dialog (the payee's usual category fills itself in).

```bash
pnpm dev --host 127.0.0.1 --port 8081     # the app, in another terminal
node marketing/readme/make.mjs            # APP_URL=… for another server
node marketing/readme/make.mjs --only hero   # or --only gif
```

Needs the marketing tools' Playwright (`npm ci --prefix marketing`) and
ffmpeg. The clock, random numbers and demo data are pinned as in the store
screenshots, so the figures agree with them. The search is typed into the
real search box; the card around it (words, badges, frame) and the enlarged
copy of the "Understood as" filters are drawn by the script from that same
capture. Everything in `out/` is generated and ignored.
