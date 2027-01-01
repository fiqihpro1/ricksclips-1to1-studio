#!/usr/bin/env python3
"""Single source of truth for the episode: cuts, camera, time of day, acting. Cuts sit on word starts (audio/words.json).
Run directly to paint the character sprites and write meta.json:  python shots.py <workdir> [frames...]"""
import hashlib, json, math, sys
from dataclasses import replace
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "tools/studio_v17"))
EP = Path(__file__).resolve().parents[1]; FPS, N = 30, 395
CUT = dict(A=0, B=55, C=91, D=121, E=141, F=205, G=241, R=268, H=297, I=375); ORDER = list(CUT); IMPACT = 241


def shot(f): return [k for k in ORDER if CUT[k] <= f][-1]
def span(k): i = ORDER.index(k); return CUT[k], (CUT[ORDER[i + 1]] if i + 1 < len(ORDER) else N)
def cl(x, a=0., b=1.): return max(a, min(b, x))
def ss(x): x = cl(x); return x * x * x * (x * (6 * x - 15) + 10)
def eo(x): return 1 - (1 - cl(x)) ** 3
def lp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a + (b - a) * t
def keys(f, ks):                                 # smooth interpolation through (frame, value)
    if f <= ks[0][0]: return ks[0][1]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if f <= b: return lp(x, y, ss((f - a) / (b - a)))
    return ks[-1][1]
def pop(f, f0, amp=.10, d=9.): t = f - f0; return 0. if t < 0 else amp * math.exp(-t / d * 2.2) * math.cos(t * .95)


def tod(f): return keys(f, [(94, 0.), (105, 1.), (117, 2.)])                       # 0 day, 1 dusk, 2 night
def crush(f):
    if f >= CUT["I"]: return 1.
    # H is a slow-motion replay from the inside, so the box starts whole again on that cut (on purpose)
    if f >= CUT["H"]: return .04 + .96 * keys(f, [(302, 0.), (366, 1.)])
    return 0. if f < IMPACT else .97 * eo((f - IMPACT) / 20) + .03 * math.exp(-(f - IMPACT) / 7) * math.sin((f - IMPACT) * .8)
def squeeze(s, c, k=.36): return s if s < 1 - c else (1 - c) + (s - (1 - c)) * k    # progressive collapse from the nose
L0 = 3.0; REAR = 7.6
def nose(f): return REAR + L0 * squeeze(1., crush(f))
def car_y(f):
    if f < CUT["F"]: return 240 - (f - CUT["E"]) * 1.05
    if f < IMPACT: return 13.0 + (IMPACT - f) * .86
    return nose(f) + 2.22 + (.25 * ss((f - 262) / 14) if f < CUT["H"] else 0)


def camera(f):                                   # -> pos, target, vertical fov (deg), roll (rad)
    k = shot(f); a, b = span(k); t = (f - a) / max(1, b - a - 1)
    if k == "A":
        return keys(f, [(0, (.66, -1.75, 2.12)), (9, (.64, -1.95, 2.11)), (44, (-1.15, -8.6, 1.45)), (54, (-1.25, -9.0, 1.42))]), keys(f, [(0, (.40, 2.2, 1.92)), (9, (.40, 2.2, 1.90)), (44, (-.05, 2.0, 1.72)), (54, (-.05, 2.0, 1.74))]), keys(f, [(0, 34.), (44, 42.), (54, 41.)]), keys(f, [(0, -.045), (44, .02)])
    if k == "B": return lp((7.5, .75, 1.50), (6.9, .95, 1.58), ss(t)), lp((1., 1.85, 1.38), (1., 1.80, 1.50), ss(t)), lp(40., 36., ss(t)), .018
    if k == "C": return lp((-3.3, 17.6, .75), (-1.3, 15.4, 1.05), ss(t)), lp((-.1, 9, 1.55), (.0, 8.5, 1.95), ss(t)), lp(44., 47., t), lp(-.05, .0, ss(t))
    if k == "D": return lp((-4.5, 4.9, 1.62), (-4.9, 5.5, 1.66), ss(t)), (-6.5, 8.6, 1.50), lp(36., 33., ss(t)), -.02
    if k == "E":
        y = car_y(f); return lp((1.9, y - 7.6, 1.15), (.95, y - 4.1, 1.55), ss(t * 1.05)), lp((.0, y - .6, .85), (.22, y - .2, 1.02), ss(t)), lp(38., 34., ss(t)), lp(.06, -.03, ss(t))
    if k == "F": return lp((3.3, 7.4, 1.15), (3.0, 8.3, 1.0), ss(t)), (.25, max(13.2, car_y(f) - 1.2), .95), lp(21., 56., ss(t)), lp(.0, -.06, ss(t))
    if k == "G":
        sh = .085 * math.exp(-(f - IMPACT) / 5.5); j = (math.sin(f * 2.7) * sh, math.cos(f * 3.3) * sh)
        return (7.3 - .9 * ss(t), 11.3 - 1.5 * eo(t) + j[0], .62 + j[1]), (0, 10.5 - 1.2 * eo(t) + j[0], 1.30 + j[1]), 54. + 2 * ss(t), .03
    if k == "R": return lp((-4.7, 5.2, 1.62), (-5.15, 5.9, 1.60), eo(t)), (-6.5, 8.6, 1.58), lp(40., 36., eo(t)), .03
    if k == "H" and f < 336:                     # high three-quarter: honeycomb in front, car and driver behind it (fills a 9:16 frame)
        u = ss((f - 297) / 38); return lp((4.3, 5.3, 3.5), (3.7, 5.7, 2.7), u), lp((.15, 10.55, .75), (.15, 10.35, .85), u), lp(57., 53., u), lp(.05, .01, u)
    # hard cut on the word "seperti" (f 336): a second angle inside H, on purpose
    if k == "H": u = ss((f - 336) / 38); return lp((3.9, 8.3, 1.35), (3.9, 8.9, 1.25), u), lp((.7, 8.35, .86), (.6, 8.50, .90), u), lp(36., 47., u), lp(-.04, .03, u)
    p = pop(f, 377, .05); return keys(f, [(375, (.66, -2.0, 2.10)), (394, (.66, -1.75, 2.12))]), (.40, 2.2, 1.92 + p), 34., -.045


# ---------------------------------------------------------------- acting
def acting(f):
    """-> {who: (Look, Pose, ppu)}"""
    import charpaint as C; P = C.Pose; k = shot(f); o = {}; s = math.sin; blink = lambda f0: f0 <= f < f0 + 4
    if k in "AI":
        g = f if k == "A" else f - 375 + 400; sip = ss((f - 2) / 7) * (1 - ss((f - 17) / 7)) if k == "A" else ss((f - 381) / 7)
        p = P(tilt=.05 * s(g * .11) - .06 * sip, look=(.5 * s(g * .07), .1), eyes="half", mouth="smirk", prop="mug", rh=lp((.60, 1.66), (.15, 1.84), sip), lh=(-.46, 1.22), hy=pop(f, 377, .07) if k == "I" else pop(f, 24, .03), hair_sway=.03 * s(g * .3))
        if sip > .65: p = replace(p, mouth="sip", eyes="closed", brow=.8)
        elif k == "A" and 24 <= f < 36: p = replace(p, eyes="happy", mouth="smile", brow=.5)
        elif blink(44) or blink(379): p = replace(p, eyes="closed")
        o["hero"] = (C.HERO, p, 460)
    if k == "B":
        h = abs(s((f - 55) * .58)); p = P(eyes="happy", mouth="laugh", open=.55 + .45 * h, tilt=.10 + .07 * h, hy=.035 * h, squash=.022 * h, lean=-.05 - .05 * h, rh=lp((.62, 1.30), (.86, 1.74), eo((f - 57) / 6)), lh=(-.20, 1.00 + .03 * h), point="r", hat_dy=.02 * h, brow=.8)
        o["boss"] = (C.BOSS, p, 420); r = f < 74
        o["hero"] = (C.HERO, P(tilt=-.05, look=(-.9, 0), eyes="half", mouth="flat" if r else "smirk", brow=-.1 if r else .7, prop="mug", rh=(.34, 1.42), lh=(-.5, 1.2), hy=pop(f, 74, .05)), 420)
        if blink(70): o["hero"] = (C.HERO, replace(o["hero"][1], eyes="closed"), 420)
    if k == "D":
        t = f - 121; p = P(eyes="half", mouth="smirk", brow=.9 if t > 9 else .1, tilt=-.08 + .10 * eo((t - 8) / 6), look=(.8, 0) if t > 7 else (-.5, -.5), lh=(-.50, .98), rh=lp((.50, 1.30), (.20, 1.66), eo((t - 2) / 7)), hy=pop(f, 129, .05), lean=.03)
        o["boss"] = (C.BOSS, p, 460)
    if k == "R":
        t = f - CUT["R"]; p = P(eyes="wide", mouth="o" if t < 17 else "grit", open=.8 + .2 * s(t * .9), brow=1.2, lh=lp((-.3, 1.2), (-.64, 2.02), eo(t / 5)), rh=lp((.3, 1.2), (.64, 2.02), eo(t / 5)), hat_dy=.34 * s(math.pi * cl(t / 15)), hat_rot=.5 * s(math.pi * cl(t / 15)) + .1 * cl(t / 15), hy=pop(f, CUT["R"], .10), squash=-.06 * math.exp(-t / 4) + .01 * s(t), lean=.02 * s(t * 1.7), sweat=(t / 20) % 1 + .01, look=(.25 * s(t * .8), 0))
        o["boss"] = (C.BOSS, p, 460)
    if k == "E":
        t = f - CUT["E"]; h = s(t * .42); p = P(eyes="closed", mouth="laugh", open=.5 + .5 * abs(s(t * .33)), tilt=.16 * h, hx=.05 * h, hy=.03 * abs(h), lh=(-.27, 1.24), rh=(.27, 1.24), hair_sway=.10 + .04 * s(t * .9), brow=.9)
        if t >= 44: q = t - 44; p = P(eyes="wide", mouth="o" if q < 9 else "grit", brow=1.3, lh=(-.27, 1.26), rh=(.27, 1.26), hy=pop(f, CUT["E"] + 44, .10), sweat=(q / 18) + .01, hair_sway=.12 + .05 * s(t * 1.3), tilt=.03 * s(t * 1.9))
        o["driver"] = (C.DRIVER, p, 460)
    if k in "FG":
        t = f - IMPACT; w = math.exp(-max(0, t) / 7); p = P(eyes="wide", mouth="grit" if t < 0 else "o", brow=1.3, lh=(-.27, 1.26), rh=(.27, 1.26), sweat=(f / 18) % 1, hair_sway=.1 - (.45 * w if t >= 0 else 0), tilt=(-.5 * w * math.cos(t * .5) if t >= 0 else .03 * s(f * 1.9)), hx=-.12 * w if t >= 0 else 0)
        o["driver"] = (C.DRIVER, p, 360)
    if k == "H":
        t = f - CUT["H"]; o["driver"] = (C.DRIVER, P(eyes="wide" if t < 52 else "half", mouth="grit" if t < 30 else ("o" if t < 52 else "flat"), brow=1.2 if t < 52 else -.2, lh=(-.27, 1.26), rh=(.27, 1.26), look=(-.8, 0), sweat=(t / 18) % 1 + .01, tilt=.07 * s(t * .35), hair_sway=.05 * s(t * .5)), 360)
    return {w: (L, replace(p, legs=w == "boss"), u) for w, (L, p, u) in o.items()}


def grade(f):
    T = tod(f); d = dict(haze=(.60, .78, .98), haze_d=150., ex=1.04, sat=1.17, con=.34, bloom=.25, warm=(1.03, 1.0, .96)); u = dict(haze=(1.0, .55, .32), haze_d=85., ex=1.02, sat=1.16, con=.30, bloom=.6, warm=(1.04, 1.0, .97)); n = dict(haze=(.045, .11, .34), haze_d=75., ex=1.30, sat=1.15, con=.22, bloom=.95, warm=(1., 1., 1.02))
    a, b, t = (d, u, T) if T < 1 else (u, n, T - 1); return {k: (list(lp(tuple(a[k]), tuple(b[k]), t)) if isinstance(a[k], tuple) else lp(a[k], b[k], t)) for k in a}


def _paint(a):
    import charpaint as C; L, P, ppu, path = a
    if not Path(path).exists(): C.paint(L, P, ppu, 2).save(path, compress_level=1)


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    if sys.argv[1] == "--count": print(N); sys.exit()
    W = Path(sys.argv[1]).resolve(); (W / "spr").mkdir(parents=True, exist_ok=True); fr = [int(x) for x in sys.argv[2:]] or range(N); ver = hashlib.md5((ROOT / "tools/studio_v17/charpaint.py").read_bytes()).hexdigest()[:6]
    spr, jobs = {}, {}
    for f in fr:
        spr[f] = {}
        for who, (L, P, ppu) in acting(f).items(): h = hashlib.md5(f"{ver}{L}{P}{ppu}".encode()).hexdigest()[:14]; p = str(W / "spr" / f"{who}_{h}.png"); spr[f][who] = p; jobs[p] = (L, P, ppu, p)
    with ProcessPoolExecutor(5) as ex: list(ex.map(_paint, jobs.values(), chunksize=2))
    json.dump(dict(sprites=spr, grade={f: grade(f) for f in range(N)}, words=str(EP / "audio/words.json"), tex=str(ROOT / "out/v17_cache/tex")), open(W / "meta.json", "w")); print(len(jobs), "sprites")
