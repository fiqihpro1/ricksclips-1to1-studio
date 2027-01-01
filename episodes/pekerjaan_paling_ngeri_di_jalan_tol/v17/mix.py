#!/usr/bin/env python3
"""mix.py <out.wav>"""
import sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parent; sys.path[:0] = [str(D), str(D.parents[2] / "tools/studio_v17")]
import shots as S; from audio import *
T = S.N / 30; n = int(T * SR); t = lambda f: f / 30; C = S.CUT; V = np.zeros((n, 2)); F = np.zeros((n, 2)); K = SFX / "kenney-impact"
v = load(S.EP / "audio/voice.wav"); put(V, v, 0); V = band(V, 75, 15000); V += .30 * band(V, 2500, 6500); V = peak(np.tanh(V / (np.abs(V).max() + 1e-9) * 1.9), .80)
b = load(ROOT / "assets/bgm/bgm-sneaky-snitch.mp3", 0, T + 1)[:n]; B = b / (np.sqrt((b ** 2).mean()) + 1e-9) * .070; e = np.ones(n); i0, i1 = int(t(C["F"] + 14) * SR), int(t(C["H"] - 4) * SR); k = int(.12 * SR); e[i0:i1] = .0; e[i0 - k:i0] = np.linspace(1, 0, k); e[i1 - k:i1] = np.linspace(0, 1, k); B *= e[:, None]
car = load(SFX / "yaroslav-car-pass/car1.wav"); pk = np.abs(car).max(1).argmax() / SR; cp = lambda f, g, pan, rate=1., w=.9: put(F, fade(peak(load(SFX / "yaroslav-car-pass/car1.wav", max(0, pk - w), 2 * w, rate), 1), .15, .4), t(f) - w / rate, g, pan)
air = load(SFX / "kresiek-amb-outside/amb_outdoor1_loop.ogg", 0, T)[:n]; put(F, fade(peak(air, 1)[:int(t(106) * SR)], .05, .5), 0, .16)
cr = np.zeros((n, 2)); tt = np.arange(n) / SR; cr[:, 0] = np.sin(2 * np.pi * 4350 * tt) * (np.sin(2 * np.pi * 17 * tt) > .2) * (np.sin(2 * np.pi * 1.3 * tt) > -.2); cr[:, 1] = np.sin(2 * np.pi * 4620 * tt) * (np.sin(2 * np.pi * 15 * tt + 1) > .3) * (np.sin(2 * np.pi * 1.1 * tt + 2) > -.1); g = np.interp(tt, [t(104), t(118)], [0, .012])[:, None]; F += cr * g
cp(19, .34, -.6, 1.05); cp(33, .38, .6, .95); cp(48, .30, -.6)                       # traffic passes the lens in A
for f in range(97, 119, 7): cp(f, .16, .4 if f % 2 else -.4, 1.5, .35)              # time-lapse traffic
put(F, fade(noise(.42, 900, 5200, 3) * np.linspace(.2, 1, int(.42 * SR))[:, None], .1, .05), t(8), .05)   # sip
put(F, fade(peak(load(SFX / "supergeek-laughter/ogalaughter_2.ogg", 0, 1.15, 1.02), 1), .01, .12), t(57), .26, -.2)      # foreman laughs
for f, k_ in ((94, "impactPlate_heavy_001"), (129, "impactPunch_heavy_002")): put(F, peak(load(K / f"{k_}.ogg"), 1), t(f), .07)
d = t(S.IMPACT) - t(C["E"]); m = int(d * SR); ph = np.cumsum(np.interp(np.arange(m) / m, [0, .45, .46, 1], [92, 128, 118, 205])) / SR; en = sum(np.sin(2 * np.pi * ph * h + h) / h ** .8 for h in (1, 2, 3, 4, 6)) * (1 + .2 * np.sin(2 * np.pi * ph * .5)); en = np.tanh(en * .9)[:, None] * np.ones((1, 2)) + .3 * noise(d, 300, 3500, 5)[:m]; put(F, fade(peak(en, 1) * np.interp(np.arange(m) / m, [0, .5, .62, .64, 1], [.50, .55, .55, .30, 1.])[:, None], .12, .01), t(C["E"]), .20)
put(F, fade(peak(load(ROOT / "assets/sfx/domain_foley/wheel_steel_screech.wav", 0, .6, 1.25), 1), .05, .05), t(S.IMPACT - 13), .13, .3)
I = t(S.IMPACT)
for k_, a, r_, g_ in (("impactMetal_heavy_000", 0, .62, .75), ("impactPlate_heavy_002", .01, .55, .75), ("impactGlass_heavy_001", .035, .9, .42), ("impactMetal_heavy_003", .09, .8, .42), ("impactGlass_heavy_003", .16, 1.1, .25)): put(F, peak(load(K / f"{k_}.ogg", rate=r_), 1), I + a, g_, .15)
q = int(.55 * SR); put(F, (np.sin(2 * np.pi * np.cumsum(np.linspace(88, 34, q)) / SR) * np.exp(-np.arange(q) / SR * 7))[:, None] * np.ones((1, 2)), I, .80); put(F, fade(noise(.9, 150, 6500, 9) * np.exp(-np.arange(int(.9 * SR)) / SR * 6)[:, None], .001, .1), I, .17)
for j in range(6): put(F, peak(load(K / f"impactPlate_heavy_00{j % 5}.ogg", rate=1.25 + j * .10), 1), I + .06 + j * .075, .20 * (1 - j * .1))   # each bay folding
for j, a in enumerate((.72, .93, 1.02, 1.30)): put(F, peak(load(K / f"impactMetal_heavy_00{j}.ogg", rate=1.9), 1), I + a, .07, .4 - j * .25)           # debris landing
put(F, peak(load(K / "impactPunch_heavy_000.ogg", rate=.9), 1), t(C["R"]), .16)
hum = load(SFX / "domain_foley/xray_hologram_hum.wav", 0, 2.5); put(F, fade(peak(hum, 1), .1, .3), t(C["H"]), .09)
for j in range(6): put(F, fade(peak(load(K / f"impactPlate_heavy_00{j % 5}.ogg", 0, .25, 1.6 - j * .08), 1), .002, .1), t(311 + j * 9.2), .13)               # cells crushed one row at a time
put(F, peak(load(K / "impactPlate_heavy_004.ogg", rate=.8), 1), t(377), .20); put(F, fade(noise(.34, 900, 5200, 8) * np.linspace(.2, 1, int(.34 * SR))[:, None], .1, .04), t(384), .05)
g = duck(V); fx = np.ones(n); a, z = int((I - .01) * SR), int((I + .35) * SR); mix = V + B * g + F * (1 - (1 - g) * .45); print("LUFS", master(mix, sys.argv[1]))
