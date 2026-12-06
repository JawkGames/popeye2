/**
 * World 1-2: Shipyard — Crumbling Rope Bridges, Crane Hook, Swee'Pea Rescue & Diving Seagulls
 */
export default {
  id: 'w1_2',
  index: 1,
  world: 1,
  stage: 2,
  isBoss: false,
  widthTiles: 88,
  heightTiles: 18,
  timeLimit: 165,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 43, ty: 14 },
  exit: { tx: 83, ty: 14 },
  hints: [
    { tx: 46, ty: 11, key: 'saveSweepea' },
    { tx: 62, ty: 11, key: 'hintCrouch' },
  ],
  floors: [
    { x1: 0, x2: 14, y: 15 },
    { x1: 22, x2: 30, y: 15 },
    { x1: 40, x2: 60, y: 15 },
    { x1: 65, x2: 87, y: 15 },
  ],
  water: [
    { x1: 14, x2: 22, y: 16 },
    { x1: 30, x2: 40, y: 16 },
    { x1: 60, x2: 65, y: 16 },
  ],
  platforms: [
    { x1: 24, x2: 29, y: 11, oneWay: true },
    { x1: 68, x2: 75, y: 11, oneWay: true },
    { x1: 70, x2: 74, y: 7, oneWay: true },   // Secret platform!
  ],
  ladders: [
    { tx: 26, y1: 11, y2: 15 },
    { tx: 71, y1: 7, y2: 11 },
  ],
  ropes: [],
  hazards: [
    // Crumbling rope bridges over harbor water (shake 1s then break!)
    { type: 'crumbling_bridge', tx: 15.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 18, ty: 15 },
    { type: 'crumbling_bridge', tx: 20.5, ty: 15 },
    // Moving crane hook platform across wide harbor gap
    { type: 'crane_platform', tx: 35, ty: 13.5, rangeX: 250, speed: 135 },
    // Second crumbling bridge
    { type: 'crumbling_bridge', tx: 61.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 63.5, ty: 15 },
    // Low net where seagulls swoop
    { type: 'fishing_net', tx: 76, ty: 12.2 },
  ],
  enemies: [
    { type: 'rat', tx: 11, ty: 14, patrol: [6, 13] },
    { type: 'seagull', tx: 26, ty: 9, patrol: [20, 34] },
    { type: 'goon', tx: 46, ty: 14, patrol: [43, 52] },
    { type: 'seagull', tx: 68, ty: 9.5, patrol: [62, 78] },
    { type: 'seagull', tx: 78, ty: 10.5, patrol: [70, 84] },
  ],
  items: [
    { type: 'spinach', tx: 25, ty: 10 },
    { type: 'spinach', tx: 69, ty: 10 },
    { type: 'heart', tx: 44, ty: 14 },
    { type: 'star', tx: 72, ty: 6, secret: true },
  ],
  npcs: [
    // Swee'Pea crawls toward the pier edge at tx=60; catch & return to crib at tx=47!
    { type: 'sweepea', tx: 54, ty: 14, edgeX: 59.8, cribTx: 47, cribTy: 14 },
    { type: 'jeep', tx: 28, ty: 10 },
  ],
};
