/**
 * World 3-2: Spinach Factory — Rhythmic Hydraulic Presses & Spark-Telegraphed Welding Flame Pipes!
 */
export default {
  id: 'w3_2',
  index: 9,
  world: 3,
  stage: 2,
  isBoss: false,
  widthTiles: 92,
  heightTiles: 18,
  timeLimit: 170,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 46, ty: 14 },
  exit: { tx: 87, ty: 14 },
  hints: [
    { tx: 12, ty: 10, key: 'hintCrouch' },
    { tx: 52, ty: 10, key: 'defuseBombs' },
  ],
  floors: [
    { x1: 0, x2: 36, y: 15 },
    { x1: 42, x2: 91, y: 15 },
  ],
  water: [],
  platforms: [
    { x1: 35, x2: 43, y: 13, oneWay: true },
    { x1: 24, x2: 31, y: 10, oneWay: true },
    { x1: 58, x2: 67, y: 10, oneWay: true },
    { x1: 60, x2: 65, y: 6, oneWay: true }, // Secret vent platform!
  ],
  ladders: [
    { tx: 26, y1: 10, y2: 15 },
    { tx: 60, y1: 10, y2: 15 },
    { tx: 63, y1: 6, y2: 10 },
  ],
  ropes: [],
  hazards: [
    // Rhythmic hydraulic presses (staggered phases so rhythm is immediately visible!)
    { type: 'factory_press', tx: 14, topTy: 9.5, dropPx: 230, phase: 0.0 },
    { type: 'factory_press', tx: 19, topTy: 9.5, dropPx: 230, phase: 1.0 },
    { type: 'factory_press', tx: 24, topTy: 9.5, dropPx: 230, phase: 2.0 },
    // Welding flame pipes (spark warning before jet!)
    { type: 'flame_pipe', tx: 32, ty: 11.5, phase: 0.2 },
    { type: 'flame_pipe', tx: 50, ty: 11.5, phase: 0.0 },
    { type: 'flame_pipe', tx: 55, ty: 11.5, phase: 1.4 },
    { type: 'conveyor', x1: 66, x2: 78, ty: 15, speed: -200 },
    { type: 'factory_press', tx: 71, topTy: 9.5, dropPx: 230, phase: 0.6 },
    { type: 'flame_pipe', tx: 76, ty: 11.5, phase: 1.8 },
    { type: 'lit_bomb', tx: 57, ty: 14, fuse: 10.5 },
  ],
  enemies: [
    { type: 'robot', tx: 28, ty: 9, patrol: [24, 30] },
    { type: 'robot', tx: 48, ty: 14, patrol: [43, 53] },
    { type: 'goon', tx: 63, ty: 9, patrol: [59, 66] },
    { type: 'robot', tx: 81, ty: 14, patrol: [78, 85] },
  ],
  items: [
    { type: 'spinach', tx: 28, ty: 9 },
    { type: 'heart', tx: 45, ty: 14 },
    { type: 'spinach', tx: 64, ty: 14 },
    { type: 'star', tx: 62, ty: 5, secret: true },
  ],
  npcs: [
    { type: 'jeep', tx: 39, ty: 12 },
  ],
};
