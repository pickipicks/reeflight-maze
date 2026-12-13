// ReefLight Maze — the maze rules and state, with no drawing and no
// browser in it. A recursive-backtracker maze, grid movement with smooth
// pixel animation, crystals that UNLOCK the exit gate (the gate stays shut
// until every crystal is collected, so the route must detour), patrolling
// jellyfish that sting for +5s, a hint trail that costs +3s, a timer vs par,
// a step counter and a score with 3-star ratings across three levels.
// step() advances one fixed step and returns what happened as bit flags.
import { HINT_COST, LEVELS, MAZE, MOVE_SECONDS, STING_PENALTY } from './config.js';

export const EVENT_CRYSTAL = 1;
export const EVENT_LEVEL = 2;
export const EVENT_WIN = 4;
export const EVENT_STARTED = 8;
export const EVENT_STING = 16;
export const EVENT_HINT = 32;
export const EVENT_LOCKED = 64;

const DIRS = [
  { dx: 0, dy: -1, wall: 0, opp: 2 }, // north
  { dx: 1, dy: 0, wall: 1, opp: 3 }, // east
  { dx: 0, dy: 1, wall: 2, opp: 0 }, // south
  { dx: -1, dy: 0, wall: 3, opp: 1 }, // west
];

function cellIndex(x, y, cols) { return y * cols + x; }

/** Breadth-first path from (sx,sy) to (tx,ty); returns array of {x,y} steps. */
export function findPath(state, sx, sy, tx, ty) {
  const { cols, rows, walls } = state;
  const prev = new Int32Array(cols * rows).fill(-1);
  const queue = [cellIndex(sx, sy, cols)];
  prev[cellIndex(sx, sy, cols)] = cellIndex(sx, sy, cols);
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const cx = cur % cols; const cy = Math.floor(cur / cols);
    if (cx === tx && cy === ty) break;
    for (const d of DIRS) {
      if (walls[cur] & (1 << d.wall)) continue;
      const nx = cx + d.dx; const ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = cellIndex(nx, ny, cols);
      if (prev[ni] !== -1) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = cellIndex(tx, ty, cols);
  if (prev[target] === -1) return [];
  const path = [];
  let cur = target;
  while (cur !== cellIndex(sx, sy, cols)) {
    path.push({ x: cur % cols, y: Math.floor(cur / cols) });
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

export function createWorld(random) {
  const state = {
    level: 1, cols: 0, rows: 0, cell: 40, originX: MAZE.x, originY: MAZE.y,
    walls: new Uint8Array(0), visited: new Uint8Array(0),
    player: { x: 0, y: 0, px: 0, py: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, anim: 1 },
    exit: { x: 0, y: 0 },
    crystals: [], // {x, y, taken, hue}
    jellies: [], // {path:[{x,y}], at, dir, timer}
    steps: 0, levelSteps: 0, elapsed: 0, totalElapsed: 0,
    score: 0, levelScore: 0, stars: 0, levelStars: [0, 0, 0],
    penalty: 0, // seconds added by stings/hints, shown in HUD
    started: false, levelWon: false, won: false, winFlash: 0,
    lockedFlash: 0, stingFlash: 0,
    queue: [], // pending {dx,dy} key moves
    path: [], // mouse auto-walk path
    hintPath: [], hintTimer: 0,
    moveTimer: 0, bubbles: [],
  };

  function cellCenterX(x) { return state.originX + (x + 0.5) * state.cell; }
  function cellCenterY(y) { return state.originY + (y + 0.5) * state.cell; }

  function generate(levelIndex) {
    const def = LEVELS[levelIndex];
    const cols = def.cols; const rows = def.rows;
    const cell = Math.min(MAZE.width / cols, MAZE.height / rows);
    state.cols = cols; state.rows = rows; state.cell = cell;
    state.originX = MAZE.x + (MAZE.width - cols * cell) / 2;
    state.originY = MAZE.y + (MAZE.height - rows * cell) / 2;
    state.walls = new Uint8Array(cols * rows).fill(15);
    state.visited = new Uint8Array(cols * rows);
    const seen = new Uint8Array(cols * rows);
    const stack = [{ x: 0, y: 0 }];
    seen[0] = 1;
    while (stack.length) {
      const cur = stack[stack.length - 1];
      const options = [];
      for (const d of DIRS) {
        const nx = cur.x + d.dx; const ny = cur.y + d.dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (seen[cellIndex(nx, ny, cols)]) continue;
        options.push(d);
      }
      if (!options.length) { stack.pop(); continue; }
      const d = options[Math.floor(random() * options.length)];
      const ci = cellIndex(cur.x, cur.y, cols);
      const ni = cellIndex(cur.x + d.dx, cur.y + d.dy, cols);
      state.walls[ci] &= ~(1 << d.wall);
      state.walls[ni] &= ~(1 << d.opp);
      seen[ni] = 1;
      stack.push({ x: cur.x + d.dx, y: cur.y + d.dy });
    }
    const loops = Math.floor(cols * rows * 0.06);
    for (let i = 0; i < loops; i += 1) {
      const x = Math.floor(random() * cols); const y = Math.floor(random() * rows);
      const d = DIRS[Math.floor(random() * DIRS.length)];
      const nx = x + d.dx; const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      state.walls[cellIndex(x, y, cols)] &= ~(1 << d.wall);
      state.walls[cellIndex(nx, ny, cols)] &= ~(1 << d.opp);
    }
    state.player = { x: 0, y: 0, px: cellCenterX(0), py: cellCenterY(0), fromX: 0, fromY: 0, toX: 0, toY: 0, anim: 1 };
    state.exit = { x: cols - 1, y: rows - 1 };
    state.visited[0] = 1;
    const dist = findPath(state, 0, 0, cols - 1, rows - 1).length;
    const candidates = [];
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      if ((x === 0 && y === 0) || (x === cols - 1 && y === rows - 1)) continue;
      const d0 = findPath(state, 0, 0, x, y).length;
      if (d0 >= Math.floor(dist * 0.35)) candidates.push({ x, y, d: d0 });
    }
    candidates.sort((a, b) => b.d - a.d);
    state.crystals = [];
    const hues = ['#e0218a', '#7c3aed', '#d97706', '#0899b8', '#16a34a'];
    for (let i = 0; i < def.crystals && candidates.length; i += 1) {
      const pick = candidates.splice(Math.floor(random() * Math.min(6, candidates.length)), 1)[0];
      state.crystals.push({ x: pick.x, y: pick.y, taken: false, hue: hues[i % hues.length] });
    }
    // Jellyfish patrols: each swims a BFS route between two far cells and back.
    state.jellies = [];
    const jellyCount = levelIndex === 0 ? 1 : 2;
    for (let j = 0; j < jellyCount; j += 1) {
      const ax = Math.floor(random() * cols); const ay = Math.floor(random() * rows);
      const bx = Math.floor(random() * cols); const by = Math.floor(random() * rows);
      const route = findPath(state, ax, ay, bx, by);
      if (route.length > 6) {
        state.jellies.push({ path: [{ x: ax, y: ay }, ...route], at: 0, dir: 1, timer: 0.4 + j * 0.2 });
      }
    }
    state.levelSteps = 0; state.levelWon = false; state.queue = []; state.path = [];
    state.hintPath = []; state.hintTimer = 0; state.moveTimer = 0; state.winFlash = 0;
    state.levelScore = 0;
    state.player.px = cellCenterX(0); state.player.py = cellCenterY(0);
  }

  function reset() {
    state.level = 1; state.steps = 0; state.elapsed = 0; state.totalElapsed = 0;
    state.score = 0; state.stars = 0; state.levelStars = [0, 0, 0]; state.penalty = 0;
    state.started = false; state.won = false;
    state.bubbles = [];
    for (let i = 0; i < 26; i += 1) {
      state.bubbles.push({ x: random(), y: random(), r: 1 + random() * 3, s: 0.02 + random() * 0.05 });
    }
    generate(0);
  }

  function canGo(x, y, dx, dy) {
    const d = DIRS.find((v) => v.dx === dx && v.dy === dy);
    if (!d) return false;
    return (state.walls[cellIndex(x, y, state.cols)] & (1 << d.wall)) === 0;
  }

  function tryStep(dx, dy) {
    const p = state.player;
    if (p.anim < 1) return false;
    if (!canGo(p.x, p.y, dx, dy)) return false;
    p.fromX = p.x; p.fromY = p.y;
    p.x += dx; p.y += dy;
    p.toX = p.x; p.toY = p.y;
    p.anim = 0;
    state.steps += 1; state.levelSteps += 1;
    state.visited[cellIndex(p.x, p.y, state.cols)] = 1;
    return true;
  }

  function queueMove(dx, dy) {
    if (state.queue.length < 4) state.queue.push({ dx, dy });
  }

  /** Set the single next move, discarding any stale queued direction.
   *  Queued moves go stale as soon as the player steps (a direction that
   *  was correct a cell ago can walk the player backwards), so autopilot
   *  and held-key steering both go through here instead of queueMove. */
  function setMove(dx, dy) {
    state.queue.length = 0;
    state.queue.push({ dx, dy });
  }

  function clickCell(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return;
    const p = state.player;
    const path = findPath(state, p.x, p.y, cx, cy);
    if (path.length) state.path = path;
  }

  /** Hint: show the BFS trail to the nearest uncollected crystal (or the
   *  exit once all are collected). Costs +3s on the timer. */
  function useHint() {
    if (state.won || state.levelWon || state.hintTimer > 0) return 0;
    const p = state.player;
    let target = null; let best = Infinity;
    for (const c of state.crystals) {
      if (c.taken) continue;
      const path = findPath(state, p.x, p.y, c.x, c.y);
      if (path.length && path.length < best) { best = path.length; target = path; }
    }
    if (!target) target = findPath(state, p.x, p.y, state.exit.x, state.exit.y);
    if (!target.length) return 0;
    state.hintPath = target;
    state.hintTimer = 5;
    state.elapsed += HINT_COST;
    state.penalty += HINT_COST;
    return EVENT_HINT;
  }

  function crystalsTaken() { return state.crystals.filter((c) => c.taken).length; }
  function gateOpen() { return crystalsTaken() >= state.crystals.length; }

  function starsForLevel(levelIndex, elapsed) {
    const par = LEVELS[levelIndex].par;
    if (elapsed <= par) return 3;
    if (elapsed <= par * 1.5) return 2;
    return 1;
  }

  function collectAndExit() {
    let events = 0;
    const p = state.player;
    for (const c of state.crystals) {
      if (!c.taken && c.x === p.x && c.y === p.y) {
        c.taken = true;
        state.score += 100; state.levelScore += 100;
        events |= EVENT_CRYSTAL;
      }
    }
    if (p.x === state.exit.x && p.y === state.exit.y) {
      if (!gateOpen()) {
        state.lockedFlash = 1;
        events |= EVENT_LOCKED;
        return events;
      }
      state.levelWon = true;
      state.winFlash = 1;
      const stars = starsForLevel(state.level - 1, state.elapsed);
      state.levelStars[state.level - 1] = stars;
      state.stars += stars;
      const timeBonus = Math.max(0, Math.round((LEVELS[state.level - 1].par * 1.5 - state.elapsed) * 2));
      state.score += timeBonus; state.levelScore += timeBonus;
      if (state.level >= LEVELS.length) { state.won = true; events |= EVENT_WIN; }
      else events |= EVENT_LEVEL;
    }
    return events;
  }

  function nextLevel() {
    state.totalElapsed += state.elapsed;
    state.level += 1;
    state.elapsed = 0;
    generate(state.level - 1);
  }

  function step(dt) {
    let events = 0;
    if (state.lockedFlash > 0) state.lockedFlash = Math.max(0, state.lockedFlash - dt);
    if (state.stingFlash > 0) state.stingFlash = Math.max(0, state.stingFlash - dt);
    if (state.hintTimer > 0) state.hintTimer = Math.max(0, state.hintTimer - dt);
    if (state.won || state.levelWon) { state.winFlash = Math.max(0, state.winFlash - dt * 0.6); return 0; }
    if (state.started) state.elapsed += dt;
    for (const b of state.bubbles) { b.y -= b.s * dt; if (b.y < 0) { b.y = 1; b.x = random(); } }
    // Jellyfish patrols swim their route and back.
    for (const j of state.jellies) {
      j.timer -= dt;
      if (j.timer <= 0) {
        j.timer = 0.45;
        j.at += j.dir;
        if (j.at >= j.path.length - 1) { j.at = j.path.length - 1; j.dir = -1; }
        else if (j.at <= 0) { j.at = 0; j.dir = 1; }
      }
    }
    const p = state.player;
    // Sting check: sharing a cell with a jellyfish costs +5s.
    if (p.anim >= 1 && state.stingFlash <= 0) {
      for (const j of state.jellies) {
        const cell = j.path[j.at];
        if (cell && cell.x === p.x && cell.y === p.y) {
          state.elapsed += STING_PENALTY;
          state.penalty += STING_PENALTY;
          state.stingFlash = 1;
          events |= EVENT_STING;
          break;
        }
      }
    }
    if (p.anim < 1) {
      p.anim = Math.min(1, p.anim + dt / MOVE_SECONDS);
      const t = p.anim * p.anim * (3 - 2 * p.anim);
      p.px = cellCenterX(p.fromX) + (cellCenterX(p.toX) - cellCenterX(p.fromX)) * t;
      p.py = cellCenterY(p.fromY) + (cellCenterY(p.toY) - cellCenterY(p.fromY)) * t;
      if (p.anim >= 1) {
        p.px = cellCenterX(p.toX); p.py = cellCenterY(p.toY);
        events |= collectAndExit();
      }
      return events;
    }
    state.moveTimer -= dt;
    if (state.moveTimer > 0) return events;
    let moved = false;
    if (state.path.length) {
      const next = state.path[0];
      const dx = Math.sign(next.x - p.x); const dy = Math.sign(next.y - p.y);
      if (tryStep(dx, dy)) { state.path.shift(); moved = true; if (!state.started) { state.started = true; events |= EVENT_STARTED; } }
      else state.path = [];
    } else if (state.queue.length) {
      const m = state.queue.shift();
      if (tryStep(m.dx, m.dy)) { moved = true; if (!state.started) { state.started = true; events |= EVENT_STARTED; } }
    }
    if (moved) state.moveTimer = MOVE_SECONDS * 0.55;
    return events;
  }

  reset();
  return {
    state, reset, step, queueMove, setMove, clickCell, nextLevel, useHint, gateOpen, crystalsTaken, starsForLevel,
    cellCenterX, cellCenterY,
    formatTime(ms) {
      const s = Math.floor(ms / 1000);
      const m = Math.floor(s / 60);
      return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    },
  };
}
