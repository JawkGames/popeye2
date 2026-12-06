/**
 * World 2-2: Jungle — Coconut-Throwing Monkeys (with Arc Shadow), Crumbling Logs & Low Root Tunnels!
 */
export default {
  id: 'w2_2',
  index: 5,
  world: 2,
  stage: 2,
  isBoss: false,
  widthTiles: 90,
  heightTiles: 18,
  timeLimit: 170,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 44, ty: 14 },
  exit: { tx: 85, ty: 14 },
  hints: [
    { tx: 30, ty: 11, key: 'hintCrouch' },
    { tx: 74, ty: 11, key: 'needBurgers' },
  ],
  floors: [
    { x1: 0, x2: 18, y: 15 },
    { x1: 27, x2: 52, y: 15 },
    { x1: 60, x2: 89, y: 15 },
  ],
  water: [
    { x1: 18, x2: 27, y: 16 },
    { x1: 52, x2: 60, y: 16 },
  ],
  platforms: [
    { x1: 10, x2: 17, y: 11, oneWay: true },
    { x1: 31, x2: 41, y: 12.2, oneWay: false }, // Low root tunnel ceiling -> must crouch-walk under!
    { x1: 32, x2: 40, y: 8, oneWay: true },     // Secret ledge above root tunnel!
    { x1: 64, x2: 72, y: 11, oneWay: true },
  ],
  ladders: [
    { tx: 12, y1: 11, y2: 15 },
    { tx: 41, y1: 8, y2: 15 },
    { tx: 66, y1: 11, y2: 15 },
  ],
  ropes: [
    { tx: 56, topTy: 6, lengthTiles: 7, swing: true, vine: true },
  ],
  hazards: [
    // Crumbling mossy log bridges
    { type: 'crumbling_bridge', tx: 19.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 22.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 25.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 53.5, ty: 15 },
    { type: 'crumbling_bridge', tx: 58.5, ty: 15 },
    { type: 'fishing_net', tx: 46, ty: 12.2 },
    { type: 'cracked_wall', tx: 70, ty: 13.5 },
  ],
  enemies: [
    { type: 'monkey', tx: 15, ty: 10, patrol: [11, 16] },
    { type: 'monkey', tx: 37, ty: 14, patrol: [33, 41] },
    { type: 'goon', tx: 49, ty: 14, patrol: [45, 51] },
    { type: 'monkey', tx: 69, ty: 10, patrol: [65, 71] },
    { type: 'goon', tx: 75, ty: 14, patrol: [72, 79] },
  ],
  items: [
    { type: 'hamburger', tx: 14, ty: 10 },
    { type: 'hamburger', tx: 36, ty: 14 }, // Inside low root tunnel!
    { type: 'hamburger', tx: 68, ty: 10 },
    { type: 'spinach', tx: 63, ty: 14 },   // Right before cracked wall!
    { type: 'star', tx: 36, ty: 7, secret: true },
  ],
  npcs: [
    { type: 'wimpy', tx: 81, ty: 14, burgersNeeded: 3 },
  ],
};
