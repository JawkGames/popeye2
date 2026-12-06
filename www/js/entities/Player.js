import { CONFIG } from '../config.js';
import { audioManager } from '../systems/AudioManager.js';
import { bodyRect } from '../systems/Hitbox.js';

/**
 * Popeye Player Controller — All 22 animations, variable jump, coyote time, jump buffer,
 * crouch half-hitbox with ceiling clearance check, ladder/rope climb & momentum swing,
 * 2-hit standing combo, crouch punch, air kick, muscle-arm gauge, spinach SUPER mode,
 * Swee'Pea carrying, bomb defusing, knockdown + 2s blinking invulnerability, and synced footsteps.
 */
export class Player {
  constructor(scene, x, y, surface = 'wood') {
    this.scene = scene;
    this.surface = surface;
    const P = CONFIG.player;

    this.sprite = scene.physics.add.sprite(x, y, 'popeye', 'idle_0');
    this.sprite.setOrigin(0.5, 0.935); // Exact locked foot baseline inside 188x188 frame!
    this.sprite.setScale(P.visualScale);
    this.sprite.setDepth(30);

    this.body = this.sprite.body;
    this.body.setGravityY(P.gravity);
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(820, 1400);
    this.setStandHitbox();

    // Facing & movement timers
    this.facing = 1; // 1 right, -1 left
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.wasGrounded = false;
    this.landAnimTimer = 0;
    this.isCrouching = false;

    // Climbing / Rope Swing
    this.onLadder = null;
    this.onRope = null;
    this.ropeT = 0;           // position along rope (0..1)
    this.ropeAngle = 0;
    this.ropeAngVel = 0;
    this.ropeCooldown = 0;
    this.conveyorVelX = 0;
    this.platformDeltaX = 0;
    this.platformDeltaY = 0;

    // Combat
    this.punchTimer = 0;
    this.punchCooldown = 0;
    this.comboStep = 0;
    this.comboWindow = 0;
    this.punchHitSet = new Set();
    this.activePunchType = null; // 'stand1' | 'stand2' | 'crouch' | 'air'

    // Status, Health, Muscle Arm (KAS KOLU)
    this.lives = P.maxLives;
    this.muscleValue = CONFIG.muscle.startValue;
    this.muscleStage = this.computeMuscleStage();
    this.superTimer = 0;
    this.eatTimer = 0;
    this.defuseTimer = 0;
    this.hurtTimer = 0;
    this.knockdownTimer = 0;
    this.invulnTimer = 0;
    this.dead = false;
    this.victory = false;
    this.carryingBaby = null;

    // Footstep & Climb frame-exact audio sync
    this.stepFrameLookup = new Map();
    this.climbFrameLookup = new Map();
    for (const def of CONFIG.animations.popeye) {
      if (def.stepFrames) this.stepFrameLookup.set(def.key, new Set(def.stepFrames));
      if (def.climbFrames) this.climbFrameLookup.set(def.key, new Set(def.climbFrames));
    }
    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, (anim, frame) => {
      if (!anim) return;
      const idx = frame.index - 1;
      const sf = this.stepFrameLookup.get(anim.key);
      if (sf && sf.has(idx) && this.body.blocked.down) {
        audioManager.playFootstep(this.surface);
      }
      const cf = this.climbFrameLookup.get(anim.key);
      if (cf && cf.has(idx)) {
        audioManager.playSfx('climb', { volume: 0.45 });
      }
    });

    this.playAnim('popeye_idle', true);
  }

  setStandHitbox() {
    const P = CONFIG.player;
    const fw = this.sprite.width;
    const fh = this.sprite.height;
    const bw = P.bodyWidth / P.visualScale;
    const bh = P.standHeight / P.visualScale;
    this.body.setSize(bw, bh, false);
    this.body.setOffset((fw - bw) * 0.5, fh * 0.935 - bh);
  }

  setCrouchHitbox() {
    const P = CONFIG.player;
    const fw = this.sprite.width;
    const fh = this.sprite.height;
    const bw = (P.bodyWidth + 6) / P.visualScale;
    const bh = P.crouchHeight / P.visualScale;
    this.body.setSize(bw, bh, false);
    this.body.setOffset((fw - bw) * 0.5, fh * 0.935 - bh);
  }

  computeMuscleStage() {
    const th = CONFIG.muscle.stageThresholds;
    let st = 0;
    for (let i = 0; i < th.length; i++) {
      if (this.muscleValue >= th[i]) st = i;
    }
    return Math.min(CONFIG.muscle.maxStage, st);
  }

  getPunchDamage() {
    const base = CONFIG.muscle.stageDamage[this.muscleStage] || 1;
    return this.superTimer > 0 ? Math.max(5, base + 2) : base;
  }

  getPunchKnockback() {
    return CONFIG.muscle.stageKnockback[this.muscleStage] || 300;
  }

  addMuscle(amount, triggerSuper = false) {
    const prevStage = this.muscleStage;
    this.muscleValue = Math.min(CONFIG.muscle.maxValue, this.muscleValue + amount);
    this.muscleStage = this.computeMuscleStage();
    if (this.muscleStage > prevStage) {
      audioManager.playSfx('muscle_grow', { volume: 0.72 });
    }
    if (triggerSuper || this.muscleStage >= CONFIG.muscle.maxStage) {
      this.superTimer = Math.max(this.superTimer, CONFIG.muscle.superModeDuration);
      this.muscleValue = CONFIG.muscle.maxValue;
      this.muscleStage = CONFIG.muscle.maxStage;
    }
    this.eatTimer = 0.52;
    this.playAnim('popeye_eat_spinach', true);
    this.scene.spawnParticles('fx_spark', this.sprite.x, this.sprite.y - 90, 12, 0x76ff5c);
  }

  playAnim(key, ignoreIfPlaying = true) {
    if (ignoreIfPlaying && this.sprite.anims.currentAnim?.key === key && this.sprite.anims.isPlaying) {
      return;
    }
    if (this.scene.anims.exists(key)) {
      this.sprite.play(key, ignoreIfPlaying);
    }
  }

  triggerDefuse() {
    this.defuseTimer = 0.34;
    this.playAnim('popeye_defuse_bomb', true);
  }

  triggerVictory() {
    this.victory = true;
    this.body.setVelocity(0, 0);
    this.playAnim('popeye_victory', true);
  }

  takeHit(sourceX, knockdown = false, ignoreInvuln = false) {
    if (this.dead || this.victory) return false;
    if (!ignoreInvuln && (this.invulnTimer > 0 || this.superTimer > 0)) return false;

    const P = CONFIG.player;
    this.onLadder = null;
    this.onRope = null;
    this.body.allowGravity = true;

    // Drop muscle arm gauge on damage
    const prevStage = this.muscleStage;
    this.muscleValue = Math.max(0, this.muscleValue - CONFIG.muscle.hurtDropValue);
    this.muscleStage = this.computeMuscleStage();
    if (this.muscleStage < prevStage) {
      audioManager.playSfx('muscle_shrink', { volume: 0.65 });
    }

    this.lives = Math.max(0, this.lives - 1);
    audioManager.playSfx('heart_loss', { volume: 0.78 });
    this.scene.cameras.main.shake(200, 0.01);

    const dir = this.sprite.x >= sourceX ? 1 : -1;
    if (this.lives <= 0) {
      this.dead = true;
      this.body.setVelocity(dir * 200, -420);
      this.playAnim('popeye_death', true);
      audioManager.playSfx('knockdown', { volume: 0.85 });
      this.scene.onPlayerOutOfLives();
      return true;
    }

    if (knockdown) {
      this.knockdownTimer = P.knockdownDuration;
      this.invulnTimer = P.knockdownDuration + P.invulnDuration; // 2s blinking AFTER getting up!
      this.body.setVelocity(dir * 260, -340);
      audioManager.playSfx('knockdown', { volume: 0.8 });
      this.playAnim('popeye_knockdown', true);
    } else {
      this.hurtTimer = 0.32;
      this.invulnTimer = P.invulnDuration;
      this.body.setVelocity(dir * 240, -300);
      audioManager.playSfx('hurt', { volume: 0.78 });
      this.playAnim('popeye_hurt', true);
    }
    return true;
  }

  respawnAt(x, y, restoreFullLives = false) {
    this.dead = false;
    this.victory = false;
    this.onLadder = null;
    this.onRope = null;
    this.body.allowGravity = true;
    this.body.setVelocity(0, 0);
    this.sprite.setPosition(x, y);
    this.sprite.setAlpha(1);
    this.sprite.clearTint();
    this.isCrouching = false;
    this.setStandHitbox();
    this.hurtTimer = 0;
    this.knockdownTimer = 0;
    this.invulnTimer = CONFIG.player.invulnDuration;
    if (restoreFullLives) {
      this.lives = CONFIG.player.maxLives;
    }
    this.playAnim('popeye_idle', true);
  }

  /** Damage-receiving box = physics body (shrinks when crouching), slightly forgiving at the sides. */
  getHurtRect() {
    if (!this._hurtRect) this._hurtRect = new Phaser.Geom.Rectangle();
    return bodyRect(this.body, 0.1, this._hurtRect);
  }

  getPunchHitbox() {
    if (this.punchTimer <= 0) return null;
    const reach = CONFIG.player.punchReach + this.muscleStage * 7;
    const h = this.isCrouching ? 62 : 96;
    const cx = this.sprite.x + this.facing * (reach * 0.56);
    const cy = this.sprite.y - (this.isCrouching ? 44 : 88);
    return new Phaser.Geom.Rectangle(cx - reach * 0.5, cy - h * 0.5, reach, h);
  }

  update(dt, input, levelObjects, diffPreset) {
    const P = CONFIG.player;
    const M = CONFIG.muscle;

    // Passive muscle arm drain (outside SUPER mode)
    if (!this.dead && !this.victory) {
      if (this.superTimer > 0) {
        this.superTimer = Math.max(0, this.superTimer - dt);
        if (this.superTimer <= 0) {
          this.muscleValue = 72; // drop gracefully to stage 4 after SUPER mode ends
          this.muscleStage = this.computeMuscleStage();
        }
      } else if (this.muscleValue > 12) {
        const prevStage = this.muscleStage;
        this.muscleValue = Math.max(0, this.muscleValue - M.passiveDrainPerSec * (diffPreset?.muscleDrainScale || 1) * dt);
        this.muscleStage = this.computeMuscleStage();
        if (this.muscleStage < prevStage) {
          audioManager.playSfx('muscle_shrink', { volume: 0.45 });
        }
      }
    }

    // Invulnerability blinking visual (2 seconds blinking after getting up!)
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      const blink = Math.floor(this.invulnTimer * 16) % 2 === 0;
      this.sprite.setAlpha(this.invulnTimer > 0 ? (blink ? 0.35 : 1.0) : 1.0);
    } else if (this.sprite.alpha !== 1) {
      this.sprite.setAlpha(1);
    }

    // Super mode golden tint shimmer
    if (this.superTimer > 0) {
      this.sprite.setTint(Math.floor(this.superTimer * 12) % 2 === 0 ? 0xfff59d : 0xffffff);
    } else if (this.hurtTimer > 0) {
      this.sprite.setTint(0xff8a80);
    } else {
      this.sprite.clearTint();
    }

    if (this.dead || this.victory) {
      if (this.dead) this.body.setVelocityX(this.body.velocity.x * 0.94);
      return;
    }

    // Decrement timers
    this.ropeCooldown = Math.max(0, this.ropeCooldown - dt);
    this.punchCooldown = Math.max(0, this.punchCooldown - dt);
    this.comboWindow = Math.max(0, this.comboWindow - dt);
    if (this.landAnimTimer > 0) this.landAnimTimer -= dt;

    // Brief locked states: eating spinach, defusing bomb, knockdown, hurt
    if (this.eatTimer > 0) {
      this.eatTimer -= dt;
      this.body.setVelocityX(this.body.velocity.x * 0.8);
      return;
    }
    if (this.defuseTimer > 0) {
      this.defuseTimer -= dt;
      this.body.setVelocityX(0);
      return;
    }
    if (this.knockdownTimer > 0) {
      this.knockdownTimer -= dt;
      this.body.setVelocityX(this.body.velocity.x * 0.9);
      return;
    }
    if (this.hurtTimer > 0) {
      this.hurtTimer -= dt;
      return;
    }

    // ---- ROPE CLIMBING & PENDULUM SWINGING ----
    if (this.onRope) {
      this.updateRopeState(dt, input);
      return;
    }

    // ---- LADDER CLIMBING ----
    if (this.onLadder) {
      this.updateLadderState(dt, input);
      return;
    }

    // Check attaching to ladder or rope when pressing UP
    if (input.up && !this.carryingBaby && this.ropeCooldown <= 0) {
      const ladder = levelObjects.findLadderAt(this.sprite.x, this.sprite.y - 60);
      if (ladder) {
        this.onLadder = ladder;
        this.isCrouching = false;
        this.setStandHitbox();
        this.body.allowGravity = false;
        this.body.setVelocity(0, 0);
        this.sprite.x = ladder.x;
        return;
      }
      const rope = levelObjects.findRopeAt(this.sprite.x, this.sprite.y - 70);
      if (rope) {
        this.onRope = rope;
        this.isCrouching = false;
        this.setStandHitbox();
        this.body.allowGravity = false;
        this.body.setVelocity(0, 0);
        const relY = Phaser.Math.Clamp((this.sprite.y - 70 - rope.topY) / Math.max(64, rope.lengthPx), 0.2, 0.92);
        this.ropeT = relY;
        this.ropeAngle = rope.angle || 0;
        this.ropeAngVel = (this.body.velocity.x || this.facing * 240) / Math.max(160, rope.lengthPx);
        return;
      }
    }

    // Apply moving platform carry deltas
    if (this.platformDeltaX !== 0 || this.platformDeltaY !== 0) {
      this.sprite.x += this.platformDeltaX;
      this.sprite.y += this.platformDeltaY;
      this.platformDeltaX = 0;
      this.platformDeltaY = 0;
    }

    const grounded = this.body.blocked.down || this.body.touching.down;
    if (grounded && !this.wasGrounded && this.body.velocity.y >= 0) {
      audioManager.playSfx('land', { volume: 0.52 });
      this.landAnimTimer = 0.14;
      this.scene.spawnParticles('fx_dust', this.sprite.x, this.sprite.y - 6, 5);
    }
    this.wasGrounded = grounded;

    // Coyote time & Jump buffer (both 0.10s!)
    if (grounded) {
      this.coyoteTimer = P.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (input.jumpJustPressed) {
      this.jumpBufferTimer = P.jumpBufferTime;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Crouch handling (halves hitbox! Checks overhead clearance before standing!)
    const wantsCrouch = input.down && grounded && !this.carryingBaby;
    if (wantsCrouch && !this.isCrouching) {
      this.isCrouching = true;
      this.setCrouchHitbox();
    } else if (!wantsCrouch && this.isCrouching) {
      if (!levelObjects.hasLowCeilingAbove(this.sprite.x, this.sprite.y, P.standHeight)) {
        this.isCrouching = false;
        this.setStandHitbox();
      }
    }

    // Horizontal movement
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0 && this.punchTimer <= 0) {
      this.facing = dir;
      this.sprite.setFlipX(dir < 0);
    }

    let maxSpd = this.superTimer > 0 ? P.superRunSpeed : P.runSpeed;
    if (this.isCrouching) maxSpd = P.crouchWalkSpeed;
    if (this.carryingBaby) maxSpd *= P.carrySpeedFactor;
    if (this.punchTimer > 0 && grounded) maxSpd *= 0.25;

    const targetVx = dir * maxSpd + (grounded ? this.conveyorVelX : 0);
    this.conveyorVelX = 0;

    if (dir !== 0) {
      const vx = Phaser.Math.Linear(this.body.velocity.x, targetVx, Math.min(1, dt * 15));
      this.body.setVelocityX(vx);
    } else {
      const vx = Phaser.Math.Linear(this.body.velocity.x, grounded ? targetVx : this.body.velocity.x * 0.96, Math.min(1, dt * 16));
      this.body.setVelocityX(Math.abs(vx) < 8 ? 0 : vx);
    }

    // Jump execution (variable jump height!)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      const canStandJump = !this.isCrouching || !levelObjects.hasLowCeilingAbove(this.sprite.x, this.sprite.y, P.standHeight);
      if (canStandJump) {
        this.isCrouching = false;
        this.setStandHitbox();
        this.body.setVelocityY(P.jumpVelocity);
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        audioManager.playSfx('jump', { volume: 0.65 });
        this.scene.spawnParticles('fx_dust', this.sprite.x, this.sprite.y - 4, 6);
      }
    }
    // Variable jump cut on early release!
    if (input.jumpJustReleased && this.body.velocity.y < -180) {
      this.body.setVelocityY(this.body.velocity.y * P.jumpCutMultiplier);
    }

    // Punch / Crouch Punch / Air Kick
    if (input.punchJustPressed && this.punchTimer <= 0 && this.punchCooldown <= 0 && !this.carryingBaby) {
      this.punchHitSet.clear();
      this.punchTimer = P.punchDuration;
      this.punchCooldown = P.punchCooldown;
      audioManager.playSfx('punch', { volume: 0.72 });

      if (!grounded) {
        this.activePunchType = 'air';
        this.playAnim('popeye_air_kick', false);
      } else if (this.isCrouching) {
        this.activePunchType = 'crouch';
        this.playAnim('popeye_crouch_punch', false);
      } else {
        if (this.comboWindow > 0 && this.comboStep === 1) {
          this.comboStep = 2;
          this.activePunchType = 'stand2';
          this.comboWindow = 0;
          this.body.setVelocityX(this.facing * 260);
          // Start at frame 3 of 6-frame combo anim for giant right haymaker!
          this.sprite.play({ key: 'popeye_punch', startFrame: 3 }, false);
        } else {
          this.comboStep = 1;
          this.activePunchType = 'stand1';
          this.comboWindow = P.punchComboWindow;
          this.sprite.play({ key: 'popeye_punch', startFrame: 0 }, false);
        }
      }
    }

    if (this.punchTimer > 0) {
      this.punchTimer -= dt;
      return;
    }

    // Animation selection (covers remaining locomotion states cleanly!)
    if (this.carryingBaby) {
      if (Math.abs(this.body.velocity.x) > 25) {
        this.playAnim('popeye_carry_baby', true);
      } else {
        this.playAnim('popeye_carry_baby', true);
        this.sprite.anims.pause();
      }
      return;
    }

    if (!grounded) {
      if (this.body.velocity.y < 0) {
        this.playAnim('popeye_jump_up', true);
      } else {
        this.playAnim('popeye_fall', true);
      }
    } else if (this.isCrouching) {
      if (Math.abs(dir) > 0) {
        this.playAnim('popeye_crouch_walk', true);
      } else {
        this.playAnim('popeye_crouch', true);
      }
    } else if (this.landAnimTimer > 0 && dir === 0) {
      this.playAnim('popeye_land', true);
    } else if (Math.abs(dir) > 0) {
      if (this.superTimer > 0) {
        this.playAnim('popeye_super_run', true);
      } else if (Math.abs(this.body.velocity.x) > P.walkSpeed * 1.05) {
        this.playAnim('popeye_run', true);
      } else {
        this.playAnim('popeye_walk', true);
      }
    } else {
      this.playAnim('popeye_idle', true);
    }
  }

  updateLadderState(dt, input) {
    const P = CONFIG.player;
    const ladder = this.onLadder;
    let vy = 0;
    if (input.up) vy = -P.climbSpeed;
    else if (input.down) vy = P.climbSpeed;

    this.sprite.x = Phaser.Math.Linear(this.sprite.x, ladder.x, 0.35);
    this.sprite.y += vy * dt;

    if (vy !== 0) {
      this.playAnim('popeye_climb_ladder', true);
      if (this.sprite.anims.isPaused) this.sprite.anims.resume();
    } else {
      this.playAnim('popeye_climb_ladder', true);
      this.sprite.anims.pause();
    }

    // Jump off or exit top/bottom
    if (input.jumpJustPressed) {
      this.onLadder = null;
      this.body.allowGravity = true;
      this.ropeCooldown = 0.25;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.body.setVelocity(dir * P.walkSpeed, P.jumpVelocity * 0.88);
      audioManager.playSfx('jump', { volume: 0.6 });
      return;
    }
    if (this.sprite.y <= ladder.topY + 6) {
      this.sprite.y = ladder.topY;
      this.onLadder = null;
      this.body.allowGravity = true;
      this.ropeCooldown = 0.22;
      return;
    }
    if (this.sprite.y >= ladder.bottomY + 4 && input.down) {
      this.onLadder = null;
      this.body.allowGravity = true;
      this.ropeCooldown = 0.22;
    }
  }

  updateRopeState(dt, input) {
    const P = CONFIG.player;
    const rope = this.onRope;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Climb up/down rope
    if (input.up) this.ropeT = Math.max(0.18, this.ropeT - dt * 0.55);
    if (input.down) this.ropeT = Math.min(0.95, this.ropeT + dt * 0.55);

    // Pendulum swing physics (player pumps swing with Left/Right!)
    if (rope.swing) {
      const gTerm = -(9.5 / Math.max(1.5, rope.lengthPx / 64)) * Math.sin(this.ropeAngle);
      this.ropeAngVel += (gTerm + dir * 3.4) * dt;
      this.ropeAngVel *= 0.992;
      this.ropeAngle = Phaser.Math.Clamp(this.ropeAngle + this.ropeAngVel * dt, -P.ropeSwingMaxAngle, P.ropeSwingMaxAngle);
      rope.angle = this.ropeAngle;
      if (dir !== 0) {
        this.facing = dir;
        this.sprite.setFlipX(dir < 0);
      }
      this.playAnim(input.up || input.down ? 'popeye_climb_rope' : 'popeye_rope_swing', true);
    } else {
      this.ropeAngle = 0;
      this.playAnim('popeye_climb_rope', true);
      if (!input.up && !input.down) this.sprite.anims.pause();
      else if (this.sprite.anims.isPaused) this.sprite.anims.resume();
    }

    const rLen = rope.lengthPx * this.ropeT;
    this.sprite.x = rope.x + Math.sin(this.ropeAngle) * rLen;
    this.sprite.y = rope.topY + Math.cos(this.ropeAngle) * rLen + 72;

    // Jump off rope -> PRESERVE SWING MOMENTUM!
    if (input.jumpJustPressed) {
      const tangVx = Math.cos(this.ropeAngle) * this.ropeAngVel * rLen * 1.45 + dir * 240;
      const launchVx = Phaser.Math.Clamp(tangVx, -680, 680);
      const launchVy = P.ropeJumpBoostY - Math.abs(this.ropeAngVel) * 90;
      this.onRope = null;
      this.body.allowGravity = true;
      this.ropeCooldown = 0.32;
      this.body.setVelocity(launchVx, launchVy);
      audioManager.playSfx('jump', { volume: 0.68 });
      this.playAnim('popeye_jump_up', true);
    }
  }
}
