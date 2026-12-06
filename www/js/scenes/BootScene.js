import { platformBridge } from '../systems/PlatformBridge.js';
import { saveManager } from '../systems/SaveManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { inputManager } from '../systems/InputManager.js';
import { I18n } from '../data/i18n.js';

/**
 * BootScene — Initializes platform bridge, persistent save, 14-language i18n, input,
 * and preloads the B&W + Color cover artwork for the classic PreloadScene reveal.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.image('cover_bw', 'assets/ui/cover_bw.jpg');
    this.load.image('cover_color', 'assets/ui/cover_color.jpg');
  }

  async create() {
    inputManager.init();
    await platformBridge.init();
    await saveManager.load();

    const i18n = new I18n(saveManager.data.lang);
    this.registry.set('i18n', i18n);

    audioManager.attach(this.game, saveManager.data.muted);

    this.scene.start('PreloadScene');
  }
}
