"""Studio v18 - Blender side. Reads timeline.json (made by compile.py) and renders it; holds no story decisions of its own."""
import bpy, bmesh, json, math, os, random, sys, time
import numpy as np
from pathlib import Path
from mathutils import Matrix, Vector
H = Path(__file__).resolve().parent; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
import world as W, recipes as R
from shotkit import cl, lp, ss
from stage import aim

MATS = {}
BASE = dict(dark=("#1b1a21", .55, 0), metal=("#8f949c", .34, .4), wood=("#7a4a26", .75, 0), tire=("#15141a", .8, 0), white=("#eeebe2", .5, 0), red=("#b5201c", .45, 0), yellow=("#e6a817", .45, 0), blue=("#2b62a8", .45, 0), green=("#2f7d3f", .5, 0), stone=("#8d8880", .9, 0), skin=("#ecc9a4", .6, 0), body=("#b0442c", .36, 0), trim=("#ddd2b8", .45, 0))
GLOW = dict(light=("#fff0c4", 2.2), glow=("#ffb02e", 2.0), glow_red=("#ff2a1c", 2.0), glow_blue=("#2a6cff", 2.2), screen=("#8fd6ff", 1.4), glass_lit=("#ffd98a", .9))


def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def material(m, pal):
    h = pal.get(m, m) if m in ("body", "trim") else m; k = h
    if k in MATS: return MATS[k]
    if m == "glass": r = W.mat("glass", (.07, .15, .22), .12, var=.25, coat=.3)
    elif m in GLOW: r = W.mat(m, lin(GLOW[m][0]), .4, emit=GLOW[m][1], var=.03)
    elif h.startswith("#"): r = W.mat(h, lin(h), .40 if m in ("body", "trim") else .6, var=.12, coat=.18 if m in ("body", "trim") else 0)
    else: c, ro, me = BASE[h]; r = W.mat(h, lin(c), ro, me, var=.14 if h != "wood" else .28)
    MATS[k] = r; return r


def part_bm(p):
    bm = bmesh.new(); s, z = p["s"], p["size"]
    if s == "box":
        bmesh.ops.create_cube(bm, size=1); tx, ty = p.get("taper", (1, 1))
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= tx; v.co.y *= ty
            v.co.x *= z[0]; v.co.y *= z[1]; v.co.z *= z[2]
        w = min(p.get("bev", .018), min(z) * .42)
        if w > .004: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=w, segments=3 if w > .05 else 1, affect="EDGES", profile=.5)
    elif s == "cyl": bmesh.ops.create_cone(bm, cap_ends=True, segments=26, radius1=z[0], radius2=max(.001, z[2] if len(z) > 2 else z[0]), depth=z[1])
    elif s == "cone": bmesh.ops.create_cone(bm, cap_ends=True, segments=26, radius1=z[0], radius2=max(.001, z[2] if len(z) > 2 else .001), depth=z[1])
    elif s == "ball": bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); bmesh.ops.scale(bm, vec=z, verts=bm.verts)
    elif s == "rock":
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); rg = np.random.default_rng(p.get("seed", 1)); [setattr(v, "co", v.co * float(rg.uniform(.78, 1.12))) for v in bm.verts]; bmesh.ops.scale(bm, vec=z, verts=bm.verts)
    elif s == "torus":
        R_, r_ = z; A, B = 28, 10; vs = [[bm.verts.new(((R_ + r_ * math.cos(b)) * math.cos(a), (R_ + r_ * math.cos(b)) * math.sin(a), r_ * math.sin(b))) for b in np.linspace(0, 2 * math.pi, B, endpoint=False)] for a in np.linspace(0, 2 * math.pi, A, endpoint=False)]; [bm.faces.new((vs[i][j], vs[(i + 1) % A][j], vs[(i + 1) % A][(j + 1) % B], vs[i][(j + 1) % B])) for i in range(A) for j in range(B)]
    elif s == "tube":
        pts = [Vector(q) for q in p["pts"]]; n = 9; rings = []
        for i, q in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))).normalized(); v = t.cross(u); rings.append([bm.verts.new(q + (u * math.cos(a) + v * math.sin(a)) * p["r"]) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
        [bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])) for a, b in zip(rings, rings[1:]) for j in range(n)]; bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    elif s == "roof":
        x, y, h = z[0] / 2, z[1] / 2, z[2]; v = [bm.verts.new(q) for q in ((-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (0, -y, h), (0, y, h))]; [bm.faces.new([v[i] for i in f]) for f in ((0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5), (3, 2, 1, 0))]
    elif s == "hull":
        w, l, h = z[0] / 2, z[1] / 2, z[2]; ys = np.linspace(-1, 1, 13); rings = []
        for t in ys: k = (1 - max(0, -t) ** 2.6) ** .6 if t < 0 else 1 - .22 * t ** 3; k = max(k, .03); lift = h * (.34 * max(0, -t) ** 2 + .10 * max(0, t) ** 2); rings.append([bm.verts.new((sx * w * k * kx, t * l, zz * h + lift * zz)) for sx, kx, zz in ((-1, 1, 1), (-1, .82, .35), (-1, .25, 0), (1, .25, 0), (1, .82, .35), (1, 1, 1))])
        [bm.faces.new((a[j], b[j], b[j + 1], a[j + 1])) for a, b in zip(rings, rings[1:]) for j in range(5)]; bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    elif s == "sail": l, h = z[1], z[2]; n = 7; g = [[bm.verts.new((.30 * abs(l) * math.sin(math.pi * i / n) * (1 - j / n), l * i / n * (1 - j / n), h * j / n)) for j in range(n + 1)] for i in range(n + 1)]; [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(n) for j in range(n)]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001)
    elif s == "prop": L = z[0]; [bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Rotation(a, 4, "Y") @ Matrix.Translation((L / 2, 0, 0)) @ Matrix.Diagonal((L, .03, max(.07, L * .07), 1))) for a in (0, math.pi)]
    elif s == "text": bmesh.ops.create_cube(bm, size=.001)
    bm.transform(Matrix.Translation(p["at"]) @ Matrix.Rotation(math.radians(p["rot"][2]), 4, "Z") @ Matrix.Rotation(math.radians(p["rot"][1]), 4, "Y") @ Matrix.Rotation(math.radians(p["rot"][0]), 4, "X")); return bm


class Group:
    """One vehicle or object: an empty with one merged mesh per material, plus spinning parts."""
    def __init__(s, name, parts, pal, parent=None):
        s.root = W.empty(name, parent=parent); s.inner = W.empty(name + "_i", parent=s.root); s.spin = []; s.meshes = []; by = {}
        for p in parts:
            if p["s"] == "wheel":
                r, w = p["size"][:2]; e = W.empty("wh", p["at"], s.inner); e.rotation_euler = (0, 0, math.radians(p.get("rotz", 0))); q = [dict(s="torus", size=[r * .84, r * .16], at=[0, 0, 0], m="tire" if not p.get("spoke") else "dark", rot=[0, 90, 0])] + ([R.cyl(r * .80, w * .8, (0, 0, 0), "dark", (0, 90, 0)), R.cyl(r * .58, w * 1.02, (0, 0, 0), "metal", (0, 90, 0)), R.cyl(r * .20, w * 1.2, (0, 0, 0), "dark", (0, 90, 0))] if not p.get("spoke") else [R.cyl(r * .14, w * 1.6, (0, 0, 0), "wood", (0, 90, 0))]) + [R.box(w * (1.08 if not p.get("spoke") else .6), r * .10, r * (1.1 if not p.get("spoke") else 1.66), (0, 0, 0), "metal" if not p.get("spoke") else "wood", (a, 0, 0), bev=.004) for a in range(0, 180, 45)]
                g = Group("w", q, pal, e); s.meshes += g.meshes; s.spin.append((g.inner, "x", r)); continue
            if p.get("spin"): q = {k: v for k, v in p.items() if k != "spin"}; at, q["at"] = q["at"], [0, 0, 0]; e = W.empty("sp", at, s.inner); g = Group("s", [q], pal, e); s.meshes += g.meshes; s.spin.append((g.inner, p["spin"], 0)); continue
            by.setdefault(p["m"], []).append(p)
        for m, ps in by.items():
            bm = bmesh.new()
            for p in ps: b = part_bm(p); me = bpy.data.meshes.new("t"); b.to_mesh(me); b.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
            me = bpy.data.meshes.new(name + m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(material(m, pal)); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(38)); s.meshes.append(W.link(bpy.data.objects.new(name + m, me), s.inner))
        s.orig = [o.data.materials[0] for o in s.meshes]; s.ghosted = False
    def show(s, v): [setattr(o, "hide_render", not v) for o in s.meshes]
    def ghost(s, g, m):
        if g != s.ghosted: [o.data.materials.__setitem__(0, m if g else a) for o, a in zip(s.meshes, s.orig)]; s.ghosted = g


def scatter_mesh(name, parts, mat_): bm = bmesh.new(); [(lambda b, me: (b.to_mesh(me), b.free(), bm.from_mesh(me)))(part_bm(p), bpy.data.meshes.new("t")) for p in parts]; me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); me.materials.append(mat_); return me


class Place:
    def __init__(s, key, spec, seed):
        s.col = bpy.data.collections.new(key); before = set(bpy.data.objects); r = random.Random(seed); rng = np.random.default_rng(seed); items, c = R.place(r, spec["kind"]); s.c = c; cl_ = c["clear"]; g = c["g"]; room = c.get("room"); water = c.get("water")
        gm = W.mat("gr" + key, tex="g_" + g, rough=.92 if g not in ("marble", "tiles", "sea") else .25, ink=0 if g not in ("planks", "tiles", "marble", "cobble", "wood") else .25, var=.10, scale=.18); T = {"sea": 9, "planks": 3.4, "wood": 3.0, "tiles": 3.6, "marble": 4, "cobble": 3.6}.get(g, 7)
        def plane(x0, x1, y0, y1, z, m, t): W.mesh("pl", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m, uv=[(x0 / t, y0 / t), (x1 / t, y0 / t), (x1 / t, y1 / t), (x0 / t, y1 / t)])
        s.water = None
        if room:
            X, Y0, Y1, Z = cl_ + 2, -cl_ - 9, cl_ + 1.5, 4.6; plane(-X, X, Y0, Y1, 0, gm, T); wall = W.mat("wall" + key, lin(room), .9, var=.16, scale=.9); trim = material("wood", {})
            for q in ([(-X, Y1, 0), (X, Y1, 0), (X, Y1, Z), (-X, Y1, Z)], [(-X, Y0, 0), (-X, Y1, 0), (-X, Y1, Z), (-X, Y0, Z)], [(X, Y1, 0), (X, Y0, 0), (X, Y0, Z), (X, Y1, Z)], [(-X, Y0, Z), (-X, Y1, Z), (X, Y1, Z), (X, Y0, Z)]): W.mesh("wall", q, [(0, 1, 2, 3)], wall)
            kind = spec["kind"]
            if kind == "cave":
                ps = [dict(s="rock", size=[r.uniform(.8, 2), r.uniform(.5, 1.1), r.uniform(.7, 2.0)], at=[x, Y1 - .3, r.uniform(.2, 2.6)], m="stone", rot=[0, 0, r.uniform(0, 90)], seed=r.randrange(999)) for x in np.linspace(-X, X, 9)] + [R.cyl(r.uniform(.12, .34), r.uniform(.6, 1.9), (r.uniform(-X, X), r.uniform(-2, Y1 - .6), Z - .5), "stone", (180, 0, 0), r2=.02) for _ in range(26)] + [R.cyl(r.uniform(.12, .3), r.uniform(.5, 1.2), (sx * r.uniform(cl_ - .5, X - .3), r.uniform(-1, Y1 - .6), .3), "stone", r2=.02) for sx in (-1, 1) for _ in range(5)] + [R.cyl(.10, r.uniform(.5, .9), (r.choice((-1, 1)) * r.uniform(2.4, cl_), Y1 - r.uniform(.7, 1.4), .3), "screen", (r.uniform(-20, 20), r.uniform(-20, 20), 0), r2=.02) for _ in range(9)]
            else:
                ps = [R.box(2 * X, .12, .32, (0, Y1 - .06, .16), "wood"), R.box(2 * X, .12, .16, (0, Y1 - .06, Z - .1), "wood")] + [R.box(.12, Y1 - Y0, .32, (sx * (X - .06), (Y0 + Y1) / 2, .16), "wood") for sx in (-1, 1)] + [R.box(.26, .2, Z, (x, Y1 - .1, Z / 2), "wood") for x in (-X + .2, X - .2)]
                for x in (-X * .52, X * .52): ps += [R.box(1.7, .12, 1.9, (x, Y1 - .06, 2.5), "white"), R.box(1.46, .14, 1.66, (x, Y1 - .07, 2.5), "glass_lit"), R.box(.07, .18, 1.66, (x, Y1 - .09, 2.5), "white"), R.box(1.46, .18, .07, (x, Y1 - .09, 2.5), "white")]
                ps += [R.box(1.5, .3, .07, (r.uniform(-.6, .6), Y1 - .2, h_), "wood") for h_ in (1.7, 2.5)] + [R.box(r.uniform(.1, .2), .2, r.uniform(.2, .4), (-.6 + i * .2, Y1 - .2, 1.7 + .18 + (.8 if i % 2 else 0)), r.choice(("red", "yellow", "blue", "green", "white"))) for i in range(7)]
                if kind == "throne_room": ps = ps[:5] + [R.box(1.1, .06, 2.6, (x, Y1 - .1, 2.9), "red") for x in (-X * .55, X * .55)] + [R.box(.5, .08, .5, (x, Y1 - .12, 3.1), "yellow", (0, 45, 0)) for x in (-X * .55, X * .55)] + [R.box(1.6, Y1 - Y0 - 2, .02, (0, (Y0 + Y1) / 2, .015), "red"), R.box(2.6, 1.6, .3, (0, Y1 - 1.1, .15), "stone"), R.box(1.2, .9, .7, (0, Y1 - .9, .65), "yellow", bev=.05), R.box(1.3, .25, 2.2, (0, Y1 - .5, 1.5), "yellow", bev=.06), R.box(.95, .30, 1.6, (0, Y1 - .6, 1.5), "red", bev=.05), R.ball(.18, .18, .18, (0, Y1 - .5, 2.75), "red")]
                if kind == "laboratory": ps += [R.box(4.2, .8, .9, (0, Y1 - .7, .45), "white", bev=.03)] + [R.cyl(.12, .34, (-1.6 + i * .5, Y1 - .7, 1.07), ("green", "blue", "red", "yellow")[i % 4], r2=.05) for i in range(7)]
                if kind == "kitchen": ps += [R.box(4.4, .8, .92, (0, Y1 - .7, .46), "wood", bev=.02), R.box(4.5, .86, .07, (0, Y1 - .7, .95), "stone"), R.cyl(.24, .26, (-1.1, Y1 - .7, 1.12), "metal"), R.cyl(.18, .2, (.2, Y1 - .7, 1.08), "red"), R.box(1.0, .9, 1.9, (X - 1.1, Y1 - .7, .95), "white", bev=.05)]
                if kind == "office": ps += [R.box(2.4, 1.0, .08, (.2, Y1 - 1.6, .78), "wood"), R.box(.7, .9, .74, (-.6, Y1 - 1.6, .37), "wood"), R.box(.7, .9, .74, (1.0, Y1 - 1.6, .37), "wood"), R.box(.6, .08, .42, (.2, Y1 - 1.5, 1.08), "screen", bev=.02)]
            for i in range(c.get("columns", 0)): sx = -1 if i % 2 else 1; y = -3 + (i // 2) * 3.4; ps += [R.cyl(.36, Z, (sx * (X - .9), y, Z / 2), "stone"), R.box(1, 1, .3, (sx * (X - .9), y, .15), "stone"), R.box(1, 1, .3, (sx * (X - .9), y, Z - .15), "stone")]
            Group("room", ps, {}); d = bpy.data.lights.new("rl", "AREA"); d.energy = 420; d.size = 5; d.color = (1, .88, .68); o = W.link(bpy.data.objects.new("rl", d)); o.location = (1.5, -3.5, Z - .3); d2 = bpy.data.lights.new("rf", "AREA"); d2.energy = 260; d2.size = 6; d2.color = (.8, .88, 1); o2 = W.link(bpy.data.objects.new("rf", d2)); o2.location = (-3, Y0 + 2, 3.2); o2.rotation_euler = aim((.35, 1, -.25))
        else:
            sea = W.mat("sea" + key, tex="g_sea", rough=.12, ink=0, var=.10, scale=.10, coat=.3) if water or g == "sea" else None
            if g == "sea": plane(-260, 260, -60, 300, 0, sea, 9); s.water = sea
            elif water == "both": plane(-5, 5, -40, 70, 0, gm, T); plane(-260, 260, -60, 300, -3.2, sea, 9); s.water = sea
            elif water: plane(-260, 260, -60, cl_ + 5, 0, gm, T); plane(-260, 260, cl_ + 5, 300, -.25 if g == "sand" else -1.2, sea, 9); s.water = sea; W.mesh("edge", [(-260, cl_ + 5, 0), (260, cl_ + 5, 0), (260, cl_ + 5, -1.4), (-260, cl_ + 5, -1.4)], [(0, 1, 2, 3)], gm)
            else:
                n = 80; xs = np.linspace(-200, 200, n); X, Y = np.meshgrid(xs, xs); amp = {"city_street": 0, "old_town": 0, "airfield": 1}.get(spec["kind"], 13 if c.get("dunes") or c.get("mesas") else 9); far = lambda x, y: amp * (1 - math.cos(cl((math.hypot(x, y) - 42) / 120) * math.pi)) / 2 * (1 + .4 * math.sin(x * .031 + seed) + .3 * math.sin(y * .043 + 1)); Z = np.vectorize(far)(X, Y); V = np.stack([X, Y, Z], -1).reshape(-1, 3); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]; tex = {"asphalt": "grass", "railway": "grass"}.get(g, None); out = W.mat("far" + key, tex="g_grass", rough=.95, ink=0, var=.2, scale=.05) if g in ("dirt", "gravel") else gm; W.mesh("land", V, F, out, uv=[(V[k][0] / T / 1.6, V[k][1] / T / 1.6) for f in F for k in f], smooth=True)
                if g in ("dirt", "gravel", "asphalt", "concrete"): plane(-cl_ + .6, cl_ - .6, -60, 160, .012, gm, T)
            hc = {"sand": (.62, .44, .28), "redrock": (.52, .20, .10), "snow": (.62, .72, .86), "moon": (.22, .22, .25)}.get(g, (.22, .38, .54))
            for dd, hh, q in ((330, 46, 1.), (370, 74, 1.5)):
                a = np.linspace(0, 2 * np.pi, 160); rr = hh * (.42 + .3 * np.sin(a * 7 + dd + seed) + .16 * np.sin(a * 17) + .09 * np.sin(a * 41 + seed)); v = [(dd * math.cos(t), dd * math.sin(t), -6) for t in a] + [(dd * math.cos(t), dd * math.sin(t), max(5, z)) for t, z in zip(a, rr)]; W.mesh("mt", v, [(i, i + 1, 161 + i, 160 + i) for i in range(159)], W.mat(f"mt{key}{dd}", tuple(min(.9, h_ * q) for h_ in hc), 1, ink=0, var=.08, scale=.03))
        for i, it in enumerate(items): gr = Group(f"b{i}", it["parts"], it.get("pal") or {}); gr.root.location = it["at"]; gr.root.rotation_euler = (0, 0, math.radians(it["rz"]))
        s.plants(c, rng, cl_, g)
        if c.get("rails"): Group("rails", [R.box(.09, 160, .14, (sx * .82, 40, .16), "metal") for sx in (-1, 1)] + [R.box(2.5, .26, .12, (0, -38 + i * .72, .05), "wood") for i in range(150)], {})
        if c.get("bridge"): Group("bridge", [R.box(.25, 110, .5, (sx * 5, 15, -.2), "metal") for sx in (-1, 1)] + [R.box(.16, .16, 1.15, (sx * 4.9, -38 + i * 1.6, .55), "metal") for sx in (-1, 1) for i in range(66)] + [R.box(.14, 110, .12, (sx * 4.9, 15, z), "metal") for sx in (-1, 1) for z in (.6, 1.12)] + [R.tube([(sx * 5.1, y0 + 30 * t, .2 + 7.5 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 15)], .22, "metal") for sx in (-1, 1) for y0 in (-14, 16, 46)] + [R.box(.10, .10, max(.2, 7.5 * math.sin(math.pi * t)), (sx * 5.1, y0 + 30 * t, .2 + 3.75 * math.sin(math.pi * t)), "metal") for sx in (-1, 1) for y0 in (-14, 16, 46) for t in np.linspace(.1, .9, 7)] + [R.box(12, 3, 9, (0, y, -5), "stone") for y in (-14, 16, 46)], {})
        if c.get("runway"): Group("rw", [R.box(.5, 5, .02, (0, -20 + i * 10, .03), "white") for i in range(14)], {})
        if spec["kind"] == "city_street": Group("st", [R.box(.16, 2.6, .012, (0, -30 + i * 6, .02), "white") for i in range(24)] + [R.box(1.6, 150, .16, (sx * (cl_ - .6), 40, .08), "stone") for sx in (-1, 1)], {})
        if c.get("fence"): Group("fn", [R.box(.10, .10, 1.2, (sx * (cl_ + .2), -14 + i * 1.8, .6), "wood") for sx in (-1, 1) for i in range(24)] + [R.box(.06, 44, .12, (sx * (cl_ + .2), 7, z), "wood") for sx in (-1, 1) for z in (.5, .95)], {})
        for o in set(bpy.data.objects) - before: bpy.context.scene.collection.objects.unlink(o) if o.name in bpy.context.scene.collection.objects else None; s.col.objects.link(o) if o.name not in s.col.objects else None
        bpy.context.scene.collection.children.link(s.col); s.show(False)

    def plants(s, c, rng, cl_, g):
        spots = lambda n, near, far: [(x, y) for x, y in ((rng.choice((-1, 1)) * (cl_ + near + abs(rng.normal(0, 1)) * far), rng.uniform(-14, 75)) for _ in range(n))]; leaf, blade, bark = W.leafmat("leaf"), W.leafmat("blade"), W.mat("bark", (.17, .10, .06), .9, ink=0, var=.3, scale=6)
        if c.get("trees"):
            T = [W.tree_mesh(int(rng.integers(999)), leaf, bark, p) for p in (((.030, .105, .022), (.26, .46, .07)), ((.040, .125, .020), (.36, .50, .08)), ((.20, .07, .015), (.62, .28, .05)) if rng.random() < .3 else ((.020, .085, .030), (.16, .38, .09)))]
            for i, (x, y) in enumerate(spots(c["trees"], 5, 16)): me, tr = T[i % 3]; W.place_tree(me, tr, bark, (x, y, -.1), rng.uniform(.75, 1.5), rng.uniform(0, 6))
        if c.get("pines"):
            sn = g == "snow"; gm = W.mat("pine", (.045, .15, .10), .9, ink=.5, var=.3); me = scatter_mesh("pine", [R.cyl(1.5 - i * .3, 1.5, (0, 0, 1.7 + i * .95), "x", r2=.16) for i in range(4)], gm); ms = scatter_mesh("pines", [R.cyl(1.02 - i * .22, .62, (0, 0, 2.18 + i * .95), "x", r2=.14) for i in range(4)], material("white", {})); mt = scatter_mesh("pinet", [R.cyl(.16, 1.4, (0, 0, .6), "x")], bark)
            for x, y in spots(c["pines"], 2, 14):
                k = rng.uniform(.8, 1.8)
                for m_ in (me, mt) + ((ms,) if sn else ()): o = W.link(bpy.data.objects.new("pn", m_)); o.location = (x, y, 0); o.scale = (k,) * 3
        if c.get("palms"):
            tk = scatter_mesh("ptk", [R.tube([(0, 0, 0), (.15, 0, 1.7), (.5, 0, 3.4), (1.0, 0, 5.0)], .15)], W.mat("palmt", (.34, .22, .12), .9, var=.3, scale=6)); q = []
            for a in np.linspace(0, 2 * math.pi, 10)[:-1]:
                for t in np.linspace(.08, 1, 9): L = 2.3 * t; z = 5.05 + .55 * math.sin(t * 2.2) - 1.1 * t * t; p_ = np.array([1 + math.cos(a) * L, math.sin(a) * L, z]); d_ = np.array([math.cos(a), math.sin(a), -.35]); n_ = np.array([-math.sin(a), math.cos(a), 0]) * .46 * (1 - .6 * t); q.append(np.array([p_ - d_ * .16, p_ + n_ - np.array([0, 0, .22]), p_ + d_ * .30, p_ - n_ - np.array([0, 0, .22])]))
            fr = W.merged("pfr", q, leaf, None, np.repeat(np.linspace(0, 1, len(q))[:, None] % .3 / .3 * np.array([[.20, .30, .04]]) + np.array([[.05, .22, .03]]), 4, 0))
            for x, y in spots(c["palms"], 1, 9):
                k, a = rng.uniform(.8, 1.4), rng.uniform(0, 6)
                for m_ in (tk, fr): o = W.link(bpy.data.objects.new("pa", m_)); o.location = (x, y, 0); o.scale = (k,) * 3; o.rotation_euler = (0, 0, a)
        if c.get("cactus"):
            me = scatter_mesh("cac", [R.cyl(.2, 2.2, (0, 0, 1.1), "x", r2=.17), R.ball(.18, .18, .18, (0, 0, 2.2), "x"), R.tube([(.15, 0, 1.0), (.6, 0, 1.1), (.62, 0, 1.8)], .12), R.tube([(-.15, 0, 1.3), (-.5, 0, 1.35), (-.52, 0, 1.9)], .11)], W.mat("cact", (.10, .30, .12), .8, var=.3))
            for x, y in spots(c["cactus"], 1, 12): o = W.link(bpy.data.objects.new("ca", me)); o.location = (x, y, 0); o.scale = (rng.uniform(.7, 1.6),) * 3; o.rotation_euler = (0, 0, rng.uniform(0, 6))
        if c.get("mesas"):
            m_ = W.mat("mesa", (.56, .22, .10), .95, var=.35, scale=.25, ink=.6)
            for x, y in spots(c["mesas"], 14, 30): h = rng.uniform(8, 24); o = W.link(bpy.data.objects.new("me", scatter_mesh("me", [R.cyl(h * .55, h * .5, (0, 0, h * .25), "x", r2=h * .46), R.cyl(h * .42, h * .5, (0, 0, h * .72), "x", r2=h * .38)], m_))); o.location = (x, y + 20, -1); o.scale = (1, rng.uniform(.8, 1.6), 1)
        if c.get("stumps"): me = scatter_mesh("stm", [R.cyl(.16, 2.2, (0, 0, 1.1), "x", r2=.06), R.tube([(0, 0, 1.4), (.5, 0, 2.0)], .05)], bark); [(lambda o: (setattr(o, "location", (x, y, 0)), setattr(o, "rotation_euler", (rng.uniform(-.2, .2), 0, rng.uniform(0, 6)))))(W.link(bpy.data.objects.new("su", me))) for x, y in spots(c["stumps"], 0, 12)]
        if g in ("grass", "forest", "dirt", "gravel", "mud"): P = [(x, y, 0) for x, y in zip(rng.uniform(-cl_ - 20, cl_ + 20, 3600), rng.uniform(-16, 34, 3600)) if abs(x) > cl_ - .4]; W.tufts("tufts", P, rng, blade, ((.07, .19, .03), (.42, .52, .10)) if g != "mud" else ((.12, .12, .04), (.30, .26, .10))); g in ("grass", "forest") and W.tufts("fl", P[::13], rng, blade, ((.9, .62, .05), (.95, .90, .55)), .22, 4)

    def show(s, v): s.col.hide_render = not v


def sky(st, T, kind, sun):
    st.light(T, sun)
    if kind.get("space"): st.mixf[0].default_value = st.mixf[1].default_value = 1; st.sun.data.energy = 4; st.sun.data.color = (1, 1, 1); st.bg.inputs[1].default_value = .35
    if kind.get("room"): st.sun.data.energy = .0; st.bg.inputs[0].default_value = (.62, .60, .66, 1); st.bg.inputs[1].default_value = .42


def puffs(n=40):
    L = []
    for i in range(n):
        m = bpy.data.materials.new(f"pf{i}"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, K = nt.nodes.new, nt.links.new; t = N("ShaderNodeTexImage"); t.image = W.img("puff"); c = N("ShaderNodeVectorMath"); c.operation = "MULTIPLY"; e = N("ShaderNodeEmission"); tr = N("ShaderNodeBsdfTransparent"); ml = N("ShaderNodeMath"); ml.operation = "MULTIPLY"; mx = N("ShaderNodeMixShader"); o = N("ShaderNodeOutputMaterial"); K(t.outputs[0], c.inputs[0]); K(c.outputs[0], e.inputs[0]); K(t.outputs[1], ml.inputs[0]); K(ml.outputs[0], mx.inputs[0]); K(tr.outputs[0], mx.inputs[1]); K(e.outputs[0], mx.inputs[2]); K(mx.outputs[0], o.inputs[0]); m.surface_render_method = "BLENDED"
        q = W.mesh("pf", [(-.5, 0, -.5), (.5, 0, -.5), (.5, 0, .5), (-.5, 0, .5)], [(0, 1, 2, 3)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); q.visible_shadow = False; q.hide_render = True; L.append((q, c, ml))
    return L
FX = dict(dust=((1, .94, .84), .6, .5, 1.), smoke=((.34, .32, .36), .9, 2.2, 1.6), steam=((1.2, 1.2, 1.25), .8, 2.0, 1.3), splash=((.75, 1.05, 1.25), .5, 1.1, .8), sand=((1.1, .88, .58), .6, .6, 1.), snow=((1.25, 1.28, 1.35), .5, .6, 1.))
