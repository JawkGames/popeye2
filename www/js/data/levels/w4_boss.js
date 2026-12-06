/**
 * World 4 FINAL BOSS: Skyscraper Rooftop Showdown next to Olive's Cage!
 * 3 escalating phases: speeds up and unlocks new attacks each phase.
 * Defeating Bluto unlocks Olive's cage and triggers the joyful Ending Cutscene!
 */
export default {
  id: 'w4_boss',
  index: 15,
  world: 4,
  stage: 4,
  isBoss: true,
  isFinalBoss: true,
  bossId: 'bluto_w4',
  widthTiles: 30,
  heightTiles: 18,
  timeLimit: 180,
  spawn: { tx: 4, ty: 14 },
  bossSpawn: { tx: 21, ty: 14 },
  oliveSpawn: { tx: 26.5, ty: 9 },
  floors: [
    { x1: 0, x2: 29, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 4, x2: 10, y: 10.5, oneWay: true },
    { x1: 12, x2: 18, y: 8.5, oneWay: true },
    { x1: 23, x2: 29, y: 10.5, oneWay: true },
  ],
  ladders: [
    { tx: 24, y1: 10.5, y2: 15 },
  ],
  ropes: [],
  hazards: [
    { type: 'spring', tx: 2, ty: 14.5 },
  ],
  enemies: [],
  items: [
    { type: 'spinach', tx: 7, ty: 9.5, respawn: 15 },
    { type: 'spinach', tx: 15, ty: 7.5, respawn: 18 },
    { type: 'heart', tx: 15, ty: 14 },
  ],
  npcs: [],
};
