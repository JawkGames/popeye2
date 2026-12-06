import { CONFIG } from '../config.js';
import { SUPPORTED_LANGS } from '../data/i18n.js';
import { platformBridge } from '../systems/PlatformBridge.js';
import { saveManager } from '../systems/SaveManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { applyCameraViewport } from '../systems/ViewportManager.js';

/**
 * MainMenuScene — Vibrant cover art, Play / World Select / Difficulty / Language 🌐 / Sound,
 * browser-only Fullscreen button, and AdMob Banner shown ONLY in Main Menu.
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create() {
    this.i18n = this.registry.get('i18n');
    this.vp = applyCameraViewport(this.cameras.main, this.scale.width, this.scale.height);

    // Show AdMob banner ONLY in main menu!
    platformBridge.showMenuBanner();
    audioManager.playBgm('bgm_menu', 0.36);

    // Full-bleed color cover background
    this.bg = this.add.image(this.vp.centerX, this.vp.centerY, 'cover_color').setOrigin(0.5);

    // Cartoon POPEYE 2 Logo floating heroically in upper center
    this.logo = this.add.image(this.vp.centerX, 175, 'ui', 'logo_badge').setOrigin(0.5).setScale(1.06);
    this.tweens.add({
      targets: this.logo,
      y: 190,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Main action button stack (using atlas button sprites — zero drawn rectangles!)
    this.playBtn = this.makeButton(this.vp.centerX, 465, 'btn_green', this.i18n.t('play'), 1.24, () => {
      audioManager.playSfx('ui_click');
      platformBridge.hideMenuBanner();
      this.scene.start('GameScene', { stageIndex: saveManager.data.unlockedIndex || 0 });
    });

    this.worldsBtn = this.makeButton(this.vp.centerX, 595, 'btn_blue', this.i18n.t('worlds'), 1.12, () => {
      audioManager.playSfx('ui_click');
      platformBridge.hideMenuBanner();
      this.scene.start('WorldSelectScene');
    });

    const diffLabel = () => `${this.i18n.t('difficulty')}: ${this.i18n.t(saveManager.data.difficulty)}`;
    this.diffBtn = this.makeButton(this.vp.centerX, 720, 'btn_gold', diffLabel(), 1.05, () => {
      audioManager.playSfx('ui_click');
      const order = ['easy', 'normal', 'hard'];
      const next = order[(order.indexOf(saveManager.data.difficulty) + 1) % order.length];
      saveManager.setDifficulty(next);
      this.diffBtn.label.setText(diffLabel());
    });

    // Corner Utility Buttons (pinned to corners with notch safe-area insets!)
    this.soundBtn = this.add.image(0, 0, 'ui', audioManager.muted ? 'icon_sound_off' : 'icon_sound_on')
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const muted = audioManager.toggleMute();
        saveManager.setMuted(muted);
        this.soundBtn.setFrame(muted ? 'icon_sound_off' : 'icon_sound_on');
        if (!muted) {
          audioManager.playSfx('ui_click');
          audioManager.playBgm('bgm_menu', 0.36);
        }
      });

    this.langBtn = this.add.image(0, 0, 'ui', 'icon_globe')
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        audioManager.playSfx('ui_click');
        this.toggleLangPicker();
      });

    this.langCodeText = this.add.text(0, 0, this.i18n.getMeta().code.toUpperCase(), {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '20px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 5,
    }).setOrigin(0.5);

    // Fullscreen + Landscape Lock button — HIDDEN automatically on Native Capacitor App!
    this.fsBtn = null;
    if (!platformBridge.isNative()) {
      this.fsBtn = this.add.image(0, 0, 'ui', 'icon_fullscreen')
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          audioManager.playSfx('ui_click');
          platformBridge.toggleFullscreenLandscape();
        });
    }

    // Total Stars & Version badge
    this.starsHud = this.add.text(0, 0, `★ ${saveManager.getTotalStars()}/48`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '34px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 7,
    }).setOrigin(0, 0.5);

    this.versionTxt = this.add.text(0, 0, `v${CONFIG.surum}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '22px',
      color: '#e1f5fe',
      stroke: '#1b1420',
      strokeThickness: 4,
    }).setOrigin(0, 1);

    this.langOverlay = null;

    this.layout(this.vp);
    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      platformBridge.hideMenuBanner();
    });
  }

  makeButton(x, y, frame, text, scale, onClick) {
    const container = this.add.container(x, y);
    const img = this.add.image(0, 0, 'ui', frame).setScale(scale).setInteractive({ useHandCursor: true });
    const label = this.add.text(0, -4, text, {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: `${Math.round(30 * scale)}px`,
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 7,
    }).setOrigin(0.5);
    container.add([img, label]);
    container.label = label;

    img.on('pointerdown', () => {
      this.tweens.add({ targets: container, scaleX: 0.94, scaleY: 0.94, duration: 70, yoyo: true });
      onClick();
    });
    return container;
  }

  toggleLangPicker() {
    if (this.langOverlay) {
      this.langOverlay.destroy();
      this.langOverlay = null;
      return;
    }
    const vp = this.vp;
    const grp = this.add.container(vp.centerX, vp.centerY).setDepth(200);
    const dim = this.add.rectangle(0, 0, vp.viewW, vp.viewH, 0x0b1c2c, 0.78).setInteractive();
    dim.on('pointerdown', () => this.toggleLangPicker());
    grp.add(dim);

    const title = this.add.text(0, -340, `🌐 ${this.i18n.t('language')}`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '42px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(0.5);
    grp.add(title);

    // 14 languages arranged in clean 2x7 grid
    SUPPORTED_LANGS.forEach((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = (col === 0 ? -195 : 195);
      const by = -235 + row * 82;
      const active = lang.code === this.i18n.lang;
      const btn = this.add.image(bx, by, 'ui', active ? 'btn_gold' : 'btn_blue').setScale(1.18, 0.76).setInteractive({ useHandCursor: true });
      const lbl = this.add.text(bx, by - 2, lang.name, {
        fontFamily: 'Segoe UI, Arial, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b1420',
        strokeThickness: 5,
      }).setOrigin(0.5);
      btn.on('pointerdown', () => {
        audioManager.playSfx('ui_click');
        this.i18n.setLang(lang.code);
        saveManager.setLang(lang.code);
        this.toggleLangPicker();
        this.scene.restart();
      });
      grp.add([btn, lbl]);
    });

    this.langOverlay = grp;
  }

  onResize(gameSize) {
    if (!this.cameras || !this.cameras.main) return;
    this.vp = applyCameraViewport(this.cameras.main, gameSize.width, gameSize.height);
    this.layout(this.vp);
  }

  layout(vp) {
    const s = Math.max(vp.viewW / 1920, vp.viewH / 1080);
    this.bg.setPosition(vp.centerX, vp.centerY).setScale(s);
    this.logo.setPosition(vp.centerX, 175);
    this.playBtn.setPosition(vp.centerX, 465);
    this.worldsBtn.setPosition(vp.centerX, 595);
    this.diffBtn.setPosition(vp.centerX, 720);

    const topY = vp.insets.top + 46;
    const rightX = vp.viewW - vp.insets.right - 46;
    this.soundBtn.setPosition(rightX, topY);
    this.langBtn.setPosition(rightX - 96, topY);
    this.langCodeText.setPosition(rightX - 96, topY + 52);
    if (this.fsBtn) {
      this.fsBtn.setPosition(rightX, topY + 96);
    }

    this.starsHud.setPosition(vp.insets.left + 14, topY);
    this.versionTxt.setPosition(vp.insets.left + 14, vp.viewH - vp.insets.bottom - 10);
  }
}
