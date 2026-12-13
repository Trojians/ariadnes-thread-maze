// Screenshot scenes behind ?shot=title|play|gate|win. Each one plays the
// real rules forward with an autopilot that pathfinds like a player would
// (shard to shard, then the gate), so every frame is a moment a real run
// passes through, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { findPath } from './maze.js';
import {
  SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createRun, stepRun, walkTo,
} from './world.js';

const IDLE = { x: 0, y: 0, sprint: false };

/** Walk (by the real movement rules) to a tile, sprinting the straights. */
function walkAutopilot(run, tx, ty, maxSeconds = 90) {
  if (!walkTo(run, tx, ty)) return;
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps && run.path.length && run.screen === SCREEN_PLAY; i += 1) {
    stepRun(run, { x: 0, y: 0, sprint: true }, STEP);
  }
  // Settle exactly onto the tile centre so staged frames are stable.
  for (let i = 0; i < 240 && run.screen === SCREEN_PLAY; i += 1) {
    const dx = tx + 0.5 - run.player.x;
    const dy = ty + 0.5 - run.player.y;
    if (Math.hypot(dx, dy) < 0.05) break;
    stepRun(run, { x: dx, y: dy, sprint: false }, STEP);
  }
}

function nearestShard(run) {
  let best = null;
  let bestLen = Infinity;
  for (const shard of run.shards) {
    if (shard.taken) continue;
    const path = findPath(run.grid, run.w, run.h,
      Math.floor(run.player.x), Math.floor(run.player.y), shard.x, shard.y);
    if (path.length && path.length < bestLen) { bestLen = path.length; best = shard; }
  }
  return best;
}

function gatherShards(run, count) {
  for (let i = 0; i < count; i += 1) {
    const shard = nearestShard(run);
    if (!shard) break;
    walkAutopilot(run, shard.x, shard.y);
  }
}

/** Build the staged run for a screenshot name. Returns {run, ui}. */
export function stageShot(name, seed = 7) {
  const ui = { difficultyIndex: 1, muted: false, totalTime: 0 };
  if (name === 'title') {
    // A run already under way behind the title card: map partly inked,
    // thread trailing, timer and steps live.
    const run = createRun({ levelIndex: 0, difficultyIndex: 1, seed });
    gatherShards(run, 1);
    const next = nearestShard(run);
    if (next) {
      const path = findPath(run.grid, run.w, run.h,
        Math.floor(run.player.x), Math.floor(run.player.y), next.x, next.y);
      const midway = path[Math.floor(path.length * 0.55)];
      if (midway) walkAutopilot(run, midway[0], midway[1]);
    }
    run.screen = SCREEN_TITLE;
    return { run, ui };
  }
  if (name === 'play') {
    // Mid-exploration in the Sunken Ruins: two shards banked, map filling.
    const run = createRun({ levelIndex: 1, difficultyIndex: 1, seed: seed + 3 });
    gatherShards(run, 2);
    const next = nearestShard(run);
    if (next) {
      const path = findPath(run.grid, run.w, run.h,
        Math.floor(run.player.x), Math.floor(run.player.y), next.x, next.y);
      const midway = path[Math.floor(path.length * 0.6)];
      if (midway) walkAutopilot(run, midway[0], midway[1]);
    }
    run.message = `Star shard ${run.shardsTaken} of ${run.shards.length} — the map remembers`;
    run.messageUntil = run.time + 30;
    return { run, ui };
  }
  if (name === 'gate') {
    // Every shard gathered, standing before the opened EXIT.
    const run = createRun({ levelIndex: 0, difficultyIndex: 1, seed });
    gatherShards(run, run.shards.length);
    const path = findPath(run.grid, run.w, run.h,
      Math.floor(run.player.x), Math.floor(run.player.y), run.gate[0], run.gate[1]);
    const before = path[Math.max(0, path.length - 4)];
    if (before) walkAutopilot(run, before[0], before[1]);
    run.message = 'Every shard gathered — the gate is OPEN!';
    run.messageUntil = run.time + 30;
    return { run, ui };
  }
  // win: a completed Observatory escape with its ledger.
  const run = createRun({ levelIndex: 2, difficultyIndex: 1, seed: seed + 5 });
  gatherShards(run, run.shards.length);
  walkAutopilot(run, run.gate[0], run.gate[1]);
  if (run.screen !== SCREEN_WIN) {
    // The autopilot stops a hair short of the gate trigger; nudge in.
    for (let i = 0; i < 600 && run.screen === SCREEN_PLAY; i += 1) {
      stepRun(run, {
        x: run.gate[0] + 0.5 - run.player.x,
        y: run.gate[1] + 0.5 - run.player.y,
        sprint: false,
      }, STEP);
    }
  }
  ui.totalTime = run.finishedAt + 187.4;
  return { run, ui };
}

export { IDLE };
