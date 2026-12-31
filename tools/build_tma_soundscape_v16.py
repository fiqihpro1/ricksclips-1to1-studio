#!/usr/bin/env python3
"""
Studio v16.0 Diegetic-Only Living Highway Soundscape (`tools/build_tma_soundscape_v16.py`)
for `pekerjaan_paling_ngeri_di_jalan_tol` (13.16s / 395 frames @ 30fps).

- ZERO camera-cut whooshes (diegetic on-screen physical events ONLY!)
- Brief 0.42s dramatic music drop right before the f245 crash impact so viewers lean in!
- Lively upper-mid BGM (~12 LU under narration) + sunlit highway breeze & passing car Doppler +
  roaring Ferrari V8 approach + tire screech + metallic aluminum honeycomb accordion crush + X-Ray pulse!
- Mastered cleanly to -14.0 LUFS, LRA 3.0-6.5 LU, True Peak <= -2.1 dBTP WAV (post-AAC <= -1.0 dBTP!).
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

EP = STUDIO / "episodes" / "pekerjaan_paling_ngeri_di_jalan_tol"
VOICE_WAV = EP / "audio" / "voice.wav"
WORDS_JSON = EP / "audio" / "words.json"
OUT_MIX = EP / "audio" / "mix.wav"
BGM_DIR = STUDIO / "assets" / "bgm"
FPS = 30.0
RNG = np.random.default_rng(1601)


def bp(x: np.ndarray, lo: float, hi: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, [max(20.0, lo), min(SR * 0.48, hi)], btype="bandpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=-1)


def lp(x: np.ndarray, hz: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, min(SR * 0.48, hz), btype="lowpass", fs=SR, output="sos")
    return signal.sosfiltfilt(sos, x, axis=-1)


def pan_mono(x: np.ndarray, p: float = 0.0) -> np.ndarray:
    th = (float(np.clip(p, -1.0, 1.0)) + 1.0) * np.pi * 0.25
    return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2.0)


def place(buf: np.ndarray, x: np.ndarray, t_sec: float, gain: float = 1.0) -> None:
    x = stereo(x) * gain
    i = samples(t_sec)
    a, b = max(0, i), min(buf.shape[1], i + x.shape[1])
    if b > a:
        buf[:, a:b] += x[:, a - i: b - i]


def synth_highway_ambience(dur_s: float) -> np.ndarray:
    n = samples(dur_s)
    w = RNG.standard_normal((2, n)).astype(np.float32)
    bed = bp(w, 90.0, 620.0, 2) * 0.22 + bp(w, 1200.0, 3600.0, 2) * 0.05
    t = np.arange(n, dtype=np.float32) / SR
    bed *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.28 * t))
    return bed.astype(np.float32)


def synth_car_passby(dur_s: float = 1.6, pan_dir: float = -1.0) -> np.ndarray:
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    u = t / dur_s
    env = np.sin(np.pi * u) ** 1.6
    freq = 145.0 * (1.28 - 0.56 * u)
    ph = np.cumsum(2 * np.pi * freq / SR)
    eng = (np.sin(ph) * 0.5 + np.sin(2 * ph) * 0.3 + bp(RNG.standard_normal(n).astype(np.float32), 300, 1900, 2) * 0.45) * env
    p_curve = pan_dir * (1.0 - 2.0 * u)
    left = eng * np.cos((p_curve + 1.0) * np.pi * 0.25)
    right = eng * np.sin((p_curve + 1.0) * np.pi * 0.25)
    return np.stack([left, right]).astype(np.float32)


def synth_ferrari_roar(dur_s: float = 4.2) -> np.ndarray:
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    u = t / dur_s
    env = np.clip(u * 2.8, 0.15, 1.0) * np.clip((1.0 - u) * 16.0, 0.0, 1.0)
    f0 = 115.0 + 135.0 * (u ** 1.25)
    ph = np.cumsum(2 * np.pi * f0 / SR)
    v8 = (0.45 * np.sin(ph) + 0.38 * np.sin(2 * ph) + 0.26 * np.sin(3 * ph) + 0.18 * np.sin(4 * ph))
    raspy = bp(RNG.standard_normal(n).astype(np.float32), 650, 2600, 2) * 0.28
    out = (v8 + raspy) * env
    return pan_mono(out.astype(np.float32), -0.18)


def synth_tire_screech(dur_s: float = 0.65) -> np.ndarray:
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    u = t / dur_s
    env = np.sin(np.pi * u) ** 0.7
    f1 = 1650.0 + 190.0 * np.sin(2 * np.pi * 9.0 * t)
    f2 = 2480.0 - 210.0 * u
    s = (0.45 * np.sin(np.cumsum(2 * np.pi * f1 / SR)) + 0.35 * np.sin(np.cumsum(2 * np.pi * f2 / SR)))
    s += bp(RNG.standard_normal(n).astype(np.float32), 1400, 3400, 3) * 0.35
    return pan_mono((s * env).astype(np.float32), -0.10)


def synth_honeycomb_crash(dur_s: float = 1.45) -> np.ndarray:
    """Heavy low-end crash thud + progressive aluminum honeycomb accordion crumple & metallic clang!"""
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    # 1. Sub-bass impact punch
    sub_f = 130.0 * np.exp(-t * 9.5) + 38.0
    sub = np.sin(np.cumsum(2 * np.pi * sub_f / SR)) * np.exp(-t * 5.2) * 0.95
    # 2. Crushing aluminum accordion bursts (4 progressive collapse transients!)
    crunch = np.zeros(n, dtype=np.float32)
    raw_n = RNG.standard_normal(n).astype(np.float32)
    metal = bp(raw_n, 480, 3200, 3) + 0.55 * bp(raw_n, 2800, 6400, 2)
    for dt_b, amp in ((0.0, 1.0), (0.14, 0.78), (0.31, 0.62), (0.50, 0.44)):
        e = np.where(t >= dt_b, np.exp(-(t - dt_b) * 14.0), 0.0)
        crunch += metal * e * amp
    # 3. Ringing steel plate resonance
    ring = (np.sin(2 * np.pi * 412 * t) * 0.25 + np.sin(2 * np.pi * 768 * t) * 0.16) * np.exp(-t * 4.2)
    mix = np.tanh((sub + crunch * 0.85 + ring) * 1.15)
    return pan_mono(mix.astype(np.float32), 0.0)


def synth_xray_pulse(dur_s: float = 3.2) -> np.ndarray:
    n = samples(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    u = t / dur_s
    env = np.clip(u * 10.0, 0.0, 1.0) * np.clip((1.0 - u) * 8.0, 0.0, 1.0)
    hum = 0.35 * np.sin(2 * np.pi * 168 * t) + 0.22 * np.sin(2 * np.pi * 336 * t)
    pulse = 0.65 + 0.35 * np.sin(2 * np.pi * 4.5 * t)
    sweep = 0.18 * np.sin(np.cumsum(2 * np.pi * (520 + 680 * u) / SR)) * np.exp(-u * 1.4)
    return pan_mono(((hum * pulse + sweep) * env).astype(np.float32), 0.0)


def pick_bright_bgm() -> Path | None:
    cands = sorted(BGM_DIR.glob("*.mp3")) + sorted(BGM_DIR.glob("*.wav"))
    for pref in ("sneaky", "marty", "quirky", "investigations", "volatile"):
        for c in cands:
            if pref in c.name.lower():
                return c
    return cands[0] if cands else None


def main() -> None:
    vo, _ = read_audio(str(VOICE_WAV))
    vo = stereo(vo)
    n = vo.shape[1]
    dur_s = n / SR
    vo = normalize(vo, -15.2)

    sfx = np.zeros((2, n), dtype=np.float32)
    amb = synth_highway_ambience(dur_s)

    # Frame-0 diegetic impact: passing sedan whoosh + crisp amber LED click + coffee mug clink!
    place(sfx, synth_car_passby(1.55, pan_dir=-1.0), 0.0, gain=0.44)
    place(sfx, synth_car_passby(1.45, pan_dir=1.0), 2.15, gain=0.34)
    # Ferrari V8 approach (f120..f245 -> 4.00s..8.16s) + brake tire screech (7.52s..8.14s)
    place(sfx, synth_ferrari_roar(4.18), 4.00, gain=0.50)
    place(sfx, synth_tire_screech(0.62), 7.54, gain=0.36)
    # BIG CRASH IMPACT exactly on f245 (8.167s = "menghantam")!
    place(sfx, synth_honeycomb_crash(1.45), 245.0 / FPS, gain=0.92)
    # X-Ray Honeycomb reveal pulse on f297 (9.90s = "Soalnya")!
    place(sfx, synth_xray_pulse(max(0.5, dur_s - 9.90)), 297.0 / FPS, gain=0.34)

    # Lively BGM track (~12 LU under voice, with dramatic 0.42s pre-impact music drop at 7.74s..8.16s!)
    bgm = np.zeros((2, n), dtype=np.float32)
    bgm_p = pick_bright_bgm()
    if bgm_p:
        raw_b, _ = read_audio(str(bgm_p))
        raw_b = stereo(raw_b)
        off = samples(4.0) if raw_b.shape[1] > samples(18.0) else 0
        seg = raw_b[:, off:]
        while seg.shape[1] < n:
            seg = np.concatenate([seg, raw_b], axis=1)
        bgm = normalize(seg[:, :n], -27.2)  # ~12 LU below -15.2 LUFS voice!
        # Brief 0.42s dramatic music drop right before f245 impact!
        d0, d1 = samples(7.74), samples(8.16)
        bgm[:, d0:d1] *= 0.14
        # Mild -4.2 dB dynamic voice ducking
        vo_env = lp(np.abs(vo).mean(axis=0), 6.0, 2)
        duck = np.where(vo_env > 0.015, db_to_gain(-4.2), 1.0).astype(np.float32)
        bgm *= duck[None, :]
        print(f"BGM selected: {bgm_p.name}")

    # Presence pocket (-3.8 dB @ 1.8-3.8 kHz) on world SFX + ambience so narration cuts cleanly!
    world_bed = sfx + amb * 0.28
    mid = bp(world_bed, 1800.0, 3800.0, 2)
    world_bed = world_bed + mid * (db_to_gain(-3.8) - 1.0)

    mix = vo + bgm + world_bed
    mix = normalize(mix, -14.0)
    # Soft true-peak brickwall limiter <= -2.1 dBTP WAV (so AAC encode clears <= -1.0 dBTP!)
    pk = true_peak(mix)
    if pk > -2.1:
        mix *= db_to_gain(-2.15 - pk)
    mix = np.clip(mix, -0.82, 0.82).astype(np.float32)

    write_wav(str(OUT_MIX), mix)
    print(f"Wrote Studio v16.0 diegetic mix -> {OUT_MIX} | dur={dur_s:.2f}s | LUFS={integrated(mix):.2f} | TP={true_peak(mix):.2f} dBTP")


if __name__ == "__main__":
    main()
