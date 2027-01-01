#!/usr/bin/env python3
"""Cuts, camera, time of day and acting for this episode: the only source of timing. REPLACE the placeholder shots.
Put every cut on a word start from audio/words.json.   python shots.py <workdir> [frames...]   |   python shots.py --count"""
import json, math, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]; EP = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "tools/studio_v17"))
from shotkit import *
W, H = __SIZE__
WORDS = EP / "audio/words.json"; FPS = 30
_w = json.load(open(WORDS, encoding="utf8")) if WORDS.exists() else []
N = max(90, round(_w[-1]["b"] * FPS) + 2) if _w else 150                         # no narration yet: 5 seconds
def near(p): return min((round(w["a"] * FPS) for w in _w), key=lambda f: abs(f - N * p)) if len(_w) > 6 else round(N * p)      # the word start closest to this part of the film
CUT = {"A": 0, "B": near(.36), "C": near(.70)}; ORDER = list(CUT)               # PLACEHOLDER: choose the words yourself


def shot(f): return [k for k in ORDER if CUT[k] <= f][-1]
def span(k): i = ORDER.index(k); return CUT[k], (CUT[ORDER[i + 1]] if i + 1 < len(ORDER) else N)
def tod(f): return keys(f, [(CUT["C"] - 12, 0.), (CUT["C"] + 6, 1.)])           # 0 day, 1 dusk, 2 night


def camera(f):                                   # -> position, target, vertical fov, roll
    k = shot(f); a, b = span(k); t = ss((f - a) / max(1, b - a - 1))
    if k == "A": return lp((.3, -3.4, 1.55), (-.9, -7.6, 1.5), t), lp((-.35, 0, 1.48), (.2, 0, 1.15), t), lp(32., 42., t), lp(-.04, .02, t)   # face, then reveal
    if k == "B": return lp((1.5, -4.6, 1.5), (1.3, -3.7, 1.55), t), (.85, .3, 1.35), 36., .02
    return lp((-3.2, -6.4, .8), (-2.0, -5.2, 1.0), t), (.1, 0, 1.2), 44., -.03


def acting(f):                                   # -> {name: (Look, Pose, pixels per head)}; change face at least every 1.5 s
    import charpaint as C; P = C.Pose; s = math.sin; h = abs(s(f * .5)); k = shot(f)
    hero = P(eyes="happy" if k == "C" else "half", mouth="smirk", look=(.7, 0), tilt=.05 * s(f * .11), rh=(.52, 1.28), prop="mug", lh=(-.55, 1.05), hy=pop(f, CUT["B"] + 20, .05))
    boss = P(eyes="happy", mouth="laugh", open=.5 + .5 * h, tilt=.09 * h, hy=.03 * h, squash=.02 * h, lh=(-.84, 1.70), point="l", rh=(.22, 1.02), brow=.8)
    if k == "C": boss = P(eyes="wide", mouth="o", brow=1.2, lh=(-.64, 2.02), rh=(.64, 2.02), sweat=(f / 20) % 1 + .01, hat_dy=pop(f, CUT["C"], .2), hy=pop(f, CUT["C"], .1))
    return {"hero": (C.HERO, hero, 420), "boss": (C.BOSS, boss, 420)}


if __name__ == "__main__":
    if sys.argv[1] == "--count": print(N)
    else: prepare(sys.argv[1], [int(x) for x in sys.argv[2:]] or range(N), N, acting, tod, WORDS, .705 if H > W else .86)
