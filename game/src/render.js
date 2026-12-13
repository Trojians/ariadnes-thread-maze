// Rendering Ariadne's Thread: a dusk maze lit by the explorer's lantern,
// the golden thread trailing behind, and the parchment map on the right
// that inks itself in as you explore. All art is painted on canvas.

import {
  BOARD, DIFFICULTIES, GOLD, INK, INK_DIM, LEVELS, MAP_BOX, PANEL,
  PARCHMENT, PARCHMENT_EDGE, VIEW_H, VIEW_W, formatTime,
} from './config.js';
import { SCREEN_PAUSE, SCREEN_TITLE, SCREEN_WIN, exploredPercent, starRating } from './world.js';

export function boardGeom(run) {
  const cell = Math.min(BOARD.w / run.w, BOARD.h / run.h);
  return {
    cell,
    ox: BOARD.x + (BOARD.w - cell * run.w) / 2,
    oy: BOARD.y + (BOARD.h - cell * run.h) / 2,
  };
}

export function mapGeom(run) {
  const cell = Math.min(MAP_BOX.w / run.w, MAP_BOX.h / run.h);
  return {
    cell,
    ox: MAP_BOX.x + (MAP_BOX.w - cell * run.w) / 2,
    oy: MAP_BOX.y + (MAP_BOX.h - cell * run.h) / 2,
  };
}

// Clickable regions, shared with main.js so mouse and paint always agree.
export function titleButtons() {
  return DIFFICULTIES.map((d, i) => ({
    id: `difficulty-${i}`, x: 150, y: 438 + i * 62, w: 360, h: 52, index: i,
  })).concat([{ id: 'start', x: 150, y: 636, w: 360, h: 58 }]);
}
export function winButton() {
  return { id: 'next', x: VIEW_W / 2 - 170, y: 612, w: 340, h: 56 };
}
export function pauseButtons() {
  return [
    { id: 'resume', x: VIEW_W / 2 - 150, y: 408, w: 300, h: 52 },
    { id: 'restart', x: VIEW_W / 2 - 150, y: 476, w: 300, h: 52 },
  ];
}

function hash(x, y, seed) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { font = '600 16px system-ui, sans-serif', colour = INK, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawSky(ctx, run, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, run.level.sky[0]);
  grad.addColorStop(1, '#0a0e24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars.
  for (let i = 0; i < 130; i += 1) {
    const x = hash(i, 7, 3) * VIEW_W;
    const y = hash(i, 13, 5) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#dfe7ff';
    ctx.fillRect(x, y, hash(i, 3, 9) > 0.85 ? 2.4 : 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  // Moon, top right behind the panel edge.
  const mx = 1246; const my = 44;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 70);
  glow.addColorStop(0, 'rgba(240,244,255,0.5)');
  glow.addColorStop(1, 'rgba(240,244,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 70, my - 70, 140, 140);
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath(); ctx.arc(mx, my, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = run.level.sky[0];
  ctx.beginPath(); ctx.arc(mx - 8, my - 5, 14, 0, Math.PI * 2); ctx.fill();
}

function drawHud(ctx, run) {
  text(ctx, "ARIADNE'S THREAD", 30, 34, { font: '700 27px Georgia, serif', colour: GOLD });
  text(ctx, `Level ${run.levelIndex + 1} of ${LEVELS.length} · ${run.level.name} · ${run.difficulty.name}`,
    31, 64, { font: '600 15px system-ui, sans-serif', colour: INK_DIM });
  const chips = [
    ['TIME', formatTime(run.time)],
    ['STEPS', String(run.steps)],
    ['SHARDS', `${run.shardsTaken}/${run.shards.length}`],
    ['MAP', `${exploredPercent(run)}%`],
  ];
  let x = 560;
  for (const [label, value] of chips) {
    roundRect(ctx, x, 16, 128, 58, 12);
    ctx.fillStyle = 'rgba(16,22,48,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, label, x + 64, 33, { font: '700 12px system-ui, sans-serif', colour: INK_DIM, align: 'center' });
    text(ctx, value, x + 64, 56, { font: '800 25px system-ui, sans-serif', colour: INK, align: 'center' });
    x += 140;
  }
}

function drawFloorTile(ctx, run, x, y, px, py, cell, explored) {
  ctx.fillStyle = (x + y) % 2 === 0 ? run.level.floorA : run.level.floorB;
  ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
  if (!explored) return;
  const r = hash(x, y, run.decorSeed);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  if (r > 0.55) {
    ctx.beginPath();
    ctx.arc(px + cell * (0.25 + r * 0.5), py + cell * (0.3 + hash(y, x, 4) * 0.45), Math.max(1.2, cell * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  if (r > 0.93) { // a tiny night flower
    const fx = px + cell * 0.72; const fy = py + cell * 0.3;
    ctx.fillStyle = run.level.accent;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * cell * 0.07, fy + Math.sin(a) * cell * 0.07, cell * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(fx, fy, cell * 0.045, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWallTile(ctx, run, x, y, px, py, cell, explored, now) {
  const lift = cell * 0.16;
  ctx.fillStyle = run.level.wallEdge;
  ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
  ctx.fillStyle = run.level.wall;
  roundRect(ctx, px + 1, py + lift, cell - 2, cell - lift - 1, Math.min(5, cell * 0.14));
  ctx.fill();
  ctx.fillStyle = run.level.wallTop;
  roundRect(ctx, px + 1, py + 1, cell - 2, lift + cell * 0.1, Math.min(5, cell * 0.14));
  ctx.fill();
  if (!explored) return;
  const r = hash(x, y, run.decorSeed + 9);
  if (r > 0.45) { // moss / ivy blobs on top
    ctx.fillStyle = run.level.moss;
    ctx.globalAlpha = 0.75;
    const n = 2 + Math.floor(r * 3);
    for (let i = 0; i < n; i += 1) {
      ctx.beginPath();
      ctx.arc(px + cell * (0.18 + hash(x + i, y, 2) * 0.64),
        py + cell * (0.1 + hash(y, x + i, 6) * 0.3),
        cell * (0.07 + hash(i, x, y) * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (r > 0.965) { // a wall torch, flame flickering
    const tx = px + cell / 2; const ty = py + cell * 0.42;
    const flick = Math.sin(now * 11 + x * 3.1 + y) * 0.14;
    const glow = ctx.createRadialGradient(tx, ty - cell * 0.18, 2, tx, ty - cell * 0.18, cell * 1.5);
    glow.addColorStop(0, 'rgba(255,170,60,0.34)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(tx - cell * 1.5, ty - cell * 1.7, cell * 3, cell * 3);
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.beginPath(); ctx.moveTo(tx, ty + cell * 0.3); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(tx, ty - cell * (0.16 + flick * 0.1), cell * 0.11, cell * (0.2 + flick * 0.12), flick * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.ellipse(tx, ty - cell * 0.12, cell * 0.055, cell * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, run, geom, now) {
  const { cell, ox, oy } = geom;
  const px = ox + run.gate[0] * cell;
  const py = oy + run.gate[1] * cell;
  const cx = px + cell / 2;
  if (run.gateOpen) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 3.2);
    const glow = ctx.createRadialGradient(cx, py + cell / 2, 2, cx, py + cell / 2, cell * 2.1);
    glow.addColorStop(0, `rgba(255,220,130,${0.55 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - cell * 2.1, py - cell * 1.6, cell * 4.2, cell * 4.2);
  }
  // Stone arch.
  ctx.fillStyle = '#8d94b8';
  roundRect(ctx, px + cell * 0.04, py + cell * 0.16, cell * 0.2, cell * 0.84, 3); ctx.fill();
  roundRect(ctx, px + cell * 0.76, py + cell * 0.16, cell * 0.2, cell * 0.84, 3); ctx.fill();
  ctx.fillStyle = '#aab1d4';
  roundRect(ctx, px - cell * 0.02, py - cell * 0.04, cell * 1.04, cell * 0.24, 4); ctx.fill();
  // Doorway.
  if (run.gateOpen) {
    const grad = ctx.createLinearGradient(0, py, 0, py + cell);
    grad.addColorStop(0, '#fff6d8');
    grad.addColorStop(1, '#ffb85c');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#232946';
  }
  roundRect(ctx, px + cell * 0.24, py + cell * 0.2, cell * 0.52, cell * 0.8, cell * 0.24);
  ctx.fill();
  if (!run.gateOpen) {
    // Chains and the shard sockets that seal it.
    ctx.strokeStyle = '#c8cede';
    ctx.lineWidth = Math.max(1.6, cell * 0.05);
    ctx.beginPath();
    ctx.moveTo(px + cell * 0.24, py + cell * 0.38); ctx.lineTo(px + cell * 0.76, py + cell * 0.62);
    ctx.moveTo(px + cell * 0.76, py + cell * 0.38); ctx.lineTo(px + cell * 0.24, py + cell * 0.62);
    ctx.stroke();
    for (let i = 0; i < run.shards.length; i += 1) {
      const sx = cx + (i - (run.shards.length - 1) / 2) * cell * 0.2;
      ctx.fillStyle = i < run.shardsTaken ? GOLD : 'rgba(200,206,222,0.35)';
      ctx.save();
      ctx.translate(sx, py + cell * 0.5);
      ctx.rotate(Math.PI / 4);
      const s = cell * 0.07;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }
  }
  // EXIT sign.
  const label = run.gateOpen ? 'EXIT OPEN' : 'EXIT';
  ctx.font = `800 ${Math.max(11, cell * 0.34)}px system-ui, sans-serif`;
  const tw = ctx.measureText(label).width + 14;
  roundRect(ctx, cx - tw / 2, py - cell * 0.52, tw, Math.max(18, cell * 0.46), 8);
  ctx.fillStyle = run.gateOpen ? '#ffd166' : 'rgba(20,26,54,0.9)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, label, cx, py - cell * 0.52 + Math.max(18, cell * 0.46) / 2, {
    font: `800 ${Math.max(11, cell * 0.34)}px system-ui, sans-serif`,
    colour: run.gateOpen ? '#4a3200' : GOLD, align: 'center',
  });
}

function drawShard(ctx, run, shard, geom, now) {
  const { cell, ox, oy } = geom;
  const cx = ox + (shard.x + 0.5) * cell;
  const bob = Math.sin(now * 2.4 + shard.phase) * cell * 0.07;
  const cy = oy + (shard.y + 0.5) * cell + bob;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.95);
  glow.addColorStop(0, 'rgba(255,233,163,0.55)');
  glow.addColorStop(1, 'rgba(255,233,163,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell, cy - cell, cell * 2, cell * 2);
  const s = cell * 0.3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(now * 1.8 + shard.phase) * 0.22);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.62, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.62, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8dd';
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.62, 0); ctx.lineTo(0, 0); ctx.lineTo(-s * 0.62, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Sparkles.
  ctx.fillStyle = '#fff3c4';
  for (let i = 0; i < 3; i += 1) {
    const a = now * 2 + shard.phase + i * 2.1;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(a * 2);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * cell * 0.42, cy + Math.sin(a) * cell * 0.34, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, run, geom, now) {
  const { cell, ox, oy } = geom;
  const px = ox + run.player.x * cell;
  const py = oy + run.player.y * cell;
  const bob = run.player.moving ? Math.abs(Math.sin(run.player.walkPhase)) * cell * 0.06 : Math.sin(now * 2) * cell * 0.02;
  // Lantern light.
  const flick = 1 + Math.sin(now * 9.3) * 0.03 + Math.sin(now * 23.7) * 0.02;
  const lightR = cell * run.difficulty.reveal * 1.05 * flick;
  const light = ctx.createRadialGradient(px, py - cell * 0.2, cell * 0.2, px, py - cell * 0.2, lightR);
  light.addColorStop(0, 'rgba(255,214,140,0.34)');
  light.addColorStop(0.55, 'rgba(255,190,100,0.13)');
  light.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = light;
  ctx.fillRect(px - lightR, py - lightR, lightR * 2, lightR * 2);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + cell * 0.34, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  const f = run.player.facing;
  const baseY = py + cell * 0.34 - bob;
  // Cloak.
  const cloak = ctx.createLinearGradient(px, baseY - cell * 0.85, px, baseY);
  cloak.addColorStop(0, '#b8433f');
  cloak.addColorStop(1, '#7e2a30');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(px, baseY - cell * 0.88);
  ctx.quadraticCurveTo(px + cell * 0.34, baseY - cell * 0.6, px + cell * 0.3, baseY);
  ctx.quadraticCurveTo(px, baseY + cell * 0.08, px - cell * 0.3, baseY);
  ctx.quadraticCurveTo(px - cell * 0.34, baseY - cell * 0.6, px, baseY - cell * 0.88);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(px, baseY - cell * 0.58, cell * 0.17, cell * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#93333a';
  ctx.beginPath(); ctx.arc(px, baseY - cell * 0.72, cell * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(px + f * cell * 0.03, baseY - cell * 0.7, cell * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2135';
  ctx.beginPath(); ctx.arc(px + f * cell * 0.09, baseY - cell * 0.72, cell * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px - f * cell * 0.02, baseY - cell * 0.72, cell * 0.028, 0, Math.PI * 2); ctx.fill();
  // Lantern in the forward hand.
  const lx = px + f * cell * 0.36;
  const ly = baseY - cell * 0.34 + Math.sin(run.player.walkPhase * 0.9) * cell * 0.03;
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath(); ctx.moveTo(px + f * cell * 0.16, baseY - cell * 0.44); ctx.lineTo(lx, ly - cell * 0.12); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, cell * 0.55);
  lampGlow.addColorStop(0, 'rgba(255,230,160,0.85)');
  lampGlow.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(lx - cell * 0.55, ly - cell * 0.55, cell * 1.1, cell * 1.1);
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, lx - cell * 0.1, ly - cell * 0.14, cell * 0.2, cell * 0.28, 3); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  roundRect(ctx, lx - cell * 0.065, ly - cell * 0.09, cell * 0.13, cell * 0.18, 2); ctx.fill();
}

function drawBoard(ctx, run, now) {
  const geom = boardGeom(run);
  const { cell, ox, oy } = geom;
  // Frame.
  roundRect(ctx, ox - 12, oy - 12, cell * run.w + 24, cell * run.h + 24, 16);
  ctx.fillStyle = 'rgba(10,14,34,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, ox, oy, cell * run.w, cell * run.h, 8);
  ctx.clip();
  for (let y = 0; y < run.h; y += 1) {
    for (let x = 0; x < run.w; x += 1) {
      const i = y * run.w + x;
      const explored = run.explored[i] === 1;
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (run.grid[i] === 1) drawWallTile(ctx, run, x, y, px, py, cell, explored, now);
      else drawFloorTile(ctx, run, x, y, px, py, cell, explored);
      if (!explored) {
        // Fog of the unmapped: the maze is there, but only as a rumour.
        ctx.fillStyle = 'rgba(9,12,32,0.66)';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
  }

  // Ariadne's golden thread, unspooling behind the explorer.
  if (run.thread.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255,190,80,0.8)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    run.thread.forEach(([tx, ty], i) => {
      const px = ox + tx * cell;
      const py = oy + ty * cell + cell * 0.12;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Hint route glow.
  if (run.hintPath.length && run.time < run.hintUntil) {
    const alpha = Math.min(1, (run.hintUntil - run.time) / 1.2) * (0.65 + 0.35 * Math.sin(now * 6));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#7ee0d2';
    for (const [hx, hy] of run.hintPath) {
      ctx.beginPath();
      ctx.arc(ox + (hx + 0.5) * cell, oy + (hy + 0.5) * cell, cell * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Click-to-walk destination marker.
  if (run.path.length) {
    const [tx, ty] = run.path[run.path.length - 1];
    const cx = ox + (tx + 0.5) * cell;
    const cy = oy + (ty + 0.5) * cell;
    ctx.strokeStyle = 'rgba(126,224,210,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (0.3 + 0.06 * Math.sin(now * 5)), 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const shard of run.shards) {
    if (!shard.taken && run.explored[shard.y * run.w + shard.x]) drawShard(ctx, run, shard, geom, now);
  }
  drawGate(ctx, run, geom, now);
  drawPlayer(ctx, run, geom, now);

  // Particles.
  for (const p of run.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(ox + p.x * cell, oy + p.y * cell, Math.max(1.4, p.size * cell), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Gentle darkness at the board's edges, lantern at the centre of the world.
  const px = ox + run.player.x * cell;
  const py = oy + run.player.y * cell;
  const vig = ctx.createRadialGradient(px, py, cell * 4.5, px, py, cell * 13);
  vig.addColorStop(0, 'rgba(5,8,24,0)');
  vig.addColorStop(1, 'rgba(5,8,24,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(ox, oy, cell * run.w, cell * run.h);
  ctx.restore();
  return geom;
}

function drawCompass(ctx, cx, cy, r, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(122,90,40,0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7a5a28';
  ctx.font = '800 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r - 8);
  // Needle points toward the gate.
  ctx.rotate(angle);
  ctx.fillStyle = '#b8433f';
  ctx.beginPath();
  ctx.moveTo(0, -r + 3); ctx.lineTo(4.5, 0); ctx.lineTo(-4.5, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5a28';
  ctx.beginPath();
  ctx.moveTo(0, r - 3); ctx.lineTo(4.5, 0); ctx.lineTo(-4.5, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPanel(ctx, run, now) {
  // Parchment card.
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  const grad = ctx.createLinearGradient(PANEL.x, PANEL.y, PANEL.x, PANEL.y + PANEL.h);
  grad.addColorStop(0, '#f3e7c8');
  grad.addColorStop(1, '#e6d3a8');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = PARCHMENT_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Age spots.
  for (let i = 0; i < 26; i += 1) {
    ctx.globalAlpha = 0.05 + hash(i, 4, 8) * 0.06;
    ctx.fillStyle = '#9a7434';
    ctx.beginPath();
    ctx.arc(PANEL.x + hash(i, 1, 2) * PANEL.w, PANEL.y + hash(i, 9, 3) * PANEL.h,
      6 + hash(i, 5, 5) * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  text(ctx, "EXPLORER'S MAP", PANEL.x + PANEL.w / 2, PANEL.y + 26, {
    font: '700 19px Georgia, serif', colour: '#5a4020', align: 'center',
  });
  text(ctx, 'inked in as you explore', PANEL.x + PANEL.w / 2, PANEL.y + 47, {
    font: 'italic 600 12.5px Georgia, serif', colour: '#8a6a38', align: 'center',
  });

  // The map itself: only explored tiles are inked.
  const geom = mapGeom(run);
  const { cell, ox, oy } = geom;
  roundRect(ctx, ox - 6, oy - 6, cell * run.w + 12, cell * run.h + 12, 8);
  ctx.fillStyle = 'rgba(255,250,232,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,40,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let y = 0; y < run.h; y += 1) {
    for (let x = 0; x < run.w; x += 1) {
      const i = y * run.w + x;
      if (!run.explored[i]) continue;
      ctx.fillStyle = run.grid[i] === 1 ? '#8a6a42' : '#d9c491';
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.4, cell + 0.4);
    }
  }
  // Thread on the map.
  if (run.thread.length > 1) {
    ctx.strokeStyle = '#c9930a';
    ctx.lineWidth = Math.max(1.6, cell * 0.32);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    run.thread.forEach(([tx, ty], i) => {
      const px = ox + tx * cell;
      const py = oy + ty * cell;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Shards the lantern has found.
  for (const shard of run.shards) {
    if (shard.taken || !run.explored[shard.y * run.w + shard.x]) continue;
    const cx = ox + (shard.x + 0.5) * cell;
    const cy = oy + (shard.y + 0.5) * cell;
    ctx.fillStyle = '#e0a400';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    const s = Math.max(3, cell * 0.34);
    ctx.fillRect(-s / 1.4, -s / 1.4, s * 1.42, s * 1.42);
    ctx.restore();
  }
  // The gate is marked from the start — the way out, worth finding.
  const gx = ox + (run.gate[0] + 0.5) * cell;
  const gy = oy + (run.gate[1] + 0.5) * cell;
  ctx.fillStyle = run.gateOpen ? '#1d9e75' : '#b8433f';
  ctx.beginPath();
  const R = Math.max(7, cell * 0.85);
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 === 0 ? R : R * 0.45;
    const sx = gx + Math.cos(a) * rr;
    const sy = gy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff8e0';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, run.gateOpen ? 'EXIT OPEN' : 'EXIT', Math.max(PANEL.x + 34, Math.min(PANEL.x + PANEL.w - 34, gx)), gy - R - 9, {
    font: '800 11px system-ui, sans-serif', colour: run.gateOpen ? '#14714f' : '#93333a', align: 'center',
  });
  // Explorer dot.
  const ex = ox + run.player.x * cell;
  const ey = oy + run.player.y * cell;
  ctx.fillStyle = '#b8433f';
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(3.4, cell * 0.42), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff8e0';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.globalAlpha = 0.35 + 0.3 * Math.sin(now * 4);
  ctx.strokeStyle = '#b8433f';
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(6, cell * 0.8), 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;

  const gateAngle = Math.atan2(
    (run.gate[1] + 0.5) - run.player.y, (run.gate[0] + 0.5) - run.player.x) + Math.PI / 2;
  drawCompass(ctx, PANEL.x + PANEL.w - 40, MAP_BOX.y + MAP_BOX.h + 34, 17, gateAngle);
  text(ctx, 'compass points to the gate', PANEL.x + 20, MAP_BOX.y + MAP_BOX.h + 34, {
    font: 'italic 600 12.5px Georgia, serif', colour: '#8a6a38',
  });

  // Explored bar.
  const barY = MAP_BOX.y + MAP_BOX.h + 58;
  text(ctx, `Map inked  ${exploredPercent(run)}%`, PANEL.x + 20, barY, {
    font: '700 14px system-ui, sans-serif', colour: '#5a4020',
  });
  roundRect(ctx, PANEL.x + 20, barY + 12, PANEL.w - 40, 12, 6);
  ctx.fillStyle = 'rgba(122,90,40,0.25)';
  ctx.fill();
  roundRect(ctx, PANEL.x + 20, barY + 12, (PANEL.w - 40) * exploredPercent(run) / 100, 12, 6);
  ctx.fillStyle = '#c9930a';
  ctx.fill();

  // Run ledger.
  const ly = barY + 52;
  const rows = [
    ['TIME', formatTime(run.time)],
    ['STEPS', String(run.steps)],
    ['SHARDS', `${run.shardsTaken} / ${run.shards.length}${run.gateOpen ? '  · gate open' : ''}`],
    ['HINTS', String(run.hintsUsed)],
  ];
  rows.forEach(([label, value], i) => {
    const y = ly + i * 27;
    text(ctx, label, PANEL.x + 20, y, { font: '700 12.5px system-ui, sans-serif', colour: '#8a6a38' });
    text(ctx, value, PANEL.x + PANEL.w - 20, y, {
      font: '800 18px system-ui, sans-serif', colour: '#4a3418', align: 'right',
    });
  });
  const objective = run.gateOpen
    ? 'The gate stands open — run for the EXIT!'
    : `Find ${run.shards.length - run.shardsTaken} more star shard${run.shards.length - run.shardsTaken === 1 ? '' : 's'} to unseal the gate`;
  text(ctx, objective, PANEL.x + PANEL.w / 2, ly + 4 * 27 + 8, {
    font: 'italic 700 13.5px Georgia, serif', colour: '#7e2a30', align: 'center',
  });
  // Legend: shard diamond, exit star, explorer dot.
  const legendY = ly + 4 * 27 + 38;
  ctx.fillStyle = '#e0a400';
  ctx.save(); ctx.translate(PANEL.x + 34, legendY); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  text(ctx, 'star shard', PANEL.x + 48, legendY, { font: '600 12.5px system-ui, sans-serif', colour: '#5a4020' });
  ctx.fillStyle = '#b8433f';
  ctx.beginPath(); ctx.arc(PANEL.x + 140, legendY, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'you', PANEL.x + 152, legendY, { font: '600 12.5px system-ui, sans-serif', colour: '#5a4020' });
  text(ctx, '★ exit gate', PANEL.x + 196, legendY, { font: '700 12.5px system-ui, sans-serif', colour: '#93333a' });
}

function drawMessage(ctx, run) {
  if (!run.message || run.time > run.messageUntil || run.screen === SCREEN_WIN || run.screen === SCREEN_TITLE) return;
  ctx.font = '700 19px system-ui, sans-serif';
  const tw = ctx.measureText(run.message).width + 44;
  const x = BOARD.x + BOARD.w - tw;
  roundRect(ctx, x, 744, tw, 38, 19);
  ctx.fillStyle = 'rgba(14,19,44,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, run.message, BOARD.x + BOARD.w - tw / 2, 763, {
    font: '700 19px system-ui, sans-serif', colour: GOLD, align: 'center',
  });
}

function drawFooter(ctx, run, muted) {
  text(ctx,
    `WASD/arrows · click tile · Shift sprint · H hint · P pause · M ${muted ? 'unmute' : 'mute'}`,
    30, 758, { font: '600 13px system-ui, sans-serif', colour: INK_DIM });
}

function button(ctx, rect, label, { primary = false, selected = false, note = '' } = {}) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
  ctx.fillStyle = primary ? GOLD : selected ? 'rgba(255,209,102,0.28)' : 'rgba(18,24,54,0.88)';
  ctx.fill();
  ctx.strokeStyle = selected || primary ? GOLD : 'rgba(185,192,221,0.5)';
  ctx.lineWidth = selected ? 2.6 : 1.5;
  ctx.stroke();
  text(ctx, label, rect.x + 22, rect.y + rect.h / 2 - (note ? 10 : 0), {
    font: '800 19px system-ui, sans-serif', colour: primary ? '#4a3200' : INK,
  });
  if (note) {
    text(ctx, note, rect.x + 22, rect.y + rect.h / 2 + 14, {
      font: '600 13px system-ui, sans-serif', colour: primary ? '#6b4d00' : INK_DIM,
    });
  }
}

function drawTitle(ctx, run, ui) {
  ctx.fillStyle = 'rgba(7,10,28,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Story card over the maze.
  roundRect(ctx, 110, 118, 440, 592, 20);
  ctx.fillStyle = 'rgba(13,18,42,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, "ARIADNE'S", 150, 176, { font: '700 52px Georgia, serif', colour: GOLD });
  text(ctx, 'THREAD', 150, 230, { font: '700 52px Georgia, serif', colour: INK });
  text(ctx, 'a lantern maze in three journeys', 152, 268, {
    font: 'italic 600 17px Georgia, serif', colour: INK_DIM,
  });
  const story = [
    'The gate is sealed with star shards,',
    'hidden in the maze\'s dead ends.',
    'Gather every shard, unseal the EXIT,',
    'and escape — your golden thread and',
    'the map on the right remember the way.',
  ];
  story.forEach((line, i) => {
    text(ctx, line, 152, 300 + i * 23, { font: '600 16.5px system-ui, sans-serif', colour: INK });
  });
  text(ctx, 'CHOOSE YOUR JOURNEY', 152, 420, {
    font: '800 13px system-ui, sans-serif', colour: INK_DIM,
  });
  const buttons = titleButtons();
  DIFFICULTIES.forEach((d, i) => {
    button(ctx, buttons[i], d.name, { selected: ui.difficultyIndex === i, note: d.note });
  });
  button(ctx, buttons[3], '▶  Begin the maze', { primary: true });
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(7,10,28,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundRect(ctx, VIEW_W / 2 - 210, 270, 420, 300, 20);
  ctx.fillStyle = 'rgba(13,18,42,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'PAUSED', VIEW_W / 2, 332, { font: '700 42px Georgia, serif', colour: GOLD, align: 'center' });
  text(ctx, 'the lantern waits, patient as ever', VIEW_W / 2, 370, {
    font: 'italic 600 15px Georgia, serif', colour: INK_DIM, align: 'center',
  });
  const [resume, restart] = pauseButtons();
  button(ctx, resume, 'Resume exploring', { primary: true });
  button(ctx, restart, 'Restart this maze');
}

function drawWin(ctx, run, ui) {
  ctx.fillStyle = 'rgba(7,10,28,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const last = run.levelIndex >= LEVELS.length - 1;
  roundRect(ctx, VIEW_W / 2 - 300, 150, 600, 530, 22);
  ctx.fillStyle = 'rgba(13,18,42,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  text(ctx, last ? 'YOU ESCAPED THE LABYRINTH!' : 'ESCAPED!', VIEW_W / 2, 214, {
    font: '700 33px Georgia, serif', colour: GOLD, align: 'center',
  });
  text(ctx, `${run.level.name} · ${run.difficulty.name}`, VIEW_W / 2, 252, {
    font: 'italic 600 17px Georgia, serif', colour: INK_DIM, align: 'center',
  });
  const stars = starRating(run);
  for (let i = 0; i < 3; i += 1) {
    const cx = VIEW_W / 2 + (i - 1) * 74;
    const cy = 316;
    ctx.fillStyle = i < stars ? GOLD : 'rgba(185,192,221,0.3)';
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const rr = k % 2 === 0 ? 30 : 13;
      const sx = cx + Math.cos(a) * rr;
      const sy = cy + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath(); ctx.fill();
  }
  const rows = [
    ['Escape time', formatTime(run.finishedAt)],
    ['Steps taken', String(run.steps)],
    ['Star shards', `${run.shardsTaken} / ${run.shards.length}`],
    ['Map inked', `${exploredPercent(run)}%`],
    ['Thread hints', String(run.hintsUsed)],
  ];
  if (last && ui.totalTime) rows.push(['All three mazes', formatTime(ui.totalTime)]);
  rows.forEach(([label, value], i) => {
    const y = 382 + i * 38;
    text(ctx, label, VIEW_W / 2 - 190, y, { font: '600 17px system-ui, sans-serif', colour: INK_DIM });
    text(ctx, value, VIEW_W / 2 + 190, y, {
      font: '800 21px system-ui, sans-serif', colour: INK, align: 'right',
    });
  });
  button(ctx, winButton(), last ? '↻  Walk the mazes again' : `▶  Next: ${LEVELS[run.levelIndex + 1].name}`, { primary: true });
}

export function drawGame(ctx, run, ui, now) {
  drawSky(ctx, run, now);
  drawHud(ctx, run);
  drawBoard(ctx, run, now);
  drawPanel(ctx, run, now);
  drawFooter(ctx, run, ui.muted);
  drawMessage(ctx, run);
  if (run.screen === SCREEN_TITLE) drawTitle(ctx, run, ui);
  else if (run.screen === SCREEN_PAUSE) drawPause(ctx);
  else if (run.screen === SCREEN_WIN) drawWin(ctx, run, ui);
}
