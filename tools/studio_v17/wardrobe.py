"""Hair, hats, clothes and extras for charpaint. Everything takes its colours from the Look, so one shape gives many people."""
import math
import numpy as np
from charpaint import INK, dark, ell, light, mix, outline, rot, spline

HAIR = ("curly", "bob", "long", "bun", "buzz", "mohawk", "slick", "ponytail", "pigtails", "afro")
HATS = ("cap", "pilot", "crown", "army", "straw", "chef", "beanie", "tophat", "cowboy", "bandana", "sailor", "turban", "helmet", "bowler")
TOPS = ("tshirt", "stripes", "overalls", "labcoat", "uniform", "robe", "dress", "armor", "apron", "waistcoat", "jacket", "poncho", "royal")


def _brush(b, sh, c, rng, n, box, sway=0., down=False):
    x0, x1, y0, y1 = box; dr = []
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1); l = rng.uniform(.14, .34); a = (-math.pi / 2 + rng.normal(0, .25)) if down else math.atan2(y + .1, x + 1e-3) + rng.normal(0, .3)
        q = [(x, y), (x + math.cos(a) * l * .5 + rng.normal(0, .02), y + math.sin(a) * l * .5), (x + math.cos(a + .2) * l + sway * .3, y + math.sin(a + .2) * l)]
        dr.append(("s", spline(q, 6), [.004, rng.uniform(.010, .024), .003], dark(c, rng.uniform(.25, .6)) if rng.random() < .62 else light(c, rng.uniform(.2, .5)), 210))
    b.clip_fill(sh, dr)


def hair(b, L, back, sway):
    c, rng, k = L.hair_col, np.random.default_rng(L.seed), L.hair; hat = bool(L.hat)
    def lock(p, n=40, box=(-.7, .7, -.9, .8), down=True, w=.044):
        p = np.asarray(p); b.fill(p, c); _brush(b, p, c, rng, n, box, sway, down); outline(b, p, w, L.seed)
    if back:                                     # everything that hangs behind the head
        if k in ("bob", "long"):
            y = -.42 if k == "bob" else -1.0; lock(spline([(-.58, .25), (-.66 + sway, -.1), (-.62 + sway, y), (-.30 + sway, y - .07), (.30 + sway, y - .07), (.62 + sway, y), (.66 + sway, -.1), (.58, .25), (0, .6)], 8, True), 60)
        if k == "ponytail": lock(spline([(.30, .42), (.62, .46), (.86 + sway, .16), (.84 + sway * 2, -.34), (.70 + sway * 2, -.52), (.66 + sway, -.1), (.46, .18)], 8, True), 26)
        if k == "pigtails":
            for s in (-1, 1): lock(spline([(s * .44, .22), (s * .70, .26), (s * .86 + sway, -.02), (s * .80 + sway, -.42), (s * .68 + sway, -.50), (s * .60, -.12)], 7, True), 18); b.fill(ell(s * .52, .22, .07, .07), L.accent); b.stroke(ell(s * .52, .22, .07, .07), .022)
        if k == "afro" : lock(ell(0, .16, .80, .74, 60, .035, L.seed), 90, (-.8, .8, -.5, .9), False)
        if k == "bun" and not hat: lock(ell(.02, .68, .22, .19, 40, .03), 16, (-.2, .24, .5, .86), False)
        return
    if hat or k in ("none", "bald_side"):
        if k != "none":
            for s in (-1, 1): p = spline([(s * .46, .13), (s * .54, .03), (s * .51, -.15), (s * .43, .02)], 6, True); b.fill(p, c); outline(b, p, .026)
        return
    if k in ("bob", "long", "bun", "ponytail", "pigtails"):        # parted fringe
        p = np.concatenate([ell(0, .03, .545, .525, 40, .01, L.seed, .02, math.pi - .02), spline([(-.54, .04), (-.45, -.06), (-.36, .16), (-.10, .30), (.06, .33), (.16, .26), (.38, .14), (.46, -.06), (.54, .04)], 7)]); lock(p, 54, (-.55, .55, .1, .6), True)
    elif k == "slick": lock(np.concatenate([spline([(-.52, .02), (-.56, .30), (-.34, .58), (.10, .66), (.46, .52), (.57, .22), (.52, .0)], 8), spline([(.52, 0), (.46, .22), (.24, .36), (-.14, .38), (-.42, .26), (-.52, .02)], 7)]), 50, (-.5, .5, .2, .65), False)
    elif k == "buzz": p = np.concatenate([ell(0, .01, .525, .505, 40, 0, 0, .18, math.pi - .18), spline([(-.51, .10), (-.30, .26), (0, .30), (.30, .26), (.51, .10)], 7)]); b.fill(p, c); _brush(b, p, c, rng, 70, (-.5, .5, .2, .5)); outline(b, p, .030)
    elif k == "mohawk":
        t = []
        for i, x in enumerate(np.linspace(-.22, .24, 6)): t += [(x - .035, .44), (x + sway + .02, .86 + .10 * math.sin(i * 2.1))]
        lock(np.array(t + [(.27, .42), (.0, .36), (-.27, .42)]), 24, (-.25, .25, .4, .9), False)
    else:                                        # curly, afro front: a row of puffs
        R = .17 if k == "curly" else .21
        for a in np.linspace(math.pi * 1.02, -.02 * math.pi, 10): x, y = .47 * math.cos(a), .10 + .42 * math.sin(a); p = ell(x, y, R, R * .95, 26, .06, L.seed + x); b.fill(p, c); _brush(b, p, c, rng, 5, (x - .1, x + .1, y - .1, y + .1)); outline(b, p, .030)
        b.fill(ell(0, .36, .38, .20), c); _brush(b, ell(0, .36, .38, .20), c, rng, 20, (-.35, .35, .2, .5))


def hat(b, L, dy, r):
    M = b.M.copy(); b.M = M @ rot(r, 0, .3, 0, dy); c, a, k = L.hat_col, L.accent, L.hat
    def piece(p, col, w=.044, shade=True, extra=()):
        p = np.asarray(p, float); b.fill(p, col); x0, x1, y1 = p[:, 0].min(), p[:, 0].max(), p[:, 1].max(); h = y1 - p[:, 1].min()
        b.clip_fill(p, ([(ell(x1, p[:, 1].mean(), (x1 - x0) * .36, h * .8), dark(col, .36), 165), (ell(x0 + (x1 - x0) * .30, y1 - h * .2, (x1 - x0) * .16, h * .10), light(col, .6), 170)] if shade else []) + list(extra)); outline(b, p, w, L.seed)
    dome = lambda w, y0, h: np.concatenate([spline([(-w, y0), (-w * .96, y0 + h * .48), (-w * .58, y0 + h * .88), (0, y0 + h), (w * .58, y0 + h * .88), (w * .96, y0 + h * .48), (w, y0)], 9), spline([(w, y0), (0, y0 - .06), (-w, y0)], 7)])
    brim = lambda w, y, t=.085: np.concatenate([spline([(-w, y), (-w * .5, y + t), (0, y + t * 1.15), (w * .5, y + t), (w, y)], 8), spline([(w, y), (w * .5, y - t * .55), (0, y - t * .7), (-w * .5, y - t * .55), (-w, y)], 8)])
    band = lambda w, y, t, col: piece([(-w, y), (w, y), (w * .985, y + t), (-w * .985, y + t)], col, .030, False)
    if k == "cap": piece(dome(.54, .17, .46), c); piece(spline([(.02, .20), (.40, .26), (.86, .16), (.84, .08), (.40, .12), (.02, .12)], 7, True), dark(c, .15), .038); b.fill(ell(0, .64, .05, .04), a); b.stroke(ell(0, .64, .05, .04), .020)
    elif k in ("pilot", "sailor", "uniformcap"): piece(spline([(-.68, .42), (-.52, .62), (0, .70), (.52, .62), (.68, .42), (.50, .30), (-.50, .30)], 8, True), c); band(.52, .20, .13, a if k == "pilot" else dark(c, .5)); piece(spline([(-.52, .24), (0, .20), (.52, .24), (.38, .13), (0, .10), (-.38, .13)], 7, True), (34, 28, 40), .034, False); b.fill(ell(0, .43, .085, .07), a); b.stroke(ell(0, .43, .085, .07), .022)
    elif k in ("crown",): piece([(-.50, .16), (.50, .16), (.60, .62), (.34, .40), (.17, .70), (0, .42), (-.17, .70), (-.34, .40), (-.60, .62)], c); [(b.fill(ell(x, .27, .05, .055), col), b.stroke(ell(x, .27, .05, .055), .018)) for x, col in ((-.28, (206, 48, 48)), (0, (58, 126, 214)), (.28, (206, 48, 48)))]
    elif k in ("army", "helmet"): piece(dome(.60, .12, .58), c, extra=[("s", spline([(-.5, .24), (0, .20), (.5, .24)]), .020, dark(c, .5), 210), ("s", spline([(-.2, .66), (-.24, .4), (-.2, .2)]), .014, dark(c, .45), 190)]); (piece(spline([(-.12, .2), (.12, .2), (.07, -.16), (-.07, -.16)], 5, True), dark(c, .1), .03) if k == "helmet" else None)
    elif k == "straw": piece(brim(.98, .17, .11), c, extra=[("s", spline([(-.9, .17 + i * .03), (0, .24 + i * .03), (.9, .17 + i * .03)]), .010, dark(c, .35), 190) for i in range(-3, 3)]); piece(dome(.46, .24, .36), c); band(.47, .24, .09, a)
    elif k == "chef": piece(spline([(-.42, .32), (-.66, .52), (-.56, .84), (-.24, .92), (0, 1.0), (.26, .92), (.56, .84), (.66, .52), (.42, .32)], 8, True), c); band(.47, .14, .21, light(c, .5))
    elif k == "beanie": piece(dome(.55, .18, .50), c, extra=[("s", [(x, .1), (x * .7, .75)], .016, dark(c, .35), 180) for x in np.linspace(-.5, .5, 9)]); band(.57, .12, .15, dark(c, .14)); p = ell(0, .74, .12, .11, 24, .08); b.fill(p, a); outline(b, p, .028)
    elif k in ("tophat", "bowler"): h = .66 if k == "tophat" else .40; piece([(-.42, .20), (.42, .20), (.46, .20 + h), (-.46, .20 + h)], c) if k == "tophat" else piece(dome(.47, .20, h), c); band(.435, .21, .11, a); piece(brim(.72, .17, .06), c)
    elif k == "cowboy": piece(spline([(-.44, .22), (-.42, .62), (-.20, .74), (0, .64), (.20, .74), (.42, .62), (.44, .22)], 8, True), c); band(.45, .21, .09, a); piece(spline([(-1.0, .36), (-.60, .18), (0, .10), (.60, .18), (1.0, .36), (.62, .27), (0, .22), (-.62, .27)], 8, True), dark(c, .08))
    elif k == "bandana": piece(np.concatenate([ell(0, .02, .555, .535, 36, 0, 0, .16, math.pi - .16), spline([(-.55, .11), (0, .19), (.55, .11)], 8)]), c, extra=[(ell(x, y, .04, .04), light(c, .8), 255) for x, y in ((-.3, .32), (-.08, .45), (.15, .30), (.34, .36), (.02, .22), (-.42, .2))]); piece(spline([(.52, .12), (.82, .22), (.72, .04), (.84, -.10), (.56, .02)], 5, True), dark(c, .1), .034)
    elif k == "turban": piece(ell(0, .36, .62, .36, 50, .02), c, extra=[("s", spline([(-.62, .2 + i * .11), (0, .42 + i * .09), (.62, .16 + i * .12)]), .020, dark(c, .36), 200) for i in range(4)]); b.fill(ell(0, .42, .07, .09), a); b.stroke(ell(0, .42, .07, .09), .024)
    b.M = M


def extras(b, L, p):
    lx, ly = p.look[0] * .10, p.look[1] * .07
    if L.beard_kind:
        c = L.hair_col; rng = np.random.default_rng(L.seed + 2)
        q = spline([(-.47, -.06), (-.50, -.30), (-.30, -.58), (0, -.68), (.30, -.58), (.50, -.30), (.47, -.06), (.34, -.16), (.20, -.13), (0, -.10), (-.20, -.13), (-.34, -.16)], 7, True) if L.beard_kind == "full" else spline([(-.13, -.37), (0, -.34), (.13, -.37), (.11, -.58), (0, -.70), (-.11, -.58)], 6, True)
        b.fill(q, c); _brush(b, q, c, rng, 46 if L.beard_kind == "full" else 12, (-.45, .45, -.6, -.1), 0, True); outline(b, q, .036)
        if L.beard_kind == "full":                   # mouth again, on top of the beard
            import charpaint; Q = charpaint.Look(**{**L.__dict__, "beard_kind": "", "glasses": ""}); _mouth(b, Q, p)
    if L.glasses:
        y = .02 + ly; dk = (28, 24, 32)
        if L.glasses == "patch": b.fill(ell(-.175 + lx * 1.15, y, .15, .14), dk); b.stroke(spline([(-.50, .18), (-.17, .12), (.48, .30)]), .030, dk); return
        for s in (-1, 1):
            x = s * .175 + lx * 1.15; e = ell(x, y, .162, .158) if L.glasses in ("round", "goggles") else spline([(x - .16, y + .12), (x + .16, y + .12), (x + .15, y - .12), (x - .15, y - .12)], 4, True)
            if L.glasses == "sun": b.fill(e, dk); b.stroke(spline([(x - .09, y + .06), (x - .03, y - .03)]), .020, (150, 160, 190))
            elif L.glasses == "goggles": b.fill(e, L.accent, 96)
            b.stroke(np.concatenate([e, e[:1]]), .034 if L.glasses == "goggles" else .024, dk)
        b.stroke([(-.02 + lx, y + .02), (.02 + lx, y + .02)], .026, dk)
        if L.glasses == "goggles": b.stroke([(-.50, y + .04), (-.33 + lx, y + .02)], .05, dark(L.accent, .5)); b.stroke([(.50, y + .04), (.33 + lx, y + .02)], .05, dark(L.accent, .5))


def _mouth(b, L, p):
    my = -.245 + p.look[1] * .063; mx = p.look[0] * .10; o = max(.08, p.open)
    if p.mouth in ("laugh", "o", "snore"): s = ell(mx, my - .03, .13 if p.mouth == "laugh" else .08, .05 + .08 * o); b.fill(s, (104, 26, 34)); b.clip_fill(s, [(ell(mx, my - .03 - .08 * o, .09, .05), (226, 92, 86), 255)]); outline(b, s, .028)
    elif p.mouth == "grit": s = ell(mx, my, .15, .065); b.fill(s, (255, 252, 242)); [b.stroke([(mx + x, my - .05), (mx + x, my + .05)], .012) for x in (-.07, 0, .07)]; outline(b, s, .026)
    else: b.stroke(spline([(mx - .12, my + (.02 if p.mouth != "frown" else -.03)), (mx, my - (.03 if p.mouth != "frown" else -.02)), (mx + .13, my + (.03 if p.mouth != "frown" else -.03))]), [.014, .034, .014])


def torso(b, L):
    M = b.M.copy(); b.M = M @ np.diag([L.girth, 1, 1.]); c, u, a, k = L.top_col, L.under_col, L.accent, L.top; rng = np.random.default_rng(L.seed + 9); W = (236, 232, 224)
    lo = .30 if L.long else .62; wd = .50 if L.long else .385
    sh = spline([(-.20, 1.66), (-.31, 1.45), (-.375, 1.10), (-wd, .82 if not L.long else .55), (-wd * .8, lo + .03), (0, lo), (wd * .8, lo + .03), (wd, .83 if not L.long else .55), (.385, 1.12), (.31, 1.46), (.20, 1.66), (0, 1.70)], 8, True); b.fill(sh, c); d = []; bl = lambda y, t, col: d.append(("s", spline([(-.6, y + .03), (0, y - .03), (.6, y + .03)]), t, col, 255)); bt = lambda ys, x=.0, col=a: [d.append((ell(x, y, .022, .022), col, 255)) for y in ys]; ln = lambda q, w=.018, col=None: d.append(("s", spline(q), w, col or dark(c, .6), 255))
    V = [(-.14, 1.76), (.14, 1.76), (.0, 1.28)]
    if k == "tshirt": ln([(-.17, 1.66), (0, 1.56), (.17, 1.66)], .05, dark(c, .25)); d.append((ell(0, 1.18, .15, .13), a, 255)); d.append((ell(.03, 1.20, .07, .06), dark(a, .4), 255))
    elif k == "stripes": [bl(y, .10, u) for y in np.arange(lo + .02, 1.7, .235)]
    elif k == "overalls": d.append(([(-.6, 1.32), (.6, 1.32), (.6, 1.8), (-.6, 1.8)], u, 255)); [ln([(s * .20, 1.75), (s * .17, 1.28)], .075, c) for s in (-1, 1)]; bt((1.30,), -.17); bt((1.30,), .17); ln([(-.15, 1.18), (-.15, .98), (.15, .98), (.15, 1.18), (-.15, 1.18)])
    elif k in ("labcoat", "jacket"): d.append((V, u, 255)); [ln([(s * .15, 1.74), (s * .17, 1.5), (0, 1.26)], .06, light(c, .25)) for s in (-1, 1)]; ln([(0, 1.28), (.01, lo)]); bt((1.14, .98, .82), .05, dark(c, .5)); ln([(.12, 1.34), (.26, 1.35)], .022); ln([(-.30, .86), (-.13, .86)], .020); ln([(.13, .86), (.30, .86)], .020)
    elif k == "uniform": ln([(0, 1.66), (.01, lo)]); bt((1.50, 1.34, 1.18), .06); bt((1.50, 1.34, 1.18), -.06); bl(.94, .075, dark(c, .55)); d.append(([(-.05, .98), (.05, .98), (.05, .89), (-.05, .89)], a, 255)); [ln([(s * .18, 1.68), (s * .36, 1.58)], .065, a) for s in (-1, 1)]; [d.append((ell(-.20 + i * .07, 1.36, .028, .035), col, 255)) for i, col in enumerate(((206, 54, 50), a, (60, 120, 200)))]
    elif k in ("robe", "royal"): d.append(([(-.10, 1.8), (.10, 1.8), (.13, lo), (-.13, lo)], u, 255)); [ln([(s * .13, 1.75), (s * .13, lo)], .05, a) for s in (-1, 1)]; bl(1.02, .085, a); (bl(lo + .07, .12, W) or [d.append((ell(x, 1.60, .06, .05), W, 255)) for x in np.linspace(-.28, .28, 7)]) if k == "royal" else None
    elif k == "dress": bl(1.04, .07, a); [d.append((ell(x, y, .035, .035), light(c, .75), 255)) for x in np.linspace(-.42, .42, 7) for y in (.50, .72, .92, 1.22, 1.42)]; ln([(-.17, 1.66), (0, 1.54), (.17, 1.66)], .05, W)
    elif k == "armor": [ln([(-.5, y + .02), (0, y - .05), (.5, y + .02)], .020) for y in (1.30, 1.08, .88)]; ln([(0, 1.66), (0, .9)], .020, light(c, .5)); [d.append((ell(s * .27, 1.50, .15, .12), light(c, .18), 255)) for s in (-1, 1)]; bt((1.19, .98), -.24, dark(c, .5)); bt((1.19, .98), .24, dark(c, .5)); bl(.76, .07, a)
    elif k == "apron": d.append((V, u, 255)); d.append((spline([(-.20, 1.46), (.20, 1.46), (.30, 1.06), (.28, .5), (-.28, .5), (-.30, 1.06)], 6, True), a, 255)); [ln([(s * .18, 1.46), (s * .14, 1.74)], .045, a) for s in (-1, 1)]; ln([(-.16, .98), (-.15, .80), (.15, .80), (.16, .98), (-.16, .98)], .018, dark(a, .5))
    elif k == "waistcoat": d.append((V, W, 255)); [d.append(([(s * .24, 1.8), (s * .7, 1.8), (s * .7, .5), (s * .37, .9)], W, 255)) for s in (-1, 1)]; d.append(([(-.07, 1.60), (.07, 1.60), (.12, 1.66), (.12, 1.52), (.07, 1.57), (-.07, 1.57), (-.12, 1.52), (-.12, 1.66)], a, 255)); ln([(0, 1.28), (.01, lo)]); bt((1.16, 1.0, .84), .04); ln([(.04, 1.0), (.16, .92), (.27, 1.0)], .018, a)
    elif k == "poncho": [bl(y, .07, x) for y, x in ((.80, a), (.94, u), (1.08, a), (1.36, u))]; d.append((V, dark(c, .4), 255))
    d += [(spline([(.10, 1.75), (.24, 1.3), (.20, .9), (.02, lo - .05), (.7, lo - .1), (.7, 1.75)], 8, True), (34, 22, 60), 78), (spline([(-.5, 1.6), (-.27, 1.5), (-.315, 1.1), (-.29, .8), (-.6, .8)], 8, True), (255, 240, 205), 74)]
    for _ in range(9): x, y = rng.uniform(-.30, .30), rng.uniform(lo + .1, 1.5); l = rng.uniform(.05, .13); d.append(("s", spline([(x, y), (x + l * .6, y - l * .35), (x + l, y - l * .2)]), [.003, .015, .003], dark(c, .7), 170))
    b.clip_fill(sh, d); outline(b, sh, .050, L.seed); b.M = M
