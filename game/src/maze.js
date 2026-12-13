// Maze generation and pathfinding. A maze is a tile grid (odd width and
// height): 1 = wall, 0 = floor. Carved with a randomised depth-first walk,
// then a few extra walls are knocked through so the maze has loops to
// explore instead of one forced corridor.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function generateMaze(w, h, rng) {
  const grid = new Uint8Array(w * h).fill(1);
  const at = (x, y) => y * w + x;
  const stack = [[1, 1]];
  grid[at(1, 1)] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx * 2;
      const ny = cy + dy * 2;
      if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[at(nx, ny)] === 1) {
        options.push([nx, ny, cx + dx, cy + dy]);
      }
    }
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = options[Math.floor(rng() * options.length)];
    grid[at(wx, wy)] = 0;
    grid[at(nx, ny)] = 0;
    stack.push([nx, ny]);
  }
  // Knock through some walls to create loops and shortcuts.
  const loops = Math.floor(w * h * 0.045);
  for (let i = 0; i < loops; i += 1) {
    const x = 1 + Math.floor(rng() * (w - 2));
    const y = 1 + Math.floor(rng() * (h - 2));
    if (grid[at(x, y)] !== 1) continue;
    const horiz = grid[at(x - 1, y)] === 0 && grid[at(x + 1, y)] === 0;
    const vert = grid[at(x, y - 1)] === 0 && grid[at(x, y + 1)] === 0;
    if (horiz !== vert) grid[at(x, y)] = 0;
  }
  return grid;
}

/** Breadth-first distances from (sx, sy) over floor tiles; -1 = unreachable. */
export function distanceField(grid, w, h, sx, sy) {
  const dist = new Int32Array(w * h).fill(-1);
  const queue = [sy * w + sx];
  dist[sy * w + sx] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (grid[ni] === 1 || dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

/** Shortest tile path from (sx, sy) to (tx, ty), inclusive; [] if none. */
export function findPath(grid, w, h, sx, sy, tx, ty) {
  if (grid[ty * w + tx] === 1) return [];
  const prev = new Int32Array(w * h).fill(-2);
  const queue = [sy * w + sx];
  prev[sy * w + sx] = -1;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    if (cur === ty * w + tx) break;
    const cx = cur % w;
    const cy = (cur - cx) / w;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (grid[ni] === 1 || prev[ni] !== -2) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = ty * w + tx;
  if (prev[target] === -2) return [];
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) {
    path.push([cur % w, Math.floor(cur / w)]);
  }
  return path.reverse();
}

/** The floor tile farthest (by walking distance) from the start: the gate. */
export function farthestTile(grid, w, h, sx, sy) {
  const dist = distanceField(grid, w, h, sx, sy);
  let best = [sx, sy];
  let bestD = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const d = dist[y * w + x];
      if (d > bestD) { bestD = d; best = [x, y]; }
    }
  }
  return { tile: best, distance: bestD, dist };
}
