# TERRACE OF FOUR SEASONS: 16 crops, 12 beds, 28-day year, 24 market orders, 1 watering can

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zhazha473/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zhazha473/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game for the make.fun
[best-gardening-game-20261201-2200](https://make.fun/c/best-gardening-game-20261201-2200)
bounty. It runs offline in a desktop browser from static files, played
with keyboard and mouse. One hillside, twelve terraced beds, four
seasons in a 28-day year, and a village that is always hungry.

## How to play

Plant 16 crops across 4 seasons, fill 24 market orders, and find the
4 heirloom seeds.

- **1** — seed tool: pick a seed on the left, click a bed to plant it
- **2** — watering can: click a bed to water it (the can holds 100,
  each watering pours 20)
- **3** — harvest tool: click a ripe crop to harvest baskets
- **4** — compost: feed a bed to enrich its soil
- **W** — refill the can at the well (or click the well)
- **H** — open the Almanac (planting guide for every season)
- **Space** — end the day (or click End Day)

Crops grow only on days their bed is damp, so water every day. A crop
planted in its favourite season grows twice as fast; planted out of
season it sulks or refuses outright. Rain waters every bed for free,
a heatwave dries them hard. Soil moisture carries between days, and
the bees give watered beds a little extra. Market orders pay the
most — plan your planting around them.

## The seasons

Spring (days 1–7), Summer (8–14), Autumn (15–21), Winter (22–28).
Sixteen crops, from 2-day radishes to 8-day winter melons, each with
its own season. Four heirloom seeds hide in the harvests — one per
terrace, saved only when a crop is watered every single day.

## Play it

```sh
node serve.ts        # opens http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — page and canvas
- `game/src/main.js` — screens, frame loop, day and season flow
- `game/src/state.js` — garden state: beds, coins, day, weather
- `game/src/crops.js` — the 16 crops: seasons, grow times, yields
- `game/src/seasons.js` — the 28-day year and its calendar
- `game/src/soil.js` — soil moisture that carries between days
- `game/src/market.js` — the 24 market orders and their payouts
- `game/src/inventory.js` — seed and harvest inventory
- `game/src/neighbours.js` — village neighbours and their requests
- `game/src/input.js` — keyboard and mouse, tools 1–4, Space, W, H
- `game/src/render.js` — terraces, beds, crops, HUD, calendar
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/guide.js` — the Almanac: planting wisdom per season
- `game/src/rng.js` — seeded random numbers
- `game/src/shots.js` — deterministic screenshot staging
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
