#!/usr/bin/env python3
"""
Builds all game SFX and looping BGM tracks as normalized, leading-silence-trimmed OGG Vorbis files.
Uses CC0 assets from wyzowl/sfx-kit first, and high-craft DSP synthesis for missing cartoon SFX & 6 looping BGM tracks.
Outputs www/assets/audio/audio_manifest.json with full source and license info for OYUN.md.
"""
import json
import math
import os
import subprocess
import tempfile
import wave
import numpy as np

SFX_KIT = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/30a94204-ce11-45ee-9a2b-58a36b129ed0/scratch/sfx-kit/sounds"
OUT_SFX = "/home/antigravity/Popeye2/www/assets/audio/sfx"
OUT_BGM = "/home/antigravity/Popeye2/www/assets/audio/bgm"
MANIFEST_PATH = "/home/antigravity/Popeye2/www/assets/audio/audio_manifest.json"
SR = 44100

os.makedirs(OUT_SFX, exist_ok=True)
os.makedirs(OUT_BGM, exist_ok=True)

manifest = []


def write_wav(path: str, samples: np.ndarray, sr: int = SR):
    samples = np.asarray(samples, dtype=np.float64)
    peak = np.max(np.abs(samples))
    if peak > 1e-6:
        samples = samples / peak * 0.92
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def convert_to_ogg(src_wav: str, dst_ogg: str, trim_silence: bool = True, is_bgm: bool = False):
    filters = []
    if trim_silence:
        # Remove leading silence cleanly (< -42dB)
        filters.append("silenceremove=start_periods=1:start_silence=0.005:start_threshold=-42dB")
    # Peak/loudness normalize cleanly without distorting transients
    if is_bgm:
        filters.append("dynaudnorm=f=150:g=15:p=0.82")
    else:
        filters.append("alimiter=limit=0.92:attack=2:release=40")
        filters.append("volume=0dB")

    # First pass to measure max volume for clean peak normalization on SFX
    af_chain = ",".join(filters)
    if not is_bgm:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = tmp.name
        try:
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", src_wav, "-af",
                 "silenceremove=start_periods=1:start_silence=0.004:start_threshold=-42dB",
                 "-ar", str(SR), "-ac", "1", tmp_path],
                check=True,
            )
            # Normalize via sox peak -1dB then encode OGG
            norm_path = tmp_path + ".norm.wav"
            subprocess.run(["sox", tmp_path, norm_path, "norm", "-1.0"], check=True)
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", norm_path,
                 "-c:a", "libvorbis", "-q:a", "5", dst_ogg],
                check=True,
            )
            if os.path.exists(norm_path):
                os.remove(norm_path)
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
    else:
        # BGM: keep exact seamless loop length, normalize peak to -2.0 dB
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = tmp.name
        try:
            subprocess.run(["sox", src_wav, tmp_path, "norm", "-2.0"], check=True)
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", tmp_path,
                 "-c:a", "libvorbis", "-q:a", "5", dst_ogg],
                check=True,
            )
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)


def copy_sfx_kit(out_name: str, rel_wav: str, desc: str):
    src = os.path.join(SFX_KIT, rel_wav)
    if not os.path.exists(src):
        raise FileNotFoundError(f"Missing sfx-kit file: {src}")
    dst = os.path.join(OUT_SFX, f"{out_name}.ogg")
    convert_to_ogg(src, dst, trim_silence=True, is_bgm=False)
    manifest.append({
        "file": f"assets/audio/sfx/{out_name}.ogg",
        "purpose": desc,
        "source": f"wyzowl/sfx-kit ({rel_wav})",
        "license": "CC0 1.0 Universal (Public Domain)",
    })


def synth_sfx(out_name: str, samples: np.ndarray, desc: str, trim: bool = True):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        write_wav(tmp_path, samples)
        dst = os.path.join(OUT_SFX, f"{out_name}.ogg")
        convert_to_ogg(tmp_path, dst, trim_silence=trim, is_bgm=False)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
    manifest.append({
        "file": f"assets/audio/sfx/{out_name}.ogg",
        "purpose": desc,
        "source": "Proje içi sentez (Python/NumPy DSP - özgün üretim)",
        "license": "CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık)",
    })


def synth_bgm(out_name: str, samples: np.ndarray, desc: str):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        write_wav(tmp_path, samples)
        dst = os.path.join(OUT_BGM, f"{out_name}.ogg")
        convert_to_ogg(tmp_path, dst, trim_silence=False, is_bgm=True)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
    manifest.append({
        "file": f"assets/audio/bgm/{out_name}.ogg",
        "purpose": desc,
        "source": "Proje içi sentez (Python/NumPy çok kanallı müzik - özgün üretim)",
        "license": "CC0 1.0 (Proje özgün üretimi, ticari kullanıma açık)",
    })


# ---------------------------------------------------------------------------
# 1. CC0 SFX from wyzowl/sfx-kit
# ---------------------------------------------------------------------------
SFX_KIT_MAP = [
    # Punch swings (4 variations for shuffle-bag)
    ("punch_1", "whooshes/whoosh-fast-hard.wav", "Yumruk savurma 1"),
    ("punch_2", "whooshes/whoosh-fast-medium.wav", "Yumruk savurma 2"),
    ("punch_3", "swishes-and-zips/swish-hard.wav", "Yumruk savurma 3"),
    ("punch_4", "swishes-and-zips/swish-medium.wav", "Yumruk savurma 4"),
    # Hit impacts (3 variations)
    ("hit_1", "impacts/impact-heavy-hard.wav", "Yumruk isabeti 1"),
    ("hit_2", "impacts/impact-medium-hard.wav", "Yumruk isabeti 2"),
    ("hit_3", "impacts/impact-deep-hard.wav", "Yumruk isabeti 3 (ağır/süper)"),
    # Hurt & knockdown
    ("hurt_1", "notifications/notification-failure-knock.wav", "Hasar alma 1"),
    ("hurt_2", "impacts/impact-deep-firm.wav", "Hasar alma 2"),
    ("knockdown", "impacts/impact-deep-soft.wav", "Yere düşme / serilme"),
    # Jump & land
    ("jump_1", "swishes-and-zips/zip-in-medium.wav", "Zıplama 1"),
    ("jump_2", "swishes-and-zips/zip-in-soft.wav", "Zıplama 2"),
    ("land_1", "impacts/impact-medium-soft.wav", "Yere iniş 1"),
    ("land_2", "impacts/impact-light-firm.wav", "Yere iniş 2"),
    # Footsteps: wood / dirt / metal (2 variations each)
    ("step_wood_1", "foley/foley-wood-touch.wav", "Ahşap ayak sesi 1"),
    ("step_wood_2", "impacts/impact-light-firm.wav", "Ahşap ayak sesi 2"),
    ("step_dirt_1", "foley/foley-fabric-touch.wav", "Toprak ayak sesi 1"),
    ("step_dirt_2", "impacts/impact-light-soft.wav", "Toprak ayak sesi 2"),
    ("step_metal_1", "impacts/impact-light-hard.wav", "Metal ayak sesi 1"),
    ("step_metal_2", "mechanical/mechanical-latch-light.wav", "Metal ayak sesi 2"),
    # Climb
    ("climb_1", "mechanical/mechanical-ratchet-light.wav", "Merdiven/halat tırmanma 1"),
    ("climb_2", "foley/foley-wood-slide.wav", "Merdiven/halat tırmanma 2"),
    # Muscle arm grow & shrink
    ("muscle_grow", "shape-changes/transform-inflate.wav", "Kas kolu büyümesi"),
    ("muscle_shrink", "shape-changes/transform-deflate.wav", "Kas kolu küçülmesi"),
    # Hamburger / Star / Key / Pickup
    ("burger", "pops/pop-medium-bubble.wav", "Hamburger toplama / yeme"),
    ("star", "shimmers/shimmer-short-sparkle.wav", "Yıldız / gizli alan ödülü"),
    # Bomb defuse & explosion
    ("bomb_defuse", "everyday-props/props-splash.wav", "Bomba fitili söndürme"),
    ("explosion", "cinematic-hits/cinematic-thunder-big.wav", "Bomba patlaması"),
    # Heart loss
    ("heart_loss", "notifications/notification-failure-deflate.wav", "Kalp (can) kaybı"),
    # Bonus counter tick
    ("bonus_tick", "data/data-tick.wav", "Bonus sayacı tik sesi"),
    # Cage open & level clear
    ("cage_open", "mechanical/mechanical-lock-heavy.wav", "Kafes kilidi açılması"),
    ("victory", "celebration/celebration-fireworks.wav", "Bölüm / kurtarma zaferi"),
    # Hazards & UI extras
    ("spring", "bounce-spin-zoom/move-spring.wav", "Yay zıplatma"),
    ("splash", "everyday-props/props-splash.wav", "Suya düşme sıçraması"),
    ("ui_click", "interface/click-button-firm.wav", "Arayüz buton tıklama"),
    ("wall_break", "cinematic-hits/cinematic-slam-big.wav", "Kırılabilir duvar yıkılması"),
    ("anvil_clang", "cinematic-hits/cinematic-metal-big.wav", "Örs / ağır metal düşüşü"),
    ("warning", "notifications/notification-alert-clear.wav", "Tehlike ön uyarı sinyali"),
    ("jeep_appear", "appear-and-vanish/appear-materialise.wav", "Jeep belirme parıltısı"),
]

for name, rel, desc in SFX_KIT_MAP:
    copy_sfx_kit(name, rel, desc)


# ---------------------------------------------------------------------------
# 2. Synthesized Specialized Cartoon SFX
# ---------------------------------------------------------------------------
def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def make_spinach_fanfare():
    """Heroic sailor hornpipe brass/accordion fanfare when eating spinach!"""
    # Classic jaunty nautical rising fanfare (original motif in C major)
    notes = [
        (60, 0.09), (64, 0.09), (67, 0.09), (72, 0.14),
        (71, 0.08), (72, 0.08), (76, 0.28),
    ]
    out = []
    for midi, dur in notes:
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        f = midi_to_hz(midi)
        # Bright brassy reed timbre (harmonics 1..6)
        sig = (
            0.50 * np.sin(2 * np.pi * f * t)
            + 0.30 * np.sin(2 * np.pi * 2 * f * t)
            + 0.18 * np.sin(2 * np.pi * 3 * f * t)
            + 0.10 * np.sin(2 * np.pi * 4 * f * t)
            + 0.05 * np.sin(2 * np.pi * 5 * f * t)
        )
        # Vibrato on final long note
        if dur > 0.2:
            vib = 1.0 + 0.012 * np.sin(2 * np.pi * 7.5 * t)
            phase = 2 * np.pi * f * np.cumsum(vib) / SR
            sig = 0.5 * np.sin(phase) + 0.3 * np.sin(2 * phase) + 0.18 * np.sin(3 * phase) + 0.1 * np.sin(4 * phase)
        env = np.minimum(1.0, t / 0.012) * np.exp(-t * (2.8 if dur < 0.2 else 2.0))
        out.append(sig * env)
    return np.concatenate(out)


def make_bomb_fuse():
    """Loopable sizzling spark fuse sound."""
    dur = 1.0
    n = int(SR * dur)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, n)
    # High-pass + random crackle pops
    hp = np.diff(noise, prepend=noise[0])
    hp = np.diff(hp, prepend=hp[0])
    t = np.linspace(0, dur, n, endpoint=False)
    mod = 0.65 + 0.35 * np.sin(2 * np.pi * 11.0 * t)
    # Random spark crackles
    crackles = np.zeros(n)
    for idx in rng.integers(0, n - 80, 28):
        crackles[idx:idx + 60] += rng.normal(0, 2.5, 60) * np.exp(-np.linspace(0, 5, 60))
    sig = hp * 0.28 * mod + crackles * 0.35
    # Smooth loop crossfade at ends
    fade = int(SR * 0.04)
    w = np.linspace(0, 1, fade)
    sig[:fade] = sig[:fade] * w + sig[-fade:] * (1 - w)
    return sig


def make_baby_laugh():
    """Playful cartoon Swee'Pea giggle (4 rising bubbly formant chirps)."""
    chirps = [(520, 680, 0.10), (580, 760, 0.10), (640, 860, 0.11), (700, 960, 0.14)]
    parts = []
    for f0, f1, dur in chirps:
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        freq = np.linspace(f0, f1, n) + 35 * np.sin(2 * np.pi * 24 * t)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        # Bright vowel formant blend
        sig = (
            0.55 * np.sin(phase)
            + 0.30 * np.sin(2 * phase)
            + 0.18 * np.sin(3 * phase)
        )
        env = np.sin(np.pi * t / dur) ** 0.7
        parts.append(sig * env)
        parts.append(np.zeros(int(SR * 0.035)))
    return np.concatenate(parts)


def make_baby_cry():
    """Cartoon Swee'Pea distress 'waah-waah!' alert."""
    parts = []
    for base in (660, 620):
        dur = 0.28
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        # Falling wail pitch with vibrato
        freq = base * (1.0 - 0.28 * (t / dur)) + 28 * np.sin(2 * np.pi * 14 * t)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sig = (
            0.45 * np.sin(phase)
            + 0.35 * np.sin(2 * phase)
            + 0.22 * np.sin(3 * phase)
            + 0.10 * np.sin(4 * phase)
        )
        env = np.minimum(1.0, t / 0.025) * np.minimum(1.0, (dur - t) / 0.05)
        parts.append(sig * env)
        parts.append(np.zeros(int(SR * 0.05)))
    return np.concatenate(parts)


def make_jeep_chirp():
    """Iconic playful 'Jeep-Jeep!' magical sparkle chirp."""
    parts = []
    for shift in (1.0, 1.15):
        dur = 0.14
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        freq = (880 * shift) + (680 * shift) * np.sin(np.pi * t / dur)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sig = 0.65 * np.sin(phase) + 0.28 * np.sin(2 * phase) + 0.12 * np.sin(3 * phase)
        env = np.sin(np.pi * t / dur)
        parts.append(sig * env)
        parts.append(np.zeros(int(SR * 0.04)))
    return np.concatenate(parts)


synth_sfx("spinach", make_spinach_fanfare(), "Ispanak yeme güç fanfarı")
synth_sfx("bomb_fuse", make_bomb_fuse(), "Bomba fitili cızırtı döngüsü", trim=False)
synth_sfx("baby_laugh", make_baby_laugh(), "Swee'Pea bebek gülmesi")
synth_sfx("baby_cry", make_baby_cry(), "Swee'Pea bebek ağlaması / yardım çağrısı")
synth_sfx("jeep_chirp", make_jeep_chirp(), "Jeep bonus 'Jeep-Jeep!' sesi")


# ---------------------------------------------------------------------------
# 3. Synthesized Catchy Multi-Track Looping BGM (6 tracks, seamless loops!)
# ---------------------------------------------------------------------------
def render_track(bpm, bars, melody_seq, bass_seq, chord_seq, drum_style="march", timbre="accordion"):
    beat_dur = 60.0 / bpm
    step_dur = beat_dur / 2.0  # eighth notes
    total_steps = bars * 8
    total_samples = int(round(total_steps * step_dur * SR))
    mix = np.zeros(total_samples, dtype=np.float64)

    def add_tone(start_step, length_steps, midi, vol, wave_type):
        if midi is None or midi <= 0:
            return
        i0 = int(round(start_step * step_dur * SR))
        dur = length_steps * step_dur
        n = min(int(round(dur * SR)), total_samples - i0)
        if n <= 10:
            return
        t = np.linspace(0, n / SR, n, endpoint=False)
        f = midi_to_hz(midi)
        if wave_type == "accordion":
            # Warm reed/brass sailor sound
            sig = (
                0.50 * np.sin(2 * np.pi * f * t)
                + 0.28 * np.sin(2 * np.pi * 2 * f * t)
                + 0.16 * np.sin(2 * np.pi * 3 * f * t)
                + 0.08 * np.sin(2 * np.pi * 4 * f * t)
            )
            env = np.minimum(1.0, t / 0.012) * np.minimum(1.0, (n / SR - t) / 0.025)
        elif wave_type == "marimba":
            sig = (
                0.70 * np.sin(2 * np.pi * f * t)
                + 0.22 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 16.0)
                + 0.08 * np.sin(2 * np.pi * 2 * f * t)
            )
            env = np.minimum(1.0, t / 0.004) * np.exp(-t * 6.5)
        elif wave_type == "synth":
            # Punchy retro factory square-saw hybrid
            p = (f * t) % 1.0
            sq = np.where(p < 0.35, 1.0, -1.0)
            tri = 2.0 * np.abs(2.0 * p - 1.0) - 1.0
            sig = 0.45 * sq + 0.55 * tri
            env = np.minimum(1.0, t / 0.008) * np.exp(-t * 3.5) * np.minimum(1.0, (n / SR - t) / 0.015)
        elif wave_type == "brass":
            sig = (
                0.42 * np.sin(2 * np.pi * f * t)
                + 0.32 * np.sin(2 * np.pi * 2 * f * t)
                + 0.20 * np.sin(2 * np.pi * 3 * f * t)
                + 0.14 * np.sin(2 * np.pi * 5 * f * t)
            )
            env = np.minimum(1.0, t / 0.018) * (0.75 + 0.25 * np.exp(-t * 5.0)) * np.minimum(1.0, (n / SR - t) / 0.02)
        elif wave_type == "bass":
            sig = 0.75 * np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
            env = np.minimum(1.0, t / 0.008) * np.exp(-t * 4.2)
        else:  # chord pad / staccato guitar-banjo
            sig = 0.65 * np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
            env = np.minimum(1.0, t / 0.006) * np.exp(-t * 8.0)
        mix[i0:i0 + n] += sig * env * vol

    # Melody
    for step, length, midi in melody_seq:
        add_tone(step, length, midi, 0.34, timbre)

    # Bass
    for step, length, midi in bass_seq:
        add_tone(step, length, midi, 0.30, "bass")

    # Chords
    for step, length, chord in chord_seq:
        for note in chord:
            add_tone(step, length, note, 0.11, "chord")

    # Percussion
    rng = np.random.default_rng(101)
    for s in range(total_steps):
        i0 = int(round(s * step_dur * SR))
        # Kick
        is_kick = (s % 4 == 0) if drum_style != "boss" else (s % 2 == 0)
        if is_kick:
            n = min(int(SR * 0.11), total_samples - i0)
            t = np.linspace(0, n / SR, n, endpoint=False)
            freq = 125.0 * np.exp(-t * 28.0) + 42.0
            ph = 2 * np.pi * np.cumsum(freq) / SR
            mix[i0:i0 + n] += 0.34 * np.sin(ph) * np.exp(-t * 22.0)
        # Snare / bongo / anvil clank
        is_snare = (s % 4 == 2) if drum_style != "jungle" else (s % 4 in (1, 3))
        if is_snare:
            n = min(int(SR * 0.08), total_samples - i0)
            t = np.linspace(0, n / SR, n, endpoint=False)
            if drum_style == "jungle":
                f = 240.0 if (s % 4 == 1) else 320.0
                mix[i0:i0 + n] += 0.24 * np.sin(2 * np.pi * f * t * np.exp(-t * 4)) * np.exp(-t * 24.0)
            else:
                nz = rng.normal(0, 1, n)
                mix[i0:i0 + n] += 0.18 * nz * np.exp(-t * 32.0)
        # Hi-hat
        if s % 2 == 1:
            n = min(int(SR * 0.035), total_samples - i0)
            t = np.linspace(0, n / SR, n, endpoint=False)
            nz = np.diff(rng.normal(0, 1, n), prepend=0)
            mix[i0:i0 + n] += 0.07 * nz * np.exp(-t * 60.0)

    # Tiny seamless edge crossfade (10ms) to guarantee zero-click loop
    xf = int(SR * 0.010)
    w = np.linspace(0, 1, xf)
    mix[:xf] = mix[:xf] * w + mix[-xf:] * (1 - w)
    return mix


# Track 1: Menu (Sailor Ragtime, C Major, 128 BPM, 8 bars = 64 steps)
menu_mel = [
    (0,1,72),(1,1,74),(2,1,76),(3,1,79),(4,2,76),(6,1,72),(7,1,74),
    (8,2,76),(10,1,79),(11,1,81),(12,2,79),(14,2,76),
    (16,1,77),(17,1,79),(18,1,81),(19,1,77),(20,2,76),(22,1,72),(23,1,74),
    (24,2,74),(26,1,76),(27,1,74),(28,4,79),
    (32,1,72),(33,1,76),(34,1,79),(35,1,84),(36,2,81),(38,1,79),(39,1,76),
    (40,2,77),(42,1,76),(43,1,74),(44,2,72),(46,2,67),
    (48,1,69),(49,1,72),(50,1,77),(51,1,76),(52,1,74),(53,1,72),(54,1,71),(55,1,74),
    (56,2,72),(58,2,76),(60,4,72),
]
menu_bass = [(i*4, 2, [48,43,48,43,53,48,50,43,48,43,53,48,53,43,48,43][i]) for i in range(16)]
menu_chords = [(i*4+2, 1, [[60,64,67],[60,64,67],[60,64,67],[60,64,67],[65,69,72],[60,64,67],[62,65,69],[59,62,67],
                           [60,64,67],[60,64,67],[65,69,72],[60,64,67],[65,69,72],[59,62,67],[60,64,67],[59,62,67]][i]) for i in range(16)]
synth_bgm("bgm_menu", render_track(128, 8, menu_mel, menu_bass, menu_chords, "march", "accordion"), "Ana menü denizci müziği (döngüsel)")

# Track 2: World 1 - Shipyard (Lively Hornpipe, G Major, 138 BPM, 8 bars)
w1_mel = [
    (0,1,67),(1,1,71),(2,1,74),(3,1,79),(4,1,78),(5,1,76),(6,1,74),(7,1,71),
    (8,1,72),(9,1,74),(10,1,76),(11,1,72),(12,2,74),(14,2,67),
    (16,1,69),(17,1,71),(18,1,72),(19,1,74),(20,1,76),(21,1,79),(22,1,78),(23,1,76),
    (24,2,74),(26,1,71),(27,1,69),(28,4,74),
    (32,1,79),(33,1,78),(34,1,79),(35,1,74),(36,1,76),(37,1,79),(38,1,76),(39,1,74),
    (40,1,72),(41,1,74),(42,1,76),(43,1,72),(44,2,71),(46,2,67),
    (48,1,72),(49,1,71),(50,1,69),(51,1,72),(52,1,74),(53,1,71),(54,1,69),(55,1,66),
    (56,2,67),(58,1,71),(59,1,74),(60,4,79),
]
w1_bass = [(i*4, 2, [43,38,48,43,45,48,50,38,43,40,48,43,48,50,43,38][i]) for i in range(16)]
w1_chords = [(i*4+2, 1, [[55,59,62],[55,59,62],[60,64,67],[55,59,62],[57,60,64],[60,64,67],[62,66,69],[62,66,69],
                         [55,59,62],[52,55,59],[60,64,67],[55,59,62],[60,64,67],[62,66,69],[55,59,62],[62,66,69]][i]) for i in range(16)]
synth_bgm("bgm_world1", render_track(138, 8, w1_mel, w1_bass, w1_chords, "march", "accordion"), "Dünya 1 Tersane döngüsel müziği")

# Track 3: World 2 - Jungle (Bouncy Marimba Adventure, D Dorian, 132 BPM, 8 bars)
w2_mel = [
    (0,1,62),(1,1,65),(2,1,69),(3,1,72),(4,2,74),(6,1,72),(7,1,69),
    (8,1,67),(9,1,69),(10,1,72),(11,1,69),(12,2,65),(14,2,62),
    (16,1,62),(17,1,69),(18,1,74),(19,1,76),(20,2,74),(22,1,72),(23,1,69),
    (24,2,72),(26,1,69),(27,1,67),(28,4,69),
    (32,1,74),(33,1,76),(34,1,77),(35,1,74),(36,1,72),(37,1,74),(38,1,72),(39,1,69),
    (40,1,67),(41,1,69),(42,1,72),(43,1,67),(44,2,65),(46,2,64),
    (48,1,62),(49,1,65),(50,1,69),(51,1,67),(52,1,65),(53,1,64),(54,1,62),(55,1,60),
    (56,2,62),(58,2,69),(60,4,62),
]
w2_bass = [(i*4, 2, [38,45,43,38,38,45,48,45,38,48,43,41,38,43,38,45][i]) for i in range(16)]
w2_chords = [(i*4+2, 1, [[50,53,57],[50,53,57],[55,58,62],[50,53,57],[50,53,57],[50,53,57],[48,52,55],[57,60,64],
                         [50,53,57],[48,52,55],[55,58,62],[53,57,60],[50,53,57],[48,52,55],[50,53,57],[57,60,64]][i]) for i in range(16)]
synth_bgm("bgm_world2", render_track(132, 8, w2_mel, w2_bass, w2_chords, "jungle", "marimba"), "Dünya 2 Orman döngüsel müziği")

# Track 4: World 3 - Spinach Factory (Funky Industrial Synth, E Minor, 142 BPM, 8 bars)
w3_mel = [
    (0,1,64),(1,1,67),(2,1,71),(3,1,74),(4,1,76),(5,1,74),(6,1,71),(7,1,67),
    (8,2,69),(10,1,71),(11,1,69),(12,2,67),(14,2,64),
    (16,1,64),(17,1,64),(18,1,71),(19,1,72),(20,1,74),(21,1,72),(22,1,71),(23,1,69),
    (24,2,71),(26,1,69),(27,1,67),(28,4,71),
    (32,1,76),(33,1,74),(34,1,76),(35,1,79),(36,2,76),(38,1,74),(39,1,71),
    (40,1,72),(41,1,71),(42,1,69),(43,1,67),(44,2,69),(46,2,71),
    (48,1,64),(49,1,67),(50,1,71),(51,1,69),(52,1,67),(53,1,66),(54,1,64),(55,1,62),
    (56,2,64),(58,2,71),(60,4,64),
]
w3_bass = [(i*4, 2, [40,47,45,40,40,48,47,43,40,43,48,45,40,47,40,47][i]) for i in range(16)]
w3_chords = [(i*4+2, 1, [[52,55,59],[52,55,59],[57,60,64],[52,55,59],[52,55,59],[48,52,55],[59,62,66],[55,59,62],
                         [52,55,59],[55,59,62],[48,52,55],[57,60,64],[52,55,59],[59,62,66],[52,55,59],[59,62,66]][i]) for i in range(16)]
synth_bgm("bgm_world3", render_track(142, 8, w3_mel, w3_bass, w3_chords, "march", "synth"), "Dünya 3 Ispanak Fabrikası döngüsel müziği")

# Track 5: World 4 - Construction Site (Bold Brass Swing, F Major, 140 BPM, 8 bars)
w4_mel = [
    (0,2,65),(2,1,69),(3,1,72),(4,2,74),(6,1,72),(7,1,69),
    (8,1,70),(9,1,72),(10,1,74),(11,1,70),(12,2,69),(14,2,65),
    (16,1,67),(17,1,69),(18,1,70),(19,1,72),(20,2,74),(22,1,76),(23,1,77),
    (24,2,72),(26,1,70),(27,1,69),(28,4,72),
    (32,1,77),(33,1,76),(34,1,77),(35,1,74),(36,2,72),(38,1,69),(39,1,70),
    (40,1,74),(41,1,72),(42,1,70),(43,1,69),(44,2,67),(46,2,72),
    (48,1,65),(49,1,69),(50,1,72),(51,1,74),(52,1,72),(53,1,70),(54,1,69),(55,1,67),
    (56,2,65),(58,2,72),(60,4,65),
]
w4_bass = [(i*4, 2, [41,48,46,41,43,46,48,41,41,46,46,43,41,48,41,48][i]) for i in range(16)]
w4_chords = [(i*4+2, 1, [[53,57,60],[53,57,60],[58,62,65],[53,57,60],[55,58,62],[58,62,65],[60,64,67],[53,57,60],
                         [53,57,60],[58,62,65],[58,62,65],[55,58,62],[53,57,60],[60,64,67],[53,57,60],[60,64,67]][i]) for i in range(16)]
synth_bgm("bgm_world4", render_track(140, 8, w4_mel, w4_bass, w4_chords, "march", "brass"), "Dünya 4 İnşaat Alanı döngüsel müziği")

# Track 6: Boss Showdown (Fast Dramatic Brass & Bass Chase, A Minor, 160 BPM, 8 bars)
boss_mel = [
    (0,1,69),(1,1,72),(2,1,76),(3,1,75),(4,1,76),(5,1,72),(6,1,69),(7,1,68),
    (8,1,69),(9,1,72),(10,1,76),(11,1,79),(12,2,81),(14,2,76),
    (16,1,77),(17,1,76),(18,1,74),(19,1,72),(20,1,74),(21,1,72),(22,1,71),(23,1,69),
    (24,2,68),(26,1,71),(27,1,76),(28,4,76),
    (32,1,81),(33,1,79),(34,1,77),(35,1,76),(36,1,77),(37,1,76),(38,1,74),(39,1,72),
    (40,1,74),(41,1,72),(42,1,71),(43,1,69),(44,2,71),(46,2,76),
    (48,1,69),(49,1,71),(50,1,72),(51,1,74),(52,1,76),(53,1,77),(54,1,79),(55,1,80),
    (56,2,81),(58,2,76),(60,4,69),
]
boss_bass = [(i*2, 1, [45,45,45,44,45,45,48,47,41,41,43,43,40,40,40,44,
                       45,45,43,43,41,41,40,40,45,47,48,50,52,52,45,40][i]) for i in range(32)]
boss_chords = [(i*4+2, 1, [[57,60,64],[57,60,64],[57,60,64],[57,60,64],[53,57,60],[55,59,62],[52,56,59],[52,56,59],
                           [57,60,64],[55,59,62],[53,57,60],[52,56,59],[57,60,64],[52,56,59],[57,60,64],[52,56,59]][i]) for i in range(16)]
synth_bgm("bgm_boss", render_track(160, 8, boss_mel, boss_bass, boss_chords, "boss", "brass"), "Boss (Bluto) dövüşü döngüsel müziği")

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"Built {len(manifest)} OGG audio files cleanly -> {MANIFEST_PATH}")
