[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ddd121982/makefun-fishing-game/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ddd121982/makefun-fishing-game/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

# Golden Hour Angler

A complete, original fishing game for the [make.fun "Make the best fishing game" bounty](https://make.fun/c/best-fishing-game-20261213-1200). One creek, one day, dawn to dusk — how much is your day worth?

## How it plays

- **Cast** — press SPACE (or click) to start the power bar, again to lock it. A fuller bar casts further into deeper water, where the bigger fish live.
- **Wait** — watch the bobber. A little dip is only a nibble; the real bite plunges the bobber, flashes `!` and rings.
- **Hook** — SPACE or click inside the bite window (~1.4 s) to set the hook.
- **Fight** — hold SPACE or the mouse to reel. Keep the tension bar in the **green**: too high and the line snaps, too slack and the fish slips off. Reel hardest when the fish rests; ease off when it runs.
- **Catch** — every catch is counted, weighed and priced, and written into the day log.
- **Day log & tackle shop** — press L to see what the day was worth so far and spend coins on better rods, stronger lines, tempting bait and a storm lantern.
- **Spots & times that matter** — Reed Bank, Lily Pads and Deep Pool, each with its own fish; dawn, noon and dusk each wake different species. Nine species in all, from the humble Sunperch to the legendary Grandfather Carp, who only bites at dusk in the Deep Pool.
- **The day ends at 8 PM** — then the summary shows your catch, your earnings and your best fish, and a new dawn begins with your coins and gear kept.

Keyboard: SPACE cast / hook / reel, 1/2/3 change spot, L log & shop, H help, M mute. Mouse: click to cast and hook, hold to reel, click buttons and spot tabs.

## Running it

No build step, no network: every file the game loads lives under `game/`, all art is drawn on canvas and all sounds are synthesised live with the Web Audio API.

```sh
node serve.ts        # then open http://localhost:8080
```

## Layout

- `game/` — the game itself: `index.html` plus `src/` (one file per job: `config`, `random`, `fish`, `game`, `water`, `render`, `input`, `audio`, `main`, `shots`)
- `screenshots/` — four real renders of the game's own code: the cast, the fight, a catch, and the day log & shop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
