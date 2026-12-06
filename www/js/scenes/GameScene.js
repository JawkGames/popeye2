import { CONFIG } from '../config.js';
import { getLevelByIndex } from '../data/levels/index.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { BossBluto } from '../entities/BossBluto.js';
import { SideCharacters } from '../entities/SideCharacters.js';
import { LevelObjects } from '../entities/LevelObjects.js';
import { inputManager } from '../systems/InputManager.js';
import { audioManager } from '../systems/AudioManager.js';
import { saveManager } from '../systems/SaveManager.js';
import { platformBridge } from '../systems/PlatformBridge.js';
import { computeViewport } from '../systems/ViewportManager.js';

/**
 * GameScene — Core playable platformer scene for all 16 Popeye 2 levels & 4 Bluto Boss fights.
 * Features: 5-layer ultrawide parallax, camera deadzone + look-ahead, object pools,
 * off-screen enemy sleep/wake, checkpoints, secret stars, Swee'Pea/Wimpy/Jeep/Olive,
 * and smooth Phaser 4 WebGL rendering at 60 FPS.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init(data) {
    this.stageIndex = data?.stageIndex ?? 0;
    this.levelDef = getLevelByIndex(this.stageIndex);
    this.worldCfg = CONFIG.worlds.find((w) => w.id === this.levelDef.world) || CONFIG.worlds[0];
    this.diffPreset = CONFIG.difficulties[saveManager.data.difficulty] || CONFIG.difficulties.normal;
  }

  create() {
    this.i18n = this.registry.get('i18n');
    const T = CONFIG.tileSize;
    this.levelPixelWidth = this.levelDef.widthTiles * T;
    this.levelPixelHeight = this.levelDef.heightTiles * T;

    this.physics.world.setBounds(0, 0, this.levelPixelWidth, this.levelPixelHeight + 240);

    // Stage runtime metrics
    this.score = 0;
    this.timeLeft = Math.round(this.levelDef.timeLimit * this.diffPreset.timeMultiplier);
    this.burgersCollected = 0;
    this.secretFound = false;
    this.deathsThisStage = 0;
    this.paused = false;
    this.stageEnded = false;
    this.shownHints = new Set();

    this.checkpointX = this.levelDef.spawn.tx * T + T * 0.5;
    this.checkpointY = this.levelDef.spawn.ty * T + T;

    // 1. Seamless 5-layer ultrawide parallax backgrounds
    this.parallaxLayers = [];
    const vp = computeViewport(this.scale.width, this.scale.height);
    this.createParallax(vp);

    // 2. Pooled particles (dust, sparks, water droplets, comic POW bursts — code-driven particles!)
    this.particlePool = [];
    for (let i = 0; i < 48; i++) {
      const p = this.add.image(-999, -999, 'objects', 'fx_dust').setVisible(false).setActive(false).setDepth(45);
      this.particlePool.push({ spr: p, vx: 0, vy: 0, grav: 0, life: 0, maxLife: 1 });
    }

    // 3. Player
    this.player = new Player(this, this.checkpointX, this.checkpointY, this.worldCfg.surface);

    // 4. Level Geometry, Hazards, Items, Checkpoints, Exit
    this.levelObjects = new LevelObjects(this);
    this.levelObjects.build(this.levelDef, this.worldCfg);

    // Player <-> World Collisions
    this.physics.add.collider(this.player.sprite, this.levelObjects.solidGroup);
    this.physics.add.collider(this.player.sprite, this.levelObjects.oneWayGroup, null, (playerSpr, platSpr) => {
      // Allow jumping up through one-way platforms & dropping down cleanly when pressing Down+Jump
      return playerSpr.body.velocity.y >= 0 && (playerSpr.body.bottom <= platSpr.body.top + 22);
    });

    // 5. Enemies (with off-screen camera sleep/wake!)
    this.enemies = [];
    for (const eDef of (this.levelDef.enemies || [])) {
      const enemy = new Enemy(this, eDef, this.diffPreset);
      if (!enemy.def.flying) {
        this.physics.add.collider(enemy.sprite, this.levelObjects.solidGroup);
        this.physics.add.collider(enemy.sprite, this.levelObjects.oneWayGroup);
      }
      this.enemies.push(enemy);
    }

    // 6. Boss Bluto (on boss stages!)
    this.boss = null;
    if (this.levelDef.isBoss && this.levelDef.bossId) {
      this.boss = new BossBluto(this, this.levelDef.bossId, this.levelDef.bossSpawn.tx, this.levelDef.bossSpawn.ty, this.diffPreset);
      this.physics.add.collider(this.boss.sprite, this.levelObjects.solidGroup);
    }

    // 7. Side Characters (Swee'Pea, Wimpy, Jeep, Olive)
    this.sideChars = new SideCharacters(this);
    this.sideChars.spawnFromLevel(this.levelDef);

    // 8. Camera Setup (deadzone + facing look-ahead + zero-black-bars ultrawide zoom!)
    this.camTarget = new Phaser.Math.Vector2(this.player.sprite.x + CONFIG.camera.lookAheadX, this.player.sprite.y - 120);
    this.camLookOffset = CONFIG.camera.lookAheadX;
    this.applyCameraResize(this.scale.width, this.scale.height);

    // 9. World / Boss looping BGM
    audioManager.stopAllLoopSfx();
    audioManager.playBgm(this.levelDef.isBoss ? 'bgm_boss' : this.worldCfg.bgm, 0.36);

    // 10. Launch HUDScene overlay in parallel
    this.scene.launch('HUDScene', { gameScene: this });

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      audioManager.stopAllLoopSfx();
      inputManager.clearAll();
      if (this.scene.isActive('HUDScene')) {
        this.scene.stop('HUDScene');
      }
    });
  }

  createParallax(vp) {
    const coverW = Math.max(vp.viewW, 2600);
    const coverH = Math.max(vp.viewH, 1280);
    const scaleY = coverH / 720;

    this.worldCfg.bgLayers.forEach((layer, idx) => {
      const ts = this.add.tileSprite(0, 0, coverW / scaleY, 720, layer.key)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setScale(scaleY)
        .setDepth(idx);
      this.parallaxLayers.push({ ts, speed: layer.speed, scaleY });
    });
  }

  onResize(gameSize) {
    if (!this.cameras || !this.cameras.main) return;
    this.applyCameraResize(gameSize.width, gameSize.height);
  }

  applyCameraResize(width, height) {
    const vp = computeViewport(width, height);
    const cam = this.cameras.main;
    cam.setZoom(vp.zoom);
    cam.setBounds(0, 0, Math.max(this.levelPixelWidth, vp.viewW), Math.max(this.levelPixelHeight, vp.viewH));

    // Stretch parallax TileSprites seamlessly across full ultrawide viewport (zero black bars!)
    const scaleY = vp.viewH / 720;
    const offsetX = -(width - vp.viewW) * 0.5;
    const offsetY = -(height - vp.viewH) * 0.5;
    for (const pl of this.parallaxLayers) {
      pl.scaleY = scaleY;
      pl.ts.setPosition(offsetX, offsetY);
      pl.ts.setScale(scaleY);
      pl.ts.setSize(vp.viewW / scaleY + 4, 720);
    }
  }

  // ---- Pooled Particle Spawner (code allowed ONLY for particles: dust, sparks, water splash!) ----
  spawnParticles(frame, x, y, count = 6, tint = null) {
    let spawned = 0;
    for (const p of this.particlePool) {
      if (p.life > 0) continue;
      p.spr.setTexture('objects', frame).setPosition(x, y).setVisible(true).setActive(true).setAlpha(1);
      if (tint) p.spr.setTint(tint);
      else p.spr.clearTint();

      if (frame === 'fx_pow') {
        p.spr.setScale(0.7 + Math.random() * 0.35);
        p.vx = 0;
        p.vy = -30;
        p.grav = 0;
        p.maxLife = 0.24;
      } else {
        p.spr.setScale(0.65 + Math.random() * 0.6);
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 240;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 120;
        p.grav = frame === 'fx_water' ? 880 : 320;
        p.maxLife = 0.35 + Math.random() * 0.25;
      }
      p.life = p.maxLife;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  showGroundShadow(x, y, duration = 0.85) {
    const sh = this.add.image(x, y - 6, 'objects', 'shadow_warn').setDepth(15).setScale(0.25).setAlpha(0.85);
    this.tweens.add({
      targets: sh,
      scaleX: 1.25,
      scaleY: 1.15,
      duration: duration * 1000,
      onComplete: () => sh.destroy(),
    });
  }

  spawnEnemyProjectile(x, y, vx, vy, frame, hasGravity = true, deflectable = false) {
    return this.levelObjects.spawnProjectile(x, y, vx, vy, frame, hasGravity, deflectable);
  }

  addScore(points, worldX = null, worldY = null) {
    const scaled = Math.round(points * (this.diffPreset.scoreMultiplier || 1));
    this.score += scaled;
    if (worldX !== null && worldY !== null) {
      const txt = this.add.text(worldX, worldY, `+${scaled}`, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: '30px',
        color: '#fff59d',
        stroke: '#1b1420',
        strokeThickness: 6,
      }).setOrigin(0.5).setDepth(50);
      this.tweens.add({
        targets: txt,
        y: worldY - 72,
        alpha: 0,
        duration: 750,
        onComplete: () => txt.destroy(),
      });
    }
  }

  showToast(i18nKey) {
    const hud = this.scene.get('HUDScene');
    if (hud && hud.showBannerToast) {
      hud.showBannerToast(this.i18n.t(i18nKey));
    }
  }

  setCheckpoint(x, y) {
    this.checkpointX = x;
    this.checkpointY = y;
  }

  onItemCollected(item) {
    const def = item.def;
    if (def.sfx) audioManager.playSfx(def.sfx, { volume: 0.78 });
    this.addScore(def.score, item.x, item.baseY - 36);

    if (def.id === 'spinach') {
      this.player.addMuscle(def.muscleGain, false);
    } else if (def.id === 'spinach_cauldron') {
      this.player.addMuscle(def.muscleGain, true);
      this.showToast('superMode');
    } else if (def.id === 'hamburger') {
      this.burgersCollected += 1;
    } else if (def.id === 'heart') {
      this.player.lives = Math.min(CONFIG.player.maxLives, this.player.lives + 1);
      this.spawnParticles('fx_spark', item.x, item.baseY, 10, 0xff5252);
    } else if (item.secret) {
      this.secretFound = true;
      this.showToast('secretFound');
      this.spawnParticles('fx_spark', item.x, item.baseY, 14, 0xffeb3b);
    }
  }

  onPlayerFellInHazard() {
    this.deathsThisStage += 1;
    this.player.takeHit(this.player.sprite.x, false, true);
    if (!this.player.dead) {
      this.respawnFromCheckpoint(false);
    }
  }

  onSweepeaFell() {
    this.deathsThisStage += 1;
    this.player.takeHit(this.player.sprite.x, false, true);
    if (!this.player.dead) {
      this.respawnFromCheckpoint(false);
    }
  }

  respawnFromCheckpoint(restoreFullLives = false) {
    this.player.respawnAt(this.checkpointX, this.checkpointY, restoreFullLives);
    this.sideChars.resetSweepeasOnRespawn();
    this.levelObjects.resetChaseOnRespawn();
  }

  onPlayerOutOfLives() {
    this.stageEnded = true;
    audioManager.stopAllLoopSfx();
    this.time.delayedCall(950, () => {
      const hud = this.scene.get('HUDScene');
      if (hud) hud.showGameOverModal();
    });
  }

  continueAfterRewardedAd() {
    this.stageEnded = false;
    this.respawnFromCheckpoint(true);
  }

  triggerFinalOliveRescue() {
    if (this.stageEnded) return;
    this.stageEnded = true;
    audioManager.stopAllLoopSfx();
    this.player.triggerVictory();
    if (this.oliveNpc) this.oliveNpc.rescue();
    audioManager.playSfx('victory', { volume: 0.9 });

    // Calculate bonus score & save 16th level!
    const timeBonus = Math.ceil(this.timeLeft) * CONFIG.scores.timeBonusPerSec;
    this.score += timeBonus;
    const stars = this.computeStars();
    saveManager.recordStageClear(this.levelDef.id, this.stageIndex, this.score, stars);

    this.time.delayedCall(1500, () => {
      const hud = this.scene.get('HUDScene');
      if (hud) hud.showFinalVictoryModal(this.score, timeBonus, stars);
    });
  }

  completeStage() {
    if (this.stageEnded) return;
    this.stageEnded = true;
    audioManager.stopAllLoopSfx();
    this.player.triggerVictory();
    audioManager.playSfx('victory', { volume: 0.85 });

    const remainingSec = Math.max(0, Math.ceil(this.timeLeft));
    const timeBonus = remainingSec * CONFIG.scores.timeBonusPerSec;
    const finalScore = this.score + timeBonus;
    const stars = this.computeStars();
    saveManager.recordStageClear(this.levelDef.id, this.stageIndex, finalScore, stars);

    // Interstitial every 2 completed stages (native only; instant no-op on web)
    platformBridge.onLevelCompleted();

    const hud = this.scene.get('HUDScene');
    if (hud) hud.showStageClearModal(this.score, remainingSec, timeBonus, finalScore, stars);
    this.score = finalScore;
  }

  computeStars() {
    let stars = 1;
    if (this.deathsThisStage === 0 || this.secretFound || this.timeLeft > this.levelDef.timeLimit * 0.35) {
      stars = 2;
    }
    if (this.deathsThisStage === 0 && (this.secretFound || this.levelDef.isBoss)) {
      stars = 3;
    }
    return stars;
  }

  setPaused(flag) {
    this.paused = flag;
    if (flag) {
      this.physics.world.pause();
      audioManager.stopAllLoopSfx();
    } else {
      this.physics.world.resume();
    }
  }

  update(time, deltaMs) {
    const dt = Math.min(0.05, deltaMs * 0.001);
    const input = inputManager.update();

    if (input.pauseJustPressed && !this.stageEnded) {
      const hud = this.scene.get('HUDScene');
      if (hud) hud.togglePause();
    }

    if (this.paused) return;

    // Update particles
    for (const p of this.particlePool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.spr.setVisible(false).setActive(false);
        continue;
      }
      p.vy += p.grav * dt;
      p.spr.x += p.vx * dt;
      p.spr.y += p.vy * dt;
      p.spr.setAlpha(Math.max(0, p.life / p.maxLife));
    }

    if (!this.stageEnded) {
      // Bonus countdown timer
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      // Update Player
      this.player.update(dt, input, this.levelObjects, this.diffPreset);

      // Fall below bottom pit check
      if (this.player.sprite.y > this.levelPixelHeight + 140 && !this.player.dead) {
        this.onPlayerFellInHazard();
      }

      // Tutorial hints trigger
      const T = CONFIG.tileSize;
      for (const h of (this.levelDef.hints || [])) {
        if (this.shownHints.has(h.key)) continue;
        if (Math.abs(this.player.sprite.x - h.tx * T) < 160) {
          this.shownHints.add(h.key);
          this.showToast(h.key);
        }
      }

      // Active Popeye punch collision check against Enemies, Boss, Breakables, Deflectable Barrels!
      const punchRect = this.player.getPunchHitbox();
      if (punchRect) {
        const dmg = this.player.getPunchDamage();
        const kb = this.player.getPunchKnockback() * this.player.facing;
        const isSuper = this.player.superTimer > 0;

        this.levelObjects.hitBreakables(punchRect, this.player);
        this.levelObjects.deflectProjectiles(punchRect, this.player);

        for (const en of this.enemies) {
          if (en.state === 'dead' || en.sleeping || !en.sprite.active) continue;
          if (this.player.punchHitSet.has(en)) continue;
          if (Phaser.Geom.Intersects.RectangleToRectangle(punchRect, en.sprite.getBounds())) {
            this.player.punchHitSet.add(en);
            en.takeDamage(dmg, kb, isSuper);
          }
        }

        if (this.boss && this.boss.sprite.active && !this.player.punchHitSet.has(this.boss)) {
          if (Phaser.Geom.Intersects.RectangleToRectangle(punchRect, this.boss.sprite.getBounds())) {
            this.player.punchHitSet.add(this.boss);
            this.boss.takeDamage(dmg, this.player.sprite.x, false);
          }
        }
      }

      // Update World Objects & Hazards
      this.levelObjects.update(dt, this.player);

      // Update Enemies with off-screen sleep culling
      const camRect = this.cameras.main.worldView;
      const pRect = this.player.sprite.getBounds();
      for (const en of this.enemies) {
        en.update(dt, this.player, camRect);
        if (en.state !== 'dead' && !en.sleeping && en.sprite.active && !this.player.dead) {
          if (Phaser.Geom.Intersects.RectangleToRectangle(pRect, en.sprite.getBounds())) {
            if (this.player.superTimer > 0) {
              en.takeDamage(99, this.player.facing * 850, true);
            } else if (en.state !== 'hurt') {
              this.player.takeHit(en.sprite.x, Boolean(en.def.knockdownPlayer));
            }
          }
        }
      }

      // Update Boss Bluto
      if (this.boss) {
        this.boss.update(dt, this.player);
      }

      // Update Side Characters (Swee'Pea, Wimpy, Jeep, Olive)
      this.sideChars.update(dt, this.player);
    }

    // Smooth Camera Follow with Deadzone & Forward Look-Ahead!
    const cam = this.cameras.main;
    const targetLook = this.player.facing * CONFIG.camera.lookAheadX;
    this.camLookOffset = Phaser.Math.Linear(this.camLookOffset, targetLook, CONFIG.camera.lookAheadLerp);

    const desiredX = this.player.sprite.x + this.camLookOffset;
    const desiredY = this.player.sprite.y - 140;

    // Deadzone filter
    const dzX = CONFIG.camera.deadzoneWidth * 0.5;
    const dzY = CONFIG.camera.deadzoneHeight * 0.5;
    if (Math.abs(desiredX - this.camTarget.x) > dzX) {
      const edgeX = desiredX - Math.sign(desiredX - this.camTarget.x) * dzX;
      this.camTarget.x = Phaser.Math.Linear(this.camTarget.x, edgeX, CONFIG.camera.followLerpX);
    }
    if (Math.abs(desiredY - this.camTarget.y) > dzY) {
      const edgeY = desiredY - Math.sign(desiredY - this.camTarget.y) * dzY;
      this.camTarget.y = Phaser.Math.Linear(this.camTarget.y, edgeY, CONFIG.camera.followLerpY);
    }
    cam.centerOn(this.camTarget.x, this.camTarget.y);

    // Update Parallax Horizontal Scroll
    for (const pl of this.parallaxLayers) {
      if (pl.speed > 0) {
        pl.ts.tilePositionX = (cam.scrollX * pl.speed) / pl.scaleY;
      }
    }
  }
}
