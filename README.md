# LANTERN GP: DRIFT-FORGED — 6 Tracks, 12 Racers, 9 Power-Ups

[![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=badge&utm_medium=readme)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Masrukhan25/lantern-gp-drift-forged/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=badge&utm_medium=readme)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Masrukhan25/lantern-gp-drift-forged/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=badge&utm_medium=readme)

A lantern-city kart racer for the browser. Twelve karts, three laps, and one
novel mechanic: **drift fills the forge-meter**. Release the drift for boost —
and if the meter is full, whatever power-up you are holding is hammered into
its **forged** form: twin lantern rockets, a storm bolt that chains to three
rivals, a golden aegis, an oil carpet, dragon flame.

## The game

- **6 circuits** — Night Market Loop, Harbour Lantern Pier, Temple Hill Climb,
  Ember Mine Tunnel, Dawn Paddy Terraces and the Floating City Final, each
  with its own palette, decor and named shortcut.
- **12 racers** with distinct paint, helmets and name plates; fair rubber-band
  AI that brakes for curvature and drifts the fast corners.
- **9 power-ups** from item boxes, weighted for comebacks: leaders roll
  defence, tail-enders roll the storm. Every item has a forged form.
- **Coins** arc through corners and feed a mini-boost; a magnet vacuums them.
- Dense HUD: big position counter, live standings, pinned minimap with the
  whole field, forge-meter with tier ticks, item slot, speedometer and a
  labelled race log. Podium results with final classification and race card.
- Procedural canvas art — wooden boardwalk ribbon, volumetric lantern light,
  shaded karts — and a WebAudio synth engine. No assets, no network.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | drive |
| SHIFT (hold, steering) | drift — fills the forge-meter |
| SPACE / click | fire item |
| 1–6 (title screen) | pick track |
| ENTER | race / next track |
| R | rematch |
| M | mute |

## Run it

Static files under `game/` — open `game/index.html` in desktop Chrome, or
serve the folder with any static HTTP server. `main.ts` (Node 22, standard
library only) hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun library.

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original names, art and music — no commercial game was copied.
