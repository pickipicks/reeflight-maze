// ReefLight Maze — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, paused, level-clear and game-over (win).
// Keyboard: arrows/WASD swim, click a maze cell to auto-swim (BFS), H hint
// (+3s), P pause, Space/click start and advance.
// Sound: tiny WebAudio blips, synthesized — no audio files, no network.
//
// ?seed=N fixes the maze. ?shot=start|midrun|play|near-exit|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, MAZE, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_CRYSTAL, EVENT_HINT, EVENT_LEVEL, EVENT_LOCKED,
  EVENT_STARTED, EVENT_STING, EVENT_WIN,
} from './world.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_PAUSE, createInput } from './input.js';
import {
  createRenderer, SCREEN_LEVEL, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Tiny synthesized sound effects (WebAudio, created on first gesture). */
let audio = null;
function beep(freq, dur, type, gain) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(g); g.connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
function soundFor(events) {
  if (events & EVENT_CRYSTAL) { beep(880, 0.12, 'sine', 0.1); setTimeout(() => beep(1320, 0.15, 'sine', 0.08), 90); }
  if (events & EVENT_STING) beep(160, 0.25, 'sawtooth', 0.08);
  if (events & EVENT_HINT) beep(660, 0.1, 'triangle', 0.07);
  if (events & EVENT_LEVEL) { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'sine', 0.09), i * 110)); }
  if (events & EVENT_WIN) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'sine', 0.09), i * 130)); }
}

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage can be off */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Collect all crystals, then reach the EXIT gate.');
  }

  function levelClear() {
    screen = SCREEN_LEVEL;
    announce(`Level ${world.state.level} clear.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const totalMs = Math.floor((world.state.totalElapsed + world.state.elapsed) * 1000);
    if (best === 0 || totalMs < best) { best = totalMs; saveBest(best); }
    announce(`You escaped the reef. Total time ${totalMs} ms. Score ${world.state.score}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) {
      const events = world.useHint();
      if (events & EVENT_HINT) announce('Hint shown. +3 seconds.');
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_LEVEL) {
      world.nextLevel();
      screen = SCREEN_PLAY;
      announce(`Level ${world.state.level}.`);
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED; announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY; announce('Playing.');
    }
  }

  function handleClick() {
    const c = input.takeClick();
    if (!c || screen !== SCREEN_PLAY) return;
    const cellX = Math.floor((c.x - world.state.originX) / world.state.cell);
    const cellY = Math.floor((c.y - world.state.originY) / world.state.cell);
    if (cellX >= 0 && cellY >= 0 && cellX < world.state.cols && cellY < world.state.rows) {
      world.clickCell(cellX, cellY);
    }
  }

  function step() {
    handleClick();
    const held = input.heldDir();
    if (held) world.setMove(held.dx, held.dy);
    const events = world.step(STEP);
    soundFor(events);
    if (events & EVENT_WIN) endGame();
    else if (events & EVENT_LEVEL) levelClear();
    else if (events & EVENT_LOCKED) announce('Gate locked — collect all crystals first.');
    else if (events & EVENT_STING) announce('Stung by a jellyfish. +5 seconds.');
    else if (events & EVENT_STARTED) announce('Timer started.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('ReefLight Maze. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
