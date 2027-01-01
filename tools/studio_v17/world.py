"""Studio v17 - Blender building blocks (EEVEE, native 1080x1920). Every material writes an 'ink' AOV:
0 = no lines (foliage, sky), 1 = inked object, 2 = painted character card (left untouched by the brush filter)."""
import bpy, math, os
import numpy as np
from mathutils import Vector

TEX = ""


def reset(w, h, samples=16):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y = w, h; r.fps = 30
    s.eevee.taa_render_samples = samples; s.eevee.use_raytracing = False; vl = s.view_layers[0]; vl.use_pass_z = vl.use_pass_normal = True; a = vl.aovs.add(); a.name = "ink"; a.type = "VALUE"
    im = r.image_settings
    if hasattr(im, "media_type"): im.media_type = "MULTI_LAYER_IMAGE"
    im.file_format = "OPEN_EXR_MULTILAYER"; im.color_depth = "16"; im.exr_codec = "NONE"; im.use_exr_interleave = True; r.film_transparent = False; r.use_persistent_data = True
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; return s


def img(name): return bpy.data.images.load(os.path.abspath(f"{TEX}/{name}.png"), check_existing=True)


def mat(name, col=(.5, .5, .5), rough=.6, metal=0., ink=1., tex=None, emit=0., var=.10, scale=2.2, alpha=1., coat=0., uvscale=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; K = nt.links.new
    out = N("ShaderNodeOutputMaterial"); b = N("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Specular IOR Level"].default_value = .35
    av = N("ShaderNodeOutputAOV"); av.aov_name = "ink"; av.inputs["Value"].default_value = ink; tc = N("ShaderNodeTexCoord")
    if tex:
        t = N("ShaderNodeTexImage"); t.image = img(tex); c = t.outputs["Color"]
        if uvscale: mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*uvscale, 1); K(tc.outputs["UV"], mp.inputs["Vector"]); K(mp.outputs["Vector"], t.inputs["Vector"])
    else: rg = N("ShaderNodeRGB"); rg.outputs[0].default_value = (*col, 1); c = rg.outputs[0]
    if var:                                        # brushed tone: stretched noise, two scales
        mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1.4, .45); K(tc.outputs["Object"], mp.inputs["Vector"]); n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 4; n.inputs["Distortion"].default_value = .7; K(mp.outputs["Vector"], n.inputs["Vector"])
        mr = N("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .32; mr.inputs["From Max"].default_value = .68; mr.inputs["To Min"].default_value = 1 - var * 1.6; mr.inputs["To Max"].default_value = 1 + var; K(n.outputs[0], mr.inputs["Value"])
        mx = N("ShaderNodeVectorMath"); mx.operation = "SCALE"; K(c, mx.inputs[0]); K(mr.outputs[0], mx.inputs["Scale"]); c = mx.outputs[0]
    K(c, b.inputs["Base Color"])
    if emit: K(c, b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit
    sh = b.outputs[0]
    if alpha < 1: tr = N("ShaderNodeBsdfTransparent"); ms = N("ShaderNodeMixShader"); ms.inputs[0].default_value = alpha; K(tr.outputs[0], ms.inputs[1]); K(sh, ms.inputs[2]); sh = ms.outputs[0]; m.surface_render_method = "BLENDED"
    K(sh, out.inputs["Surface"]); m["bsdf"] = b.name; return m


def bsdf(m): return m.node_tree.nodes[m["bsdf"]]


def ghost(name, col, strength=1.2, base=.10):      # glowing see-through shell for the cut-away shot
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; K = nt.links.new; o = N("ShaderNodeOutputMaterial"); e = N("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = strength; t = N("ShaderNodeBsdfTransparent"); mx = N("ShaderNodeMixShader"); lw = N("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .35; mr = N("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = base; mr.inputs["To Max"].default_value = .85
    K(lw.outputs["Facing"], mr.inputs["Value"]); K(mr.outputs[0], mx.inputs[0]); K(t.outputs[0], mx.inputs[1]); K(e.outputs[0], mx.inputs[2]); K(mx.outputs[0], o.inputs[0]); m.surface_render_method = "BLENDED"; return m


def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None): o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent)


def mesh(name, v, f, m, parent=None, uv=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, x)) for x in v], [], [tuple(map(int, x)) for x in f]); me.materials.append(m)
    if uv is not None: l = me.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    me.update()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return link(bpy.data.objects.new(name, me), parent)


def box(name, size, loc, m, bev=.02, parent=None, rot=(0, 0, 0), seg=2, taper=None):
    """taper=(sx,sy): scale of the top face. Box UVs cover 0-1 on every face."""
    x, y, z = (k / 2 for k in size); tx, ty = taper or (1, 1); v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * tx, -y * ty, z), (x * tx, -y * ty, z), (x * tx, y * ty, z), (-x * tx, y * ty, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; o = mesh(name, v, f, m, parent, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] * 6); o.location = loc; o.rotation_euler = rot
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = min(bev, min(size) * .45); b.segments = seg; b.limit_method = "ANGLE"
    return o


def cyl(name, r, d, loc, m, axis="z", parent=None, n=28, r2=None):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); r2 = r if r2 is None else r2; v = [(r * np.cos(t), r * np.sin(t), -d / 2) for t in a] + [(r2 * np.cos(t), r2 * np.sin(t), d / 2) for t in a]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]; o = mesh(name, v, f, m, parent); o.location = loc; o.rotation_euler = {"z": (0, 0, 0), "x": (0, math.pi / 2, 0), "y": (math.pi / 2, 0, 0)}[axis]; o.data.polygons.foreach_set("use_smooth", [True] * n + [False] * 2); return o


def tube(name, pts, r, m, parent=None):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 3; s = c.splines.new("POLY"); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    c.materials.append(m); return link(bpy.data.objects.new(name, c), parent)


def wheel(name, r, w, loc, M, parent):             # axis along x; returns the empty to spin
    e = empty(name, loc, parent); sd = 1 if loc[0] > 0 else -1; t = cyl(name + "t", r, w, (0, 0, 0), M["tire"], "x", e, 36); b = t.modifiers.new("b", "BEVEL"); b.width = .05; b.segments = 3; b.limit_method = "ANGLE"
    cyl(name + "r", r * .62, .03, (sd * w * .5, 0, 0), M["steel"], "x", e); cyl(name + "h", r * .24, .08, (sd * (w * .5 + .02), 0, 0), M["dark"], "x", e, 16)
    for k in range(6): a = k * math.pi / 3; box(name + f"s{k}", (.035, r * .15, r * .50), (sd * (w * .5 + .02), math.cos(a) * r * .38, math.sin(a) * r * .38), M["steel"], .01, e, (a - math.pi / 2, 0, 0)); 
    for k in range(18): a = k * math.pi / 9; box(name + f"g{k}", (w * .96, .035, .03), (0, math.cos(a) * r, math.sin(a) * r), M["tire"], 0, e, (a - math.pi / 2, 0, 0))
    return e


def merged(name, parts, m, normals=None, cols=None):
    V = np.concatenate([p for p in parts]); n = len(V) // 4; me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype(np.float32).ravel()); me.loops.add(len(V)); me.loops.foreach_set("vertex_index", np.arange(len(V), dtype=np.int32)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n, dtype=np.int32) * 4); me.update(calc_edges=True); me.validate()
    if cols is not None: a = me.color_attributes.new("tone", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([cols, np.ones((len(cols), 1))], 1).astype(np.float32).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if normals is not None: me.normals_split_custom_set_from_vertices(normals.astype(np.float32))
    me.materials.append(m); return me


def leafmat(name, rough=.7):
    m = mat(name, ink=0, var=0, rough=rough); nt = m.node_tree; a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "tone"; c = bsdf(m).inputs["Base Color"]; nt.nodes.remove(c.links[0].from_node); nt.links.new(a.outputs[0], c); return m


def quads(c, n_dir, size, rng, flat=.0):           # leaf quads around centres c, roughly facing n_dir
    k = len(c); d = n_dir + rng.normal(0, .55, (k, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, rng.normal(0, 1, (k, 3))); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(d, u); s = size * rng.uniform(.6, 1.35, (k, 1)); return np.stack([c - u * s * .55, c - v * s, c + u * s * .55, c + v * s], 1).reshape(-1, 3)


def tree_mesh(seed, leaf, bark, pal, h=6.5, n=5200):
    rng = np.random.default_rng(seed); cl = [(rng.normal(0, .95), rng.normal(0, .95), h * rng.uniform(.46, .92), rng.uniform(.75, 1.30)) for _ in range(13)]; P, Nn, C = [], [], []
    for x, y, z, r in cl:
        k = n // 13; d = rng.normal(0, 1, (k, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); p = np.array([x, y, z]) + d * r * rng.uniform(.72, 1.06, (k, 1)) * np.array([1.15, 1.15, .78]); P.append(quads(p, d, .155, rng)); nn = d * .75 + (p - np.array([0, 0, h * .62])) / 3; nn /= np.linalg.norm(nn, axis=1, keepdims=True); Nn.append(np.repeat(nn, 4, 0))
        t = np.clip((d[:, 2] * .5 + .5) * .75 + rng.uniform(-.2, .35, k), 0, 1)[:, None]; C.append(np.repeat(np.array(pal[0]) + (np.array(pal[1]) - np.array(pal[0])) * t, 4, 0))
    me = merged(f"tree{seed}", P, leaf, np.concatenate(Nn), np.concatenate(C)); tr = []
    for b in [(0, 0, h * .6, .17)] + [(x * .8, y * .8, z * .95, .06) for x, y, z, _ in cl[:6]]: tr.append(b)
    return me, tr


def place_tree(me, tr, bark, loc, s, rz):
    o = bpy.data.objects.new("tree", me); o.location = loc; o.scale = (s,) * 3; o.rotation_euler = (0, 0, rz); link(o)
    key = me.name + "_bark"
    if key not in bpy.data.meshes:
        P = []
        for x, y, z, r in tr:
            a = np.array([0, 0, 0 if r > .1 else 1.9]); b = np.array([x, y, z]); k = 7
            for i in range(k): t0, t1 = 2 * math.pi * i / k, 2 * math.pi * (i + 1) / k; f = lambda t, q: np.array([math.cos(t) * q, math.sin(t) * q, 0]); P.append(np.array([a + f(t0, r * 1.25), a + f(t1, r * 1.25), b + f(t1, r * .5), b + f(t0, r * .5)]))
        mb = merged(key, P, bark)
    t = bpy.data.objects.new("bark", bpy.data.meshes[key]); t.location = loc; t.scale = (s,) * 3; t.rotation_euler = (0, 0, rz); link(t); return o


def tufts(name, pts, rng, m, pal, h=.34, blades=13, flowers=.0):
    P, N, C = [], [], []; pts = np.asarray(pts, float).reshape(-1, 3)
    if not len(pts): return empty(name)
    for (x, y, z), s in zip(pts, rng.uniform(.6, 1.5, len(pts))):
        k = blades; a = rng.uniform(0, 6.28, k); l = h * s * rng.uniform(.55, 1.2, k); b = np.stack([x + rng.normal(0, .07, k), y + rng.normal(0, .07, k), np.full(k, z)], 1); d = np.stack([np.cos(a), np.sin(a), np.zeros(k)], 1); w = np.stack([-np.sin(a), np.cos(a), np.zeros(k)], 1) * .018 * (1 + s)
        mid = b + d * l[:, None] * .22 + np.array([0, 0, 1]) * l[:, None] * .6; tip = b + d * l[:, None] * .62 + np.array([0, 0, 1]) * l[:, None]; q = np.stack([b - w, b + w, tip + w * .1, mid - w], 1).reshape(-1, 3); P.append(q); N.append(np.tile([0, -.25, 1.], (4 * k, 1))); t = rng.uniform(0, 1, (k, 1)); c = np.array(pal[0]) + (np.array(pal[1]) - np.array(pal[0])) * t; cc = np.repeat(c, 4, 0); cc[0::4] *= .55; cc[1::4] *= .55; C.append(cc)
    return link(bpy.data.objects.new(name, merged(name, P, m, np.concatenate(N), np.concatenate(C))))


# ------------------------------------------------ characters on cards
class Card:
    """Camera-facing card that plays a painted sprite sequence. `scale` = head diameter in metres."""
    X0, X1, Y0, Y1 = -1.7, 1.7, -.25, 3.55

    def __init__(s, name, scale, lit=.72):
        v = [(s.X0, 0, s.Y0), (s.X1, 0, s.Y0), (s.X1, 0, s.Y1), (s.X0, 0, s.Y1)]; m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; K = nt.links.new
        o = N("ShaderNodeOutputMaterial"); s.t = N("ShaderNodeTexImage"); s.t.extension = "CLIP"; e = N("ShaderNodeEmission"); s.g = N("ShaderNodeVectorMath"); s.g.operation = "MULTIPLY"; tr = N("ShaderNodeBsdfTransparent"); mx = N("ShaderNodeMixShader"); av = N("ShaderNodeOutputAOV"); av.aov_name = "ink"; av.inputs["Value"].default_value = 2
        K(s.t.outputs["Color"], s.g.inputs[0]); K(s.g.outputs[0], e.inputs[0]); K(s.t.outputs["Alpha"], mx.inputs[0]); K(tr.outputs[0], mx.inputs[1]); K(e.outputs[0], mx.inputs[2]); K(mx.outputs[0], o.inputs[0]); m.surface_render_method = "DITHERED"
        s.o = mesh(name, v, [(0, 1, 2, 3)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); s.o.scale = (scale,) * 3; s.cur = None; s.sh = s.o

    def set(s, path, loc, cam, light=(1, 1, 1), flip=False, roll=0.):
        if path is None: s.o.hide_render = True; return
        s.o.hide_render = False
        if path != s.cur:
            old = s.t.image; s.t.image = bpy.data.images.load(os.path.abspath(path)); s.cur = path
            if old: bpy.data.images.remove(old)
        s.o.location = loc; d = Vector(cam) - Vector(loc); s.o.rotation_euler = (0, roll, math.atan2(d.x, -d.y)); k = abs(s.o.scale.y); s.o.scale = (-k if flip else k, k, k); s.g.inputs[1].default_value = light


def look(cam, pos, tgt, roll=0.):
    d = Vector(tgt) - Vector(pos); q = d.to_track_quat("-Z", "Y"); cam.location = pos; cam.rotation_euler = q.to_euler(); cam.rotation_euler.rotate_axis("Z", roll)
