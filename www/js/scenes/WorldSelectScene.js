import { CONFIG } from '../config.js';
import { LEVELS } from '../data/levels/index.js';
import { saveManager } from '../systems/SaveManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { applyCameraViewport } from '../systems/ViewportManager.js';

/**
 * WorldSelectScene — 4 Worlds x (3 Stages + Boss) picker displaying stars & best scores.
 */
export class WorldSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WorldSelectScene' });
    this.selectedWorld = 1;
  }

  create() {
    this.i18n = this.registry.get('i18n');
    this.vp = applyCameraViewport(this.cameras.main, this.scale.width, this.scale.height);

    this.bg = this.add.image(this.vp.centerX, this.vp.centerY, 'cover_color').setOrigin(0.5).setTint(0x6e85a1);

    this.titleTxt = this.add.text(this.vp.centerX, 82, this.i18n.t('worlds'), {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '56px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 10,
    }).setOrigin(0.5);

    // Back to Menu button
    this.backBtn = this.add.container(this.vp.insets.left + 135, 82);
    const bImg = this.add.image(0, 0, 'ui', 'btn_red').setScale(0.76, 0.78).setInteractive({ useHandCursor: true });
    const bTxt = this.add.text(0, -3, `◀ ${this.i18n.t('menu')}`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '24px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 5,
    }).setOrigin(0.5);
    this.backBtn.add([bImg, bTxt]);
    bImg.on('pointerdown', () => {
      audioManager.playSfx('ui_click');
      this.scene.start('MainMenuScene');
    });

    this.worldTabGroup = this.add.container(0, 0);
    this.stageCardGroup = this.add.container(0, 0);

    this.buildWorldTabs();
    this.buildStageCards();
    this.layout(this.vp);

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
    });
  }

  buildWorldTabs() {
    this.worldTabGroup.removeAll(true);
    const spacing = 365;
    const startX = this.vp.centerX - spacing * 1.5;

    CONFIG.worlds.forEach((w, idx) => {
      const tx = startX + idx * spacing;
      const active = this.selectedWorld === w.id;
      const btn = this.add.image(tx, 210, 'ui', active ? 'btn_gold' : 'btn_blue')
        .setScale(1.18, 0.92)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add.text(tx, 206, `${w.id}. ${this.i18n.t(w.key)}`, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
        stroke: '#1b1420',
        strokeThickness: 6,
      }).setOrigin(0.5);
      btn.on('pointerdown', () => {
        audioManager.playSfx('ui_click');
        this.selectedWorld = w.id;
        this.buildWorldTabs();
        this.buildStageCards();
      });
      this.worldTabGroup.add([btn, lbl]);
    });
  }

  buildStageCards() {
    this.stageCardGroup.removeAll(true);
    const worldLevels = LEVELS.filter((l) => l.world === this.selectedWorld);
    const spacing = 370;
    const startX = this.vp.centerX - spacing * 1.5;
    const unlockedIdx = saveManager.data.unlockedIndex || 0;

    worldLevels.forEach((lvl, idx) => {
      const cx = startX + idx * spacing;
      const cy = 580;
      const locked = lvl.index > unlockedIdx;
      const rec = saveManager.getStageRecord(lvl.id);

      const cardFrame = locked ? 'btn_wood' : (lvl.isBoss ? 'btn_red' : 'btn_green');
      const card = this.add.image(cx, cy, 'ui', cardFrame).setScale(1.12, 3.6);
      if (!locked) {
        card.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          audioManager.playSfx('ui_click');
          this.scene.start('GameScene', { stageIndex: lvl.index });
        });
      } else {
        card.setAlpha(0.65);
      }

      const stageName = lvl.isBoss ? `${lvl.world}-${this.i18n.t('boss')}` : `${lvl.world}-${lvl.stage}`;
      const title = this.add.text(cx, cy - 95, stageName, {
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: '46px',
        color: '#fff59d',
        stroke: '#1b1420',
        strokeThickness: 8,
      }).setOrigin(0.5);

      const elems = [card, title];

      if (locked) {
        elems.push(this.add.image(cx, cy + 12, 'ui', 'icon_lock').setScale(1.45));
      } else {
        // 3 Stars indicator
        for (let s = 0; s < 3; s++) {
          const sx = cx + (s - 1) * 62;
          const on = s < (rec.stars || 0);
          elems.push(this.add.image(sx, cy + 5, 'ui', on ? 'icon_star_on' : 'icon_star_off').setScale(1.05));
        }
        const bestTxt = this.add.text(cx, cy + 88, `${this.i18n.t('score')}: ${rec.bestScore || 0}`, {
          fontFamily: 'Arial Black, sans-serif',
          fontSize: '24px',
          color: '#ffffff',
          stroke: '#1b1420',
          strokeThickness: 5,
        }).setOrigin(0.5);
        elems.push(bestTxt);
      }

      this.stageCardGroup.add(elems);
    });
  }

  onResize(gameSize) {
    if (!this.cameras || !this.cameras.main) return;
    this.vp = applyCameraViewport(this.cameras.main, gameSize.width, gameSize.height);
    this.layout(this.vp);
    this.buildWorldTabs();
    this.buildStageCards();
  }

  layout(vp) {
    const s = Math.max(vp.viewW / 1920, vp.viewH / 1080);
    this.bg.setPosition(vp.centerX, vp.centerY).setScale(s);
    this.titleTxt.setPosition(vp.centerX, 82);
    this.backBtn.setPosition(vp.insets.left + 135, 82);
  }
}
