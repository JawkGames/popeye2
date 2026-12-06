import { platformBridge } from './PlatformBridge.js';

/**
 * Shuffle-bag pool: guarantees every variation plays once before any repeats.
 */
class ShuffleBag {
  constructor(items) {
    this.source = [...items];
    this.bag = [];
  }

  next() {
    if (this.bag.length === 0) {
      this.bag = [...this.source];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop();
  }
}

const SFX_GROUPS = {
  punch: ['punch_1', 'punch_2', 'punch_3', 'punch_4'],
  hit: ['hit_1', 'hit_2', 'hit_3'],
  hurt: ['hurt_1', 'hurt_2'],
  jump: ['jump_1', 'jump_2'],
  land: ['land_1', 'land_2'],
  step_wood: ['step_wood_1', 'step_wood_2'],
  step_dirt: ['step_dirt_1', 'step_dirt_2'],
  step_metal: ['step_metal_1', 'step_metal_2'],
  climb: ['climb_1', 'climb_2'],
};

class AudioManager {
  constructor() {
    this.game = null;
    this.muted = false;
    this.backgrounded = false;
    this.currentBgm = null;
    this.currentBgmKey = null;
    this.loopSfx = new Map();
    this.bags = new Map();
    for (const [k, list] of Object.entries(SFX_GROUPS)) {
      this.bags.set(k, new ShuffleBag(list));
    }
    this._lifecycleBound = false;
  }

  attach(game, initialMuted = false) {
    this.game = game;
    this.muted = Boolean(initialMuted);
    this.applyMute();

    if (!this._lifecycleBound) {
      this._lifecycleBound = true;
      const setBg = (isHidden) => {
        this.backgrounded = isHidden;
        this.applyMute();
        if (this.game?.sound?.context) {
          try {
            if (isHidden && this.game.sound.context.state === 'running') {
              this.game.sound.context.suspend();
            } else if (!isHidden && !this.muted && this.game.sound.context.state === 'suspended') {
              this.game.sound.context.resume();
            }
          } catch (_) {}
        }
      };

      document.addEventListener('visibilitychange', () => setBg(document.hidden));
      window.addEventListener('blur', () => setBg(true));
      window.addEventListener('focus', () => setBg(false));
      window.addEventListener('pagehide', () => setBg(true));
      platformBridge.onAppStateChange((isActive) => setBg(!isActive));
    }
  }

  applyMute() {
    if (!this.game || !this.game.sound) return;
    this.game.sound.mute = this.muted || this.backgrounded;
  }

  setMuted(m) {
    this.muted = Boolean(m);
    this.applyMute();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playSfx(name, config = {}) {
    if (!this.game || !this.game.sound || this.muted || this.backgrounded) return null;
    const key = this.bags.has(name) ? this.bags.get(name).next() : name;
    if (!this.game.cache.audio.exists(key)) return null;
    try {
      const vol = config.volume !== undefined ? config.volume : 0.72;
      const rate = config.rate !== undefined ? config.rate : (0.96 + Math.random() * 0.08);
      this.game.sound.play(key, { volume: vol, rate, loop: Boolean(config.loop) });
      return key;
    } catch (_) {
      return null;
    }
  }

  playFootstep(surface = 'wood') {
    const grp = surface === 'dirt' ? 'step_dirt' : (surface === 'metal' ? 'step_metal' : 'step_wood');
    this.playSfx(grp, { volume: 0.42 });
  }

  startLoopSfx(id, key, volume = 0.45) {
    if (!this.game || !this.game.sound) return;
    if (this.loopSfx.has(id)) return;
    if (!this.game.cache.audio.exists(key)) return;
    try {
      const snd = this.game.sound.add(key, { loop: true, volume });
      snd.play();
      this.loopSfx.set(id, snd);
    } catch (_) {}
  }

  stopLoopSfx(id) {
    const snd = this.loopSfx.get(id);
    if (snd) {
      try { snd.stop(); snd.destroy(); } catch (_) {}
      this.loopSfx.delete(id);
    }
  }

  stopAllLoopSfx() {
    for (const id of [...this.loopSfx.keys()]) this.stopLoopSfx(id);
  }

  playBgm(key, volume = 0.40) {
    if (!this.game || !this.game.sound) return;
    if (this.currentBgmKey === key && this.currentBgm && this.currentBgm.isPlaying) return;
    this.stopBgm();
    if (!this.game.cache.audio.exists(key)) return;
    try {
      this.currentBgm = this.game.sound.add(key, { loop: true, volume });
      this.currentBgmKey = key;
      this.currentBgm.play();
    } catch (_) {}
  }

  stopBgm() {
    if (this.currentBgm) {
      try { this.currentBgm.stop(); this.currentBgm.destroy(); } catch (_) {}
      this.currentBgm = null;
      this.currentBgmKey = null;
    }
  }
}

export const audioManager = new AudioManager();
