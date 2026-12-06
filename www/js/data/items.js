/**
 * Data-driven Collectible & Interactive Item Definitions.
 */
export const ITEMS = {
  spinach: {
    id: 'spinach',
    frame: 'spinach_can',
    score: 250,
    muscleGain: 45,
    sfx: 'spinach',
    bobAmp: 8,
  },
  spinach_cauldron: {
    id: 'spinach_cauldron',
    frame: 'spinach_cauldron',
    score: 500,
    muscleGain: 100,
    triggersSuper: true,
    sfx: 'spinach',
    bobAmp: 0,
  },
  hamburger: {
    id: 'hamburger',
    frame: 'hamburger',
    score: 150,
    sfx: 'burger',
    bobAmp: 7,
  },
  heart: {
    id: 'heart',
    frame: 'heart_item',
    score: 100,
    healLife: 1,
    sfx: 'star',
    bobAmp: 9,
  },
  star: {
    id: 'star',
    frame: 'star_item',
    score: 750,
    isSecret: true,
    sfx: 'star',
    bobAmp: 10,
  },
  key: {
    id: 'key',
    frame: 'key_item',
    score: 300,
    sfx: 'star',
    bobAmp: 8,
  },
  chest: {
    id: 'chest',
    frame: 'chest',
    score: 600,
    sfx: 'star',
    bobAmp: 0,
  },
};
