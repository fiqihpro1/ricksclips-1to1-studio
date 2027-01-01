"""blender -b -P scene.py -- <workdir> <scale%> <frames: 0,30,60 or a-b[:step]>"""
import bpy, json, math, os, sys, time
import numpy as np
from pathlib import Path
H_ = Path(__file__).resolve().parent; ROOT = H_.parents[2]; sys.path[:0] = [str(H_), str(ROOT / "tools/studio_v17")]
import world as W, shots as S, cars
from world import box, cyl, tube, mat, mesh, empty, wheel
A = sys.argv[sys.argv.index("--") + 1:]; WD = Path(A[0]).resolve(); meta = json.load(open(WD / "meta.json")); W.TEX = meta["tex"]; t00 = time.time()
sc = W.reset(1080, 1920, 16); sc.render.resolution_percentage = int(A[1]); rng = np.random.default_rng(2)
M = dict(yel=mat("yel", (.90, .43, .025), .38, var=.10, coat=.25), yel2=mat("yel2", (.62, .27, .02), .5), dark=mat("dark", (.030, .028, .036), .55), blk=mat("blk", (.012, .012, .016), .5), steel=mat("steel", (.52, .54, .58), .34, .35), silver=mat("silver", (.66, .68, .72), .42, .25, var=.14), tire=mat("tire", (.022, .021, .026), .8), cream=mat("cream", (.72, .62, .44), .6), conc=mat("conc", (.50, .49, .47), .85, var=.18),
         orange=mat("orange", (.92, .20, .02), .5), white=mat("white", (.86, .86, .84), .5), leather=mat("leather", (.30, .13, .065), .55), glass=mat("glass", (.55, .75, .92), .05, ink=0, var=0, alpha=.035), dglass=mat("dglass", (.05, .09, .14), .12, var=.2), wood=mat("wood", (.20, .12, .07), .8), green=mat("green", (.02, .20, .10), .5), red=mat("red", (.60, .02, .02), .4), vest=mat("vest", (.55, .80, .05), .6), screen=mat("screen", (.2, .6, .9), .3, emit=1.2, var=0))
lamp = {k: mat(k, c, .3, emit=1., var=0) for k, c in dict(head=(1, .90, .66), amber=(1, .36, .02), tail=(1, .05, .03), work=(1, .94, .78)).items()}
def glow(k, v): W.bsdf(lamp[k]).inputs["Emission Strength"].default_value = v

# ------------------------------------------------------------ ground, horizon
G = mat("grass", tex="grass", rough=.95, ink=0, var=.12, scale=.12, uvscale=(40, 40)); RD = mat("road", tex="road", rough=.9, ink=0, var=.06, scale=.3)
for i in range(-4, 10): mesh("road", [(-7.5, i * 30, 0), (7.5, i * 30, 0), (7.5, i * 30 + 30, 0), (-7.5, i * 30 + 30, 0)], [(0, 1, 2, 3)], RD, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
GR = mat("gravel", (.40, .34, .27), .95, ink=0, var=.35, scale=9)
for x0, x1 in ((-9.2, -7.5), (7.5, 9.2)): mesh("gr", [(x0, -120, -.01), (x1, -120, -.01), (x1, 300, -.01), (x0, 300, -.01)], [(0, 1, 2, 3)], GR, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
def hill(x0, sgn):
    nx, ny = 46, 110; xs = np.linspace(0, 125, nx) ** 1.0; ys = np.linspace(-150, 268, ny); X, Y = np.meshgrid(xs, ys); Z = -.04 + 11 * (1 - np.cos(np.clip((X - 24) / 90, 0, 1) * np.pi)) / 2 * (1 + .45 * np.sin(Y * .031 + sgn) + .25 * np.sin(Y * .083 + 2)) + .22 * np.sin(X * .5) * np.sin(Y * .41) * np.clip(X / 6, 0, 1)
    V = np.stack([x0 + sgn * X, Y, Z], -1).reshape(-1, 3); F = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]; F = F if sgn > 0 else [f[::-1] for f in F]; uv = [(V[k][0] / 400, V[k][1] / 400) for f in F for k in f]; mesh("hill", V, F, G, uv=uv, smooth=True)
    def h(x, y): X_ = abs(x - x0); return float(-.04 + 11 * (1 - math.cos(S.cl((X_ - 24) / 90) * math.pi)) / 2 * (1 + .45 * math.sin(y * .031 + sgn) + .25 * math.sin(y * .083 + 2)))
    return h
hL, hR = hill(-9.2, -1), hill(9.2, 1)
for d, hh, col in ((330, 46, (.20, .36, .52)), (370, 74, (.34, .52, .72))):
    a = np.linspace(0, 2 * np.pi, 180); r = hh * (.45 + .3 * np.sin(a * 7 + d) + .16 * np.sin(a * 17) + .09 * np.sin(a * 41)); v = [(d * math.cos(t), 60 + d * math.sin(t), -2) for t in a] + [(d * math.cos(t), 60 + d * math.sin(t), max(5, z)) for t, z in zip(a, r)]; n = 180; mesh("mt", v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat(f"mt{d}", col, 1, ink=0, var=.08, scale=.03))
leaf = W.leafmat("leaf"); gl = W.leafmat("blade"); bark = mat("bark", (.17, .10, .06), .9, ink=0, var=.3, scale=6)
T = [W.tree_mesh(i, leaf, bark, p) for i, p in enumerate([((.030, .105, .022), (.26, .46, .07)), ((.040, .125, .020), (.36, .50, .08)), ((.020, .085, .030), (.16, .38, .09))])]
for i in range(150):
    sd = -1 if i % 2 else 1; x = sd * (13.5 + abs(rng.normal(0, 1)) * 15 + (i % 5) * 2); y = rng.uniform(-110, 270); me, tr = T[i % 3]; W.place_tree(me, tr, bark, (x, y, (hL if sd < 0 else hR)(x, y) - .1), rng.uniform(.75, 1.5), rng.uniform(0, 6))
pts = [(sd * (9.0 + abs(rng.normal(0, 1)) * 2.6), y, -.02) for sd in (-1, 1) for y in rng.uniform(-25, 70, 1500)] + [(sd * rng.uniform(7.35, 8.9), y, 0) for sd in (-1, 1) for y in rng.uniform(-20, 50, 170)]
W.tufts("tufts", pts, rng, gl, ((.07, .19, .03), (.42, .52, .10)))
W.tufts("weeds", [(rng.choice([-5.9, 5.9, 1.9, -1.9]) + rng.normal(0, .05), y, 0) for y in rng.uniform(-14, 30, 34)], rng, gl, ((.10, .22, .04), (.44, .48, .12)), .15, 8)
W.tufts("flow", [(sd * rng.uniform(9.3, 12), y, .12) for sd in (-1, 1) for y in rng.uniform(-10, 40, 90)], rng, gl, ((.9, .62, .05), (.95, .90, .55)), .22, 4)
peb = [W.quads(np.stack([sd * rng.uniform(7.4, 9.1, 700), rng.uniform(-20, 50, 700), np.full(700, .03)], 1), np.tile([0, 0, 1.], (700, 1)), .045, rng) for sd in (-1, 1)]; W.link(bpy.data.objects.new("peb", W.merged("peb", peb, leaf, None, np.repeat(rng.uniform(.18, .55, (1400, 1)) * np.array([[1, .95, .88]]), 4, 0))))
for i in range(-8, 30):                         # guard rail (left), jersey barrier (right)
    y = i * 4; box("post", (.12, .16, .9), (-8.55, y, .40), M["steel"], .01); box("rail", (.06, 4.0, .30), (-8.43, y + 2, .68), M["silver"], .03); box("rail2", (.08, 4.0, .07), (-8.39, y + 2, .68), M["steel"], .02)
    box("jb", (.62, 3.9, .34), (8.25, y + 2, .17), M["conc"], .03, taper=(.62, 1)); box("jt", (.36, 3.9, .58), (8.25, y + 2, .62), M["conc"], .03, taper=(.66, 1))
    if i % 2 == 0: box("rf", (.03, .16, .10), (8.06, y + 1, .72), lamp["amber"], .01)
for y in range(-40, 200, 34):                   # lamp posts, power line
    cyl("lp", .09, 9, (9.6, y, 4.5), M["steel"], r2=.06); tube("arm", [(9.6, y, 8.9), (8.6, y, 9.3), (6.8, y, 9.35)], .05, M["steel"]); box("lh", (.9, .26, .12), (6.5, y, 9.33), M["steel"], .04); box("ll", (.7, .2, .03), (6.5, y, 9.25), lamp["work"], 0)
    cyl("pp", .13, 9.5, (-15, y + 9, 4.6), M["wood"], r2=.09); box("pa", (2.2, .12, .14), (-15, y + 9, 8.8), M["wood"], .01)
    for dx in (-.95, 0, .95): tube("wire", [(-15 + dx, y + 9 + 34 * u, 8.9 - 3.6 * u * (1 - u)) for u in np.linspace(0, 1, 9)], .018, M["blk"])
def gantry(y, face):
    for x in (-9.3, 9.9): cyl("gp", .16, 6.9, (x, y, 3.45), M["steel"])
    for z in (6.2, 6.9): box("gb", (19.3, .14, .14), (.3, y, z), M["steel"], .01)
    for i in range(20): box("gd", (.06, .06, .95), (-8.8 + i * .97, y, 6.55), M["steel"], 0, rot=(0, .8 if i % 2 else -.8, 0))
    sg = mat(f"sg{y}", tex="toll", emit=.25, var=.04); o = mesh("sgn", [(-3.6, 0, -1.1), (3.6, 0, -1.1), (3.6, 0, 1.1), (-3.6, 0, 1.1)], [(0, 1, 2, 3)], sg, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); o.location = (-2.6, y + .12 * face, 6.7); o.rotation_euler = (0, 0, 0 if face < 0 else math.pi)
gantry(46, -1); gantry(-52, 1)

# ------------------------------------------------------------ crash truck (front = -Y)
TR = empty("truck"); B = lambda n, s, l, m, b=.02, **k: box(n, s, l, M.get(m) or lamp[m], b, TR, **k)
B("chs", (.95, 7.2, .22), (0, 3.9, .62), "blk"); B("bump", (2.30, .34, .40), (0, -.10, .62), "cream", .07); B("bumpd", (2.0, .1, .12), (0, -.27, .50), "blk"); B("skirt", (2.1, 1.2, .3), (0, .6, .62), "dark")
hood = B("hood", (2.06, 1.62, .74), (0, .78, 1.14), "yel", .10, taper=(.93, .97)); B("scoop", (.95, .9, .09), (0, .72, 1.53), "yel2", .04)
for k in range(4): B("vent", (.72, .05, .03), (0, .45 + k * .16, 1.585), "blk", .0)
B("grF", (1.56, .07, .56), (0, -.035, 1.13), "steel", .05); B("grB", (1.40, .05, .44), (0, -.062, 1.13), "blk", .03)
for k in range(6): B("bar", (1.36, .05, .030), (0, -.095, .955 + k * .070), "steel", .008)
for x in (-.88, .88):
    B("hlB", (.28, .08, .42), (x, -.04, 1.13), "dark", .05); B("hl", (.21, .05, .18), (x, -.09, 1.22), "head", .04); B("ind", (.21, .05, .10), (x, -.09, 1.02), "amber", .03); B("fog", (.20, .04, .10), (x * .92, -.285, .66), "head", .03)
    B("fend", (.34, 1.25, .16), (x * 1.16, .72, 1.20), "yel", .07); B("arch", (.30, 1.12, .34), (x * 1.13, .72, .98), "blk", .12)
pl = mesh("plate", [(-.34, 0, -.11), (.34, 0, -.11), (.34, 0, .11), (-.34, 0, .11)], [(0, 1, 2, 3)], mat("plate", tex="plate", var=.05), TR, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); pl.location = (0, -.285, .66)
B("floor", (2.08, 1.75, .12), (0, 2.45, .80), "dark"); B("roof", (2.06, 1.72, .15), (0, 2.58, 2.58), "yel", .07, taper=(.95, .95)); B("backl", (2.02, .07, .75), (0, 3.28, 1.20), "yel"); B("backt", (2.02, .07, .22), (0, 3.28, 2.42), "yel"); B("liner", (1.9, 1.5, .04), (0, 2.55, 2.49), "cream", .01)
for x in (-.99, .99):
    sg = 1 if x > 0 else -1
    tube("pilA", [(x, 1.52, 1.50), (x * .95, 1.84, 2.54)], .055, M["yel"], TR); B("pilB", (.08, .13, 1.1), (x * .985, 3.03, 2.0), "yel"); B("door", (.08, 1.42, .74), (x, 2.28, 1.16), "yel", .03); B("sill", (.13, 1.44, .05), (x * 1.005, 2.28, 1.545), "blk", .015)
    B("dl", (.02, 1.20, .03), (x + sg * .046, 2.28, 1.36), "yel2", .0); B("hnd", (.05, .20, .05), (x + sg * .06, 2.78, 1.40), "blk", .015); B("step", (.24, 1.3, .07), (x * 1.03, 2.28, .58), "steel", .02); B("seam", (.02, .025, .70), (x + sg * .045, 1.60, 1.16), "blk", 0); B("seam2", (.02, .025, .70), (x + sg * .045, 2.97, 1.16), "blk", 0)
    tube("mirA", [(x, 1.66, 1.66), (x + sg * .30, 1.52, 1.74)], .022, M["blk"], TR); B("mir", (.22, .10, .42), (x + sg * .38, 1.50, 1.84), "blk", .05); B("mirG", (.17, .02, .34), (x + sg * .38, 1.56, 1.84), "silver", .02)
    sg_m = mat(f"sgt{sg}", tex="sign_truck", var=.04); q = mesh("sgt", [(0, -.52, -.17), (0, .52, -.17), (0, .52, .17), (0, -.52, .17)], [(0, 1, 2, 3)], sg_m, TR, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] if sg > 0 else [(1, 0), (0, 0), (0, 1), (1, 1)]); q.location = (x + sg * .052, 2.26, 1.07)
mesh("ws", [(-.95, 1.50, 1.53), (.95, 1.50, 1.53), (.90, 1.84, 2.50), (-.90, 1.84, 2.50)], [(0, 1, 2, 3)], M["glass"], TR); B("cowl", (1.96, .10, .08), (0, 1.50, 1.51), "blk", .02)
for x0 in (-.55, .25): tube("wip", [(x0, 1.45, 1.57), (x0 + .55, 1.60, 1.86)], .013, M["blk"], TR)
B("dash", (1.86, .40, .26), (0, 1.80, 1.43), "leather", .07); B("dashT", (1.8, .30, .05), (0, 1.78, 1.58), "dark", .02); B("tab", (.30, .03, .20), (-.08, 1.90, 1.70), "blk", .02); B("tabS", (.26, .01, .16), (-.08, 1.915, 1.70), "screen", 0)
st = W.link(bpy.data.objects.new("stw", bpy.data.meshes.new("stw")), TR); bpy.data.objects.remove(st)
sw = [(.42 + .19 * math.cos(a), 1.98 + .05 * math.sin(a), 1.55 + .17 * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 22)]; tube("stw", sw, .020, M["blk"], TR)
for x in (-.48, .42): B("seat", (.62, .55, .18), (x, 2.55, 1.05), "leather", .07); B("seatb", (.60, .17, .92), (x, 2.90, 1.52), "leather", .08); B("headr", (.34, .13, .22), (x, 2.90, 2.10), "leather", .06)
for i in range(9): B("cage", (.022, .022, .72), (-.9 + i * .225, 3.20, 1.95), "steel", 0)
for z in (1.75, 1.95, 2.15): B("cageh", (1.9, .022, .022), (0, 3.20, z), "steel", 0)
tube("hang", [(-.50, 1.88, 2.46), (-.50, 1.87, 2.28)], .006, M["blk"], TR); B("dice", (.09, .09, .09), (-.50, 1.87, 2.24), "red", .015, rot=(.3, .2, .5)); B("dice2", (.09, .09, .09), (-.40, 1.87, 2.20), "white", .015, rot=(.1, .5, .2)); B("cup", (.1, .1, .14), (-.42, 1.74, 1.68), "white", .02); B("pap", (.34, .22, .02), (-.66, 1.74, 1.62), "white", 0, rot=(.1, 0, .3))
B("lbar", (1.5, .26, .07), (0, 2.45, 2.69), "blk", .02); BEA = [B("bea", (.34, .22, .13), (x, 2.45, 2.78), "amber", .05) for x in (-.55, .55)]; B("beaC", (.5, .2, .1), (0, 2.45, 2.77), "white", .04); tube("ant", [(-.85, 3.0, 2.65), (-.88, 3.1, 3.7)], .012, M["blk"], TR)
B("bed", (2.2, 3.9, .14), (0, 5.35, .98), "dark"); B("bedS", (2.26, 3.9, .10), (0, 5.35, .90), "yel"); 
for x in (-1.10, 1.10):
    for i in range(6): B("bp", (.05, .06, .55), (x, 3.55 + i * .72, 1.30), "yel", .01)
    for z in (1.32, 1.56): B("br", (.05, 3.75, .06), (x, 5.35, z), "yel", .01)
    B("refl", (.02, 3.7, .10), (x * 1.032, 5.35, .90), "red", 0)
    for i in range(0, 8, 2): B("reflw", (.022, .46, .10), (x * 1.034, 3.75 + i * .46, .90), "white", 0)
for i, (x, y) in enumerate([(-.6, 3.9), (-.1, 3.8), (.5, 4.0), (-.5, 4.7), (.2, 4.8)]):     # stacked cones, sand bags, tool box
    for k in range(3): cyl("cs", .17, .42, (x, y, 1.30 + k * .13), M["orange"], parent=TR, r2=.035); cyl("cw", .125, .09, (x, y, 1.36 + k * .13), M["white"], parent=TR, r2=.095)
B("tbox", (1.8, .6, .5), (0, 5.55, 1.30), "steel", .04); B("tboxl", (1.84, .64, .07), (0, 5.55, 1.58), "silver", .02)
WH = [wheel(f"w{i}", .50, .30, (x, y, .50), M, TR) for i, (x, y) in enumerate([(-.98, .72), (.98, .72), (-.98, 5.6), (.98, 5.6)])]
# arrow board, faces +Y
for x in (-.75, .75): B("abp", (.09, .09, 1.9), (x, 6.75, 1.95), "steel"); tube("abb", [(x, 6.75, 2.5), (x, 5.9, 1.1)], .035, M["steel"], TR)
B("ab", (2.5, .14, 1.28), (0, 6.80, 3.28), "blk", .04); B("abf", (2.6, .10, 1.38), (0, 6.77, 3.28), "dark", .03)
on = [(-4, 0), (-3, 1), (-3, -1), (-2, 2), (-2, -2), (-3, 0), (-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (3, 0), (4, 0)]
for gx in range(-4, 5):
    for gz in range(-2, 3):
        if (gx, gz) in on: cyl("bulb", .078, .05, (gx * .26, 6.89, 3.28 + gz * .23), lamp["amber"], "y", TR, 14); cyl("br", .105, .04, (gx * .26, 6.875, 3.28 + gz * .23), M["steel"], "y", TR, 14)
        elif (gx + gz) % 2 == 0: cyl("bo", .05, .04, (gx * .26, 6.88, 3.28 + gz * .23), M["dark"], "y", TR, 10)
B("hitch", (1.9, .30, .9), (0, 7.42, .85), "dark", .03); CHW = mat("chev", tex="chev", var=.05); CRW = mat("chevrw", tex="chev_rw", var=.05)
# folding attenuator: 6 bays x 2 folds, panel length preserved while it collapses
NB, FO = 6, 12; FR = [box("fr", (2.16, .07, 1.02), (0, 0, 0), M["yel"], .025, TR) for _ in range(NB + 1)]; FRW = [box("frw", (.05, .075, .9), (sx * 1.08, 0, 0), CRW, 0, TR) for _ in range(NB + 1) for sx in (-1, 1)]
def fold_mesh(name):
    v = [(0, 0, 0)] * ((2 * FO + 1) * 4); f = []; n = 2 * FO + 1
    for i in range(n - 1): f += [(i, i + 1, n + i + 1, n + i), (2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
    return mesh(name, v, f, M["silver"], TR)
FM = fold_mesh("fold"); NP = box("nosep", (2.3, .12, 1.14), (0, 0, 0), CHW, .03, TR); NF = box("nosef", (2.36, .09, 1.20), (0, 0, 0), M["yel"], .04, TR); CW = [wheel(f"cw{i}", .17, .12, (x, 0, .17), M, TR) for i, x in enumerate((-.85, .85))]
def attenuator(c):
    sy = lambda s: S.REAR + S.L0 * S.squeeze(s, c); n = 2 * FO + 1; leg = S.L0 / (2 * FO) * 1.16; V = []
    ys = [sy(i / (n - 1)) for i in range(n)]
    for side, z in ((1, .42), (1, 1.30), (-1, .42), (-1, 1.30)):
        for i, y in enumerate(ys): j = min(i, n - 2); d = max(.02, ys[j + 1] - ys[j]); b = math.sqrt(max(0, leg ** 2 - d * d)); o = b if i % 2 else 0; V.append((side * (.97 + o * .9), y, z + (o * .75 if z > 1 else -o * .35)))
    FM.data.vertices.foreach_set("co", np.array(V, np.float32).ravel()); FM.data.update()
    for i, o in enumerate(FR): o.location = (0, sy(i / NB), .86); FRW[2 * i].location = (-1.06, sy(i / NB), .86); FRW[2 * i + 1].location = (1.06, sy(i / NB), .86)
    y = sy(1.); NP.location = (0, y + .09, .86); NF.location = (0, y + .03, .86)
    for w in CW: w.location.y = y - .25
# honeycomb core for the cut-away
HX = []; a = .135
for r in range(5):
    for q in range(16):
        y, z = (q + .5 * (r % 2)) * a * math.sqrt(3) / S.L0, .46 + r * a * 1.5
        if y < 1.: HX.append((y, z))
hv, hf = [], []
for (s, z) in HX:
    b = len(hv)
    for x in (.10, .80):
        for rr in (.97, .74):
            for k in range(6): t = math.pi / 6 + k * math.pi / 3; hv.append((x, s * S.L0 + a * rr * math.cos(t), z + a * rr * math.sin(t)))
    for k in range(6): k2 = (k + 1) % 6; hf += [(b + 12 + k, b + 12 + k2, b + 18 + k2, b + 18 + k), (b + k, b + k2, b + 12 + k2, b + 12 + k), (b + 6 + k2, b + 6 + k, b + 18 + k, b + 18 + k2)]
HC = mesh("hex", hv, hf, mat("hexm", (1., .50, .03), .4, emit=.75, var=.1), TR); HV = np.array(hv); HC.hide_render = True
def honey(c):
    V = HV.copy(); s = V[:, 1] / S.L0; cr = s > 1 - c; V[:, 1] = S.REAR + S.L0 * np.where(cr, (1 - c) + (s - (1 - c)) * .36, s); V[:, 2] += np.where(cr, .016 * np.sin(s * 40), 0); HC.data.vertices.foreach_set("co", V.astype(np.float32).ravel()); HC.data.update()
SH = [box("shell", (2.0, 1, .98), (0, 0, .86), W.ghost("gh", (.10, .75, 1.), 1.0, .05), .03, TR)]; SH[0].hide_render = True

# ------------------------------------------------------------ cones, work zone
for i, (x, y) in enumerate([(-3.1, 13.5), (-3.0, 18), (4.7, 12.6), (-1.8, -3.2), (1.8, -4.4), (-7.1, 6.4), (-7.15, 10.8), (-7.0, 13.6), (6.9, 9.5)]):
    box("cb", (.46, .46, .05), (x, y, .03), M["blk"], .01, rot=(0, 0, i * .4)); cyl("c", .185, .70, (x, y, .40), M["orange"], r2=.04); cyl("cw", .140, .13, (x, y, .46), M["white"], r2=.112); cyl("cw2", .095, .08, (x, y, .62), M["white"], r2=.080)
for y in (4.0, 17.5):                            # light towers on the verge
    box("lt", (1.0, 1.5, .8), (-10.3, y, .55), M["yel"], .05); cyl("ltm", .07, 5, (-10.3, y, 3.2), M["steel"]); 
    for dx in (-.35, .35):
        for z in (5.3, 5.75): box("ltb", (.55, .18, .38), (-10.3 + dx * 1.6, y, z), M["dark"], .03); box("ltl", (.46, .04, .30), (-10.3 + dx * 1.6, y - .10, z), lamp["work"], .02); box("ltl2", (.46, .04, .30), (-10.3 + dx * 1.6, y + .10, z), lamp["work"], .02)

# ------------------------------------------------------------ red sports car (model), traffic (built)
CAR = empty("car"); CARR = empty("carr", parent=CAR); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/game_assets/models/ferrari/ferrari.glb")); new = [o for o in bpy.data.objects if o not in before]
pal = {"Body_Color": mat("cb", (.62, .016, .018), .28, var=.07, coat=.5), "Glass_Gray": mat("cg", (.5, .7, .9), .05, ink=0, var=0, alpha=.12), "Tires": M["tire"], "metal_gray": M["steel"], "metal_chrome": M["silver"], "Carbon_Fiber": M["blk"], "Interior_dark": M["dark"], "Interior_light": M["dark"], "Leather": mat("cl", (.42, .25, .13), .5), "Leather_red": M["red"], "Taillight_Glass": lamp["tail"], "Projector_Glass": lamp["head"], "Turn_Signal_LED": lamp["head"], "plastic_gray": M["dark"], "Ferrari_Yellow": M["yel"], "Carpet": M["dark"]}; CWH = []
bpy.context.view_layer.update(); print("badges removed", cars.debrand(new, M["steel"])); cars.badge(CARR, mat("bdg", (.02, .16, .20), .35, var=.05), mat("bolt", (.95, .74, .20), .3, var=.05))
for o in new:
    if o.parent is None: o.parent = CARR
    if o.type == "MESH":
        for i, m in enumerate(o.data.materials): o.data.materials[i] = m if m == M["steel"] else (pal.get(m.name.split(".")[0], M["dark"]) if m else M["dark"])
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    if o.name.startswith("wheel_") and o.type == "EMPTY": o.rotation_mode = "XYZ"; CWH.append(o)
CARR.rotation_euler = (0, 0, math.pi); CREST = [o.rotation_euler.copy() for o in CWH]
print("car wheels", [o.name for o in CWH]); bpy.context.view_layer.update(); hb = [o for o in new if o.name == "steering_wheel"]; print("steering", [tuple(round(x, 2) for x in o.matrix_world.translation) for o in hb], "lights", [tuple(round(x, 2) for x in (o.matrix_world @ W.Vector(o.bound_box[0]))) for o in new if o.name == "lights"])
def traffic(name, col, kind):
    R = empty(name); m = mat(name, col, .35, coat=.3); van = kind == "van"; h = .95 if van else .56; l = 4.6
    box("b", (1.82, l, .60), (0, 0, .66), m, .14, R, taper=(.96, .97)); box("bd", (1.84, l * .96, .2), (0, 0, .36), M["dark"], .05, R); cy = .35 if kind != "van" else .35; cl_ = 3.5 if van else 2.5
    box("cab", (1.62, cl_, h), (0, cy, .94 + h / 2), M["dglass"], .10, R, taper=(.84, .88 if van else .66)); box("rf", (1.40, cl_ * (.86 if van else .64), .07), (0, cy, .955 + h), m, .03, R)
    for x in (-.74, .74):
        for y in ((-1.2, 0, 1.3) if van else (-.32, .75)): box("pl", (.10, .09, h), (x * .99, cy + y, .94 + h / 2), m, .01, R, rot=(0, -.13 if x > 0 else .13, 0))
        box("hl", (.38, .06, .15), (x * .86, -l / 2 - .0, .74), lamp["head"], .03, R); box("tl", (.38, .06, .15), (x * .86, l / 2 + .0, .78), lamp["tail"], .03, R)
        for y in (-1.45, 1.40): wheel("w", .34, .22, (x * 1.13, y, .34), M, R)
    box("gr", (.9, .05, .16), (0, -l / 2 - .01, .70), M["blk"], .02, R); box("bp", (1.8, .12, .14), (0, -l / 2, .46), M["dark"], .04, R); return R
TC = [traffic(f"t{i}", c, k) for i, (c, k) in enumerate([((.80, .80, .78), "car"), ((.06, .26, .55), "van"), ((.75, .30, .05), "car"), ((.10, .40, .34), "car"), ((.82, .78, .66), "van"), ((.18, .18, .22), "car")])]
def drive(f):
    k = S.shot(f); hide = k in "BDRHIG"
    for i, o in enumerate(TC):
        for ch in [o] + list(o.children_recursive): ch.hide_render = hide or (k == "F" and i > 1) or (k == "C" and i % 2 == 1)
        v = {"A": .62, "C": 1.5, "E": .35, "F": .5}.get(k, .5); x = -3.75 if i % 2 else 3.75
        if k == "A": y = [13, 11, 27, 25, 42, 40][i] - f * v
        elif k == "C": y = (40 - (f - 91) * v + i * 13) % 78 - 30
        elif k == "E": y = S.car_y(f) + [13, 9, -14, 24, -3, 38][i] - (f - 141) * (-.28)
        else: y = 52 + i * 9 - (f - 205) * v
        o.location = (x, y, .012 * math.sin(f * 1.3 + i))

# ------------------------------------------------------------ debris, sparks, dust
D = []
for i in range(54):
    m = [M["yel"], M["silver"], M["blk"], M["red"], M["cream"], M["dark"], M["silver"], lamp["tail"]][i % 8]; s = rng.uniform(.03, .12); D.append((box("d", (s * rng.uniform(1, 2.4), s * .5, s), (0, 0, -9), m, .005), np.array([rng.uniform(-1, 1.1), 0, rng.uniform(.5, 1.3)]), np.array([rng.uniform(-3.5, 5.0), rng.uniform(-2, 6.5), rng.uniform(2, 7.5)]), rng.uniform(-14, 14, 3)))
SP = [(box("sp", (.022, .30, .022), (0, 0, -9), lamp["amber"], 0), rng.uniform(-.9, 1.1), np.array([rng.uniform(-2, 6), rng.uniform(-3, 7), rng.uniform(-1, 7)]), rng.uniform(0, 12)) for _ in range(60)]
DU = []
for i in range(46):                              # painted puffs on camera-facing cards, each with its own fade
    m = bpy.data.materials.new(f"puff{i}"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); t_ = nt.nodes.new("ShaderNodeTexImage"); t_.image = W.img("puff"); e_ = nt.nodes.new("ShaderNodeEmission"); e_.inputs[1].default_value = .62; tr_ = nt.nodes.new("ShaderNodeBsdfTransparent"); ml = nt.nodes.new("ShaderNodeMath"); ml.operation = "MULTIPLY"; mx = nt.nodes.new("ShaderNodeMixShader"); o_ = nt.nodes.new("ShaderNodeOutputMaterial"); L_ = nt.links.new
    L_(t_.outputs[0], e_.inputs[0]); L_(t_.outputs[1], ml.inputs[0]); L_(ml.outputs[0], mx.inputs[0]); L_(tr_.outputs[0], mx.inputs[1]); L_(e_.outputs[0], mx.inputs[2]); L_(mx.outputs[0], o_.inputs[0]); m.surface_render_method = "BLENDED"
    o = mesh("du", [(-.5, 0, -.5), (.5, 0, -.5), (.5, 0, .5), (-.5, 0, .5)], [(0, 1, 2, 3)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); o.visible_shadow = False; DU.append((o, rng.uniform(-1.2, 1.9), rng.uniform(-1.5, 1.3), rng.uniform(.45, 1.15), rng.uniform(0, 7), rng.uniform(-3, 3), ml))
def fx(f):
    t = (f - S.IMPACT) / 30; on = t >= 0 and S.shot(f) in "GRH"; n0 = S.REAR + S.L0
    for o, p, v, w in D:
        if not on: o.location.z = -9; continue
        q = p + v * min(t, .95); q[2] = p[2] + v[2] * t - 4.9 * t * t; q[1] += n0
        if q[2] < .04: q[2] = .04; w = w * 0 + .4
        o.location = q; o.rotation_euler = w * min(t, .9)
    for o, x, v, d in SP:
        u = t - d / 30
        if not (on and 0 <= u < .42): o.location.z = -9; continue
        p = np.array([x, S.nose(f) + .15, .8]) + v * u + np.array([0, 0, -4.9 * u * u]); o.location = p; w = W.Vector(v + np.array([0, 0, -9.8 * u])); o.rotation_euler = w.to_track_quat("Y", "Z").to_euler(); o.scale = (1, max(.05, 1 - u / .42), 1)
    cp = S.camera(f)[0]
    for o, x, y, r, d, sp_, ml in DU:
        u = (f - S.IMPACT - d) / 30; o.hide_render = not (on and 0 < u < 1)
        if o.hide_render: continue
        o.location = (x * (1 + .5 * S.eo(u)), S.nose(f) + .2 + y * (.5 + 1.1 * S.eo(u)), .12 + r * .3 + u * .5 * r); o.scale = (r * (.35 + .9 * S.eo(u * 1.5)),) * 3; o.rotation_euler = (0, sp_ * (.4 + .25 * u), math.atan2(cp[0] - o.location.x, -(cp[1] - o.location.y))); ml.inputs[1].default_value = .92 * (1 - u) ** 1.3

# ------------------------------------------------------------ light, sky
def light(t, n, e, col, loc=(0, 0, 0), rot=(0, 0, 0), par=None, **k):
    d = bpy.data.lights.new(n, t); d.energy = e; d.color = col; o = W.link(bpy.data.objects.new(n, d), par); o.location = loc; o.rotation_euler = rot
    for a_, v in k.items(): setattr(d, a_, v)
    return o
SUN = light("SUN", "sun", 4, (1, 1, 1)); SUN.data.angle = .02; fac = lambda d: W.Vector(d).to_track_quat("-Z", "Y").to_euler()
LA = light("AREA", "arrowL", 0, (1, .42, .06), (0, 7.1, 3.3), fac((0, 1, -.35)), size=2.2); LW = [light("SPOT", "wk", 0, (1, .84, .60), (-9.9, y, 5.4), fac((.8, dy, -.42)), spot_size=1.7, spot_blend=.6, shadow_soft_size=.25) for y, dy in ((4., .25), (17.5, -.55))]
LC = light("POINT", "cabL", 0, (1, .78, .50), (.1, 1.95, 2.38), par=TR, shadow_soft_size=.15); LH = light("SPOT", "trH", 0, (1, .88, .66), (0, -.35, 1.0), fac((0, -1, -.12)), TR, spot_size=1.6, spot_blend=.8); LK = light("AREA", "key", 0, (1, .86, .66), (5.5, 3, 4.6), fac((-.7, .25, -.55)), size=3.); CH = [light("SPOT", "cH", 0, (1, .88, .66), (x, -2.35, .68), fac((0, -1, -.06)), CAR, spot_size=1.1, spot_blend=.8) for x in (-.7, .7)]; LR = light("AREA", "rk", 0, (1, .80, .55), (6, 13.5, 4.5), fac((-.8, -.35, -.5)), size=3.)
bg = sc.world.node_tree.nodes["Background"] if "Background" in sc.world.node_tree.nodes else None
if bg is None: nt = sc.world.node_tree; bg = nt.nodes.new("ShaderNodeBackground"); ow = nt.nodes.new("ShaderNodeOutputWorld"); nt.links.new(bg.outputs[0], ow.inputs[0])
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=500); SKY = bpy.context.object; SKY.visible_shadow = False; SKY.data.polygons.foreach_set("use_smooth", [True] * len(SKY.data.polygons))
m = bpy.data.materials.new("sky"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N_ = nt.nodes.new; K = nt.links.new; tx = []
for k in ("day", "dusk", "night"): t = N_("ShaderNodeTexImage"); t.image = W.img("sky_" + k); tx.append(t)
m1, m2 = N_("ShaderNodeMix"), N_("ShaderNodeMix"); m1.data_type = m2.data_type = "RGBA"; so = lambda n, nm, t="RGBA": [s for s in n.inputs if s.name == nm and s.type == t][0]; ro = lambda n: [s for s in n.outputs if s.type == "RGBA"][0]
K(tx[0].outputs[0], so(m1, "A")); K(tx[1].outputs[0], so(m1, "B")); K(ro(m1), so(m2, "A")); K(tx[2].outputs[0], so(m2, "B")); e = N_("ShaderNodeEmission"); K(ro(m2), e.inputs[0]); oo = N_("ShaderNodeOutputMaterial"); K(e.outputs[0], oo.inputs[0]); SKY.data.materials.append(m)
def sky(f):
    T_ = S.tod(f); so(m1, "Factor", "VALUE").default_value = S.cl(T_); so(m2, "Factor", "VALUE").default_value = S.cl(T_ - 1); SKY.rotation_euler = (0, 0, .5 + max(0, min(f, 120) - 91) * .012); n = S.cl(T_ - 1); d = S.cl(T_); k = S.shot(f)
    SUN.data.energy = S.lp(S.lp(4.3, 2.6, d), .62, n); SUN.data.color = S.lp(S.lp((1, .94, .80), (1, .50, .22), d), (.42, .58, 1.), n); SUN.rotation_euler = fac(S.lp((-.62, .60, -.66), (-.75, -.35, -.34), d) if T_ < 1 else S.lp((-.75, -.35, -.34), (-.5, .5, -.8), n))
    bg.inputs[0].default_value = (*S.lp(S.lp((.44, .62, .95), (.62, .42, .52), d), (.10, .19, .50), n), 1); bg.inputs[1].default_value = S.lp(S.lp(.85, .60, d), .62, n)
    fl = 1. if (f // 9) % 2 == 0 or k in "CF" else .55; LA.data.energy = 260 * max(n, .12 * d) * fl; glow("amber", S.lp(1.6, 4.5, n)); glow("head", S.lp(.9, 5., n)); glow("tail", S.lp(.35, 3., n)); glow("work", S.lp(.5, 5., n))
    for l in LW: l.data.energy = 1500 * n
    LC.data.energy = 15 * n; LH.data.energy = 500 * n; LK.data.energy = 150 * n * (k == "I"); LK.location = (1.6, -3.4, 3.2); LK.rotation_euler = fac((-.3, .9, -.35)); ey = S.car_y(f); LR.location = (3.6, ey - 5.5, 3.6) if k in "EF" else ((2.5, 20, 5) if k == "C" else (6, 13.5, 4.5)); LR.rotation_euler = fac((-.6, .85, -.55) if k in "EF" else ((-.2, -.9, -.35) if k == "C" else (-.8, -.35, -.5))); LR.data.energy = (260 if k in "EF" else 330) * n * (k in "CEFGH") * (1 + 5 * math.exp(-max(0, f - 241) / 2.5) * (241 <= f < 260))
    for l in CH: l.data.energy = 700 * n * (k in "EF")

CAM = W.link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); sc.camera = CAM; CAM.data.sensor_fit = "VERTICAL"; CAM.data.clip_start = .05; CAM.data.clip_end = 1200
C = {"hero": W.Card("hero", .70), "boss": W.Card("boss", .70), "driver": W.Card("driver", .56)}
def frame(f):
    k = S.shot(f); p, t, fov, rl = S.camera(f); W.look(CAM, p, t, rl); CAM.data.angle = math.radians(fov); sky(f); drive(f); fx(f); c = S.crush(f); attenuator(c); xr = k == "H"; HC.hide_render = not xr; SH[0].hide_render = not xr; FM.hide_render = xr
    if xr: honey(c); y1 = S.nose(f); SH[0].scale.y = y1 - S.REAR; SH[0].location.y = (y1 + S.REAR) / 2
    for o in FR[1:-1] + FRW: o.hide_render = xr
    CAR.location = (0, S.car_y(f), .012 * math.sin(f * 1.9) * (f < 241)); q = math.exp(-max(0, f - 241) / 8) * S.cl((f - 240) / 3) if k in "GR" else 0; CAR.rotation_euler = (.10 * q, 0, .02 * q)
    for o, r0 in zip(CWH, CREST): o.rotation_euler = (r0[0] - S.car_y(f) / .36, r0[1], r0[2])
    for o in [CAR] + list(CAR.children_recursive): o.hide_render = k in "ABCDRI"
    TR.location.y = -.16 * (S.eo((f - 241) / 8) if f >= 241 else 0) * (k in "GRH") + (.03 * math.exp(-(f - 377) / 5) * math.sin(f * 1.5) if f >= 377 else 0); sp = meta["sprites"].get(str(f), {}); n = S.cl(S.tod(f) - 1); day = 1.08
    lc = S.lp((day, day, day), (.78, .74, .80), n); C["hero"].set(sp.get("hero"), (.40, 2.30 + TR.location.y, .49), p, S.lp((day * .93, day * .93, day * .95), (.90, .78, .66), n))
    C["boss"].set(sp.get("boss"), (1.75, 1.22, .01) if k == "B" else (-6.5, 8.6, .01), p, lc); C["driver"].set(sp.get("driver"), (.36, S.car_y(f) + .22, .13), p, S.lp(lc, (.80, .78, .86), n))
fr = []
for s in A[2].split(","):
    if "-" in s: r, _, st_ = s.partition(":"); a_, b_ = r.split("-"); fr += list(range(int(a_), int(b_) + 1, int(st_ or 1)))
    else: fr.append(int(s))
for d_ in ("png", "exr", "tmp"): (WD / d_).mkdir(exist_ok=True)
done = lambda f: (WD / "png" / f"{f:05d}.png").exists(); fr = fr if "--redo" in A else [f for f in fr if not done(f)]; print("built", round(time.time() - t00, 1)); t0 = time.time()
for n_, f in enumerate(fr):
    while sum(not done(g) for g in fr[:n_]) > 12: time.sleep(.3)          # never outrun the finisher (82 MB per frame)
    frame(f); q = WD / "tmp" / f"{f:05d}.exr"; sc.render.filepath = str(q); bpy.ops.render.render(write_still=True); os.replace(q, WD / "exr" / q.name)
print("rendered", len(fr), "s/frame", round((time.time() - t0) / max(1, len(fr)), 2))
