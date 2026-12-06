/**
 * World 1-3: Shipyard — Swinging Rigging, 2 Lit Bombs & Collapsing Pier Escape Run!
 */
export default {
  id: 'w1_3',
  index: 2,
  world: 1,
  stage: 3,
  isBoss: false,
  widthTiles: 96,
  heightTiles: 18,
  timeLimit: 160,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 46, ty: 14 },
  exit: { tx: 91, ty: 14 },
  // Collapsing pier chase starts once player crosses tx=54!
  collapsingChase: { startTx: 54, endTx: 88, speed: 245 },
  hints: [
    { tx: 10, ty: 10, key: 'hintClimb' },
    { tx: 28, ty: 11, key: 'defuseBombs' },
    { tx: 53, ty: 11, key: 'hintRun' },
  ],
  floors: [
    { x1: 0, x2: 12, y: 15 },
    { x1: 22, x2: 49, y: 15 },
    { x1: 52, x2: 95, y: 15 },
  ],
  water: [
    { x1: 12, x2: 22, y: 16 },
    { x1: 49, x2: 52, y: 16 },
  ],
  platforms: [
    { x1: 28, x2: 38, y: 11, oneWay: true },
    { x1: 31, x2: 36, y: 7, oneWay: true }, // Secret crow's nest!
    { x1: 64, x2: 68, y: 12, oneWay: true },
    { x1: 77, x2: 81, y: 12, oneWay: true },
  ],
  ladders: [
    { tx: 30, y1: 11, y2: 15 },
    { tx: 34, y1: 7, y2: 11 },
  ],
  ropes: [
    { tx: 15, topTy: 6, lengthTiles: 7, swing: true },
    { tx: 19, topTy: 6, lengthTiles: 7, swing: true },
    { tx: 50.5, topTy: 7, lengthTiles: 6, swing: true },
  ],
  hazards: [
    { type: 'lit_bomb', tx: 33, ty: 14, fuse: 10.0 },
    { type: 'lit_bomb', tx: 42, ty: 14, fuse: 11.0 },
    { type: 'cracked_wall', tx: 44, ty: 13.5 },
    { type: 'fishing_net', tx: 71, ty: 12.2 },
    { type: 'crumbling_bridge', tx: 58, ty: 14.2 },
  ],
  enemies: [
    { type: 'goon', tx: 26, ty: 14, patrol: [23, 31] },
    { type: 'seagull', tx: 39, ty: 9, patrol: [33, 47] },
    { type: 'rat', tx: 62, ty: 14, patrol: [56, 68] },
    { type: 'rat', tx: 79, ty: 14, patrol: [74, 86] },
  ],
  items: [
    { type: 'spinach', tx: 36, ty: 10 }, // Near cracked wall!
    { type: 'spinach', tx: 55, ty: 14 }, // Boost for chase run!
    { type: 'star', tx: 33, ty: 6, secret: true },
  ],
  npcs: [
    { type: 'jeep', tx: 66, ty: 11 },
  ],
};
