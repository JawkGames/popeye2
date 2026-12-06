/**
 * World 3 Boss: Factory Bluto steals Spinach to power up!
 * Popeye grabs the spawning Spinach Can to equalize power and defeat Bluto!
 */
export default {
  id: 'w3_boss',
  index: 11,
  world: 3,
  stage: 4,
  isBoss: true,
  bossId: 'bluto_w3',
  widthTiles: 30,
  heightTiles: 18,
  timeLimit: 155,
  spawn: { tx: 5, ty: 14 },
  bossSpawn: { tx: 23, ty: 14 },
  oliveSpawn: { tx: 26, ty: 9 },
  floors: [
    { x1: 0, x2: 29, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 5, x2: 11, y: 11, oneWay: true },
    { x1: 13, x2: 17, y: 9, oneWay: true },
    { x1: 19, x2: 27, y: 11, oneWay: true },
  ],
  ladders: [],
  ropes: [],
  hazards: [
    { type: 'conveyor', x1: 11, x2: 19, ty: 15, speed: 120 },
  ],
  enemies: [],
  items: [
    { type: 'spinach', tx: 15, ty: 8, respawn: 12 },
    { type: 'spinach', tx: 7, ty: 10, respawn: 16 },
    { type: 'heart', tx: 22, ty: 10 },
  ],
  npcs: [],
};
