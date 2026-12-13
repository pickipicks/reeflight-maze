# ReefLight Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/pickipicks/reeflight-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/pickipicks/reeflight-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Node](https://img.shields.io/badge/Node-22%2B-339933)
![No build step](https://img.shields.io/badge/build-none-brightgreen)

A bright underwater-crystal maze game, built for the make.fun bounty
**“Make the best maze game”** — [https://make.fun/bounty/best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200).

Swim a glowing diver through three hand-tuned mazes. Collect every crystal
to unlock the labelled EXIT gate — the gate stays locked until the last
crystal is taken, so every level forces a real detour. Patrolling
jellyfish sting for +5 seconds, a hint trail costs +3 seconds, and each
level is timed against a par with a 3-star rating. A large minimap fills
in as you explore, and your best total is saved between runs.

![ReefLight Maze — mid-run, 2 of 3 crystals, timer 01:23](screenshots/1-start.jpg)

## How to play

| Input | Action |
|---|---|
| **Arrows / WASD** | Swim one cell at a time |
| **Click a cell** | Auto-swim there (BFS pathfinding) |
| **H** | Hint trail to the next crystal or the exit (+3s) |
| **P / Esc** | Pause |
| **Space / Enter** | Confirm |

## Levels

| Level | Maze | Crystals | Par |
|---|---|---|---|
| 1 — Shallow Reef | 15 × 11 | 3 | 01:15 |
| 2 — Crystal Grotto | 19 × 13 | 4 | 01:50 |
| 3 — Abyssal Vault | 21 × 15 | 5 | 02:30 |

Every run is timed and step-counted, with a score (100 per crystal plus
a time bonus) and a 3-star rating per level.

## Screenshots

Real renders of the game's own code — no mock-ups.

| | |
|---|---|
| ![Mid-run](screenshots/1-start.jpg) | ![Early run](screenshots/2-play.jpg) |
| ![Gate open, 3/3 crystals](screenshots/3-exit.jpg) | ![Level 1 clear, ★★★](screenshots/4-end.jpg) |

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

## Project layout

```text
.
├── main.ts          # entry program: copies game/ + screenshots/ and writes dossier.json
├── game/            # the playable game (index.html + src/*.js, static, offline)
├── screenshots/     # 4 real renders of the game
├── serve.ts         # local dev server
└── vendor/          # make.fun kit library (unchanged)
```

## License

MIT — see `LICENSE`.
