import w1_1 from './w1_1.js';
import w1_2 from './w1_2.js';
import w1_3 from './w1_3.js';
import w1_boss from './w1_boss.js';
import w2_1 from './w2_1.js';
import w2_2 from './w2_2.js';
import w2_3 from './w2_3.js';
import w2_boss from './w2_boss.js';
import w3_1 from './w3_1.js';
import w3_2 from './w3_2.js';
import w3_3 from './w3_3.js';
import w3_boss from './w3_boss.js';
import w4_1 from './w4_1.js';
import w4_2 from './w4_2.js';
import w4_3 from './w4_3.js';
import w4_boss from './w4_boss.js';

export const LEVELS = [
  w1_1, w1_2, w1_3, w1_boss,
  w2_1, w2_2, w2_3, w2_boss,
  w3_1, w3_2, w3_3, w3_boss,
  w4_1, w4_2, w4_3, w4_boss,
];

export function getLevelByIndex(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
