# Misty Hollow — a day on Stillwater Lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cocolats18-svg/best-fishing-game-20261213-1200-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cocolats18-svg/best-fishing-game-20261213-1200-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, original fishing game that runs offline in a desktop browser.
You are Wren, fishing Stillwater Lake from first light to dusk: four spots
(old dock, reed bed, lily hollow, deep channel), ten species that bite at
different places, hours and baits, and one golden koi that Old Wren swears
does not exist.

## How to play

- **Hold Space or the mouse** to charge a cast, release to throw. Longer
  casts reach deeper, warier fish.
- Watch the bobber. A shadow will come to inspect, nibble once or twice —
  pressing then spooks it — and finally plunge the bobber under with a
  **!** and a blip. Press fast to hook.
- **Hold to reel, release to let it run.** The fish surges in bursts;
  reeling through a surge spikes the line tension, and a maxed line snaps.
  Too much slack and it shakes the hook. Tire it out and land it.
- **1–4** (or click a sign) move between spots. **Q** changes bait.
- **B** opens Old Wren's Tackle Shed: sell the creel, buy rods, line and
  bait that change your cast, your tension grace and who comes to look.
- **L** is the catch log — every species, your records, today's creel.
- **P** pause, **M** mute, **R** (while paused) restart the day.
- At 20:00 the day ends: review what it was worth, sell up, and fish
  tomorrow. Gear, coins and records carry over.

Species keep their own hours: trout rise at dawn, bass hunt the reeds by
day, walleye and moon carp only show at dusk. All art is hand-drawn vector
canvas; all sound (cast whoosh, bobber plop, bite blip, reel clicks, line
strain, splashes, birdsong) is synthesised with WebAudio — no assets, no
network requests.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static server. `node main.ts` hands
the entry in: it copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

## Source layout

- `game/src/main.js` — game loop and rules (cast, bite, fight, economy)
- `game/src/world.js` — sky, hills, water, spots and set dressing
- `game/src/fish.js` — species table, bite odds, fish portrait painter
- `game/src/angler.js` — Wren, her bending rod, line and bobber
- `game/src/ui.js` — HUD, title, catch card, shop, log, day summary
- `game/src/audio.js` — synthesised sound effects and ambience

MIT licensed; see `LICENSE`.
