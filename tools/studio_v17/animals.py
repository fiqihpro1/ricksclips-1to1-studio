"""Painted animals with the same ink and brush as the people. Three body plans cover most species; every colour, size and
marking is a parameter, so two dogs are never the same dog. Sprites face RIGHT; flip the card to face left.
Canvas and units are those of charpaint (feet at y = 0)."""
import math
from dataclasses import dataclass, field
import numpy as np
from charpaint import INK, Brush, dark, ell, light, mix, outline, rot, spline


@dataclass
class Animal:
    kind: str = "dog"
    col: tuple = (176, 120, 72)
    col2: tuple = (244, 236, 220)
    pattern: str = ""            # spots | stripes | patches | belly | ""
    accent: tuple = (206, 60, 50)  # collar, comb, saddle
    gear: str = ""               # collar | saddle | scarf | ""
    size: float = 1.0
    seed: int = 1


@dataclass
class APose:
    walk: float = 0.0            # cycles
    stride: float = 0.0          # 0 standing .. 1 walking .. 1.6 running
    head: float = 0.0            # head raise, + up
    eyes: str = "open"           # open | half | closed | wide | angry | happy
    mouth: float = 0.0           # 0 closed .. 1 open
    tail: float = 0.0            # wag -1..1
    squash: float = 0.0
    hop: float = 0.0
    trunk: float = 0.0           # elephants: - curled in .. + raised
    wing: float = 0.0            # birds: 0 folded .. 1 open
    sweat: float = 0.0


# len, girth, leg, leg width, neck length, neck angle, head rx, ry, snout len, snout drop, ear, tail, extras
Q = {"dog": (.95, .33, .55, .12, .30, .95, .30, .27, .24, -.06, "flop", "curl", ()), "cat": (.82, .27, .42, .10, .20, .9, .29, .26, .10, -.05, "point", "long", ("whisker",)), "elephant": (1.20, .66, .62, .27, .16, .55, .48, .46, 0, 0, "fan", "thin", ("trunk", "tusk")),
     "cow": (1.20, .47, .55, .15, .26, .6, .30, .29, .26, -.10, "side", "tuft", ("horn", "udder")), "horse": (1.10, .40, .92, .13, .62, 1.0, .24, .24, .36, -.16, "point", "hair", ("mane",)), "goat": (.85, .32, .55, .10, .36, 1.0, .22, .23, .20, -.08, "side", "stub", ("horn", "goatee")),
     "pig": (1.00, .47, .32, .13, .10, .4, .34, .31, .16, -.04, "point", "curl", ("plate",)), "sheep": (.95, .46, .42, .10, .22, .7, .23, .25, .15, -.07, "side", "stub", ("wool",)), "lion": (1.05, .38, .58, .15, .26, .8, .31, .29, .18, -.06, "round", "tuft", ("ruff",)),
     "bear": (1.05, .55, .45, .21, .18, .6, .36, .33, .20, -.06, "round", "stub", ()), "rat": (.78, .27, .22, .08, .10, .5, .25, .21, .22, -.05, "round", "thin", ("whisker",)), "camel": (1.10, .40, .98, .12, .72, .85, .23, .21, .26, -.08, "point", "tuft", ("hump",)),
     "donkey": (1.00, .38, .74, .12, .46, .95, .24, .24, .30, -.13, "tall", "tuft", ("mane",)), "fox": (.90, .28, .48, .10, .24, .9, .28, .25, .24, -.05, "point", "bush", ()), "deer": (.95, .32, .90, .09, .58, 1.1, .21, .21, .22, -.07, "side", "stub", ("antler",)),
     "tiger": (1.08, .38, .56, .15, .24, .75, .33, .30, .16, -.06, "round", "long", ("whisker",)), "wolf": (1.02, .33, .62, .12, .32, .85, .29, .25, .28, -.06, "point", "bush", ()), "rabbit": (.62, .32, .24, .10, .10, .9, .27, .25, .08, -.04, "tall", "puff", ("whisker",)), "hippo": (1.20, .62, .36, .22, .08, .3, .42, .36, .34, -.08, "round", "stub", ("plate",)), "monkey": (.60, .28, .50, .10, .14, 1.2, .31, .29, .08, -.06, "round", "long", ())}
B = {"chicken": (.44, .38, .30, .5, (236, 168, 44), .14, ("comb",)), "duck": (.52, .33, .20, .5, (240, 160, 40), .22, ()), "crow": (.46, .30, .26, .35, (60, 56, 64), .22, ()), "pigeon": (.46, .32, .20, .38, (120, 110, 116), .12, ()), "penguin": (.34, .56, .10, .25, (240, 150, 40), .16, ("belly",)), "eagle": (.56, .36, .26, .35, (236, 180, 40), .20, ("hook",)), "goose": (.58, .36, .28, .95, (240, 150, 40), .20, ()), "parrot": (.36, .42, .14, .25, (60, 56, 64), .16, ("hook",)), "ostrich": (.56, .42, 1.15, 1.25, (236, 160, 90), .18, ())}
F = {"fish": (.75, .38), "shark": (1.35, .40), "whale": (1.45, .66), "dolphin": (1.15, .34)}
KINDS = tuple(Q) + tuple(B) + tuple(F)
HEIGHT = {"dog": .7, "cat": .4, "elephant": 2.9, "cow": 1.5, "horse": 1.9, "goat": .9, "pig": .8, "sheep": .9, "lion": 1.2, "bear": 1.5, "rat": .25, "camel": 2.2, "donkey": 1.4, "fox": .55, "deer": 1.5, "tiger": 1.1, "wolf": .9, "rabbit": .35, "hippo": 1.6, "monkey": .8, "chicken": .45, "duck": .4, "crow": .4, "pigeon": .32, "penguin": .8, "eagle": .8, "goose": .8, "parrot": .4, "ostrich": 2.3, "fish": .4, "shark": 1.5, "whale": 5., "dolphin": 1.2}


def eye(b, x, y, r, kind, look=.3):
    if kind in ("closed", "happy"): s = 1 if kind == "happy" else -1; b.stroke(spline([(x - r, y - r * .3 * s), (x, y + r * .5 * s), (x + r, y - r * .3 * s)]), [.014, .034, .014]); return
    k = 1.25 if kind == "wide" else 1.; e = ell(x, y, r * k, r * 1.08 * k); b.fill(e, (255, 255, 255)); q = r * (.30 if kind == "wide" else .44); b.fill(ell(x + r * look, y, q, q), INK); b.fill(ell(x + r * look - q * .3, y + q * .4, q * .32, q * .32), (255, 255, 255)); outline(b, e, .025)
    if kind == "half": l = ell(x, y, r * 1.05, r * 1.1, 20, 0, 0, .05, math.pi - .05); b.fill(l, (226, 208, 190)); b.stroke([(x - r * 1.1, y), (x + r * 1.1, y)], .032)
    if kind in ("angry", "wide"): d = -1 if kind == "angry" else .5; b.stroke(spline([(x - r * 1.1, y + r * (1.5 - .3 * d)), (x, y + r * 1.55), (x + r * 1.1, y + r * (1.5 + .5 * d))]), [.022, .042, .018])


def coat(b, sh, a, rng, seed=0, k=46, w=.048, fur=True, open_=False):
    """Base colour, markings, light from the upper left, violet shade below, short fur strokes, ink."""
    sh = np.asarray(sh); b.fill(sh, a.col); x0, y0 = sh.min(0); x1, y1 = sh.max(0); W, H = x1 - x0, y1 - y0; d = []
    if a.pattern in ("spots", "patches"):
        for _ in range(9 if a.pattern == "spots" else 5): x, y = rng.uniform(x0, x1), rng.uniform(y0, y1); r = rng.uniform(.03, .07) if a.pattern == "spots" else rng.uniform(.12, .26) * min(1, W); d.append((ell(x, y, r * 1.2, r, 20, .12, rng.uniform(0, 9)), a.col2, 255))
    if a.pattern == "stripes": d += [("s", spline([(x, y1 + .05), (x + rng.uniform(-.05, .05), (y0 + y1) / 2), (x + .05, y0 + H * .25)]), [.06, .035, .006], a.col2, 255) for x in np.arange(x0 + .05, x1, .15)]
    if a.pattern == "belly": d.append((ell((x0 + x1) / 2, y0, W * .46, H * .40), a.col2, 255))
    d += [(ell(x1 - W * .1, y0 - H * .05, W * .75, H * .52), (40, 24, 70), 70), (ell(x0 + W * .36, y1 - H * .10, W * .34, H * .13), light(a.col, .6), 110)]
    if fur:
        for _ in range(k): x, y = rng.uniform(x0, x1), rng.uniform(y0, y1); l = rng.uniform(.04, .11); d.append(("s", [(x, y), (x - l * .5, y - l * .35), (x - l, y - l * .9)], [.003, .012, .003], dark(a.col, .5) if rng.random() < .6 else light(a.col, .45), 150))
    b.clip_fill(sh, d)
    if open_: n = len(sh); b.stroke(sh, w * np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .16), .05, 1))     # no line across the joint
    else: outline(b, sh, w, seed)


def limb_strip(pts, w0, w1):
    p = np.asarray(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; n = np.stack([-t[:, 1], t[:, 0]], 1); w = np.linspace(w0, w1, len(p))[:, None]; return np.concatenate([p + n * w, (p - n * w)[::-1]])


def quad(b, a, p):
    L, G, leg, lw, nl, na, hx, hy, sn, sd, ear, tail, ex = Q[a.kind]; rng = np.random.default_rng(a.seed); by = leg + G * .82; k = min(1., 2.55 / (2 * L * .92 + nl + hx + sn + .25)); b.M = b.M @ np.array([[k, 0, -.18 * k], [0, k, 0], [0, 0, 1.]]); far = Animal(**{**a.__dict__, "col": dark(a.col, .30), "pattern": ""})
    def legs(side):
        for i, x in enumerate((-L * .62, L * .60)):
            ph = 2 * math.pi * (p.walk + (.5 if i else 0) + (.5 if side else 0)); sw = math.sin(ph) * .26 * p.stride * leg; up = max(0, math.cos(ph)) * .16 * p.stride * leg; x += .13 * (1 if side else -.2); q = spline([(x, by - G * .2), (x + sw * .35 + (.05 if i else -.05) * leg, leg * .5 + up * .7), (x + sw, .05 + up)], 8); coat(b, limb_strip(q, lw * 1.15, lw * .82), far if side else a, rng, i, 6, .040, open_=True); f = ell(x + sw + lw * .22, .045 + up, lw * 1.15, .065); b.fill(f, dark(a.col, .62)); outline(b, f, .030)
    def tl():
        x, y = -L * .93, by + G * .22; w = p.tail * .22
        T = {"curl": [(x, y), (x - .20, y + .16 + w * .4), (x - .12 + w, y + .36), (x + .02 + w, y + .30)], "long": [(x, y), (x - .34, y + .05), (x - .44 + w, y + .44), (x - .28 + w, y + .62)], "thin": [(x, y), (x - .16 + w * .4, y - .26), (x - .20 + w, y - .52)], "tuft": [(x, y), (x - .17 + w * .4, y - .24), (x - .20 + w, y - .56)], "hair": [(x, y + .05), (x - .22 + w * .4, y - .1), (x - .24 + w, y - .62)], "bush": [(x, y), (x - .32, y + .02 + w * .4), (x - .58, y + .20 + w)], "stub": [(x, y), (x - .14, y + .06 + w * .3)], "puff": [(x, y), (x - .08, y + .03)]}[tail]
        W = {"hair": (.05, .10), "bush": (.06, .15), "stub": (.07, .05), "puff": (.10, .10)}.get(tail, (.045, .028)); coat(b, limb_strip(spline(T, 8), *W), a, rng, 3, 10, .036)
        if tail == "tuft": f = ell(T[-1][0], T[-1][1] - .05, .07, .10, 20, .1); b.fill(f, dark(a.col, .5)); outline(b, f, .028)
    legs(1); tl(); nx, ny = L * .72, by + G * .30; cx, cy = nx + math.cos(na) * nl + hx * .55, ny + math.sin(na) * nl + hy * .4 + p.head * .22
    if "mane" in ex: coat(b, limb_strip(spline([(nx - .22, ny + .12), ((nx + cx) / 2 - .24, (ny + cy) / 2 + .16), (cx - hx * .6, cy + hy * .95), (cx + .06, cy + hy * 1.12)], 8), .13, .09), Animal(**{**a.__dict__, "col": a.col2 if a.pattern == "" else dark(a.col, .55), "pattern": ""}), rng, 7, 26, .034)
    body = spline([(-L * .97, by + .02), (-L * .86, by + G * .74), (-L * .30, by + G * (1.0 if "hump" not in ex else .9)), (L * .30, by + G * .94), (L * .90, by + G * .66), (L * .98, by - .02), (L * .72, by - G * .80), (0, by - G * (1.0 if a.kind in ("pig", "cow", "hippo", "bear", "elephant") else .78)), (-L * .74, by - G * .82)], 9, True)
    if "hump" in ex: coat(b, ell(-.05, by + G * .95, .34, .36, 40, .04), a, rng, 2, 20)
    if "wool" in ex:
        for t in np.linspace(0, 2 * math.pi, 17)[:-1]: coat(b, ell(L * .88 * math.cos(t), by + G * .84 * math.sin(t), .19, .17, 20, .08, t), a, rng, t, 3, .038)
        b.fill(ell(0, by, L * .86, G * .80), a.col); b.clip_fill(ell(0, by, L * .86, G * .80), [("s", ell(rng.uniform(-L * .7, L * .7), rng.uniform(by - .3, by + .3), .09, .07, 14, 0, 0, 0, 3.6), .014, dark(a.col, .35), 170) for _ in range(16)])
    else: coat(b, body, a, rng, a.seed, 70)
    if "udder" in ex: u = ell(-L * .45, by - G * .98, .15, .11); b.fill(u, (240, 168, 168)); outline(b, u, .030)
    coat(b, limb_strip(spline([(nx - .12, ny - .16), ((nx + cx) / 2, (ny + cy) / 2 - .05), (cx - hx * .25, cy - hy * .1)], 8), G * (.62 if nl < .4 else .42), hy * .62), a, rng, 4, 14, .040, open_=True); legs(0)
    if a.gear == "saddle": g = spline([(-.34, by + G * .98), (.34, by + G * .96), (.30, by + .02), (-.30, by + .02)], 5, True); b.fill(g, a.accent); b.clip_fill(g, [("s", [(-.5, by + .12), (.5, by + .12)], .05, light(a.accent, .6), 255), (ell(.3, by, .25, .5), dark(a.accent, .5), 120)]); outline(b, g, .036)
    # head
    M = b.M.copy(); b.M = M @ rot(p.head * .30, cx, cy); hc = a.col if "wool" not in ex else a.col2; ha = Animal(**{**a.__dict__, "col": hc, "pattern": a.pattern if a.pattern in ("patches", "stripes") else ""})
    if "ruff" in ex: coat(b, ell(cx - .05, cy, hx * 1.7, hy * 1.75, 60, .05, 3), Animal(col=a.col2), rng, 5, 90, .044)
    def ears(s):
        ox = .10 if s else -.10; e = {"flop": [(cx - .14 + ox, cy + hy * .8), (cx - .30 + ox, cy + hy * .6), (cx - .32 + ox, cy - hy * .5), (cx - .16 + ox, cy - hy * .55), (cx - .04 + ox, cy + hy * .4)], "point": [(cx - .20 + ox, cy + hy * .62), (cx - .16 + ox, cy + hy * 1.62), (cx + .05 + ox, cy + hy * .84)], "round": [(cx - .22 + ox, cy + hy * .8), (cx - .30 + ox, cy + hy * 1.25), (cx - .12 + ox, cy + hy * 1.42), (cx + .02 + ox, cy + hy * .95)], "side": [(cx - .18 + ox, cy + hy * .6), (cx - .48 + ox * .5, cy + hy * .72), (cx - .42 + ox * .5, cy + hy * .28), (cx - .16 + ox, cy + hy * .3)], "tall": [(cx - .18 + ox, cy + hy * .7), (cx - .24 + ox, cy + hy * 2.5), (cx - .08 + ox, cy + hy * 2.6), (cx + .02 + ox, cy + hy * .85)], "fan": [(cx - .22 + ox * .3, cy + .36), (cx - .66 + ox, cy + .48), (cx - .86 + ox, cy + .02), (cx - .62 + ox, cy - .50), (cx - .26 + ox * .3, cy - .22)]}[ear]
        q = spline(e, 7, True); coat(b, q, far if s else ha, rng, s, 10, .038); c = q.mean(0)
        if not s: b.fill(c + (q - c) * .52, mix(hc, (240, 158, 150), .55))
    if ear != "fan": ears(1)
    if "horn" in ex or "antler" in ex:
        for s in (.10, -.08): z = spline([(cx + s, cy + hy * .85), (cx + s - .05, cy + hy * 1.5), (cx + s + (.14 if "horn" in ex else -.20), cy + hy * 1.95)], 7); coat(b, limb_strip(z, .05, .016), Animal(col=(232, 220, 190)), rng, 1, 3, .030); ("antler" in ex) and b.stroke([(cx + s - .05, cy + hy * 1.5), (cx + s + .14, cy + hy * 1.8)], [.05, .02])
    coat(b, ell(cx, cy, hx, hy, 50, .02, a.seed), ha, rng, a.seed, 24)
    if sn:
        sx, sy = cx + hx * .72, cy + sd; z = spline([(sx - .12, sy + hy * .42), (sx + sn * .8, sy + hy * .26), (sx + sn, sy - .02), (sx + sn * .75, sy - hy * .36), (sx - .14, sy - hy * .50)], 8, True); coat(b, z, Animal(col=mix(hc, a.col2, .55 if a.pattern else .25)), rng, 6, 10, .042)
        if p.mouth > .05: m = ell(sx + sn * .35, sy - hy * .40 - .05 * p.mouth, sn * .42 + .05, .03 + .12 * p.mouth); b.fill(m, (110, 28, 36)); b.clip_fill(m, [(ell(sx + sn * .3, sy - hy * .46 - .12 * p.mouth, sn * .3, .06), (232, 104, 100), 255)]); outline(b, m, .028)
        else: b.stroke(spline([(sx - .04, sy - hy * .20), (sx + sn * .45, sy - hy * .26), (sx + sn * .85, sy - hy * .12)]), [.012, .028, .012])
        if "plate" in ex: q = ell(sx + sn, sy, .08, .13); b.fill(q, mix(hc, (240, 150, 150), .5)); outline(b, q, .030); [b.fill(ell(sx + sn + .01, sy + y, .018, .03), INK) for y in (-.04, .05)]
        else: b.fill(ell(sx + sn * .95, sy + hy * .14, .055, .045), (40, 28, 34))
    if "whisker" in ex: [b.stroke([(cx + hx * .8, cy - .08 - i * .03), (cx + hx * 1.5, cy - .02 - i * .09)], .010) for i in range(3)]
    if "trunk" in ex:
        t = p.trunk; z = spline([(cx + hx * .62, cy - .05), (cx + hx * 1.12, cy - .28 + .25 * max(0, t)), (cx + hx * (1.18 + .55 * max(0, t)), cy - .72 + 1.15 * max(0, t)), (cx + hx * (1.45 + .80 * t), cy - 1.02 + 1.75 * max(0, t) + .30 * max(0, -t))], 9); coat(b, limb_strip(z, .20, .075), ha, rng, 5, 12); [b.stroke([z[i] + np.array([-.11, .02]) * (1 - i / 32), z[i] + np.array([.10, -.02]) * (1 - i / 32)], .012, dark(hc, .45)) for i in range(5, 27, 4)]
        if p.mouth > .05: m = ell(cx + hx * .46, cy - .36, .11, .03 + .09 * p.mouth); b.fill(m, (110, 28, 36)); outline(b, m, .028)
        if "tusk" in ex: z = spline([(cx + hx * .52, cy - .24), (cx + hx * .86, cy - .46), (cx + hx * 1.16, cy - .38)], 7); coat(b, limb_strip(z, .055, .014), Animal(col=(250, 244, 226)), rng, 1, 0, .030)
    ears(0) ; "goatee" in ex and coat(b, spline([(cx + .12, cy - hy * .8), (cx + .24, cy - hy * .8), (cx + .16, cy - hy * 1.6)], 5, True), Animal(col=a.col2), rng, 0, 6, .028)
    r = .105 if a.kind != "elephant" else .10; eye(b, cx + hx * .18, cy + hy * .22, r, p.eyes); eye(b, cx + hx * .18 + r * 2.0, cy + hy * .24, r * .86, p.eyes)
    if p.sweat: q = spline([(cx - hx * .5, cy + hy * 1.1), (cx - hx * .5 + .04, cy + hy * .9), (cx - hx * .5, cy + hy * .8), (cx - hx * .5 - .04, cy + hy * .9)], 5, True); b.fill(q, (128, 204, 246)); outline(b, q, .016)
    b.M = M
    if a.gear in ("collar", "scarf"): z = spline([(nx + .02, ny + .22), (nx + .16, ny - .02), (nx + .18, ny - .26)], 6); coat(b, limb_strip(z + np.array([math.cos(na) * nl * .3, math.sin(na) * nl * .3]), .055, .055), Animal(col=a.accent), rng, 2, 0, .030)


def bird(b, a, p):
    bx, by_, leg, nk, bc, bl, ex = B[a.kind]; rng = np.random.default_rng(a.seed); k = min(1.25, 2.4 / (leg + 2 * by_ + nk * .6 + .5)); b.M = b.M @ np.diag([k, k, 1.]); cy = leg + by_; hx, hy = bx * .72, cy + by_ * .55 + nk * .55 + p.head * .12; hr = .22 if a.kind != "ostrich" else .18
    for i, x in enumerate((-.10, .12)): sw = math.sin(2 * math.pi * (p.walk + i * .5)) * .18 * p.stride; up = max(0, math.cos(2 * math.pi * (p.walk + i * .5))) * .12 * p.stride; q = spline([(x, cy - by_ * .7), (x - .04 + sw * .4, leg * .5 + up), (x + sw, .03 + up)], 6); b.stroke(q, .070); b.stroke(q, .034, bc); [b.stroke([(x + sw, .035 + up), (x + sw + dx, .02 + up)], [.05, .03]) for dx in (.13, .10, -.08)]
    coat(b, spline([(-bx * .8, cy + .08), (-bx * 1.55, cy + by_ * .75 + p.tail * .1), (-bx * 1.65, cy + by_ * .35), (-bx * .8, cy - by_ * .3)], 6, True), Animal(col=dark(a.col, .2)), rng, 1, 12, .038)
    coat(b, limb_strip(spline([(bx * .35, cy + by_ * .25), (bx * .62, (cy + hy) / 2 + .05), (hx, hy)], 8), by_ * .52, hr * .72), a, rng, 2, 10, .040, open_=True); bod = Animal(**{**a.__dict__, "pattern": "belly" if "belly" in ex else a.pattern}); coat(b, ell(0, cy, bx, by_, 50, .03, a.seed, 0), bod, rng, a.seed, 46)
    w = p.wing; wg = spline([(bx * .30, cy + by_ * .35), (-bx * .2, cy + by_ * (.45 + 1.5 * w)), (-bx * (.95 + .5 * w), cy + by_ * (.05 + 2.1 * w)), (-bx * (.75 + .3 * w), cy - by_ * (.25 - 1.3 * w)), (bx * .05, cy - by_ * .35)], 8, True); coat(b, wg, Animal(col=dark(a.col, .16) if a.pattern == "" else a.col2), rng, 4, 22, .040)
    be = spline([(hx + hr * .7, hy + .07), (hx + hr + bl, hy - (.02 if "hook" not in ex else .07)), (hx + hr * .7, hy - .05)], 5, True); b.fill(be, bc); outline(b, be, .030)
    if p.mouth > .05: m = spline([(hx + hr * .7, hy - .04), (hx + hr + bl * .8, hy - .06 - .10 * p.mouth), (hx + hr * .6, hy - .10 - .05 * p.mouth)], 5, True); b.fill(m, dark(bc, .2)); outline(b, m, .026)
    coat(b, ell(hx, hy, hr, hr, 40, .02), a, rng, 3, 14)
    if "comb" in ex: [(b.fill(e, a.accent), outline(b, e, .026)) for e in (ell(hx - .10 + i * .09, hy + hr * 1.02, .065, .085) for i in range(3))]; e = ell(hx + hr * .7, hy - .16, .05, .08); b.fill(e, a.accent); outline(b, e, .024)
    be = spline([(hx + hr * .55, hy + .07), (hx + hr + bl, hy - (.0 if "hook" not in ex else .06)), (hx + hr * .55, hy - .04)], 5, True); b.fill(be, bc); outline(b, be, .028); eye(b, hx + .05, hy + .05, .085, p.eyes)


def swimmer(b, a, p):
    L, G = F[a.kind]; rng = np.random.default_rng(a.seed); k = min(1., 1.5 / (L + .25)); b.M = b.M @ np.array([[k, 0, 0], [0, k, .25], [0, 0, 1.]]); cy = G + .25; w = math.sin(2 * math.pi * p.walk) * .12
    coat(b, spline([(-L * .85, cy + .02), (-L * 1.20, cy + .34 + w), (-L * 1.05, cy + w), (-L * 1.20, cy - .26 + w), (-L * .8, cy - .06)], 6, True), a, rng, 1, 8); coat(b, spline([(-.12, cy + G * .8), (-.22, cy + G * 1.55), (.24, cy + G * .86)], 6, True), a, rng, 2, 6)
    coat(b, spline([(-L * .92, cy + w * .4), (-L * .3, cy + G * .88), (L * .45, cy + G * .86), (L * (1.05 if a.kind != "shark" else 1.15), cy + .04), (L * .55, cy - G * .78), (-L * .25, cy - G * .74)], 9, True), Animal(**{**a.__dict__, "pattern": a.pattern or "belly"}), rng, a.seed, 40)
    coat(b, spline([(.12, cy - G * .3), (-.20, cy - G * 1.3 - w), (-.02, cy - G * .55)], 6, True), a, rng, 3, 5); m = p.mouth
    if m > .05: q = spline([(L * .92, cy - .06), (L * .60, cy - G * .20), (L * .62, cy - G * (.34 + .4 * m)), (L * .95, cy - G * (.14 + .2 * m))], 6, True); b.fill(q, (110, 28, 36)); outline(b, q, .030); a.kind == "shark" and [b.fill([(x, cy - G * .17), (x + .06, cy - G * .17), (x + .03, cy - G * .32)], (255, 255, 250)) for x in np.arange(L * .66, L * .9, .07)]
    else: b.stroke(spline([(L * .94, cy - .06), (L * .72, cy - G * .24), (L * .52, cy - G * .14)]), [.012, .030, .012])
    eye(b, L * .58, cy + G * .28, .085 if a.kind != "whale" else .07, p.eyes); a.kind == "shark" and [b.stroke(spline([(x, cy + .12), (x - .03, cy), (x, cy - .12)]), .016) for x in (.28, .36, .44)]


def paint(a, p, ppu=300., ss=2):
    b = Brush(ppu, ss); b.M = np.array([[1 + .5 * p.squash, 0, 0], [0, 1 - p.squash, p.hop], [0, 0, 1.]]); (quad if a.kind in Q else bird if a.kind in B else swimmer)(b, a, p); return b.out()
