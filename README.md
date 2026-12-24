# The Clockwork Savanna

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/asmil-yul/makefun-clockwork-savanna/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/asmil-yul/makefun-clockwork-savanna/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world repair adventure on a golden savanna. Three brass giants sleep
under the acacias — **Tembo** the water-tank elephant, **Zuri** the tower
giraffe, **Simba** the windmill lion — and twelve **Sun-Gears** hide at
landmarks across five regions. Feed four gears to each giant and the savanna
sings again.

![Cover: Giraffe Heights](screenshots/1-world.jpg)

## The world

- **Five named regions** joined by dirt roads, a river with one plank bridge,
  and Mirror Lake: Brasswater Town, Gearwood, Mirror Flats, Giraffe Heights,
  Lionwind Plains.
- **A quest chain with choices**: meet Mayor Nia, then hunt gears in any
  order and wake the giants in any order you can reach them. Each giant grants
  a gift that changes how you travel — Tembo makes the water wadeable, Zuri
  lifts the map fog, Simba's mane gives you a tailwind.
- **Alive**: eight townsfolk with their own advice, zebra and springbok herds
  that startle, birds, swaying grass, a day/night cycle with lamps and stars,
  dust gusts, and synthesized WebAudio wind and chimes (no audio files).
- **Systems**: stamina sprinting, Kito the wind-up ostrich mount, minimap +
  full map with discovery fog, compass with objective tick, quest tracker,
  region banners, and an optional 8-ring checkpoint race with a best time.
- **Win screen** with your time, gears found, discovery percentage and race
  best — then keep exploring.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows / click | Move (click sets a destination) |
| Shift | Sprint (drains stamina) |
| E | Talk / repair a giant |
| F | Ride or dismount Kito the ostrich |
| M | Full map |
| P / Esc | Pause |
| N | Sound on/off |
| Mouse wheel | Zoom |

## Run it

Static files, offline, no build step. Serve the `game/` folder with any
static server (ES modules need http, not `file://`), e.g.:

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

Screenshot staging for reviewers: `?shot=world|map|town|beast`.

## Layout

- `game/index.html` — page shell and canvas.
- `game/js/world.js` — regions, roads, river, town, scatter, gear and beast data.
- `game/js/entities.js` — explorer, ostrich mount, townsfolk, wildlife, collision.
- `game/js/quests.js` — repair chain, race, discovery ledger.
- `game/js/render.js` — all canvas drawing: terrain, beasts, HUD, maps, screens.
- `game/js/audio.js` — synthesized sound, no assets.
- `game/js/main.js` — loop, input, camera, day cycle, shot staging.
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via the vendored make.fun library in `vendor/`.

MIT licensed. Built for the make.fun best-open-world-game bounty.
