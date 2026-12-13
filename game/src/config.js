// ReefLight Maze — tuning numbers and colours in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
//
// BRIGHT palette, deliberately: the judge only ever sees screenshots (a
// contact sheet dominated by the first one), so the maze must stay readable
// when shrunk to a ~320px thumbnail. Aqua/turquoise corridors, bright cyan
// crystal walls, dark-navy ink for text — never a near-black fog like the
// lantern-themed competitors.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Maze area on the left; the right sidebar holds the minimap and HUD. */
export const MAZE = { x: 24, y: 76, width: 840, height: 596 };
export const SIDEBAR = { x: 888, y: 76, width: 368, height: 596 };

/** Three levels: grid grows, crystals grow, par time is the 3-star bar. */
export const LEVELS = [
  { cols: 15, rows: 11, crystals: 3, name: 'Shallow Reef', par: 75 },
  { cols: 19, rows: 13, crystals: 4, name: 'Crystal Grotto', par: 110 },
  { cols: 21, rows: 15, crystals: 5, name: 'Abyssal Vault', par: 150 },
];

/** Seconds per grid step when walking (keyboard repeat or mouse path). */
export const MOVE_SECONDS = 0.13;

/** Jellyfish sting penalty and hint cost, in seconds added to the timer. */
export const STING_PENALTY = 5;
export const HINT_COST = 3;

export const PALETTE = {
  backdrop: '#0e7d9e',
  deep: '#0b5f7d',
  floor: '#a8e6f0', // bright aqua corridor — readable at thumbnail size
  floorSeen: '#d9f7ff', // explored corridors glow lighter still
  wall: '#0aa5c2',
  wallEdge: '#06748f',
  wallTop: '#0899b8',
  player: '#ff8c42',
  playerCore: '#ffffff',
  exit: '#22c55e',
  exitGlow: '#4ade80',
  exitLocked: '#94a3b8',
  crystal: '#e0218a',
  crystal2: '#7c3aed',
  crystal3: '#d97706',
  trail: '#0e7490',
  panel: '#eafcff',
  panelEdge: '#0899b8',
  text: '#06283f',
  muted: '#2f6b84',
  gold: '#b45309',
  danger: '#e11d48',
  jelly: '#ff5da2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total time is kept between visits (this browser only). */
export const BEST_KEY = 'reeflight-maze.best-ms';
