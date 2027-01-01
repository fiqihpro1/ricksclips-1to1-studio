#!/usr/bin/env python3
"""Studio v17 - sound mix helpers: everything that is heard is tied to something seen on screen."""
import subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; ROOT = Path(__file__).resolve().parents[2]; SFX = ROOT / "assets/sfx"


def load(p, a=0., d=None, rate=1.0):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(a)] + (["-t", str(d)] if d else []) + ["-i", str(p), "-af", f"asetrate={int(SR * rate)},aresample={SR}" if rate != 1 else "anull", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    if rate != 1: cmd[cmd.index("-af") + 1] = f"aresample={SR},asetrate={int(SR * rate)},aresample={SR}"
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode: raise RuntimeError(f"ffmpeg could not read {p}: {r.stderr.decode(errors='replace').strip()}")
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


def fade(x, i=.005, o=.05):
    n, a, b = len(x), int(i * SR), int(o * SR); e = np.ones(n); e[:min(a, n)] = np.linspace(0, 1, min(a, n)); b = min(b, n); e[n - b:] *= np.linspace(1, 0, b); return x * e[:, None]


def peak(x, v): return x * (v / (np.abs(x).max() + 1e-9))
def put(bus, x, t, g=1., pan=0.):
    i = int(t * SR); x = x[max(0, -i):]; i = max(0, i); n = min(len(x), len(bus) - i)
    if n > 0: bus[i:i + n] += x[:n] * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])


def band(x, lo, hi):
    from scipy.signal import butter, sosfiltfilt
    return sosfiltfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)


def noise(d, lo, hi, seed=0): return band(np.random.default_rng(seed).normal(0, 1, (int(d * SR), 2)), lo, hi)


def duck(voice, depth=.42, a=.02, r=.22):
    e = np.abs(voice).max(1); k = int(.01 * SR); e = np.array([e[i:i + k].max() for i in range(0, len(e), k)]); g = np.zeros_like(e); y = 0.
    for i, v in enumerate(e): t = 1. if v > .03 else 0.; c = a if t > y else r; y += (t - y) * min(1, .01 / c * 1.6); g[i] = y
    return 1 - (1 - depth) * np.interp(np.arange(len(voice)), np.arange(len(g)) * k, g)[:, None]


def master(x, out, lufs=-14., tp=-1.5):
    """Measured two-step loudness: static gain to target, then a look-ahead limiter at 4x oversampling."""
    import re
    t = str(out) + ".tmp.wav"
    def I(p):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, errors="replace"); m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
        if r.returncode or not m: raise RuntimeError(f"ffmpeg could not measure the loudness of {p}: {r.stderr.strip()[-400:]}")
        return float(m[-1])
    try:
        sf.write(t, x.astype(np.float32), SR, subtype="FLOAT"); g = lufs - I(t)
        for _ in range(3):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t, "-af", f"volume={g}dB,aresample=192000,alimiter=limit={10 ** ((tp - .5) / 20)}:attack=3:release=60:level=0,aresample={SR}", str(out)], check=True); got = I(str(out)); e = lufs - got
            if abs(e) < .15: break
            g += e
        else: print(f"WARNING: {out} is {got:.1f} LUFS, target {lufs:.1f}: the limiter holds it back", file=sys.stderr)
        return got
    finally: Path(t).unlink(missing_ok=True)
