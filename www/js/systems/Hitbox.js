/**
 * Hitbox — shared, pixel-accurate collision rectangles for every damage / punch check.
 *
 * Why: sprite.getBounds() returns the FULL animation frame (188x188 Popeye, 180x180 enemies)
 * including transparent padding, so characters hurt each other without touching.
 * Everything here works from the real opaque pixels of each atlas frame (cached once per frame)
 * or from the physics body, and respects origin, scale and flipX.
 */

const ALPHA_THRESHOLD = 40;
const sourceCache = new Map(); // texture source -> ImageData
const frameCache = new Map();  // "texKey|frameName" -> { x0, y0, x1, y1, w, h } in frame space

function getSourceData(source) {
  let data = sourceCache.get(source);
  if (data !== undefined) return data;
  data = null;
  try {
    const img = source.image;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    data = ctx.getImageData(0, 0, source.width, source.height);
  } catch (e) {
    data = null; // tainted / unavailable -> callers fall back to full frame
  }
  sourceCache.set(source, data);
  return data;
}

/** Opaque pixel bounds of an atlas frame, in untrimmed frame space. */
export function getOpaqueBounds(frame) {
  const key = `${frame.texture.key}|${frame.name}`;
  let b = frameCache.get(key);
  if (b) return b;

  const realW = frame.realWidth;
  const realH = frame.realHeight;
  b = { x0: 0, y0: 0, x1: realW, y1: realH, w: realW, h: realH };

  const data = getSourceData(frame.source);
  if (data) {
    const trimX = frame.trimmed ? (frame.data?.spriteSourceSize?.x || 0) : 0;
    const trimY = frame.trimmed ? (frame.data?.spriteSourceSize?.y || 0) : 0;
    const { cutX, cutY, cutWidth, cutHeight } = frame;
    const W = data.width;
    const px = data.data;
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    for (let y = 0; y < cutHeight; y++) {
      let row = ((cutY + y) * W + cutX) * 4 + 3;
      for (let x = 0; x < cutWidth; x++, row += 4) {
        if (px[row] > ALPHA_THRESHOLD) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= 0) {
      b = {
        x0: minX + trimX,
        y0: minY + trimY,
        x1: maxX + 1 + trimX,
        y1: maxY + 1 + trimY,
        w: maxX + 1 - minX,
        h: maxY + 1 - minY,
      };
    }
  }
  frameCache.set(key, b);
  return b;
}

/**
 * World-space rectangle around the visible pixels of a sprite/image's CURRENT frame.
 * insetX / insetY shrink it by a fraction per side (forgiving, fair hits).
 */
export function spriteRect(sprite, insetX = 0.1, insetY = 0.06, out = new Phaser.Geom.Rectangle()) {
  const frame = sprite.frame;
  const b = getOpaqueBounds(frame);
  const sx = Math.abs(sprite.scaleX);
  const sy = Math.abs(sprite.scaleY);

  let w = b.w * sx;
  let h = b.h * sy;
  let x;
  let y;

  if (sprite.rotation !== 0) {
    // Spinning projectiles: use a centered square of the smaller side
    const s = Math.min(w, h);
    const cx = sprite.x + (frame.realWidth * (0.5 - sprite.originX)) * sx;
    const cy = sprite.y + (frame.realHeight * (0.5 - sprite.originY)) * sy;
    w = s; h = s;
    x = cx - s * 0.5;
    y = cy - s * 0.5;
  } else {
    const lx0 = sprite.flipX ? frame.realWidth - b.x1 : b.x0;
    const ly0 = sprite.flipY ? frame.realHeight - b.y1 : b.y0;
    x = sprite.x + (lx0 - sprite.originX * frame.realWidth) * sx;
    y = sprite.y + (ly0 - sprite.originY * frame.realHeight) * sy;
  }

  const ix = w * insetX;
  const iy = h * insetY;
  return out.setTo(x + ix, y + iy, Math.max(1, w - ix * 2), Math.max(1, h - iy * 2));
}

/** World-space rectangle of an Arcade body, optionally shrunk horizontally. */
export function bodyRect(body, insetX = 0, out = new Phaser.Geom.Rectangle()) {
  const ix = body.width * insetX;
  return out.setTo(body.x + ix, body.y, Math.max(1, body.width - ix * 2), body.height);
}

/** Rectangle reaching forward from a body's front edge (fists, clubs, swings). */
export function frontRect(body, facing, reach, topFrac = 0, heightFrac = 1, out = new Phaser.Geom.Rectangle()) {
  const x = facing > 0 ? body.right : body.x - reach;
  return out.setTo(x, body.y + body.height * topFrac, reach, body.height * heightFrac);
}

/** Fit an Arcade body to the opaque pixels of a frame (feet stay on the art's bottom edge). */
export function fitBodyToFrame(sprite, frameName, insetX = 0.15, insetTop = 0.08) {
  const frame = sprite.texture.get(frameName);
  const b = getOpaqueBounds(frame);
  const w = Math.max(8, b.w * (1 - insetX * 2));
  const h = Math.max(8, b.h * (1 - insetTop));
  const left = b.x0 + b.w * insetX;
  const top = b.y1 - h;
  sprite.body.setSize(w, h, false);
  const fit = { left, top, w, h, frameW: frame.realWidth };
  sprite.setData('bodyFit', fit);
  syncBodyFlip(sprite);
  return fit;
}

/** Keep a fitted (possibly asymmetric) body under the art when the sprite flips. */
export function syncBodyFlip(sprite) {
  const fit = sprite.getData('bodyFit');
  if (!fit) return;
  const ox = sprite.flipX ? fit.frameW - (fit.left + fit.w) : fit.left;
  sprite.body.setOffset(ox, fit.top);
}

export const overlaps = (a, b) => Phaser.Geom.Intersects.RectangleToRectangle(a, b);
