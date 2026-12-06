/**
 * World 3-3: Spinach Factory — Runaway Robots, GIANT SPINACH CAULDRON (10s SUPER MODE!),
 * Cracked Walls, & Swee'Pea Conveyor Rescue!
 */
export default {
  id: 'w3_3',
  index: 10,
  world: 3,
  stage: 3,
  isBoss: false,
  widthTiles: 96,
  heightTiles: 18,
  timeLimit: 175,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 48, ty: 14 },
  exit: { tx: 91, ty: 14 },
  hints: [
    { tx: 16, ty: 11, key: 'superMode' },
    { tx: 55, ty: 11, key: 'saveSweepea' },
  ],
  floors: [
    { x1: 0, x2: 45, y: 15 },
    { x1: 47, x2: 72, y: 15 },
    { x1: 79, x2: 95, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 28, x2: 36, y: 11, oneWay: true },
    { x1: 30, x2: 35, y: 7, oneWay: true }, // Secret Spinach Vault!
    { x1: 52, x2: 60, y: 11, oneWay: true },
  ],
  ladders: [
    { tx: 30, y1: 11, y2: 15 },
    { tx: 33, y1: 7, y2: 11 },
    { tx: 54, y1: 11, y2: 15 },
  ],
  ropes: [],
  hazards: [
    // Cracked walls right after the Giant Spinach Cauldron!
    { type: 'cracked_wall', tx: 24, ty: 13.5 },
    { type: 'cracked_wall', tx: 38, ty: 13.5 },
    { type: 'conveyor', x1: 72, x2: 79, ty: 14.5, speed: -225 },
    { type: 'factory_press', tx: 42, topTy: 9.5, dropPx: 230, phase: 0.5 },
    { type: 'flame_pipe', tx: 75, ty: 11, phase: 0.0 },
    { type: 'cracked_wall', tx: 83, ty: 13.5 },
  ],
  enemies: [
    { type: 'robot', tx: 12, ty: 14, patrol: [8, 16] },
    // Goon gauntlet designed for 1-punch SUPER MODE smashing!
    { type: 'goon', tx: 22, ty: 14, patrol: [20, 23] },
    { type: 'goon', tx: 29, ty: 14, patrol: [26, 33] },
    { type: 'robot', tx: 35, ty: 14, patrol: [31, 37] },
    { type: 'goon', tx: 55, ty: 14, patrol: [50, 60] },
    { type: 'robot', tx: 86, ty: 14, patrol: [84, 90] },
  ],
  items: [
    // GIANT SPINACH CAULDRON -> Instant MAX muscle + 10s SUPER MODE!
    { type: 'spinach_cauldron', tx: 18, ty: 14 },
    { type: 'spinach', tx: 78, ty: 13.5 }, // Right before final cracked wall!
    { type: 'heart', tx: 56, ty: 10 },
    { type: 'star', tx: 32, ty: 6, secret: true },
  ],
  npcs: [
    { type: 'sweepea', tx: 65, ty: 14, edgeX: 71.7, cribTx: 56, cribTy: 14 },
  ],
};
