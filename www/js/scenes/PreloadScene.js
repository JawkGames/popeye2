import { CONFIG } from '../config.js';
import { applyCameraViewport } from '../systems/ViewportManager.js';

const SFX_KEYS = [
  'punch_1', 'punch_2', 'punch_3', 'punch_4',
  'hit_1', 'hit_2', 'hit_3',
  'hurt_1', 'hurt_2', 'knockdown',
  'jump_1', 'jump_2', 'land_1', 'land_2',
  'step_wood_1', 'step_wood_2', 'step_dirt_1', 'step_dirt_2', 'step_metal_1', 'step_metal_2',
  'climb_1', 'climb_2',
  'muscle_grow', 'muscle_shrink',
  'spinach', 'burger', 'star',
  'bomb_fuse', 'bomb_defuse', 'explosion',
  'baby_laugh', 'baby_cry',
  'jeep_appear', 'jeep_chirp',
  'heart_loss', 'bonus_tick', 'cage_open', 'victory',
  'spring', 'splash', 'ui_click', 'wall_break', 'anvil_clang', 'warning',
];

const BGM_KEYS = ['bgm_menu', 'bgm_world1', 'bgm_world2', 'bgm_world3', 'bgm_world4', 'bgm_boss'];

/**
 * Classic Popeye 2 Loading Screen:
 * Cover artwork begins completely grayscale (B&W) and progressively reveals color
 * from left to right as loading progresses; opens MainMenuScene directly at 100%!
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    const vp = applyCameraViewport(this.cameras.main, this.scale.width, this.scale.height);
    const i18n = this.registry.get('i18n');

    // Full-bleed B&W cover under Color cover (zero black bars on ultrawide!)
    this.bwCover = this.add.image(vp.centerX, vp.centerY, 'cover_bw').setOrigin(0.5);
    this.colorCover = this.add.image(vp.centerX, vp.centerY, 'cover_color').setOrigin(0.5);

    const fitCovers = (v) => {
      const s = Math.max(v.viewW / 1920, v.viewH / 1080);
      this.bwCover.setPosition(v.centerX, v.centerY).setScale(s);
      this.colorCover.setPosition(v.centerX, v.centerY).setScale(s);
    };
    fitCovers(vp);

    // Initially 0% colored -> reveals strictly left to right using Phaser crop!
    const texW = this.colorCover.width;
    const texH = this.colorCover.height;
    this.colorCover.setCrop(0, 0, 0, texH);

    // Subtle crisp loading progress readout
    this.pctText = this.add.text(vp.centerX, vp.viewH - vp.insets.bottom - 52, `${i18n.t('loading')}... 0%`, {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '36px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(0.5);

    this.scale.on('resize', (gameSize) => {
      if (!this.cameras || !this.cameras.main) return;
      const nv = applyCameraViewport(this.cameras.main, gameSize.width, gameSize.height);
      fitCovers(nv);
      if (this.pctText?.active) this.pctText.setPosition(nv.centerX, nv.viewH - nv.insets.bottom - 52);
    });

    this.load.on('progress', (val) => {
      const clamped = Phaser.Math.Clamp(val, 0, 1);
      this.colorCover.setCrop(0, 0, Math.floor(texW * clamped), texH);
      this.pctText.setText(`${i18n.t('loading')}... ${Math.round(clamped * 100)}%`);
    });

    // Queue all Texture Atlases
    for (const atlas of ['popeye', 'bluto', 'npcs', 'enemies', 'objects', 'tilesets', 'ui']) {
      this.load.atlas(atlas, `assets/atlases/${atlas}.png`, `assets/atlases/${atlas}.json`);
    }

    // Queue all 4 worlds x 5 parallax layers
    for (const w of CONFIG.worlds) {
      for (const layer of w.bgLayers) {
        const ext = layer.key.endsWith('_sky') ? 'jpg' : 'png';
        this.load.image(layer.key, `assets/bg/${layer.key}.${ext}`);
      }
    }

    // Queue all OGG SFX & BGM
    for (const k of SFX_KEYS) {
      this.load.audio(k, `assets/audio/sfx/${k}.ogg`);
    }
    for (const k of BGM_KEYS) {
      this.load.audio(k, `assets/audio/bgm/${k}.ogg`);
    }
  }

  create() {
    this.registerAllAnimations();
    // Snap full color right before opening Main Menu directly!
    this.colorCover.setCrop();
    this.scene.start('MainMenuScene');
  }

  registerAllAnimations() {
    for (const [atlasKey, animList] of Object.entries(CONFIG.animations)) {
      for (const def of animList) {
        if (this.anims.exists(def.key)) continue;
        const frames = [];
        for (let i = 0; i < def.count; i++) {
          frames.push({
            key: atlasKey,
            frame: `${def.prefix}${i}`,
            duration: def.durations ? def.durations[i] : 110,
          });
        }
        this.anims.create({
          key: def.key,
          frames,
          repeat: def.repeat,
        });
      }
    }
  }
}
