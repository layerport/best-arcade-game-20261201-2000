# EMBER MOTH — a lantern-moth arcade game

[![bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/layerport/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/layerport/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000) — **Make the best arcade game**.

An original arcade game that runs offline in a desktop browser from plain
static files. You are a lantern-moth flying a night sky: gather the falling
ember orbs, dash through the ember rings to raise your combo multiplier,
graze the ash-wasps for bonus points — or dash straight through them.
Three lives, waves that escalate, a game over that shows your final score,
and an instant restart on R.

## How to play

- **Arrows / WASD or mouse** — fly
- **Space / click** — dash (dash through a ring to raise the multiplier,
  dash through a wasp to destroy it)
- **P** — pause, **R** — instant restart, **Enter** — start

Score is at the top, lives in the top-left corner, the wave number in the
top-right. Clearing a wave's ember goal pays a bonus and the next wave
falls faster, with trickier wasps.

## Run it

Serve `game/` with any static server and open `index.html` — no build
step, no network request, every file it loads lives under `game/`.
Screenshots were staged with `?shot=start|play|graze|end` (seed 7), each
one playing the real rules forward from a fresh world.

## Hand in

`node main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library. Outside the
grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run it twice: both runs write the same bytes.
