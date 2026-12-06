/**
 * World 1-1: Shipyard Tutorial (Tersane — Öğretici)
 * Flow: Walk -> jump crate -> CROUCH under hanging fishing net -> first Goon (2 hits)
 *       -> ladder up to ship deck -> collect 3 hamburgers for Wimpy blocking exit -> Exit!
 */
export default {
  id: 'w1_1',
  index: 0,
  world: 1,
  stage: 1,
  isBoss: false,
  widthTiles: 82,
  heightTiles: 18,
  timeLimit: 150,
  spawn: { tx: 3, ty: 14 },
  checkpoint: { tx: 40, ty: 14 },
  exit: { tx: 77, ty: 14 },
  hints: [
    { tx: 6, ty: 12, key: 'hintJump' },
    { tx: 16, ty: 11, key: 'hintCrouch' },
    { tx: 27, ty: 12, key: 'hintPunch' },
    { tx: 42, ty: 11, key: 'hintClimb' },
    { tx: 66, ty: 11, key: 'needBurgers' },
  ],
  // Solid ground segments [startTx, endTx, topTy]
  floors: [
    { x1: 0, x2: 33, y: 15 },
    { x1: 35, x2: 81, y: 15 },
  ],
  water: [
    { x1: 33, x2: 35, y: 16 },
  ],
  // Elevated platforms [x1, x2, y, oneWay]
  platforms: [
    { x1: 9, x2: 12, y: 13, oneWay: false },   // Crate step tutorial
    { x1: 42, x2: 58, y: 11, oneWay: true },   // Ship deck upper level
    { x1: 48, x2: 55, y: 7, oneWay: true },    // Rigging platform (secret star!)
    { x1: 61, x2: 67, y: 12, oneWay: true },   // Burger platform
  ],
  ladders: [
    { tx: 43, y1: 11, y2: 15 },
    { tx: 52, y1: 7, y2: 11 },
  ],
  ropes: [],
  hazards: [
    { type: 'fishing_net', tx: 17, ty: 12.2 }, // Must crouch & crouch-walk underneath!
    { type: 'fishing_net', tx: 20, ty: 12.2 },
    { type: 'heavy_crate', tx: 55, ty: 14 },
  ],
  enemies: [
    { type: 'goon', tx: 29, ty: 14, patrol: [25, 32] },
    { type: 'rat', tx: 49, ty: 10, patrol: [44, 56] },
    { type: 'goon', tx: 63, ty: 14, patrol: [59, 69] },
  ],
  items: [
    { type: 'spinach', tx: 24, ty: 14 },
    { type: 'hamburger', tx: 11, ty: 12 },     // Burger 1
    { type: 'hamburger', tx: 50, ty: 10 },     // Burger 2 (ship deck)
    { type: 'hamburger', tx: 64, ty: 11 },     // Burger 3 (high deck)
    { type: 'spinach', tx: 51, ty: 14 },
    { type: 'star', tx: 51, ty: 6, secret: true }, // Secret area star high in rigging!
  ],
  npcs: [
    { type: 'wimpy', tx: 73, ty: 14, burgersNeeded: 3 },
    { type: 'jeep', tx: 37, ty: 14 },
  ],
};
