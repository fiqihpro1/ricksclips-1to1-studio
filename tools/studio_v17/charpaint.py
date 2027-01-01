#!/usr/bin/env python3
"""Studio v17 - hand-painted 2D characters, drawn as RGBA sprites that stand on cards INSIDE the 3D world.

Why: the v13-v16 characters were rendered in a second pass and pasted over the world, so a driver could show
through a bonnet and nothing in the world could stand in front of them. A sprite on a card is occluded, lit and
shadowed by the same renderer as everything else.

Unit: 1.0 = head diameter. Origin = ground between the feet, +y up. Sprite spans x -1.7..1.7, y -0.25..3.55.
"""
from __future__ import annotations
import math, sys
from dataclasses import dataclass, field
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

INK = (38, 24, 26)
X0, X1, Y0, Y1 = -1.7, 1.7, -0.25, 3.55


@dataclass
class Look:
    hair: str = "messy"            # messy | spiky | bald_side | none
    hair_col: tuple = (176, 112, 52)
    hat: str = ""                  # hardhat
    hat_col: tuple = (250, 250, 246)
    top: str = "vest"              # vest | suit | hoodie
    top_col: tuple = (244, 120, 32)
    under_col: tuple = (52, 74, 122)
    legs_col: tuple = (52, 36, 36)
    boots: tuple = (122, 78, 44)
    mustache: bool = False
    beard: bool = False
    brow_w: float = 0.05
    skin: tuple = (255, 251, 244)
    glasses: str = ""              # round | square | sun | goggles | patch
    beard_kind: str = ""           # full | goatee
    accent: tuple = (236, 196, 70) # trims, bands, buttons
    girth: float = 1.0
    long: bool = False             # robe or dress that hides the legs
    seed: int = 1


@dataclass
class Pose:
    tilt: float = 0.0              # head roll, rad
    hx: float = 0.0                # head offset
    hy: float = 0.0
    lean: float = 0.0              # torso lean, rad
    squash: float = 0.0            # + = squashed
    look: tuple = (0.0, 0.0)
    eyes: str = "open"             # open | half | closed | happy | wide | angry
    brow: float = 0.0              # + raised, - angry
    mouth: str = "smile"           # smile | flat | laugh | o | grit | smirk | sip | snore | frown
    open: float = 1.0
    lh: tuple = (-0.72, 1.05)      # hands (image left / right)
    rh: tuple = (0.72, 1.05)
    step: float = 0.0              # leg swing
    prop: str = ""                 # mug | clipboard
    sweat: float = 0.0
    hat_dy: float = 0.0
    hat_rot: float = 0.0
    hair_sway: float = 0.0
    point: str = ""                # l | r : that hand points
    legs: bool = True              # False when seated, so no shoes show under a car


class Brush:
    def __init__(self, ppu: float, ss: int = 2):
        self.s = ppu * ss; self.ss = ss
        self.w = int(round((X1 - X0) * self.s)); self.h = int(round((Y1 - Y0) * self.s))
        self.im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im)
        self.M = np.eye(3)

    def P(self, pts):
        p = np.asarray(pts, float).reshape(-1, 2)
        q = p @ self.M[:2, :2].T + self.M[:2, 2]
        return np.stack([(q[:, 0] - X0) * self.s, (Y1 - q[:, 1]) * self.s], 1)

    def fill(self, pts, col, a=255):
        q = [tuple(v) for v in self.P(pts)]
        if a >= 255: self.d.polygon(q, fill=(*col, 255)); return
        p = np.array(q); x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 2, (self.w, self.h))
        if x1 <= x0 or y1 <= y0: return
        bx = (int(x0), int(y0), int(x1), int(y1)); lay = Image.new("RGBA", (bx[2] - bx[0], bx[3] - bx[1]), (*col, 0)); ImageDraw.Draw(lay).polygon([tuple(v) for v in p - (x0, y0)], fill=(*col, a))
        self.im.paste(Image.alpha_composite(self.im.crop(bx), lay), bx[:2]); self.d = ImageDraw.Draw(self.im)

    def clip_fill(self, shape, draws):
        """draws = [(pts, col, alpha) | ('s', pts, width, col, alpha)] painted only inside `shape` (works on its bounding box)."""
        q = self.P(shape); x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, (self.w, self.h))
        if x1 <= x0 or y1 <= y0: return
        sz = (int(x1 - x0), int(y1 - y0)); off = np.array([x0, y0]); m = Image.new("L", sz, 0); ImageDraw.Draw(m).polygon([tuple(v) for v in q - off], fill=255)
        lay = self.im.crop((int(x0), int(y0), int(x1), int(y1))).convert("RGB"); dd = ImageDraw.Draw(lay, "RGBA"); P = self.P
        self.P = lambda pts: P(pts) - off
        for dr in draws:
            if isinstance(dr[0], str):
                if dr[4] >= 250: self._stroke(dd, dr[1], dr[2], (*dr[3], 255))
                else: self._stroke(dd, dr[1], dr[2], (*dr[3], dr[4]), dots=False)
            else: dd.polygon([tuple(v) for v in self.P(dr[0])], fill=(*dr[1], dr[2]))
        del self.P
        self.im.paste(lay, (int(x0), int(y0)), m); self.d = ImageDraw.Draw(self.im)

    def _stroke(self, d, pts, width, col, dots=True):
        q = self.P(pts); n = len(q)
        w = np.broadcast_to(np.asarray(width, float), (n,)) if np.ndim(width) == 0 or len(width) == n else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(width)), width)
        r = w * self.s / 2
        t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
        nn = np.stack([-t[:, 1], t[:, 0]], 1)
        d.polygon([tuple(v) for v in np.concatenate([q + nn * r[:, None], (q - nn * r[:, None])[::-1]])], fill=col)
        for (x, y), k in zip(q, r) if dots else ():
            if k > 0.6: d.ellipse([x - k, y - k, x + k, y + k], fill=col)

    def stroke(self, pts, width, col=INK, a=255): self._stroke(self.d, pts, width, (*col, a))

    def out(self):
        return self.im.resize((self.w // self.ss, self.h // self.ss), Image.LANCZOS)


def spline(ctrl, n=14, closed=False):
    c = np.asarray(ctrl, float); k = len(c); out = []
    idx = range(k if closed else k - 1)
    g = (lambda i: c[i % k]) if closed else (lambda i: c[min(max(i, 0), k - 1)])
    for i in idx:
        p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2); t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed: out.append(c[-1:])
    return np.concatenate(out)


def ell(cx, cy, rx, ry, n=56, wob=0.0, seed=0, a0=0.0, a1=2 * math.pi):
    t = np.linspace(a0, a1, n); r = 1 + wob * (np.sin(2 * t + seed) * .6 + np.sin(3 * t + seed * 2.3) * .4)
    return np.stack([cx + rx * r * np.cos(t), cy + ry * r * np.sin(t)], 1)


def mix(a, b, t): return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))
def dark(c, t): return mix(c, (30, 20, 44), t)
def light(c, t): return mix(c, (255, 246, 222), t)


def outline(b: Brush, pts, w=0.05, seed=0):
    """Closed ink line whose weight breathes like a nib: heavy lower-right, thin upper-left."""
    p = np.asarray(pts); c = p.mean(0); d = p - c; d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
    k = 1 + 0.42 * (d @ np.array([0.55, -0.83])) + 0.10 * np.sin(np.linspace(0, 21, len(p)) + seed)
    b.stroke(np.concatenate([p, p[:1]]), np.append(w * k, w * k[0]))


def rot(deg_or_rad, cx, cy, tx=0, ty=0, sx=1, sy=1):
    c, s = math.cos(deg_or_rad), math.sin(deg_or_rad)
    T = np.array([[1, 0, cx + tx], [0, 1, cy + ty], [0, 0, 1.]]); R = np.array([[c * sx, -s * sy, 0], [s * sx, c * sy, 0], [0, 0, 1.]])
    U = np.array([[1, 0, -cx], [0, 1, -cy], [0, 0, 1.]]); return T @ R @ U


# ------------------------------------------------------------------ parts
def hair(b: Brush, L: Look, back: bool, sway: float):
    rng = np.random.default_rng(L.seed); c = L.hair_col
    if L.hair not in ("messy", "spiky", "bald_side", "none") or L.hat not in ("", "hardhat"):
        import wardrobe; return wardrobe.hair(b, L, back, sway)
    if L.hair == "none" or L.hat:
        if L.hat and not back:            # sideburns under the hat
            for sx in (-1, 1):
                b.fill(spline([(sx * .47, .12), (sx * .535, .02), (sx * .50, -.13), (sx * .43, .02)], closed=True), c)
                b.stroke(spline([(sx * .49, .12), (sx * .545, .0), (sx * .49, -.14)]), [.03, .034, .01])
        return
    if L.hair == "messy":
        tips = [(-.60, .02), (-.67, .22), (-.58, .36), (-.64, .55), (-.40, .60), (-.30, .76), (-.08, .68), (.12, .83), (.24, .67), (.47, .70), (.49, .51), (.68, .42), (.58, .24), (.66, .05)]
    else:  # spiky
        tips = [(-.57, -.02), (-.63, .24), (-.52, .36), (-.44, .74), (-.24, .58), (-.02, .66), (.16, .60), (.50, .86), (.47, .56), (.66, .48), (.60, .24), (.64, -.06)]
    tips = np.array(tips, float); tips[:, 0] += sway * np.clip(tips[:, 1], 0, 1)
    if back:
        return
    poly = []
    for i, t in enumerate(tips):
        poly.append(t)
        if i < len(tips) - 1:
            m = (t + tips[i + 1]) / 2; poly.append(m * 0.90)
    front = [(.50, .10), (.43, .24), (.33, .17), (.22, .30), (.06, .21), (-.08, .32), (-.22, .20), (-.35, .27), (-.45, .10), (-.49, -.05)]
    shape = np.concatenate([np.array(poly), np.array(front)])
    draws = [(ell(.22, .12, .62, .40), dark(c, .34), 190), (ell(-.20, .58, .46, .24), light(c, .26), 150)]
    for i in range(64):                     # brush hairs: root on the crown, flicking outwards
        a = rng.uniform(.10, math.pi - .10); r0 = rng.uniform(.30, .52); r1 = r0 + rng.uniform(.16, .34)
        p0 = np.array([r0 * math.cos(a) * 1.05, .06 + r0 * math.sin(a)]); p1 = np.array([r1 * math.cos(a + .18) * 1.08, .06 + r1 * math.sin(a + .18)])
        m = (p0 + p1) / 2 + rng.normal(0, .025, 2); col = dark(c, rng.uniform(.25, .62)) if rng.random() < .62 else light(c, rng.uniform(.2, .5))
        draws.append(("s", spline([p0, m, p1], 7), [.004, rng.uniform(.010, .022), .003], col, 215))
    b.fill(shape, c); b.clip_fill(shape, draws)
    for i in range(len(poly) - 1):
        b.stroke([poly[i], poly[i + 1]], [.046 if i % 2 else .034, .034 if i % 2 else .046])
    for i in range(len(front) - 1):
        b.stroke([front[i], front[i + 1]], [.026, .026])
    b.stroke([front[-1], poly[0]], .036); b.stroke([poly[-1], front[0]], .036)
    b.stroke(spline([(.30, .62), (.46, .50), (.545, .34)]), [.004, .022, .004], (255, 250, 236))  # rim glint


def hardhat(b: Brush, L: Look, dy, r):
    M = b.M.copy(); b.M = M @ rot(r, 0, .3, 0, dy); c = L.hat_col
    dome = np.concatenate([spline([(-.56, .17), (-.53, .44), (-.32, .66), (0, .73), (.32, .66), (.53, .44), (.56, .17)], 10), spline([(.56, .17), (0, .09), (-.56, .17)], 8)])
    b.fill(dome, c)
    b.clip_fill(dome, [(ell(.42, .22, .34, .50), dark(c, .30), 170), (ell(-.26, .58, .20, .09), (255, 255, 255), 210),
                       ("s", spline([(-.12, .70), (-.15, .44), (-.13, .12)]), .020, dark(c, .5), 200), ("s", spline([(.12, .70), (.15, .44), (.13, .12)]), .020, dark(c, .5), 200),
                       ("s", spline([(.25, .60), (.38, .48), (.46, .30)]), [.004, .016, .004], dark(c, .55), 190), ("s", spline([(-.46, .26), (-.40, .30), (-.33, .28)]), .012, dark(c, .45), 190),
                       ("s", spline([(.29, .28), (.34, .24), (.40, .27)]), .010, dark(c, .5), 190)])
    outline(b, dome, .048)
    brim = np.concatenate([spline([(-.66, .15), (-.30, .235), (0, .25), (.30, .235), (.66, .15)], 9), spline([(.66, .15), (.30, .125), (0, .135), (-.30, .125), (-.66, .15)], 9)])
    b.fill(brim, dark(c, .10)); b.clip_fill(brim, [("s", spline([(-.5, .19), (0, .235), (.3, .22)]), .018, (255, 255, 255), 190)]); outline(b, brim, .036)
    b.fill(ell(0, .42, .088, .088), (222, 66, 40)); b.stroke(ell(0, .42, .088, .088), .018); b.stroke([(-.04, .42), (.04, .42)], .022, (255, 244, 220)); b.stroke([(0, .38), (0, .46)], .022, (255, 244, 220))
    b.M = M


def face(b: Brush, L: Look, p: Pose):
    lx, ly = p.look[0] * .10, p.look[1] * .07; ey = .02 + ly; sep = .175
    for sx in (-1, 1):                       # blush
        b.fill(ell(sx * .30 + lx, -.14 + ly, .085, .05), (246, 176, 158), 92)
    for sx in (-1, 1):
        cx = sx * sep + lx * 1.15; rx, ry = .118, .128
        if p.eyes == "wide": rx, ry = .138, .155
        if p.eyes in ("closed", "happy"):
            s = 1 if p.eyes == "happy" else -1
            b.stroke(spline([(cx - .095, ey - .03 * s), (cx, ey + .045 * s), (cx + .095, ey - .03 * s)]), [.016, .036, .016])
            if p.eyes == "closed": b.stroke(spline([(cx - .05, ey - .085), (cx, ey - .10), (cx + .05, ey - .085)]), [.004, .013, .004])
        else:
            e = ell(cx, ey, rx, ry, wob=.03, seed=sx); b.fill(e, (255, 255, 255))
            pr = .034 if p.eyes == "wide" else .046
            px, py = cx + p.look[0] * .055, ey + p.look[1] * .055 - (.02 if p.eyes == "half" else 0)
            b.fill(ell(px, py, pr, pr * 1.08), INK); b.fill(ell(px - pr * .3, py + pr * .4, pr * .3, pr * .3), (255, 255, 255))
            outline(b, e, .027)
            if p.eyes == "half":
                lid = np.concatenate([ell(cx, ey, rx * 1.02, ry * 1.02, 20, a0=.06, a1=math.pi - .06)]); b.fill(lid, (250, 236, 222)); b.stroke(lid, .024); b.stroke([(cx - rx * 1.05, ey + .01), (cx + rx * 1.05, ey + .01)], .034)
            if p.eyes == "angry":
                b.fill([(cx - sx * .17, ey + .06), (cx + sx * .17, ey + .19), (cx + sx * .1, ey + .25), (cx - sx * .17, ey + .25)], (255, 250, 242))
        by = ey + (.20 if p.eyes != "wide" else .235) + p.brow * .05; k = -.075 if p.eyes == "angry" or p.brow < -.4 else (.03 * p.brow)
        b.stroke(spline([(cx - sx * .11, by + k), (cx, by + .028), (cx + sx * .12, by - k * .7 - .012)]), [L.brow_w * .7, L.brow_w, L.brow_w * .35], dark(L.hair_col, .55))
    mx, my = lx, -.245 + ly * .9; o = max(.08, p.open); m = p.mouth
    if L.mustache: my -= .035
    if m in ("smile", "smirk", "flat", "frown"):
        q = {"smile": [(-.14, .03), (-.05, -.035), (.06, -.035), (.15, .035)], "smirk": [(-.12, -.01), (-.02, -.03), (.08, -.01), (.17, .06)],
             "flat": [(-.11, 0), (0, .004), (.11, -.004)], "frown": [(-.12, -.04), (0, .03), (.12, -.04)]}[m]
        b.stroke(spline([(mx + x, my + y) for x, y in q]), [.016, .034, .034, .016])
        if m in ("smile", "smirk"): b.stroke(spline([(mx + .13, my + .065), (mx + .18, my + .06), (mx + .195, my + .02)]), [.006, .018, .006])
    elif m in ("laugh", "o", "snore", "sip"):
        if m == "laugh":
            h = .09 + .15 * o; s = np.concatenate([spline([(mx - .20, my + .055), (mx, my + .035), (mx + .20, my + .055)], 9), spline([(mx + .20, my + .055), (mx + .13, my - h * .8), (mx, my - h), (mx - .13, my - h * .8), (mx - .20, my + .055)], 9)])
        elif m == "o": s = ell(mx, my - .03 * o, .075 + .03 * o, .06 + .11 * o, wob=.05)
        elif m == "snore": s = ell(mx + .03, my, .045 + .03 * o, .03 + .06 * o)
        else: s = ell(mx, my, .035, .03)
        b.fill(s, (104, 26, 34))
        if m == "laugh":
            b.clip_fill(s, [([(mx - .19, my + .08), (mx + .19, my + .08), (mx + .155, my - .012), (mx - .155, my - .012)], (255, 253, 246), 255), (ell(mx, my - .09 - .15 * o, .12, .085), (226, 92, 86), 255)])
        elif m == "o": b.clip_fill(s, [(ell(mx, my - .03 - .13 * o, .08, .055), (226, 92, 86), 255)])
        outline(b, s, .030)
    elif m == "grit":
        s = spline([(mx - .17, my + .01), (mx - .13, my + .075), (mx, my + .08), (mx + .13, my + .075), (mx + .17, my), (mx + .13, my - .07), (mx, my - .075), (mx - .13, my - .07)], 6, True)
        b.fill(s, (255, 252, 242)); b.clip_fill(s, [("s", [(mx - .2, my), (mx + .2, my)], .014, INK, 255)] + [("s", [(mx + x, my - .1), (mx + x, my + .1)], .013, INK, 255) for x in (-.10, -.035, .035, .10)]); outline(b, s, .030)
    if L.mustache:
        y = my + .085
        for sx in (-1, 1):
            s = spline([(mx, y + .02), (mx + sx * .10, y + .045), (mx + sx * .21, y - .005), (mx + sx * .245, y + .02), (mx + sx * .18, y - .055), (mx + sx * .07, y - .04)], 6, True)
            b.fill(s, L.hair_col); b.clip_fill(s, [("s", spline([(mx + sx * .02, y + .01), (mx + sx * .1, y + .01), (mx + sx * .2, y - .02)]), .012, light(L.hair_col, .4), 220)]); outline(b, s, .020)
    if p.sweat > 0:
        for i, (sx, sy) in enumerate([(.40, .14), (-.42, .05)]):
            t = (p.sweat * 1.0 + i * .5) % 1; x, y = sx + .04 * sx, sy - .22 * t
            s = spline([(x, y + .085), (x + .034, y), (x, y - .035), (x - .034, y)], 6, True); b.fill(s, (128, 204, 246)); outline(b, s, .016)


def torso(b: Brush, L: Look):
    if L.top not in ("vest", "suit", "hoodie"):
        import wardrobe; return wardrobe.torso(b, L)
    c = L.top_col; u = L.under_col; rng = np.random.default_rng(L.seed + 9)
    sh = spline([(-.20, 1.66), (-.31, 1.45), (-.375, 1.10), (-.37, .82), (-.24, .66), (0, .62), (.25, .66), (.385, .83), (.385, 1.12), (.31, 1.46), (.20, 1.66), (0, 1.70)], 8, True)
    base = u if L.top == "vest" else c; b.fill(sh, base); dr = []
    if L.top == "vest":
        for sx in (-1, 1): dr.append(([(sx * .06, 1.45), (sx * .16, 1.75), (sx * .5, 1.75), (sx * .5, .70), (sx * .05, .70)], c, 255))
        for y in (1.20, .92):
            dr += [("s", spline([(-.45, y + .03), (0, y - .03), (.45, y + .03)]), .125, (236, 224, 60), 255), ("s", spline([(-.45, y + .03), (0, y - .03), (.45, y + .03)]), .068, (232, 236, 238), 255)]
        for sx in (-1, 1): dr.append(("s", spline([(sx * .22, 1.72), (sx * .235, 1.4), (sx * .22, 1.22)]), .075, (232, 236, 238), 255))
        dr += [("s", [(0, 1.48), (0, .6)], .020, dark(c, .65), 255), (ell(.20, 1.36, .07, .05), (250, 246, 236), 255)]
    elif L.top == "suit":
        dr += [([(-.13, 1.75), (.13, 1.75), (.02, 1.12)], (250, 248, 244), 255), ([(-.04, 1.66), (.04, 1.66), (.062, 1.25), (0, 1.15), (-.062, 1.25)], (204, 42, 40), 255),
               ("s", spline([(-.14, 1.72), (-.17, 1.5), (.0, 1.12)]), [.03, .07, .02], light(c, .12), 255), ("s", spline([(.14, 1.72), (.17, 1.5), (.0, 1.12)]), [.03, .07, .02], light(c, .12), 255),
               ("s", [(.005, 1.12), (.01, .6)], .016, dark(c, .7), 255), (ell(.045, 1.0, .018, .018), (228, 186, 84), 255), (ell(.05, .86, .018, .018), (228, 186, 84), 255), ("s", [(.17, 1.30), (.28, 1.33)], .022, (250, 248, 244), 255)]
    else:
        dr += [("s", spline([(-.3, 1.62), (0, 1.47), (.3, 1.62)]), .12, light(c, .18), 255), ("s", [(0, 1.5), (0, .6)], .016, dark(c, .6), 255), ("s", spline([(-.23, .78), (-.18, 1.0), (.18, 1.0), (.23, .78)]), .016, dark(c, .55), 255),
               ("s", [(-.07, 1.47), (-.085, 1.22)], .018, (250, 246, 236), 255), ("s", [(.07, 1.47), (.08, 1.25)], .018, (250, 246, 236), 255)]
    dr += [(spline([(.10, 1.75), (.24, 1.3), (.20, .9), (.02, .55), (.6, .5), (.6, 1.75)], 8, True), (34, 22, 60), 78), (spline([(-.5, 1.6), (-.27, 1.5), (-.315, 1.1), (-.29, .8), (-.5, .8)], 8, True), (255, 240, 205), 74)]
    for i in range(9):                       # folds and brush ticks
        x, y = rng.uniform(-.30, .30), rng.uniform(.70, 1.5); l = rng.uniform(.05, .13)
        dr.append(("s", spline([(x, y), (x + l * .6, y - l * .35), (x + l, y - l * .2)]), [.003, .015, .003], dark(base, .7), 170))
    b.clip_fill(sh, dr); outline(b, sh, .050, L.seed)


def limb(a, h, bend, n=12):
    a, h = np.array(a, float), np.array(h, float); d = h - a; l = np.linalg.norm(d) + 1e-9; nrm = np.array([-d[1], d[0]]) / l
    s = max(0.0, 1.0 - l / .98) * .46 + .035; return spline([a, a + d * .5 + nrm * s * bend, h], n)


def hand(b: Brush, h, a_from, glove, point):
    h = np.array(h); d = h - np.array(a_from); ang = math.atan2(d[1], d[0]); M = b.M.copy(); b.M = M @ np.array([[math.cos(ang), -math.sin(ang), h[0]], [math.sin(ang), math.cos(ang), h[1]], [0, 0, 1.]])
    if point:
        f = spline([(.02, .028), (.17, .024), (.20, 0), (.17, -.026), (.02, -.03)], 6, True); b.fill(f, glove); outline(b, f, .024)
    s = spline([(-.065, .055), (.02, .085), (.095, .045), (.10, -.035), (.03, -.082), (-.06, -.055)], 7, True); b.fill(s, glove); outline(b, s, .030)
    t = spline([(.0, .05), (.035, .125), (.075, .11), (.055, .04)], 6, True); b.fill(t, glove); outline(b, t, .020)
    for y in (.018, -.022): b.stroke([(.052, y), (.094, y)], [.006, .012])
    b.M = M


def mug(b: Brush, x, y, t=0.0):
    M = b.M.copy(); b.M = M @ rot(t, x, y)
    b.stroke(spline([(x + .10, y + .07), (x + .20, y + .05), (x + .19, y - .05), (x + .10, y - .07)]), .062); b.stroke(spline([(x + .10, y + .07), (x + .19, y + .045), (x + .18, y - .05), (x + .10, y - .07)]), .026, (246, 242, 232))
    s = np.array([(x - .125, y + .13), (x + .125, y + .13), (x + .112, y - .13), (x - .112, y - .13)]); b.fill(s, (246, 242, 232))
    b.clip_fill(s, [([(x + .05, y + .2), (x + .2, y + .2), (x + .2, y - .2), (x + .06, y - .2)], (120, 110, 150), 90), ("s", [(x - .2, y - .03), (x + .2, y - .03)], .06, (206, 52, 40), 255)])
    b.stroke(np.concatenate([s, s[:1]]), .028); b.fill(ell(x, y + .13, .125, .030), (84, 48, 30)); b.stroke(ell(x, y + .13, .125, .030), .022); b.M = M


# ------------------------------------------------------------------ whole character
def paint(L: Look, p: Pose, ppu=300.0, ss=2) -> Image.Image:
    b = Brush(ppu, ss); A = rot(0, 0, 0, sx=1 + .5 * p.squash, sy=1 - p.squash); T = A @ rot(p.lean, 0, .66)
    b.M = A                                             # legs
    for sx in ((-1, 1) if p.legs else ()):
        sw = p.step * sx; f = (sx * .19 + .30 * sw, .07 + max(0, sw) * .10); hip = (sx * .15, .72)
        pts = limb(hip, f, -sx * .6); b.stroke(pts, .088, INK); b.stroke(pts[1:-1], .034, L.legs_col)
        x, y = f; bt = spline([(x - .07, y + .13), (x + .065, y + .13), (x + .075, y + .03), (x + .075 + .09 * max(sx, .25), y + .01), (x + .07 + .09 * max(sx, .25), y - .07), (x - .09 + .09 * min(sx, -.05), y - .07), (x - .085 + .05 * min(sx, 0), y + .01)], 5, True)
        b.fill(bt, L.boots); b.clip_fill(bt, [([(x - .3, y - .045), (x + .3, y - .045), (x + .3, y - .1), (x - .3, y - .1)], (244, 234, 214), 255), ("s", [(x - .02, y + .09), (x + .05, y + .07)], .014, light(L.boots, .6), 255), ("s", [(x - .02, y + .05), (x + .05, y + .03)], .014, light(L.boots, .6), 255)]); outline(b, bt, .032)
    b.M = T
    slv = L.under_col if L.top == "vest" else L.top_col; glove = {"vest": (250, 196, 72)}.get(L.top, mix(L.skin, (252, 246, 238), .5) if L.skin != (255, 251, 244) else (252, 246, 238))
    sh = {-1: (-.27, 1.44), 1: (.27, 1.44)}; H = {-1: p.lh, 1: p.rh}
    front = {s: abs(H[s][0]) < .30 or H[s][1] > 1.60 or p.prop for s in (-1, 1)}
    def arm(s):
        pts = limb(sh[s], H[s], (1 if s < 0 else -1)); b.stroke(pts, .098); b.stroke(pts[:-1], .044, slv)
        b.stroke(pts[:-1] + np.array([-.008, .010]), .012, light(slv, .35)); hand(b, H[s], pts[-3], glove, p.point == ("l" if s < 0 else "r"))
    for s in (-1, 1):
        if not front[s]: arm(s)
    torso(b, L)
    if L.top == "hoodie":
        s = spline([(-.33, 1.60), (-.2, 1.73), (.2, 1.73), (.33, 1.60), (.2, 1.49), (0, 1.45), (-.2, 1.49)], 6, True); b.fill(s, light(L.top_col, .15)); b.clip_fill(s, [(ell(.25, 1.55, .2, .1), dark(L.top_col, .4), 130)]); outline(b, s, .036)
    b.M = T @ rot(p.tilt, 0, 1.68, p.hx, p.hy) @ np.array([[1, 0, 0], [0, 1, 2.13], [0, 0, 1.]])   # head space: centre (0,0)
    hd = ell(0, 0, .50, .485, 72, .012, L.seed)
    if L.hair not in ("messy", "spiky", "bald_side", "none"): hair(b, L, True, p.hair_sway)
    for sx in (-1, 1):
        e = ell(sx * .505, -.03, .062, .085); b.fill(e, (255, 240, 226)); outline(b, e, .034)
    b.fill(hd, L.skin)
    b.clip_fill(hd, [(np.concatenate([ell(0, 0, .6, .6, 40, a0=-2.1, a1=.9), ell(-.10, .10, .52, .50, 40, a0=.9, a1=-2.1)]), (206, 196, 226), 150), (np.concatenate([ell(0, 0, .6, .6, 40, a0=-1.7, a1=.5), ell(-.055, .055, .485, .475, 40, a0=.5, a1=-1.7)]), (172, 158, 204), 110)])
    outline(b, hd, .052, L.seed); face(b, L, p)
    if L.glasses or L.beard_kind:
        import wardrobe; wardrobe.extras(b, L, p)
    hair(b, L, False, p.hair_sway)
    if L.hat == "hardhat": hardhat(b, L, p.hat_dy, p.hat_rot)
    elif L.hat:
        import wardrobe; wardrobe.hat(b, L, p.hat_dy, p.hat_rot)
    b.M = T
    if p.prop == "mug": mug(b, p.rh[0] - .07, p.rh[1] + .05, .9 if p.mouth == "sip" else .0)
    for s in (-1, 1):
        if front[s]: arm(s)
    return b.out()


HERO = Look("messy", (196, 124, 54), top="vest", seed=3)
BOSS = Look("bald_side", (84, 70, 66), hat="hardhat", top="suit", top_col=(52, 62, 104), under_col=(250, 248, 244), boots=(58, 40, 40), mustache=True, brow_w=.065, seed=5)
DRIVER = Look("spiky", (74, 48, 40), top="hoodie", top_col=(34, 142, 132), boots=(222, 222, 228), seed=8)

if __name__ == "__main__":
    S = [(HERO, Pose(prop="mug", rh=(.30, 1.52), eyes="half", mouth="smile", look=(.2, 0))), (HERO, Pose(eyes="closed", mouth="sip", prop="mug", rh=(.16, 1.86), brow=.6)), (BOSS, Pose(eyes="happy", mouth="laugh", tilt=-.14, lh=(-.85, 1.75), point="l", rh=(.24, 1.02), lean=.06)),
         (BOSS, Pose(eyes="wide", mouth="o", brow=1, hat_dy=.22, hat_rot=.16, lh=(-.62, 2.0), rh=(.62, 2.0), sweat=.3)), (DRIVER, Pose(eyes="closed", mouth="laugh", tilt=.15, lh=(-.34, 1.28), rh=(.34, 1.28))), (DRIVER, Pose(eyes="wide", mouth="grit", brow=1, sweat=.6, lh=(-.34, 1.28), rh=(.34, 1.28)))]
    ims = [paint(l, q, 130) for l, q in S]; W = sum(i.width for i in ims); o = Image.new("RGB", (W, ims[0].height), (112, 152, 176)); x = 0
    for i in ims: o.paste(i, (x, 0), i); x += i.width
    o.save(sys.argv[1]); print(o.size)
