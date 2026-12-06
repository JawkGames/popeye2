import { CONFIG } from '../config.js';

/**
 * PlatformBridge — Unified Web & Capacitor Native Android Bridge.
 * Automatically detects Capacitor.isNativePlatform() to hide browser-only UI,
 * handle Capacitor Preferences storage, AdMob lifecycle, and browser fullscreen + landscape lock.
 */
class PlatformBridge {
  constructor() {
    this.admobReady = false;
    this.bannerVisible = false;
    this.levelsCompletedSinceAd = 0;
    this.appStateListeners = new Set();
  }

  isNative() {
    try {
      return Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    } catch (_) {
      return false;
    }
  }

  getPlugin(name) {
    try {
      return window.Capacitor?.Plugins?.[name] || null;
    } catch (_) {
      return null;
    }
  }

  async init() {
    // Subscribe to Capacitor App lifecycle (background/foreground mute & pause)
    const AppPlugin = this.getPlugin('App');
    if (AppPlugin && typeof AppPlugin.addListener === 'function') {
      try {
        AppPlugin.addListener('appStateChange', ({ isActive }) => {
          for (const fn of this.appStateListeners) fn(isActive);
        });
      } catch (_) {}
    }

    // Native immersive fullscreen status bar hide
    if (this.isNative()) {
      const StatusBar = this.getPlugin('StatusBar');
      if (StatusBar) {
        try { await StatusBar.hide(); } catch (_) {}
      }
      await this.initAdMob();
    }
  }

  onAppStateChange(fn) {
    this.appStateListeners.add(fn);
    return () => this.appStateListeners.delete(fn);
  }

  // ---- Hybrid Storage (Capacitor Preferences + localStorage) ----
  async storageGet(key) {
    if (this.isNative()) {
      const Prefs = this.getPlugin('Preferences');
      if (Prefs && typeof Prefs.get === 'function') {
        try {
          const { value } = await Prefs.get({ key });
          if (value !== null && value !== undefined) return value;
        } catch (_) {}
      }
    }
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  async storageSet(key, value) {
    const str = String(value);
    try {
      window.localStorage.setItem(key, str);
    } catch (_) {}
    if (this.isNative()) {
      const Prefs = this.getPlugin('Preferences');
      if (Prefs && typeof Prefs.set === 'function') {
        try {
          await Prefs.set({ key, value: str });
        } catch (_) {}
      }
    }
  }

  // ---- Browser-only Fullscreen + Landscape Lock ----
  async toggleFullscreenLandscape() {
    if (this.isNative()) return;
    try {
      const doc = document;
      const el = doc.documentElement;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          try { await screen.orientation.lock('landscape'); } catch (_) {}
        }
      } else {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      }
    } catch (_) {}
  }

  // ---- AdMob Lifecycle (Banner ONLY in Main Menu, Interstitial every 2 levels, Rewarded Continue) ----
  async initAdMob() {
    if (!CONFIG.admob.enabled || !this.isNative()) return;
    const AdMob = this.getPlugin('AdMob');
    if (!AdMob) return;
    try {
      await AdMob.initialize({
        initializeForTesting: CONFIG.admob.testing,
      });
      this.admobReady = true;
    } catch (_) {
      this.admobReady = false;
    }
  }

  async showMenuBanner() {
    if (!CONFIG.admob.enabled || !this.isNative() || !this.admobReady || this.bannerVisible) return;
    const AdMob = this.getPlugin('AdMob');
    if (!AdMob) return;
    try {
      await AdMob.showBanner({
        adId: CONFIG.admob.ids.bannerMenu,
        adSize: 'BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: CONFIG.admob.testing,
      });
      this.bannerVisible = true;
    } catch (_) {}
  }

  async hideMenuBanner() {
    if (!this.bannerVisible) return;
    this.bannerVisible = false;
    const AdMob = this.getPlugin('AdMob');
    if (!AdMob) return;
    try {
      await AdMob.removeBanner();
    } catch (_) {}
  }

  async onLevelCompleted() {
    this.levelsCompletedSinceAd += 1;
    if (this.levelsCompletedSinceAd < CONFIG.admob.interstitialEveryNLevels) return;
    this.levelsCompletedSinceAd = 0;

    if (!CONFIG.admob.enabled || !this.isNative() || !this.admobReady) return;
    const AdMob = this.getPlugin('AdMob');
    if (!AdMob) return;
    try {
      await AdMob.prepareInterstitial({
        adId: CONFIG.admob.ids.interstitialLevel,
        isTesting: CONFIG.admob.testing,
      });
      await AdMob.showInterstitial();
    } catch (_) {}
  }

  /**
   * Shows Rewarded Ad to continue when out of lives.
   * Returns true if reward was granted (in web test mode, simulates immediate reward grant).
   */
  async showRewardedContinue() {
    if (!this.isNative()) {
      // Browser test mode: grant continue seamlessly
      return true;
    }
    if (!CONFIG.admob.enabled || !this.admobReady) return true;
    const AdMob = this.getPlugin('AdMob');
    if (!AdMob) return true;
    try {
      await AdMob.prepareRewardVideoAd({
        adId: CONFIG.admob.ids.rewardedContinue,
        isTesting: CONFIG.admob.testing,
      });
      const result = await AdMob.showRewardVideoAd();
      return Boolean(result);
    } catch (_) {
      return false;
    }
  }
}

export const platformBridge = new PlatformBridge();
