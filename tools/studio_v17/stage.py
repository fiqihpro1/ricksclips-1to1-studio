"""Studio v17 - a ready outdoor stage: sky with day/dusk/night, sun, grass, hills, trees, and the render loop.
An episode adds its own props on top. Interiors: call Stage(outdoor=False) and build the room."""
import bpy, json, math, os, sys, time
import numpy as np
from pathlib import Path
import world as W
from shotkit import cl, lp

def aim(d): return W.Vector(d).to_track_quat("-Z", "Y").to_euler()


class Stage:
    def __init__(s, work, scale, w=1080, h=1920, outdoor=True, seed=2, clear=7.):
        """clear = half-width of the area around x = 0 that stays free of trees and tall grass."""
        s.work = Path(work).resolve(); s.meta = json.load(open(s.work / "meta.json")); W.TEX = s.meta["tex"]; s.sc = W.reset(w, h, 16); s.sc.render.resolution_percentage = int(scale); s.rng = np.random.default_rng(seed); s.cards = {}
        s.cam = W.link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); s.sc.camera = s.cam; s.cam.data.sensor_fit = "VERTICAL"; s.cam.data.clip_start = .05; s.cam.data.clip_end = 1200
        d = bpy.data.lights.new("sun", "SUN"); d.angle = .02; s.sun = W.link(bpy.data.objects.new("sun", d)); nt = s.sc.world.node_tree; s.bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground"); ow = nt.nodes.get("World Output") or nt.nodes.new("ShaderNodeOutputWorld"); nt.links.new(s.bg.outputs[0], ow.inputs[0]); s._sky()
        if outdoor: s._land(clear)

    def _sky(s):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=500); s.dome = bpy.context.object; s.dome.visible_shadow = False; s.dome.data.polygons.foreach_set("use_smooth", [True] * len(s.dome.data.polygons)); m = bpy.data.materials.new("sky"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; K = nt.links.new; tx = []
        for k in ("day", "dusk", "night"): t = N("ShaderNodeTexImage"); t.image = W.img("sky_" + k); tx.append(t)
        pick = lambda soc, nm, ty: [q for q in soc if q.type == ty and (nm is None or q.name == nm)][0]; prev = tx[0].outputs[0]; s.mixf = []
        for t in tx[1:]: x = N("ShaderNodeMix"); x.data_type = "RGBA"; K(prev, pick(x.inputs, "A", "RGBA")); K(t.outputs[0], pick(x.inputs, "B", "RGBA")); s.mixf.append(pick(x.inputs, "Factor", "VALUE")); prev = pick(x.outputs, None, "RGBA")
        e = N("ShaderNodeEmission"); K(prev, e.inputs[0]); o = N("ShaderNodeOutputMaterial"); K(e.outputs[0], o.inputs[0]); s.dome.data.materials.append(m)

    def _land(s, clear):
        rng = s.rng; G = W.mat("grass", tex="grass", rough=.95, ink=0, var=.12, scale=.12, uvscale=(40, 40)); n = 90; xs = np.linspace(-210, 210, n); X, Y = np.meshgrid(xs, xs); s.h = lambda x, y: float(9 * (1 - math.cos(cl((math.hypot(x, y) - 34) / 120) * math.pi)) / 2 * (1 + .4 * math.sin(x * .031) + .3 * math.sin(y * .043 + 1)))
        V = [(x, y, s.h(x, y)) for x, y in zip(X.ravel(), Y.ravel())]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]; W.mesh("land", V, F, G, uv=[(V[k][0] / 400, V[k][1] / 400) for f in F for k in f], smooth=True)
        for d, hh, col in ((330, 46, (.20, .36, .52)), (370, 74, (.34, .52, .72))):
            a = np.linspace(0, 2 * np.pi, 180); r = hh * (.45 + .3 * np.sin(a * 7 + d) + .16 * np.sin(a * 17) + .09 * np.sin(a * 41)); v = [(d * math.cos(t), d * math.sin(t), -2) for t in a] + [(d * math.cos(t), d * math.sin(t), max(5, z)) for t, z in zip(a, r)]; W.mesh("mt", v, [(i, i + 1, 180 + i + 1, 180 + i) for i in range(179)], W.mat(f"mt{d}", col, 1, ink=0, var=.08, scale=.03))
        leaf, blade, bark = W.leafmat("leaf"), W.leafmat("blade"), W.mat("bark", (.17, .10, .06), .9, ink=0, var=.3, scale=6); T = [W.tree_mesh(i, leaf, bark, p) for i, p in enumerate([((.030, .105, .022), (.26, .46, .07)), ((.040, .125, .020), (.36, .50, .08)), ((.020, .085, .030), (.16, .38, .09))])]
        for i in range(90):
            a = rng.uniform(0, 2 * math.pi); r = clear + 9 + abs(rng.normal(0, 1)) * 38; x, y = r * math.cos(a), r * math.sin(a)
            if abs(x) > clear + 2: me, tr = T[i % 3]; W.place_tree(me, tr, bark, (x, y, s.h(x, y) - .1), rng.uniform(.75, 1.5), rng.uniform(0, 6))
        P = [(x, y, 0) for x, y in rng.uniform(-26, 26, (2600, 2)) if abs(x) > clear]; W.tufts("tufts", P, rng, blade, ((.07, .19, .03), (.42, .52, .10))); W.tufts("flowers", P[::14], rng, blade, ((.9, .62, .05), (.95, .90, .55)), .22, 4)

    def light(s, T, sun=(-.62, .60, -.66)):
        """T: 0 day, 1 dusk, 2 night. sun = direction the light travels; light the side the camera sees."""
        d, n = cl(T), cl(T - 1); s.mixf[0].default_value = d; s.mixf[1].default_value = n; s.sun.data.energy = lp(lp(4.3, 2.6, d), .62, n); s.sun.data.color = lp(lp((1, .94, .80), (1, .50, .22), d), (.42, .58, 1.), n); s.sun.rotation_euler = aim(sun)
        s.bg.inputs[0].default_value = (*lp(lp((.44, .62, .95), (.62, .42, .52), d), (.10, .19, .50), n), 1); s.bg.inputs[1].default_value = lp(lp(.85, .60, d), .62, n)

    def lamp(s, name, kind, energy, col, loc, direction=(0, 0, -1), **kw):
        d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = col; o = W.link(bpy.data.objects.new(name, d)); o.location = loc; o.rotation_euler = aim(direction)
        for k, v in kw.items(): setattr(d, k, v)
        return o

    def actor(s, f, who, loc, cam, head=.70, tint=None, T=0., flip=False):
        """Stand a character at loc (feet). head = head diameter in metres; a figure is about 2.7 heads tall."""
        if who not in s.cards: s.cards[who] = W.Card(who, head)
        s.cards[who].set(s.meta["sprites"].get(str(f), {}).get(who), loc, cam, tint or lp((1.08,) * 3, (.78, .74, .80), cl(T - 1)), flip)

    def camera(s, pos, tgt, fov, roll=0.): W.look(s.cam, pos, tgt, roll); s.cam.data.angle = math.radians(fov)

    def run(s, spec, frame):
        fr = []
        for p in spec.split(","):
            if "-" in p: a, b = p.split("-"); fr += range(int(a), int(b) + 1)
            elif p: fr.append(int(p))
        P, E, T = (s.work / k for k in ("png", "exr", "tmp")); t0 = time.time()
        for d in (P, E, T): d.mkdir(exist_ok=True)
        done = lambda f: (P / f"{f:05d}.png").exists(); fr = fr if "--redo" in sys.argv else [f for f in fr if not done(f)]
        for k, f in enumerate(fr):
            while sum(not done(g) for g in fr[:k]) > 12: time.sleep(.3)       # never outrun the finisher (82 MB per frame)
            frame(f); q = T / f"{f:05d}.exr"; s.sc.render.filepath = str(q); bpy.ops.render.render(write_still=True); os.replace(q, E / q.name)
        print("rendered", len(fr), "s/frame", round((time.time() - t0) / max(1, len(fr)), 2))
