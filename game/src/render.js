// ReefLight Maze — drawing only: the world's state and the current screen
// in, pixels out. The 1280x720 playfield is scaled to fit the window and
// centred. Bright aqua reef theme (readable at thumbnail size): light
// corridors, cyan crystal walls, an orange diver orb, a big labelled EXIT
// gate that stays locked until every crystal is collected, pink jellyfish
// patrols, and a LARGE minimap in the sidebar that fills in as you explore.
import { FIELD, FONT, LEVELS, MAZE, PALETTE, SIDEBAR } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEVEL = 'level';
export const SCREEN_OVER = 'over';

const PANEL = { width: 560, top: 150, line: 32, bottom: 76 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function cellRect(state, x, y) {
    return {
      x: state.originX + x * state.cell,
      y: state.originY + y * state.cell,
      w: state.cell, h: state.cell,
    };
  }

  function drawMaze(state, now) {
    const { cols, rows, cell } = state;
    const grad = context.createLinearGradient(0, MAZE.y, 0, MAZE.y + MAZE.height);
    grad.addColorStop(0, '#8fe3f2');
    grad.addColorStop(1, '#c9f6ff');
    context.fillStyle = grad;
    context.fillRect(MAZE.x - 4, MAZE.y - 4, MAZE.width + 8, MAZE.height + 8);
    context.fillStyle = 'rgba(255,255,255,0.5)';
    for (const b of state.bubbles) {
      context.beginPath();
      context.arc(MAZE.x + b.x * MAZE.width, MAZE.y + b.y * MAZE.height, b.r, 0, Math.PI * 2);
      context.fill();
    }
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const r = cellRect(state, x, y);
      const seen = state.visited[y * cols + x] === 1;
      context.fillStyle = seen ? PALETTE.floorSeen : PALETTE.floor;
      context.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
    // Hint trail: dotted gold path to the next crystal / the exit.
    if (state.hintTimer > 0 && state.hintPath.length) {
      context.fillStyle = '#d97706';
      for (const step of state.hintPath) {
        const r = cellRect(state, step.x, step.y);
        context.beginPath();
        context.arc(r.x + r.w / 2, r.y + r.h / 2, Math.max(3, cell * 0.09), 0, Math.PI * 2);
        context.fill();
      }
    }
    // Mouse auto-walk path, faint.
    if (state.path.length) {
      context.fillStyle = 'rgba(14,116,144,0.45)';
      for (const step of state.path) {
        const r = cellRect(state, step.x, step.y);
        context.fillRect(r.x + r.w / 2 - 2, r.y + r.h / 2 - 2, 4, 4);
      }
    }
    // Exit gate: big, labelled, green when open, grey + padlock when locked.
    const er = cellRect(state, state.exit.x, state.exit.y);
    const open = state.crystals.every((c) => c.taken);
    const pulse = 0.6 + 0.4 * Math.sin(now / 280);
    context.save();
    context.shadowColor = open ? PALETTE.exitGlow : '#64748b';
    context.shadowBlur = open ? 20 * pulse : 4;
    context.fillStyle = open ? PALETTE.exit : PALETTE.exitLocked;
    context.beginPath();
    context.arc(er.x + er.w / 2, er.y + er.h / 2, cell * 0.34, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = '#ffffff';
    text('EXIT', er.x + er.w / 2, er.y + er.h / 2 - 2, Math.max(10, cell * 0.2), '#ffffff', 'center', '800');
    text(open ? 'OPEN' : `LOCKED ${state.crystals.filter((c) => c.taken).length}/${state.crystals.length}◆`, er.x + er.w / 2, er.y + er.h / 2 + Math.max(10, cell * 0.2), Math.max(8, cell * 0.15), open ? '#ffffff' : '#e2e8f0', 'center', '700');
    // Crystals.
    for (const c of state.crystals) {
      if (c.taken) continue;
      const r = cellRect(state, c.x, c.y);
      const cx = r.x + r.w / 2; const cy = r.y + r.h / 2;
      const bob = Math.sin(now / 300 + c.x + c.y) * 2;
      const s = cell * 0.22;
      context.save();
      context.shadowColor = c.hue; context.shadowBlur = 14;
      context.fillStyle = c.hue;
      context.beginPath();
      context.moveTo(cx, cy - s + bob);
      context.lineTo(cx + s * 0.7, cy + bob);
      context.lineTo(cx, cy + s + bob);
      context.lineTo(cx - s * 0.7, cy + bob);
      context.closePath(); context.fill();
      context.restore();
      context.fillStyle = 'rgba(255,255,255,0.9)';
      context.beginPath();
      context.arc(cx - s * 0.2, cy - s * 0.35 + bob, s * 0.16, 0, Math.PI * 2);
      context.fill();
    }
    // Jellyfish patrols.
    for (const j of state.jellies) {
      const cellPos = j.path[j.at];
      if (!cellPos) continue;
      const r = cellRect(state, cellPos.x, cellPos.y);
      const cx = r.x + r.w / 2; const cy = r.y + r.h / 2;
      const wob = Math.sin(now / 200 + j.at) * 2;
      context.save();
      context.shadowColor = PALETTE.jelly; context.shadowBlur = 12;
      context.fillStyle = PALETTE.jelly;
      context.beginPath();
      context.arc(cx, cy - cell * 0.05 + wob, cell * 0.2, Math.PI, 0);
      context.fill();
      context.fillRect(cx - cell * 0.2, cy - cell * 0.05 + wob, cell * 0.4, cell * 0.08);
      context.restore();
      context.strokeStyle = PALETTE.jelly; context.lineWidth = 2;
      for (let t = -1; t <= 1; t += 1) {
        context.beginPath();
        context.moveTo(cx + t * cell * 0.1, cy + cell * 0.03 + wob);
        context.quadraticCurveTo(cx + t * cell * 0.14, cy + cell * 0.2, cx + t * cell * 0.08, cy + cell * 0.28);
        context.stroke();
      }
    }
    // Walls: thick bright crystal edges — the maze must read at thumbnail size.
    context.lineCap = 'square';
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const w = state.walls[y * cols + x];
      const r = cellRect(state, x, y);
      context.strokeStyle = PALETTE.wallEdge;
      context.lineWidth = Math.max(3, cell * 0.11);
      context.beginPath();
      if (w & 1) { context.moveTo(r.x, r.y); context.lineTo(r.x + r.w, r.y); }
      if (w & 2) { context.moveTo(r.x + r.w, r.y); context.lineTo(r.x + r.w, r.y + r.h); }
      if (w & 4) { context.moveTo(r.x, r.y + r.h); context.lineTo(r.x + r.w, r.y + r.h); }
      if (w & 8) { context.moveTo(r.x, r.y); context.lineTo(r.x, r.y + r.h); }
      context.stroke();
    }
    context.strokeStyle = PALETTE.wallTop; context.lineWidth = 3;
    context.strokeRect(MAZE.x - 4, MAZE.y - 4, MAZE.width + 8, MAZE.height + 8);
    // Player: orange diver orb with a white glow.
    const p = state.player;
    const pr = cell * 0.3;
    context.save();
    context.shadowColor = '#ff8c42'; context.shadowBlur = 18;
    const pg = context.createRadialGradient(p.px, p.py, 1, p.px, p.py, pr);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.55, '#ff8c42');
    pg.addColorStop(1, 'rgba(255,140,66,0)');
    context.fillStyle = pg;
    context.beginPath(); context.arc(p.px, p.py, pr, 0, Math.PI * 2); context.fill();
    context.restore();
    context.fillStyle = '#06283f';
    context.beginPath(); context.arc(p.px - pr * 0.3, p.py - pr * 0.2, pr * 0.14, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(p.px + pr * 0.3, p.py - pr * 0.2, pr * 0.14, 0, Math.PI * 2); context.fill();
    // Locked-gate warning flash.
    if (state.lockedFlash > 0) {
      text('GATE LOCKED - collect all crystals first!', FIELD.width / 2, MAZE.y + MAZE.height - 16, 20, '#b91c1c', 'center', '800');
    }
    if (state.stingFlash > 0) {
      text('STUNG by a jellyfish!  +5 seconds', FIELD.width / 2, MAZE.y + 22, 20, '#be123c', 'center', '800');
    }
  }

  function drawMinimap(state) {
    const mx = SIDEBAR.x + 20; const my = SIDEBAR.y + 46;
    const mw = SIDEBAR.width - 40; const mh = 250;
    const cw = mw / state.cols; const ch = mh / state.rows;
    context.fillStyle = '#0b5f7d';
    context.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
    for (let y = 0; y < state.rows; y += 1) for (let x = 0; x < state.cols; x += 1) {
      const seen = state.visited[y * state.cols + x] === 1;
      context.fillStyle = seen ? '#a5f3fc' : 'rgba(165,243,252,0.22)';
      context.fillRect(mx + x * cw + 0.5, my + y * ch + 0.5, cw - 1, ch - 1);
    }
    for (const c of state.crystals) {
      if (c.taken) continue;
      context.fillStyle = c.hue;
      context.fillRect(mx + c.x * cw, my + c.y * ch, cw, ch);
    }
    context.fillStyle = '#22c55e';
    context.fillRect(mx + state.exit.x * cw, my + state.exit.y * ch, cw, ch);
    context.fillStyle = '#ffffff';
    context.strokeStyle = '#ff8c42'; context.lineWidth = 2;
    context.beginPath();
    context.arc(mx + (state.player.x + 0.5) * cw, my + (state.player.y + 0.5) * ch, Math.max(4, cw * 0.45), 0, Math.PI * 2);
    context.fill(); context.stroke();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 1;
    context.strokeRect(mx - 6, my - 6, mw + 12, mh + 12);
  }

  function drawSidebar(state, bestMs) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height);
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    context.strokeRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height);
    text('MINIMAP — fills as you explore', SIDEBAR.x + 20, SIDEBAR.y + 28, 15, PALETTE.muted, 'left', '700');
    drawMinimap(state);
    const y0 = SIDEBAR.y + 336;
    const taken = state.crystals.filter((c) => c.taken).length;
    const par = LEVELS[state.level - 1].par;
    text(`Level ${state.level} / 3 — ${LEVELS[state.level - 1].name}`, SIDEBAR.x + 20, y0, 19, PALETTE.text, 'left', '700');
    text(`◆ Crystals  ${taken} / ${state.crystals.length}   ${state.crystals.every((c) => c.taken) ? '— GATE OPEN!' : '— gate locked'}`, SIDEBAR.x + 20, y0 + 30, 16, taken === state.crystals.length ? '#16a34a' : PALETTE.gold, 'left', '700');
    text(`Par ${fmt(par * 1000)}  ·  ★ ${'★'.repeat(state.levelStars[state.level - 1] || 0)}${'☆'.repeat(3 - (state.levelStars[state.level - 1] || 0))}`, SIDEBAR.x + 20, y0 + 56, 16, PALETTE.text);
    text(`Score ${state.score}  ·  Best total ${bestMs ? fmt(bestMs) : '--:--'}`, SIDEBAR.x + 20, y0 + 82, 16, PALETTE.muted);
    text('HOW TO PLAY', SIDEBAR.x + 20, y0 + 118, 14, PALETTE.muted, 'left', '700');
    text('Arrows / WASD to swim. Click a cell', SIDEBAR.x + 20, y0 + 142, 15, PALETTE.text);
    text('to auto-swim there (BFS). H = hint (+3s).', SIDEBAR.x + 20, y0 + 164, 15, PALETTE.text);
    text('Jellyfish sting: +5s. P pauses.', SIDEBAR.x + 20, y0 + 186, 15, PALETTE.text);
    const pct = Math.round((state.visited.reduce((a, v) => a + v, 0) / state.visited.length) * 100);
    text(`Map explored  ${pct}%`, SIDEBAR.x + 20, SIDEBAR.y + SIDEBAR.height - 26, 16, PALETTE.trail, 'left', '700');
  }

  function drawTopbar(state, screen) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(24, 12, 1232, 52);
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    context.strokeRect(24, 12, 1232, 52);
    text('◆ REEFLIGHT MAZE', 44, 46, 24, PALETTE.text, 'left', '800');
    const elapsedMs = Math.floor(state.elapsed * 1000);
    text(`TIME ${fmt(elapsedMs)}`, 400, 46, 24, PALETTE.gold, 'left', '800');
    text(`STEPS ${state.steps}`, 620, 46, 24, PALETTE.text, 'left', '800');
    const taken = state.crystals.filter((c) => c.taken).length;
    text(`◆ ${taken}/${state.crystals.length}`, 800, 46, 24, '#e0218a', 'left', '800');
    text(`SCORE ${state.score}`, 940, 46, 24, PALETTE.text, 'left', '800');
    text(`LV ${state.level}/3`, 1120, 46, 22, PALETTE.muted, 'left', '800');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    // Centred over the maze only, so the panel never covers the sidebar.
    const x = MAZE.x + (MAZE.width - PANEL.width) / 2;
    const cx = x + PANEL.width / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(6,40,63,0.35)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.wallEdge; context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, cx, y + 78, 42, PALETTE.text, 'center', '800');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], cx, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, cx, y + height - 38, 22, PALETTE.gold, 'center', '700');
  }

  function draw(state, screen, bestMs, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'top';
    drawTopbar(state, screen);
    drawMaze(state, now || 0);
    drawSidebar(state, bestMs);
    if (screen === SCREEN_TITLE) {
      drawPanel('REEFLIGHT MAZE', [
        'Swim the bright reef maze. Collect every crystal',
        'to unlock the green EXIT gate — then escape!',
        'Arrows / WASD or click a cell to swim. H = hint (+3s).',
        'Beware the jellyfish: a sting costs +5 seconds.',
        '3 levels · timed vs par · stars · every step counted.',
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The reef will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_LEVEL) {
      const stars = state.levelStars[state.level - 1];
      drawPanel(`Level ${state.level} clear!  ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, [
        `Time ${fmt(Math.floor(state.elapsed * 1000))} · Par ${fmt(LEVELS[state.level - 1].par * 1000)} · Steps ${state.levelSteps}`,
        `Level score ${state.levelScore} · Total score ${state.score}`,
        'The next reef is bigger and deeper.',
      ], 'Press Space or click for the next level');
    } else if (screen === SCREEN_OVER) {
      const total = state.totalElapsed + state.elapsed;
      drawPanel('◆ YOU ESCAPED THE REEF ◆', [
        `Total time ${fmt(Math.floor(total * 1000))} · Total steps ${state.steps}`,
        `Score ${state.score} · Stars ${'★'.repeat(state.stars)}${'☆'.repeat(9 - state.stars)}`,
        `Best total ${bestMs ? fmt(bestMs) : '--:--'} — all three reefs cleared!`,
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      return {
        x: ((clientX - rect.left) * dpr - view.x) / view.scale,
        y: ((clientY - rect.top) * dpr - view.y) / view.scale,
      };
    },
  };
}
