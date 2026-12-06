#!/usr/bin/env python3
"""
Exterior-only non-chroma-key background extractor for AI-generated sprites.
Starts strictly from image border pixels and removes connected low-saturation
neutral background (checkerboard / white / light-gray) stopping at cartoon
ink outlines, preserving 100% of interior colors (mouth, eyes, white hats).
"""
import os
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter


def extract_exterior_alpha(img_rgb: Image.Image) -> Image.Image:
    rgba = img_rgb.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    # Neutral gray / checkerboard pixels have very low chroma (max - min)
    # and luminance above the dark outline threshold (~68)
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    sat = cmax - cmin
    lum = (r + g + b) // 3

    # Background candidate: neutral gray (sat <= 18) and brighter than dark ink outline (lum >= 65)
    # Wait: Popeye's checkerboard is ~100 and ~149 gray; dark outline is < 55.
    bg_cand = (sat <= 22) & (lum >= 68)

    visited = np.zeros((h, w), dtype=np.bool_)
    bg_mask = np.zeros((h, w), dtype=np.bool_)
    q = deque()

    # Seed ONLY from image borders
    for x in range(w):
        if bg_cand[0, x] and not visited[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if bg_cand[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if bg_cand[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if bg_cand[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    # 4-connected exterior flood fill (cannot cross closed dark cartoon outline!)
    while q:
        cy, cx = q.popleft()
        bg_mask[cy, cx] = True
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if bg_cand[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    # Also catch enclosed background loops (like between legs/arms) ONLY if they match
    # the exact checkerboard dual-gray texture signature (high local variance of neutral gray)
    # Check interior neutral gray components that touch checkerboard-like gray values (90..162)
    # without touching white hat (>= 210)
    checker_cand = (sat <= 14) & (lum >= 82) & (lum <= 165) & (~bg_mask)
    from scipy import ndimage
    labeled, num = ndimage.label(checker_cand)
    if num > 0:
        # Check each region: real checkerboard holes have BOTH light (~148) and dark (~100) gray pixels
        # and sizeable area (> 80 px)
        for lbl in range(1, num + 1):
            region = labeled == lbl
            area = int(region.sum())
            if area >= 60:
                reg_lum = lum[region]
                has_dark = (reg_lum < 115).sum() > 8
                has_light = (reg_lum > 135).sum() > 8
                if has_dark and has_light:
                    bg_mask |= region

    # Anti-alias 1px halo right adjacent to background
    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)
    # Soften 1px fringe where neutral mid-gray anti-aliased against outline
    dilated_bg = ndimage.binary_dilation(bg_mask, iterations=1)
    fringe = dilated_bg & (~bg_mask) & (sat <= 24) & (lum >= 78) & (lum <= 170)
    alpha[fringe] = 0
    # Slight smooth on alpha edge only
    alpha_img = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=0.6))
    alpha_arr = np.array(alpha_img, dtype=np.uint8)
    # Keep solid interior opaque
    interior = ndimage.binary_erosion(~bg_mask, iterations=2)
    alpha_arr[interior] = 255
    alpha_arr[bg_mask] = 0

    arr[:, :, 3] = alpha_arr
    return Image.fromarray(arr, mode="RGBA")


def main():
    src = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/30a94204-ce11-45ee-9a2b-58a36b129ed0/popeye_ref_1796552604072.jpg"
    out_hero = "/home/antigravity/Popeye2/www/assets/ui/popeye_hero.png"
    out_icon = "/home/antigravity/Popeye2/www/assets/ui/app_icon.png"

    im = Image.open(src)
    cut = extract_exterior_alpha(im)

    # Tight crop with generous margin
    bbox = cut.getbbox()
    cropped = cut.crop(bbox)
    cw, ch = cropped.size
    pad = int(max(cw, ch) * 0.06)
    hero = Image.new("RGBA", (cw + pad * 2, ch + pad * 2), (0, 0, 0, 0))
    hero.paste(cropped, (pad, pad), cropped)
    hero.thumbnail((640, 640), Image.Resampling.LANCZOS)
    hero.save(out_hero, "PNG")

    # 512x512 transparent square app icon centered cleanly
    icon = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    fit = cropped.copy()
    fit.thumbnail((468, 468), Image.Resampling.LANCZOS)
    ix = (512 - fit.width) // 2
    iy = (512 - fit.height) // 2
    icon.paste(fit, (ix, iy), fit)
    icon.save(out_icon, "PNG")
    print(f"Saved {out_hero} ({hero.size}) and {out_icon} ({icon.size})")


if __name__ == "__main__":
    main()
