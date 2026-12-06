import { CONFIG } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MainMenuScene } from './scenes/MainMenuScene.js';
import { WorldSelectScene } from './scenes/WorldSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HUDScene } from './scenes/HUDScene.js';

/**
 * Popeye 2 — Phaser 4.2.1 Entry Point (Pure ES Modules, No Bundler)
 * Uses Phaser.Scale.RESIZE so ultrawide mobile devices (19.5:9, 20:9, 21:9) fill edge-to-edge
 * with ZERO black bars while preserving the 1920x1080 16:9 safe gameplay core.
 */
const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  backgroundColor: '#0b1c2c',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth || CONFIG.baseWidth,
    height: window.innerHeight || CONFIG.baseHeight,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
      tileBias: 32,
    },
  },
  input: {
    activePointers: 4,
  },
  render: {
    antialias: true,
    roundPixels: false,
    powerPreference: 'high-performance',
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    WorldSelectScene,
    GameScene,
    HUDScene,
  ],
};

window.__POPEYE2_GAME__ = new Phaser.Game(gameConfig);
