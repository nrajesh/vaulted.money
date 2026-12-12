# The journey film

A self-playing timeline of the project, from the first prototype (September 2025) to approval on the App Store, Google Play and the Microsoft Store (11 and 12 December 2026). The website serves it at [vaulted.money/journey/](https://vaulted.money/journey/), and the "What's new" section on the homepage links to it.

- `timeline.json` is the story: every chapter, its date, and its bullets. Edit this to change what the film says. The website also publishes it at `/journey/timeline.json` for bots and agents.
- `template.html` is the page: layout, motion, the soundtrack (Web Audio, no audio files), and the light, dark and system themes.

`pnpm build` writes the page to `dist/journey/` (website only; `pnpm build:app` leaves it out). The QR codes on the end card are generated from the store links in `timeline.json`, with each store's icon from `documentation/store-icons/` in the middle.

To preview without a full build:

```bash
node scripts/build-journey.mjs /tmp/journey-preview && python3 -m http.server -d /tmp/journey-preview/journey 5377
```

The page loads nothing from other sites: no fonts, scripts or trackers.

## The video

```bash
node marketing/journey/record.mjs            # 4K (3840×2160), 30 fps, dark theme → out/vaulted-money-journey-4k.mp4
node marketing/journey/record.mjs --scale 0.5 # quick 960×540 draft to check timing
```

It films the page frame by frame on a virtual clock (no screen recording), so every run gives the same video, and renders the film's own music alongside. Needs Chromium (`CHROME_PATH`) and ffmpeg. `YOUTUBE.md` has the title, description, chapters and tags for the upload.
