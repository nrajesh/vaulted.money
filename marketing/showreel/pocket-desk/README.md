# Pocket and desk

A 30-second film: the phone for every day, the desktop app for the big ideas.
Two shapes, each with a layout of its own: `../final/vaulted-money-pocket-desk.mp4`
(1920×1080: homepage, YouTube) and `../final/vaulted-money-pocket-desk-vertical.mp4`
(1080×1920: Shorts and other vertical feeds). Not for the App Store or Google
Play listings, which may not show each other's devices.

| Time | On screen                                          | Words                                                                      |
| ---- | -------------------------------------------------- | -------------------------------------------------------------------------- |
| 0:00 | A coffee is paid by card; the phone notes 4.50     | Just paid? Noted.                                                          |
| 0:06 | Phone: a bill is scanned; next month's payments    | Your phone, for every day.                                                 |
| 0:12 | The phone turns into a laptop                      | Got a bigger idea?                                                         |
| 0:14 | An AI agent answers, a local AI imports, a command | Your desktop, for the big ideas.                                           |
| 0:24 | The same payment on both                           | Same books. Pick your moment.                                              |
| 0:26 | The house end card, as in the main film            | Secure, private money tracker. Three badges. Try the demo at vaulted.money |

## Make it

```bash
pnpm dev --host 127.0.0.1 --port 5199        # the app, in another terminal
pnpm pocketdesk:capture                      # photographs the app, unpacks the recordings
pnpm pocketdesk                              # wide
pnpm pocketdesk --shape tall                 # vertical
pnpm pocketdesk --stills 3,9,17 --shape tall # pictures of single moments
```

Needs what [the main film](../vault/README.md) needs, and Python with Pillow
for the made-up bills. The homepage poster (`src/assets/pocket-desk-poster.webp`)
is the frame at 25.6 s, 800 px wide.

## Rules it keeps

- The product shows within two seconds, and every word is on screen, so it
  works without sound. It ends on the same card as the main film (a test checks
  the words), with one call to action.
- In the vertical cut the words stay inside `TALL_SAFE` (`timeline.mjs`), clear
  of what the Shorts player draws. The figures are the cautious ones published
  by ad tools; compare with Google's own overlay before running it as an ad.
- Phones have AI categories too (with a cloud AI key), so the words say "AI
  agent" and "AI on your own computer", never that AI needs the desktop. A test
  checks this.

## What is real and what is not

- **Real:** the app's screens (its demo data, the shared pretend date). The two
  bills are made up and really read by the app, once at a phone's size and once
  at a laptop's. The film does not run a sync between the two.
- **Recordings** from [the demo videos](../../search-demo/README.md), played
  faster: noting an expense and "next month", both on a simulated iPhone.
- **LM Studio:** the prompts are word for word and the table and tool calls are
  crops of real pictures of real local models. The windows around them are
  drawn, and the answers are shortened, as their title bars say.
- **Terminal:** drawn; the reply is the real one, without its Type column and a
  closed account.
- **Drawn by the film:** the coffee counter, the devices, the falling bill, the
  ring around the shared payment, the words and the end card.
