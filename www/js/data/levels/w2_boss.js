/**
 * World 2 Boss: Jungle Bluto — Leaps Between Treetops & Slams Down (Shadow Telegraph)!
 */
export default {
  id: 'w2_boss',
  index: 7,
  world: 2,
  stage: 4,
  isBoss: true,
  bossId: 'bluto_w2',
  widthTiles: 30,
  heightTiles: 18,
  timeLimit: 150,
  spawn: { tx: 5, ty: 14 },
  bossSpawn: { tx: 23, ty: 14 },
  oliveSpawn: { tx: 26, ty: 9 },
  floors: [
    { x1: 0, x2: 29, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 4, x2: 10, y: 10, oneWay: true },
    { x1: 12, x2: 18, y: 8, oneWay: true },
    { x1: 20, x2: 28, y: 10, oneWay: true },
  ],
  ladders: [],
  ropes: [
    { tx: 15, topTy: 3, lengthTiles: 5, swing: true, vine: true },
  ],
  hazards: [],
  enemies: [],
  items: [
    { type: 'spinach', tx: 15, ty: 7, respawn: 18 },
    { type: 'heart', tx: 6, ty: 9 },
  ],
  npcs: [],
};
