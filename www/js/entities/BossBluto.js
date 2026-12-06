import { CONFIG } from '../config.js';
import { BOSSES } from '../data/enemies.js';
import { audioManager } from '../systems/AudioManager.js';
import { spriteRect, bodyRect, frontRect, overlaps } from '../systems/Hitbox.js';

/**
 * Boss Bluto — Drives all 4 World Boss Showdowns:
 * - W1 Shipyard: club swing (crouch!), charge rush (jump!), deflectable barrel throw, 3-hit stun, flees w/ Olive!
 * - W2 Jungle: leaps between treetops & slams onto expanding ground shadow!
 * - W3 Spinach Factory: steals spinach to boost power; Popeye grabs spinach to equalize!
 * - W4 Construction Final Boss: 3 escalating phases (faster + unlocks moves) -> unlocks Olive's cage!
 */
export class BossBluto {
  constructor(scene, bossId, tx, ty, diffPreset) {
    this.scene = scene;
    this.def = BOSSES[bossId] || BOSSES.bluto_w1;
    this.diff = diffPreset;

    const T = CONFIG.tileSize;
    this.sprite = scene.physics.add.sprite(tx * T + T * 0.5, ty * T + T, 'bluto', 'idle_0');
    this.sprite.setOrigin(0.5, 0.94);
    this.sprite.setScale(1.08);
    this.sprite.setDepth(28);

    this.body = this.sprite.body;
    this.body.setSize(this.def.bodyW, this.def.bodyH, false);
    this.body.setOffset((this.sprite.width - this.def.bodyW) * 0.5, this.sprite.height * 0.94 - this.def.bodyH);
    this.body.setGravityY(CONFIG.player.gravity);
    this.body.setCollideWorldBounds(true);

    this.maxHp = Math.max(6, Math.round(this.def.hp * (diffPreset?.enemyHpScale || 1)));
    this.hp = this.maxHp;
    this.hitCounter = 0;
    this.facing = -1;
    this.sprite.setFlipX(true);

    this.state = 'idle'; // idle | telegraph | club | charge | throw | leap_up | leap_slam | stunned | spinach_power | defeated | escape
    this.stateTimer = 1.1;
    this.patternIndex = 0;
    this.poweredTimer = 0;
    this.slamTargetX = this.sprite.x;
    this.slamShadow = null;
    this.hurtCooldown = 0;

    this.hurtRect = new Phaser.Geom.Rectangle();
    this.attackRect = new Phaser.Geom.Rectangle();

    this.sprite.play('bluto_idle');
  }

  /** Visible-pixel rectangle of Bluto's current frame (punch target). */
  getHurtRect() {
    return spriteRect(this.sprite, 0.12, 0.06, this.hurtRect);
  }

  /** Damage box for Bluto's own body (charge contact). */
  getBodyRect() {
    return bodyRect(this.body, 0.08, this.attackRect);
  }

  getPhaseConfig() {
    if (!this.def.phases) {
      return { speedMult: 1.0, patterns: this.def.patterns };
    }
    const ratio = this.hp / this.maxHp;
    for (const p of this.def.phases) {
      if (ratio >= p.minHpRatio) return p;
    }
    return this.def.phases[this.def.phases.length - 1];
  }

  takeDamage(dmg, sourceX, fromDeflect = false) {
    if (this.state === 'defeated' || this.state === 'escape') return false;
    if (this.hurtCooldown > 0 && !fromDeflect) return false;

    // World 3 gimmick: when Bluto has spinach power, normal weak punches do half unless Popeye is powered!
    let effDmg = dmg;
    if (this.poweredTimer > 0 && !fromDeflect && this.scene.player.muscleStage < 3) {
      effDmg = 1;
      this.scene.showToast('needSpinach');
    }

    this.hp = Math.max(0, this.hp - effDmg);
    this.hurtCooldown = 0.25;
    this.hitCounter += fromDeflect ? 3 : 1;

    this.scene.spawnParticles('fx_pow', this.sprite.x, this.sprite.y - 110, 1);
    this.scene.spawnParticles('fx_spark', this.sprite.x, this.sprite.y - 110, 10);
    audioManager.playSfx('hit', { volume: 0.9 });
    this.scene.addScore(CONFIG.scores.bossHit, this.sprite.x, this.sprite.y - 150);
    this.scene.cameras.main.shake(150, 0.008);

    if (this.hp <= 0) {
      this.onDefeated();
      return true;
    }

    // Every 3 hits -> STUNNED!
    if (this.hitCounter >= this.def.hitsToStun && this.state !== 'stunned') {
      this.hitCounter = 0;
      this.state = 'stunned';
      this.stateTimer = this.def.stunDuration;
      this.body.setVelocity(0, 0);
      this.sprite.play('bluto_stunned', true);
      audioManager.playSfx('knockdown', { volume: 0.85 });
      return true;
    }

    this.sprite.setTint(0xff8a80);
    this.scene.time.delayedCall(150, () => {
      if (this.sprite && this.sprite.active) this.sprite.clearTint();
    });
    return true;
  }

  onDefeated() {
    this.state = 'defeated';
    this.body.setVelocity(0, 0);
    this.sprite.clearTint();
    this.sprite.play('bluto_defeat', true);
    audioManager.playSfx('explosion', { volume: 0.75 });
    this.scene.addScore(CONFIG.scores.bossDefeat, this.sprite.x, this.sprite.y - 160);

    if (this.def.escapesWithOlive) {
      // Worlds 1-3: Bluto gets back up, grabs Olive over his shoulder and sprints off screen!
      this.scene.time.delayedCall(1200, () => {
        if (!this.sprite || !this.sprite.active) return;
        this.state = 'escape';
        this.facing = 1;
        this.sprite.setFlipX(false);
        this.body.setCollideWorldBounds(false);
        this.sprite.play('bluto_carry_olive', true);
        if (this.scene.oliveNpc) this.scene.oliveNpc.hideForKidnap();
        this.scene.showToast('blutoEscaped');
        this.scene.time.delayedCall(1600, () => {
          this.scene.completeStage();
        });
      });
    } else {
      // World 4 Final Boss: Olive's cage pops open -> Joyful Ending!
      this.scene.time.delayedCall(1100, () => {
        this.scene.triggerFinalOliveRescue();
      });
    }
  }

  update(dt, player) {
    if (!this.sprite.active) return;
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);

    if (this.poweredTimer > 0) {
      this.poweredTimer = Math.max(0, this.poweredTimer - dt);
      this.sprite.setTint(Math.floor(this.poweredTimer * 10) % 2 === 0 ? 0x80ff66 : 0xffffff);
      if (this.poweredTimer <= 0) this.sprite.clearTint();
    }

    if (this.state === 'escape') {
      this.body.setVelocityX(440);
      return;
    }
    if (this.state === 'defeated') return;

    const phase = this.getPhaseConfig();
    const spdScale = (this.diff?.enemySpeedScale || 1) * phase.speedMult * (this.poweredTimer > 0 ? 1.18 : 1.0);
    const dx = player.sprite.x - this.sprite.x;

    if (this.state === 'stunned') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.6;
        this.sprite.play('bluto_idle', true);
      }
      return;
    }

    if (this.state === 'idle') {
      this.facing = dx >= 0 ? 1 : -1;
      this.sprite.setFlipX(this.facing < 0);
      // Pace menacingly toward player
      this.body.setVelocityX(Math.abs(dx) > 220 ? this.facing * this.def.speed * spdScale * 0.7 : 0);
      this.sprite.play(Math.abs(this.body.velocity.x) > 20 ? 'bluto_walk' : 'bluto_idle', true);

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const patterns = phase.patterns;
        const nextMove = patterns[this.patternIndex % patterns.length];
        this.patternIndex += 1;
        this.startTelegraph(nextMove, player);
      }
      return;
    }

    if (this.state === 'telegraph') {
      this.stateTimer -= dt;
      this.sprite.x += Math.sin(this.scene.time.now * 0.06) * 1.8;
      if (this.stateTimer <= 0) {
        this.sprite.clearTint();
        this.executePattern(this.pendingMove, player, spdScale);
      }
      return;
    }

    if (this.state === 'club') {
      this.stateTimer -= dt;
      // Active club swing arc at HEAD HEIGHT (Popeye CROUCHES to dodge cleanly!)
      if (this.stateTimer > 0.14 && this.stateTimer < 0.34) {
        // Club sweeps the upper 42% of Bluto's height -> a crouched Popeye's lower hurtbox slips under it
        frontRect(this.body, this.facing, 120 * this.sprite.scaleX, 0.0, 0.42, this.attackRect);
        if (overlaps(this.attackRect, player.getHurtRect())) {
          player.takeHit(this.sprite.x, true);
        }
      }
      if (this.stateTimer <= 0) {
        this.finishMove(0.85 / spdScale);
      }
      return;
    }

    if (this.state === 'charge') {
      this.stateTimer -= dt;
      this.body.setVelocityX(this.facing * this.def.chargeSpeed * spdScale);
      if (overlaps(this.getBodyRect(), player.getHurtRect())) {
        player.takeHit(this.sprite.x, true);
      }
      if (this.stateTimer <= 0 || (this.facing > 0 && this.body.blocked.right) || (this.facing < 0 && this.body.blocked.left)) {
        this.body.setVelocityX(0);
        this.finishMove(0.95 / spdScale);
      }
      return;
    }

    if (this.state === 'throw') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.finishMove(0.9 / spdScale);
      }
      return;
    }

    if (this.state === 'leap_up') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        // Hover off top & lock target shadow over Popeye!
        this.slamTargetX = Phaser.Math.Clamp(player.sprite.x, 180, this.scene.levelPixelWidth - 180);
        this.sprite.setPosition(this.slamTargetX, 120);
        this.body.setVelocity(0, 0);
        this.body.allowGravity = false;
        this.state = 'leap_slam';
        this.stateTimer = 0.72; // clear shadow warning before slamming down!
        this.scene.showGroundShadow(this.slamTargetX, 15 * CONFIG.tileSize, 0.95);
        audioManager.playSfx('warning', { volume: 0.65 });
      }
      return;
    }

    if (this.state === 'leap_slam') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && !this.body.allowGravity) {
        this.body.allowGravity = true;
        this.body.setVelocity(0, 1080);
      }
      if (this.body.allowGravity && this.body.blocked.down) {
        audioManager.playSfx('anvil_clang', { volume: 0.85 });
        this.scene.cameras.main.shake(220, 0.012);
        this.scene.spawnParticles('fx_dust', this.sprite.x, this.sprite.y, 12);
        // Shockwave: a low band on the ground either side of the landing point
        this.attackRect.setTo(this.sprite.x - 135, this.sprite.y - 70, 270, 70);
        if (overlaps(this.attackRect, player.getHurtRect())) {
          player.takeHit(this.sprite.x, true);
        }
        this.finishMove(1.0 / spdScale);
      }
    }
  }

  startTelegraph(move, player) {
    this.pendingMove = move;
    this.facing = player.sprite.x >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing < 0);
    this.body.setVelocityX(0);
    this.state = 'telegraph';
    this.stateTimer = 0.52;
    this.sprite.setTint(0xfff176);
    audioManager.playSfx('warning', { volume: 0.45, rate: 0.9 });
  }

  executePattern(move, player, spdScale) {
    if (move === 'club_swing') {
      this.state = 'club';
      this.stateTimer = 0.52;
      this.sprite.play('bluto_club_swing', false);
      audioManager.playSfx('punch', { volume: 0.8, rate: 0.72 });
    } else if (move === 'charge') {
      this.state = 'charge';
      this.stateTimer = 1.15;
      this.sprite.play('bluto_charge', true);
      audioManager.playSfx('punch', { volume: 0.75, rate: 0.65 });
    } else if (move === 'throw_barrel' || move === 'throw_coconut') {
      this.state = 'throw';
      this.stateTimer = 0.52;
      this.sprite.play('bluto_throw', false);
      const isBarrel = move === 'throw_barrel';
      this.scene.spawnEnemyProjectile(
        this.sprite.x + this.facing * 52,
        this.sprite.y - 105,
        this.facing * (isBarrel ? 430 : 410),
        isBarrel ? -190 : -460,
        isBarrel ? 'barrel' : 'coconut',
        true,
        isBarrel // Barrels can be PUNCHED BACK to deflect into Bluto!
      );
      audioManager.playSfx('punch', { volume: 0.7 });
    } else if (move === 'tree_leap') {
      this.state = 'leap_up';
      this.stateTimer = 0.42;
      this.body.setVelocity(0, -1180);
      audioManager.playSfx('jump', { volume: 0.85, rate: 0.65 });
    } else if (move === 'steal_spinach') {
      this.poweredTimer = 7.0;
      audioManager.playSfx('muscle_grow', { volume: 0.8, rate: 0.75 });
      this.scene.spawnParticles('fx_spark', this.sprite.x, this.sprite.y - 100, 12, 0x76ff5c);
      this.finishMove(0.65 / spdScale);
    } else {
      this.finishMove(0.7);
    }
  }

  finishMove(cooldown) {
    this.state = 'idle';
    this.stateTimer = cooldown;
    this.sprite.play('bluto_idle', true);
  }
}
