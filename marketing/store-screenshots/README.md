# Store screenshots

Every App Store, Google Play and desktop (Polar, Microsoft Store) image, made from the real app in
one command. Design: `docs/superpowers/specs/2026-11-15-store-screenshots-design.md`.

```bash
npm ci --prefix marketing                       # once: Playwright for the marketing tools
npx --prefix marketing playwright install chromium
pnpm marketing:screenshots                      # every set, English
pnpm marketing:screenshots --set iphone69       # one set (comma-separate several)
pnpm marketing:screenshots --no-build           # reuse the last `pnpm build`
pnpm marketing:screenshots --no-capture         # re-render from the last captures (design or words only)
CHROME="/path/to/Chrome" pnpm marketing:screenshots   # use an installed Chromium
```

Output: `marketing/store-screenshots/out/<set>/<lang>/01.png…` (git-ignored).

The App Store "Header and Search Results" image (one universal 5244×2950
PNG) reuses those captures: run `node marketing/store-screenshots/header.mjs`
afterwards. It writes `out/appStoreHeader/universal.png`.
Each GitHub release also attaches a zip of every set.

Run it on a Mac: the app uses the system font, and other systems draw a
different one.

## Sets

| Set                            | Size                  | Shots        |
| ------------------------------ | --------------------- | ------------ |
| `iphone69`                     | 1320×2868             | 1–5, 7, 9    |
| `ipad13`                       | 2064×2752             | 1–7          |
| `duoInner` / `duoOuter`        | 2007×2853 / 1398×2034 | 1–7 / 1–5, 7 |
| `playPhone`                    | 1080×1920             | 1–5, 7, 9    |
| `playTablet7` / `playTablet10` | 1200×1920 / 1600×2560 | 1–7          |
| `playFeature`                  | 1024×500              | banner       |
| `desktop`                      | 2880×1800             | 1, 2, 6      |
| `windowsStore`                 | 2560×1440             | 1, 2, 6      |

## How it works

1. **Capture** (`../shared/capture.mjs`): builds and serves the web app,
   opens it at each device size, makes the demo data and visits each shot's
   screen (`../shared/story.json`). The clock is fixed to the pretend date in
   `../shared/pretend.json`, which every other picture and film uses too, and
   `Math.random` / `crypto.randomUUID` are seeded, so the numbers are the same
   every run. The side menu is hidden, so a menu change does not date them.
   Shot 9 shows payments noted from outside the app. A browser has no such
   list, so the script hands the app two invented payments (`waitingPayments`
   in `story.json`) the way the phone would; the screen is the app's own.
   Shots of Transactions first press "Skip all" on the demo's missed
   payments, so the box does not cover the list the picture is about.
2. **Check** (`../shared/antiGoals.mjs`): before saving, the text visible in
   the part of the screen the image shows is checked. "Infinite", "€-",
   "0 selected", an empty or error screen, "free" wording, Apple names in
   Google Play images and Android names in Apple images all stop the run
   with the shot and the problem.
3. **Render** (`slide.mjs`, `templates/slide.html`): each slide is drawn at
   the exact store size and saved as an opaque PNG. Where a shot names a
   `highlight` in `story.json` and shows one upright phone, that part of
   the capture is shown again, enlarged (up to 1.25×), in a lens over its own
   place on the screen, so the feature reads at thumbnail size. It is a crop
   of the same capture, not a redrawing. Tablets and both Duo screens get no
   lens: their screen reads without it. Squat images (iPad, Duo) also leave
   out a caption's `callouts`, which would push the screen off the bottom.
   The `desktop` set draws the app on a plain laptop (no logo, notch or
   window buttons), so one set serves Mac, Windows and Linux. The Microsoft
   Store rejected that set on 8 December 2026 (policy 10.1.1.3, no non-Windows
   devices), so `windowsStore` draws the app in a Windows 11 window instead:
   use it for the Store only. On the open Duo,
   shot 8 stands the closed Duo (its `companion` in `story.json`, captured
   too) in front of the open one, both on Transactions.

## Changing the words

Captions live in `../shared/strings/<lang>.json`. Wrap accent words in
`*asterisks*`. Headlines shrink to fit at most three lines. To force line
breaks for one language, add `"breaks": ["first line", "second line"]` to
that shot. Add a language by copying `en.json` and running with `--lang`.

## Changing a screen

Edit the shot in `../shared/story.json`: `route`, the `actions` that set the
screen up (`click`, `type`, `scroll`, `reveal`, `wait`; `ifPresent` for a switch that
may already be on), `visibleFraction` to crop the bottom of the screen, and
`landscape` for devices that show the shot sideways.
