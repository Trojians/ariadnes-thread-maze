// The game world: one maze run. Holds the grid, the explorer, the star
// shards, the gate, the golden thread, the explored (mapped) tiles and the
// run's timer and step count. Pure simulation — rendering lives elsewhere,
// so the screenshot scenes can play the real rules forward headlessly.

import { DIFFICULTIES, LEVELS, PLAYER_RADIUS, SPRINT_SPEED, WALK_SPEED } from './config.js';
import { farthestTile, findPath, generateMaze, makeRng } from './maze.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';

export function createRun({ levelIndex = 0, difficultyIndex = 1, seed = 1 } = {}) {
  const level = LEVELS[levelIndex];
  const difficulty = DIFFICULTIES[difficultyIndex];
  const w = level.w + difficulty.size;
  const h = level.h + Math.round(difficulty.size * 0.75) - (difficulty.size % 2 === 0 ? 0 : 1);
  const rng = makeRng(seed * 7919 + levelIndex * 104729 + difficultyIndex * 1299709);
  const grid = generateMaze(w, h, rng);
  const start = [1, 1];
  const { tile: gate, dist } = farthestTile(grid, w, h, start[0], start[1]);

  // Scatter the star shards: far from the start, far from each other,
  // never on the gate. Dead ends are preferred — worth the detour.
  const candidates = [];
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (grid[y * w + x] !== 0 || dist[y * w + x] < 8) continue;
      if (x === gate[0] && y === gate[1]) continue;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (grid[(y + dy) * w + (x + dx)] === 0) open += 1;
      }
      candidates.push({ x, y, d: dist[y * w + x], deadEnd: open === 1, jitter: rng() });
    }
  }
  candidates.sort((a, b) => (b.deadEnd - a.deadEnd) || (b.d + b.jitter * 14) - (a.d + a.jitter * 14));
  const shards = [];
  for (const c of candidates) {
    if (shards.length >= level.shards) break;
    if (shards.some((s) => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) < Math.min(w, h) * 0.55)) continue;
    shards.push({ x: c.x, y: c.y, taken: false, phase: rng() * Math.PI * 2 });
  }
  while (shards.length < level.shards && candidates.length) {
    const c = candidates.shift();
    if (!shards.some((s) => s.x === c.x && s.y === c.y)) {
      shards.push({ x: c.x, y: c.y, taken: false, phase: rng() * Math.PI * 2 });
    }
  }

  const run = {
    screen: SCREEN_PLAY,
    levelIndex, difficultyIndex, seed,
    level, difficulty, w, h, grid,
    start, gate,
    gateOpen: false,
    shards,
    shardsTaken: 0,
    player: { x: start[0] + 0.5, y: start[1] + 0.5, vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false },
    path: [],            // click-to-walk tile path still to follow
    thread: [[start[0] + 0.5, start[1] + 0.5]],  // Ariadne's golden thread
    explored: new Uint8Array(w * h),
    exploredCount: 0,
    floorCount: grid.reduce((n, v) => n + (v === 0 ? 1 : 0), 0),
    time: 0,
    steps: 0,
    lastTile: `${start[0]},${start[1]}`,
    hintsUsed: 0,
    hintPath: [],
    hintUntil: 0,
    particles: [],
    message: '',
    messageUntil: 0,
    events: [],          // drained by main.js for sound
    finishedAt: 0,
    decorSeed: seed * 31 + levelIndex,
  };
  revealAround(run);
  return run;
}

export function tileAt(run, x, y) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= run.w || ty >= run.h) return 1;
  return run.grid[ty * run.w + tx];
}

function revealAround(run) {
  const r = run.difficulty.reveal;
  const px = run.player.x;
  const py = run.player.y;
  const x0 = Math.max(0, Math.floor(px - r - 1));
  const x1 = Math.min(run.w - 1, Math.ceil(px + r + 1));
  const y0 = Math.max(0, Math.floor(py - r - 1));
  const y1 = Math.min(run.h - 1, Math.ceil(py + r + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py);
      if (d > r) continue;
      const i = y * run.w + x;
      if (!run.explored[i]) {
        run.explored[i] = 1;
        if (run.grid[i] === 0) run.exploredCount += 1;
      }
    }
  }
}

export function exploredPercent(run) {
  return Math.min(100, Math.round((run.exploredCount / Math.max(1, run.floorCount)) * 100));
}

/** Ask the thread for guidance: glow the route to the next goal, +5 seconds. */
export function useHint(run) {
  if (run.screen !== SCREEN_PLAY) return false;
  const target = run.gateOpen
    ? run.gate
    : (run.shards.find((s) => !s.taken) ? [run.shards.find((s) => !s.taken).x, run.shards.find((s) => !s.taken).y] : run.gate);
  const path = findPath(run.grid, run.w, run.h,
    Math.floor(run.player.x), Math.floor(run.player.y), target[0], target[1]);
  if (!path.length) return false;
  run.hintPath = path;
  run.hintUntil = run.time + 4;
  run.hintsUsed += 1;
  run.time += 5;
  run.message = 'The thread glows toward your goal  (+5s)';
  run.messageUntil = run.time + 2.6;
  run.events.push('hint');
  return true;
}

/** Click-to-walk: pathfind to a floor tile and follow it. */
export function walkTo(run, tx, ty) {
  if (tileAt(run, tx + 0.5, ty + 0.5) === 1) return false;
  const path = findPath(run.grid, run.w, run.h,
    Math.floor(run.player.x), Math.floor(run.player.y), tx, ty);
  if (path.length < 2) return false;
  run.path = path.slice(1);
  return true;
}

function collides(run, x, y) {
  const r = PLAYER_RADIUS;
  return tileAt(run, x - r, y - r) === 1 || tileAt(run, x + r, y - r) === 1
    || tileAt(run, x - r, y + r) === 1 || tileAt(run, x + r, y + r) === 1;
}

function burst(run, x, y, colour, n = 22, speed = 2.4) {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const v = speed * (0.4 + Math.random() * 0.8);
    run.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
      life: 0.9 + Math.random() * 0.6, age: 0, colour, size: 0.05 + Math.random() * 0.07,
    });
  }
}

/**
 * Advance the run. input: {x, y} desired direction (-1..1), sprint boolean.
 * Keyboard input cancels any click-to-walk path.
 */
export function stepRun(run, input, dt) {
  // Particles always drift, even on the win screen.
  for (const p of run.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.2 * dt;
    p.vx *= 0.98;
  }
  run.particles = run.particles.filter((p) => p.age < p.life);
  if (run.screen !== SCREEN_PLAY) return;

  run.time += dt;
  let dx = input.x;
  let dy = input.y;
  if (dx !== 0 || dy !== 0) {
    run.path = [];
  } else if (run.path.length) {
    const [tx, ty] = run.path[0];
    const gx = tx + 0.5 - run.player.x;
    const gy = ty + 0.5 - run.player.y;
    const d = Math.hypot(gx, gy);
    if (d < 0.08) {
      run.path.shift();
    } else {
      dx = gx / d;
      dy = gy / d;
    }
  }

  const len = Math.hypot(dx, dy);
  const speed = input.sprint ? SPRINT_SPEED : WALK_SPEED;
  run.player.moving = len > 0.01;
  if (run.player.moving) {
    dx = (dx / len) * speed * dt;
    dy = (dy / len) * speed * dt;
    const beforeX = run.player.x;
    const beforeY = run.player.y;
    if (!collides(run, run.player.x + dx, run.player.y)) run.player.x += dx;
    if (!collides(run, run.player.x, run.player.y + dy)) run.player.y += dy;
    const moved = Math.hypot(run.player.x - beforeX, run.player.y - beforeY);
    if (moved < Math.hypot(dx, dy) * 0.25 && Math.hypot(dx, dy) > 0.001) {
      if (!run.bumpAt || run.time - run.bumpAt > 0.35) {
        run.bumpAt = run.time;
        run.events.push('bump');
      }
    }
    if (dx !== 0) run.player.facing = dx > 0 ? 1 : -1;
    run.player.walkPhase += moved * 5.2;
    if (moved > 0) {
      const last = run.thread[run.thread.length - 1];
      if (Math.hypot(run.player.x - last[0], run.player.y - last[1]) > 0.16) {
        run.thread.push([run.player.x, run.player.y]);
        if (run.thread.length > 4000) run.thread.shift();
      }
    }
  }

  const tileKey = `${Math.floor(run.player.x)},${Math.floor(run.player.y)}`;
  if (tileKey !== run.lastTile) {
    run.lastTile = tileKey;
    run.steps += 1;
    run.events.push('step');
    revealAround(run);
  }

  // Star shards.
  for (const shard of run.shards) {
    if (shard.taken) continue;
    if (Math.hypot(run.player.x - (shard.x + 0.5), run.player.y - (shard.y + 0.5)) < 0.55) {
      shard.taken = true;
      run.shardsTaken += 1;
      burst(run, shard.x + 0.5, shard.y + 0.5, '#ffe9a3', 26, 2.8);
      run.events.push('shard');
      if (run.shardsTaken >= run.shards.length && !run.gateOpen) {
        run.gateOpen = true;
        burst(run, run.gate[0] + 0.5, run.gate[1] + 0.5, '#ffd166', 42, 3.4);
        run.message = 'Every shard gathered — the gate is OPEN!';
        run.messageUntil = run.time + 3.4;
        run.events.push('unlock');
      } else {
        run.message = `Star shard ${run.shardsTaken} of ${run.shards.length}`;
        run.messageUntil = run.time + 2.2;
      }
    }
  }

  // The gate.
  const gateDist = Math.hypot(run.player.x - (run.gate[0] + 0.5), run.player.y - (run.gate[1] + 0.5));
  if (gateDist < 0.6) {
    if (run.gateOpen) {
      run.screen = SCREEN_WIN;
      run.finishedAt = run.time;
      burst(run, run.player.x, run.player.y, '#ffd166', 60, 4);
      burst(run, run.gate[0] + 0.5, run.gate[1] + 0.5, '#7ee0d2', 40, 3);
      run.events.push('win');
    } else if (!run.lockedAt || run.time - run.lockedAt > 2.5) {
      run.lockedAt = run.time;
      const left = run.shards.length - run.shardsTaken;
      run.message = `The gate is sealed — ${left} star shard${left === 1 ? '' : 's'} still hidden`;
      run.messageUntil = run.time + 2.6;
      run.events.push('locked');
    }
  }
}

/** Star rating for a finished run: par time, exploration and hints. */
export function starRating(run) {
  let stars = 1;
  if (run.finishedAt <= run.level.par * 1.6) stars += 1;
  if (run.finishedAt <= run.level.par && run.hintsUsed === 0) stars += 1;
  return stars;
}
