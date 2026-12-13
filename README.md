# ReefLight Maze

A bright underwater-crystal maze game for the make.fun bounty
**“Make the best maze game”** (`best-maze-game-20261212-1200`).

Swim a glowing diver through 3 hand-tuned mazes (15×11, 19×13, 21×15).
Collect every crystal to unlock the labelled EXIT gate — the gate stays
locked until the last crystal is taken, so every level forces a real
detour. Patrolling jellyfish sting for +5 seconds, a hint trail costs
+3 seconds, and each level is timed against a par with a 3-star rating.
A large minimap fills in as you explore, and your best total time is
saved between runs.

## How to play

- **Arrows / WASD** — swim one cell at a time
- **Click a cell** — auto-swim there (BFS pathfinding)
- **H** — hint trail to the next crystal or the exit (+3s)
- **P / Esc** — pause · **Space / Enter** — confirm

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots in `screenshots/` are real renders of the game's own code
(cover: mid-run, 2 of 3 crystals, timer 01:23). The entry program is
`main.ts`; it copies `game/` + `screenshots/` to `/output` and writes
`/output/dossier.json`.

## License

MIT — see `LICENSE`.
