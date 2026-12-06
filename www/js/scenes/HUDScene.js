import { CONFIG } from '../config.js';
import { LEVELS } from '../data/levels/index.js';
import { inputManager } from '../systems/InputManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { saveManager } from '../systems/SaveManager.js';
import { platformBridge } from '../systems/PlatformBridge.js';
import { applyCameraViewport } from '../systems/ViewportManager.js';

/**
 * HUDScene — Always-on corner-pinned overlay with notch safe-area insets:
 * - Top-Left: 3 beating hearts (shrink/vanish on loss), stage tag, Boss HP bar
 * - Top-Center: Bonus Clock + remaining countdown timer
 * - Top-Right: Score + Fullscreen/Landscape button strictly BELOW Score (auto-hidden on native!) + Pause/Sound
 * - Bottom-Center: Iconic 6-stage MUSCLE ARM (KAS KOLU) indicator
 * - Bottom-Left & Bottom-Right: Multi-touch D-Pad + JUMP & PUNCH buttons (visible on PC too!)
 */
export class HUDScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HUDScene' });
  }

  init(data) {
    this.gameScene = data.gameScene;
  }

  create() {
    this.i18n = this.registry.get('i18n');
    this.vp = applyCameraViewport(this.cameras.main, this.scale.width, this.scale.height);

    // Enable multi-touch pointers (up to 4 simultaneous fingers!)
    this.input.addPointer(3);
    this.pointerControls = new Map();

    // ---- TOP-LEFT: 3 BEATING HEARTS + STAGE BADGE ----
    this.hearts = [];
    this.prevLives = CONFIG.player.maxLives;
    for (let i = 0; i < CONFIG.player.maxLives; i++) {
      const h = this.add.image(0, 0, 'ui', 'heart_full').setScale(0.95).setDepth(50);
      this.hearts.push(h);
    }
    this.heartBeatTimer = 0;

    const lvl = this.gameScene.levelDef;
    const wKey = `world${lvl.world}`;
    const stTag = lvl.isBoss
      ? `${this.i18n.t(wKey)} • ${this.i18n.t('boss')}`
      : `${this.i18n.t(wKey)} ${lvl.world}-${lvl.stage}`;
    this.stageTxt = this.add.text(0, 0, stTag, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '26px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 6,
    }).setOrigin(0, 0.5).setDepth(50);

    // Boss HP Bar (shown only in boss fights!)
    this.bossBarContainer = this.add.container(0, 0).setDepth(55).setVisible(Boolean(lvl.isBoss));
    this.bossBarBg = this.add.rectangle(0, 0, 360, 26, 0x1b1420, 0.85).setOrigin(0, 0.5);
    this.bossBarFill = this.add.rectangle(4, 0, 352, 18, 0xe53935, 1).setOrigin(0, 0.5);
    this.bossBarLabel = this.add.text(0, -24, 'BLUTO', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '22px',
      color: '#ff8a80',
      stroke: '#1b1420',
      strokeThickness: 5,
    }).setOrigin(0, 0.5);
    this.bossBarContainer.add([this.bossBarBg, this.bossBarFill, this.bossBarLabel]);

    // ---- TOP-CENTER: BONUS CLOCK & COUNTDOWN ----
    this.clockIcon = this.add.image(0, 0, 'ui', 'bonus_clock').setScale(0.85).setDepth(50);
    this.timerTxt = this.add.text(0, 0, '150', {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '40px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(0, 0.5).setDepth(50);

    // ---- TOP-RIGHT: SCORE + FULLSCREEN BUTTON STRICTLY BELOW SCORE + PAUSE/SOUND ----
    this.scoreTxt = this.add.text(0, 0, `${this.i18n.t('score')}: 0`, {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '36px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(1, 0.5).setDepth(50);

    // Fullscreen button positioned strictly BELOW score, auto-hidden on native Capacitor app!
    this.fsBtn = null;
    if (!platformBridge.isNative()) {
      this.fsBtn = this.add.image(0, 0, 'ui', 'icon_fullscreen')
        .setScale(0.92)
        .setDepth(60)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          audioManager.playSfx('ui_click');
          platformBridge.toggleFullscreenLandscape();
        });
    }

    this.pauseBtn = this.add.image(0, 0, 'ui', 'icon_pause')
      .setScale(0.92)
      .setDepth(60)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        audioManager.playSfx('ui_click');
        this.togglePause();
      });

    this.soundBtn = this.add.image(0, 0, 'ui', audioManager.muted ? 'icon_sound_off' : 'icon_sound_on')
      .setScale(0.92)
      .setDepth(60)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const muted = audioManager.toggleMute();
        saveManager.setMuted(muted);
        this.soundBtn.setFrame(muted ? 'icon_sound_off' : 'icon_sound_on');
      });

    // ---- BOTTOM-CENTER: ICONIC 6-STAGE MUSCLE ARM (KAS KOLU) ----
    this.muscleArm = this.add.image(0, 0, 'ui', 'muscle_arm_1').setOrigin(0.5, 0.5).setScale(1.0).setDepth(55);
    this.superBadge = this.add.text(0, 0, this.i18n.t('superMode'), {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '26px',
      color: '#76ff5c',
      stroke: '#1b1420',
      strokeThickness: 7,
    }).setOrigin(0.5).setDepth(56).setVisible(false);

    // ---- BOTTOM-LEFT & BOTTOM-RIGHT TOUCH CONTROLS (VISIBLE ON PC TOO!) ----
    this.touchButtons = {};
    this.createTouchControl('left', 'touch_left', 1.0);
    this.createTouchControl('right', 'touch_right', 1.0);
    this.createTouchControl('up', 'touch_up', 0.92);
    this.createTouchControl('down', 'touch_down', 0.92);
    this.createTouchControl('jump', 'touch_jump', 1.04);
    this.createTouchControl('punch', 'touch_punch', 1.04);

    // Global pointer up / cancel release guard so buttons never stick!
    const releasePointer = (pointer) => {
      const ctrl = this.pointerControls.get(pointer.id);
      if (ctrl) {
        this.pointerControls.delete(pointer.id);
        this.syncTouchFromPointers();
      }
    };
    this.input.on('pointerup', releasePointer);
    this.input.on('pointerupoutside', releasePointer);
    this.input.on('gameout', () => {
      this.pointerControls.clear();
      this.syncTouchFromPointers();
    });

    // Dynamic Toast Banner (hints, checkpoint, secret found, Swee'Pea alert, Wimpy alert)
    this.toastTxt = this.add.text(0, 0, '', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '34px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 8,
      backgroundColor: '#1b142099',
      padding: { x: 22, y: 10 },
    }).setOrigin(0.5).setDepth(90).setAlpha(0);

    this.activeModal = null;

    this.layout(this.vp);
    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      inputManager.clearAll();
    });
  }

  createTouchControl(controlKey, frame, scale) {
    const btn = this.add.image(0, 0, 'ui', frame)
      .setScale(scale)
      .setAlpha(0.82)
      .setDepth(70)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerdown', (pointer) => {
      this.pointerControls.set(pointer.id, controlKey);
      this.syncTouchFromPointers();
    });
    btn.on('pointerover', (pointer) => {
      if (pointer.isDown) {
        this.pointerControls.set(pointer.id, controlKey);
        this.syncTouchFromPointers();
      }
    });
    btn.on('pointerout', (pointer) => {
      if (this.pointerControls.get(pointer.id) === controlKey) {
        this.pointerControls.delete(pointer.id);
        this.syncTouchFromPointers();
      }
    });

    this.touchButtons[controlKey] = { sprite: btn, baseScale: scale };
  }

  syncTouchFromPointers() {
    const activeSet = new Set(this.pointerControls.values());
    for (const [k, obj] of Object.entries(this.touchButtons)) {
      const pressed = activeSet.has(k);
      inputManager.setTouch(k, pressed);
      obj.sprite.setScale(pressed ? obj.baseScale * 0.90 : obj.baseScale);
      obj.sprite.setAlpha(pressed ? 1.0 : 0.78);
    }
  }

  showBannerToast(msg) {
    if (!this.toastTxt || !this.toastTxt.active) return;
    this.tweens.killTweensOf(this.toastTxt);
    this.toastTxt.setText(msg).setAlpha(1).setScale(0.85);
    this.tweens.add({
      targets: this.toastTxt,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.toastTxt,
          alpha: 0,
          delay: 2400,
          duration: 380,
        });
      },
    });
  }

  togglePause() {
    if (this.gameScene.stageEnded) return;
    const next = !this.gameScene.paused;
    this.gameScene.setPaused(next);
    if (next) {
      this.showPauseModal();
    } else if (this.activeModal) {
      this.activeModal.destroy();
      this.activeModal = null;
    }
  }

  clearModal() {
    if (this.activeModal) {
      this.activeModal.destroy();
      this.activeModal = null;
    }
  }

  makeModalButton(parent, x, y, frame, label, onClick) {
    const img = this.add.image(x, y, 'ui', frame).setScale(1.12, 0.96).setInteractive({ useHandCursor: true });
    const txt = this.add.text(x, y - 3, label, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '26px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 6,
    }).setOrigin(0.5);
    img.on('pointerdown', () => {
      audioManager.playSfx('ui_click');
      onClick();
    });
    parent.add([img, txt]);
  }

  showPauseModal() {
    this.clearModal();
    const vp = this.vp;
    const c = this.add.container(vp.centerX, vp.centerY).setDepth(150);
    c.add(this.add.rectangle(0, 0, vp.viewW, vp.viewH, 0x0b1c2c, 0.72).setInteractive());
    c.add(this.add.text(0, -190, this.i18n.t('pause'), {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '60px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 10,
    }).setOrigin(0.5));

    this.makeModalButton(c, 0, -55, 'btn_green', this.i18n.t('resume'), () => this.togglePause());
    this.makeModalButton(c, 0, 55, 'btn_gold', this.i18n.t('retry'), () => {
      this.clearModal();
      this.gameScene.scene.restart({ stageIndex: this.gameScene.stageIndex });
    });
    this.makeModalButton(c, 0, 165, 'btn_red', this.i18n.t('menu'), () => {
      this.clearModal();
      this.gameScene.scene.stop();
      this.scene.start('MainMenuScene');
    });
    this.activeModal = c;
  }

  showStageClearModal(baseScore, remainingSec, timeBonus, finalScore, stars) {
    this.clearModal();
    const vp = this.vp;
    const c = this.add.container(vp.centerX, vp.centerY).setDepth(150);
    c.add(this.add.rectangle(0, 0, vp.viewW, vp.viewH, 0x0b1c2c, 0.76).setInteractive());
    c.add(this.add.text(0, -245, this.i18n.t('stageClear'), {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '64px',
      color: '#76ff5c',
      stroke: '#1b1420',
      strokeThickness: 10,
    }).setOrigin(0.5));

    // Earned 1-3 Stars
    for (let i = 0; i < 3; i++) {
      const st = this.add.image((i - 1) * 96, -135, 'ui', i < stars ? 'icon_star_on' : 'icon_star_off').setScale(0.1);
      c.add(st);
      this.tweens.add({ targets: st, scaleX: 1.55, scaleY: 1.55, delay: 180 + i * 220, duration: 300, ease: 'Back.easeOut' });
    }

    const bonusTxt = this.add.text(0, -20, `${this.i18n.t('timeBonus')}: ${remainingSec}s × ${CONFIG.scores.timeBonusPerSec} = +0`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '32px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 7,
    }).setOrigin(0.5);
    const totalTxt = this.add.text(0, 40, `${this.i18n.t('totalScore')}: ${baseScore}`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '42px',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(0.5);
    c.add([bonusTxt, totalTxt]);

    // Animate remaining time bonus counting up into total score with bonus_tick SFX!
    const counter = { val: 0 };
    let lastTick = 0;
    this.tweens.add({
      targets: counter,
      val: timeBonus,
      duration: Math.min(1400, Math.max(400, remainingSec * 15)),
      onUpdate: () => {
        const cur = Math.round(counter.val);
        bonusTxt.setText(`${this.i18n.t('timeBonus')}: +${cur}`);
        totalTxt.setText(`${this.i18n.t('totalScore')}: ${baseScore + cur}`);
        if (this.time.now - lastTick > 95) {
          lastTick = this.time.now;
          audioManager.playSfx('bonus_tick', { volume: 0.45 });
        }
      },
      onComplete: () => {
        bonusTxt.setText(`${this.i18n.t('timeBonus')}: +${timeBonus}`);
        totalTxt.setText(`${this.i18n.t('totalScore')}: ${finalScore}`);
      },
    });

    const hasNext = this.gameScene.stageIndex + 1 < LEVELS.length;
    if (hasNext) {
      this.makeModalButton(c, 0, 155, 'btn_green', this.i18n.t('next'), () => {
        this.clearModal();
        this.gameScene.scene.restart({ stageIndex: this.gameScene.stageIndex + 1 });
      });
    }
    this.makeModalButton(c, 0, 260, 'btn_blue', this.i18n.t('menu'), () => {
      this.clearModal();
      this.gameScene.scene.stop();
      this.scene.start('MainMenuScene');
    });
    this.activeModal = c;
  }

  showGameOverModal() {
    this.clearModal();
    const vp = this.vp;
    const c = this.add.container(vp.centerX, vp.centerY).setDepth(150);
    c.add(this.add.rectangle(0, 0, vp.viewW, vp.viewH, 0x0b1c2c, 0.78).setInteractive());
    c.add(this.add.text(0, -210, this.i18n.t('gameOver'), {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '66px',
      color: '#ff5252',
      stroke: '#1b1420',
      strokeThickness: 10,
    }).setOrigin(0.5));

    // Rewarded Ad "Watch Ad to Continue" restores full lives at checkpoint!
    this.makeModalButton(c, 0, -55, 'btn_gold', this.i18n.t('watchAdContinue'), async () => {
      const granted = await platformBridge.showRewardedContinue();
      if (granted) {
        this.clearModal();
        this.gameScene.continueAfterRewardedAd();
      }
    });
    this.makeModalButton(c, 0, 55, 'btn_green', this.i18n.t('retry'), () => {
      this.clearModal();
      this.gameScene.scene.restart({ stageIndex: this.gameScene.stageIndex });
    });
    this.makeModalButton(c, 0, 165, 'btn_red', this.i18n.t('menu'), () => {
      this.clearModal();
      this.gameScene.scene.stop();
      this.scene.start('MainMenuScene');
    });
    this.activeModal = c;
  }

  showFinalVictoryModal(finalScore, timeBonus, stars) {
    this.clearModal();
    const vp = this.vp;
    const c = this.add.container(vp.centerX, vp.centerY).setDepth(150);
    c.add(this.add.rectangle(0, 0, vp.viewW, vp.viewH, 0x0b1c2c, 0.80).setInteractive());
    c.add(this.add.text(0, -255, this.i18n.t('victoryTitle'), {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '68px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 10,
    }).setOrigin(0.5));
    c.add(this.add.text(0, -165, this.i18n.t('victorySub'), {
      fontFamily: 'Segoe UI, Arial, sans-serif',
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#1b1420',
      strokeThickness: 6,
      align: 'center',
      wordWrap: { width: 960 },
    }).setOrigin(0.5));

    for (let i = 0; i < 3; i++) {
      c.add(this.add.image((i - 1) * 96, -55, 'ui', i < stars ? 'icon_star_on' : 'icon_star_off').setScale(1.55));
    }
    c.add(this.add.text(0, 55, `${this.i18n.t('totalScore')}: ${finalScore} (+${timeBonus})`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '40px',
      color: '#76ff5c',
      stroke: '#1b1420',
      strokeThickness: 8,
    }).setOrigin(0.5));

    this.makeModalButton(c, 0, 185, 'btn_green', this.i18n.t('menu'), () => {
      this.clearModal();
      this.gameScene.scene.stop();
      this.scene.start('MainMenuScene');
    });
    this.activeModal = c;
  }

  onResize(gameSize) {
    if (!this.cameras || !this.cameras.main) return;
    this.vp = applyCameraViewport(this.cameras.main, gameSize.width, gameSize.height);
    this.layout(this.vp);
  }

  layout(vp) {
    const L = vp.insets.left;
    const R = vp.viewW - vp.insets.right;
    const T = vp.insets.top;
    const B = vp.viewH - vp.insets.bottom;

    // Top-Left: 3 beating hearts + stage label + Boss bar
    this.hearts.forEach((h, i) => h.setPosition(L + 36 + i * 68, T + 38));
    this.stageTxt.setPosition(L + 8, T + 96);
    this.bossBarContainer.setPosition(L + 8, T + 158);

    // Top-Center: Bonus Clock + Timer
    this.clockIcon.setPosition(vp.centerX - 64, T + 40);
    this.timerTxt.setPosition(vp.centerX - 24, T + 40);

    // Top-Right: Score -> Fullscreen button strictly BELOW Score -> Pause & Sound beside it!
    this.scoreTxt.setPosition(R - 10, T + 38);
    if (this.fsBtn) {
      this.fsBtn.setPosition(R - 42, T + 112);
      this.pauseBtn.setPosition(R - 130, T + 112);
      this.soundBtn.setPosition(R - 218, T + 112);
    } else {
      // Native Capacitor App: fullscreen button hidden cleanly!
      this.pauseBtn.setPosition(R - 42, T + 112);
      this.soundBtn.setPosition(R - 130, T + 112);
    }

    // Bottom-Center: Iconic 6-stage Muscle Arm meter!
    this.muscleArm.setPosition(vp.centerX, B - 62);
    this.superBadge.setPosition(vp.centerX, B - 128);

    // Bottom-Left: Touch D-Pad (Left, Right, Up, Down)
    const dpadCx = L + 188;
    const dpadCy = B - 162;
    this.touchButtons.left.sprite.setPosition(dpadCx - 118, dpadCy);
    this.touchButtons.right.sprite.setPosition(dpadCx + 118, dpadCy);
    this.touchButtons.up.sprite.setPosition(dpadCx, dpadCy - 108);
    this.touchButtons.down.sprite.setPosition(dpadCx, dpadCy + 108);

    // Bottom-Right: Touch PUNCH & JUMP buttons
    this.touchButtons.punch.sprite.setPosition(R - 255, B - 125);
    this.touchButtons.jump.sprite.setPosition(R - 95, B - 185);

    // Toast
    this.toastTxt.setPosition(vp.centerX, T + 158);
  }

  update(time, deltaMs) {
    const gs = this.gameScene;
    if (!gs || !gs.player) return;

    const dt = deltaMs * 0.001;
    const lives = gs.player.lives;

    // 3 Beating Hearts + shrink-pop animation when a life is lost!
    this.heartBeatTimer += dt;
    const beatFrame = (Math.sin(this.heartBeatTimer * 6.5) > 0.55) ? 'heart_beat' : 'heart_full';
    if (lives < this.prevLives) {
      for (let i = lives; i < this.prevLives; i++) {
        const lostHeart = this.hearts[i];
        if (lostHeart) {
          this.tweens.add({
            targets: lostHeart,
            scaleX: 0.1,
            scaleY: 0.1,
            duration: 280,
            onComplete: () => {
              lostHeart.setFrame('heart_empty').setScale(0.85);
            },
          });
        }
      }
    }
    this.prevLives = lives;
    for (let i = 0; i < this.hearts.length; i++) {
      if (i < lives) {
        this.hearts[i].setFrame(beatFrame).setScale(0.95);
      } else if (this.hearts[i].frame.name !== 'heart_empty' && !this.tweens.isTweening(this.hearts[i])) {
        this.hearts[i].setFrame('heart_empty').setScale(0.85);
      }
    }

    // Bonus Timer & Score
    const sec = Math.max(0, Math.ceil(gs.timeLeft));
    this.timerTxt.setText(`${sec}`);
    this.timerTxt.setColor(sec <= 20 ? '#ff5252' : '#ffffff');
    this.scoreTxt.setText(`${this.i18n.t('score')}: ${gs.score}`);

    // Iconic 6-Stage Muscle Arm Gauge (KAS KOLU)
    const mStage = gs.player.muscleStage;
    const targetFrame = `muscle_arm_${mStage}`;
    if (this.muscleArm.frame.name !== targetFrame) {
      this.muscleArm.setFrame(targetFrame);
      this.tweens.add({ targets: this.muscleArm, scaleX: 1.18, scaleY: 1.18, duration: 140, yoyo: true });
    }
    if (gs.player.superTimer > 0) {
      this.superBadge.setVisible(true).setText(`${this.i18n.t('superMode')} ${Math.ceil(gs.player.superTimer)}s`);
      this.muscleArm.setScale(1.06 + Math.sin(time * 0.015) * 0.07);
    } else {
      this.superBadge.setVisible(false);
    }

    // Boss HP Bar
    if (gs.boss && this.bossBarContainer.visible) {
      const ratio = Phaser.Math.Clamp(gs.boss.hp / Math.max(1, gs.boss.maxHp), 0, 1);
      this.bossBarFill.width = 352 * ratio;
    }
  }
}
