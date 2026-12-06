#!/usr/bin/env python3
"""
High-craft 2D cartoon character sprite renderer & Phaser 4 Texture Atlas packer.
Renders shaded, top-left-lit SVG illustrations with clean dark ink outlines via rsvg-convert
(2x supersampled -> crisp anti-aliased RGBA PNG), locks exact foot baseline per character,
and packs Phaser 4 JSON Hash atlases + animations metadata.
"""
import json
import math
import os
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

OUT_ATLAS = "/home/antigravity/Popeye2/www/assets/atlases"
os.makedirs(OUT_ATLAS, exist_ok=True)

# Shared SVG cartoon shading defs (top-left lighting, vibrant mobile game palette matching popeye_ref)
SVG_DEFS = """
<defs>
  <linearGradient id="skin" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ffd5b8"/>
    <stop offset="55%" stop-color="#f2a97e"/>
    <stop offset="100%" stop-color="#c97349"/>
  </linearGradient>
  <linearGradient id="skinDark" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e59e72"/>
    <stop offset="100%" stop-color="#ad5c38"/>
  </linearGradient>
  <linearGradient id="shirt" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#48505e"/>
    <stop offset="45%" stop-color="#222730"/>
    <stop offset="100%" stop-color="#12141a"/>
  </linearGradient>
  <linearGradient id="collarRed" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ff4d57"/>
    <stop offset="60%" stop-color="#d61f2c"/>
    <stop offset="100%" stop-color="#8c0d17"/>
  </linearGradient>
  <linearGradient id="pantsBlue" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#45b3ff"/>
    <stop offset="55%" stop-color="#1976d2"/>
    <stop offset="100%" stop-color="#0d4785"/>
  </linearGradient>
  <linearGradient id="hatWhite" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ffffff"/>
    <stop offset="65%" stop-color="#dce8f5"/>
    <stop offset="100%" stop-color="#a2b8cf"/>
  </linearGradient>
  <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#fff078"/>
    <stop offset="55%" stop-color="#f5b800"/>
    <stop offset="100%" stop-color="#b57400"/>
  </linearGradient>
  <linearGradient id="bootBlack" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#525a66"/>
    <stop offset="45%" stop-color="#1e2229"/>
    <stop offset="100%" stop-color="#0c0e12"/>
  </linearGradient>
  <linearGradient id="spinachGreen" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#76ff5c"/>
    <stop offset="50%" stop-color="#22b53b"/>
    <stop offset="100%" stop-color="#0f6b20"/>
  </linearGradient>
  <linearGradient id="woodClub" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#d99652"/>
    <stop offset="55%" stop-color="#9e5a23"/>
    <stop offset="100%" stop-color="#5c300f"/>
  </linearGradient>
  <linearGradient id="blutoShirt" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#d6dae0"/>
    <stop offset="55%" stop-color="#8b929e"/>
    <stop offset="100%" stop-color="#515763"/>
  </linearGradient>
  <linearGradient id="blutoPants" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#7a5842"/>
    <stop offset="60%" stop-color="#4d3424"/>
    <stop offset="100%" stop-color="#2b1b12"/>
  </linearGradient>
  <linearGradient id="beard" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#423d4d"/>
    <stop offset="50%" stop-color="#1d1a24"/>
    <stop offset="100%" stop-color="#0c0a10"/>
  </linearGradient>
  <linearGradient id="goonFur" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e8b878"/>
    <stop offset="55%" stop-color="#b57a3d"/>
    <stop offset="100%" stop-color="#78491d"/>
  </linearGradient>
  <linearGradient id="robotMetal" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#e3eef7"/>
    <stop offset="50%" stop-color="#8fa9bf"/>
    <stop offset="100%" stop-color="#485d70"/>
  </linearGradient>
  <linearGradient id="superGlow" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#fff89c" stop-opacity="0.75"/>
    <stop offset="60%" stop-color="#ffd000" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="#ff6a00" stop-opacity="0.0"/>
  </linearGradient>
  <linearGradient id="oliveDress" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#ff6670"/>
    <stop offset="55%" stop-color="#d62834"/>
    <stop offset="100%" stop-color="#8f111a"/>
  </linearGradient>
  <linearGradient id="wimpyCoat" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#4c78bd"/>
    <stop offset="55%" stop-color="#284b82"/>
    <stop offset="100%" stop-color="#162b4d"/>
  </linearGradient>
  <linearGradient id="jeepYellow" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#fff37a"/>
    <stop offset="55%" stop-color="#f5c41d"/>
    <stop offset="100%" stop-color="#c48608"/>
  </linearGradient>
  <linearGradient id="monkeyFur" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#b8723d"/>
    <stop offset="60%" stop-color="#78421b"/>
    <stop offset="100%" stop-color="#47230b"/>
  </linearGradient>
  <linearGradient id="ratFur" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#b5b2c2"/>
    <stop offset="55%" stop-color="#726f82"/>
    <stop offset="100%" stop-color="#403d4d"/>
  </linearGradient>
</defs>
"""

OUTLINE = 'stroke="#1b1420" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"'
OUTLINE_THIN = 'stroke="#1b1420" stroke-width="3.0" stroke-linecap="round" stroke-linejoin="round"'


def render_svg_to_pil(svg_body: str, width: int, height: int, out_w: int = None, out_h: int = None) -> Image.Image:
    ow = out_w or width
    oh = out_h or height
    full_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{ow*2}" height="{oh*2}">{SVG_DEFS}{svg_body}</svg>'
    proc = subprocess.run(
        ["rsvg-convert", "-w", str(ow * 2), "-h", str(oh * 2), "-f", "png"],
        input=full_svg.encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=True,
    )
    from io import BytesIO
    im = Image.open(BytesIO(proc.stdout)).convert("RGBA")
    return im.resize((ow, oh), Image.Resampling.LANCZOS)


def pack_atlas(name: str, frames_dict: dict, out_dir: str = OUT_ATLAS):
    """Packs dict[frame_name -> PIL.Image] into a clean Phaser 4 JSON Hash atlas."""
    items = list(frames_dict.items())
    # Shelf pack with 4px padding
    pad = 4
    # Pick atlas width near sqrt(total area)
    total_area = sum((im.width + pad) * (im.height + pad) for _, im in items)
    max_w = max(im.width for _, im in items)
    target_w = max(max_w + pad * 2, min(2048, int(math.sqrt(total_area) * 1.18)))
    # Round up to multiple of 64
    atlas_w = ((target_w + 63) // 64) * 64

    placements = []
    cx, cy, row_h = pad, pad, 0
    for key, im in items:
        if cx + im.width + pad > atlas_w:
            cx = pad
            cy += row_h + pad
            row_h = 0
        placements.append((key, im, cx, cy))
        cx += im.width + pad
        row_h = max(row_h, im.height)
    atlas_h = cy + row_h + pad

    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    json_frames = {}
    for key, im, x, y in placements:
        sheet.paste(im, (x, y), im)
        w, h = im.size
        json_frames[key] = {
            "frame": {"x": x, "y": y, "w": w, "h": h},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": w, "h": h},
            "sourceSize": {"w": w, "h": h},
        }

    png_path = os.path.join(out_dir, f"{name}.png")
    json_path = os.path.join(out_dir, f"{name}.json")
    sheet.save(png_path, "PNG", optimize=True)
    meta = {
        "frames": json_frames,
        "meta": {
            "app": "Popeye2-Phaser4-AtlasPacker",
            "version": "1.0",
            "image": f"{name}.png",
            "format": "RGBA8888",
            "size": {"w": atlas_w, "h": atlas_h},
            "scale": "1",
        },
    }
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, separators=(",", ":"))
    print(f"Atlas {name}: {len(items)} frames -> {atlas_w}x{atlas_h}")


# ===========================================================================
# POPEYE RENDERER (Canvas 220x220, locked foot baseline Y=206!)
# ===========================================================================
def draw_popeye(
    bob=0, lean=0, crouch=0,
    l_leg=0, r_leg=0, l_knee=0, r_knee=0,
    l_arm=12, r_arm=-12, l_ext=0, r_ext=0,
    arm_scale=1.0, super_glow=False,
    hurt=False, spin_can=False, carry_baby=False,
    defuse=False, victory=False, kick=False,
    knockdown_angle=0, knockdown_y=0, dizzy=False,
    mouth="pipe", smear=None, rope_bar=False
):
    """
    Renders a single Popeye frame in crisp shaded cartoon SVG, locked to foot baseline Y=206.
    """
    # Base hip position computed so feet rest cleanly at Y=206 when standing/crouching
    hip_x = 104
    leg_len = 52 - crouch * 24
    hip_y = 206 - leg_len + bob + knockdown_y

    parts = []
    if super_glow:
        parts.append(f'<ellipse cx="{hip_x}" cy="{hip_y-28}" rx="86" ry="96" fill="url(#superGlow)"/>')
        parts.append(f'<g stroke="#fff176" stroke-width="4" stroke-linecap="round" opacity="0.9">'
                     f'<path d="M28 {hip_y-65} L44 {hip_y-52}"/><path d="M188 {hip_y-60} L170 {hip_y-48}"/>'
                     f'<path d="M40 {hip_y+10} L56 {hip_y+2}"/><path d="M178 {hip_y+12} L162 {hip_y+4}"/></g>')

    # Global transform for knockdown/lean
    root_tx = f'translate({hip_x},{hip_y}) rotate({knockdown_angle}) translate({-hip_x},{-hip_y})'
    parts.append(f'<g transform="{root_tx}">')

    def leg_svg(side_dx, angle_deg, knee_deg, is_front):
        rad = math.radians(angle_deg)
        tx = hip_x + side_dx
        ty = hip_y
        kx = tx + math.sin(rad) * (leg_len * 0.52)
        ky = ty + math.cos(rad) * (leg_len * 0.52)
        rad2 = math.radians(angle_deg + knee_deg)
        fx = kx + math.sin(rad2) * (leg_len * 0.48)
        fy = ky + math.cos(rad2) * (leg_len * 0.48)
        if kick and is_front:
            fx = tx + 64
            fy = ty + 4
            kx = tx + 32
            ky = ty + 8
        # Trousers leg
        fill = "url(#pantsBlue)" if is_front else "#125ca6"
        return (
            f'<path d="M{tx-11:.1f} {ty-4:.1f} Q{kx-13:.1f} {ky:.1f} {fx-11:.1f} {fy-10:.1f} '
            f'L{fx+11:.1f} {fy-10:.1f} Q{kx+13:.1f} {ky:.1f} {tx+11:.1f} {ty-4:.1f} Z" fill="{fill}" {OUTLINE}/>'
            # Black sailor boot with bright top-left highlight
            f'<path d="M{fx-13:.1f} {fy-14:.1f} L{fx+11:.1f} {fy-14:.1f} L{fx+12:.1f} {fy-3:.1f} '
            f'Q{fx+29:.1f} {fy-4:.1f} {fx+27:.1f} {fy+5:.1f} Q{fx+24:.1f} {fy+10:.1f} {fx-13:.1f} {fy+9:.1f} Z" '
            f'fill="url(#bootBlack)" {OUTLINE}/>'
            f'<ellipse cx="{fx+14:.1f}" cy="{fy-1:.1f}" rx="7" ry="2.8" fill="#ffffff" opacity="0.45"/>'
        )

    def arm_svg(sx, sy, angle_deg, ext, is_front):
        rad = math.radians(angle_deg)
        ex = sx + math.cos(rad) * (24 + ext * 0.35)
        ey = sy + math.sin(rad) * (24 + ext * 0.35)
        fx = ex + math.cos(rad) * (26 + ext * 0.65)
        fy = ey + math.sin(rad) * (26 + ext * 0.65)
        fw = 15 * arm_scale
        fl = 24 * arm_scale
        ang_d = math.degrees(math.atan2(fy - ey, fx - ex))
        skin_f = "url(#skin)" if is_front else "url(#skinDark)"
        s = []
        # Black rolled sleeve
        s.append(f'<path d="M{sx:.1f} {sy:.1f} L{ex:.1f} {ey:.1f}" stroke="#1b1420" stroke-width="22" stroke-linecap="round"/>')
        s.append(f'<path d="M{sx:.1f} {sy:.1f} L{ex:.1f} {ey:.1f}" stroke="url(#shirt)" stroke-width="14" stroke-linecap="round"/>')
        # White cuff
        s.append(f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="9.5" fill="url(#hatWhite)" {OUTLINE_THIN}/>')
        # Huge Popeye forearm + fist
        mx = (ex + fx) * 0.5
        my = (ey + fy) * 0.5
        s.append(f'<g transform="translate({mx:.1f},{my:.1f}) rotate({ang_d:.1f})">')
        s.append(f'<ellipse cx="0" cy="0" rx="{fl:.1f}" ry="{fw:.1f}" fill="{skin_f}" {OUTLINE}/>')
        s.append(f'<ellipse cx="-4" cy="{-fw*0.38:.1f}" rx="{fl*0.5:.1f}" ry="{fw*0.28:.1f}" fill="#fff1e3" opacity="0.5"/>')
        # Classic blue anchor tattoo on front forearm!
        if is_front:
            s.append(f'<g transform="scale({0.85*arm_scale:.2f})" stroke="#125ca6" stroke-width="2.6" fill="none">'
                     f'<line x1="0" y1="-8" x2="0" y2="8"/><line x1="-5" y1="-4" x2="5" y2="-4"/>'
                     f'<path d="M-7 3 Q0 11 7 3"/><circle cx="0" cy="-9" r="2.2"/></g>')
        # Big fist
        fist_r = 14.5 * arm_scale
        s.append(f'<circle cx="{fl*0.88:.1f}" cy="0" r="{fist_r:.1f}" fill="{skin_f}" {OUTLINE}/>')
        s.append(f'<path d="M{fl*0.88-3:.1f} {-fist_r*0.5:.1f} L{fl*0.88-3:.1f} {fist_r*0.5:.1f}" {OUTLINE_THIN}/>')
        s.append('</g>')
        return "".join(s)

    # Back leg
    parts.append(leg_svg(-7, l_leg, l_knee, False))

    # Torso center
    torso_h = 54 - crouch * 14
    sh_x = hip_x + math.sin(math.radians(lean)) * torso_h
    sh_y = hip_y - math.cos(math.radians(lean)) * torso_h

    # Back arm
    parts.append(arm_svg(sh_x + 8, sh_y + 12, l_arm, l_ext, False))

    # Front leg
    parts.append(leg_svg(7, r_leg, r_knee, True))

    # Torso (black sailor shirt + red collar + yellow buttons + belt)
    parts.append(f'<g transform="translate({hip_x},{hip_y}) rotate({lean}) translate({-hip_x},{-hip_y})">')
    parts.append(
        f'<path d="M{hip_x-23} {hip_y-torso_h+4} Q{hip_x+2} {hip_y-torso_h-4} {hip_x+24} {hip_y-torso_h+6} '
        f'L{hip_x+19} {hip_y+2} Q{hip_x} {hip_y+7} {hip_x-19} {hip_y+2} Z" fill="url(#shirt)" {OUTLINE}/>'
        # Highlight on chest
        f'<path d="M{hip_x-15} {hip_y-torso_h+12} Q{hip_x-8} {hip_y-torso_h*0.5} {hip_x-12} {hip_y-10}" '
        f'stroke="#6e7a8c" stroke-width="5" stroke-linecap="round" opacity="0.4" fill="none"/>'
        # Red sailor collar
        f'<path d="M{hip_x-25} {hip_y-torso_h+8} Q{hip_x-4} {hip_y-torso_h-5} {hip_x+19} {hip_y-torso_h+6} '
        f'L{hip_x+14} {hip_y-torso_h+21} Q{hip_x-3} {hip_y-torso_h+12} {hip_x-20} {hip_y-torso_h+19} Z" '
        f'fill="url(#collarRed)" {OUTLINE_THIN}/>'
        # 3 golden buttons
        f'<circle cx="{hip_x+10}" cy="{hip_y-torso_h+27}" r="4.3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.2"/>'
        f'<circle cx="{hip_x+11}" cy="{hip_y-torso_h+38}" r="4.3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.2"/>'
        f'<circle cx="{hip_x+10}" cy="{hip_y-torso_h+49}" r="4.3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.2"/>'
        # Belt & buckle
        f'<rect x="{hip_x-19}" y="{hip_y-4}" width="38" height="8" rx="3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.4"/>'
        f'<rect x="{hip_x+2}" y="{hip_y-5}" width="11" height="10" rx="2" fill="#edf4fc" stroke="#1b1420" stroke-width="2.2"/>'
    )

    # Head (iconic Popeye: bald back, big rounded jutting chin, squinted eye, smokeless pipe, white sailor cap with blue anchor)
    hx = hip_x + 4
    hy = hip_y - torso_h - 24
    # Neck
    parts.append(f'<rect x="{hx-10}" y="{hy+14}" width="18" height="16" rx="6" fill="url(#skinDark)" {OUTLINE_THIN}/>')
    # Cranium + iconic huge jutting chin
    parts.append(
        f'<path d="M{hx-24} {hy-10} C{hx-26} {hy-28} {hx+18} {hy-30} {hx+22} {hy-10} '
        f'C{hx+36} {hy-6} {hx+39} {hy+14} {hx+24} {hy+22} '
        f'C{hx+15} {hy+27} {hx+2} {hy+26} {hx-10} {hy+20} '
        f'C{hx-22} {hy+14} {hx-25} {hy+2} {hx-24} {hy-10} Z" fill="url(#skin)" {OUTLINE}/>'
        # Ear
        f'<circle cx="{hx-22}" cy="{hy+2}" r="7.5" fill="url(#skin)" {OUTLINE_THIN}/>'
        # Cheek/chin highlight
        f'<ellipse cx="{hx+22}" cy="{hy+8}" rx="8" ry="5" fill="#fff0e3" opacity="0.45"/>'
        # Chin cleft line
        f'<path d="M{hx+23} {hy+16} Q{hx+25} {hy+22} {hx+21} {hy+24}" fill="none" {OUTLINE_THIN}/>'
        # Big round nose
        f'<ellipse cx="{hx+19}" cy="{hy-2}" rx="10" ry="6.8" fill="url(#skin)" {OUTLINE_THIN}/>'
        f'<ellipse cx="{hx+17}" cy="{hy-4}" rx="4" ry="2.2" fill="#ffffff" opacity="0.45"/>'
    )
    # Eyes (classic squinted left brow + alert open right eye, or X/spiral when hurt/dizzy)
    if hurt or dizzy:
        parts.append(f'<path d="M{hx+2} {hy-16} L{hx+12} {hy-8} M{hx+12} {hy-16} L{hx+2} {hy-8}" stroke="#1b1420" stroke-width="3.5" stroke-linecap="round"/>')
    else:
        parts.append(
            f'<path d="M{hx-2} {hy-17} Q{hx+6} {hy-22} {hx+12} {hy-13}" fill="none" stroke="#1b1420" stroke-width="3.5" stroke-linecap="round"/>'
            f'<path d="M{hx+1} {hy-11} Q{hx+6} {hy-14} {hx+10} {hy-11}" fill="none" stroke="#1b1420" stroke-width="3.2" stroke-linecap="round"/>'
            f'<ellipse cx="{hx+17}" cy="{hy-13}" rx="4.2" ry="6.2" fill="#ffffff" stroke="#1b1420" stroke-width="2.4"/>'
            f'<ellipse cx="{hx+18.5}" cy="{hy-12.5}" rx="2.2" ry="3.4" fill="#1b1420"/>'
            f'<circle cx="{hx+17.5}" cy="{hy-14}" r="1.1" fill="#ffffff"/>'
        )
    # Mouth & unlit SMOKELESS pipe
    if mouth == "open_eat":
        parts.append(f'<ellipse cx="{hx+14}" cy="{hy+8}" rx="10" ry="8" fill="#8f1822" {OUTLINE_THIN}/>')
    else:
        parts.append(f'<path d="M{hx-6} {hy+9} Q{hx+7} {hy+2} {hx+22} {hy+7}" fill="none" stroke="#1b1420" stroke-width="3.4" stroke-linecap="round"/>')
        # Unlit corncob pipe (NO smoke!)
        parts.append(
            f'<path d="M{hx+21} {hy+4} L{hx+38} {hy-3}" stroke="#8a5219" stroke-width="4.2" stroke-linecap="round"/>'
            f'<path d="M{hx+21} {hy+4} L{hx+38} {hy-3}" stroke="#d99a3b" stroke-width="2.0" stroke-linecap="round"/>'
            f'<rect x="{hx+34}" y="{hy-13}" width="11" height="14" rx="3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.6"/>'
            f'<ellipse cx="{hx+39.5}" cy="{hy-12}" rx="4.5" ry="2" fill="#593511"/>'
        )

    # White sailor cap with black band, yellow button, and blue anchor
    parts.append(
        f'<path d="M{hx-26} {hy-16} Q{hx-28} {hy-38} {hx+4} {hy-40} Q{hx+24} {hy-40} {hx+22} {hy-24} '
        f'Q{hx+32} {hy-21} {hx+28} {hy-14} Q{hx+6} {hy-22} {hx-24} {hy-13} Z" fill="url(#hatWhite)" {OUTLINE}/>'
        f'<path d="M{hx-24} {hy-16} Q{hx+2} {hy-27} {hx+23} {hy-22} L{hx+22} {hy-17} Q{hx+2} {hy-22} {hx-23} {hy-12} Z" fill="#1e2430"/>'
        f'<circle cx="{hx+5}" cy="{hy-22}" r="3.8" fill="url(#gold)" stroke="#1b1420" stroke-width="2"/>'
        f'<path d="M{hx+8} {hy-35} L{hx+8} {hy-27} M{hx+4} {hy-32} L{hx+12} {hy-32} M{hx+4} {hy-29} Q{hx+8} {hy-24} {hx+12} {hy-29}" '
        f'fill="none" stroke="#1565c0" stroke-width="2.4" stroke-linecap="round"/>'
    )
    parts.append('</g>')  # end torso+head

    # Optional spinach can being poured into mouth
    if spin_can:
        parts.append(
            f'<g transform="translate({sh_x+42},{sh_y-36}) rotate(-28)">'
            f'<rect x="-13" y="-18" width="26" height="34" rx="4" fill="url(#spinachGreen)" {OUTLINE_THIN}/>'
            f'<rect x="-13" y="-6" width="26" height="12" fill="#f5e653" stroke="#1b1420" stroke-width="2"/>'
            f'<ellipse cx="0" cy="-18" rx="13" ry="4" fill="#cfd8dc" stroke="#1b1420" stroke-width="2.2"/>'
            f'</g>'
            f'<path d="M{sh_x+32} {sh_y-22} Q{sh_x+24} {sh_y-16} {sh_x+18} {sh_y-16}" stroke="#39e64c" stroke-width="7" stroke-linecap="round" fill="none"/>'
        )

    # Optional baby Swee'Pea cradled safely in Popeye's arms
    if carry_baby:
        bx, by = sh_x + 34, sh_y + 10
        parts.append(
            f'<g transform="translate({bx},{by})">'
            f'<ellipse cx="0" cy="14" rx="14" ry="12" fill="#fff3e0" {OUTLINE_THIN}/>'
            f'<circle cx="2" cy="-3" r="13" fill="url(#skin)" {OUTLINE_THIN}/>'
            f'<path d="M-11 -9 Q0 -21 13 -11 L15 -6 L-12 -6 Z" fill="url(#hatWhite)" stroke="#1b1420" stroke-width="2.4"/>'
            f'<circle cx="6" cy="-4" r="2.2" fill="#1b1420"/>'
            f'<path d="M2 2 Q6 7 11 2" fill="none" stroke="#1b1420" stroke-width="2.4" stroke-linecap="round"/>'
            f'</g>'
        )

    # Punch motion smear comic arc
    if smear == "jab":
        parts.append(f'<path d="M{sh_x+45} {sh_y-4} Q{sh_x+98} {sh_y+4} {sh_x+52} {sh_y+26}" fill="none" stroke="#fff59d" stroke-width="10" stroke-linecap="round" opacity="0.8"/>')
    elif smear == "haymaker":
        parts.append(f'<path d="M{sh_x+35} {sh_y-28} Q{sh_x+110} {sh_y+6} {sh_x+45} {sh_y+36}" fill="none" stroke="#ffd54f" stroke-width="14" stroke-linecap="round" opacity="0.85"/>')
        parts.append(f'<path d="M{sh_x+52} {sh_y-18} Q{sh_x+102} {sh_y+6} {sh_x+58} {sh_y+26}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.9"/>')

    # Front arm
    parts.append(arm_svg(sh_x - 8, sh_y + 12, r_arm, r_ext, True))

    # Dizzy stars
    if dizzy:
        for sx, sy in ((sh_x - 20, sh_y - 68), (sh_x + 12, sh_y - 76), (sh_x + 36, sh_y - 62)):
            parts.append(f'<polygon points="{sx},{sy-8} {sx+3},{sy-2} {sx+9},{sy-2} {sx+4},{sy+2} {sx+6},{sy+8} {sx},{sy+4} {sx-6},{sy+8} {sx-4},{sy+2} {sx-9},{sy-2} {sx-3},{sy-2}" fill="url(#gold)" stroke="#1b1420" stroke-width="2"/>')

    # Defuse spark puff near front hand
    if defuse:
        parts.append(f'<circle cx="{sh_x+52}" cy="{sh_y+24}" r="11" fill="#b3e5fc" opacity="0.85" stroke="#1b1420" stroke-width="2"/>')

    parts.append('</g>')
    return "".join(parts)


def build_popeye_atlas():
    W, H = 220, 220
    specs = []

    # 1. idle (4 frames)
    for i, (b, la, ra) in enumerate([(0, 68, 92), (-3, 62, 86), (-1, 66, 90), (2, 72, 95)]):
        specs.append((f"idle_{i}", dict(bob=b, l_arm=la, r_arm=ra)))
    # 2. walk (6 frames, foot plants on 1 & 4)
    walk_p = [
        (-2, 4, 24, -22, 10, 12, 40, 115),
        (1, 5, 10, -8, 4, 6, 65, 95),
        (-3, 5, -14, 16, 18, 8, 98, 52),
        (-2, 4, -24, 22, 12, 10, 115, 40),
        (1, 5, -10, 8, 6, 4, 95, 65),
        (-3, 5, 14, -16, 8, 18, 52, 98),
    ]
    for i, (b, ln, ll, rl, lk, rk, la, ra) in enumerate(walk_p):
        specs.append((f"walk_{i}", dict(bob=b, lean=ln, l_leg=ll, r_leg=rl, l_knee=lk, r_knee=rk, l_arm=la, r_arm=ra)))
    # 3. run (6 frames)
    run_p = [
        (-6, 15, 42, -36, 14, 26, 20, 140),
        (2, 16, 18, -14, 6, 18, 65, 105),
        (-5, 16, -24, 30, 28, 12, 130, 30),
        (-6, 15, -42, 36, 26, 14, 140, 20),
        (2, 16, -18, 14, 18, 6, 105, 65),
        (-5, 16, 24, -30, 12, 28, 30, 130),
    ]
    for i, (b, ln, ll, rl, lk, rk, la, ra) in enumerate(run_p):
        specs.append((f"run_{i}", dict(bob=b, lean=ln, l_leg=ll, r_leg=rl, l_knee=lk, r_knee=rk, l_arm=la, r_arm=ra)))
    # 4. jump_up (3 frames)
    for i, (b, ll, rl, la, ra) in enumerate([(-8, 22, -28, -50, -35), (-14, 32, -35, -75, -55), (-12, 28, -30, -65, -45)]):
        specs.append((f"jump_up_{i}", dict(bob=b, lean=8, l_leg=ll, r_leg=rl, l_knee=22, r_knee=30, l_arm=la, r_arm=ra)))
    # 5. fall (3 frames)
    for i, (b, la, ra) in enumerate([(-8, -105, -75), (-6, -120, -85), (-4, -110, -80)]):
        specs.append((f"fall_{i}", dict(bob=b, lean=-4, l_leg=16, r_leg=-18, l_knee=16, r_knee=22, l_arm=la, r_arm=ra)))
    # 6. land (3 frames)
    for i, (c, la, ra) in enumerate([(0.55, 40, 120), (0.35, 55, 105), (0.1, 68, 92)]):
        specs.append((f"land_{i}", dict(crouch=c, lean=10, l_leg=16, r_leg=-16, l_arm=la, r_arm=ra)))
    # 7. crouch (3 frames)
    for i, c in enumerate([0.45, 0.85, 0.95]):
        specs.append((f"crouch_{i}", dict(crouch=c, lean=18, l_leg=20, r_leg=-18, l_arm=50, r_arm=80)))
    # 8. crouch_walk (4 frames)
    for i, (ll, rl, la, ra) in enumerate([(28, -22, 40, 95), (10, -8, 55, 80), (-22, 28, 85, 45), (-8, 10, 70, 65)]):
        specs.append((f"crouch_walk_{i}", dict(crouch=0.92, lean=20, l_leg=ll, r_leg=rl, l_arm=la, r_arm=ra)))
    # 9. climb_ladder (4 frames)
    for i, (ll, rl, la, ra, b) in enumerate([(22, -16, -95, -25, -4), (6, -6, -60, -60, 0), (-16, 22, -25, -95, -4), (-6, 6, -60, -60, 0)]):
        specs.append((f"climb_ladder_{i}", dict(bob=b, lean=4, l_leg=ll, r_leg=rl, l_knee=24, r_knee=24, l_arm=la, r_arm=ra)))
    # 10. climb_rope (4 frames)
    for i, (ll, rl, la, ra, b) in enumerate([(28, -22, -88, -50, -5), (14, -10, -75, -75, -1), (-18, 26, -50, -88, -5), (-10, 14, -75, -75, -1)]):
        specs.append((f"climb_rope_{i}", dict(bob=b, lean=6, l_leg=ll, r_leg=rl, l_knee=34, r_knee=34, l_arm=la, r_arm=ra)))
    # 11. rope_swing (4 frames)
    for i, (ln, ll, rl) in enumerate([(-18, -32, -24), (-4, -12, -4), (16, 20, 28), (2, 4, 12)]):
        specs.append((f"rope_swing_{i}", dict(bob=-10, lean=ln, l_leg=ll, r_leg=rl, l_knee=22, r_knee=28, l_arm=-85, r_arm=-75)))
    # 12. punch (6 frames: 2-hit standing combo — jab + huge haymaker!)
    punch_p = [
        dict(lean=-8, l_arm=-15, r_arm=120, l_ext=0, r_ext=0, arm_scale=1.08),
        dict(lean=14, l_arm=-6, r_arm=115, l_ext=48, r_ext=0, arm_scale=1.22, smear="jab"),
        dict(lean=4, l_arm=30, r_arm=145, l_ext=16, r_ext=0, arm_scale=1.12),
        dict(lean=-14, l_arm=110, r_arm=165, l_ext=0, r_ext=0, arm_scale=1.28),
        dict(lean=22, l_arm=125, r_arm=-4, l_ext=0, r_ext=58, arm_scale=1.42, smear="haymaker"),
        dict(lean=10, l_arm=85, r_arm=20, l_ext=0, r_ext=20, arm_scale=1.18),
    ]
    for i, p in enumerate(punch_p):
        specs.append((f"punch_{i}", p))
    # 13. crouch_punch (4 frames)
    for i, (ext, sm, sc) in enumerate([(0, None, 1.05), (48, "jab", 1.32), (34, None, 1.22), (8, None, 1.05)]):
        specs.append((f"crouch_punch_{i}", dict(crouch=0.9, lean=20, l_arm=90, r_arm=2, r_ext=ext, arm_scale=sc, smear=sm)))
    # 14. air_kick (4 frames)
    for i, (ln, la, ra) in enumerate([(-6, -90, 120), (-14, -110, 145), (-12, -105, 140), (-4, -75, 100)]):
        specs.append((f"air_kick_{i}", dict(bob=-14, lean=ln, l_leg=-28, l_knee=30, l_arm=la, r_arm=ra, kick=True)))
    # 15. hurt (3 frames)
    for i, (ln, b) in enumerate([(-18, -4), (-26, 2), (-14, 0)]):
        specs.append((f"hurt_{i}", dict(bob=b, lean=ln, l_arm=-125, r_arm=-40, hurt=True)))
    # 16. knockdown (5 frames: fall -> flat -> push up)
    for i, (ka, ky, c, dz) in enumerate([(-35, 16, 0.2, True), (-78, 42, 0.4, True), (-85, 48, 0.5, True), (-38, 22, 0.7, False), (0, 0, 0.35, False)]):
        specs.append((f"knockdown_{i}", dict(knockdown_angle=ka, knockdown_y=ky, crouch=c, l_arm=-110, r_arm=-60, dizzy=dz)))
    # 17. eat_spinach (6 frames: pop can -> gulp -> HUGE muscular flex!)
    spin_p = [
        dict(bob=-2, l_arm=60, r_arm=-45, spin_can=True, mouth="open_eat", arm_scale=1.0),
        dict(bob=-4, lean=-6, l_arm=50, r_arm=-55, spin_can=True, mouth="open_eat", arm_scale=1.05),
        dict(bob=2, lean=-10, l_arm=40, r_arm=-50, spin_can=True, mouth="open_eat", arm_scale=1.18),
        dict(bob=-6, lean=0, l_arm=-140, r_arm=-30, arm_scale=1.35, super_glow=True),
        dict(bob=-10, lean=4, l_arm=-130, r_arm=-40, arm_scale=1.50, super_glow=True),
        dict(bob=-4, lean=2, l_arm=-120, r_arm=-45, arm_scale=1.42, super_glow=True),
    ]
    for i, p in enumerate(spin_p):
        specs.append((f"eat_spinach_{i}", p))
    # 18. super_run (6 frames)
    for i, (b, ln, ll, rl, lk, rk, la, ra) in enumerate(run_p):
        specs.append((f"super_run_{i}", dict(bob=b, lean=ln+4, l_leg=ll, r_leg=rl, l_knee=lk, r_knee=rk, l_arm=la, r_arm=ra, arm_scale=1.36, super_glow=True)))
    # 19. carry_baby (4 frames)
    for i, (ll, rl, b) in enumerate([(20, -18, -2), (6, -6, 1), (-18, 20, -2), (-6, 6, 1)]):
        specs.append((f"carry_baby_{i}", dict(bob=b, lean=4, l_leg=ll, r_leg=rl, l_arm=20, r_arm=25, carry_baby=True)))
    # 20. defuse_bomb (4 frames)
    for i, (c, ra, df) in enumerate([(0.65, 38, False), (0.85, 22, True), (0.85, 32, True), (0.55, 45, False)]):
        specs.append((f"defuse_bomb_{i}", dict(crouch=c, lean=22, l_arm=60, r_arm=ra, r_ext=18, defuse=df)))
    # 21. victory (4 frames)
    for i, (b, la, ra, sc) in enumerate([(0, -130, -50, 1.2), (-14, -110, -70, 1.32), (-8, -125, -55, 1.28), (0, -115, -60, 1.22)]):
        specs.append((f"victory_{i}", dict(bob=b, l_arm=la, r_arm=ra, arm_scale=sc, victory=True, super_glow=(i in (1, 2)))))
    # 22. death (5 frames)
    for i, (ka, ky, dz) in enumerate([(-20, 6, True), (-55, 24, True), (-88, 48, True), (-92, 52, True), (-92, 54, True)]):
        specs.append((f"death_{i}", dict(knockdown_angle=ka, knockdown_y=ky, l_arm=-130, r_arm=-50, hurt=True, dizzy=dz)))

    def work(item):
        key, kw = item
        return key, render_svg_to_pil(draw_popeye(**kw), W, H, 188, 188)

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(work, specs))

    pack_atlas("popeye", frames)


# ===========================================================================
# BLUTO RENDERER (Canvas 256x256, locked foot baseline Y=242!)
# ===========================================================================
def draw_bluto(
    bob=0, lean=0, l_leg=0, r_leg=0,
    l_arm=40, r_arm=-30, club_angle=-55, has_club=True,
    throw_barrel=False, carry_olive=False,
    hurt=False, stunned=False, defeat_angle=0, defeat_y=0, super_aura=False
):
    hip_x, hip_y = 122, 184 + bob + defeat_y
    parts = []
    if super_aura:
        parts.append(f'<ellipse cx="{hip_x}" cy="{hip_y-40}" rx="100" ry="110" fill="url(#spinachGreen)" opacity="0.28"/>')
    parts.append(f'<g transform="translate({hip_x},{hip_y}) rotate({defeat_angle}) translate({-hip_x},{-hip_y})">')

    def leg(dx, ang, front):
        rad = math.radians(ang)
        fx = hip_x + dx + math.sin(rad) * 52
        fy = hip_y + math.cos(rad) * 52
        fcol = "url(#blutoPants)" if front else "#362216"
        return (
            f'<path d="M{hip_x+dx-16} {hip_y-4} L{fx-14} {fy-8} L{fx+14} {fy-8} L{hip_x+dx+16} {hip_y-4} Z" fill="{fcol}" {OUTLINE}/>'
            f'<path d="M{fx-16} {fy-12} L{fx+14} {fy-12} L{fx+16} {fy-2} Q{fx+34} {fy-2} {fx+32} {fy+8} L{fx-16} {fy+8} Z" fill="url(#bootBlack)" {OUTLINE}/>'
        )

    parts.append(leg(-14, l_leg, False))
    sh_x = hip_x + math.sin(math.radians(lean)) * 70
    sh_y = hip_y - math.cos(math.radians(lean)) * 70

    # Back arm
    rad_l = math.radians(l_arm)
    lx, ly = sh_x + 14 + math.cos(rad_l) * 54, sh_y + 18 + math.sin(rad_l) * 54
    parts.append(f'<path d="M{sh_x+12} {sh_y+16} L{lx} {ly}" stroke="#1b1420" stroke-width="34" stroke-linecap="round"/>')
    parts.append(f'<path d="M{sh_x+12} {sh_y+16} L{lx} {ly}" stroke="url(#skinDark)" stroke-width="24" stroke-linecap="round"/>')
    parts.append(f'<circle cx="{lx}" cy="{ly}" r="17" fill="url(#skinDark)" {OUTLINE}/>')

    parts.append(leg(14, r_leg, True))

    # Massive Barrel Torso
    parts.append(f'<g transform="translate({hip_x},{hip_y}) rotate({lean}) translate({-hip_x},{-hip_y})">')
    parts.append(f'<ellipse cx="{hip_x}" cy="{hip_y-38}" rx="48" ry="50" fill="url(#blutoShirt)" {OUTLINE}/>')
    parts.append(f'<rect x="{hip_x-44}" y="{hip_y-8}" width="88" height="14" rx="4" fill="#2b1b12" {OUTLINE_THIN}/>')
    parts.append(f'<rect x="{hip_x+4}" y="{hip_y-10}" width="16" height="18" rx="3" fill="url(#gold)" stroke="#1b1420" stroke-width="2.5"/>')

    # Bluto Head + Giant Black Beard + Angry Brows + Sailor Cap
    hx, hy = hip_x + 4, hip_y - 98
    parts.append(f'<circle cx="{hx}" cy="{hy}" r="32" fill="url(#skin)" {OUTLINE}/>')
    # Giant bushy black beard
    parts.append(f'<path d="M{hx-28} {hy-2} Q{hx-24} {hy+38} {hx+6} {hy+40} Q{hx+36} {hy+38} {hx+34} {hy+2} '
                 f'Q{hx+20} {hy+14} {hx+2} {hy+12} Q{hx-16} {hy+12} {hx-28} {hy-2} Z" fill="url(#beard)" {OUTLINE}/>')
    # Grinning/roaring mouth inside beard
    parts.append(f'<path d="M{hx-4} {hy+14} Q{hx+14} {hy+10} {hx+24} {hy+18} Q{hx+14} {hy+26} {hx-4} {hy+20} Z" fill="#ffffff" stroke="#1b1420" stroke-width="2.4"/>')
    # Bulbous nose
    parts.append(f'<ellipse cx="{hx+18}" cy="{hy+1}" rx="11" ry="8" fill="url(#skin)" {OUTLINE_THIN}/>')
    # Angry eyes
    if hurt or stunned:
        parts.append(f'<path d="M{hx+2} {hy-14} L{hx+14} {hy-4} M{hx+14} {hy-14} L{hx+2} {hy-4}" stroke="#1b1420" stroke-width="4" stroke-linecap="round"/>')
    else:
        parts.append(f'<ellipse cx="{hx+12}" cy="{hy-10}" rx="6" ry="7" fill="#fff59d" stroke="#1b1420" stroke-width="2.6"/>')
        parts.append(f'<circle cx="{hx+14}" cy="{hy-10}" r="3" fill="#1b1420"/>')
        parts.append(f'<path d="M{hx-4} {hy-22} L{hx+24} {hy-14}" stroke="#1b1420" stroke-width="6" stroke-linecap="round"/>')
    # Dark captain cap
    parts.append(f'<path d="M{hx-30} {hy-20} Q{hx} {hy-46} {hx+28} {hy-24} L{hx+36} {hy-16} L{hx-30} {hy-16} Z" fill="#263238" {OUTLINE}/>')
    parts.append('</g>')

    # Optional Olive over shoulder
    if carry_olive:
        ox, oy = sh_x - 24, sh_y - 26
        parts.append(
            f'<g transform="translate({ox},{oy}) rotate(-16)">'
            f'<ellipse cx="0" cy="0" rx="34" ry="12" fill="url(#oliveDress)" {OUTLINE_THIN}/>'
            f'<circle cx="-30" cy="-2" r="14" fill="url(#skin)" {OUTLINE_THIN}/>'
            f'<circle cx="-42" cy="-10" r="8" fill="#1b1420"/>'
            f'<path d="M-32 4 Q-26 10 -22 4" fill="none" stroke="#1b1420" stroke-width="2.5"/>'
            f'</g>'
        )

    # Front arm + Big Wooden Club (or throwing barrel)
    rad_r = math.radians(r_arm)
    rx, ry = sh_x - 16 + math.cos(rad_r) * 58, sh_y + 18 + math.sin(rad_r) * 58
    parts.append(f'<path d="M{sh_x-14} {sh_y+16} L{rx} {ry}" stroke="#1b1420" stroke-width="36" stroke-linecap="round"/>')
    parts.append(f'<path d="M{sh_x-14} {sh_y+16} L{rx} {ry}" stroke="url(#skin)" stroke-width="26" stroke-linecap="round"/>')
    if has_club:
        parts.append(f'<g transform="translate({rx},{ry}) rotate({club_angle})">')
        parts.append(f'<path d="M-6 8 L-10 -68 Q0 -84 14 -68 L8 8 Z" fill="url(#woodClub)" {OUTLINE}/>')
        parts.append(f'<circle cx="2" cy="-58" r="4" fill="#5c300f"/><circle cx="-4" cy="-42" r="3" fill="#5c300f"/>')
        parts.append('</g>')
    if throw_barrel:
        parts.append(f'<g transform="translate({rx+14},{ry-18})">'
                     f'<ellipse cx="0" cy="0" rx="22" ry="26" fill="url(#woodClub)" {OUTLINE_THIN}/>'
                     f'<line x1="-21" y1="-10" x2="21" y2="-10" stroke="#37474f" stroke-width="5"/>'
                     f'<line x1="-21" y1="10" x2="21" y2="10" stroke="#37474f" stroke-width="5"/>'
                     f'</g>')
    parts.append(f'<circle cx="{rx}" cy="{ry}" r="18" fill="url(#skin)" {OUTLINE}/>')

    if stunned:
        for sx, sy in ((sh_x - 24, sh_y - 76), (sh_x + 8, sh_y - 84), (sh_x + 38, sh_y - 72)):
            parts.append(f'<polygon points="{sx},{sy-9} {sx+3},{sy-2} {sx+9},{sy-2} {sx+4},{sy+2} {sx+6},{sy+9} {sx},{sy+4} {sx-6},{sy+9} {sx-4},{sy+2} {sx-9},{sy-2} {sx-3},{sy-2}" fill="url(#gold)" stroke="#1b1420" stroke-width="2.2"/>')

    parts.append('</g>')
    return "".join(parts)


def build_bluto_atlas():
    W, H = 256, 256
    specs = []
    # 1. idle (4)
    for i, b in enumerate([0, -4, -1, 3]):
        specs.append((f"idle_{i}", dict(bob=b, l_arm=55, r_arm=30, club_angle=-30 + b * 2)))
    # 2. walk (4)
    for i, (ll, rl, b) in enumerate([(24, -22, -4), (6, -6, 2), (-22, 24, -4), (-6, 6, 2)]):
        specs.append((f"walk_{i}", dict(bob=b, lean=8, l_leg=ll, r_leg=rl, l_arm=50-ll, r_arm=20+ll, club_angle=-25)))
    # 3. club_swing (4)
    for i, (ra, ca, ln) in enumerate([(-110, -85, -10), (-45, -10, 6), (22, 75, 18), (15, 45, 10)]):
        specs.append((f"club_swing_{i}", dict(lean=ln, l_arm=110, r_arm=ra, club_angle=ca)))
    # 4. charge (4)
    for i, (ll, rl, b) in enumerate([(34, -30, -6), (10, -10, 2), (-30, 34, -6), (-10, 10, 2)]):
        specs.append((f"charge_{i}", dict(bob=b, lean=24, l_leg=ll, r_leg=rl, l_arm=-10, r_arm=10, club_angle=55)))
    # 5. throw (4)
    for i, (ra, tb, ln) in enumerate([(-105, True, -12), (-65, True, -4), (-10, False, 18), (20, False, 10)]):
        specs.append((f"throw_{i}", dict(lean=ln, l_arm=80, r_arm=ra, has_club=False, throw_barrel=tb)))
    # 6. hurt (3)
    for i, ln in enumerate([-16, -24, -12]):
        specs.append((f"hurt_{i}", dict(lean=ln, l_arm=-120, r_arm=-50, hurt=True)))
    # 7. stunned (4)
    for i, ln in enumerate([-8, 8, -6, 6]):
        specs.append((f"stunned_{i}", dict(bob=6, lean=ln, l_arm=85, r_arm=75, club_angle=110, stunned=True)))
    # 8. defeat (4)
    for i, (da, dy) in enumerate([(-25, 14), (-62, 34), (-86, 52), (-90, 56)]):
        specs.append((f"defeat_{i}", dict(defeat_angle=da, defeat_y=dy, l_arm=-130, r_arm=-40, has_club=False, hurt=True, stunned=True)))
    # 9. carry_olive (4)
    for i, (ll, rl, b) in enumerate([(30, -28, -5), (8, -8, 2), (-28, 30, -5), (-8, 8, 2)]):
        specs.append((f"carry_olive_{i}", dict(bob=b, lean=14, l_leg=ll, r_leg=rl, l_arm=40, r_arm=-105, has_club=False, carry_olive=True)))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda it: (it[0], render_svg_to_pil(draw_bluto(**it[1]), W, H)), specs))
    pack_atlas("bluto", frames)


# ===========================================================================
# NPCs ATLAS: OLIVE, WIMPY, SWEE'PEA, JEEP (uniform 160x180, foot Y=168)
# ===========================================================================
def draw_olive(pose="wait", f=0):
    bob = [-2, 0, 2, 0][f % 4]
    arm_y = -28 if pose == "call" else (-42 if pose == "joy" else 10)
    jump_y = (-14 if f % 2 == 1 else 0) if pose == "joy" else 0
    by = 168 + jump_y
    return (
        f'<g transform="translate(0,{bob})">'
        # Long slender black boots
        f'<path d="M68 {by-42} L64 {by-6} L84 {by-6} Q88 {by} 62 {by} L60 {by-42} Z" fill="url(#bootBlack)" {OUTLINE_THIN}/>'
        f'<path d="M84 {by-42} L82 {by-6} L104 {by-6} Q108 {by} 80 {by} L78 {by-42} Z" fill="url(#bootBlack)" {OUTLINE_THIN}/>'
        # Classic black skirt + red blouse with white collar
        f'<path d="M60 {by-84} L96 {by-84} L102 {by-36} L54 {by-36} Z" fill="url(#shirt)" {OUTLINE}/>'
        f'<path d="M64 {by-122} L92 {by-122} L96 {by-80} L60 {by-80} Z" fill="url(#oliveDress)" {OUTLINE}/>'
        f'<path d="M66 {by-122} L90 {by-122} L84 {by-112} L72 {by-112} Z" fill="url(#hatWhite)" stroke="#1b1420" stroke-width="2.2"/>'
        # Arms
        f'<path d="M64 {by-112} L{44} {by-104+arm_y}" stroke="#1b1420" stroke-width="11" stroke-linecap="round"/>'
        f'<path d="M64 {by-112} L{44} {by-104+arm_y}" stroke="url(#oliveDress)" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M92 {by-112} L{114} {by-104+arm_y}" stroke="#1b1420" stroke-width="11" stroke-linecap="round"/>'
        f'<path d="M92 {by-112} L{114} {by-104+arm_y}" stroke="url(#oliveDress)" stroke-width="6" stroke-linecap="round"/>'
        f'<circle cx="44" cy="{by-104+arm_y}" r="6" fill="url(#skin)" stroke="#1b1420" stroke-width="2.2"/>'
        f'<circle cx="114" cy="{by-104+arm_y}" r="6" fill="url(#skin)" stroke="#1b1420" stroke-width="2.2"/>'
        # Slender neck + head + iconic back bun
        f'<rect x="74" y="{by-134}" width="8" height="15" fill="url(#skin)" stroke="#1b1420" stroke-width="2.4"/>'
        f'<circle cx="58" cy="{by-146}" r="11" fill="#1b1420"/>'
        f'<ellipse cx="80" cy="{by-145}" rx="17" ry="18" fill="url(#skin)" {OUTLINE}/>'
        f'<path d="M63 {by-150} Q74 {by-167} 94 {by-156} Q82 {by-152} 63 {by-150} Z" fill="#1b1420"/>'
        f'<ellipse cx="96" cy="{by-144}" rx="7" ry="4.5" fill="url(#skin)" stroke="#1b1420" stroke-width="2.2"/>'
        f'<circle cx="87" cy="{by-149}" r="3.2" fill="#1b1420"/>'
        + (f'<ellipse cx="88" cy="{by-136}" rx="6" ry="5" fill="#9c1420" stroke="#1b1420" stroke-width="2"/>' if pose == "call"
           else f'<path d="M82 {by-136} Q88 {by-130} 95 {by-136}" fill="none" stroke="#1b1420" stroke-width="2.6" stroke-linecap="round"/>')
        + '</g>'
    )


def draw_wimpy(pose="ask", f=0):
    by = 168
    bob = [0, -3, 0, 2][f % 4]
    shift_x = (f * 8) if pose == "aside" else 0
    burger_svg = ""
    if pose == "eat":
        # Holding & chomping juicy burger
        burger_svg = (
            f'<g transform="translate({116+shift_x},{by-94+bob})">'
            f'<ellipse cx="0" cy="-6" rx="16" ry="9" fill="#f2a83b" stroke="#1b1420" stroke-width="2.5"/>'
            f'<rect x="-15" y="-3" width="30" height="6" rx="2" fill="#5c2810"/>'
            f'<rect x="-15" y="2" width="30" height="6" rx="3" fill="#e69a2e" stroke="#1b1420" stroke-width="2"/>'
            f'</g>'
        )
    return (
        f'<g transform="translate({shift_x},{bob})">'
        # Chubby legs & shoes
        f'<rect x="58" y="{by-34}" width="18" height="28" rx="6" fill="#4e5968" {OUTLINE_THIN}/>'
        f'<rect x="84" y="{by-34}" width="18" height="28" rx="6" fill="#4e5968" {OUTLINE_THIN}/>'
        f'<ellipse cx="70" cy="{by-4}" rx="15" ry="7" fill="url(#bootBlack)" {OUTLINE_THIN}/>'
        f'<ellipse cx="96" cy="{by-4}" rx="15" ry="7" fill="url(#bootBlack)" {OUTLINE_THIN}/>'
        # Round belly & blue jacket + red bow tie
        f'<ellipse cx="80" cy="{by-72}" rx="42" ry="44" fill="url(#wimpyCoat)" {OUTLINE}/>'
        f'<path d="M74 {by-112} L96 {by-112} L100 {by-36} L74 {by-36} Z" fill="#fff5e6" stroke="#1b1420" stroke-width="2.4"/>'
        f'<polygon points="84,{by-104} 96,{by-110} 96,{by-98}" fill="#d62828" stroke="#1b1420" stroke-width="2"/>'
        f'<polygon points="84,{by-104} 72,{by-110} 72,{by-98}" fill="#d62828" stroke="#1b1420" stroke-width="2"/>'
        # Head + big bulbous nose + bowler hat
        f'<circle cx="82" cy="{by-126}" r="24" fill="url(#skin)" {OUTLINE}/>'
        f'<ellipse cx="104" cy="{by-124}" rx="12" ry="9" fill="#f7a08b" {OUTLINE_THIN}/>'
        f'<path d="M84 {by-133} Q90 {by-136} 96 {by-133}" fill="none" stroke="#1b1420" stroke-width="3" stroke-linecap="round"/>'
        # Bowler hat
        f'<ellipse cx="80" cy="{by-146}" rx="28" ry="6" fill="#5e412f" {OUTLINE_THIN}/>'
        f'<path d="M62 {by-146} Q64 {by-168} 80 {by-168} Q96 {by-168} 98 {by-146} Z" fill="#7d5840" {OUTLINE_THIN}/>'
        # Outstretched hand
        f'<path d="M86 {by-84} L{118 if pose!="aside" else 108} {by-88}" stroke="#1b1420" stroke-width="18" stroke-linecap="round"/>'
        f'<path d="M86 {by-84} L{118 if pose!="aside" else 108} {by-88}" stroke="url(#wimpyCoat)" stroke-width="12" stroke-linecap="round"/>'
        f'<circle cx="{118 if pose!="aside" else 108}" cy="{by-88}" r="9" fill="url(#skin)" stroke="#1b1420" stroke-width="2.4"/>'
        f'</g>' + burger_svg
    )


def draw_sweepea(pose="crawl", f=0):
    by = 168
    wobble = [-3, 0, 3, 0][f % 4]
    if pose == "crawl":
        return (
            f'<g transform="translate(0,{wobble})">'
            f'<ellipse cx="74" cy="{by-24}" rx="28" ry="18" fill="#fff5e6" {OUTLINE}/>'
            f'<circle cx="56" cy="{by-6}" r="8" fill="url(#skin)" {OUTLINE_THIN}/>'
            f'<circle cx="96" cy="{by-6}" r="8" fill="url(#skin)" {OUTLINE_THIN}/>'
            f'<circle cx="104" cy="{by-38}" r="21" fill="url(#skin)" {OUTLINE}/>'
            f'<path d="M84 {by-46} Q104 {by-66} 122 {by-48} Z" fill="url(#hatWhite)" {OUTLINE_THIN}/>'
            f'<circle cx="111" cy="{by-40}" r="3.4" fill="#1b1420"/>'
            f'<path d="M106 {by-30} Q112 {by-25} 118 {by-30}" fill="none" stroke="#1b1420" stroke-width="2.6"/>'
            f'</g>'
        )
    # cry or laugh
    tear = f'<circle cx="102" cy="{by-42}" r="4" fill="#4fc3f7"/><circle cx="108" cy="{by-34}" r="3.5" fill="#4fc3f7"/>' if pose == "cry" else ""
    mouth = f'<ellipse cx="88" cy="{by-34}" rx="9" ry="7" fill="#b71c1c" stroke="#1b1420" stroke-width="2"/>' if pose == "cry" else f'<path d="M80 {by-36} Q88 {by-26} 98 {by-36}" fill="none" stroke="#1b1420" stroke-width="3" stroke-linecap="round"/>'
    return (
        f'<g transform="translate(0,{wobble})">'
        f'<ellipse cx="80" cy="{by-22}" rx="22" ry="20" fill="#fff5e6" {OUTLINE}/>'
        f'<circle cx="82" cy="{by-50}" r="22" fill="url(#skin)" {OUTLINE}/>'
        f'<path d="M61 {by-58} Q82 {by-78} 102 {by-58} Z" fill="url(#hatWhite)" {OUTLINE_THIN}/>'
        f'<circle cx="89" cy="{by-52}" r="3.4" fill="#1b1420"/>'
        + mouth + tear + '</g>'
    )


def draw_jeep(pose="appear", f=0):
    by = 168
    alpha = [0.45, 0.75, 1.0, 1.0][f % 4] if pose == "appear" else ([1.0, 0.75, 0.45, 0.2][f % 4] if pose == "vanish" else 1.0)
    jy = [-4, -22, -16, -2][f % 4] if pose == "jump" else [-2, 2, -2, 2][f % 4]
    return (
        f'<g opacity="{alpha:.2f}" transform="translate(0,{jy})">'
        # Magical sparkle ring
        f'<circle cx="80" cy="{by-42}" r="42" fill="url(#superGlow)"/>'
        # Fluffy yellow Jeep body + iconic tufted black-tipped tail
        f'<path d="M46 {by-42} Q22 {by-66} 34 {by-84}" fill="none" stroke="#f5c41d" stroke-width="10" stroke-linecap="round"/>'
        f'<circle cx="34" cy="{by-86}" r="8" fill="#1b1420"/>'
        f'<ellipse cx="78" cy="{by-34}" rx="28" ry="24" fill="url(#jeepYellow)" {OUTLINE}/>'
        # Little feet
        f'<ellipse cx="66" cy="{by-8}" rx="11" ry="6" fill="url(#jeepYellow)" {OUTLINE_THIN}/>'
        f'<ellipse cx="94" cy="{by-8}" rx="11" ry="6" fill="url(#jeepYellow)" {OUTLINE_THIN}/>'
        # Iconic big black-tipped nose + big round yellow head + ears
        f'<ellipse cx="86" cy="{by-64}" rx="22" ry="20" fill="url(#jeepYellow)" {OUTLINE}/>'
        f'<ellipse cx="66" cy="{by-78}" rx="9" ry="14" fill="url(#jeepYellow)" {OUTLINE_THIN}/>'
        f'<ellipse cx="114" cy="{by-60}" rx="14" ry="9" fill="url(#jeepYellow)" {OUTLINE_THIN}/>'
        f'<circle cx="126" cy="{by-62}" r="6.5" fill="#1b1420"/>'
        f'<circle cx="94" cy="{by-68}" r="4.2" fill="#1b1420"/>'
        f'<circle cx="95.5" cy="{by-69.5}" r="1.4" fill="#ffffff"/>'
        f'</g>'
    )


def build_npcs_atlas():
    W, H = 160, 180
    specs = []
    for pose_key, p in [("olive_cage_wait", "wait"), ("olive_call_help", "call"), ("olive_joy", "joy")]:
        for i in range(4):
            specs.append((f"{pose_key}_{i}", draw_olive(p, i)))
    for pose_key, p in [("wimpy_ask_burger", "ask"), ("wimpy_eat", "eat"), ("wimpy_step_aside", "aside")]:
        for i in range(4):
            specs.append((f"{pose_key}_{i}", draw_wimpy(p, i)))
    for pose_key, p in [("sweepea_crawl", "crawl"), ("sweepea_cry", "cry"), ("sweepea_laugh", "laugh")]:
        for i in range(4):
            specs.append((f"{pose_key}_{i}", draw_sweepea(p, i)))
    for pose_key, p in [("jeep_appear", "appear"), ("jeep_jump", "jump"), ("jeep_vanish", "vanish")]:
        for i in range(4):
            specs.append((f"{pose_key}_{i}", draw_jeep(p, i)))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda it: (it[0], render_svg_to_pil(it[1], W, H)), specs))
    pack_atlas("npcs", frames)


# ===========================================================================
# ENEMIES ATLAS: GOON, SEAGULL, RAT, MONKEY, ROBOT, WORKER GOON (180x180)
# ===========================================================================
def draw_goon(state="walk", f=0, worker=False):
    by = 168
    stride = [16, 0, -16, 0][f % 4] if state == "walk" else 0
    punch = [0, 34, 22, 0][f % 4] if state == "punch" else 0
    rot = [0, -18, -10][f % 3] if state == "hurt" else ([-25, -60, -88, -90][f % 4] if state == "defeat" else 0)
    dy = [0, 18, 36, 40][f % 4] if state == "defeat" else 0
    fur = "url(#goonFur)"
    helmet = (
        f'<path d="M62 {by-134} Q88 {by-164} 114 {by-134} L120 {by-130} L56 {by-130} Z" fill="url(#gold)" {OUTLINE}/>'
        if worker else ""
    )
    toolbox = (
        f'<rect x="{108+punch}" y="{by-78}" width="32" height="22" rx="4" fill="#d32f2f" {OUTLINE_THIN}/>'
        f'<path d="M{116+punch} {by-78} L{116+punch} {by-85} L{132+punch} {by-85} L{132+punch} {by-78}" fill="none" stroke="#1b1420" stroke-width="3"/>'
        if worker else ""
    )
    return (
        f'<g transform="translate(88,{by-40+dy}) rotate({rot}) translate(-88,{-(by-40)})">'
        # Big hairy legs
        f'<path d="M68 {by-56} L{62-stride} {by-6} L{82-stride} {by-6} L84 {by-56} Z" fill="{fur}" {OUTLINE}/>'
        f'<path d="M92 {by-56} L{96+stride} {by-6} L{116+stride} {by-6} L108 {by-56} Z" fill="{fur}" {OUTLINE}/>'
        # Shaggy hulking body (with overalls if construction worker)
        f'<ellipse cx="88" cy="{by-82}" rx="42" ry="44" fill="{fur}" {OUTLINE}/>'
        + (f'<path d="M56 {by-76} L120 {by-76} L114 {by-44} L62 {by-44} Z" fill="url(#pantsBlue)" {OUTLINE_THIN}/>' if worker else "") +
        # Iconic Goon head (bald dome + big bulbous nose + fierce brow)
        f'<ellipse cx="90" cy="{by-126}" rx="26" ry="24" fill="{fur}" {OUTLINE}/>'
        f'<ellipse cx="114" cy="{by-122}" rx="13" ry="9" fill="#f0b68a" {OUTLINE_THIN}/>'
        f'<circle cx="101" cy="{by-132}" r="4.5" fill="#fff59d" stroke="#1b1420" stroke-width="2.2"/>'
        f'<circle cx="102" cy="{by-132}" r="2.2" fill="#1b1420"/>'
        f'<path d="M90 {by-140} L112 {by-134}" stroke="#1b1420" stroke-width="4.5" stroke-linecap="round"/>'
        + helmet +
        # Big shaggy swinging arm
        f'<path d="M84 {by-92} L{124+punch} {by-84}" stroke="#1b1420" stroke-width="28" stroke-linecap="round"/>'
        f'<path d="M84 {by-92} L{124+punch} {by-84}" stroke="{fur}" stroke-width="20" stroke-linecap="round"/>'
        f'<circle cx="{124+punch}" cy="{by-84}" r="14" fill="{fur}" {OUTLINE}/>'
        + toolbox + '</g>'
    )


def draw_seagull(state="walk", f=0):
    wing_y = [-34, -8, 22, -6][f % 4]
    dive = 28 if state == "attack" else (140 if state == "defeat" else 0)
    return (
        f'<g transform="translate(90,94) rotate({dive}) translate(-90,-94)">'
        f'<path d="M82 90 Q46 {70+wing_y} 22 {84+wing_y} Q56 102 82 98 Z" fill="#cfd8dc" {OUTLINE}/>'
        f'<ellipse cx="92" cy="96" rx="34" ry="18" fill="url(#hatWhite)" {OUTLINE}/>'
        f'<circle cx="122" cy="88" r="14" fill="url(#hatWhite)" {OUTLINE}/>'
        f'<polygon points="134,84 156,90 134,95" fill="url(#gold)" {OUTLINE_THIN}/>'
        f'<circle cx="126" cy="84" r="3.4" fill="#1b1420"/>'
        f'<path d="M88 92 Q56 {60+wing_y} 28 {76+wing_y} Q62 106 94 100 Z" fill="url(#hatWhite)" {OUTLINE}/>'
        f'</g>'
    )


def draw_rat(state="walk", f=0):
    by = 168
    step = [-6, 0, 6, 0][f % 4]
    lunge = 14 if state == "attack" else 0
    rot = 160 if state == "defeat" else 0
    return (
        f'<g transform="translate({90+lunge},{by-26}) rotate({rot}) translate(-90,{-(by-26)})">'
        f'<path d="M52 {by-24} Q22 {by-42} 14 {by-18}" fill="none" stroke="#f09ca8" stroke-width="7" stroke-linecap="round"/>'
        f'<ellipse cx="86" cy="{by-24}" rx="36" ry="20" fill="url(#ratFur)" {OUTLINE}/>'
        f'<circle cx="104" cy="{by-42}" r="11" fill="#f09ca8" {OUTLINE_THIN}/>'
        f'<ellipse cx="124" cy="{by-24}" rx="18" ry="13" fill="url(#ratFur)" {OUTLINE}/>'
        f'<circle cx="141" cy="{by-24}" r="4.5" fill="#e91e63"/>'
        f'<circle cx="124" cy="{by-28}" r="3.5" fill="#ff1744"/>'
        f'<ellipse cx="{72+step}" cy="{by-5}" rx="10" ry="5" fill="#f09ca8" stroke="#1b1420" stroke-width="2.2"/>'
        f'<ellipse cx="{104-step}" cy="{by-5}" rx="10" ry="5" fill="#f09ca8" stroke="#1b1420" stroke-width="2.2"/>'
        f'</g>'
    )


def draw_monkey(state="walk", f=0):
    by = 168
    step = [12, 0, -12, 0][f % 4]
    arm_y = [-36, -18, 12, 0][f % 4] if state == "attack" else 8
    rot = -85 if state == "defeat" else 0
    coco = f'<circle cx="126" cy="{by-98+arm_y}" r="13" fill="#5d3a1a" {OUTLINE_THIN}/>' if (state == "attack" and f < 2) else ""
    return (
        f'<g transform="translate(88,{by-40}) rotate({rot}) translate(-88,{-(by-40)})">'
        f'<path d="M54 {by-52} Q18 {by-84} 38 {by-108}" fill="none" stroke="#78421b" stroke-width="9" stroke-linecap="round"/>'
        f'<ellipse cx="86" cy="{by-56}" rx="28" ry="30" fill="url(#monkeyFur)" {OUTLINE}/>'
        f'<ellipse cx="92" cy="{by-54}" rx="16" ry="20" fill="#f0c392"/>'
        f'<path d="M74 {by-30} L{68-step} {by-6}" stroke="#78421b" stroke-width="14" stroke-linecap="round"/>'
        f'<path d="M98 {by-30} L{104+step} {by-6}" stroke="#78421b" stroke-width="14" stroke-linecap="round"/>'
        f'<circle cx="90" cy="{by-98}" r="22" fill="url(#monkeyFur)" {OUTLINE}/>'
        f'<circle cx="68" cy="{by-98}" r="9" fill="#f0c392" {OUTLINE_THIN}/>'
        f'<ellipse cx="98" cy="{by-94}" rx="15" ry="13" fill="#f0c392"/>'
        f'<circle cx="96" cy="{by-100}" r="3.8" fill="#1b1420"/>'
        f'<path d="M90 {by-88} Q98 {by-82} 106 {by-88}" fill="none" stroke="#1b1420" stroke-width="2.6"/>'
        f'<path d="M92 {by-68} L124 {by-82+arm_y}" stroke="#1b1420" stroke-width="16" stroke-linecap="round"/>'
        f'<path d="M92 {by-68} L124 {by-82+arm_y}" stroke="url(#monkeyFur)" stroke-width="10" stroke-linecap="round"/>'
        + coco + '</g>'
    )


def draw_robot(state="walk", f=0):
    by = 168
    bob = [-3, 0, 3, 0][f % 4]
    zap = (f'<polygon points="124,{by-78} 156,{by-88} 142,{by-74} 166,{by-68} 130,{by-62}" fill="#ffeb3b" stroke="#ff6f00" stroke-width="2.5"/>'
           if state == "attack" and f % 2 == 1 else "")
    rot = -82 if state == "defeat" else 0
    return (
        f'<g transform="translate(88,{by-45+bob}) rotate({rot}) translate(-88,{-(by-45)})">'
        # Tank treads / wheels
        f'<rect x="52" y="{by-24}" width="72" height="22" rx="11" fill="#37474f" {OUTLINE}/>'
        f'<circle cx="66" cy="{by-13}" r="7" fill="#90a4ae"/><circle cx="88" cy="{by-13}" r="7" fill="#90a4ae"/><circle cx="110" cy="{by-13}" r="7" fill="#90a4ae"/>'
        # Metal box chassis + hazard stripes
        f'<rect x="56" y="{by-88}" width="64" height="64" rx="10" fill="url(#robotMetal)" {OUTLINE}/>'
        f'<rect x="64" y="{by-50}" width="48" height="14" rx="3" fill="#ffca28" stroke="#1b1420" stroke-width="2"/>'
        # Red glowing visor + antenna
        f'<rect x="64" y="{by-124}" width="48" height="36" rx="8" fill="url(#robotMetal)" {OUTLINE}/>'
        f'<rect x="76" y="{by-114}" width="32" height="14" rx="5" fill="#ff1744" stroke="#1b1420" stroke-width="2.4"/>'
        f'<line x1="88" y1="{by-124}" x2="88" y2="{by-144}" stroke="#1b1420" stroke-width="4"/>'
        f'<circle cx="88" cy="{by-146}" r="7" fill="#ff5252" stroke="#1b1420" stroke-width="2.5"/>'
        # Mechanical claw arm
        f'<path d="M116 {by-72} L138 {by-72}" stroke="#1b1420" stroke-width="12" stroke-linecap="round"/>'
        f'<path d="M138 {by-84} L150 {by-72} L138 {by-60}" fill="none" stroke="#1b1420" stroke-width="6" stroke-linecap="round"/>'
        + zap + '</g>'
    )


def build_enemies_atlas():
    W, H = 180, 180
    specs = []
    # Goon (4 anims)
    for st, cnt in [("walk", 4), ("punch", 4), ("hurt", 3), ("defeat", 4)]:
        for i in range(cnt):
            specs.append((f"goon_{st}_{i}", draw_goon(st, i, worker=False)))
    # World 1: Seagull & Rat
    for st, cnt in [("walk", 4), ("attack", 4), ("defeat", 3)]:
        for i in range(cnt):
            specs.append((f"seagull_{st}_{i}", draw_seagull(st, i)))
            specs.append((f"rat_{st}_{i}", draw_rat(st, i)))
    # World 2: Monkey
    for st, cnt in [("walk", 4), ("attack", 4), ("defeat", 3)]:
        for i in range(cnt):
            specs.append((f"monkey_{st}_{i}", draw_monkey(st, i)))
    # World 3: Conveyor Robot
    for st, cnt in [("walk", 4), ("attack", 4), ("defeat", 3)]:
        for i in range(cnt):
            specs.append((f"robot_{st}_{i}", draw_robot(st, i)))
    # World 4: Worker Goon
    for st, cnt in [("walk", 4), ("attack", 4), ("defeat", 3)]:
        st_m = "punch" if st == "attack" else st
        for i in range(cnt):
            specs.append((f"worker_goon_{st}_{i}", draw_goon(st_m, i, worker=True)))

    with ThreadPoolExecutor(max_workers=8) as ex:
        frames = dict(ex.map(lambda it: (it[0], render_svg_to_pil(it[1], W, H)), specs))
    pack_atlas("enemies", frames)


if __name__ == "__main__":
    build_popeye_atlas()
    build_bluto_atlas()
    build_npcs_atlas()
    build_enemies_atlas()
    print("All character atlases generated cleanly!")
