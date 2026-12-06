/**
 * World 4-1: Construction Site — Steel I-Beams, Up-Down Elevators & Wrench-Throwing Worker Goons!
 */
export default {
  id: 'w4_1',
  index: 12,
  world: 4,
  stage: 1,
  isBoss: false,
  widthTiles: 88,
  heightTiles: 18,
  timeLimit: 170,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 44, ty: 10 },
  exit: { tx: 83, ty: 10 },
  hints: [
    { tx: 10, ty: 11, key: 'hintJump' },
    { tx: 31, ty: 8, key: 'hintCrouch' },
  ],
  floors: [
    { x1: 0, x2: 14, y: 15 },
    { x1: 20, x2: 34, y: 12 },
    { x1: 41, x2: 56, y: 11 },
    { x1: 66, x2: 87, y: 11 },
  ],
  water: [],
  platforms: [
    { x1: 24, x2: 33, y: 9.2, oneWay: false }, // Low steel girder tunnel -> crouch under!
    { x1: 47, x2: 54, y: 7, oneWay: true },    // Secret high girder!
    { x1: 70, x2: 78, y: 7, oneWay: true },
  ],
  ladders: [
    { tx: 50, y1: 7, y2: 11 },
    { tx: 72, y1: 7, y2: 11 },
  ],
  ropes: [],
  hazards: [
    { type: 'elevator', tx: 17, ty: 13.5, rangeY: 220, speed: 125 },
    { type: 'elevator', tx: 37.5, ty: 12, rangeY: 200, speed: 135 },
    { type: 'crane_platform', tx: 61, ty: 11, rangeX: 220, speed: 145 },
    { type: 'heavy_crate', tx: 53, ty: 10 },
  ],
  enemies: [
    { type: 'worker_goon', tx: 11, ty: 14, patrol: [6, 13] },
    { type: 'worker_goon', tx: 29, ty: 11, patrol: [22, 33] },
    { type: 'worker_goon', tx: 49, ty: 10, patrol: [43, 54] },
    { type: 'seagull', tx: 62, ty: 7, patrol: [55, 70] },
    { type: 'worker_goon', tx: 75, ty: 10, patrol: [68, 80] },
  ],
  items: [
    { type: 'spinach', tx: 22, ty: 11 },
    { type: 'spinach', tx: 47, ty: 10 },
    { type: 'heart', tx: 74, ty: 6 },
    { type: 'star', tx: 51, ty: 6, secret: true },
  ],
  npcs: [
    { type: 'jeep', tx: 75, ty: 6 },
  ],
};
