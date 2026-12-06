/**
 * World 2-3: Jungle — Secret Waterfall Passage (Jeep Hides Behind!) & Vertical Canopy Climb!
 */
export default {
  id: 'w2_3',
  index: 6,
  world: 2,
  stage: 3,
  isBoss: false,
  widthTiles: 56,
  heightTiles: 30,
  timeLimit: 180,
  spawn: { tx: 4, ty: 26 },
  checkpoint: { tx: 28, ty: 18 },
  exit: { tx: 48, ty: 6 },
  // Decorative translucent waterfall hiding the Jeep & Secret Star right behind it!
  waterfalls: [
    { x1: 11, x2: 16, y1: 18, y2: 27 },
  ],
  hints: [
    { tx: 9, ty: 23, key: 'hintClimb' },
    { tx: 30, ty: 14, key: 'defuseBombs' },
  ],
  floors: [
    { x1: 0, x2: 34, y: 27 },
  ],
  water: [
    { x1: 34, x2: 55, y: 28 },
  ],
  platforms: [
    // Secret waterfall grotto ledge
    { x1: 11, x2: 18, y: 23, oneWay: true },
    // Vertical climb zig-zag tiers up giant jungle tree!
    { x1: 20, x2: 32, y: 23, oneWay: true },
    { x1: 24, x2: 38, y: 19, oneWay: true },
    { x1: 16, x2: 29, y: 15, oneWay: true },
    { x1: 26, x2: 40, y: 11, oneWay: true },
    { x1: 38, x2: 52, y: 7, oneWay: true },
  ],
  ladders: [
    { tx: 22, y1: 23, y2: 27 },
    { tx: 31, y1: 19, y2: 23 },
    { tx: 25, y1: 15, y2: 19 },
    { tx: 28, y1: 11, y2: 15 },
    { tx: 39, y1: 7, y2: 11 },
  ],
  ropes: [
    { tx: 19, topTy: 15, lengthTiles: 7, swing: false, vine: true },
    { tx: 35, topTy: 7, lengthTiles: 7, swing: true, vine: true },
  ],
  hazards: [
    { type: 'spring', tx: 33, ty: 26.5 },
    { type: 'lit_bomb', tx: 33, ty: 18, fuse: 12.0 },
    { type: 'crumbling_bridge', tx: 36, ty: 11 },
  ],
  enemies: [
    { type: 'monkey', tx: 26, ty: 22, patrol: [21, 30] },
    { type: 'goon', tx: 32, ty: 18, patrol: [26, 36] },
    { type: 'monkey', tx: 21, ty: 14, patrol: [17, 27] },
    { type: 'goon', tx: 33, ty: 10, patrol: [28, 38] },
    { type: 'seagull', tx: 42, ty: 5, patrol: [35, 50] },
  ],
  items: [
    { type: 'spinach', tx: 25, ty: 26 },
    { type: 'spinach', tx: 20, ty: 14 },
    { type: 'heart', tx: 36, ty: 18 },
    { type: 'star', tx: 13, ty: 22, secret: true }, // Hidden behind waterfall!
  ],
  npcs: [
    { type: 'jeep', tx: 15, ty: 22 }, // Jeep hides behind the waterfall!
  ],
};
