import { CONFIG } from '../config.js';
import { ENEMIES } from '../data/enemies.js';
import { audioManager } from '../systems/AudioManager.js';
import { fitBodyToFrame, syncBodyFlip, spriteRect, bodyRect, frontRect, overlaps } from '../systems/Hitbox.js';

/**
 * Data-driven Enemy Controller with off-screen camera sleep/wake for 60 FPS!
 * Supports: goon (brawler), seagull (swoop_dive), rat (scurry), monkey (thrower w/ ground shadow),
 * robot (conveyor_bot), worker_goon (throw_and_brawl).
 */
export class Enemy {
  constructor(scene, spawnDef, diffPreset) {
    this.scene = scene;
    this.def = ENEMIES[spawnDef.type];
    this.diff = diffPreset;

    const T = CONFIG.tileSize;
    this.homeX = spawnDef.tx * T + T * 0.5;
    this.homeY = spawnDef.ty * T + T;
    this.patrolMinX = (spawnDef.patrol ? spawnDef.patrol[0] : spawnDef.tx - 4) * T;
    this.patrolMaxX = (spawnDef.patrol ? spawnDef.patrol[1] : spawnDef.tx + 4) * T;

    this.maxHp = Math.max(1, Math.round(this.def.hp * (diffPreset?.enemyHpScale || 1)));
    this.hp = this.maxHp;
    this.speed = this.def.speed * (diffPreset?.enemySpeedScale || 1);

    this.sprite = scene.physics.add.sprite(this.homeX, this.homeY, this.def.atlas, `${this.def.anims.walk}_0`);
    this.sprite.setOrigin(0.5, 0.93);
    this.sprite.setScale(this.def.scale);
    this.sprite.setDepth(25);
    this.sprite.setData('enemyRef', this);

    this.body = this.sprite.body;
    // Body fitted to the real opaque pixels of the walk frame (no transparent padding!)
    fitBodyToFrame(this.sprite, `${this.def.anims.walk}_0`, this.def.bodyInsetX ?? 0.15, this.def.bodyInsetTop ?? 0.08);
    this.hurtRect = new Phaser.Geom.Rectangle();
    this.strikeRect = new Phaser.Geom.Rectangle();
    if (this.def.flying) {
      this.body.allowGravity = false;
    } else {
      this.body.setGravityY(CONFIG.player.gravity);
      this.body.setCollideWorldBounds(true);
    }

    this.setFacing(-1);
    this.state = 'patrol'; // patrol | telegraph | attack | hurt | dead
    this.stateTimer = 0;
    this.attackCooldown = 0.6 + Math.random() * 0.6;
    this.sleeping = false;
    this.diveTargetY = this.homeY;
    this.diveOriginY = this.homeY;

    this.sprite.play(this.def.anims.walk);
  }

  setFacing(dir) {
    this.facing = dir;
    this.sprite.setFlipX(dir < 0);
    syncBodyFlip(this.sprite);
  }

  /** Visible-pixel rectangle of the current animation frame (contact damage & punch target). */
  getHurtRect() {
    return spriteRect(this.sprite, this.def.hurtInsetX ?? 0.14, this.def.hurtInsetY ?? 0.08, this.hurtRect);
  }

  setSleeping(sleep) {
    if (this.sleeping === sleep || this.state === 'dead') return;
    this.sleeping = sleep;
    if (sleep) {
      this.body.setVelocity(0, 0);
      this.body.enable = false;
      this.sprite.anims.pause();
    } else {
      this.body.enable = true;
      this.sprite.anims.resume();
    }
  }

  takeDamage(dmg, knockbackX, isSuper = false) {
    if (this.state === 'dead') return false;
    this.hp -= isSuper ? 99 : dmg;
    this.scene.spawnParticles('fx_pow', this.sprite.x, this.sprite.y - 68, 1);
    this.scene.spawnParticles('fx_spark', this.sprite.x, this.sprite.y - 68, 8);
    audioManager.playSfx('hit', { volume: isSuper ? 0.92 : 0.78 });

    if (this.hp <= 0) {
      this.state = 'dead';
      this.body.allowGravity = true;
      this.body.checkCollision.none = true;
      this.body.setVelocity(knockbackX * (isSuper ? 1.5 : 1.0), isSuper ? -640 : -380);
      if (this.scene.anims.exists(this.def.anims.defeat)) {
        this.sprite.play(this.def.anims.defeat);
      }
      this.scene.addScore(this.def.score, this.sprite.x, this.sprite.y - 90);
      this.scene.time.delayedCall(900, () => {
        if (this.sprite && this.sprite.active) this.sprite.destroy();
      });
      return true;
    }

    this.state = 'hurt';
    this.stateTimer = 0.34;
    this.body.setVelocity(knockbackX * 0.65, -210);
    this.sprite.setTint(0xff8a80);
    if (this.def.anims.hurt && this.scene.anims.exists(this.def.anims.hurt)) {
      this.sprite.play(this.def.anims.hurt);
    }
    return false;
  }

  update(dt, player, camRect) {
    if (this.state === 'dead' || !this.sprite.active) return;

    // Sleep enemies off-screen for steady 60 FPS!
    const marginX = CONFIG.camera.enemyWakeMarginX;
    const marginY = CONFIG.camera.enemyWakeMarginY;
    const inView = (
      this.sprite.x >= camRect.x - marginX &&
      this.sprite.x <= camRect.right + marginX &&
      this.sprite.y >= camRect.y - marginY &&
      this.sprite.y <= camRect.bottom + marginY
    );
    this.setSleeping(!inView);
    if (this.sleeping) return;

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.sprite.clearTint();
        this.state = 'patrol';
        this.sprite.play(this.def.anims.walk, true);
      }
      return;
    }

    const dx = player.sprite.x - this.sprite.x;
    const dy = player.sprite.y - this.sprite.y;
    const absDx = Math.abs(dx);

    // ---- SEAGULL (low swoop dive — Popeye can crouch to dodge!) ----
    if (this.def.behavior === 'swoop_dive') {
      if (this.state === 'patrol') {
        this.body.setVelocityX(this.facing * this.speed);
        this.body.setVelocityY(Math.sin(this.scene.time.now * 0.005) * 35);
        if (this.sprite.x <= this.patrolMinX) { this.setFacing(1); }
        if (this.sprite.x >= this.patrolMaxX) { this.setFacing(-1); }

        if (absDx < this.def.diveRangeX && this.attackCooldown <= 0 && dy > 20 && dy < 420) {
          this.setFacing(dx >= 0 ? 1 : -1);
          this.state = 'telegraph';
          this.stateTimer = this.def.attackTelegraph;
          this.body.setVelocity(0, -40);
          this.sprite.setTint(0xfff59d);
          audioManager.playSfx('warning', { volume: 0.35, rate: 1.35 });
        }
      } else if (this.state === 'telegraph') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.sprite.clearTint();
          this.state = 'attack';
          this.stateTimer = 1.05;
          // Swoop at standing head height (~110px above ground) so CROUCHING dodges cleanly!
          this.diveTargetY = player.sprite.y - 108;
          this.sprite.play(this.def.anims.attack, true);
          this.body.setVelocity(this.facing * this.def.diveSpeed, (this.diveTargetY - this.sprite.y) * 2.2);
        }
      } else if (this.state === 'attack') {
        this.stateTimer -= dt;
        if (this.sprite.y >= this.diveTargetY) {
          this.body.setVelocityY(-180); // pull up smoothly after swooping!
        }
        if (this.stateTimer <= 0 || this.sprite.y <= this.diveOriginY) {
          this.state = 'patrol';
          this.attackCooldown = 2.0;
          this.sprite.play(this.def.anims.walk, true);
        }
      }
      return;
    }

    // ---- GROUND ENEMIES (Goon, Rat, Monkey, Robot, Worker Goon) ----
    if (this.state === 'patrol') {
      this.body.setVelocityX(this.facing * this.speed);
      if (this.sprite.x <= this.patrolMinX || this.body.blocked.left) {
        this.setFacing(1);
      } else if (this.sprite.x >= this.patrolMaxX || this.body.blocked.right) {
        this.setFacing(-1);
      }

      const inRange = absDx <= (this.def.attackRange || 110) && Math.abs(dy) < 160;
      if (inRange && this.attackCooldown <= 0) {
        this.setFacing(dx >= 0 ? 1 : -1);
        this.state = 'telegraph';
        this.stateTimer = this.def.attackTelegraph;
        this.body.setVelocityX(0);
        this.sprite.setTint(0xffe082);
        // Monkey previews landing shadow on ground before throwing!
        if (this.def.behavior === 'thrower') {
          this.previewX = player.sprite.x;
          this.previewY = player.sprite.y;
          this.scene.showGroundShadow(this.previewX, this.previewY, 0.9);
        }
      }
    } else if (this.state === 'telegraph') {
      this.stateTimer -= dt;
      this.sprite.x += Math.sin(this.scene.time.now * 0.05) * 1.4; // visible wind-up shake!
      if (this.stateTimer <= 0) {
        this.sprite.clearTint();
        this.state = 'attack';
        this.stateTimer = 0.44;
        this.sprite.play(this.def.anims.attack, false);
        this.executeAttack(player);
      }
    } else if (this.state === 'attack') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'patrol';
        this.attackCooldown = this.def.attackCooldown || 1.6;
        this.sprite.play(this.def.anims.walk, true);
      }
    }
  }

  executeAttack(player) {
    const absDx = Math.abs(player.sprite.x - this.sprite.x);

    if (this.def.behavior === 'thrower' || (this.def.behavior === 'throw_and_brawl' && absDx > (this.def.meleeRange || 115))) {
      const vx = this.facing * (this.def.projectileSpeedX || 390);
      const vy = this.def.projectileArcY || -420;
      this.scene.spawnEnemyProjectile(
        this.sprite.x + this.facing * 36,
        this.sprite.y - 84,
        vx,
        vy,
        this.def.projectile || 'coconut',
        true
      );
      audioManager.playSfx('punch', { volume: 0.5, rate: 1.25 });
      return;
    }

    // Melee lunge / punch: the fist only reaches a short way past the enemy's own body
    this.body.setVelocityX(this.facing * 240);
    const reach = (this.def.strikeReach || 40) * Math.abs(this.sprite.scaleX);
    frontRect(this.body, this.facing, reach, 0.12, 0.6, this.strikeRect);
    if (overlaps(this.strikeRect, player.getHurtRect())) {
      player.takeHit(this.sprite.x, Boolean(this.def.knockdownPlayer));
    }
  }
}
