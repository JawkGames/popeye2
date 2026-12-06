/**
 * World 1 Boss: Bluto on the Ship Deck!
 * Moves: club swing (crouch!), charge rush (jump!), barrel throw (punch to deflect!).
 * Every 3 hits stuns Bluto -> open for massive combos. Defeated -> grabs Olive and flees!
 */
export default {
  id: 'w1_boss',
  index: 3,
  world: 1,
  stage: 4,
  isBoss: true,
  bossId: 'bluto_w1',
  widthTiles: 30,
  heightTiles: 18,
  timeLimit: 140,
  spawn: { tx: 5, ty: 14 },
  bossSpawn: { tx: 23, ty: 14 },
  oliveSpawn: { tx: 26, ty: 10 },
  floors: [
    { x1: 0, x2: 29, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 6, x2: 11, y: 11, oneWay: true },
    { x1: 18, x2: 23, y: 11, oneWay: true },
    { x1: 24, x2: 28, y: 11, oneWay: true },
  ],
  ladders: [],
  ropes: [],
  hazards: [],
  enemies: [],
  items: [
    { type: 'spinach', tx: 8, ty: 10, respawn: 18 },
    { type: 'heart', tx: 20, ty: 10 },
  ],
  npcs: [],
};
