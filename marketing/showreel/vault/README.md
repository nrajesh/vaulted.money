# Vaulted Money: the film

About 49 seconds (1920×1080, 30 fps). The camera sits close on a device
while it shows one thing, then the device flips over into the next: five
devices, six features. At the end the camera pulls back once to show all
five, named, and they fold into the logo and the slogan, "Secure, private
money tracker."

| Time | Device     | Words                                | What the app shows                                                             |
| ---- | ---------- | ------------------------------------ | ------------------------------------------------------------------------------ |
| 0:00 |            | Money on your mind?                  | Loose amounts and reminders, which land in the phone                           |
| 0:04 | iPhone     | Ask it like you'd say it.            | Search typed key by key, what it understood, the filtered list                 |
| 0:11 | Android    | Every subscription, before it bills. | Scheduled transactions, then the balance each one will leave behind            |
| 0:16 | iPad       | Your month, at a glance.             | Spending insights: budgets, then where spending rose                           |
| 0:20 | iPhone Duo | Open it up. Follow the flow.         | The money-flow chart on the folded cover screen, then opened out               |
| 0:27 | Laptop     | One month, three ways.               | Charts: the month as a line, as bars and as a ring                             |
| 0:31 | Laptop     | AI, only when you say so.            | The AI switch, off and then on                                                 |
| 0:36 | All five   | Yours alone, on every device.        | The line-up, each device named; no sign-up, no cloud, AI off until switched on |
| 0:42 |            | Secure, private money tracker        | The devices fold into the logo; name, slogan, badges, one action               |

There are two more cuts, for stores that allow only their own devices:
`FILM_CUT=android` (an Android phone, then a tablet upright and turned round)
and `FILM_CUT=windows` (one Windows window). Same beats, same music; their
devices and the few words that differ are `CUTS` in `timeline.mjs`.

Features, devices and words are `FEATURES` in `timeline.mjs` (a test checks
every device has a feature and that one of them is AI); the slogan and badges
are `TAGLINE` and `BADGES` there. The Duo's inner screen opens on a hinge, and
the laptop camera moves between its chart and AI scenes without flipping the
screen.

## Make it

```bash
pnpm dev                                        # the app, in another terminal
node marketing/showreel/vault/capture.mjs       # photographs the app → out/shots/
node marketing/showreel/vault/render.mjs        # 1080p30 → out/ and ../final/
node marketing/showreel/vault/render.mjs --scale 2 # 4K30 → out/ and ../final/
FILM_CUT=android node marketing/showreel/vault/capture.mjs   # the same two steps for another cut
FILM_CUT=android node marketing/showreel/vault/render.mjs
node marketing/showreel/vault/render.mjs --stills 6,12,30    # PNG stills to check a moment
node marketing/showreel/vault/render.mjs --draft             # 960×540 for a quick look
```

Needs Playwright with Chromium (set `PLAYWRIGHT_MODULE` to its path if it is
not resolvable, or `CHROME_PATH` to a Chromium executable) and ffmpeg. Fonts
are downloaded once into `out/fonts/`.
Everything in `out/` is generated and ignored; the finished films in
`../final/` are committed.

## What is real and what is not

- **Real:** every picture of the app. `capture.mjs` runs the app with its demo
  data at each device's own screen size (`capture.devices.mjs`), with the
  clock and random numbers pinned to the values the store screenshots use, so
  figures agree between devices. The search is typed one key at a time and
  photographed after each key; the film plays those photographs back.
- **Set up off camera:** the Scheduled transactions list is narrowed to the
  Entertainment and Utilities categories, and the reports are set to this
  year, both through the app's own search box. The chips on screen say so.
  The side menu is hidden, so a menu change does not date the film.
- **The desktop app's AI page** is photographed in a browser that says it is
  the desktop app, because the agent part of the page only shows there.
- **The devices are screen sizes, not the store builds.** Each is the web
  app in a browser at that device's size; the frames, status bars and title
  bar are drawn by the film, as are the iPhone's island, the Android's
  camera hole and the laptop's slim base. The iPhone Duo is first its cover
  screen and then its unfolded screen turned sideways; the opening between
  them is the film's, not a recording of a device unfolding.
- **Drawn by the film:** the opening's floating notes (the four amounts are
  read from the first rows of the Transactions list they fly to), the words,
  the device frames and the end card.
- **Camera moves** (pushing in, turning, flipping to the next device,
  cross-fading between two screens) are the film's. Nothing inside a screen
  is redrawn or edited.

## Files

```
timeline.mjs   The clock (22 bars at 108 BPM), features, every word on screen
capture.devices.mjs   Each device's screen size, pixel ratio and theme
capture.mjs    Runs the real app and photographs each step
film.html/.css/.mjs   The stage; window.__render(seconds) poses any frame
score.mjs      Music and sounds, synthesised; keys and clicks follow the picture
render.mjs     Chromium draws the frames, ffmpeg encodes them at −14 LUFS
```
