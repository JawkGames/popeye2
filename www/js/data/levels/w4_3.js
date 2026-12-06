/**
 * World 4-3: Construction Site — Swinging Crane Loads, High-Girder Swee'Pea Rescue & Wimpy Foreman!
 */
export default {
  id: 'w4_3',
  index: 14,
  world: 4,
  stage: 3,
  isBoss: false,
  widthTiles: 96,
  heightTiles: 18,
  timeLimit: 180,
  spawn: { tx: 3, ty: 13 },
  checkpoint: { tx: 46, ty: 12 },
  exit: { tx: 91, ty: 12 },
  hints: [
    { tx: 48, ty: 9, key: 'saveSweepea' },
    { tx: 79, ty: 9, key: 'needBurgers' },
  ],
  floors: [
    { x1: 0, x2: 13, y: 14 },
    { x1: 23, x2: 34, y: 13 },
    { x1: 44, x2: 66, y: 13 },
    { x1: 74, x2: 95, y: 13 },
  ],
  water: [],
  platforms: [
    { x1: 25, x2: 32, y: 9, oneWay: true },
    { x1: 50, x2: 58, y: 8, oneWay: true },
    { x1: 52, x2: 56, y: 4.5, oneWay: true }, // Secret top crane star!
    { x1: 77, x2: 84, y: 9, oneWay: true },
  ],
  ladders: [
    { tx: 27, y1: 9, y2: 13 },
    { tx: 54, y1: 4.5, y2: 13 },
    { tx: 79, y1: 9, y2: 13 },
  ],
  ropes: [
    { tx: 39, topTy: 5, lengthTiles: 7, swing: true },
  ],
  hazards: [
    // Swinging heavy crane loads across gaps!
    { type: 'swing_load', tx: 18, pivotTy: 6, length: 230, amplitude: 0.78, speed: 1.65 },
    { type: 'swing_load', tx: 70, pivotTy: 5.5, length: 230, amplitude: 0.82, speed: 1.80 },
    { type: 'falling_anvil', tx: 31, startTy: 3, groundTy: 13 },
    { type: 'crane_platform', tx: 38.5, ty: 13, rangeX: 210, speed: 145 },
    { type: 'lit_bomb', tx: 60, ty: 12, fuse: 11.0 },
  ],
  enemies: [
    { type: 'worker_goon', tx: 10, ty: 13, patrol: [6, 12] },
    { type: 'worker_goon', tx: 28, ty: 12, patrol: [24, 33] },
    { type: 'goon', tx: 51, ty: 12, patrol: [46, 56] },
    { type: 'worker_goon', tx: 80, ty: 8, patrol: [77, 83] },
  ],
  items: [
    { type: 'hamburger', tx: 28, ty: 8 },
    { type: 'hamburger', tx: 52, ty: 7 },
    { type: 'hamburger', tx: 81, ty: 8 },
    { type: 'spinach', tx: 48, ty: 12 },
    { type: 'heart', tx: 76, ty: 12 },
    { type: 'star', tx: 54, ty: 3.5, secret: true },
  ],
  npcs: [
    // Swee'Pea crawling along the high steel girder toward drop-off at tx=66!
    { type: 'sweepea', tx: 59, ty: 12, edgeX: 65.7, cribTx: 49, cribTy: 12 },
    { type: 'wimpy', tx: 87, ty: 12, burgersNeeded: 3 },
  ],
};
