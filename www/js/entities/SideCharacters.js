import { CONFIG } from '../config.js';
import { audioManager } from '../systems/AudioManager.js';

/**
 * Side Characters Controller:
 * - Swee'Pea: crawls toward edges, cries near edge; Popeye catches & delivers to crib.
 *             Falling off edge costs 1 life & respawns at checkpoint!
 * - Wimpy: blocks path until Popeye delivers all required hamburgers -> eats & steps aside!
 * - Jeep (Eugene the Jeep): appears with sparkle shimmer; passing nearby awards bonus +1000!
 * - Olive Oyl: awaits rescue in cage; freed upon Final Boss victory!
 */
export class SideCharacters {
  constructor(scene) {
    this.scene = scene;
    this.sweepeas = [];
    this.wimpies = [];
    this.jeeps = [];
    this.olive = null;
  }

  spawnFromLevel(levelDef) {
    const T = CONFIG.tileSize;
    for (const npc of (levelDef.npcs || [])) {
      if (npc.type === 'sweepea') {
        this.spawnSweepea(npc, T);
      } else if (npc.type === 'wimpy') {
        this.spawnWimpy(npc, T);
      } else if (npc.type === 'jeep') {
        this.spawnJeep(npc, T);
      }
    }
    if (levelDef.oliveSpawn) {
      this.spawnOlive(levelDef.oliveSpawn.tx * T + T * 0.5, levelDef.oliveSpawn.ty * T + T);
    }
  }

  spawnSweepea(def, T) {
    const startX = def.tx * T + T * 0.5;
    const startY = def.ty * T + T;
    const cribX = def.cribTx * T + T * 0.5;
    const cribY = def.cribTy * T + T;

    const crib = this.scene.add.image(cribX, cribY, 'objects', 'baby_crib').setOrigin(0.5, 0.92).setDepth(18);
    const sprite = this.scene.add.sprite(startX, startY, 'npcs', 'sweepea_crawl_0').setOrigin(0.5, 0.93).setScale(0.75).setDepth(27);
    sprite.play('sweepea_crawl');

    this.sweepeas.push({
      sprite,
      crib,
      guide: this.createGuideArrow(),
      toastTimer: 0,
      startX,
      startY,
      cribX,
      cribY,
      edgeX: def.edgeX * T,
      crawlSpeed: 42,
      state: 'crawling', // crawling | carried | rescued | fallen
      cryCooldown: 0,
      activated: false,
    });
  }

  /** Bouncing yellow arrow that points down at the crib (or toward it from the screen edge). */
  createGuideArrow() {
    const g = this.scene.add.graphics().setDepth(45).setVisible(false);
    const pts = [
      { x: -22, y: -70 }, { x: 22, y: -70 }, { x: 22, y: -30 },
      { x: 44, y: -30 }, { x: 0, y: 0 }, { x: -44, y: -30 }, { x: -22, y: -30 },
    ];
    g.fillStyle(0xffeb3b, 1);
    g.lineStyle(7, 0x1b1420, 1);
    g.fillPoints(pts, true);
    g.strokePoints(pts, true);
    return g;
  }

  updateGuideArrow(sp, dt) {
    const g = sp.guide;
    g.setVisible(true);
    const view = this.scene.cameras.main.worldView;
    const bob = Math.sin(this.scene.time.now * 0.008) * 14;
    const targetX = sp.cribX;
    const targetY = sp.cribY - 120;
    const margin = 90;
    const onScreen = targetX > view.x + margin && targetX < view.right - margin
      && targetY > view.y + margin && targetY < view.bottom - margin;

    if (onScreen) {
      g.setPosition(targetX, targetY + bob).setRotation(0).setScale(1);
    } else {
      // Pin to the screen edge, pointing toward the crib
      const cx = Phaser.Math.Clamp(targetX, view.x + margin, view.right - margin);
      const cy = Phaser.Math.Clamp(targetY, view.y + margin + 60, view.bottom - margin);
      const ang = Phaser.Math.Angle.Between(cx, cy, targetX, targetY);
      g.setPosition(cx, cy).setRotation(ang - Math.PI / 2).setScale(0.85 + Math.abs(bob) * 0.006);
    }

    // Repeat the delivery hint while Popeye is still far from the crib
    sp.toastTimer -= dt;
    if (sp.toastTimer <= 0 && Math.abs(this.scene.player.sprite.x - sp.cribX) > 300) {
      sp.toastTimer = 6;
      this.scene.showToast('deliverSweepea');
    }
  }

  spawnWimpy(def, T) {
    const x = def.tx * T + T * 0.5;
    const y = def.ty * T + T;
    const sprite = this.scene.physics.add.sprite(x, y, 'npcs', 'wimpy_ask_burger_0').setOrigin(0.5, 0.93).setDepth(26);
    sprite.body.setAllowGravity(false);
    sprite.body.setImmovable(true);
    sprite.body.setSize(76, 155);
    sprite.body.setOffset(42, 14);
    sprite.play('wimpy_ask_burger');

    // Floating burger icon + count label above Wimpy
    const badge = this.scene.add.text(x, y - 165, `🍔 0/${def.burgersNeeded || 3}`, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '26px',
      color: '#fff59d',
      stroke: '#1b1420',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(40);

    const wimpy = {
      sprite,
      badge,
      burgersNeeded: def.burgersNeeded || 3,
      cleared: false,
    };
    this.wimpies.push(wimpy);

    // Solid collider blocks Popeye until burgers are delivered!
    wimpy.collider = this.scene.physics.add.collider(this.scene.player.sprite, sprite, () => {
      if (wimpy.cleared) return;
      if (this.scene.burgersCollected >= wimpy.burgersNeeded) {
        this.feedWimpy(wimpy);
      } else {
        this.scene.showToast('needBurgers');
      }
    });
  }

  feedWimpy(wimpy) {
    if (wimpy.cleared) return;
    wimpy.cleared = true;
    if (wimpy.collider) wimpy.collider.active = false;
    wimpy.sprite.body.enable = false;
    wimpy.badge.setText('😋 OK!');
    audioManager.playSfx('burger', { volume: 0.85 });
    this.scene.addScore(CONFIG.scores.wimpyFed, wimpy.sprite.x, wimpy.sprite.y - 140);
    wimpy.sprite.play('wimpy_eat');
    this.scene.time.delayedCall(900, () => {
      if (!wimpy.sprite.active) return;
      wimpy.sprite.play('wimpy_step_aside');
      this.scene.tweens.add({
        targets: [wimpy.sprite, wimpy.badge],
        y: '-=48',
        alpha: 0.65,
        duration: 600,
        onComplete: () => wimpy.badge.destroy(),
      });
    });
  }

  spawnJeep(def, T) {
    const x = def.tx * T + T * 0.5;
    const y = def.ty * T + T;
    const trail = this.scene.add.image(x, y - 24, 'objects', 'jeep_trail').setAlpha(0.75).setDepth(16);
    const sprite = this.scene.add.sprite(x, y, 'npcs', 'jeep_appear_0').setOrigin(0.5, 0.93).setScale(0.85).setDepth(26);
    sprite.setVisible(false);

    this.jeeps.push({
      sprite,
      trail,
      x,
      y,
      state: 'waiting', // waiting | active | collected
    });
  }

  spawnOlive(x, y) {
    const cage = this.scene.add.image(x, y, 'objects', 'cage_closed').setOrigin(0.5, 0.94).setDepth(24);
    const sprite = this.scene.add.sprite(x, y - 8, 'npcs', 'olive_cage_wait_0').setOrigin(0.5, 0.93).setScale(0.92).setDepth(23);
    sprite.play('olive_call_help');

    this.olive = {
      sprite,
      cage,
      hideForKidnap: () => {
        sprite.setVisible(false);
        cage.setFrame('cage_open');
      },
      rescue: () => {
        audioManager.playSfx('cage_open', { volume: 0.9 });
        cage.setFrame('cage_open');
        sprite.setVisible(true);
        sprite.play('olive_joy');
        this.scene.spawnParticles('fx_spark', x, y - 90, 18, 0xffeb3b);
      },
    };
    this.scene.oliveNpc = this.olive;
  }

  resetSweepeasOnRespawn() {
    for (const sp of this.sweepeas) {
      if (sp.state === 'rescued') continue;
      sp.guide.setVisible(false);
      sp.state = 'crawling';
      sp.activated = false;
      sp.sprite.setVisible(true);
      sp.sprite.setPosition(sp.startX, sp.startY);
      sp.sprite.play('sweepea_crawl', true);
      if (this.scene.player.carryingBaby === sp) {
        this.scene.player.carryingBaby = null;
      }
    }
  }

  update(dt, player) {
    const px = player.sprite.x;
    const py = player.sprite.y;

    // Update Wimpy badge counters
    for (const w of this.wimpies) {
      if (!w.cleared && w.badge.active) {
        w.badge.setText(`🍔 ${Math.min(this.scene.burgersCollected, w.burgersNeeded)}/${w.burgersNeeded}`);
        // Auto-feed if Popeye walks close with enough burgers!
        if (this.scene.burgersCollected >= w.burgersNeeded && Math.abs(px - w.sprite.x) < 110 && Math.abs(py - w.sprite.y) < 110) {
          this.feedWimpy(w);
        }
      }
    }

    // Update Swee'Pea rescue logic
    for (const sp of this.sweepeas) {
      if (sp.state === 'rescued' || sp.state === 'fallen') continue;

      if (sp.state === 'crawling') {
        // Start crawling only once Popeye is near enough to see & save Swee'Pea!
        if (!sp.activated) {
          if (Math.abs(px - sp.sprite.x) < 620) {
            sp.activated = true;
            this.scene.showToast('saveSweepea');
            audioManager.playSfx('baby_cry', { volume: 0.65 });
          }
          continue;
        }

        sp.sprite.x += sp.crawlSpeed * dt;
        sp.cryCooldown -= dt;
        if (sp.edgeX - sp.sprite.x < 160 && sp.cryCooldown <= 0) {
          sp.cryCooldown = 2.2;
          sp.sprite.play('sweepea_cry', true);
          audioManager.playSfx('baby_cry', { volume: 0.72 });
        }

        // Catch Swee'Pea!
        if (Math.abs(px - sp.sprite.x) < 76 && Math.abs(py - sp.sprite.y) < 110 && !player.dead) {
          sp.state = 'carried';
          sp.sprite.setVisible(false);
          player.carryingBaby = sp;
          audioManager.playSfx('baby_laugh', { volume: 0.8 });
          sp.toastTimer = 0; // show the hint immediately
          continue;
        }

        // Fell off the edge -> lose 1 life & respawn from checkpoint!
        if (sp.sprite.x >= sp.edgeX) {
          sp.state = 'fallen';
          audioManager.playSfx('baby_cry', { volume: 0.9 });
          this.scene.tweens.add({
            targets: sp.sprite,
            y: sp.sprite.y + 260,
            angle: 60,
            duration: 500,
            onComplete: () => {
              this.scene.onSweepeaFell();
            },
          });
        }
      } else if (sp.state === 'carried') {
        this.updateGuideArrow(sp, dt);
        // Check drop-off at safe crib
        if (Math.abs(px - sp.cribX) < 88 && Math.abs(py - sp.cribY) < 115) {
          sp.state = 'rescued';
          sp.guide.setVisible(false);
          player.carryingBaby = null;
          sp.sprite.setVisible(true);
          sp.sprite.setPosition(sp.cribX, sp.cribY - 12);
          sp.sprite.play('sweepea_laugh', true);
          audioManager.playSfx('baby_laugh', { volume: 0.85 });
          this.scene.addScore(CONFIG.scores.sweepeaRescue, sp.cribX, sp.cribY - 110);
          this.scene.spawnParticles('fx_spark', sp.cribX, sp.cribY - 40, 12, 0xfff176);
        }
      }
    }

    // Update Eugene the Jeep appearances & bonus!
    for (const jp of this.jeeps) {
      if (jp.state === 'collected') continue;
      const dist = Phaser.Math.Distance.Between(px, py - 70, jp.x, jp.y - 40);
      if (jp.state === 'waiting' && dist < 520) {
        jp.state = 'active';
        jp.sprite.setVisible(true);
        jp.sprite.play('jeep_appear');
        audioManager.playSfx('jeep_appear', { volume: 0.65 });
        jp.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          if (jp.state === 'active') jp.sprite.play('jeep_jump');
        });
      } else if (jp.state === 'active' && dist < 110) {
        jp.state = 'collected';
        audioManager.playSfx('jeep_chirp', { volume: 0.85 });
        this.scene.addScore(CONFIG.scores.jeepBonus, jp.x, jp.y - 120);
        this.scene.showToast('jeepBonus');
        this.scene.spawnParticles('fx_spark', jp.x, jp.y - 50, 14, 0xffeb3b);
        jp.sprite.play('jeep_vanish');
        jp.trail.destroy();
        jp.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => jp.sprite.destroy());
      }
    }
  }
}
