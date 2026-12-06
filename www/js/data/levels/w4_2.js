/**
 * World 4-2: Construction Site — Falling Anvils & Weights (Growing Shadow Warning!),
 * Cracked Walls, Bounce Springs & Lit Bomb!
 */
export default {
  id: 'w4_2',
  index: 13,
  world: 4,
  stage: 2,
  isBoss: false,
  widthTiles: 92,
  heightTiles: 18,
  timeLimit: 175,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 46, ty: 14 },
  exit: { tx: 87, ty: 10 },
  hints: [
    { tx: 28, ty: 11, key: 'needSpinach' },
    { tx: 60, ty: 11, key: 'defuseBombs' },
  ],
  floors: [
    { x1: 0, x2: 38, y: 15 },
    { x1: 42, x2: 72, y: 15 },
    { x1: 76, x2: 91, y: 11 },
  ],
  water: [],
  platforms: [
    { x1: 18, x2: 26, y: 10, oneWay: true },
    { x1: 48, x2: 58, y: 10, oneWay: true },
    { x1: 50, x2: 56, y: 6, oneWay: true }, // Secret scaffolding star!
    { x1: 68, x2: 75, y: 13, oneWay: true },
  ],
  ladders: [
    { tx: 53, y1: 6, y2: 10 },
  ],
  ropes: [],
  hazards: [
    // Falling anvils & weights with growing shadow warnings on ground!
    { type: 'falling_anvil', tx: 12, startTy: 4, groundTy: 15 },
    { type: 'falling_weight', tx: 16, startTy: 4, groundTy: 15 },
    { type: 'falling_anvil', tx: 29, startTy: 4, groundTy: 15 },
    { type: 'falling_weight', tx: 49, startTy: 4, groundTy: 15 },
    { type: 'falling_anvil', tx: 56, startTy: 4, groundTy: 15 },
    { type: 'falling_weight', tx: 66, startTy: 4, groundTy: 15 },
    // Bounce springs launching onto high scaffolding!
    { type: 'spring', tx: 15, ty: 14.5 },
    { type: 'spring', tx: 37, ty: 14.5 },
    { type: 'spring', tx: 45, ty: 14.5 },
    { type: 'spring', tx: 71, ty: 14.5 },
    // Cracked walls (with spinach right nearby!)
    { type: 'cracked_wall', tx: 33, ty: 13.5 },
    { type: 'cracked_wall', tx: 81, ty: 9.5 },
    { type: 'lit_bomb', tx: 62, ty: 14, fuse: 10.5 },
  ],
  enemies: [
    { type: 'worker_goon', tx: 22, ty: 9, patrol: [19, 25] },
    { type: 'goon', tx: 36, ty: 14, patrol: [34, 37] },
    { type: 'worker_goon', tx: 53, ty: 9, patrol: [49, 57] },
    { type: 'worker_goon', tx: 84, ty: 10, patrol: [82, 86] },
  ],
  items: [
    { type: 'spinach', tx: 24, ty: 9 },   // Near first cracked wall!
    { type: 'spinach', tx: 77, ty: 10 },  // Near second cracked wall!
    { type: 'heart', tx: 52, ty: 9 },
    { type: 'star', tx: 53, ty: 5, secret: true },
  ],
  npcs: [
    { type: 'jeep', tx: 22, ty: 14 },
  ],
};
