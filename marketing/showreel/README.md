# The film

"Secure, private money tracker" (49 s) and the pieces it shares with the
other marketing tools.

- [`vault/`](vault/README.md): the film. Every app screen in it is the real
  app, photographed by a script, so when the app changes: capture, render,
  done.
- [`pocket-desk/`](pocket-desk/README.md): a 30-second film, phone for every day
  and desktop for big ideas, wide and vertical.
- `calmScore.mjs`: the App Store preview's calm score.
- `lib/`: motion maths, the logo as vectors, and the browser helper the
  [journey film](../journey/) uses too.
- `final/`: the finished films, committed on purpose so they can be shared.
  Keep only the current cut of each; every version stays in the history.

| File in `final/`                                     | Where it goes                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------- |
| `vaulted-money-film.mp4`                             | The homepage (part of the website build)                                    |
| `vaulted-money-film-4k.mp4`                          | YouTube, Polar: all devices                                                 |
| `vaulted-money-film-android.mp4`                     | YouTube, for the Google Play listing: only Android devices                  |
| `vaulted-money-film-windows.mp4`                     | Microsoft Store: only a Windows window                                      |
| `vaulted-money-pocket-desk.mp4`                      | The homepage ("How it differs"), YouTube                                    |
| `vaulted-money-pocket-desk-vertical.mp4`             | YouTube Shorts and other vertical feeds                                     |
| `vaulted-money-new-year-2027.mp4`                    | YouTube Shorts: the New Year 2027 message, made once; its tool was not kept |
| `vaulted-money-new-year-2027-feed.png`, `-story.png` | The same message as pictures, for posts and stories                         |

```bash
pnpm dev --host 127.0.0.1 --port 5199   # the app, in another terminal
pnpm showreel:capture                   # photographs the app
pnpm showreel                           # renders the film
```
