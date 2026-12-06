import { CONFIG } from '../config.js';
import { HAZARDS } from '../data/hazards.js';
import { ITEMS } from '../data/items.js';
import { audioManager } from '../systems/AudioManager.js';
import { spriteRect } from '../systems/Hitbox.js';

/**
 * Data-driven LevelObjects Manager.
 * Handles ALL tiles, platforms, ladders, ropes, hazards (with fair pre-telegraphing!),
 * collectibles, breakable walls/crates, lit bombs, checkpoints, exit door, collapsing chase,
 * and object-pooled enemy projectiles!
 */
export class LevelObjects {
  constructor(scene) {
    this.scene = scene;
    this.solidGroup = scene.physics.add.staticGroup();
    this.oneWayGroup = scene.physics.add.staticGroup();
    this.lowCeilings = [];
    this.ladders = [];
    this.ropes = [];
    this.crumblingBridges = [];
    this.movingPlatforms = [];
    this.conveyors = [];
    this.presses = [];
    this.flamePipes = [];
    this.fallingWeights = [];
    this.swingLoads = [];
    this.springs = [];
    this.breakables = [];
    this.bombs = [];
    this.items = [];
    this.waterZones = [];
    this.checkpoint = null;
    this.exitDoor = null;
    this.chaseState = null;

    // Object pool for enemy projectiles (coconuts, barrels, wrenches) — zero GC churn!
    this.projectilePool = [];
    for (let i = 0; i < 16; i++) {
      const p = scene.physics.add.sprite(-999, -999, 'objects', 'coconut');
      p.setActive(false).setVisible(false).setDepth(29);
      p.body.enable = false;
      this.projectilePool.push(p);
    }
  }

  build(levelDef, worldCfg) {
    const T = CONFIG.tileSize;
    const H = levelDef.heightTiles;
    const tileKeys = worldCfg.tiles;

    // 1. Solid Ground Floors
    for (const fl of (levelDef.floors || [])) {
      for (let tx = fl.x1; tx <= fl.x2; tx++) {
        const top = this.solidGroup.create(tx * T + T * 0.5, fl.y * T + T * 0.5, 'tilesets', tileKeys.top);
        top.setDepth(12).refreshBody();
        for (let ty = fl.y + 1; ty < H; ty++) {
          this.scene.add.image(tx * T + T * 0.5, ty * T + T * 0.5, 'tilesets', tileKeys.solid).setDepth(11);
        }
      }
      // Ultrawide visual edge continuation (zero cut-off on 20:9 / 21:9 displays!)
      if (fl.x1 === 0) {
        for (let tx = -8; tx < 0; tx++) {
          this.scene.add.image(tx * T + T * 0.5, fl.y * T + T * 0.5, 'tilesets', tileKeys.top).setDepth(12);
          for (let ty = fl.y + 1; ty < H; ty++) {
            this.scene.add.image(tx * T + T * 0.5, ty * T + T * 0.5, 'tilesets', tileKeys.solid).setDepth(11);
          }
        }
      }
      if (fl.x2 >= levelDef.widthTiles - 1) {
        for (let tx = levelDef.widthTiles; tx < levelDef.widthTiles + 10; tx++) {
          this.scene.add.image(tx * T + T * 0.5, fl.y * T + T * 0.5, 'tilesets', tileKeys.top).setDepth(12);
          for (let ty = fl.y + 1; ty < H; ty++) {
            this.scene.add.image(tx * T + T * 0.5, ty * T + T * 0.5, 'tilesets', tileKeys.solid).setDepth(11);
          }
        }
      }
    }

    // 2. Platforms (solid or one-way)
    for (const pl of (levelDef.platforms || [])) {
      const yPx = pl.y * T + 16;
      const group = pl.oneWay ? this.oneWayGroup : this.solidGroup;
      for (let tx = pl.x1; tx <= pl.x2; tx++) {
        const spr = group.create(tx * T + T * 0.5, yPx, 'tilesets', tileKeys.plat);
        spr.setDepth(13).refreshBody();
        if (pl.oneWay) {
          spr.body.checkCollision.down = false;
          spr.body.checkCollision.left = false;
          spr.body.checkCollision.right = false;
        }
      }
      if (!pl.oneWay) {
        this.lowCeilings.push({ x1: pl.x1 * T, x2: (pl.x2 + 1) * T, bottomY: yPx + 16 });
      }
    }

    // 3. Water Hazard Zones + Decorative Waterfalls (e.g., World 2-3 hidden Jeep passage!)
    for (const w of (levelDef.water || [])) {
      const x1 = w.x1 * T;
      const x2 = (w.x2 + 1) * T;
      const yTop = w.y * T;
      for (let tx = w.x1; tx <= w.x2; tx++) {
        const tile = this.scene.add.image(tx * T + T * 0.5, yTop + T * 0.5, 'tilesets', 't_water_0').setDepth(35);
        this.scene.time.addEvent({
          delay: 350,
          loop: true,
          callback: () => {
            if (tile.active) tile.setFrame(tile.frame.name === 't_water_0' ? 't_water_1' : 't_water_0');
          },
        });
      }
      this.waterZones.push(new Phaser.Geom.Rectangle(x1, yTop + 14, x2 - x1, T * 3));
    }
    for (const wf of (levelDef.waterfalls || [])) {
      for (let tx = wf.x1; tx <= wf.x2; tx++) {
        for (let ty = wf.y1; ty <= wf.y2; ty++) {
          this.scene.add.image(tx * T + T * 0.5, ty * T + T * 0.5, 'tilesets', 't_waterfall').setDepth(36).setAlpha(0.76);
        }
      }
    }

    // 4. Ladders
    for (const lad of (levelDef.ladders || [])) {
      const x = lad.tx * T + T * 0.5;
      for (let ty = Math.floor(lad.y1); ty < lad.y2; ty++) {
        this.scene.add.image(x, ty * T + T * 0.5, 'objects', 'ladder').setDepth(14);
      }
      this.ladders.push({ x, topY: lad.y1 * T, bottomY: lad.y2 * T });
    }

    // 5. Hanging / Swinging Ropes & Jungle Vines
    for (const rp of (levelDef.ropes || [])) {
      const x = rp.tx * T + T * 0.5;
      const topY = rp.topTy * T;
      const lengthPx = rp.lengthTiles * T;
      const segs = [];
      const frame = rp.vine ? 'vine' : 'rope';
      for (let i = 0; i < rp.lengthTiles; i++) {
        segs.push(this.scene.add.image(x, topY + i * T + T * 0.5, 'objects', frame).setDepth(15));
      }
      this.ropes.push({ x, topY, lengthPx, swing: Boolean(rp.swing), angle: 0, segs });
    }

    // 6. Hazards & Interactive Obstacles (Data-driven!)
    for (const hz of (levelDef.hazards || [])) {
      this.createHazard(hz, T);
    }

    // 7. Collectibles & Items
    for (const it of (levelDef.items || [])) {
      this.createItem(it, T);
    }

    // 8. Mid-Level Checkpoint
    if (levelDef.checkpoint) {
      const cx = levelDef.checkpoint.tx * T + T * 0.5;
      const cy = levelDef.checkpoint.ty * T + T;
      const spr = this.scene.add.image(cx, cy, 'objects', 'checkpoint_idle').setOrigin(0.5, 0.96).setDepth(16);
      this.checkpoint = { x: cx, y: cy, sprite: spr, reached: false };
    }

    // 9. Stage Exit Door / Flag (non-boss levels)
    if (levelDef.exit) {
      const ex = levelDef.exit.tx * T + T * 0.5;
      const ey = levelDef.exit.ty * T + T;
      const spr = this.scene.add.image(ex, ey, 'objects', 'exit_door').setOrigin(0.5, 0.96).setDepth(16);
      this.exitDoor = { x: ex, y: ey, sprite: spr };
    }

    // 10. Collapsing Pier Chase (World 1-3!)
    if (levelDef.collapsingChase) {
      const ch = levelDef.collapsingChase;
      this.chaseState = {
        active: false,
        startX: ch.startTx * T,
        endX: ch.endTx * T,
        collapseX: (ch.startTx - 3) * T,
        speed: ch.speed || 240,
        dustTimer: 0,
      };
    }
  }

  createHazard(hz, T) {
    const def = HAZARDS[hz.type];
    if (!def) return;

    if (hz.type === 'fishing_net') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T;
      const spr = this.solidGroup.create(x, y, 'objects', def.frame);
      spr.setDepth(22).refreshBody();
      // Leave clean 96px crouch clearance below the net!
      this.lowCeilings.push({ x1: x - 96, x2: x + 96, bottomY: y + 48 });
      return;
    }

    if (hz.type === 'crumbling_bridge') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T + 16;
      const spr = this.scene.physics.add.sprite(x, y, 'objects', def.frame).setDepth(17);
      spr.body.setAllowGravity(false).setImmovable(true);
      spr.body.setSize(def.width, def.height);
      const bridge = { sprite: spr, homeX: x, homeY: y, state: 'idle', timer: 0 };
      this.crumblingBridges.push(bridge);
      this.scene.physics.add.collider(this.scene.player.sprite, spr, () => {
        if (bridge.state === 'idle' && this.scene.player.body.touching.down) {
          bridge.state = 'shaking';
          bridge.timer = def.shakeDuration;
          audioManager.playSfx('warning', { volume: 0.35, rate: 0.8 });
        }
      });
      return;
    }

    if (hz.type === 'crane_platform' || hz.type === 'elevator') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T + 16;
      const spr = this.scene.physics.add.sprite(x, y, 'objects', def.frame).setDepth(18);
      spr.body.setAllowGravity(false).setImmovable(true);
      spr.body.setSize(def.width, def.height);
      spr.body.setOffset(0, 32);
      const mp = {
        sprite: spr,
        homeX: x,
        homeY: y,
        prevX: x,
        prevY: y,
        isVertical: hz.type === 'elevator',
        range: hz.type === 'elevator' ? (hz.rangeY || def.defaultRangeY) : (hz.rangeX || def.defaultRangeX),
        speed: hz.speed || (hz.type === 'elevator' ? def.defaultSpeed : def.defaultSpeed),
        phase: Math.random() * Math.PI,
      };
      this.movingPlatforms.push(mp);
      this.scene.physics.add.collider(this.scene.player.sprite, spr, () => {
        if (this.scene.player.body.touching.down) {
          this.scene.player.platformDeltaX = spr.x - mp.prevX;
          this.scene.player.platformDeltaY = spr.y - mp.prevY;
        }
      });
      return;
    }

    if (hz.type === 'conveyor') {
      const y = hz.ty * T + 16;
      const tiles = [];
      for (let tx = hz.x1; tx <= hz.x2; tx++) {
        const spr = this.solidGroup.create(tx * T + T * 0.5, y, 'tilesets', 't_conveyor_0').setDepth(16).refreshBody();
        if (hz.speed < 0) spr.setFlipX(true);
        tiles.push(spr);
      }
      this.conveyors.push({
        x1: hz.x1 * T,
        x2: (hz.x2 + 1) * T,
        yTop: y - 16,
        speed: hz.speed || def.defaultSpeed,
        tiles,
        animT: 0,
      });
      return;
    }

    if (hz.type === 'factory_press') {
      const x = hz.tx * T + T * 0.5;
      const topY = hz.topTy * T;
      const spr = this.scene.add.image(x, topY, 'objects', def.frame).setOrigin(0.5, 0.2).setDepth(24);
      this.presses.push({
        sprite: spr,
        x,
        topY,
        dropPx: hz.dropPx || 230,
        period: def.period,
        t: hz.phase || 0,
      });
      return;
    }

    if (hz.type === 'flame_pipe') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T;
      this.scene.add.image(x, y, 'objects', def.frame).setDepth(21);
      const jet = this.scene.add.image(x, y + 84, 'objects', def.jetFrame).setDepth(20).setVisible(false);
      this.flamePipes.push({ x, y, jet, period: def.period, t: hz.phase || 0, sparkT: 0 });
      return;
    }

    if (hz.type === 'falling_anvil' || hz.type === 'falling_weight') {
      const x = hz.tx * T + T * 0.5;
      const startY = hz.startTy * T;
      const groundY = hz.groundTy * T;
      const shadow = this.scene.add.image(x, groundY - 4, 'objects', def.shadowFrame).setDepth(15).setScale(0.2).setAlpha(0);
      const spr = this.scene.add.image(x, startY, 'objects', def.frame).setDepth(26).setVisible(false);
      this.fallingWeights.push({
        sprite: spr,
        shadow,
        def,
        x,
        startY,
        groundY,
        state: 'idle', // idle | warn | fall | cooldown
        timer: 0,
      });
      return;
    }

    if (hz.type === 'swing_load') {
      const px = hz.tx * T + T * 0.5;
      const py = hz.pivotTy * T;
      const cable = this.scene.add.line(0, 0, px, py, px, py + (hz.length || 210), 0x37474f, 1).setOrigin(0).setLineWidth(4).setDepth(17);
      const spr = this.scene.physics.add.sprite(px, py + (hz.length || 210), 'objects', def.frame).setDepth(19);
      spr.body.setAllowGravity(false).setImmovable(true);
      spr.body.setSize(def.width, 46);
      const sl = {
        sprite: spr,
        cable,
        px,
        py,
        prevX: px,
        prevY: py + (hz.length || 210),
        length: hz.length || def.defaultLength,
        amplitude: hz.amplitude || def.defaultAmplitude,
        speed: hz.speed || def.defaultSpeed,
        t: Math.random() * Math.PI,
      };
      this.swingLoads.push(sl);
      this.scene.physics.add.collider(this.scene.player.sprite, spr, () => {
        if (this.scene.player.body.touching.down) {
          this.scene.player.platformDeltaX = spr.x - sl.prevX;
          this.scene.player.platformDeltaY = spr.y - sl.prevY;
        }
      });
      return;
    }

    if (hz.type === 'spring') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T + T * 0.5;
      const spr = this.scene.add.image(x, y, 'objects', def.frameIdle).setOrigin(0.5, 0.92).setDepth(18);
      this.springs.push({ sprite: spr, x, y, cooldown: 0 });
      return;
    }

    if (hz.type === 'cracked_wall' || hz.type === 'heavy_crate') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T + T * 0.5;
      const spr = this.solidGroup.create(x, y, 'objects', def.frame).setDepth(20).refreshBody();
      this.breakables.push({
        sprite: spr,
        def,
        hp: def.hp,
        broken: false,
      });
      return;
    }

    if (hz.type === 'lit_bomb') {
      const x = hz.tx * T + T * 0.5;
      const y = hz.ty * T + T;
      const spr = this.scene.add.image(x, y, 'objects', 'bomb_0').setOrigin(0.5, 0.92).setDepth(23);
      const txt = this.scene.add.text(x, y - 92, `${Math.ceil(hz.fuse || def.fuseDuration)}`, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: '26px',
        color: '#ffeb3b',
        stroke: '#b71c1c',
        strokeThickness: 6,
      }).setOrigin(0.5).setDepth(35);
      this.bombs.push({
        id: `bomb_${this.bombs.length}`,
        sprite: spr,
        txt,
        x,
        y,
        fuse: hz.fuse || def.fuseDuration,
        active: false, // Fuse starts ticking once player approaches within sight!
        done: false,
        animT: 0,
      });
    }
  }

  createItem(it, T) {
    const def = ITEMS[it.type];
    if (!def) return;
    const x = it.tx * T + T * 0.5;
    const y = it.ty * T + T * 0.5;
    const spr = this.scene.add.image(x, y, 'objects', def.frame).setDepth(21);
    this.items.push({
      sprite: spr,
      def,
      x,
      baseY: y,
      secret: Boolean(it.secret || def.isSecret),
      respawn: it.respawn || 0,
      respawnTimer: 0,
      collected: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // ---- Helper Queries for Player ----
  findLadderAt(px, py) {
    for (const l of this.ladders) {
      if (Math.abs(px - l.x) < 42 && py >= l.topY - 24 && py <= l.bottomY + 24) {
        return l;
      }
    }
    return null;
  }

  findRopeAt(px, py) {
    for (const r of this.ropes) {
      const tipX = r.x + Math.sin(r.angle) * (r.lengthPx * 0.65);
      if (Math.abs(px - tipX) < 56 && py >= r.topY && py <= r.topY + r.lengthPx + 40) {
        return r;
      }
    }
    return null;
  }

  hasLowCeilingAbove(px, footY, standH) {
    const headY = footY - standH;
    for (const c of this.lowCeilings) {
      if (px + 24 > c.x1 && px - 24 < c.x2) {
        if (c.bottomY > headY && c.bottomY < footY - 40) return true;
      }
    }
    return false;
  }

  // ---- Object-Pooled Enemy Projectile Spawner ----
  spawnProjectile(x, y, vx, vy, frame, hasGravity = true, deflectable = false) {
    const p = this.projectilePool.find((obj) => !obj.active);
    if (!p) return null;
    p.setTexture('objects', frame);
    p.setPosition(x, y);
    p.setActive(true).setVisible(true);
    p.body.enable = true;
    p.body.allowGravity = hasGravity;
    p.body.setGravityY(hasGravity ? 950 : 0);
    p.body.setVelocity(vx, vy);
    p.body.setSize(44, 44);
    p.setData('deflectable', deflectable);
    p.setData('deflected', false);
    p.setData('life', 4.5);
    return p;
  }

  hitBreakables(punchRect, player) {
    for (const b of this.breakables) {
      if (b.broken || !b.sprite.active) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(punchRect, spriteRect(b.sprite))) {
        const req = b.def.minMuscleStage || CONFIG.muscle.breakWallMinStage;
        if (player.muscleStage < req && player.superTimer <= 0) {
          audioManager.playSfx('anvil_clang', { volume: 0.45, rate: 1.3 });
          this.scene.showToast('needSpinach');
          return true;
        }
        b.hp -= player.superTimer > 0 ? 99 : 1;
        this.scene.spawnParticles('fx_dust', b.sprite.x, b.sprite.y, 10);
        if (b.hp <= 0) {
          b.broken = true;
          audioManager.playSfx('wall_break', { volume: 0.8 });
          this.scene.cameras.main.shake(140, 0.008);
          b.sprite.destroy();
        } else {
          audioManager.playSfx('hit', { volume: 0.75 });
          b.sprite.setTint(0xffcc80);
          this.scene.time.delayedCall(120, () => { if (b.sprite.active) b.sprite.clearTint(); });
        }
        return true;
      }
    }
    return false;
  }

  deflectProjectiles(punchRect, player) {
    for (const p of this.projectilePool) {
      if (!p.active || !p.getData('deflectable') || p.getData('deflected')) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(punchRect, spriteRect(p))) {
        p.setData('deflected', true);
        p.body.setVelocity(player.facing * 720, -240);
        audioManager.playSfx('hit', { volume: 0.9, rate: 1.15 });
        this.scene.spawnParticles('fx_pow', p.x, p.y, 1);
      }
    }
  }

  resetChaseOnRespawn() {
    if (this.chaseState) {
      this.chaseState.active = false;
      this.chaseState.collapseX = this.chaseState.startX - 192;
    }
  }

  update(dt, player) {
    const now = this.scene.time.now * 0.001;
    const px = player.sprite.x;
    const py = player.sprite.y;
    const pRect = player.getHurtRect();

    // Update swinging rope visuals
    for (const r of this.ropes) {
      if (player.onRope !== r && r.swing) {
        r.angle = Math.sin(now * 1.6 + r.x * 0.01) * 0.12;
      }
      const T = CONFIG.tileSize;
      r.segs.forEach((seg, idx) => {
        const d = idx * T + T * 0.5;
        seg.setPosition(r.x + Math.sin(r.angle) * d, r.topY + Math.cos(r.angle) * d);
        seg.setRotation(-r.angle);
      });
    }

    // Update crumbling bridges (1s shake telegraph -> snap -> respawn!)
    for (const br of this.crumblingBridges) {
      if (br.state === 'shaking') {
        br.timer -= dt;
        br.sprite.x = br.homeX + Math.sin(now * 60) * 4;
        if (br.timer <= 0) {
          br.state = 'fallen';
          br.timer = HAZARDS.crumbling_bridge.respawnDelay;
          br.sprite.body.enable = false;
          audioManager.playSfx('wall_break', { volume: 0.45, rate: 1.35 });
          this.scene.tweens.add({ targets: br.sprite, y: br.homeY + 180, alpha: 0, duration: 380 });
        }
      } else if (br.state === 'fallen') {
        br.timer -= dt;
        if (br.timer <= 0) {
          br.state = 'idle';
          br.sprite.setPosition(br.homeX, br.homeY).setAlpha(1);
          br.sprite.body.enable = true;
        }
      }
    }

    // Update moving crane platforms & elevators
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      mp.phase += (mp.speed / Math.max(80, mp.range)) * dt;
      const offset = Math.sin(mp.phase) * (mp.range * 0.5);
      if (mp.isVertical) {
        mp.sprite.y = mp.homeY + offset;
      } else {
        mp.sprite.x = mp.homeX + offset;
      }
      mp.sprite.body.updateFromGameObject();
    }

    // Update conveyor belts (push grounded Popeye!)
    for (const cv of this.conveyors) {
      cv.animT += dt;
      if (cv.animT >= 0.10) {
        cv.animT = 0;
        for (const t of cv.tiles) {
          const next = t.frame.name === 't_conveyor_0' ? 't_conveyor_1' : (t.frame.name === 't_conveyor_1' ? 't_conveyor_2' : 't_conveyor_0');
          t.setFrame(next);
        }
      }
      if (player.body.blocked.down && px > cv.x1 && px < cv.x2 && Math.abs(py - cv.yTop) < 34) {
        player.conveyorVelX = cv.speed;
      }
    }

    // Update rhythmic factory presses (visible rattle telegraph before slamming!)
    const pDef = HAZARDS.factory_press;
    for (const pr of this.presses) {
      pr.t = (pr.t + dt) % pr.period;
      const t = pr.t;
      if (t < pDef.telegraphDuration) {
        pr.sprite.setPosition(pr.x + Math.sin(now * 70) * 3, pr.topY);
      } else if (t < pDef.telegraphDuration + pDef.slamDuration) {
        const k = (t - pDef.telegraphDuration) / pDef.slamDuration;
        pr.sprite.setPosition(pr.x, pr.topY + k * pr.dropPx);
      } else if (t < pDef.telegraphDuration + pDef.slamDuration + pDef.holdDuration) {
        pr.sprite.setPosition(pr.x, pr.topY + pr.dropPx);
      } else {
        const rem = pr.period - (pDef.telegraphDuration + pDef.slamDuration + pDef.holdDuration);
        const k = 1 - (t - (pDef.telegraphDuration + pDef.slamDuration + pDef.holdDuration)) / Math.max(0.1, rem);
        pr.sprite.setPosition(pr.x, pr.topY + k * pr.dropPx);
      }
      if (Phaser.Geom.Intersects.RectangleToRectangle(pRect, spriteRect(pr.sprite))) {
        player.takeHit(pr.x, true);
      }
    }

    // Update welding flame pipes (sparks telegraph before flame erupts!)
    const fDef = HAZARDS.flame_pipe;
    for (const fp of this.flamePipes) {
      fp.t = (fp.t + dt) % fp.period;
      if (fp.t < fDef.telegraphDuration) {
        fp.jet.setVisible(false);
        fp.sparkT += dt;
        if (fp.sparkT > 0.16) {
          fp.sparkT = 0;
          this.scene.spawnParticles('fx_spark', fp.x, fp.y + 34, 3);
        }
      } else if (fp.t < fDef.telegraphDuration + fDef.activeDuration) {
        fp.jet.setVisible(true);
        fp.jet.setScale(0.95 + Math.sin(now * 45) * 0.08, 1);
        if (Phaser.Geom.Intersects.RectangleToRectangle(pRect, spriteRect(fp.jet))) {
          player.takeHit(fp.x, false);
        }
      } else {
        fp.jet.setVisible(false);
      }
    }

    // Update falling anvils & iron weights (growing shadow warns before drop!)
    for (const fw of this.fallingWeights) {
      if (fw.state === 'idle') {
        if (Math.abs(px - fw.x) < fw.def.triggerDistX) {
          fw.state = 'warn';
          fw.timer = fw.def.telegraphDuration;
          fw.shadow.setAlpha(0.9).setScale(0.25);
          audioManager.playSfx('warning', { volume: 0.45, rate: 1.2 });
        }
      } else if (fw.state === 'warn') {
        fw.timer -= dt;
        const prog = 1 - Math.max(0, fw.timer / fw.def.telegraphDuration);
        fw.shadow.setScale(0.25 + prog * 0.95);
        if (fw.timer <= 0) {
          fw.state = 'fall';
          fw.sprite.setPosition(fw.x, fw.startY).setVisible(true);
        }
      } else if (fw.state === 'fall') {
        fw.sprite.y += fw.def.fallSpeed * dt;
        if (Phaser.Geom.Intersects.RectangleToRectangle(pRect, spriteRect(fw.sprite))) {
          player.takeHit(fw.x, true);
        }
        if (fw.sprite.y >= fw.groundY - 28) {
          fw.state = 'cooldown';
          fw.timer = fw.def.respawnDelay;
          fw.sprite.setVisible(false);
          fw.shadow.setAlpha(0);
          audioManager.playSfx('anvil_clang', { volume: 0.72 });
          this.scene.cameras.main.shake(100, 0.005);
          this.scene.spawnParticles('fx_dust', fw.x, fw.groundY - 12, 8);
        }
      } else if (fw.state === 'cooldown') {
        fw.timer -= dt;
        if (fw.timer <= 0) fw.state = 'idle';
      }
    }

    // Update pendulum swinging crane loads
    for (const sl of this.swingLoads) {
      sl.prevX = sl.sprite.x;
      sl.prevY = sl.sprite.y;
      sl.t += sl.speed * dt;
      const ang = Math.sin(sl.t) * sl.amplitude;
      const nx = sl.px + Math.sin(ang) * sl.length;
      const ny = sl.py + Math.cos(ang) * sl.length;
      sl.sprite.setPosition(nx, ny);
      sl.sprite.body.updateFromGameObject();
      sl.cable.setTo(sl.px, sl.py, nx, ny - 20);
    }

    // Update bounce springs
    for (const sp of this.springs) {
      sp.cooldown = Math.max(0, sp.cooldown - dt);
      if (sp.cooldown <= 0 && Math.abs(px - sp.x) < 48 && Math.abs(py - sp.y) < 44 && player.body.velocity.y >= -40) {
        sp.cooldown = 0.35;
        player.body.setVelocityY(CONFIG.player.springVelocity);
        sp.sprite.setFrame('spring_boing');
        audioManager.playSfx('spring', { volume: 0.78 });
        this.scene.time.delayedCall(260, () => { if (sp.sprite.active) sp.sprite.setFrame('spring_idle'); });
      }
    }

    // Update lit bombs (touch or punch to extinguish before timer runs out!)
    let anyBombTicking = false;
    for (const bm of this.bombs) {
      if (bm.done) continue;
      if (!bm.active && Math.abs(px - bm.x) < 620) {
        bm.active = true;
        this.scene.showToast('defuseBombs');
      }
      if (!bm.active) continue;
      anyBombTicking = true;

      bm.fuse -= dt;
      bm.animT += dt;
      if (bm.animT >= 0.09) {
        bm.animT = 0;
        const idx = (parseInt(bm.sprite.frame.name.split('_')[1], 10) + 1) % 3;
        bm.sprite.setFrame(`bomb_${idx}`);
      }
      bm.txt.setText(`${Math.max(0, Math.ceil(bm.fuse))}`);

      // Extinguish by touching or punching!
      if (Math.abs(px - bm.x) < 76 && Math.abs(py - bm.y) < 92 && !player.dead) {
        bm.done = true;
        bm.sprite.destroy();
        bm.txt.destroy();
        player.triggerDefuse();
        audioManager.playSfx('bomb_defuse', { volume: 0.82 });
        this.scene.spawnParticles('fx_water', bm.x, bm.y - 40, 10);
        this.scene.addScore(CONFIG.scores.bombDefuse, bm.x, bm.y - 90);
        continue;
      }

      // Explode if fuse runs out!
      if (bm.fuse <= 0) {
        bm.done = true;
        bm.sprite.destroy();
        bm.txt.destroy();
        audioManager.playSfx('explosion', { volume: 0.9 });
        this.scene.cameras.main.shake(300, 0.016);
        this.scene.spawnParticles('fx_pow', bm.x, bm.y - 40, 2);
        this.scene.spawnParticles('fx_spark', bm.x, bm.y - 40, 16);
        if (Phaser.Math.Distance.Between(px, py - 60, bm.x, bm.y - 40) < HAZARDS.lit_bomb.blastRadius) {
          player.takeHit(bm.x, true);
        }
      }
    }
    if (anyBombTicking) {
      audioManager.startLoopSfx('bomb_fuse', 'bomb_fuse', 0.36);
    } else {
      audioManager.stopLoopSfx('bomb_fuse');
    }

    // Update collectibles & respawning boss spinach
    for (const it of this.items) {
      if (it.collected) {
        if (it.respawn > 0) {
          it.respawnTimer -= dt;
          if (it.respawnTimer <= 0) {
            it.collected = false;
            it.sprite.setVisible(true);
            this.scene.spawnParticles('fx_spark', it.x, it.baseY, 6, 0x76ff5c);
          }
        }
        continue;
      }
      if (it.def.bobAmp > 0) {
        it.sprite.y = it.baseY + Math.sin(now * 3.5 + it.phase) * it.def.bobAmp;
      }
      if (Math.abs(px - it.x) < 62 && Math.abs((py - 72) - it.sprite.y) < 78) {
        it.collected = true;
        it.sprite.setVisible(false);
        if (it.respawn > 0) it.respawnTimer = it.respawn;
        this.scene.onItemCollected(it);
      }
    }

    // Water hazard check
    for (const wz of this.waterZones) {
      if (wz.contains(px, py - 18) && !player.dead) {
        audioManager.playSfx('splash', { volume: 0.85 });
        this.scene.spawnParticles('fx_water', px, wz.y, 14);
        this.scene.onPlayerFellInHazard();
        return;
      }
    }

    // Mid-level checkpoint check
    if (this.checkpoint && !this.checkpoint.reached && px >= this.checkpoint.x - 36) {
      this.checkpoint.reached = true;
      this.checkpoint.sprite.setFrame('checkpoint_active');
      this.scene.setCheckpoint(this.checkpoint.x, this.checkpoint.y - 20);
      audioManager.playSfx('star', { volume: 0.78 });
      this.scene.showToast('checkpoint');
      this.scene.spawnParticles('fx_spark', this.checkpoint.x, this.checkpoint.y - 70, 12, 0xfff176);
    }

    // Exit door check
    if (this.exitDoor && !player.victory && Math.abs(px - this.exitDoor.x) < 68 && Math.abs(py - this.exitDoor.y) < 120) {
      // Ensure Wimpy isn't still blocking if present
      const blockedByWimpy = this.scene.sideChars.wimpies.some((w) => !w.cleared && Math.abs(w.sprite.x - this.exitDoor.x) < 360);
      if (!blockedByWimpy) {
        this.scene.completeStage();
      }
    }

    // Collapsing Pier Chase (World 1-3!)
    if (this.chaseState) {
      const ch = this.chaseState;
      if (!ch.active && px >= ch.startX) {
        ch.active = true;
        this.scene.showToast('hintRun');
      }
      if (ch.active && ch.collapseX < ch.endX) {
        ch.collapseX += ch.speed * dt;
        ch.dustTimer += dt;
        if (ch.dustTimer > 0.14) {
          ch.dustTimer = 0;
          this.scene.spawnParticles('fx_dust', ch.collapseX, 15 * CONFIG.tileSize, 5);
          this.scene.cameras.main.shake(70, 0.004);
        }
        if (px < ch.collapseX + 12 && !player.dead) {
          audioManager.playSfx('wall_break', { volume: 0.85 });
          this.scene.onPlayerFellInHazard();
        }
      }
    }

    // Update Object-Pooled Projectiles
    for (const p of this.projectilePool) {
      if (!p.active) continue;
      p.angle += (p.body.velocity.x >= 0 ? 340 : -340) * dt;
      const life = p.getData('life') - dt;
      p.setData('life', life);
      if (life <= 0 || p.y > this.scene.levelPixelHeight + 120) {
        this.recycleProjectile(p);
        continue;
      }
      if (p.getData('deflected')) {
        // Deflected barrel hits Boss Bluto!
        const boss = this.scene.boss;
        if (boss && boss.sprite.active && Phaser.Geom.Intersects.RectangleToRectangle(spriteRect(p), boss.getHurtRect())) {
          boss.takeDamage(3, p.x, true);
          this.recycleProjectile(p);
        }
      } else if (!player.dead && Phaser.Geom.Intersects.RectangleToRectangle(spriteRect(p), pRect)) {
        if (player.takeHit(p.x, false)) {
          this.recycleProjectile(p);
        }
      }
    }
  }

  recycleProjectile(p) {
    p.setActive(false).setVisible(false);
    p.body.enable = false;
    p.setPosition(-999, -999);
  }
}
