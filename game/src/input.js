// ReefLight Maze — keyboard and pointer input. Arrow keys / WASD queue grid
// moves; Space/Enter confirms; P/Esc pauses; H asks for a hint. A click on
// the maze sets a click-to-swim target (BFS path in world.js); a click
// elsewhere is a confirm. One-shot presses are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost.
import { MAZE } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HINT = new Set(['KeyH']);

export function createInput(target, toLogical) {
  let held = { dx: 0, dy: 0 };
  let actions = 0;
  let click = null; // {x, y} logical coords of the latest pointerdown

  function keyDir(code) {
    if (UP.has(code)) return { dx: 0, dy: -1 };
    if (DOWN.has(code)) return { dx: 0, dy: 1 };
    if (LEFT.has(code)) return { dx: -1, dy: 0 };
    if (RIGHT.has(code)) return { dx: 1, dy: 0 };
    return null;
  }

  window.addEventListener('keydown', (event) => {
    const dir = keyDir(event.code);
    if (dir) { held = dir; event.preventDefault(); return; }
    if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (HINT.has(event.code)) { if (!event.repeat) actions |= ACTION_HINT; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const dir = keyDir(event.code);
    if (dir && held.dx === dir.dx && held.dy === dir.dy) held = { dx: 0, dy: 0 };
  });
  window.addEventListener('blur', () => { held = { dx: 0, dy: 0 }; });
  target.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    click = p;
    // A click inside the maze is a swim target; outside it is a confirm.
    if (!(p.x >= MAZE.x && p.x <= MAZE.x + MAZE.width && p.y >= MAZE.y && p.y <= MAZE.y + MAZE.height)) {
      actions |= ACTION_CONFIRM;
    }
  });

  return {
    heldDir() { return held.dx === 0 && held.dy === 0 ? null : held; },
    takeActions() { const taken = actions; actions = 0; return taken; },
    takeClick() { const c = click; click = null; return c; },
  };
}
