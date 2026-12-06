#!/usr/bin/env python3
"""
Drop-in AI GIF & Sprite Sheet Importer for Popeye 2 (Phaser 4).
Usage:
  Put transparent GIFs into art_source/<character>/<action>.gif
  (e.g. art_source/popeye/idle.gif, art_source/popeye/walk.gif, ...).
  Run: python3 tools/import_ai_assets.py <character> [frame_size=188]

Features:
- Splits every GIF into individual frames and preserves exact per-frame durations (ms)
- If a frame lacks true alpha (e.g. opaque checkerboard/neutral bg), removes ONLY exterior
  connected background without chroma-keying (preserving interior colors like mouths/white hats)
- Normalizes every frame to identical canvas size, identical scale, and locked foot baseline
  so animations NEVER jump or jitter across transitions
- Packs a Phaser 4 JSON Hash Texture Atlas directly into www/assets/atlases/<character>.png+.json
"""
import glob
import json
import math
import os
import sys
from PIL import Image, ImageSequence
from extract_ai_popeye import extract_exterior_alpha

OUT_ATLAS = "/home/antigravity/Popeye2/www/assets/atlases"


def has_real_transparency(im: Image.Image) -> bool:
    if im.mode != "RGBA":
        return False
    alpha = im.getchannel("A")
    mn, _ = alpha.getextrema()
    return mn < 20


def normalize_frame(im: Image.Image, canvas_size: int, target_char_h: int, foot_y: int) -> Image.Image:
    rgba = im.convert("RGBA")
    if not has_real_transparency(rgba):
        rgba = extract_exterior_alpha(rgba)
    bbox = rgba.getbbox()
    if not bbox:
        return Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    crop = rgba.crop(bbox)
    scale = min((canvas_size - 16) / max(1, crop.width), target_char_h / max(1, crop.height))
    nw = max(1, int(round(crop.width * scale)))
    nh = max(1, int(round(crop.height * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    out = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    ox = (canvas_size - nw) // 2
    oy = max(0, foot_y - nh)
    out.paste(resized, (ox, oy), resized)
    return out


def pack_character_gifs(char_name: str, src_dir: str, frame_size: int = 188):
    gif_paths = sorted(glob.glob(os.path.join(src_dir, "*.gif")))
    if not gif_paths:
        print(f"No GIFs found in {src_dir}")
        return

    foot_y = int(round(frame_size * 0.935))
    target_h = int(round(frame_size * 0.82))
    frames_map = {}
    anims_meta = []

    for gp in gif_paths:
        action = os.path.splitext(os.path.basename(gp))[0]
        im = Image.open(gp)
        durations = []
        idx = 0
        for fr in ImageSequence.Iterator(im):
            dur = int(fr.info.get("duration", 100)) or 100
            durations.append(dur)
            frames_map[f"{action}_{idx}"] = normalize_frame(fr, frame_size, target_h, foot_y)
            idx += 1
        anims_meta.append({"key": f"{char_name}_{action}", "prefix": f"{action}_", "count": idx, "durations": durations})

    # Shelf-pack into mobile-safe <= 2048x2048 Phaser 4 JSON Hash Atlas
    pad = 4
    items = list(frames_map.items())
    total_area = sum((f.width + pad) * (f.height + pad) for _, f in items)
    atlas_w = ((min(2048, max(frame_size + pad * 2, int(math.sqrt(total_area) * 1.15))) + 63) // 64) * 64

    cx, cy, rh = pad, pad, 0
    placements = []
    for k, fr in items:
        if cx + fr.width + pad > atlas_w:
            cx, cy, rh = pad, cy + rh + pad, 0
        placements.append((k, fr, cx, cy))
        cx += fr.width + pad
        rh = max(rh, fr.height)
    atlas_h = cy + rh + pad

    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    jframes = {}
    for k, fr, x, y in placements:
        sheet.paste(fr, (x, y), fr)
        jframes[k] = {
            "frame": {"x": x, "y": y, "w": fr.width, "h": fr.height},
            "rotated": False, "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": fr.width, "h": fr.height},
            "sourceSize": {"w": fr.width, "h": fr.height},
        }

    sheet.save(os.path.join(OUT_ATLAS, f"{char_name}.png"), "PNG", optimize=True)
    with open(os.path.join(OUT_ATLAS, f"{char_name}.json"), "w", encoding="utf-8") as f:
        json.dump({
            "frames": jframes,
            "animations": anims_meta,
            "meta": {"app": "Popeye2-AI-GIF-Importer", "version": "1.0", "image": f"{char_name}.png", "format": "RGBA8888", "size": {"w": atlas_w, "h": atlas_h}, "scale": "1"}
        }, f, separators=(",", ":"))
    print(f"Imported {len(gif_paths)} GIFs ({len(items)} frames) -> {char_name}.png ({atlas_w}x{atlas_h})")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 tools/import_ai_assets.py <character_name> [frame_size=188]")
        sys.exit(1)
    ch = sys.argv[1]
    sz = int(sys.argv[2]) if len(sys.argv) > 2 else 188
    pack_character_gifs(ch, os.path.join("art_source", ch), sz)
