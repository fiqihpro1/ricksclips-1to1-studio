#!/usr/bin/env python3
"""
Generate clean CC0 layered cross-era action SFX WAVs (48 kHz, 16-bit PCM mono)
into assets/sfx/universal-combat-scifi/ so every Universal 3D preset era has dedicated audio hits:
thunder_crack, sword_clash, rifle_shot, cannon_boom, laser_zap, plasma_burst,
helicopter_rotor, prop_plane, oil_pour.
"""
from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 48000
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "sfx" / "universal-combat-scifi"


def save_wav(name: str, sig: np.ndarray, peak_db: float = -3.0) -> None:
    sig = np.asarray(sig, dtype=np.float32)
    sig = sig - np.mean(sig)
    peak = float(np.max(np.abs(sig)))
    if peak > 1e-6:
        sig = sig * ((10.0 ** (peak_db / 20.0)) / peak)
    pcm = np.clip(sig * 32767.0, -32767, 32767).astype("<i2")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT_DIR / f"{name}.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def lowpass(x: np.ndarray, alpha: float) -> np.ndarray:
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (float(x[i]) - acc)
        y[i] = acc
    return y


def main() -> None:
    rng = np.random.default_rng(42)

    # 1. Thunder crack + rolling rumble (3.0s)
    t = np.arange(int(SR * 3.0)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    crack = np.exp(-t * 18.0) * lowpass(noise, 0.45) * 1.4
    rumble = np.exp(-t * 1.1) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.1 * t)) * lowpass(noise, 0.025) * 2.6
    sub = np.exp(-t * 2.6) * np.sin(2 * np.pi * (48 - 18 * np.minimum(1.0, t)) * t) * 0.65
    save_wav("thunder_crack", crack + rumble + sub)

    # 2. Sword clash metallic ring (0.85s)
    t = np.arange(int(SR * 0.85)) / SR
    freqs = [1480, 2110, 2890, 3640, 4420, 5310]
    ring = sum((1.0 / (k + 1)) * np.sin(2 * np.pi * f * t + k) * np.exp(-t * (5.5 + k * 2.8)) for k, f in enumerate(freqs))
    hit = rng.standard_normal(len(t)).astype(np.float32) * np.exp(-t * 65.0) * 1.2
    save_wav("sword_clash", ring + hit)

    # 3. Rifle / flintlock shot punch (0.55s)
    t = np.arange(int(SR * 0.55)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    snap = noise * np.exp(-t * 58.0) * 1.5
    body = lowpass(noise, 0.09) * np.exp(-t * 14.0) * 2.0
    thump = np.sin(2 * np.pi * (175 * np.exp(-t * 18.0) + 42) * t) * np.exp(-t * 22.0) * 1.0
    save_wav("rifle_shot", snap + body + thump)

    # 4. Naval cannon boom (1.6s)
    t = np.arange(int(SR * 1.6)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    boom = lowpass(noise, 0.035) * np.exp(-t * 2.9) * 3.0
    sub = np.sin(2 * np.pi * (95 * np.exp(-t * 7.5) + 32) * t) * np.exp(-t * 4.2) * 1.4
    crack = noise * np.exp(-t * 42.0) * 0.9
    save_wav("cannon_boom", boom + sub + crack)

    # 5. Sci-fi laser zap / sword hum-swing (0.42s)
    t = np.arange(int(SR * 0.42)) / SR
    f = 1650 * np.exp(-t * 5.8) + 180
    phase = 2 * np.pi * np.cumsum(f) / SR
    zap = (np.sin(phase) + 0.35 * np.sin(2 * phase)) * np.exp(-t * 7.5)
    save_wav("laser_zap", zap)

    # 6. Plasma rifle burst (0.5s)
    t = np.arange(int(SR * 0.5)) / SR
    f = 920 * np.exp(-t * 9.5) + 120
    phase = 2 * np.pi * np.cumsum(f) / SR
    osc = np.tanh(2.4 * np.sin(phase)) * np.exp(-t * 8.2)
    hiss = rng.standard_normal(len(t)).astype(np.float32) * np.exp(-t * 24.0) * 0.45
    save_wav("plasma_burst", osc + hiss)

    # 7. Helicopter rotor loop (2.4s)
    t = np.arange(int(SR * 2.4)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    blade = 0.5 + 0.5 * np.sin(2 * np.pi * 11.5 * t)
    rotor = lowpass(noise, 0.05) * (0.28 + 0.72 * blade ** 2) * 2.2
    hum = np.sin(2 * np.pi * 58 * t) * 0.14 * (0.6 + 0.4 * blade)
    env = np.minimum(1.0, t * 8.0) * np.minimum(1.0, (2.4 - t) * 8.0)
    save_wav("helicopter_rotor", (rotor + hum) * env)

    # 8. Propeller airplane flyby (2.2s)
    t = np.arange(int(SR * 2.2)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    doppler = 1.18 - 0.32 * (t / 2.2)
    eng = np.tanh(1.8 * np.sin(2 * np.pi * 112 * doppler * t) + 0.8 * np.sin(2 * np.pi * 224 * doppler * t))
    wind = lowpass(noise, 0.06) * 0.85
    pan_env = np.exp(-((t - 1.1) / 0.65) ** 2)
    save_wav("prop_plane", (eng * 0.38 + wind) * pan_env)

    # 9. Liquid / oil pouring glug (1.2s)
    t = np.arange(int(SR * 1.2)) / SR
    noise = rng.standard_normal(len(t)).astype(np.float32)
    glug = 0.45 + 0.55 * np.maximum(0.0, np.sin(2 * np.pi * (6.5 + 1.5 * np.sin(2 * np.pi * 1.8 * t)) * t))
    stream = lowpass(noise, 0.16) * glug
    bub_f = 340 + 180 * np.sin(2 * np.pi * 7.0 * t)
    bubble = np.sin(2 * np.pi * np.cumsum(bub_f) / SR) * (glug ** 3) * 0.35
    env = np.minimum(1.0, t * 14.0) * np.minimum(1.0, (1.2 - t) * 10.0)
    save_wav("oil_pour", (stream + bubble) * env)

    print(f"Synthesized 9 CC0 cross-era SFX WAVs -> {OUT_DIR}")


if __name__ == "__main__":
    main()
