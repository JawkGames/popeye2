/**
 * World 2-1: Jungle — Vine Rope Swinging Over River Gaps & Swee'Pea Cliffside Rescue
 */
export default {
  id: 'w2_1',
  index: 4,
  world: 2,
  stage: 1,
  isBoss: false,
  widthTiles: 86,
  heightTiles: 18,
  timeLimit: 165,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 42, ty: 14 },
  exit: { tx: 81, ty: 14 },
  hints: [
    { tx: 9, ty: 10, key: 'hintClimb' },
    { tx: 52, ty: 11, key: 'saveSweepea' },
  ],
  floors: [
    { x1: 0, x2: 12, y: 15 },
    { x1: 23, x2: 33, y: 15 },
    { x1: 40, x2: 64, y: 15 },
    { x1: 73, x2: 85, y: 15 },
  ],
  water: [
    { x1: 12, x2: 23, y: 16 },
    { x1: 33, x2: 40, y: 16 },
    { x1: 64, x2: 73, y: 16 },
  ],
  platforms: [
    { x1: 25, x2: 31, y: 11, oneWay: true },
    { x1: 45, x2: 52, y: 10, oneWay: true },
    { x1: 47, x2: 51, y: 6, oneWay: true }, // Secret treetop!
  ],
  ladders: [
    { tx: 48, y1: 10, y2: 15 },
    { tx: 49, y1: 6, y2: 10 },
  ],
  ropes: [
    { tx: 15.5, topTy: 5, lengthTiles: 8, swing: true, vine: true },
    { tx: 19.5, topTy: 5, lengthTiles: 8, swing: true, vine: true },
    { tx: 36.5, topTy: 5, lengthTiles: 8, swing: true, vine: true },
    { tx: 67.5, topTy: 5, lengthTiles: 8, swing: true, vine: true },
    { tx: 70.5, topTy: 5, lengthTiles: 8, swing: true, vine: true },
  ],
  hazards: [
    { type: 'crumbling_bridge', tx: 34.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 65.5, ty: 15 },
  ],
  enemies: [
    { type: 'monkey', tx: 28, ty: 10, patrol: [25, 31] },
    { type: 'goon', tx: 46, ty: 14, patrol: [42, 52] },
    { type: 'monkey', tx: 76, ty: 14, patrol: [74, 80] },
  ],
  items: [
    { type: 'spinach', tx: 27, ty: 14 },
    { type: 'spinach', tx: 55, ty: 14 },
    { type: 'heart', tx: 75, ty: 14 },
    { type: 'star', tx: 49, ty: 5, secret: true },
  ],
  npcs: [
    { type: 'sweepea', tx: 58, ty: 14, edgeX: 63.6, cribTx: 50, cribTy: 14 },
    { type: 'jeep', tx: 29, ty: 14 },
  ],
};
