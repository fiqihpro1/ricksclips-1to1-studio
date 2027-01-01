#!/usr/bin/env python3
"""mix.py <out.wav> - voice + ducked music + sounds tied to what is seen. Add one put(...) per visible event; no whooshes on cuts."""
import sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent; sys.path[:0] = [str(D), str(D.parents[2] / "tools/studio_v17")]
import shots as S; from audio import *
n = int(S.N / 30 * SR); t = lambda f: f / 30; V, F = np.zeros((n, 2)), np.zeros((n, 2))
put(V, load(S.EP / "audio/voice.wav"), 0); V = band(V, 75, 15000); V += .30 * band(V, 2500, 6500); V = peak(np.tanh(V / (np.abs(V).max() + 1e-9) * 1.9), .80)
b = load(ROOT / "assets/bgm/bgm-sneaky-snitch.mp3", 0, n / SR + 1)[:n]; B = np.zeros((n, 2)); B[:len(b)] = b / (np.sqrt((b ** 2).mean()) + 1e-9) * .070
air = load(SFX / "kresiek-amb-outside/amb_outdoor1_loop.ogg", 0, n / SR)[:n]; put(F, fade(peak(air, 1), .05, .3), 0, .16)
# put(F, peak(load(SFX / "kenney-impact/impactPlate_heavy_002.ogg"), 1), t(<frame of the event>), .5)
g = duck(V); print("LUFS", master(V + B * g + F * (1 - (1 - g) * .45), sys.argv[1]))
