"""blender -b -P render18.py -- <workdir> <scale%> <frames: 0,5,9 or a-b> [--redo]   renders timeline.json"""
import json, math, sys
from pathlib import Path
H = Path(__file__).resolve().parent; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
import bpy, numpy as np, world as W
from stage import Stage, aim
from stage18 import FX, Group, Place, puffs, sky
from shotkit import cl, eo, lp
A = sys.argv[sys.argv.index("--") + 1:]; TL = json.load(open(Path(A[0]) / "timeline.json")); F = TL["frames"]; st = Stage(A[0], A[1], *TL["size"], outdoor=False); W.TEX = TL["tex"]
spec = A[2]; want = []
for p in spec.split(","):
    if "-" in p: a, b = p.split("-"); want += range(int(a), int(b) + 1)
    elif p: want.append(int(p))
need = {F[str(f)]["place"] for f in want if str(f) in F}; PL = {k: Place(k, v, (TL["seed"] + i * 77) % 9973) for i, (k, v) in enumerate(TL["places"].items()) if k in need}
GR = {k: Group(k, g["parts"], g["pal"]) for k, g in TL["groups"].items() if any(k in F[str(f)]["groups"] for f in want if str(f) in F)}; GH = W.ghost("ghost", (.10, .75, 1.), 1.0, .06); PF = puffs(); key = st.lamp("key", "AREA", 0, (1, .88, .70), (0, 0, 5), size=3.)
WX = {}
for k, v in TL["places"].items():
    w = v.get("weather")
    if k in need and w in ("rain", "snow"): r = np.random.default_rng(3); n = 420; P = r.uniform((-7, -9, 0), (7, 9, 9), (n, 3)); s = (.010, .34) if w == "rain" else (.035, .035); P = np.concatenate([P, P + np.array([0, 0, 9])]); q = [np.array([p + (-s[0], 0, -s[1]), p + (s[0], 0, -s[1]), p + (s[0], 0, s[1]), p + (-s[0], 0, s[1])]) for p in P]; me = W.merged("wx" + k, q, W.mat("wx" + k, (.75, .88, 1.) if w == "rain" else (1, 1, 1), .4, ink=0, emit=.5, var=0)); WX[k] = (W.link(bpy.data.objects.new("wx", me)), 9. if w == "rain" else 1.5)


def frame(f):
    d = F[str(f)]; (p, t, fov, roll), pk, T = d["cam"], d["place"], d["tod"]; c = PL[pk].c; st.camera(p, t, fov, roll); dx, dy = t[0] - p[0], t[1] - p[1]; L = math.hypot(dx, dy) or 1; dx, dy = dx / L, dy / L
    for k, q in PL.items(): q.show(k == pk)
    sky(st, T, c, (dx * .62 - dy * .55, dy * .62 + dx * .55, -.66)); n = cl(T - 1); room = bool(c.get("room")); key.data.energy = (230 * n + (150 if room else 0)) * (L / 6) ** 1.6; key.location = (p[0] + dy * 1.6, p[1] - dx * 1.6, max(p[2], t[2]) + 1.8); key.rotation_euler = aim((t[0] - key.location[0], t[1] - key.location[1], t[2] - key.location[2]))
    for k, g in GR.items():
        v = d["groups"].get(k); g.show(bool(v))
        if v: (x, y, z), turn, tip, sc, dist, gh, k2 = v; g.root.location = (x, y, z); g.root.rotation_euler = (0, 0, math.radians(turn)); g.inner.rotation_euler = (0, tip, 0); g.root.scale = (sc,) * 3; g.ghost(gh, GH)
        if v:
            for o, ax, r in g.spin: a = -dist / max(.05, r * sc) if r else k2 * .9; o.rotation_euler = (a if ax == "x" else 0, a if ax == "y" else 0, a if ax == "z" else 0)
    for k, q in st.cards.items():
        if k not in d["actors"]: q.set(None, None, None)
    for k, (path, loc, sc, flip) in d["actors"].items():
        if k not in st.cards: st.cards[k] = W.Card(k, sc)
        q = st.cards[k]; q.o.scale = (sc,) * 3; q.set(path, loc, p, lp(lp((1.08,) * 3, (1.06, .90, .80), cl(T)), (.80, .78, .86), n) if not room else (1.0, .96, .90), flip)
    for q, _, _ in PF: q.hide_render = True
    i = 0
    for nm, at, size, age in d["fx"]:
        if nm not in FX: continue
        col, life, rise, grow = FX[nm]; N = 14; night = lp(1., .42, n)
        for j in range(N):
            if i >= len(PF): break
            r = np.random.default_rng(j * 13 + len(nm)); loop = nm in ("smoke", "steam", "dust"); born = j / N * life * 30 * (1 if loop else .25); a_ = (age - born) / (life * 30); a_ = a_ % 1 if loop and a_ > 0 else a_
            if not 0 < a_ < 1: continue
            o, c_, ml = PF[i]; i += 1; s = (.25 + .9 * eo(a_)) * grow * (.35 + .28 * min(size, 4)); o.hide_render = False; o.location = (at[0] + r.uniform(-.5, .5) * size * (1 + a_), at[1] - .25 + r.uniform(-.3, .3), at[2] + .15 + rise * a_ * r.uniform(.5, 1.1) + s * .2); o.scale = (s,) * 3; o.rotation_euler = (0, r.uniform(-3, 3) + a_, math.atan2(p[0] - o.location.x, -(p[1] - o.location.y))); c_.inputs[1].default_value = tuple(v * night for v in col); ml.inputs[1].default_value = .85 * (1 - a_) ** 1.2
    for k, (o, sp) in WX.items(): o.hide_render = k != pk; o.location = (t[0] * .6 + p[0] * .4, t[1] * .6 + p[1] * .4, -((f / 30 * sp) % 9))
    if PL[pk].water:
        for nd in PL[pk].water.node_tree.nodes:
            if nd.type == "MAPPING" and nd.inputs["Scale"].default_value[1] > 1: nd.inputs["Location"].default_value = (f * .004, f * .006, f * .01)


st.run(spec, frame)
