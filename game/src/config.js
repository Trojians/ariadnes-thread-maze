// Ariadne's Thread — shared constants: canvas layout, the three mazes,
// difficulties and colours. Everything is drawn on one 1280x800 canvas:
// the maze on the left, the explorer's parchment map and run ledger right.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Maze viewport (the board is centred inside it, cell size adapts per level).
export const BOARD = { x: 28, y: 96, w: 884, h: 640 };
// Right-hand panel: parchment map on top, ledger below.
export const PANEL = { x: 932, y: 96, w: 320, h: 640 };
export const MAP_BOX = { x: 952, y: 140, w: 280, h: 300 };

export const STEP = 1 / 120;          // fixed simulation step (seconds)
export const WALK_SPEED = 4.4;        // tiles per second
export const SPRINT_SPEED = 6.6;
export const PLAYER_RADIUS = 0.31;    // tiles
export const REVEAL_RADIUS = 3.4;     // tiles of lantern light that ink the map

export const DIFFICULTIES = [
  { id: 'wanderer', name: 'Wanderer', note: 'smaller mazes, wider lantern light', size: -4, reveal: 4.2 },
  { id: 'explorer', name: 'Explorer', note: 'the intended journey', size: 0, reveal: 3.4 },
  { id: 'labyrinth', name: 'Labyrinth', note: 'vast mazes, a candle of light', size: 4, reveal: 2.6 },
];

export const LEVELS = [
  {
    name: 'The Hedge Garden', w: 21, h: 15, shards: 3, par: 75,
    sky: ['#1b2a52', '#3d4a7a'], floorA: '#3d6350', floorB: '#355743',
    wall: '#3f6b4a', wallTop: '#5d8f66', wallEdge: '#24402e', moss: '#7fae6d',
    accent: '#ffd166',
  },
  {
    name: 'The Sunken Ruins', w: 25, h: 17, shards: 4, par: 115,
    sky: ['#141b3d', '#33406e'], floorA: '#4c5274', floorB: '#434968',
    wall: '#565d7d', wallTop: '#7c84a8', wallEdge: '#2c3049', moss: '#5f8f7b',
    accent: '#7ee0d2',
  },
  {
    name: 'The Observatory', w: 29, h: 19, shards: 5, par: 165,
    sky: ['#0d1230', '#2a2f5e'], floorA: '#473a6b', floorB: '#3e325e',
    wall: '#4d3f73', wallTop: '#6f5b9e', wallEdge: '#241a3d', moss: '#8a6fc9',
    accent: '#ff9ecb',
  },
];

export const INK = '#f4ead2';       // parchment ink / primary text
export const INK_DIM = '#b9c0dd';
export const GOLD = '#ffd166';
export const PARCHMENT = '#efe3c2';
export const PARCHMENT_EDGE = '#c9b183';

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
}
