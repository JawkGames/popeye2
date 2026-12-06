#!/usr/bin/env python3
"""
Generates all game objects, 4 world tilesets, 4 worlds x 5 seamless parallax layers,
all UI sprites (6 muscle-arm stages, hearts, clock, touch controls, icons, logo),
and cover_color.jpg + cover_bw.jpg (compositing the real AI-generated Popeye hero!).
"""
import json
import math
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image, ImageOps

OUT_ATLAS = "/home/antigravity/Popeye2/www/assets/atlases"
OUT_BG = "/home/antigravity/Popeye2/www/assets/bg"
OUT_UI = "/home/antigravity/Popeye2/www/assets/ui"
os.makedirs(OUT_ATLAS, exist_ok=True)
os.makedirs(OUT_BG, exist_ok=True)
os.makedirs(OUT_UI, exist_ok=True)

DEFS = """
<defs>
  <linearGradient id="gSkin" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ffd5b8"/><stop offset="55%" stop-color="#f2a97e"/><stop offset="100%" stop-color="#c97349"/>
  </linearGradient>
  <linearGradient id="gWood" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e3a664"/><stop offset="55%" stop-color="#a86428"/><stop offset="100%" stop-color="#693811"/>
  </linearGradient>
  <linearGradient id="gWoodDark" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#9e6232"/><stop offset="100%" stop-color="#4f2a0e"/>
  </linearGradient>
  <linearGradient id="gSteel" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e4eef5"/><stop offset="50%" stop-color="#8da4b8"/><stop offset="100%" stop-color="#455869"/>
  </linearGradient>
  <linearGradient id="gDarkMetal" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#6d7a87"/><stop offset="55%" stop-color="#37414a"/><stop offset="100%" stop-color="#1b2126"/>
  </linearGradient>
  <linearGradient id="gGreen" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#80ff66"/><stop offset="55%" stop-color="#22b53b"/><stop offset="100%" stop-color="#0d661c"/>
  </linearGradient>
  <linearGradient id="gRed" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ff6b74"/><stop offset="55%" stop-color="#db1f2c"/><stop offset="100%" stop-color="#870a13"/>
  </linearGradient>
  <linearGradient id="gGold" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#fff482"/><stop offset="55%" stop-color="#f7b900"/><stop offset="100%" stop-color="#b36e00"/>
  </linearGradient>
  <linearGradient id="gBlue" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#66ccff"/><stop offset="55%" stop-color="#1976d2"/><stop offset="100%" stop-color="#0a3f7a"/>
  </linearGradient>
  <linearGradient id="gOrange" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ffd54f"/><stop offset="50%" stop-color="#ff7043"/><stop offset="100%" stop-color="#bf360c"/>
  </linearGradient>
  <linearGradient id="gGrass" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="#7be846"/><stop offset="55%" stop-color="#33a82c"/><stop offset="100%" stop-color="#1a6b1b"/>
  </linearGradient>
  <linearGradient id="gDirt" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="#9e673e"/><stop offset="55%" stop-color="#704324"/><stop offset="100%" stop-color="#452611"/>
  </linearGradient>
  <linearGradient id="gWater" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="#5ce1ff" stop-opacity="0.9"/><stop offset="55%" stop-color="#0288d1" stop-opacity="0.92"/><stop offset="100%" stop-color="#014f86" stop-opacity="0.98"/>
  </linearGradient>
  <linearGradient id="gBrick" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e0744e"/><stop offset="55%" stop-color="#b34424"/><stop offset="100%" stop-color="#6e2310"/>
  </linearGradient>
  <radialGradient id="gGlow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#fff89c" stop-opacity="0.9"/><stop offset="100%" stop-color="#ff9800" stop-opacity="0"/>
  </radialGradient>
</defs>
"""
OL = 'stroke="#1b1420" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"'
OL2 = 'stroke="#1b1420" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'


def svg_pil(body, w, h, scale=2):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*scale}" height="{h*scale}">{DEFS}{body}</svg>'
    proc = subprocess.run(
        ["rsvg-convert", "-w", str(w * scale), "-h", str(h * scale), "-f", "png"],
        input=svg.encode("utf-8"), stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    im = Image.open(BytesIO(proc.stdout)).convert("RGBA")
    return im.resize((w, h), Image.Resampling.LANCZOS) if scale != 1 else im


def pack_atlas(name, frames_dict):
    items = list(frames_dict.items())
    pad = 4
    total_area = sum((im.width + pad) * (im.height + pad) for _, im in items)
    max_w = max(im.width for _, im in items)
    atlas_w = ((max(max_w + pad * 2, min(2048, int(math.sqrt(total_area) * 1.2))) + 63) // 64) * 64
    placements = []
    cx, cy, rh = pad, pad, 0
    for k, im in items:
        if cx + im.width + pad > atlas_w:
            cx, cy, rh = pad, cy + rh + pad, 0
        placements.append((k, im, cx, cy))
        cx += im.width + pad
        rh = max(rh, im.height)
    atlas_h = cy + rh + pad
    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    jframes = {}
    for k, im, x, y in placements:
        sheet.paste(im, (x, y), im)
        jframes[k] = {
            "frame": {"x": x, "y": y, "w": im.width, "h": im.height},
            "rotated": False, "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": im.width, "h": im.height},
            "sourceSize": {"w": im.width, "h": im.height},
        }
    sheet.save(os.path.join(OUT_ATLAS, f"{name}.png"), "PNG", optimize=True)
    with open(os.path.join(OUT_ATLAS, f"{name}.json"), "w", encoding="utf-8") as f:
        json.dump({
            "frames": jframes,
            "meta": {"app": "Popeye2-Phaser4", "version": "1.0", "image": f"{name}.png", "format": "RGBA8888", "size": {"w": atlas_w, "h": atlas_h}, "scale": "1"}
        }, f, separators=(",", ":"))
    print(f"Atlas {name}: {len(items)} frames -> {atlas_w}x{atlas_h}")


# ===========================================================================
# 1. OBJECTS ATLAS (All collectibles, props, hazards, particles!)
# ===========================================================================
def build_objects_atlas():
    specs = []

    # Spinach Can (72x84)
    specs.append(("spinach_can", 72, 84, f'''
        <rect x="12" y="16" width="48" height="60" rx="8" fill="url(#gGreen)" {OL}/>
        <rect x="12" y="34" width="48" height="24" fill="url(#gGold)" {OL2}/>
        <path d="M26 46 Q36 32 46 46 Q36 58 26 46 Z" fill="url(#gGreen)" {OL2}/>
        <ellipse cx="36" cy="16" rx="24" ry="7" fill="url(#gSteel)" {OL}/>
        <ellipse cx="36" cy="16" rx="16" ry="3.5" fill="#cfd8dc"/>
        <ellipse cx="22" cy="44" rx="4" ry="18" fill="#ffffff" opacity="0.35"/>
    '''))

    # Giant Spinach Cauldron (128x112)
    specs.append(("spinach_cauldron", 128, 112, f'''
        <ellipse cx="64" cy="40" rx="52" ry="20" fill="url(#gGreen)" {OL}/>
        <circle cx="44" cy="30" r="10" fill="#a7ff83" {OL2}/><circle cx="72" cy="24" r="12" fill="#80ff66" {OL2}/><circle cx="90" cy="34" r="8" fill="#a7ff83" {OL2}/>
        <path d="M12 42 Q10 104 64 104 Q118 104 116 42 Z" fill="url(#gDarkMetal)" {OL}/>
        <ellipse cx="64" cy="42" rx="52" ry="12" fill="none" stroke="#90a4ae" stroke-width="6"/>
        <ellipse cx="34" cy="70" rx="8" ry="18" fill="#ffffff" opacity="0.22"/>
    '''))

    # Hamburger (72x64)
    specs.append(("hamburger", 72, 64, f'''
        <rect x="10" y="42" width="52" height="14" rx="7" fill="#e69a2e" {OL}/>
        <rect x="8" y="31" width="56" height="13" rx="6" fill="#6d2d14" {OL}/>
        <path d="M8 31 Q18 24 28 31 Q38 24 48 31 Q58 24 64 31 Z" fill="url(#gGreen)" {OL2}/>
        <polygon points="14,31 36,41 58,31" fill="url(#gGold)" stroke="#1b1420" stroke-width="2"/>
        <path d="M10 29 C10 8 62 8 62 29 Z" fill="#f5b041" {OL}/>
        <ellipse cx="26" cy="18" rx="3" ry="1.8" fill="#fff8dc"/><ellipse cx="40" cy="15" rx="3" ry="1.8" fill="#fff8dc"/><ellipse cx="50" cy="20" rx="3" ry="1.8" fill="#fff8dc"/>
    '''))

    # Lit Bomb (3 animated fuse frames, 76x88)
    for fi, sp_r in enumerate([10, 14, 8]):
        specs.append((f"bomb_{fi}", 76, 88, f'''
            <circle cx="36" cy="54" r="28" fill="url(#gDarkMetal)" {OL}/>
            <ellipse cx="26" cy="42" rx="8" ry="5" transform="rotate(-30 26 42)" fill="#ffffff" opacity="0.38"/>
            <rect x="28" y="21" width="16" height="10" rx="3" fill="url(#gSteel)" {OL2}/>
            <path d="M36 21 Q44 6 58 12" fill="none" stroke="#d99a3b" stroke-width="5" stroke-linecap="round"/>
            <circle cx="60" cy="12" r="{sp_r}" fill="url(#gOrange)" stroke="#fff59d" stroke-width="2.5"/>
            <circle cx="60" cy="12" r="{sp_r*0.48:.1f}" fill="#ffffff"/>
        '''))

    # Heart collectible (64x64)
    specs.append(("heart_item", 64, 64, f'''
        <path d="M32 54 C10 38 6 18 18 12 C26 8 32 16 32 20 C32 16 38 8 46 12 C58 18 54 38 32 54 Z" fill="url(#gRed)" {OL}/>
        <ellipse cx="22" cy="21" rx="6" ry="3.5" transform="rotate(-30 22 21)" fill="#ffffff" opacity="0.5"/>
    '''))

    # Star (68x68)
    specs.append(("star_item", 68, 68, f'''
        <polygon points="34,6 42,24 62,26 47,39 51,58 34,48 17,58 21,39 6,26 26,24" fill="url(#gGold)" {OL}/>
        <polygon points="34,13 39,25 51,27 42,35 44,47 34,41" fill="#fff9c4" opacity="0.55"/>
    '''))

    # Golden Key (72x56)
    specs.append(("key_item", 72, 56, f'''
        <circle cx="20" cy="28" r="14" fill="url(#gGold)" {OL}/>
        <circle cx="20" cy="28" r="5" fill="#1b1420"/>
        <rect x="32" y="23" width="32" height="10" rx="3" fill="url(#gGold)" {OL}/>
        <rect x="48" y="33" width="6" height="11" rx="2" fill="url(#gGold)" {OL2}/>
        <rect x="57" y="33" width="6" height="8" rx="2" fill="url(#gGold)" {OL2}/>
    '''))

    # Jeep Footprint (56x56)
    specs.append(("jeep_trail", 56, 56, f'''
        <circle cx="28" cy="28" r="24" fill="url(#gGlow)"/>
        <ellipse cx="28" cy="34" rx="12" ry="9" fill="url(#gGold)" {OL2}/>
        <circle cx="18" cy="19" r="5" fill="url(#gGold)" {OL2}/>
        <circle cx="28" cy="14" r="5.5" fill="url(#gGold)" {OL2}/>
        <circle cx="38" cy="19" r="5" fill="url(#gGold)" {OL2}/>
    '''))

    # Olive Cage (closed & open, 160x210)
    for cname, is_open in [("cage_closed", False), ("cage_open", True)]:
        bars = "".join(f'<rect x="{22+i*22}" y="26" width="8" height="162" fill="url(#gSteel)" stroke="#1b1420" stroke-width="2.2"/>' for i in range(6) if not (is_open and i in (2, 3)))
        specs.append((cname, 160, 210, f'''
            <circle cx="80" cy="12" r="10" fill="none" stroke="#455869" stroke-width="6"/>
            <path d="M12 34 Q80 4 148 34 Z" fill="url(#gDarkMetal)" {OL}/>
            {bars}
            <rect x="10" y="182" width="140" height="20" rx="6" fill="url(#gDarkMetal)" {OL}/>
            <rect x="66" y="102" width="28" height="28" rx="5" fill="url(#gGold)" {OL2}/>
        '''))

    # Ladder segment (64x64 tileable)
    specs.append(("ladder", 64, 64, f'''
        <rect x="6" y="0" width="10" height="64" fill="url(#gWood)" stroke="#1b1420" stroke-width="2.6"/>
        <rect x="48" y="0" width="10" height="64" fill="url(#gWood)" stroke="#1b1420" stroke-width="2.6"/>
        <rect x="14" y="10" width="36" height="9" rx="3" fill="#e3a664" stroke="#1b1420" stroke-width="2.4"/>
        <rect x="14" y="42" width="36" height="9" rx="3" fill="#e3a664" stroke="#1b1420" stroke-width="2.4"/>
    '''))

    # Hanging Rope segment (28x64 tileable) & Jungle Vine (32x64)
    specs.append(("rope", 28, 64, f'''
        <rect x="9" y="0" width="10" height="64" fill="#d9a15b" stroke="#1b1420" stroke-width="2.6"/>
        <path d="M9 12 L19 20 M9 28 L19 36 M9 44 L19 52" stroke="#7d4f1d" stroke-width="2.6"/>
    '''))
    specs.append(("vine", 36, 64, f'''
        <path d="M18 0 Q12 16 18 32 Q24 48 18 64" fill="none" stroke="#1b1420" stroke-width="12"/>
        <path d="M18 0 Q12 16 18 32 Q24 48 18 64" fill="none" stroke="url(#gGreen)" stroke-width="7"/>
        <ellipse cx="9" cy="18" rx="7" ry="4" transform="rotate(-25 9 18)" fill="url(#gGrass)" stroke="#1b1420" stroke-width="2"/>
        <ellipse cx="27" cy="46" rx="7" ry="4" transform="rotate(25 27 46)" fill="url(#gGrass)" stroke="#1b1420" stroke-width="2"/>
    '''))

    # Heavy Crate (84x84)
    specs.append(("crate", 84, 84, f'''
        <rect x="4" y="4" width="76" height="76" rx="6" fill="url(#gWood)" {OL}/>
        <rect x="14" y="14" width="56" height="56" fill="url(#gWoodDark)" {OL2}/>
        <line x1="14" y1="14" x2="70" y2="70" stroke="#e3a664" stroke-width="9"/>
        <line x1="70" y1="14" x2="14" y2="70" stroke="#e3a664" stroke-width="9"/>
        <rect x="14" y="14" width="56" height="56" fill="none" {OL2}/>
    '''))

    # Barrel (68x76)
    specs.append(("barrel", 68, 76, f'''
        <ellipse cx="34" cy="38" rx="28" ry="34" fill="url(#gWood)" {OL}/>
        <path d="M8 24 Q34 30 60 24" fill="none" stroke="#37474f" stroke-width="7"/>
        <path d="M8 52 Q34 58 60 52" fill="none" stroke="#37474f" stroke-width="7"/>
        <ellipse cx="22" cy="36" rx="5" ry="20" fill="#ffffff" opacity="0.22"/>
    '''))

    # Heavy Anvil (92x68)
    specs.append(("anvil", 92, 68, f'''
        <path d="M6 18 L82 18 L74 34 L58 34 L66 56 L78 56 L78 64 L16 64 L16 56 L28 56 L36 34 L22 34 Z" fill="url(#gDarkMetal)" {OL}/>
        <rect x="18" y="21" width="52" height="5" fill="#b0bec5" opacity="0.5"/>
    '''))

    # Iron Weight 10T (76x76)
    specs.append(("weight", 76, 76, f'''
        <path d="M26 20 Q38 4 50 20" fill="none" stroke="#1b1420" stroke-width="9"/>
        <path d="M26 20 Q38 4 50 20" fill="none" stroke="#78909c" stroke-width="4.5"/>
        <path d="M18 22 L58 22 L68 70 L8 70 Z" fill="url(#gDarkMetal)" {OL}/>
        <ellipse cx="28" cy="44" rx="5" ry="14" fill="#ffffff" opacity="0.25"/>
    '''))

    # Bounce Spring (idle & extended, 72x64)
    specs.append(("spring_idle", 72, 64, f'''
        <path d="M14 54 L58 44 L14 34 L58 24" fill="none" stroke="#1b1420" stroke-width="10" stroke-linecap="round"/>
        <path d="M14 54 L58 44 L14 34 L58 24" fill="none" stroke="url(#gSteel)" stroke-width="5" stroke-linecap="round"/>
        <rect x="6" y="12" width="60" height="14" rx="5" fill="url(#gRed)" {OL}/>
        <rect x="10" y="54" width="52" height="8" rx="3" fill="url(#gDarkMetal)" {OL2}/>
    '''))
    specs.append(("spring_boing", 72, 64, f'''
        <path d="M14 54 L58 38 L14 24 L58 14" fill="none" stroke="#1b1420" stroke-width="10" stroke-linecap="round"/>
        <path d="M14 54 L58 38 L14 24 L58 14" fill="none" stroke="url(#gGold)" stroke-width="5" stroke-linecap="round"/>
        <rect x="6" y="4" width="60" height="14" rx="5" fill="url(#gRed)" {OL}/>
        <rect x="10" y="54" width="52" height="8" rx="3" fill="url(#gDarkMetal)" {OL2}/>
    '''))

    # Rotten Plank / Crumbling Bridge (128x32)
    specs.append(("rotten_plank", 128, 32, f'''
        <rect x="4" y="6" width="120" height="20" rx="5" fill="url(#gWoodDark)" {OL}/>
        <path d="M36 6 L44 18 L38 26 M84 6 L78 16 L88 26" fill="none" stroke="#1b1420" stroke-width="3"/>
        <circle cx="16" cy="16" r="3" fill="#b0bec5"/><circle cx="112" cy="16" r="3" fill="#b0bec5"/>
    '''))

    # Treasure Chest (80x68)
    specs.append(("chest", 80, 68, f'''
        <rect x="8" y="28" width="64" height="34" rx="5" fill="url(#gWood)" {OL}/>
        <path d="M8 28 Q8 8 40 8 Q72 8 72 28 Z" fill="url(#gWood)" {OL}/>
        <rect x="8" y="24" width="64" height="8" fill="url(#gGold)" {OL2}/>
        <rect x="33" y="22" width="14" height="16" rx="3" fill="url(#gGold)" {OL2}/>
    '''))

    # Keg / Cask (64x64)
    specs.append(("keg", 64, 64, f'''
        <ellipse cx="32" cy="34" rx="24" ry="26" fill="url(#gWoodDark)" {OL}/>
        <rect x="10" y="20" width="44" height="6" fill="url(#gGold)" stroke="#1b1420" stroke-width="2"/>
        <rect x="10" y="42" width="44" height="6" fill="url(#gGold)" stroke="#1b1420" stroke-width="2"/>
    '''))

    # Hanging Fishing Net (192x96)
    net_lines = "".join(f'<line x1="{12+i*18}" y1="10" x2="{4+i*18}" y2="86" stroke="#6d4c41" stroke-width="3"/>' for i in range(10))
    net_h = "".join(f'<path d="M8 {20+i*16} Q96 {32+i*16} 184 {20+i*16}" fill="none" stroke="#5d4037" stroke-width="3"/>' for i in range(4))
    specs.append(("fishing_net", 192, 96, f'''
        <path d="M8 10 L184 10 L176 82 Q96 96 16 82 Z" fill="#8d6e63" opacity="0.55"/>
        {net_lines}{net_h}
        <rect x="4" y="4" width="184" height="12" rx="5" fill="url(#gWood)" {OL2}/>
        <circle cx="24" cy="84" r="7" fill="url(#gRed)" {OL2}/><circle cx="96" cy="89" r="7" fill="url(#gRed)" {OL2}/><circle cx="168" cy="84" r="7" fill="url(#gRed)" {OL2}/>
    '''))

    # Crane Hook Moving Platform (144x64)
    specs.append(("crane_platform", 144, 64, f'''
        <line x1="72" y1="0" x2="72" y2="22" stroke="#37474f" stroke-width="6"/>
        <path d="M62 18 Q72 34 82 18" fill="none" stroke="url(#gGold)" stroke-width="6"/>
        <line x1="20" y1="40" x2="72" y2="24" stroke="#455a64" stroke-width="4"/>
        <line x1="124" y1="40" x2="72" y2="24" stroke="#455a64" stroke-width="4"/>
        <rect x="8" y="38" width="128" height="22" rx="5" fill="url(#gGold)" {OL}/>
        <path d="M24 38 L14 60 M54 38 L44 60 M84 38 L74 60 M114 38 L104 60" stroke="#1b1420" stroke-width="6"/>
    '''))

    # Hydraulic Factory Press (112x128)
    specs.append(("factory_press", 112, 128, f'''
        <rect x="38" y="0" width="36" height="84" fill="url(#gSteel)" {OL}/>
        <rect x="8" y="76" width="96" height="46" rx="6" fill="url(#gDarkMetal)" {OL}/>
        <rect x="14" y="96" width="84" height="16" fill="url(#gGold)" stroke="#1b1420" stroke-width="2.4"/>
        <path d="M24 96 L16 112 M44 96 L36 112 M64 96 L56 112 M84 96 L76 112" stroke="#1b1420" stroke-width="5"/>
    '''))

    # Welding Flame Pipe Nozzle + Flame Jet (64x84 & 64x128)
    specs.append(("flame_pipe", 64, 64, f'''
        <rect x="14" y="0" width="36" height="44" fill="url(#gSteel)" {OL}/>
        <rect x="8" y="38" width="48" height="20" rx="5" fill="url(#gRed)" {OL}/>
    '''))
    specs.append(("flame_jet", 64, 128, f'''
        <path d="M16 4 Q4 64 32 124 Q60 64 48 4 Z" fill="url(#gOrange)" {OL2}/>
        <path d="M24 6 Q18 54 32 98 Q46 54 40 6 Z" fill="#fff59d"/>
    '''))

    # Crane Swinging Steel Load (128x72)
    specs.append(("swing_load", 128, 72, f'''
        <rect x="8" y="18" width="112" height="46" rx="6" fill="url(#gRed)" {OL}/>
        <rect x="16" y="26" width="96" height="12" fill="#ff8a80" opacity="0.45"/>
        <circle cx="24" cy="40" r="5" fill="#cfd8dc"/><circle cx="104" cy="40" r="5" fill="#cfd8dc"/>
        <path d="M46 18 Q64 2 82 18" fill="none" stroke="#37474f" stroke-width="6"/>
    '''))

    # Cracked Breakable Wall (64x128)
    specs.append(("cracked_wall", 64, 128, f'''
        <rect x="3" y="3" width="58" height="122" rx="4" fill="url(#gBrick)" {OL}/>
        <line x1="3" y1="34" x2="61" y2="34" stroke="#1b1420" stroke-width="3"/>
        <line x1="3" y1="66" x2="61" y2="66" stroke="#1b1420" stroke-width="3"/>
        <line x1="3" y1="98" x2="61" y2="98" stroke="#1b1420" stroke-width="3"/>
        <path d="M32 6 L20 34 L42 62 L24 94 L38 122" fill="none" stroke="#1b1420" stroke-width="5" stroke-linecap="round"/>
        <path d="M20 34 L8 46 M42 62 L56 54 M24 94 L10 104" fill="none" stroke="#1b1420" stroke-width="3.5"/>
    '''))

    # Safe Baby Crib / Dock Basket (112x76)
    specs.append(("baby_crib", 112, 76, f'''
        <path d="M12 24 L100 24 L92 64 Q56 72 20 64 Z" fill="url(#gWood)" {OL}/>
        <path d="M18 24 Q56 6 94 24 Z" fill="#81d4fa" {OL2}/>
        <circle cx="56" cy="44" r="10" fill="url(#gGold)" {OL2}/>
    '''))

    # Checkpoint Bell (idle & active, 72x112)
    for k, col in [("checkpoint_idle", "url(#gSteel)"), ("checkpoint_active", "url(#gGold)")]:
        specs.append((k, 72, 112, f'''
            <rect x="31" y="18" width="10" height="90" rx="4" fill="url(#gWood)" {OL2}/>
            <path d="M16 42 Q16 14 36 14 Q56 14 56 42 L62 52 L10 52 Z" fill="{col}" {OL}/>
            <circle cx="36" cy="54" r="6" fill="#1b1420"/>
        '''))

    # Exit Flag / Door (112x160)
    specs.append(("exit_door", 112, 160, f'''
        <path d="M12 156 L12 36 Q12 8 56 8 Q100 8 100 36 L100 156 Z" fill="url(#gWood)" {OL}/>
        <path d="M24 156 L24 40 Q24 20 56 20 Q88 20 88 40 L88 156 Z" fill="url(#gGold)" {OL2}/>
        <circle cx="76" cy="92" r="7" fill="url(#gRed)" stroke="#1b1420" stroke-width="2.5"/>
        <polygon points="56,34 62,48 77,50 66,60 69,75 56,67 43,75 46,60 35,50 50,48" fill="#ffffff" stroke="#1b1420" stroke-width="2.5"/>
    '''))

    # Projectiles: Coconut, Wrench, Warning Shadow, Particles
    specs.append(("coconut", 44, 44, f'<circle cx="22" cy="22" r="18" fill="#6d4020" {OL}/><circle cx="17" cy="16" r="3" fill="#2e180a"/><circle cx="26" cy="16" r="3" fill="#2e180a"/><circle cx="21" cy="24" r="3" fill="#2e180a"/>'))
    specs.append(("wrench", 52, 28, f'<path d="M12 10 L40 10 Q48 4 48 14 Q48 24 40 18 L12 18 Q4 24 4 14 Q4 4 12 10 Z" fill="url(#gSteel)" {OL2}/>'))
    specs.append(("shadow_warn", 96, 28, f'<ellipse cx="48" cy="14" rx="44" ry="11" fill="#1b1420" opacity="0.52"/><ellipse cx="48" cy="14" rx="26" ry="6" fill="#ff1744" opacity="0.45"/>'))
    specs.append(("fx_dust", 32, 32, '<circle cx="16" cy="16" r="13" fill="#fff8e1" opacity="0.85"/>'))
    specs.append(("fx_spark", 32, 32, '<polygon points="16,2 20,12 30,16 20,20 16,30 12,20 2,16 12,12" fill="#fff176" stroke="#ff6f00" stroke-width="2"/>'))
    specs.append(("fx_water", 24, 24, '<path d="M12 2 Q22 14 12 22 Q2 14 12 2 Z" fill="#4fc3f7" stroke="#0277bd" stroke-width="2"/>'))
    specs.append(("fx_pow", 96, 84, f'<polygon points="48,4 58,24 84,12 72,36 92,48 68,56 76,80 50,64 26,78 32,54 6,46 28,32 16,10 40,24" fill="url(#gGold)" {OL}/>'))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda s: (s[0], svg_pil(s[3], s[1], s[2])), specs))
    pack_atlas("objects", frames)


# ===========================================================================
# 2. TILESETS ATLAS (All 4 worlds x crisp 64x64 tiles)
# ===========================================================================
def build_tilesets_atlas():
    specs = []
    # World 1: Shipyard (wood pier top, solid hull timber, one-way plank, water)
    specs.append(("t_w1_top", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="url(#gWoodDark)"/>
        <rect x="0" y="0" width="64" height="20" fill="url(#gWood)" stroke="#1b1420" stroke-width="2.5"/>
        <line x1="21" y1="0" x2="21" y2="20" stroke="#1b1420" stroke-width="2.5"/>
        <line x1="43" y1="0" x2="43" y2="20" stroke="#1b1420" stroke-width="2.5"/>
        <rect x="0" y="20" width="64" height="44" fill="url(#gWoodDark)" stroke="#1b1420" stroke-width="2"/>
        <line x1="0" y1="42" x2="64" y2="42" stroke="#2d1707" stroke-width="2.5"/>
        <circle cx="10" cy="10" r="2.2" fill="#455a64"/><circle cx="54" cy="10" r="2.2" fill="#455a64"/>
    '''))
    specs.append(("t_w1_solid", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="url(#gWoodDark)" stroke="#1b1420" stroke-width="2"/>
        <line x1="0" y1="21" x2="64" y2="21" stroke="#361c0a" stroke-width="2.5"/>
        <line x1="0" y1="43" x2="64" y2="43" stroke="#361c0a" stroke-width="2.5"/>
        <line x1="32" y1="0" x2="32" y2="21" stroke="#361c0a" stroke-width="2.5"/>
        <line x1="16" y1="21" x2="16" y2="43" stroke="#361c0a" stroke-width="2.5"/>
    '''))
    specs.append(("t_w1_plat", 64, 32, f'''
        <rect x="1" y="2" width="62" height="22" rx="4" fill="url(#gWood)" stroke="#1b1420" stroke-width="3"/>
        <line x1="22" y1="2" x2="22" y2="24" stroke="#5c300f" stroke-width="2.5"/>
        <line x1="44" y1="2" x2="44" y2="24" stroke="#5c300f" stroke-width="2.5"/>
    '''))

    # World 2: Jungle (lush grass top, rich dirt, mossy log platform, waterfall)
    specs.append(("t_w2_top", 64, 64, f'''
        <rect x="0" y="12" width="64" height="52" fill="url(#gDirt)" stroke="#1b1420" stroke-width="2"/>
        <path d="M0 0 L64 0 L64 22 Q54 32 42 22 Q32 32 22 22 Q10 32 0 22 Z" fill="url(#gGrass)" stroke="#1b1420" stroke-width="2.6"/>
        <circle cx="18" cy="44" r="5" fill="#593318"/><circle cx="46" cy="50" r="6" fill="#593318"/>
    '''))
    specs.append(("t_w2_solid", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="url(#gDirt)" stroke="#1b1420" stroke-width="2"/>
        <circle cx="18" cy="18" r="6" fill="#593318"/><circle cx="46" cy="42" r="7" fill="#593318"/><circle cx="24" cy="50" r="4" fill="#8f5a34"/>
    '''))
    specs.append(("t_w2_plat", 64, 32, f'''
        <rect x="1" y="4" width="62" height="22" rx="10" fill="url(#gWoodDark)" stroke="#1b1420" stroke-width="3"/>
        <path d="M6 6 Q20 14 34 6 Q48 14 58 6" fill="none" stroke="url(#gGrass)" stroke-width="6" stroke-linecap="round"/>
    '''))

    # World 3: Spinach Factory (steel grating top, industrial panel, conveyor belt)
    specs.append(("t_w3_top", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="url(#gDarkMetal)" stroke="#1b1420" stroke-width="2"/>
        <rect x="0" y="0" width="64" height="16" fill="url(#gSteel)" stroke="#1b1420" stroke-width="2.5"/>
        <rect x="8" y="24" width="48" height="32" rx="4" fill="#263238" stroke="#546e7a" stroke-width="2.5"/>
        <circle cx="14" cy="30" r="2.5" fill="#90a4ae"/><circle cx="50" cy="30" r="2.5" fill="#90a4ae"/>
    '''))
    specs.append(("t_w3_solid", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="#263238" stroke="#1b1420" stroke-width="2"/>
        <rect x="6" y="6" width="52" height="52" rx="4" fill="url(#gDarkMetal)" stroke="#455a64" stroke-width="2"/>
        <line x1="12" y1="32" x2="52" y2="32" stroke="#1b1420" stroke-width="3"/>
    '''))
    specs.append(("t_w3_plat", 64, 32, f'''
        <rect x="1" y="2" width="62" height="22" rx="5" fill="url(#gSteel)" stroke="#1b1420" stroke-width="3"/>
        <rect x="6" y="8" width="52" height="10" rx="3" fill="url(#gGreen)" opacity="0.85"/>
    '''))
    for fi in range(3):
        off = fi * 8
        specs.append((f"t_conveyor_{fi}", 64, 32, f'''
            <rect x="1" y="2" width="62" height="24" rx="10" fill="#263238" stroke="#1b1420" stroke-width="3"/>
            <path d="M{8+off} 8 L{16+off} 14 L{8+off} 20 M{32+off} 8 L{40+off} 14 L{32+off} 20" fill="none" stroke="url(#gGold)" stroke-width="4" stroke-linecap="round"/>
            <circle cx="12" cy="14" r="5" fill="#90a4ae"/><circle cx="52" cy="14" r="5" fill="#90a4ae"/>
        '''))

    # World 4: Construction Site (steel I-beam top, concrete block, red girder platform)
    specs.append(("t_w4_top", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="url(#gSteel)" stroke="#1b1420" stroke-width="2"/>
        <rect x="0" y="0" width="64" height="14" fill="url(#gRed)" stroke="#1b1420" stroke-width="2.5"/>
        <rect x="0" y="50" width="64" height="14" fill="url(#gRed)" stroke="#1b1420" stroke-width="2.5"/>
        <line x1="6" y1="14" x2="32" y2="50" stroke="#c62828" stroke-width="6"/>
        <line x1="32" y1="50" x2="58" y2="14" stroke="#c62828" stroke-width="6"/>
    '''))
    specs.append(("t_w4_solid", 64, 64, f'''
        <rect x="0" y="0" width="64" height="64" fill="#90a4ae" stroke="#1b1420" stroke-width="2"/>
        <rect x="4" y="4" width="56" height="56" fill="#b0bec5" stroke="#546e7a" stroke-width="2"/>
        <circle cx="12" cy="12" r="3" fill="#455a64"/><circle cx="52" cy="12" r="3" fill="#455a64"/>
        <circle cx="12" cy="52" r="3" fill="#455a64"/><circle cx="52" cy="52" r="3" fill="#455a64"/>
    '''))
    specs.append(("t_w4_plat", 64, 32, f'''
        <rect x="1" y="2" width="62" height="22" rx="3" fill="url(#gRed)" stroke="#1b1420" stroke-width="3"/>
        <rect x="6" y="8" width="52" height="10" fill="#8e0000"/>
        <circle cx="12" cy="13" r="2.5" fill="#cfd8dc"/><circle cx="32" cy="13" r="2.5" fill="#cfd8dc"/><circle cx="52" cy="13" r="2.5" fill="#cfd8dc"/>
    '''))

    # Water / Waterfall animated surface (64x64)
    for fi in range(2):
        sh = fi * 16
        specs.append((f"t_water_{fi}", 64, 64, f'''
            <rect x="0" y="8" width="64" height="56" fill="url(#gWater)"/>
            <path d="M0 12 Q16 {4 if fi==0 else 18} 32 12 Q48 {18 if fi==0 else 4} 64 12 L64 24 L0 24 Z" fill="#b3e5fc" opacity="0.85"/>
        '''))
    specs.append(("t_waterfall", 64, 64, '''
        <rect x="0" y="0" width="64" height="64" fill="url(#gWater)" opacity="0.72"/>
        <rect x="10" y="0" width="8" height="64" fill="#e1f5fe" opacity="0.5"/>
        <rect x="36" y="0" width="12" height="64" fill="#e1f5fe" opacity="0.45"/>
    '''))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda s: (s[0], svg_pil(s[3], s[1], s[2])), specs))
    pack_atlas("tilesets", frames)


# ===========================================================================
# 3. UI ATLAS (6 Muscle Arm stages, Hearts, Clock, Touch Controls, Logo, Icons)
# ===========================================================================
def build_ui_atlas():
    specs = []

    # 6 Muscle Arm stages (260x104): scrawny (0) -> gigantic glowing super arm (5)!
    arm_params = [
        (10, 14, 16, False, "#f2a97e"),   # Stage 0: cılız (scrawny)
        (15, 20, 20, False, "url(#gSkin)"),
        (21, 26, 24, False, "url(#gSkin)"),
        (28, 32, 28, False, "url(#gSkin)"),
        (35, 38, 33, False, "url(#gSkin)"),
        (42, 44, 38, True,  "url(#gSkin)"),  # Stage 5: dev süper güç!
    ]
    for idx, (bicep_r, fore_r, fist_r, glow, col) in enumerate(arm_params):
        glow_svg = f'<ellipse cx="140" cy="54" rx="118" ry="48" fill="url(#gGlow)"/>' if glow else ""
        veins = f'<path d="M126 52 Q144 40 162 50" fill="none" stroke="#c62828" stroke-width="2.5" opacity="0.5"/>' if idx >= 4 else ""
        specs.append((f"muscle_arm_{idx}", 260, 104, f'''
            {glow_svg}
            <!-- Sailor rolled sleeve cuff -->
            <rect x="10" y="{54-bicep_r*0.7:.1f}" width="44" height="{bicep_r*1.4:.1f}" rx="8" fill="#222730" {OL}/>
            <rect x="44" y="{54-bicep_r*0.8:.1f}" width="14" height="{bicep_r*1.6:.1f}" rx="5" fill="#ffffff" {OL2}/>
            <!-- Upper arm / bicep bulge -->
            <ellipse cx="86" cy="{54-bicep_r*0.25:.1f}" rx="34" ry="{bicep_r}" fill="{col}" {OL}/>
            <!-- Iconic huge Popeye forearm with anchor tattoo -->
            <ellipse cx="154" cy="54" rx="48" ry="{fore_r}" fill="{col}" {OL}/>
            <ellipse cx="144" cy="{54-fore_r*0.42:.1f}" rx="24" ry="{fore_r*0.24:.1f}" fill="#fff3e6" opacity="0.5"/>
            {veins}
            <g transform="translate(152,54) scale({0.65+idx*0.14:.2f})" stroke="#1565c0" stroke-width="3.2" fill="none">
              <line x1="0" y1="-10" x2="0" y2="10"/><line x1="-6" y1="-5" x2="6" y2="-5"/>
              <path d="M-9 4 Q0 14 9 4"/><circle cx="0" cy="-12" r="2.6"/>
            </g>
            <!-- Clenched fist -->
            <circle cx="{196+idx*3}" cy="54" r="{fist_r}" fill="{col}" {OL}/>
            <path d="M{192+idx*3} {54-fist_r*0.5:.1f} L{192+idx*3} {54+fist_r*0.5:.1f}" {OL2}/>
        '''))

    # 3 Heart states (64x64)
    specs.append(("heart_full", 64, 64, f'<path d="M32 56 C8 38 4 16 18 10 C26 6 32 14 32 19 C32 14 38 6 46 10 C60 16 56 38 32 56 Z" fill="url(#gRed)" {OL}/><ellipse cx="21" cy="20" rx="6" ry="3.5" transform="rotate(-30 21 20)" fill="#ffffff" opacity="0.55"/>'))
    specs.append(("heart_beat", 64, 64, f'<g transform="translate(32,32) scale(1.1) translate(-32,-32)"><path d="M32 56 C8 38 4 16 18 10 C26 6 32 14 32 19 C32 14 38 6 46 10 C60 16 56 38 32 56 Z" fill="url(#gRed)" {OL}/><ellipse cx="21" cy="20" rx="7" ry="4" transform="rotate(-30 21 20)" fill="#ffffff" opacity="0.7"/></g>'))
    specs.append(("heart_empty", 64, 64, f'<path d="M32 56 C8 38 4 16 18 10 C26 6 32 14 32 19 C32 14 38 6 46 10 C60 16 56 38 32 56 Z" fill="#37474f" opacity="0.65" {OL}/>'))

    # Bonus Clock (64x64)
    specs.append(("bonus_clock", 64, 64, f'''
        <circle cx="32" cy="36" r="24" fill="url(#gGold)" {OL}/>
        <circle cx="32" cy="36" r="18" fill="#ffffff" {OL2}/>
        <line x1="32" y1="36" x2="32" y2="23" stroke="#1b1420" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="32" y1="36" x2="43" y2="36" stroke="#d32f2f" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="26" y="4" width="12" height="7" rx="3" fill="url(#gGold)" {OL2}/>
        <circle cx="14" cy="14" r="6" fill="url(#gRed)" {OL2}/><circle cx="50" cy="14" r="6" fill="url(#gRed)" {OL2}/>
    '''))

    # Empty glossy mobile buttons (280x88)
    for bname, grad in [("btn_green", "url(#gGreen)"), ("btn_blue", "url(#gBlue)"), ("btn_gold", "url(#gGold)"), ("btn_red", "url(#gRed)"), ("btn_wood", "url(#gWood)")]:
        specs.append((bname, 280, 88, f'''
            <rect x="6" y="10" width="268" height="72" rx="22" fill="#1b1420" opacity="0.45"/>
            <rect x="6" y="4" width="268" height="72" rx="22" fill="{grad}" {OL}/>
            <rect x="18" y="10" width="244" height="22" rx="11" fill="#ffffff" opacity="0.28"/>
        '''))

    # Touch Controls (128x128 circular pads)
    def touch_btn(color_grad, inner):
        return f'''
            <circle cx="64" cy="64" r="56" fill="{color_grad}" opacity="0.88" {OL}/>
            <circle cx="64" cy="58" r="46" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.35"/>
            {inner}
        '''
    specs.append(("touch_left", 128, 128, touch_btn("url(#gBlue)", '<polygon points="36,64 78,36 78,92" fill="#ffffff" stroke="#1b1420" stroke-width="3.5"/>')))
    specs.append(("touch_right", 128, 128, touch_btn("url(#gBlue)", '<polygon points="92,64 50,36 50,92" fill="#ffffff" stroke="#1b1420" stroke-width="3.5"/>')))
    specs.append(("touch_up", 128, 128, touch_btn("url(#gBlue)", '<polygon points="64,36 36,78 92,78" fill="#ffffff" stroke="#1b1420" stroke-width="3.5"/>')))
    specs.append(("touch_down", 128, 128, touch_btn("url(#gBlue)", '<polygon points="64,92 36,50 92,50" fill="#ffffff" stroke="#1b1420" stroke-width="3.5"/>')))
    specs.append(("touch_jump", 148, 148, f'''
        <circle cx="74" cy="74" r="66" fill="url(#gGreen)" opacity="0.92" {OL}/>
        <ellipse cx="74" cy="40" rx="44" ry="18" fill="#ffffff" opacity="0.3"/>
        <path d="M74 34 L106 72 L86 72 L86 110 L62 110 L62 72 L42 72 Z" fill="#ffffff" {OL}/>
    '''))
    specs.append(("touch_punch", 148, 148, f'''
        <circle cx="74" cy="74" r="66" fill="url(#gRed)" opacity="0.92" {OL}/>
        <ellipse cx="74" cy="40" rx="44" ry="18" fill="#ffffff" opacity="0.3"/>
        <circle cx="78" cy="74" r="32" fill="url(#gSkin)" {OL}/>
        <rect x="34" y="60" width="30" height="28" rx="10" fill="url(#gSkin)" {OL}/>
        <path d="M72 52 L72 96 M86 54 L86 94" stroke="#1b1420" stroke-width="3"/>
    '''))

    # Small utility HUD buttons (76x76)
    def sm_btn(grad, icon):
        return f'<rect x="6" y="6" width="64" height="64" rx="16" fill="{grad}" {OL}/>{icon}'
    specs.append(("icon_fullscreen", 76, 76, sm_btn("url(#gBlue)", '<path d="M22 32 L22 22 L32 22 M54 32 L54 22 L44 22 M22 44 L22 54 L32 54 M54 44 L54 54 L44 54" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>')))
    specs.append(("icon_pause", 76, 76, sm_btn("url(#gGold)", '<rect x="24" y="21" width="10" height="34" rx="3" fill="#ffffff" stroke="#1b1420" stroke-width="2.2"/><rect x="42" y="21" width="10" height="34" rx="3" fill="#ffffff" stroke="#1b1420" stroke-width="2.2"/>')))
    specs.append(("icon_sound_on", 76, 76, sm_btn("url(#gGreen)", '<polygon points="20,30 32,30 44,20 44,56 32,46 20,46" fill="#ffffff" stroke="#1b1420" stroke-width="2.2"/><path d="M51 28 Q58 38 51 48" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>')))
    specs.append(("icon_sound_off", 76, 76, sm_btn("url(#gRed)", '<polygon points="20,30 32,30 44,20 44,56 32,46 20,46" fill="#ffffff" stroke="#1b1420" stroke-width="2.2"/><path d="M49 28 L60 48 M60 28 L49 48" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>')))
    specs.append(("icon_globe", 76, 76, sm_btn("url(#gBlue)", '<circle cx="38" cy="38" r="20" fill="none" stroke="#ffffff" stroke-width="4"/><ellipse cx="38" cy="38" rx="9" ry="20" fill="none" stroke="#ffffff" stroke-width="3.2"/><line x1="18" y1="38" x2="58" y2="38" stroke="#ffffff" stroke-width="3.2"/>')))
    specs.append(("icon_star_on", 56, 56, f'<polygon points="28,4 35,19 52,21 39,33 42,50 28,41 14,50 17,33 4,21 21,19" fill="url(#gGold)" {OL2}/>'))
    specs.append(("icon_star_off", 56, 56, f'<polygon points="28,4 35,19 52,21 39,33 42,50 28,41 14,50 17,33 4,21 21,19" fill="#455a64" opacity="0.6" {OL2}/>'))
    specs.append(("icon_lock", 56, 56, f'<path d="M18 26 L18 18 Q28 8 38 18 L38 26" fill="none" stroke="#cfd8dc" stroke-width="6"/><rect x="12" y="25" width="32" height="26" rx="5" fill="url(#gGold)" {OL2}/>'))

    # Nautical Cartoon Logo Badge (560x180)
    specs.append(("logo_badge", 560, 180, f'''
        <!-- Anchor emblem & rope ribbon behind logo -->
        <ellipse cx="280" cy="94" rx="256" ry="74" fill="url(#gBlue)" stroke="#1b1420" stroke-width="8"/>
        <ellipse cx="280" cy="94" rx="242" ry="60" fill="none" stroke="url(#gGold)" stroke-width="7" stroke-dasharray="16 8"/>
        <!-- Decorative ship wheel handles -->
        <circle cx="280" cy="94" r="82" fill="none" stroke="url(#gWood)" stroke-width="10"/>
        <rect x="44" y="40" width="472" height="106" rx="34" fill="url(#gRed)" stroke="#1b1420" stroke-width="7"/>
        <rect x="56" y="50" width="448" height="36" rx="18" fill="#ffffff" opacity="0.22"/>
        <!-- Iconic sailor cap + anchor crest on top -->
        <circle cx="486" cy="48" r="34" fill="url(#gGold)" stroke="#1b1420" stroke-width="6"/>
        <text x="260" y="114" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="74" font-weight="900" fill="#fff59d" stroke="#1b1420" stroke-width="9" paint-order="stroke">POPEYE</text>
        <text x="486" y="66" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="54" font-weight="900" fill="#d50000" stroke="#1b1420" stroke-width="7" paint-order="stroke">2</text>
    '''))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda s: (s[0], svg_pil(s[3], s[1], s[2])), specs))
    pack_atlas("ui", frames)


# ===========================================================================
# 4. 4 WORLDS x 5 SEAMLESS PARALLAX LAYERS (1280x720 seamless horizontal!)
# ===========================================================================
def build_parallax_worlds():
    W, H = 1280, 720

    def save_bg(fname, body, is_jpg=False):
        im = svg_pil(body, W, H, scale=1)
        path = os.path.join(OUT_BG, fname)
        if is_jpg:
            im.convert("RGB").save(path, "JPEG", quality=88)
        else:
            im.save(path, "PNG", optimize=True)

    # WORLD 1: TERSANE (Shipyard: bright sky, distant cargo ships, harbor cranes, pier buildings, rolling ocean)
    save_bg("w1_sky.jpg", '''
        <defs><linearGradient id="s1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#29b6f6"/><stop offset="65%" stop-color="#81d4fa"/><stop offset="100%" stop-color="#fff9c4"/></linearGradient></defs>
        <rect width="1280" height="720" fill="url(#s1)"/>
        <circle cx="1040" cy="130" r="68" fill="#fff59d" opacity="0.9"/>
        <g fill="#ffffff" opacity="0.88">
          <ellipse cx="180" cy="140" rx="95" ry="34"/><ellipse cx="240" cy="128" rx="68" ry="30"/>
          <ellipse cx="640" cy="108" rx="115" ry="38"/><ellipse cx="720" cy="118" rx="76" ry="26"/>
          <ellipse cx="1120" cy="190" rx="90" ry="30"/>
        </g>
    ''', True)
    save_bg("w1_far.png", '''
        <path d="M0 440 Q160 360 320 420 Q480 350 640 430 Q840 340 1040 420 Q1160 380 1280 440 L1280 720 L0 720 Z" fill="#4f83b8" opacity="0.72"/>
        <!-- Distant lighthouse & ship hull silhouettes -->
        <rect x="260" y="310" width="28" height="110" fill="#e57373"/><polygon points="254,310 274,282 294,310" fill="#c62828"/>
        <path d="M760 410 L960 410 L940 455 L780 455 Z" fill="#37474f"/><rect x="810" y="366" width="84" height="44" fill="#eceff1"/><rect x="836" y="330" width="22" height="36" fill="#d32f2f"/>
    ''')
    save_bg("w1_mid.png", '''
        <!-- Giant Shipyard Gantry Cranes & Cargo Ships -->
        <g stroke="#263238" stroke-width="8" fill="none">
          <line x1="160" y1="620" x2="210" y2="190"/><line x1="260" y1="620" x2="210" y2="190"/>
          <line x1="90" y1="220" x2="430" y2="155"/><line x1="390" y1="164" x2="390" y2="340"/>
          <line x1="860" y1="620" x2="910" y2="210"/><line x1="960" y1="620" x2="910" y2="210"/>
          <line x1="780" y1="230" x2="1140" y2="175"/><line x1="1100" y1="184" x2="1100" y2="360"/>
        </g>
        <rect x="460" y="420" width="240" height="150" rx="8" fill="#b04a33" stroke="#1b1420" stroke-width="5"/>
        <polygon points="444,420 580,350 716,420" fill="#455a64" stroke="#1b1420" stroke-width="5"/>
    ''')
    save_bg("w1_near.png", '''
        <!-- Pier pilings, rope bridges & wooden bollards -->
        <rect x="0" y="545" width="1280" height="28" fill="#8d5524" stroke="#1b1420" stroke-width="4"/>
        <g fill="#5c3614" stroke="#1b1420" stroke-width="4">
          <rect x="80" y="515" width="32" height="205"/><rect x="380" y="515" width="32" height="205"/>
          <rect x="680" y="515" width="32" height="205"/><rect x="980" y="515" width="32" height="205"/>
        </g>
        <path d="M96 532 Q240 582 396 532 Q540 582 696 532 Q840 582 996 532 Q1140 582 1280 532" fill="none" stroke="#d9a15b" stroke-width="7"/>
    ''')
    save_bg("w1_sea.png", '''
        <path d="M0 615 Q80 592 160 615 Q240 638 320 615 Q400 592 480 615 Q560 638 640 615 Q720 592 800 615 Q880 638 960 615 Q1040 592 1120 615 Q1200 638 1280 615 L1280 720 L0 720 Z" fill="#0288d1" opacity="0.88"/>
        <path d="M0 645 Q106 626 213 645 Q320 664 426 645 Q533 626 640 645 Q746 664 853 645 Q960 626 1066 645 Q1173 664 1280 645 L1280 720 L0 720 Z" fill="#01579b" opacity="0.92"/>
    ''')

    # WORLD 2: ORMAN (Jungle: golden sunlit sky, distant volcano/canopy, giant trees & waterfall, vines, foliage)
    save_bg("w2_sky.jpg", '''
        <defs><linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#19a385"/><stop offset="55%" stop-color="#80deea"/><stop offset="100%" stop-color="#e6ee9c"/></linearGradient></defs>
        <rect width="1280" height="720" fill="url(#s2)"/>
        <circle cx="240" cy="140" r="76" fill="#fff59d" opacity="0.85"/>
    ''', True)
    save_bg("w2_far.png", '''
        <path d="M0 460 Q220 270 460 440 Q680 240 940 430 Q1120 310 1280 460 L1280 720 L0 720 Z" fill="#2e7d52" opacity="0.78"/>
        <!-- Distant Waterfall -->
        <rect x="650" y="340" width="76" height="380" fill="#81d4fa" opacity="0.8"/>
        <rect x="670" y="340" width="22" height="380" fill="#e1f5fe" opacity="0.7"/>
    ''')
    save_bg("w2_mid.png", '''
        <g fill="#4e342e" stroke="#1b1420" stroke-width="5">
          <rect x="110" y="100" width="64" height="620"/><rect x="520" y="80" width="76" height="640"/><rect x="1020" y="90" width="68" height="630"/>
        </g>
        <g fill="#2e9e3c" stroke="#1b1420" stroke-width="5">
          <ellipse cx="142" cy="130" rx="165" ry="74"/><ellipse cx="558" cy="110" rx="190" ry="82"/><ellipse cx="1054" cy="120" rx="175" ry="76"/>
        </g>
    ''')
    save_bg("w2_near.png", '''
        <!-- Hanging Jungle Vines & Big Leaves -->
        <path d="M220 0 Q260 180 210 380 M440 0 Q400 220 455 420 M860 0 Q910 210 850 400 M1180 0 Q1140 180 1190 360" fill="none" stroke="#1b5e20" stroke-width="10"/>
        <g fill="#43a047" stroke="#1b1420" stroke-width="4">
          <ellipse cx="120" cy="660" rx="150" ry="64"/><ellipse cx="480" cy="675" rx="180" ry="60"/>
          <ellipse cx="890" cy="665" rx="165" ry="64"/><ellipse cx="1200" cy="670" rx="150" ry="62"/>
        </g>
    ''')
    save_bg("w2_mist.png", '''
        <ellipse cx="320" cy="690" rx="340" ry="54" fill="#e0f7fa" opacity="0.35"/>
        <ellipse cx="960" cy="690" rx="340" ry="54" fill="#e0f7fa" opacity="0.35"/>
    ''')

    # WORLD 3: ISPANAK FABRİKASI (Industrial interior: skylight roof, giant spinach can stacks, gears, conveyor frames, steam pipes)
    save_bg("w3_sky.jpg", '''
        <defs><linearGradient id="s3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e2d3b"/><stop offset="60%" stop-color="#2e4756"/><stop offset="100%" stop-color="#19282f"/></linearGradient></defs>
        <rect width="1280" height="720" fill="url(#s3)"/>
        <!-- Bright Factory Skylight Windows -->
        <g fill="#80deea" opacity="0.38">
          <rect x="80" y="40" width="220" height="140" rx="8"/><rect x="400" y="40" width="220" height="140" rx="8"/>
          <rect x="720" y="40" width="220" height="140" rx="8"/><rect x="1020" y="40" width="200" height="140" rx="8"/>
        </g>
    ''', True)
    save_bg("w3_far.png", '''
        <!-- Huge Spinning Gears & Tank Silos -->
        <g fill="#37474f" stroke="#1b1420" stroke-width="5">
          <circle cx="240" cy="340" r="110"/><circle cx="420" cy="430" r="78"/>
          <rect x="760" y="210" width="130" height="420" rx="16"/><rect x="940" y="260" width="120" height="370" rx="16"/>
        </g>
        <circle cx="240" cy="340" r="44" fill="#263238"/><circle cx="420" cy="430" r="30" fill="#263238"/>
    ''')
    save_bg("w3_mid.png", '''
        <!-- Towering Spinach Can Stacks & Overhead Catwalks -->
        <g stroke="#1b1420" stroke-width="4">
          <rect x="120" y="450" width="84" height="110" rx="8" fill="#22b53b"/><rect x="210" y="450" width="84" height="110" rx="8" fill="#22b53b"/>
          <rect x="165" y="340" width="84" height="110" rx="8" fill="#22b53b"/>
          <rect x="860" y="430" width="90" height="120" rx="8" fill="#22b53b"/><rect x="956" y="430" width="90" height="120" rx="8" fill="#22b53b"/>
          <rect x="908" y="310" width="90" height="120" rx="8" fill="#22b53b"/>
        </g>
        <rect x="0" y="230" width="1280" height="22" fill="#546e7a" stroke="#1b1420" stroke-width="4"/>
    ''')
    save_bg("w3_near.png", '''
        <!-- Pipes & Yellow/Black Industrial Pillars -->
        <rect x="0" y="575" width="1280" height="34" fill="#455a64" stroke="#1b1420" stroke-width="4"/>
        <rect x="340" y="0" width="44" height="720" fill="#37474f" stroke="#1b1420" stroke-width="4"/>
        <rect x="980" y="0" width="44" height="720" fill="#37474f" stroke="#1b1420" stroke-width="4"/>
        <rect x="340" y="540" width="44" height="36" fill="#ffca28"/><rect x="980" y="540" width="44" height="36" fill="#ffca28"/>
    ''')
    save_bg("w3_pipes.png", '''
        <rect x="0" y="655" width="1280" height="40" fill="#263238" stroke="#1b1420" stroke-width="4"/>
        <circle cx="160" cy="675" r="14" fill="#ff7043"/><circle cx="640" cy="675" r="14" fill="#ff7043"/><circle cx="1120" cy="675" r="14" fill="#ff7043"/>
    ''')

    # WORLD 4: İNŞAAT ALANI (Construction Site: dramatic sunset skyline, skyscrapers, steel skeletons, cranes, clouds)
    save_bg("w4_sky.jpg", '''
        <defs><linearGradient id="s4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3949ab"/><stop offset="45%" stop-color="#ef6c00"/><stop offset="100%" stop-color="#ffd54f"/></linearGradient></defs>
        <rect width="1280" height="720" fill="url(#s4)"/>
        <circle cx="960" cy="210" r="88" fill="#fff59d" opacity="0.88"/>
    ''', True)
    save_bg("w4_far.png", '''
        <!-- City Skyscraper Skyline -->
        <g fill="#4a3b69" opacity="0.82">
          <rect x="20" y="340" width="110" height="380"/><rect x="140" y="250" width="130" height="470"/>
          <rect x="290" y="380" width="100" height="340"/><rect x="420" y="210" width="140" height="510"/>
          <rect x="590" y="310" width="120" height="410"/><rect x="740" y="240" width="150" height="480"/>
          <rect x="920" y="350" width="130" height="370"/><rect x="1080" y="270" width="160" height="450"/>
        </g>
    ''')
    save_bg("w4_mid.png", '''
        <!-- Towering Yellow Construction Cranes -->
        <g stroke="#f9a825" stroke-width="10" fill="none">
          <rect x="220" y="130" width="44" height="590"/>
          <line x1="90" y1="140" x2="620" y2="140"/><line x1="242" y1="70" x2="580" y2="140"/><line x1="242" y1="70" x2="100" y2="140"/>
          <rect x="920" y="150" width="44" height="570"/>
          <line x1="720" y1="160" x2="1240" y2="160"/><line x1="942" y1="90" x2="1210" y2="160"/>
        </g>
    ''')
    save_bg("w4_near.png", '''
        <!-- Steel Red Girder Skeletons & Scaffolding -->
        <g stroke="#b71c1c" stroke-width="12" fill="none">
          <line x1="0" y1="540" x2="1280" y2="540"/>
          <line x1="160" y1="180" x2="160" y2="720"/><line x1="640" y1="180" x2="640" y2="720"/><line x1="1120" y1="180" x2="1120" y2="720"/>
          <line x1="160" y1="540" x2="400" y2="720"/><line x1="640" y1="540" x2="880" y2="720"/>
        </g>
    ''')
    save_bg("w4_cranes.png", '''
        <ellipse cx="280" cy="685" rx="300" ry="48" fill="#ffe082" opacity="0.24"/>
        <ellipse cx="980" cy="685" rx="320" ry="52" fill="#ffe082" opacity="0.24"/>
    ''')
    print("All 4 worlds x 5 seamless parallax backgrounds generated cleanly!")


# ===========================================================================
# 5. COVER ART (Color + B&W for Classic Left-to-Right Loading Reveal!)
#    Composites our REAL AI-generated transparent Popeye hero!
# ===========================================================================
def build_cover_art():
    bg_svg = '''
        <defs>
          <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1565c0"/><stop offset="52%" stop-color="#29b6f6"/><stop offset="100%" stop-color="#ffe082"/>
          </linearGradient>
          <radialGradient id="csun" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stop-color="#fff59d" stop-opacity="0.95"/><stop offset="60%" stop-color="#ffb300" stop-opacity="0.35"/><stop offset="100%" stop-color="#1565c0" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#csky)"/>
        <!-- Heroic radial comic sunburst -->
        <circle cx="960" cy="490" r="680" fill="url(#csun)"/>
        <g fill="#fff8e1" opacity="0.16">
          <polygon points="960,500 0,0 260,0"/><polygon points="960,500 520,0 780,0"/>
          <polygon points="960,500 1140,0 1400,0"/><polygon points="960,500 1660,0 1920,0"/>
          <polygon points="960,500 1920,260 1920,540"/><polygon points="960,500 0,260 0,540"/>
        </g>
        <!-- 4 Worlds Panorama Silhouette: Shipyard Cranes (left), Jungle Canopy, Factory Chimneys, Construction Skyline (right) -->
        <g fill="#1c3b63" opacity="0.65">
          <rect x="60" y="420" width="38" height="460"/><line x1="10" y1="440" x2="360" y2="380" stroke="#1c3b63" stroke-width="20"/>
          <ellipse cx="460" cy="640" rx="180" ry="110"/><ellipse cx="620" cy="670" rx="160" ry="95"/>
          <rect x="1280" y="430" width="110" height="440"/><rect x="1420" y="340" width="140" height="530"/>
          <rect x="1600" y="290" width="160" height="580"/><rect x="1780" y="400" width="130" height="470"/>
        </g>
        <!-- Ocean Waves & Wooden Ship Deck Foreground -->
        <path d="M0 800 Q160 755 320 800 Q480 845 640 800 Q800 755 960 800 Q1120 845 1280 800 Q1440 755 1600 800 Q1760 845 1920 800 L1920 1080 L0 1080 Z" fill="#0277bd"/>
        <path d="M0 890 L1920 890 L1920 1080 L0 1080 Z" fill="#8d5524" stroke="#1b1420" stroke-width="8"/>
        <line x1="0" y1="950" x2="1920" y2="950" stroke="#5c3614" stroke-width="6"/>
        <line x1="0" y1="1015" x2="1920" y2="1015" stroke="#5c3614" stroke-width="6"/>
    '''
    cover = svg_pil(bg_svg, 1920, 1080, scale=1)

    # Paste our REAL AI-generated transparent Popeye hero proudly on the left-center!
    hero = Image.open(os.path.join(OUT_UI, "popeye_hero.png")).convert("RGBA")
    hero_big = hero.resize((int(hero.width * 1.25), int(hero.height * 1.25)), Image.Resampling.LANCZOS)
    cover.paste(hero_big, (220, 1080 - hero_big.height - 65), hero_big)

    # Paste Bluto carrying Olive on the right side from our rendered atlases (if present)
    bluto_png = os.path.join(OUT_ATLAS, "bluto.png")
    bluto_json = os.path.join(OUT_ATLAS, "bluto.json")
    if os.path.exists(bluto_png) and os.path.exists(bluto_json):
        bsheet = Image.open(bluto_png).convert("RGBA")
        with open(bluto_json) as f:
            bmeta = json.load(f)
        fr = bmeta["frames"]["carry_olive_0"]["frame"]
        b_crop = bsheet.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
        b_big = b_crop.resize((520, 520), Image.Resampling.LANCZOS)
        cover.paste(b_big, (1240, 415), b_big)

    # Paste Spinach can & glowing badge accent
    obj_png = os.path.join(OUT_ATLAS, "objects.png")
    obj_json = os.path.join(OUT_ATLAS, "objects.json")
    if os.path.exists(obj_png) and os.path.exists(obj_json):
        osheet = Image.open(obj_png).convert("RGBA")
        with open(obj_json) as f:
            ometa = json.load(f)
        fr = ometa["frames"]["spinach_can"]["frame"]
        sp = osheet.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"])).resize((150, 175), Image.Resampling.LANCZOS)
        cover.paste(sp, (620, 745), sp)

    color_path = os.path.join(OUT_UI, "cover_color.jpg")
    bw_path = os.path.join(OUT_UI, "cover_bw.jpg")
    cover_rgb = cover.convert("RGB")
    cover_rgb.save(color_path, "JPEG", quality=90)
    ImageOps.grayscale(cover_rgb).convert("RGB").save(bw_path, "JPEG", quality=88)
    print(f"Saved cover art: {color_path} & {bw_path}")


if __name__ == "__main__":
    build_objects_atlas()
    build_tilesets_atlas()
    build_ui_atlas()
    build_parallax_worlds()
    build_cover_art()
    print("All world, object, UI, and cover assets built cleanly!")
