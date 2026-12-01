# ember-hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dazhisun17-oss/ember-hollow/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dazhisun17-oss/ember-hollow/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A small original top-down 2D survival game, written in plain JavaScript with no libraries and no network requests. You are a wanderer with a lantern, stranded in a forest clearing. Gather wood, stone, berries and fibre by day, build a campfire and spike traps, and keep the wolves at bay through the night. Survive all three nights to see the dawn.

## How to play

- **WASD / arrow keys** — move
- **Mouse click or E** — gather the nearest tree, rock, berry bush or grass (hold to finish the ring); with nothing nearby, swing the hatchet
- **Space** — swing the hatchet (drives wolves off)
- **Q** — eat a berry (+hunger)
- **1** — build a campfire (3 wood + 2 stone): light, warmth, wolves keep away
- **2** — build a spike trap (2 wood): hurts wolves that step on it
- **R** — restart after game over or victory

Watch your health and hunger bars. Hunger drains over time; at zero, your health drains instead. Standing near a lit campfire slowly restores health.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

To play directly, serve `game/` with any static server and open `game/index.html` in desktop Chrome, for example:

```sh
npx serve game
```

Screenshot presets (deterministic, `seed=1`):

- `?shot=start` — title screen, first morning
- `?shot=play` — mid-gather on day one
- `?shot=night` — night one, campfire lit, wolves at the edge of the light
- `?shot=end` — game over after a night gone wrong

## License

MIT — see `LICENSE`.

---

Entered on [make.fun](https://make.fun/?ref=qmzrxbch&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards
