import { platformBridge } from './PlatformBridge.js';
import { detectDeviceLang } from '../data/i18n.js';

const SAVE_KEY = 'popeye2_save_v1';

const DEFAULT_SAVE = {
  unlockedIndex: 0,      // 0..15 (16 stages total)
  difficulty: 'normal',  // easy | normal | hard
  lang: null,            // null => detect device language on first launch
  muted: false,
  totalScore: 0,
  stages: {},            // { "w1_1": { stars: 3, bestScore: 4200, cleared: true } }
};

class SaveManager {
  constructor() {
    this.data = { ...DEFAULT_SAVE, stages: {} };
    this.loaded = false;
  }

  async load() {
    const raw = await platformBridge.storageGet(SAVE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        this.data = {
          ...DEFAULT_SAVE,
          ...parsed,
          stages: { ...(parsed.stages || {}) },
        };
      } catch (_) {}
    }
    if (!this.data.lang) {
      this.data.lang = detectDeviceLang();
    }
    this.loaded = true;
    return this.data;
  }

  async save() {
    await platformBridge.storageSet(SAVE_KEY, JSON.stringify(this.data));
  }

  getStageRecord(stageId) {
    return this.data.stages[stageId] || { stars: 0, bestScore: 0, cleared: false };
  }

  recordStageClear(stageId, stageIndex, score, stars) {
    const prev = this.getStageRecord(stageId);
    this.data.stages[stageId] = {
      cleared: true,
      stars: Math.max(prev.stars, Math.min(3, stars)),
      bestScore: Math.max(prev.bestScore, score),
    };
    if (stageIndex + 1 > this.data.unlockedIndex) {
      this.data.unlockedIndex = Math.min(15, stageIndex + 1);
    }
    this.data.totalScore = Object.values(this.data.stages).reduce((acc, s) => acc + (s.bestScore || 0), 0);
    this.save();
  }

  setDifficulty(diff) {
    this.data.difficulty = diff;
    this.save();
  }

  setLang(code) {
    this.data.lang = code;
    this.save();
  }

  setMuted(muted) {
    this.data.muted = Boolean(muted);
    this.save();
  }

  getTotalStars() {
    return Object.values(this.data.stages).reduce((acc, s) => acc + (s.stars || 0), 0);
  }
}

export const saveManager = new SaveManager();
