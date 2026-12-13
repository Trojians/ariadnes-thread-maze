// Ariadne's Thread — entry point. Wires keyboard and mouse to the world,
// runs the fixed-step simulation, drains sound events, and handles the
// title / pause / win flow across the three mazes.

import { STEP, VIEW_H, VIEW_W } from './config.js';
import {
  SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
  createRun, stepRun, useHint, walkTo,
} from './world.js';
import { boardGeom, drawGame, pauseButtons, titleButtons, winButton } from './render.js';
import { ensureAudio, isMuted, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed')) || 7;

let ui = { difficultyIndex: 1, muted: false, totalTime: 0 };
let run;
let shotMode = false;

if (shotName) {
  const staged = stageShot(shotName, seedParam);
  run = staged.run;
  ui = staged.ui;
  shotMode = true;
} else {
  run = createRun({ levelIndex: 0, difficultyIndex: ui.difficultyIndex, seed: seedParam });
  run.screen = SCREEN_TITLE;
}

const keys = new Set();
let shardPitch = 0;

function announce(message) {
  status.textContent = message;
}

function startLevel(levelIndex) {
  run = createRun({
    levelIndex,
    difficultyIndex: ui.difficultyIndex,
    seed: seedParam + levelIndex * 17 + Math.floor(Math.random() * 100000),
  });
  shardPitch = 0;
  announce(`Level ${levelIndex + 1}: ${run.level.name}. Find ${run.shards.length} star shards to unseal the gate.`);
}

function beginJourney() {
  ensureAudio();
  sfx.click();
  ui.totalTime = 0;
  startLevel(0);
}

function nextLevel() {
  ensureAudio();
  sfx.click();
  ui.totalTime += run.finishedAt;
  if (run.levelIndex >= 2) {
    ui.totalTime = 0;
    startLevel(0);
  } else {
    startLevel(run.levelIndex + 1);
  }
}

function drainEvents() {
  for (const event of run.events) {
    if (event === 'step') sfx.step();
    else if (event === 'bump') sfx.bump();
    else if (event === 'shard') { sfx.shard(shardPitch); shardPitch += 1; }
    else if (event === 'unlock') sfx.unlock();
    else if (event === 'hint') sfx.hint();
    else if (event === 'locked') sfx.locked();
    else if (event === 'win') {
      sfx.win();
      announce(`Escaped ${run.level.name} in ${run.finishedAt.toFixed(1)} seconds, ${run.steps} steps.`);
    }
  }
  run.events.length = 0;
}

function currentInput() {
  let x = 0;
  let y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  return { x, y, sprint: keys.has('shift') };
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  ensureAudio();
  if (key === 'm') {
    setMuted(!isMuted());
    ui.muted = isMuted();
    return;
  }
  if (run.screen === SCREEN_TITLE) {
    if (key === '1' || key === '2' || key === '3') ui.difficultyIndex = Number(key) - 1;
    if (key === 'enter' || key === ' ') beginJourney();
    return;
  }
  if (run.screen === SCREEN_WIN) {
    if (key === 'enter' || key === ' ') nextLevel();
    return;
  }
  if (key === 'p' || key === 'escape') {
    run.screen = run.screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
    sfx.click();
    return;
  }
  if (run.screen === SCREEN_PAUSE) return;
  if (key === 'h') { useHint(run); drainEvents(); return; }
  if (key === 'r') { startLevel(run.levelIndex); return; }
  keys.add(key);
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase());
});
window.addEventListener('blur', () => keys.clear());

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const point = canvasPoint(event);
  if (run.screen === SCREEN_TITLE) {
    for (const btn of titleButtons()) {
      if (!inside(point, btn)) continue;
      if (btn.id === 'start') beginJourney();
      else { ui.difficultyIndex = btn.index; sfx.click(); }
      return;
    }
    return;
  }
  if (run.screen === SCREEN_WIN) {
    if (inside(point, winButton())) nextLevel();
    return;
  }
  if (run.screen === SCREEN_PAUSE) {
    for (const btn of pauseButtons()) {
      if (!inside(point, btn)) continue;
      sfx.click();
      if (btn.id === 'resume') run.screen = SCREEN_PLAY;
      else startLevel(run.levelIndex);
      return;
    }
    return;
  }
  // Click a maze tile to stroll there along the shortest path.
  const geom = boardGeom(run);
  const tx = Math.floor((point.x - geom.ox) / geom.cell);
  const ty = Math.floor((point.y - geom.oy) / geom.cell);
  if (tx >= 0 && ty >= 0 && tx < run.w && ty < run.h && walkTo(run, tx, ty)) {
    sfx.click();
  }
});

canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  let pointer = false;
  if (run.screen === SCREEN_TITLE) pointer = titleButtons().some((b) => inside(point, b));
  else if (run.screen === SCREEN_WIN) pointer = inside(point, winButton());
  else if (run.screen === SCREEN_PAUSE) pointer = pauseButtons().some((b) => inside(point, b));
  else pointer = true;
  canvas.style.cursor = pointer ? 'pointer' : 'default';
});

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let accumulator = 0;
let frames = 0;

function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  if (!shotMode) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepRun(run, currentInput(), STEP);
      accumulator -= STEP;
    }
    drainEvents();
  } else {
    // Staged scenes still breathe: particles drift, flames flicker.
    stepRun(run, { x: 0, y: 0, sprint: false }, Math.min(dt, STEP * 2));
    run.events.length = 0;
  }
  drawGame(ctx, run, ui, now);
  frames += 1;
  if (shotMode && frames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for playtesting in the console.
window.__maze = { get run() { return run; }, get ui() { return ui; } };
