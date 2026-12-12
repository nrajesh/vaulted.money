# The journey film

A self-playing timeline of the project, from the first prototype (September 2025) to approval on the App Store, Google Play and the Microsoft Store (11–12 December 2026). The website serves it at [vaulted.money/journey/](https://vaulted.money/journey/), and the "What's new" section on the homepage links to it.

- `timeline.json` is the story: every chapter, its date, and its bullets. Edit this to change what the film says. The website also publishes it at `/journey/timeline.json` for bots and agents.
- `template.html` is the page: layout, motion, the soundtrack (Web Audio, no audio files), and the light, dark and system themes.

`pnpm build` writes the page to `dist/journey/` (website only; `pnpm build:app` leaves it out). The QR codes on the end card are generated from the store links in `timeline.json`, with each store's icon from `documentation/store-icons/` in the middle.

To preview without a full build:

```bash
node scripts/build-journey.mjs /tmp/journey-preview && python3 -m http.server -d /tmp/journey-preview/journey 5377
```

The page loads nothing from other sites: no fonts, scripts or trackers.
