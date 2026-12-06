import { CONFIG } from '../config.js';

/**
 * ViewportManager — Zero-black-bars Ultrawide & Notch Safe-Area Layout Helper.
 * Keeps logical vertical resolution anchored to 1080px so ultrawide phones (19.5:9, 20:9, 21:9)
 * extend backgrounds & world seamlessly across the sides while pinning UI cleanly to screen corners
 * with CSS safe-area-inset notch margins.
 */
export function getSafeInsets(zoom = 1) {
  const style = getComputedStyle(document.documentElement);
  const parsePx = (v) => parseFloat(v) || 0;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  // Convert CSS pixels to logical HUD coordinates
  const scale = (1 / Math.max(0.25, zoom)) * (1 / Math.min(dpr, 1));
  return {
    top: Math.max(18, parsePx(style.getPropertyValue('--sat')) * scale + 14),
    right: Math.max(22, parsePx(style.getPropertyValue('--sar')) * scale + 18),
    bottom: Math.max(18, parsePx(style.getPropertyValue('--sab')) * scale + 14),
    left: Math.max(22, parsePx(style.getPropertyValue('--sal')) * scale + 18),
  };
}

/**
 * Computes camera zoom & logical visible bounds for any screen ratio (16:9, 19.5:9, 20:9, 4:3).
 */
export function computeViewport(canvasW, canvasH) {
  const baseW = CONFIG.baseWidth;
  const baseH = CONFIG.baseHeight;
  const aspect = canvasW / Math.max(1, canvasH);
  const baseAspect = baseW / baseH;

  // On ultrawide screens (aspect >= 16:9), lock height to 1080 and expand horizontal view seamlessly!
  // On narrower screens (e.g., tablets 4:3), fit full 1920 safe width cleanly.
  const zoom = aspect >= baseAspect
    ? (canvasH / baseH)
    : (canvasW / baseW);

  const viewW = canvasW / zoom;
  const viewH = canvasH / zoom;

  // 16:9 centered safe box inside logical view
  const safeX = (viewW - baseW) * 0.5;
  const safeY = (viewH - baseH) * 0.5;

  return {
    zoom,
    viewW,
    viewH,
    centerX: viewW * 0.5,
    centerY: viewH * 0.5,
    safeX,
    safeY,
    safeW: baseW,
    safeH: baseH,
    insets: getSafeInsets(zoom),
  };
}

/**
 * Configures a Phaser camera to use logical coordinates (0..viewW, 0..viewH) with no letterbox.
 */
export function applyCameraViewport(camera, canvasW, canvasH) {
  const vp = computeViewport(canvasW, canvasH);
  camera.setZoom(vp.zoom);
  // Align camera center so logical (0,0) maps to top-left of screen when scroll = 0
  camera.setScroll(
    -(canvasW - vp.viewW) * 0.5,
    -(canvasH - vp.viewH) * 0.5
  );
  return vp;
}
