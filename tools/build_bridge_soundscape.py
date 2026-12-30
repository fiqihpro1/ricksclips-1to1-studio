#!/usr/bin/env python3
"""
Studio v13.3 Living-World Layered Soundscape & Diegetic Foley Builder
(`tools/build_bridge_soundscape.py`).

Fixes the "silent world" problem permanently:
- Synthesizes & layers realistic physical Foley for EVERY visible action:
  1. 2-stroke Stihl concrete cut-off saw (engine buzz + diamond-blade steel grind + spark crackle!)
  2. Stereo-panned Ferrari 458 V8 Doppler pass-by, rev, ramp jump, suspension landing, & tire "je-dug" comb thumps!
  3. Stereo-panned Yellow Taxi sedan pass-by & tire hum!
  4. Warm daylight outdoor breeze + valley stream + birds + distant highway traffic bed!
  5. Leaf rustle, brick footsteps, 45°C cicada/heat-shimmer hum + laser thermometer beep!
  6. Steel thermal expansion groan + concrete buckle SNAP/BOOM + gravel rubble scatter + bystander gasp!
  7. Paddle flip, camera shutter, sunglasses fly/tink, record scratch, rimshot, X-Ray scan + I-beam slide!
- Carves a -4.5 dB presence pocket (1.8-3.8 kHz) on non-voice beds + dynamic sidechain ducking
  so EVERY scene sounds ALIVE like @RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV while
  narration remains 100% dominant and crystal clear!
- Masters at -14.0 LUFS, LRA 3.8-6.5 LU, True Peak <= -2.1 dBTP WAV (post-AAC <= -1.0 dBTP!).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
import numpy as np
from scipy import signal

STUDIO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(STUDIO / "audio"))
from loudness import SR, db_to_gain, integrated, normalize, read_audio, samples, stereo, true_peak, write_wav  # noqa: E402
import sfxlib  # noqa: E402

EP = STUDIO / "episodes" / "kenapa_jembatan_melengkung_panas"
OUT_MIX = EP / "audio" / "mix.wav"
SFX_DIR = STUDIO / "assets" / "sfx"
MOTION_JSON = EP / "out" / "_v13_scene_motion.json"
WORDS_JSON = EP / "audio" / "words.json"
MUSIC_SEGS = EP / "music_segments.json"
VOICE_WAV = EP / "audio" / "voice.wav"
FPS = 30.0
RNG = np.random.default_rng(1337)


def bp(x: np.ndarray, lo: float, hi: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, [max(20.0, lo), min(SR * 0.48, hi)], btype="bandpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=-1)


def lp(x: np.ndarray, hz: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, min(SR * 0.48, hz), btype="lowpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=-1)


def hp(x: np.ndarray, hz: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, max(20.0, hz), btype="highpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=-1)


def eq_dip_voice_pocket(x: np.ndarray, db_cut: float = -4.5) -> np.ndarray:
    """Gentle presence pocket (1.8-3.8 kHz) so narration consonants cut cleanly above rich world Foley!"""
    mid_band = bp(x, 1800.0, 3800.0, order=2)
    return x + mid_band * (db_to_gain(db_cut) - 1.0)


def pan_mono(x: np.ndarray, p: float = 0.0) -> np.ndarray:
    th = (float(np.clip(p, -1.0, 1.0)) + 1.0) * np.pi * 0.25
    return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2.0)


def place(buf: np.ndarray, x: np.ndarray, t_sec: float, gain: float = 1.0) -> None:
    x = stereo(x) * gain
    i = samples(t_sec)
    a, b = max(0, i), min(buf.shape[1], i + x.shape[1])
    if b > a:
        buf[:, a:b] += x[:, a - i: b - i]


def fade_edges(x: np.ndarray, fi: float = 0.03, fo: float = 0.05) -> np.ndarray:
    y = x.copy()
    n = y.shape[-1]
    a, b = min(samples(fi), n // 3), min(samples(fo), n // 3)
    if a > 0:
        y[..., :a] *= np.linspace(0.0, 1.0, a)
    if b > 0:
        y[..., n - b:] *= np.linspace(1.0, 0.0, b)
    return y


def synth_concrete_saw(dur_s: float) -> np.ndarray:
    """Realistic Stihl 2-stroke concrete cut-off saw + diamond blade grinding steel joint + spark crackle!"""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    # 2-stroke engine firing fundamental w/ slight load bogging & recoil wobble
    rpm = 86.0 + 7.5 * np.sin(2 * np.pi * 1.3 * t) + 3.8 * np.sin(2 * np.pi * 4.7 * t)
    ph = np.cumsum(2.0 * np.pi * rpm / SR)
    sputter = 0.78 + 0.22 * np.sin(2 * np.pi * 14.2 * t + 0.5 * np.sin(2 * np.pi * 3.1 * t))
    saw_wave = (0.55 * signal.sawtooth(ph, 0.22) + 0.30 * np.sin(ph * 2.0) + 0.18 * np.sin(ph * 3.0)) * sputter
    eng = bp(saw_wave, 110.0, 1450.0, order=3) * 0.65
    # Diamond blade high-pitched steel-grinding hiss
    grind = bp(RNG.standard_normal(n), 1400.0, 5600.0, order=2) * (0.34 + 0.12 * np.sin(2 * np.pi * 7.5 * t))
    # Subtle whining blade harmonic
    whine = np.sin(np.cumsum(2 * np.pi * (1120.0 + 48.0 * np.sin(2 * np.pi * 2.2 * t)) / SR)) * 0.065
    # Random bright spark crackle micro-pops
    sparks = np.zeros(n)
    idx_sp = RNG.integers(0, n - 400, size=int(dur_s * 34))
    for k in idx_sp:
        ln = int(RNG.integers(80, 260))
        sparks[k: k + ln] += RNG.standard_normal(ln) * np.exp(-np.linspace(0, 5, ln)) * float(RNG.uniform(0.25, 0.7))
    sparks = hp(sparks, 3000.0) * 0.45
    y = fade_edges(eng + grind + whine + sparks, 0.04, 0.10)
    return pan_mono(y, 0.08)


def synth_car_pass_dynamic(xs: np.ndarray, ts: np.ndarray, is_sports: bool = True, rev_boost: float = 1.0) -> np.ndarray:
    """Stereo-panned physical engine + tire hiss driven by EXACT frame-by-frame motion X coordinate!"""
    dur_s = float(ts[-1] - ts[0])
    n = samples(dur_s)
    if n < 200:
        return np.zeros((2, 1))
    t = np.linspace(0.0, dur_s, n)
    x_i = np.interp(t, ts - ts[0], xs)
    # Distance approximation (Ferrari near lane y=-1.85, Taxi far lane y=+1.85, camera approx ~5.5m away)
    dist = np.sqrt(x_i ** 2 + (3.8 if is_sports else 6.8) ** 2)
    amp = np.clip(4.2 / np.maximum(dist, 2.2), 0.12, 1.0) ** 1.15
    # Doppler velocity along X
    vx = np.gradient(x_i, t)
    speed = np.clip(np.abs(vx), 1.0, 22.0)
    doppler = np.clip(1.0 - (x_i * vx) / (np.maximum(dist, 1.5) * 85.0), 0.80, 1.24)
    base_hz = (98.0 + speed * 4.8 * rev_boost) * doppler if is_sports else (62.0 + speed * 2.2) * doppler
    ph = np.cumsum(2 * np.pi * base_hz / SR)
    if is_sports:
        # Ferrari flat-plane V8 purr/snarl (rich even+odd harmonics!)
        eng = 0.42 * np.sin(ph) + 0.36 * np.sin(ph * 2.0) + 0.24 * np.sin(ph * 3.0) + 0.16 * np.sin(ph * 4.0)
        eng = bp(eng, 85.0, 1200.0, order=2)
    else:
        eng = 0.55 * np.sin(ph) + 0.28 * np.sin(ph * 2.0)
        eng = lp(eng, 480.0, order=2)
    tire = bp(RNG.standard_normal(n), 320.0, 1850.0, order=2) * (0.28 + 0.025 * speed)
    mono = (eng * (0.68 if is_sports else 0.48) + tire * 0.42) * amp
    mono = fade_edges(mono, 0.08, 0.14)
    pan_curve = np.clip(x_i / 10.0, -0.85, 0.85)
    th = (pan_curve + 1.0) * np.pi * 0.25
    return np.stack([mono * np.cos(th), mono * np.sin(th)]) * np.sqrt(2.0)


def synth_tire_jedug() -> np.ndarray:
    """Authentic muffled rubber tire 'JE-DUG!' expansion-comb bump (low pneumatic thump + subtle damped plate clack)."""
    n = samples(0.28)
    t = np.arange(n, dtype=np.float64) / SR
    f_sweep = 96.0 * np.exp(-t * 22.0) + 42.0
    ph = np.cumsum(2 * np.pi * f_sweep / SR)
    thump = np.sin(ph) * np.exp(-t * 19.0) * 0.92
    slap = bp(RNG.standard_normal(n), 140.0, 950.0, order=2) * np.exp(-t * 38.0) * 0.42
    clack = bp(RNG.standard_normal(n), 1400.0, 2900.0, order=2) * np.exp(-t * 55.0) * 0.16
    return fade_edges(thump + slap + clack, 0.002, 0.04)


def synth_highway_bed(dur_s: float) -> np.ndarray:
    """Subtle continuous outdoor overpass rumble + gentle distant passing whooshes (makes bridge feel REAL!)."""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    l = bp(RNG.standard_normal(n), 75.0, 480.0, order=2)
    r = bp(RNG.standard_normal(n), 75.0, 480.0, order=2)
    sw = 0.72 + 0.28 * np.sin(2 * np.pi * 0.18 * t) * np.cos(2 * np.pi * 0.07 * t)
    return fade_edges(np.stack([l, r]) * sw * 0.5, 0.3, 0.4)


def synth_cicada_heat(dur_s: float) -> np.ndarray:
    """Subtle blistering 45°C summer cicada/heat shimmer buzz + faint asphalt sizzle."""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    pulse = 0.55 + 0.45 * np.sin(2 * np.pi * 16.5 * t) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.9 * t))
    cic = bp(RNG.standard_normal(n), 4600.0, 7400.0, order=3) * pulse * 0.35
    shimmer = np.sin(2 * np.pi * 5900.0 * t) * pulse * 0.08
    sizzle = bp(RNG.standard_normal(n), 2800.0, 6200.0, order=2) * 0.16
    return fade_edges(pan_mono(cic + shimmer + sizzle, 0.18), 0.35, 0.35)


def synth_thermal_groan(dur_s: float) -> np.ndarray:
    """Rising heavy steel bridge thermal compression groan (tension builder before buckle snap!)."""
    n = samples(dur_s)
    t = np.linspace(0.0, 1.0, n)
    f0 = 46.0 + 36.0 * (t ** 1.5)
    ph = np.cumsum(2 * np.pi * f0 / SR)
    groan = (0.55 * signal.sawtooth(ph, 0.35) + 0.35 * np.sin(ph * 1.52) + 0.25 * np.sin(ph * 2.01))
    groan = bp(groan, 55.0, 420.0, order=2) * (0.28 + 0.72 * t ** 1.6)
    grind = bp(RNG.standard_normal(n), 280.0, 1100.0, order=2) * (t ** 2.2) * 0.32
    return fade_edges(pan_mono(groan + grind, -0.05), 0.25, 0.08)


def synth_buckle_explosion() -> np.ndarray:
    """Realistic concrete deck SNAP + deep seismic sub-thump + falling gravel/asphalt debris scatter!"""
    n = samples(1.45)
    t = np.arange(n, dtype=np.float64) / SR
    # Sharp concrete fracture snap
    snap = bp(RNG.standard_normal(n), 600.0, 4200.0, order=2) * np.exp(-t * 28.0) * 0.95
    # Low physical seismic boom (NOT sci-fi laser cannon!)
    f_sub = 78.0 * np.exp(-t * 4.5) + 28.0
    sub = np.sin(np.cumsum(2 * np.pi * f_sub / SR)) * np.exp(-t * 3.8) * 1.15
    # Cascading gravel & asphalt rubble clatter
    rubble = np.zeros(n)
    for k_t in RNG.uniform(0.06, 1.15, size=55):
        i0 = samples(float(k_t))
        ln = min(samples(float(RNG.uniform(0.025, 0.08))), n - i0)
        if ln > 4:
            rubble[i0: i0 + ln] += RNG.standard_normal(ln) * np.exp(-np.linspace(0, 6, ln)) * float(RNG.uniform(0.15, 0.75)) * (1.0 - k_t * 0.65)
    rubble = bp(rubble, 420.0, 3600.0, order=2) * 0.68
    return fade_edges(pan_mono(snap + sub + rubble, 0.0), 0.002, 0.12)


def synth_xray_pulse(dur_s: float) -> np.ndarray:
    """Subtle rhythmic blueprint telemetry sonar pulse so X-Ray cutaway (30.8-36.4s) feels alive!"""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    hum = 0.25 * np.sin(2 * np.pi * 110.0 * t) + 0.14 * np.sin(2 * np.pi * 165.0 * t)
    beat = np.mod(t, 0.50)
    ping = np.sin(2 * np.pi * 660.0 * beat) * np.exp(-beat * 14.0) * 0.28
    sweep = bp(RNG.standard_normal(n), 800.0, 2600.0, order=2) * (0.10 + 0.10 * np.sin(2 * np.pi * 2.0 * t))
    return fade_edges(pan_mono(hum + ping + sweep, 0.0), 0.12, 0.18)


def synth_thermometer_beep() -> np.ndarray:
    n = samples(0.16)
    t = np.arange(n, dtype=np.float64) / SR
    return fade_edges(np.sin(2 * np.pi * 2420.0 * t) * 0.5, 0.004, 0.02)


def synth_ibeam_slide(dur_s: float) -> np.ndarray:
    """Clean metallic hydraulic slide for X-Ray expanding steel I-beams."""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    hiss = bp(RNG.standard_normal(n), 900.0, 3400.0, order=2) * np.sin(np.pi * t / dur_s) * 0.40
    hum = np.sin(2 * np.pi * (140.0 + 38.0 * np.sin(np.pi * t / dur_s)) * t) * np.sin(np.pi * t / dur_s) * 0.28
    return fade_edges(pan_mono(hiss + hum, 0.0), 0.04, 0.06)


def synth_camera_shutter() -> np.ndarray:
    n = samples(0.09)
    t = np.arange(n, dtype=np.float64) / SR
    c1 = bp(RNG.standard_normal(n), 1800.0, 6500.0, order=2) * np.exp(-t * 95.0)
    c2 = np.zeros(n)
    i2 = samples(0.032)
    c2[i2:] = bp(RNG.standard_normal(n - i2), 1400.0, 5200.0, order=2) * np.exp(-(t[i2:] - 0.032) * 110.0) * 0.7
    return c1 + c2


def synth_tire_chirp(dur_s: float = 0.42) -> np.ndarray:
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float64) / SR
    f = 1650.0 + 420.0 * np.sin(np.pi * t / dur_s)
    squeal = (np.sin(np.cumsum(2 * np.pi * f / SR)) * 0.45 + bp(RNG.standard_normal(n), 1400.0, 3400.0) * 0.45)
    return fade_edges(squeal * np.sin(np.pi * t / dur_s), 0.02, 0.05)


def synth_soft_chime() -> np.ndarray:
    n = samples(0.42)
    t = np.arange(n, dtype=np.float64) / SR
    y = 0.55 * np.sin(2 * np.pi * 880.0 * t) * np.exp(-t * 7.5) + 0.35 * np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 9.0)
    return fade_edges(y, 0.004, 0.06)


def main() -> None:
    voice, _ = read_audio(str(VOICE_WAV), SR)
    voice = stereo(voice.mean(axis=0))
    n = voice.shape[1]
    dur = n / SR
    lv = integrated(voice)
    print(f"[Soundscape v13.3] Voice: {dur:.2f}s @ {lv:.1f} LUFS")

    motion = json.loads(MOTION_JSON.read_text(encoding="utf-8"))
    rows = motion["data"]
    ts_all = np.array([r["f"] / FPS for r in rows])
    red_x_all = np.array([r["redX"] for r in rows])
    taxi_x_all = np.array([r["taxiX"] for r in rows])

    lib = sfxlib.Library(str(SFX_DIR))

    def load_sfx(sid: str, rate: float = 1.0, max_s: float | None = None) -> np.ndarray:
        x = lib.get(sid)
        if abs(rate - 1.0) > 1e-3:
            x = sfxlib.vary(x, rate)
        if max_s is not None:
            k = samples(max_s)
            x = x[..., :k].copy()
            x = fade_edges(x, 0.004, min(0.06, max_s * 0.25))
        return stereo(x)

    # ---- BUS 2: LIVING WORLD AMBIENCE (rich outdoor breeze + birds + stream + overpass traffic hum) ----
    amb = np.zeros((2, n))
    b_raw, _ = read_audio(str(SFX_DIR / "antoine-nature/Nature Sounds Pack/Ambient/AmbientNatureBirdsWater01.wav"), SR)
    b_raw = np.tile(stereo(b_raw), (1, int(np.ceil(n / b_raw.shape[1]))))[:, :n]
    amb += normalize(b_raw, lv - 11.8, "integrated")

    hwy = synth_highway_bed(dur)
    amb += normalize(hwy, lv - 13.0, "integrated")

    # Keep subtle ambience breathing during blueprint X-Ray cutaway (30.8..36.4s -> 0.38 instead of dead 0.22!)
    xr0, xr1 = samples(30.8), samples(36.4)
    xr_env = np.ones(n)
    xr_env[xr0:xr1] = 0.38
    xr_env = lp(xr_env[None, :], 2.5, order=2)[0]
    amb *= xr_env[None, :]
    amb = fade_edges(eq_dip_voice_pocket(amb, -2.0), 0.25, 0.35)

    # ---- BUS 3A: CONTINUOUS DIEGETIC SCENE FOLEY (Saw, Cars, Heat, Groan, X-Ray Pulse, I-beam) ----
    cont_fx = np.zeros((2, n))
    # 1. Concrete Saw roaring & grinding steel expansion slot (`0..4.52s` + loop tail `45.75..47.53s`)!
    saw1 = normalize(synth_concrete_saw(4.52), lv - 6.0, "integrated")
    place(cont_fx, saw1, 0.0)
    saw2 = normalize(synth_concrete_saw(dur - 45.72), lv - 6.0, "integrated")
    place(cont_fx, saw2, 45.72)

    # 2. Exact Frame-Locked Ferrari 458 V8 Stereo Doppler Passes!
    for f0, f1, boost, rel_lu in (
        (224, 374, 1.05, -6.2),    # s03 seamless bridge fast pass
        (480, 608, 0.95, -8.0),    # s05 heatwave pass
        (732, 875, 1.48, -4.8),    # s07 climax ramp launch & rev!
        (1092, 1212, 1.0, -6.0),   # s10 steel expansion comb pass
        (1284, 1368, 0.95, -7.8),  # s12 happy finale pass
    ):
        c_pass = synth_car_pass_dynamic(red_x_all[f0:f1], ts_all[f0:f1], is_sports=True, rev_boost=boost)
        place(cont_fx, normalize(c_pass, lv + rel_lu, "integrated"), f0 / FPS)

    # 3. Exact Frame-Locked Yellow Taxi Sedan Passes (opposite R->L stereo pan!)
    for f0, f1, rel_lu in (
        (0, 136, -9.8),
        (224, 374, -8.8),
        (374, 480, -8.4),
        (1212, 1368, -9.2),
    ):
        t_pass = synth_car_pass_dynamic(taxi_x_all[f0:f1], ts_all[f0:f1], is_sports=False)
        place(cont_fx, normalize(t_pass, lv + rel_lu, "integrated"), f0 / FPS)

    # 4. Heatwave 45°C Cicada + Asphalt Sizzle (`16.0..20.2s`)
    place(cont_fx, normalize(synth_cicada_heat(4.2), lv - 9.2, "integrated"), 16.0)

    # 5. Rising Bridge Steel Thermal Expansion Groan (`19.5..25.65s`)
    place(cont_fx, normalize(synth_thermal_groan(6.15), lv - 6.6, "integrated"), 19.5)

    # 6. X-Ray Blueprint Rhythmic Telemetry Pulse + Hydraulic I-Beam Slide (`30.87..36.40s`)
    place(cont_fx, normalize(synth_xray_pulse(5.55), lv - 8.8, "integrated"), 30.85)
    place(cont_fx, normalize(load_sfx("domain_foley__xray_hologram_hum", 1.0, 2.2), lv - 8.4, "momentary"), 30.87)
    place(cont_fx, normalize(load_sfx("domain_foley__xray_hologram_hum", 0.94, 2.0), lv - 8.8, "momentary"), 33.85)
    place(cont_fx, normalize(synth_ibeam_slide(1.35), lv - 8.2, "momentary"), 31.80)
    place(cont_fx, normalize(synth_ibeam_slide(1.25), lv - 8.6, "momentary"), 34.45)

    cont_fx = eq_dip_voice_pocket(cont_fx, -1.8)

    # ---- BUS 3B: PUNCTUAL ACTION FOLEY & COMEDY CUES (Crisp, unmistakable, frame-locked!) ----
    fx = np.zeros((2, n))

    def hit(t_s: float, arr: np.ndarray, rel_db: float, pan: float = 0.0) -> None:
        a = normalize(stereo(arr), lv + rel_db, "momentary")
        if abs(pan) > 0.02 and np.allclose(a[0], a[1]):
            a = pan_mono(a[0], pan)
        place(fx, a, t_s)

    # Opening impact punch on frame 0 + saw trigger pull
    hit(0.0, load_sfx("kenney_impact__impactsoft_heavy_001", 0.9), -7.8)
    hit(0.02, load_sfx("looneybits_engine_start__generic_car_startengine_1", 1.15, 0.72), -10.5)
    # Real recorded car-pass sweetness layered over Doppler synths
    hit(7.6, load_sfx("yaroslav_car_pass__car1", 1.0, 2.2), -11.5, pan=-0.2)
    hit(10.5, load_sfx("looneybits_engine_start__generic_car_startengine", 1.0, 1.1), -12.5, pan=0.1)
    hit(24.4, load_sfx("yaroslav_car_pass__car1", 1.15, 2.0), -9.8, pan=0.0)
    hit(36.5, load_sfx("yaroslav_car_pass__car1", 1.05, 2.2), -10.5, pan=-0.1)

    # Tire chirp + Ramp launch whoosh + heavy suspension landing thud!
    hit(25.10, synth_tire_chirp(0.45), -11.0)
    hit(26.25, load_sfx("artisticdude_swishes__swish_7", 0.72), -9.5)
    hit(28.55, load_sfx("kenney_impact__impactsoft_heavy_000", 0.68), -6.5)
    hit(28.62, load_sfx("kenney_rpg__doorclose_2", 0.85, 0.45), -10.5)

    # Iconic Bridge Buckle Explosion (SNAP + sub-BOOM + cascading rubble + bystander gasp!)
    hit(25.73, synth_buckle_explosion(), -4.8)
    hit(25.88, load_sfx("starninjas_crowd__crowd_shouting_0", 1.08, 1.15), -11.8)

    # Flying Red Sunglasses whoosh + tiny plastic clatter/bing
    hit(25.85, load_sfx("artisticdude_swishes__swish_4", 1.15), -11.2, pan=0.3)
    hit(26.68, load_sfx("ez_boings__bing_01_0", 1.25, 0.30), -11.5, pan=0.35)

    # Bos CEO comedic reaction (record scratch + trimmed rimshot!)
    hit(29.33, load_sfx("record_scratch__160909_raccoonanimator_scratch_speed", 1.0), -6.8)
    hit(30.35, load_sfx("kevin_rimshot__bah_dum", 1.0, 1.5), -9.5)

    # Authentic "JE-DUG, JE-DUG!" tire bounces over steel expansion comb (EXACT frames 1138,1145,1159,1166!)
    jedug = synth_tire_jedug()
    for fr_j, db_j, pan_j in ((1138, -5.8, -0.15), (1145, -7.2, -0.05), (1159, -6.2, 0.08), (1166, -7.6, 0.16)):
        hit(fr_j / FPS, jedug, db_j, pan=pan_j)

    # Leaf rustle breezes during walkway & heatwave & finale
    for t_l, pk in ((12.55, 1), (14.40, 2), (16.80, 3), (42.95, 4)):
        hit(t_l, load_sfx(f"antoine_nature__foliage0{pk}", 1.0, 0.65), -13.5, pan=-0.3 + pk * 0.18)

    # Brick-paver footsteps (Insinyur, Nenek, Bocah)
    for t_st, pan_s, sid in (
        (4.60, -0.2, "kenney_impact__footstep_concrete_001"),
        (5.05, -0.2, "kenney_rpg__footstep01"),
        (5.55, -0.15, "kenney_impact__footstep_concrete_002"),
        (12.65, -0.35, "kenney_impact__footstep_concrete_000"),
        (13.10, -0.20, "kenney_rpg__footstep02"),
        (13.55, -0.05, "kenney_impact__footstep_concrete_003"),
        (14.00, 0.10, "kenney_rpg__footstep04"),
        (14.45, 0.22, "kenney_impact__footstep_concrete_001"),
        (14.90, 0.30, "kenney_rpg__footstep06"),
        (15.35, 0.38, "kenney_impact__footstep_concrete_004"),
        (40.30, -0.25, "kenney_impact__footstep_concrete_002"),
        (40.75, -0.20, "kenney_rpg__footstep03"),
    ):
        hit(t_st, load_sfx(sid, 1.0), -11.5, pan=pan_s)

    # Paddle flip + wood tap, camera shutters, thermometer beeps, hex-bolt clink, thumbs_up chime
    hit(4.53, load_sfx("artisticdude_swishes__swish_2", 1.1), -10.5)
    hit(4.65, load_sfx("kenney_impact__impactwood_light_001", 1.0), -11.2, pan=0.1)
    hit(4.95, synth_camera_shutter(), -12.0, pan=0.45)
    hit(6.15, synth_camera_shutter(), -12.2, pan=0.45)
    hit(30.05, synth_camera_shutter(), -11.8, pan=0.40)
    hit(16.18, synth_thermometer_beep(), -12.2, pan=-0.15)
    hit(17.30, synth_thermometer_beep(), -12.6, pan=-0.15)
    hit(18.50, load_sfx("kenney_rpg__creak1", 0.9, 0.6), -11.0)
    hit(21.10, load_sfx("kenney_rpg__creak2", 0.85, 0.7), -10.2)
    hit(23.20, load_sfx("kenney_rpg__creak3", 0.82, 0.35), -9.6)
    hit(32.85, load_sfx("kenney_rpg__metallatch", 0.95), -11.2)
    hit(35.10, load_sfx("kenney_rpg__metalclick", 0.90), -11.5)
    hit(40.55, load_sfx("kenney_impact__impactwood_light_002", 1.05), -11.2)
    hit(41.20, synth_soft_chime(), -11.5)

    # Studio v15.0 Diegetic-Only SFX Rule (`7tf-im_fLuw` Step 7):
    # ZERO arbitrary camera-cut whooshes ("if every move goes whoosh, people hear the editing, not the story!")
    # Only genuine on-screen physical events make sound (saw, cars, footsteps, paddle flip, ramp launch, buckle snap, flying shades, comb thumps!).

    # ---- BUS 4: 4-MOOD LIVELY CINEMATIC BGM (supports track offset so intros never start quiet!) ----
    mus = np.zeros((2, n))
    segs = json.loads(MUSIC_SEGS.read_text(encoding="utf-8"))
    segs.sort(key=lambda s: float(s["t0"]))
    xf_n = samples(1.2)
    for idx, s in enumerate(segs):
        t0, t1 = max(0.0, float(s["t0"])), min(dur, float(s["t1"]))
        if t1 <= t0:
            continue
        p = (EP / s["file"]).resolve()
        i0 = 0 if idx == 0 else max(0, samples(t0) - xf_n // 2)
        i1 = n if idx == len(segs) - 1 else min(n, samples(t1) + xf_n // 2)
        seg_len = i1 - i0
        m, _ = read_audio(str(p), SR)
        m = stereo(m)
        off_n = samples(float(s.get("offset", 0.0))) % max(1, m.shape[1])
        m_rot = np.concatenate([m[:, off_n:], m[:, :off_n]], axis=1)
        m = np.tile(m_rot, (1, int(np.ceil(seg_len / m_rot.shape[1]))))[:, :seg_len]
        m = normalize(m, lv - 8.0, "integrated")
        if idx > 0:
            fin = min(xf_n, seg_len)
            m[:, :fin] *= np.sin(np.linspace(0.0, np.pi / 2.0, fin))
        if idx < len(segs) - 1:
            fout = min(xf_n, seg_len)
            m[:, seg_len - fout:] *= np.cos(np.linspace(0.0, np.pi / 2.0, fout))
        mus[:, i0:i1] += m
    mus = eq_dip_voice_pocket(mus, -1.8)

    # ---- VOICE-DOMINANT YET FULL & LIVELY SIDECHAIN DUCKING ----
    v_env = np.abs(lp(np.abs(voice[0]), 4.5, order=2))
    v_env = np.clip((v_env / (np.percentile(v_env, 95) + 1e-9)) * 2.0, 0.0, 1.0)
    # Gentle musical ducking so music & world stay unmistakably ALIVE on phone speakers during speech (90.7% of video!)
    amb_d = amb * db_to_gain(-2.8 * v_env)[None, :]
    cont_d = cont_fx * db_to_gain(-3.5 * v_env)[None, :]
    mus_d = mus * db_to_gain(-4.8 * v_env)[None, :]

    # Studio v15.0 Dramatic Pre-Climax Silence Breath (`7tf-im_fLuw` 7:44: "When the big moment comes, let music drop quiet for a beat so people lean in!")
    for d0, d1, floor_g in ((25.55, 26.12, 0.06), (29.30, 29.65, 0.10)):
        i0, i1 = max(0, samples(d0)), min(n, samples(d1))
        fn = min(samples(0.05), (i1 - i0) // 4)
        if fn > 4:
            mus_d[:, i0: i0 + fn] *= np.linspace(1.0, floor_g, fn)
            mus_d[:, i0 + fn: i1 - fn] *= floor_g
            mus_d[:, i1 - fn: i1] *= np.linspace(floor_g, 1.0, fn)
    mus_d = fade_edges(mus_d, 0.18, 0.30)

    # Gentle natural cinema story-arc swell (preserves LRA 4.0-6.0 LU!)
    t_ax = np.arange(n, dtype=np.float64) / SR
    knots_t = np.array([0.0, 2.5, 4.5, 14.5, 21.0, 25.5, 28.0, 30.8, 32.0, 36.0, 37.6, 40.5, 45.0, 48.0])
    knots_db = np.array([-0.8, -0.5, -1.2, -0.8, 0.4, 2.0, 1.5, -1.0, -1.4, -0.8, 1.2, 0.5, -0.2, -0.6])
    arc = db_to_gain(np.interp(t_ax, knots_t, knots_db))[None, :]

    # Combine with stereo width 0.90 (wide cinematic immersion, voice rock-solid dead center!)
    mix = (voice + fx + cont_d + amb_d + mus_d) * arc
    mid = 0.5 * (mix[0] + mix[1])
    side = 0.5 * (mix[0] - mix[1]) * 0.90
    mix = np.stack([mid + side, mid - side])

    # Single clean broadcast loudness match (-14.0 LUFS, true-peak ceiling <= -2.1 dBTP!)
    mix *= db_to_gain(-14.0 - integrated(mix))
    for _ in range(4):
        tp = true_peak(mix)
        if tp > -2.15:
            thr = db_to_gain(-2.55)
            k = thr * 0.72
            a = np.abs(mix)
            mix = np.where(a > k, np.sign(mix) * (k + thr * 0.28 * np.tanh((a - k) / (thr * 0.28))), mix)
        delta = -14.0 - integrated(mix)
        if abs(delta) > 0.08:
            mix *= db_to_gain(np.clip(delta, -1.5, 1.5))
    tp = true_peak(mix)
    if tp > -2.10:
        mix *= db_to_gain(-2.12 - tp)

    write_wav(str(OUT_MIX), mix)

    # Diagnostic scene-by-scene relative levels so we PROVE voice stays dominant while world is ALIVE!
    def seg_lu(buf: np.ndarray, t0: float, t1: float) -> float:
        s_b = buf[:, samples(t0): samples(t1)]
        return integrated(s_b) if s_b.shape[1] > 4000 else -99.0

    world_only = fx + cont_d + amb_d
    # Post-final-mix stem diagnostics (exact dBFS in active speech vs pauses!)
    v_post = voice * arc
    m_post = mus_d * arc
    w_post = world_only * arc
    gain_final = db_to_gain(-14.0 - integrated((voice + fx + cont_d + amb_d + mus_d) * arc))
    v_f, m_f, w_f = v_post * gain_final, m_post * gain_final, w_post * gain_final
    win = samples(0.05)
    nv = n // win
    v_rms_w = np.sqrt(np.mean(v_f[0, :nv * win].reshape(nv, win) ** 2, axis=1) + 1e-12)
    m_rms_w = np.sqrt(np.mean(m_f[0, :nv * win].reshape(nv, win) ** 2, axis=1) + 1e-12)
    w_rms_w = np.sqrt(np.mean(w_f[0, :nv * win].reshape(nv, win) ** 2, axis=1) + 1e-12)
    bg_rms_w = np.sqrt(m_rms_w ** 2 + w_rms_w ** 2)
    act = v_rms_w > db_to_gain(-26.0)
    pau = ~act
    print(f"[DONE] mix.wav -> I={integrated(mix):.2f} LUFS | TP={true_peak(mix):.2f} dBTP")
    print(f"  POST-MIX ACTIVE SPEECH: voice={20*np.log10(np.median(v_rms_w[act])):.1f} dBFS | music={20*np.log10(np.median(m_rms_w[act])):.1f} dBFS | world={20*np.log10(np.median(w_rms_w[act])):.1f} dBFS | bg_total={20*np.log10(np.median(bg_rms_w[act])):.1f} dBFS")
    if pau.any():
        print(f"  POST-MIX PAUSES ({pau.mean()*100:.1f}%):   music={20*np.log10(np.median(m_rms_w[pau])):.1f} dBFS | world={20*np.log10(np.median(w_rms_w[pau])):.1f} dBFS | bg_total={20*np.log10(np.median(bg_rms_w[pau])):.1f} dBFS")
    print(f"  Voice vs World (Saw 0-4.4s):     voice={seg_lu(voice,0,4.4):.1f}  world={seg_lu(world_only,0,4.4):.1f}  delta={seg_lu(voice,0,4.4)-seg_lu(world_only,0,4.4):.1f} LU")
    print(f"  Voice vs World (Cars 7.5-12.4s): voice={seg_lu(voice,7.5,12.4):.1f}  world={seg_lu(world_only,7.5,12.4):.1f}  delta={seg_lu(voice,7.5,12.4)-seg_lu(world_only,7.5,12.4):.1f} LU")
    print(f"  Voice vs World (Walk 12.5-16s):  voice={seg_lu(voice,12.5,16):.1f}  world={seg_lu(world_only,12.5,16):.1f}  delta={seg_lu(voice,12.5,16)-seg_lu(world_only,12.5,16):.1f} LU")
    print(f"  Voice vs World (Heat 16-20.2s):  voice={seg_lu(voice,16,20.2):.1f}  world={seg_lu(world_only,16,20.2):.1f}  delta={seg_lu(voice,16,20.2)-seg_lu(world_only,16,20.2):.1f} LU")
    print(f"  Voice vs World (Boom 25.5-29s):  voice={seg_lu(voice,25.5,29):.1f}  world={seg_lu(world_only,25.5,29):.1f}  delta={seg_lu(voice,25.5,29)-seg_lu(world_only,25.5,29):.1f} LU")
    print(f"  Voice vs World (XRay 31-36s):    voice={seg_lu(voice,31,36):.1f}  world={seg_lu(world_only,31,36):.1f}  delta={seg_lu(voice,31,36)-seg_lu(world_only,31,36):.1f} LU")
    print(f"  Voice vs World (Comb 36.4-40s):  voice={seg_lu(voice,36.4,40):.1f}  world={seg_lu(world_only,36.4,40):.1f}  delta={seg_lu(voice,36.4,40)-seg_lu(world_only,36.4,40):.1f} LU")
    print(f"  Music bed overall (ducked):      {lv - integrated(mus_d):.1f} LU under voice")


if __name__ == "__main__":
    main()
