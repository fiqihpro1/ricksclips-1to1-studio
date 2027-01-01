"""Studio v17 - easing helpers, day/dusk/night grades, and the step that paints sprites and writes meta.json."""
import hashlib, json, math, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]


def cl(x, a=0., b=1.): return max(a, min(b, x))
def ss(x): x = cl(x); return x * x * x * (x * (6 * x - 15) + 10)
def eo(x): return 1 - (1 - cl(x)) ** 3
def lp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a + (b - a) * t
def keys(f, ks):
    """Smooth interpolation through [(frame, value), ...]."""
    if f <= ks[0][0]: return ks[0][1]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if f <= b: return lp(x, y, ss((f - a) / (b - a)))
    return ks[-1][1]
def pop(f, f0, amp=.10, d=9.): t = f - f0; return 0. if t < 0 else amp * math.exp(-t / d * 2.2) * math.cos(t * .95)


class Throttle:
    """Keeps the renderer from outrunning the finisher (82 MB per frame). Looks only at frames still waiting."""
    def __init__(s, done, limit=12, patience=600., sleep=time.sleep, clock=time.time): s.done, s.limit, s.patience, s.sleep, s.clock, s.pending = done, limit, patience, sleep, clock, set()
    def add(s, f): s.pending.add(f)
    def wait(s):
        t, n = s.clock(), len(s.pending)
        while len(s.pending) > s.limit:
            s.pending = {g for g in s.pending if not s.done(g)}
            if len(s.pending) < n: t, n = s.clock(), len(s.pending)
            if len(s.pending) > s.limit:
                if s.clock() - t > s.patience: raise RuntimeError(f"the finisher (post.py) has not finished a frame for {s.patience:.0f} s")
                s.sleep(.3)


DAY = dict(haze=(.60, .78, .98), haze_d=150., ex=1.04, sat=1.17, con=.34, bloom=.25, warm=(1.03, 1.0, .96))
DUSK = dict(haze=(1.0, .55, .32), haze_d=85., ex=1.02, sat=1.16, con=.30, bloom=.6, warm=(1.04, 1.0, .97))
NIGHT = dict(haze=(.045, .11, .34), haze_d=75., ex=1.30, sat=1.15, con=.22, bloom=.95, warm=(1., 1., 1.02))
def grade(T):
    """T: 0 day, 1 dusk, 2 night."""
    a, b, t = (DAY, DUSK, T) if T < 1 else (DUSK, NIGHT, T - 1)
    return {k: (list(lp(a[k], b[k], t)) if isinstance(a[k], tuple) else lp(a[k], b[k], t)) for k in a}


def paint(a):
    import charpaint as C
    L, P, ppu, path = a
    if not Path(path).exists(): C.paint(L, P, ppu, 2).save(path, compress_level=1)


def prepare(work, frames, n, acting, tod, words="", cy=.705):
    from concurrent.futures import ProcessPoolExecutor
    W = Path(work).resolve(); (W / "spr").mkdir(parents=True, exist_ok=True); ver = hashlib.md5((ROOT / "tools/studio_v17/charpaint.py").read_bytes()).hexdigest()[:6]; spr, jobs = {}, {}
    for f in frames:
        spr[f] = {}
        for who, (L, P, ppu) in acting(f).items(): p = str(W / "spr" / f"{who}_{hashlib.md5(f'{ver}{L}{P}{ppu}'.encode()).hexdigest()[:14]}.png"); spr[f][who] = p; jobs[p] = (L, P, ppu, p)
    with ProcessPoolExecutor(5) as ex: list(ex.map(paint, jobs.values(), chunksize=2))
    json.dump(dict(sprites=spr, grade={f: grade(tod(f)) for f in range(n)}, words=str(words) if words and Path(words).exists() else "", tex=str(ROOT / "out/v17_cache/tex"), caption_cy=cy), open(W / "meta.json", "w")); print(len(jobs), "sprites")
