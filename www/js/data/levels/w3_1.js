/**
 * World 3-1: Spinach Factory — Moving Conveyor Belts, Runaway Robots & Wimpy Cafeteria Gate!
 */
export default {
  id: 'w3_1',
  index: 8,
  world: 3,
  stage: 1,
  isBoss: false,
  widthTiles: 88,
  heightTiles: 18,
  timeLimit: 165,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 44, ty: 14 },
  exit: { tx: 83, ty: 14 },
  hints: [
    { tx: 10, ty: 11, key: 'hintJump' },
    { tx: 72, ty: 11, key: 'needBurgers' },
  ],
  floors: [
    { x1: 0, x2: 11, y: 15 },
    { x1: 23, x2: 34, y: 15 },
    { x1: 42, x2: 53, y: 15 },
    { x1: 65, x2: 87, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 25, x2: 33, y: 11, oneWay: true },
    { x1: 44, x2: 51, y: 10, oneWay: true },
    { x1: 46, x2: 50, y: 6, oneWay: true }, // Secret factory catwalk!
    { x1: 67, x2: 75, y: 11, oneWay: true },
  ],
  ladders: [
    { tx: 27, y1: 11, y2: 15 },
    { tx: 48, y1: 6, y2: 15 },
    { tx: 69, y1: 11, y2: 15 },
  ],
  ropes: [],
  hazards: [
    // Conveyor belts carrying Popeye left/right (balance by walking opposite!)
    { type: 'conveyor', x1: 11, x2: 23, ty: 15, speed: -185 },
    { type: 'conveyor', x1: 34, x2: 42, ty: 14, speed: 195 },
    { type: 'conveyor', x1: 53, x2: 65, ty: 15, speed: -215 },
    { type: 'heavy_crate', tx: 31, ty: 14 },
    { type: 'cracked_wall', tx: 74, ty: 13.5 },
  ],
  enemies: [
    { type: 'robot', tx: 17, ty: 14, patrol: [12, 22] },
    { type: 'robot', tx: 29, ty: 10, patrol: [25, 32] },
    { type: 'goon', tx: 46, ty: 14, patrol: [43, 51] },
    { type: 'robot', tx: 59, ty: 14, patrol: [54, 64] },
    { type: 'goon', tx: 71, ty: 10, patrol: [67, 74] },
  ],
  items: [
    { type: 'spinach', tx: 25, ty: 14 },
    { type: 'spinach', tx: 67, ty: 14 }, // Before cracked wall!
    { type: 'hamburger', tx: 18, ty: 13 },
    { type: 'hamburger', tx: 30, ty: 10 },
    { type: 'hamburger', tx: 71, ty: 10 },
    { type: 'star', tx: 48, ty: 5, secret: true },
  ],
  npcs: [
    { type: 'wimpy', tx: 79, ty: 14, burgersNeeded: 3 },
    { type: 'jeep', tx: 38, ty: 13 },
  ],
};
