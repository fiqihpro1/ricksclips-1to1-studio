"""Studio v18 - vehicles, objects and places as plain part lists. No Blender here, so any machine and any AI can build,
check and fingerprint them. `build` in a story uses the same part format, so a story can invent an object nobody has made.

Part: {"s": box|cyl|cone|ball|tube|wheel|text, "size": [...], "at": [x,y,z], "rot": [degrees], "m": material, "taper": [x,y]}
  box size = [x,y,z]   cyl/cone = [radius, height, top radius]   ball = [rx,ry,rz]   tube = points + r   wheel = [radius, width]
Axes: metres, z up, vehicles drive toward -y. Materials: body, trim, dark, glass, metal, wood, light, glow, tire, white, red,
yellow, blue, green, stone, skin, or any "#rrggbb"."""
import colorsys, math, random


def P(s, size, at, m="body", rot=(0, 0, 0), **k): return dict(s=s, size=list(size), at=list(at), m=m, rot=list(rot), **k)
def box(x, y, z, at, m="body", rot=(0, 0, 0), **k): return P("box", (x, y, z), at, m, rot, **k)
def cyl(r, h, at, m="body", rot=(0, 0, 0), r2=None, **k): return P("cyl", (r, h, r if r2 is None else r2), at, m, rot, **k)
def ball(x, y, z, at, m="body", **k): return P("ball", (x, y, z), at, m, **k)
def tube(pts, r, m="metal"): return dict(s="tube", pts=[list(p) for p in pts], r=r, m=m, at=[0, 0, 0], size=[r], rot=[0, 0, 0])
def wheel(r, w, at, **k): return P("wheel", (r, w), at, "tire", **k)
def two(f, x): return [f(-x), f(x)]
def hexc(h, s, v): return "#%02x%02x%02x" % tuple(int(255 * c) for c in colorsys.hsv_to_rgb(h % 1, s, v))


def _lights(x, y, z, yb=None, w=.26): return two(lambda s: box(w, .06, .16, (s, y, z), "light", bev=.03), x) + (two(lambda s: box(w, .06, .14, (s, yb, z + .04), "glow_red", bev=.03), x) if yb else [])


def car(r, kind):
    L = {"sedan": 4.4, "van": 4.8, "pickup": 5.1, "jeep": 3.9, "taxi": 4.4, "vintage": 4.0, "ambulance": 5.2, "police": 4.5, "racer": 4.3}[kind] * r.uniform(.95, 1.06); W = r.uniform(1.74, 1.92); rw = .46 if kind in ("jeep", "pickup") else .30 if kind == "racer" else .36; zb = rw * .75; o = []
    h = .44 if kind == "racer" else .60
    if kind == "vintage":
        o += [box(1.0, 1.7, .62, (0, -L * .24, zb + .50), "body", bev=.14, taper=(.86, 1)), box(W * .84, 1.7, 1.15, (0, L * .17, zb + .78), "body", bev=.12, taper=(.93, .95)), box(W * .88, 1.2, .5, (0, L * .17, zb + 1.10), "glass", bev=.04), box(W * .9, 1.9, .09, (0, L * .17, zb + 1.42), "trim", bev=.04), box(.72, .08, .6, (0, -L * .45, zb + .50), "metal", bev=.03)] + two(lambda s: P("ball", (.24, .62, .20), (s * .84, -L * .30, zb + .34), "trim"), 1) + two(lambda s: ball(.13, .13, .13, (s * .42, -L * .46, zb + .76), "light"), 1)
    else:
        o += [box(W, L, h, (0, 0, zb + h / 2), "body", bev=.15, taper=(.95, .97)), box(W * 1.01, L * .97, .16, (0, 0, zb + .05), "dark", bev=.04)]
        cab = {"sedan": (.5, .50, .58), "taxi": (.5, .50, .58), "police": (.5, .50, .58), "racer": (.30, .30, .40), "van": (.80, .06, .98), "ambulance": (.66, .14, 1.25), "pickup": (.36, -.02, .66), "jeep": (.48, .16, .62)}[kind]; cl, cy, ch = L * cab[0], L * (cab[1] - .44 if kind in ("sedan", "taxi", "police", "racer") else cab[1]), cab[2]
        box_ = kind in ("van", "ambulance"); o += [box(W * .90, cl, ch, (0, cy, zb + h + ch / 2 - .03), "body" if box_ else "glass", bev=.09, taper=(.87, .92 if box_ else .68)), box(W * .76, cl * (.86 if box_ else .62), .07, (0, cy, zb + h + ch - .02), "body" if kind != "jeep" else "trim", bev=.03)]
        if box_: o += [box(W * .93, cl * .30, ch * .46, (0, cy - cl * .30, zb + h + ch * .58), "glass", bev=.04), box(W * .84, .10, ch * .5, (0, cy - cl * .5 + .02, zb + h + ch * .55), "glass", bev=.03)]
        else: o += two(lambda s: box(.08, .09, ch, (s * W * .41, cy, zb + h + ch / 2 - .02), "body"), 1)
        if kind == "pickup": o += [box(W * .84, L * .34, .10, (0, L * .28, zb + h + .01), "dark")] + two(lambda s: box(.07, L * .36, .24, (s * W * .44, L * .28, zb + h + .10), "body"), 1)
        if kind in ("taxi",): o += [box(.5, .22, .18, (0, cy, zb + h + ch + .10), "glow", bev=.03)]
        if kind in ("police", "ambulance"): o += [box(.34, .2, .14, (-.24, cy, zb + h + ch + .09), "glow_red", bev=.03), box(.34, .2, .14, (.24, cy, zb + h + ch + .09), "glow_blue", bev=.03), box(W * 1.005, L * .5, .16, (0, 0, zb + h * .6), "trim")]
        if kind == "racer": o += [box(W, .30, .05, (0, L * .46, zb + h + .34), "trim"), box(.24, L * .96, .012, (0, 0, zb + h + .006), "white")] + two(lambda s: box(.06, .2, .34, (s * .6, L * .46, zb + h + .16), "dark"), 1)
        if kind == "jeep": o += [wheel(rw * .9, .2, (0, L * .5 + .1, zb + h * .9), rotz=90)]
        o += [box(W * .56, .05, .20, (0, -L / 2 - .01, zb + h * .5), "dark", bev=.02), box(W * .98, .14, .14, (0, -L / 2, zb + .10), "metal", bev=.04), box(W * .98, .14, .14, (0, L / 2, zb + .10), "metal", bev=.04)] + _lights(W * .36, -L / 2 - .01, zb + h * .66, L / 2 + .01)
    for y in (-L * .32, L * .31): o += two(lambda s: wheel(rw, .24, (s * W * .47, y, rw)), 1)
    return o


def heavy(r, kind):
    o = []
    if kind in ("truck", "firetruck", "tanker", "garbage"):
        B = r.uniform(4.2, 5.4); o += [box(.9, B + 2.6, .26, (0, .6, .78), "dark"), box(2.2, 1.9, 1.05, (0, -B / 2 - .5, 1.35), "body", bev=.14), box(2.06, 1.5, .85, (0, -B / 2 - .40, 2.25), "glass", bev=.10, taper=(.92, .84)), box(1.95, 1.4, .10, (0, -B / 2 - .36, 2.70), "body", bev=.04), box(1.5, .07, .55, (0, -B / 2 - 1.47, 1.35), "metal", bev=.03), box(2.25, .2, .3, (0, -B / 2 - 1.48, .82), "metal", bev=.05)] + _lights(.84, -B / 2 - 1.47, 1.12, None, .28)
        if kind == "truck": o += [box(2.3, B, 2.2, (0, .95, 2.05), "trim", bev=.06)] + [box(2.34, .05, 2.1, (0, .95 - B / 2 + i * B / 5, 2.05), "dark") for i in range(1, 5)]
        if kind == "tanker": o += [cyl(1.05, B, (0, .95, 2.0), "trim", (90, 0, 0))] + [cyl(1.08, .08, (0, .95 - B / 2 + i * B / 4, 2.0), "metal", (90, 0, 0)) for i in range(5)] + [cyl(.28, .2, (0, .95, 3.1), "metal")]
        if kind == "garbage": o += [box(2.3, B * .9, 1.9, (0, .8, 1.95), "trim", bev=.25, taper=(.9, .94)), box(2.1, .5, 1.3, (0, .8 + B * .5, 1.7), "dark", bev=.1)]
        if kind == "firetruck": o += [box(2.2, B, 1.25, (0, .95, 1.55), "body", bev=.07), box(2.24, B * .96, .14, (0, .95, 1.45), "white")] + [tube([(s * .28, -B / 2, 2.55), (s * .28, B / 2 + 1.2, 2.75)], .05) for s in (-1, 1)] + [tube([(-.28, y, 2.56 + .03 * i), (.28, y, 2.56 + .03 * i)], .035) for i, y in enumerate([-B / 2 + .4 + .5 * k for k in range(int(B / .5) + 2)])] + [box(.4, .24, .16, (s * .5, -B / 2 - .4, 2.84), c, bev=.03) for s, c in ((-1, "glow_red"), (1, "glow_blue"))]
        for y in (-B / 2 - .5, B * .22, B * .22 + 1.15): o += two(lambda s: wheel(.5, .32, (s * 1.0, y, .5)), 1)
    elif kind in ("bus", "tram"):
        L = r.uniform(8, 10); o += [box(2.4, L, 2.5, (0, 0, 1.75), "body", bev=.20, taper=(.95, .985)), box(2.44, L * .92, .85, (0, .05, 2.25), "glass", bev=.05), box(2.1, .08, 1.15, (0, -L / 2 - .01, 2.1), "glass", bev=.05), box(2.45, L * .97, .22, (0, 0, 1.30), "trim"), box(1.2, .07, .26, (0, -L / 2 - .03, 2.80), "glow", bev=.03)] + [box(2.46, .10, .9, (0, -L * .46 + i * L * .92 / 7, 2.25), "body") for i in range(8)] + _lights(.85, -L / 2 - .02, .95, L / 2 + .02, .34)
        for y in (-L * .30, L * .30): o += two(lambda s: wheel(.48, .3, (s * 1.08, y, .48)), 1)
        if kind == "tram": o += [tube([(0, 0, 3.0), (0, -.7, 3.7), (0, .3, 4.3)], .05), box(1.4, .1, .06, (0, .3, 4.32), "metal")]
    elif kind == "tractor":
        o += [box(.9, 2.0, .7, (0, -.7, 1.15), "body", bev=.10), box(.7, .06, .5, (0, -1.72, 1.15), "metal"), cyl(.06, .9, (.25, -1.0, 1.9), "metal"), box(1.3, .9, .12, (0, .85, 1.25), "body"), box(.5, .5, .16, (0, .8, 1.45), "dark"), box(1.3, 1.1, .08, (0, .75, 2.75), "body", bev=.04)] + [tube([(x, y, 1.3), (x, y, 2.75)], .04) for x in (-.58, .58) for y in (.28, 1.22)] + two(lambda s: wheel(.88, .46, (s * .88, .85, .88)), 1) + two(lambda s: wheel(.46, .28, (s * .66, -1.25, .46)), 1) + _lights(.3, -1.74, 1.42, None, .18)
    elif kind in ("tank", "excavator", "bulldozer"):
        o += [box(.62, 5.0 if kind == "tank" else 3.4, .86, (s * 1.25, 0, .50), "dark", bev=.30) for s in (-1, 1)] + [cyl(.33, .68, (s * 1.25, -1.9 + i * .76 if kind == "tank" else -1.2 + i * .6, .42), "metal", (0, 90, 0)) for s in (-1, 1) for i in range(6 if kind == "tank" else 5)]
        if kind == "tank": o += [box(2.4, 4.6, .62, (0, 0, 1.18), "body", bev=.12, taper=(.9, .9)), cyl(1.02, .62, (0, .2, 1.76), "body", r2=.84), box(1.3, 1.1, .5, (0, -.35, 1.78), "body", bev=.1), cyl(.11, 3.0, (0, -2.3, 1.86), "body", (90, 0, 0)), cyl(.15, .34, (0, -3.75, 1.86), "dark", (90, 0, 0)), cyl(.32, .14, (.35, .45, 2.14), "trim"), tube([(-.6, .8, 2.0), (-.66, 1.0, 3.5)], .018)]
        if kind == "excavator": o += [box(2.0, 2.4, 1.0, (0, .35, 1.55), "body", bev=.14), box(.85, 1.1, 1.2, (-.55, -.5, 2.3), "glass", bev=.08), box(.9, 1.15, .08, (-.55, -.5, 2.94), "body"), tube([(.45, -.6, 1.9), (.45, -2.3, 4.0), (.45, -4.3, 2.9)], .17, "body"), tube([(.45, -4.3, 2.9), (.45, -4.7, 1.1)], .13, "body"), box(1.0, .75, .7, (.45, -4.55, .75), "metal", (20, 0, 0), bev=.08, taper=(1, .6))]
        if kind == "bulldozer": o += [box(1.6, 2.6, .9, (0, .1, 1.35), "body", bev=.12), box(1.3, 1.2, 1.1, (0, .7, 2.3), "glass", bev=.06), box(1.4, 1.35, .1, (0, .7, 2.9), "body"), box(3.3, .22, 1.15, (0, -2.25, .68), "metal", (-8, 0, 0), bev=.06)] + [tube([(s * 1.0, -2.1, .6), (s * 1.0, .2, .7)], .08, "body") for s in (-1, 1)]
    elif kind in ("steam_train", "diesel_train", "bullet_train"):
        if kind == "steam_train": o += [cyl(.82, 4.6, (0, -1.4, 1.95), "body", (90, 0, 0)), cyl(.90, .5, (0, -3.8, 1.95), "dark", (90, 0, 0)), cyl(.20, .95, (0, -3.5, 3.0), "dark", r2=.34), ball(.34, .34, .36, (0, -1.9, 2.78), "trim"), ball(.26, .26, .30, (0, -.7, 2.76), "trim"), box(2.3, 1.9, 1.5, (0, 1.8, 2.0), "body", bev=.06), box(2.34, 1.0, .6, (0, 1.75, 2.35), "glass"), box(2.6, 2.3, .14, (0, 1.8, 3.0), "trim", bev=.05), box(2.2, 6.6, .24, (0, -.7, .98), "trim"), cyl(.22, .2, (0, -4.15, 2.55), "light", (90, 0, 0)), box(2.1, 1.0, .55, (0, -4.5, .55), "trim", (18, 0, 0), taper=(.5, .5))] + [cyl(.85, .06, (0, y, 1.95), "metal", (90, 0, 0)) for y in (-3.2, -2.2, -1.2, -.2)] + [wheel(.62, .16, (s * .82, y, .62)) for s in (-1, 1) for y in (-1.5, -.1, 1.3)] + [wheel(.34, .16, (s * .82, -3.2, .34)) for s in (-1, 1)] + [tube([(s * .96, -1.5, .5), (s * .96, 1.3, .5)], .055) for s in (-1, 1)]
        elif kind == "diesel_train": o += [box(2.5, 10, 2.1, (0, 0, 2.15), "body", bev=.10), box(2.54, 10.02, .34, (0, 0, 1.75), "trim"), box(2.3, 1.5, .8, (0, -4.0, 3.35), "body", bev=.12, taper=(.88, .8)), box(2.34, 1.0, .46, (0, -4.05, 3.4), "glass"), box(2.3, .5, .4, (0, -5.1, .8), "yellow", (0, 0, 0)), cyl(.2, .1, (0, -5.04, 2.7), "light", (90, 0, 0))] + [box(2.56, .8, 1.0, (0, -1.6 + i * 1.5, 2.3), "dark") for i in range(4)] + [wheel(.48, .16, (s * .82, y, .48)) for s in (-1, 1) for y in (-3.9, -2.7, 2.7, 3.9)]
        else: o += [box(2.6, 9, 2.3, (0, 1.5, 1.75), "white", bev=.4), P("ball", (1.28, 3.6, 1.14), (0, -3.0, 1.72), "white"), box(2.64, 9, .28, (0, 1.5, 1.45), "body"), box(2.63, 8.4, .55, (0, 1.6, 2.15), "glass"), P("ball", (.95, 1.1, .6), (0, -3.7, 2.25), "glass")] + [wheel(.44, .16, (s * .8, y, .44)) for s in (-1, 1) for y in (-1, .3, 4, 5.3)]
    return o


def odd(r, kind):
    o = []
    if kind in ("cart", "chariot", "carriage"): R = r.uniform(.5, .72); o += [box(1.4, 2.2 if kind != "chariot" else 1.2, .12, (0, 0, R + .12), "wood")] + two(lambda s: box(.07, 2.2 if kind != "chariot" else 1.2, .5, (s * .7, 0, R + .40), "body"), 1) + [tube([(s * .45, -1.0, R + .1), (s * .35, -3.0, R + .25)], .05, "wood") for s in (-1, 1)] + [wheel(R, .10, (s * .86, y, R), spoke=True) for s in (-1, 1) for y in ((.1,) if kind != "carriage" else (-.9, .9))]; kind == "carriage" and o.extend([box(1.35, 1.7, 1.3, (0, .1, R + 1.0), "body", bev=.14, taper=(1.05, 1.1)), box(1.42, .9, .6, (0, .1, R + 1.25), "glass"), box(1.55, 2.0, .10, (0, .1, R + 1.72), "trim", bev=.04)])
    elif kind in ("bicycle", "motorbike"): R = .36; o += [wheel(R, .07 if kind == "bicycle" else .16, (0, y, R), spoke=kind == "bicycle") for y in (-.62, .62)] + [tube(q, .032 if kind == "bicycle" else .05, "body") for q in ([(0, .62, R), (0, .12, .84), (0, -.46, .88), (0, .0, .34), (0, .62, R)], [(0, .12, .84), (0, 0, .34)], [(0, -.62, R), (0, -.44, 1.02)])] + [tube([(-.28, -.34, 1.10), (0, -.44, 1.05), (.28, -.34, 1.10)], .025, "dark"), box(.18, .32, .07, (0, .18, .92), "dark", bev=.03)]; kind == "motorbike" and o.extend([ball(.17, .34, .17, (0, -.12, .86), "body"), box(.26, .5, .34, (0, 0, .48), "metal", bev=.06), ball(.12, .12, .12, (0, -.56, .98), "light")])
    elif kind in ("rowboat", "sailboat", "ship", "submarine", "fishing_boat"):
        L = {"rowboat": 3.2, "sailboat": 6, "fishing_boat": 7, "ship": 16, "submarine": 12}[kind]; W = L * .28
        if kind == "submarine": o += [P("ball", (1.3, L / 2, 1.3), (0, 0, .4), "body"), box(.8, 2.2, 1.3, (0, -.4, 2.0), "body", bev=.3, taper=(.8, .8)), tube([(0, -.4, 2.6), (0, -.4, 3.6), (0, -.75, 3.6)], .06), box(2.4, .7, .08, (0, L * .43, .5), "trim"), box(.08, .8, 1.9, (0, L * .45, .6), "trim")] + [cyl(.16, .04, (s * 1.26, y, .55), "glass", (0, 90, 0)) for s in (-1, 1) for y in (-2, -.8, .4)]
        else:
            o += [dict(s="hull", size=[W, L, L * .13 + .35], at=[0, 0, -.1], m="body", rot=[0, 0, 0]), box(W * .8, L * .78, .06, (0, L * .05, L * .07 + .12), "wood")]
            if kind == "rowboat": o += [box(W * .9, .28, .06, (0, y, .42), "wood") for y in (-.5, .6)] + [tube([(s * .3, .1, .55), (s * 1.9, .7, .05)], .03, "wood") for s in (-1, 1)]
            if kind == "sailboat": o += [cyl(.07, 7, (0, -.3, 4), "wood"), dict(s="sail", size=[.1, 2.7, 5.4], at=[0, -.15, 1.3], m="white", rot=[0, 0, 0]), dict(s="sail", size=[.1, -1.9, 4.2], at=[0, -.5, 1.3], m="trim", rot=[0, 0, 0])]
            if kind == "fishing_boat": o += [box(1.3, 1.6, 1.3, (0, -.6, 1.6), "white", bev=.08), box(1.34, 1.1, .5, (0, -.7, 1.85), "glass"), box(1.5, 1.9, .1, (0, -.6, 2.3), "trim"), tube([(0, 1.0, 1), (0, 2.6, 3.6)], .06), cyl(.10, 2, (0, .5, 2.6), "metal")]
            if kind == "ship": o += [box(3.2, 5, 1.5, (0, 2.4, 2.9), "white", bev=.1), box(2.6, 3.4, 1.2, (0, 2.0, 4.2), "white", bev=.1), box(2.64, 3.0, .4, (0, 1.9, 4.35), "glass"), cyl(.62, 2.3, (0, 3.0, 5.7), "trim"), cyl(.64, .4, (0, 3.0, 6.6), "dark"), cyl(.07, 4, (0, -4, 4), "metal")] + [cyl(.15, .05, (s * 1.62, .6 + i * .85, 2.9), "glass", (0, 90, 0)) for s in (-1, 1) for i in range(5)]
    elif kind in ("plane", "jet", "biplane"):
        L = {"plane": 9, "jet": 14, "biplane": 6.5}[kind]; R = L * .07 + .25; Z = R + .9; o += [P("ball", (R, L / 2, R), (0, 0, Z), "white" if kind == "jet" else "body"), P("ball", (R * .7, R * 1.3, R * .6), (0, -L * .29, Z + R * .62), "glass"), box(.10, L * .13, L * .20, (0, L * .43, Z + L * .12), "body", taper=(1, .6)), box(L * .36, L * .09, .09, (0, L * .43, Z + .15), "body")]
        for z in ((Z - R * .4,) if kind != "biplane" else (Z - R * .7, Z + R * 1.9)): o += [box(L * (.95 if kind != "biplane" else 1.15), L * .14, .12, (0, -L * .04, z), "body" if kind == "biplane" else "trim", bev=.05)]
        if kind == "jet": o += [cyl(.48, 1.7, (s * L * .2, -L * .08, Z - R - .1), "metal", (90, 0, 0)) for s in (-1, 1)] + [box(R * 2.02, L * .6, .2, (0, -.3, Z + .05), "body")]
        else: o += [dict(s="prop", size=[L * .15], at=[0, -L / 2 - .06, Z], m="dark", rot=[0, 0, 0], spin="y"), ball(.17, .24, .17, (0, -L / 2 - .06, Z), "trim")]; kind == "biplane" and o.extend([tube([(x, -L * .04, Z - R * .7), (x, -L * .04, Z + R * 1.9)], .035, "wood") for x in (-2.6, -1.2, 1.2, 2.6)])
        o += [wheel(.28, .14, (s * .9, -L * .1, .28)) for s in (-1, 1)] + [tube([(s * .9, -L * .1, .3), (s * .4, -L * .1, Z - R * .6)], .05) for s in (-1, 1)]
    elif kind == "helicopter": o += [P("ball", (.95, 1.75, 1.0), (0, 0, 1.5), "body"), P("ball", (.84, 1.0, .78), (0, -1.0, 1.65), "glass"), tube([(0, 1.3, 1.75), (0, 4.6, 2.1)], .17, "body"), box(.09, .6, 1.1, (0, 4.6, 2.4), "trim"), cyl(.10, .6, (0, .1, 2.7), "metal"), dict(s="prop", size=[3.5], at=[0, .1, 3.0], m="dark", rot=[90, 0, 0], spin="z"), dict(s="prop", size=[.6], at=[.15, 4.6, 2.3], m="dark", rot=[0, 0, 90], spin="x")] + [tube([(s * .8, -1.4, .12), (s * .8, 1.2, .08)], .05) for s in (-1, 1)] + [tube([(s * .8, y, .1), (s * .5, y, .9)], .04) for s in (-1, 1) for y in (-.7, .7)]
    elif kind == "rocket": H = r.uniform(7, 10); o += [cyl(.75, H, (0, 0, H / 2 + .9), "white"), cyl(.75, 1.9, (0, 0, H + 1.85), "body", r2=.05), cyl(.77, .5, (0, 0, H * .6), "body"), cyl(.55, .7, (0, 0, .55), "dark", r2=.36), cyl(.26, .06, (0, -.74, H * .8), "glass", (90, 0, 0))] + [box(.10, 1.1, 1.9, (.95 * math.sin(a), .95 * math.cos(a), 1.5), "body", (0, 0, -math.degrees(a)), taper=(1, .35)) for a in (0, 2.09, 4.19)]
    elif kind == "balloon": o += [ball(2.9, 2.9, 3.2, (0, 0, 6.2), "body"), cyl(1.0, .9, (0, 0, 3.1), "trim", r2=1.7), box(1.1, 1.1, .8, (0, 0, .5), "wood", bev=.05)] + [tube([(x, y, .9), (x * 1.5, y * 1.5, 3.0)], .025, "dark") for x in (-.5, .5) for y in (-.5, .5)]
    elif kind == "sled": o += [box(.8, 1.9, .07, (0, 0, .34), "wood")] + [tube([(s * .36, .95, .06), (s * .36, -.8, .06), (s * .36, -1.2, .4)], .035) for s in (-1, 1)]
    return o


VEHICLES = {**{k: car for k in ("sedan", "van", "pickup", "jeep", "taxi", "vintage", "ambulance", "police", "racer")}, **{k: heavy for k in ("truck", "firetruck", "tanker", "garbage", "bus", "tram", "tractor", "tank", "excavator", "bulldozer", "steam_train", "diesel_train", "bullet_train")}, **{k: odd for k in ("cart", "chariot", "carriage", "bicycle", "motorbike", "rowboat", "sailboat", "ship", "submarine", "fishing_boat", "plane", "jet", "biplane", "helicopter", "rocket", "balloon", "sled")}}


def thing(r, k):
    u = r.uniform; f = {
        "table": lambda: [box(1.6, .8, .07, (0, 0, .80), "wood", bev=.02)] + [box(.08, .08, .78, (x, y, .39), "wood") for x in (-.7, .7) for y in (-.3, .3)], "chair": lambda: [box(.48, .48, .06, (0, 0, .46), "body"), box(.48, .06, .56, (0, .22, .78), "body")] + [box(.05, .05, .46, (x, y, .23), "wood") for x in (-.2, .2) for y in (-.2, .2)],
        "barrel": lambda: [cyl(.34, .5, (0, 0, .25), "wood", r2=.40), cyl(.40, .5, (0, 0, .75), "wood", r2=.34)] + [cyl(.395, .05, (0, 0, z), "metal") for z in (.2, .5, .8)], "crate": lambda: [box(.8, .8, .8, (0, 0, .4), "wood", bev=.02)] + [box(.84, .84, .10, (0, 0, z), "trim") for z in (.07, .73)], "bucket": lambda: [cyl(.2, .36, (0, 0, .18), "metal", r2=.27), tube([(-.27, 0, .36), (0, 0, .62), (.27, 0, .36)], .012)],
        "lamp_post": lambda: [cyl(.09, 4.2, (0, 0, 2.1), "dark", r2=.05), cyl(.17, .3, (0, 0, .15), "dark"), box(.34, .34, .5, (0, 0, 4.4), "glow", taper=(1.3, 1.3)), cyl(.34, .16, (0, 0, 4.74), "dark", r2=.05)], "ladder": lambda: [tube([(s * .25, 0, 0), (s * .25, .6, 3.2)], .035, "wood") for s in (-1, 1)] + [tube([(-.25, .06 + i * .11, .3 + i * .58), (.25, .06 + i * .11, .3 + i * .58)], .028, "wood") for i in range(5)],
        "cannon": lambda: [cyl(.30, 1.9, (0, -.3, .85), "dark", (98, 0, 0), r2=.21), box(.5, 1.5, .3, (0, .3, .5), "wood")] + two(lambda s: wheel(.5, .1, (s * .46, 0, .5), spoke=True), 1), "anchor": lambda: [cyl(.07, 1.7, (0, 0, 1.0), "metal"), tube([(-.7, 0, .6), (-.4, 0, .22), (0, 0, .12), (.4, 0, .22), (.7, 0, .6)], .08), cyl(.07, .8, (0, 0, 1.6), "metal", (0, 90, 0))], "bell": lambda: [cyl(.55, .8, (0, 0, 1.1), "yellow", r2=.28), ball(.28, .28, .2, (0, 0, 1.5), "yellow"), cyl(.60, .08, (0, 0, .72), "yellow"), ball(.1, .1, .1, (0, 0, .64), "dark")],
        "money_bag": lambda: [ball(.36, .32, .36, (0, 0, .34), "wood"), cyl(.1, .16, (0, 0, .74), "wood", r2=.17), tube([(.11, -.30, .48), (.02, -.33, .52), (-.10, -.32, .46), (-.06, -.34, .37), (.08, -.34, .32), (.10, -.32, .23), (-.02, -.33, .18), (-.12, -.30, .22)], .022, "yellow"), tube([(0, -.335, .56), (0, -.335, .14)], .016, "yellow")], "book": lambda: [box(.5, .7, .10, (0, 0, .05), "body", bev=.01), box(.47, .67, .075, (.02, 0, .05), "white")], "globe": lambda: [ball(.34, .34, .34, (0, 0, .62), "blue"), tube([(0, 0, .2), (.36, 0, .42), (.38, 0, .82), (0, 0, 1.02)], .025), cyl(.2, .05, (0, 0, .03), "wood"), cyl(.03, .2, (0, 0, .14), "metal")],
        "clock": lambda: [cyl(.5, .12, (0, 0, .6), "body", (90, 0, 0)), cyl(.43, .13, (0, 0, .6), "white", (90, 0, 0)), box(.04, .02, .32, (0, -.08, .74), "dark"), box(.22, .02, .04, (.10, -.08, .6), "dark")], "trophy": lambda: [cyl(.1, .3, (0, 0, .72), "yellow", r2=.28), cyl(.05, .3, (0, 0, .4), "yellow"), box(.3, .3, .2, (0, 0, .1), "dark")] + [tube([(s * .2, 0, .82), (s * .38, 0, .78), (s * .14, 0, .6)], .02, "yellow") for s in (-1, 1)], "sign": lambda: [cyl(.05, 1.9, (0, 0, .95), "metal"), box(1.1, .06, .62, (0, 0, 1.85), "body", bev=.02)],
        "tv": lambda: [box(1.1, .5, .8, (0, 0, .5), "wood", bev=.05), box(.78, .04, .58, (-.1, -.25, .52), "screen", bev=.03), tube([(0, 0, .9), (-.3, 0, 1.4)], .012), tube([(0, 0, .9), (.3, 0, 1.4)], .012)], "phone": lambda: [box(.36, .04, .74, (0, 0, .37), "dark", bev=.03), box(.32, .02, .66, (0, -.02, .37), "screen")], "chest": lambda: [box(1.0, .6, .5, (0, 0, .25), "wood", bev=.02), cyl(.3, 1.0, (0, 0, .5), "wood", (0, 90, 0)), box(.16, .06, .2, (0, -.32, .48), "yellow")] + [box(.08, .64, .52, (x, 0, .26), "metal") for x in (-.4, .4)],
        "rope_coil": lambda: [dict(s="torus", size=[.3 - .02 * i, .05], at=[0, 0, .05 + .09 * i], m="wood", rot=[0, 0, 0]) for i in range(4)], "magnet": lambda: [tube([(-.25, 0, .8), (-.25, 0, .4), (-.15, 0, .18), (.15, 0, .18), (.25, 0, .4), (.25, 0, .8)], .1, "red")] + [cyl(.105, .18, (s * .25, 0, .84), "white") for s in (-1, 1)], "gear": lambda: [cyl(.5, .14, (0, 0, .5), "metal", (90, 0, 0)), cyl(.14, .18, (0, 0, .5), "dark", (90, 0, 0))] + [box(.14, .14, .16, (.54 * math.cos(a), 0, .5 + .54 * math.sin(a)), "metal", (0, -math.degrees(a), 0)) for a in [i * math.pi / 5 for i in range(10)]],
        "umbrella": lambda: [cyl(.95, .36, (0, 0, 2.0), "body", r2=.05), cyl(.025, 1.9, (0, 0, 1.0), "wood")], "statue": lambda: [box(1, 1, .8, (0, 0, .4), "stone", bev=.04), cyl(.3, 1.1, (0, 0, 1.35), "stone", r2=.2), ball(.25, .25, .28, (0, 0, 2.12), "stone"), tube([(.2, 0, 1.75), (.62, -.1, 2.3)], .07, "stone")], "scale": lambda: [cyl(.05, 1.3, (0, 0, .65), "yellow"), cyl(.28, .06, (0, 0, .03), "dark"), tube([(-.65, 0, 1.22), (0, 0, 1.32), (.65, 0, 1.22)], .03, "yellow")] + [cyl(.24, .04, (s * .65, 0, .62), "yellow", r2=.28) for s in (-1, 1)] + [tube([(s * .65, 0, 1.22), (s * .65 + d, 0, .64)], .01, "dark") for s in (-1, 1) for d in (-.2, .2)],
        "rock": lambda: [dict(s="rock", size=[u(.5, .9), u(.4, .8), u(.35, .7)], at=[0, 0, .25], m="stone", rot=[0, 0, u(0, 90)], seed=r.randrange(999))], "log": lambda: [cyl(.2, 1.9, (0, 0, .2), "wood", (0, 90, 0))], "haystack": lambda: [cyl(.8, 1.0, (0, 0, .5), "yellow", r2=.6), ball(.6, .6, .4, (0, 0, 1.0), "yellow")], "campfire": lambda: [cyl(.07, .9, (0, 0, .12), "wood", (80, 0, a)) for a in (0, 60, 120)] + [cyl(.24, .7, (0, 0, .5), "glow", r2=.02), cyl(.14, .45, (.1, 0, .4), "light", r2=.02)]}
    return f[k]()


OBJECTS = ("table", "chair", "barrel", "crate", "bucket", "lamp_post", "ladder", "cannon", "anchor", "bell", "money_bag", "book", "globe", "clock", "trophy", "sign", "tv", "phone", "chest", "rope_coil", "magnet", "gear", "umbrella", "statue", "scale", "rock", "log", "haystack", "campfire")


def palette(r): h = r.random(); return dict(body=hexc(h, r.uniform(.62, .88), r.uniform(.55, .90)), trim=hexc(h + r.choice((.42, .5, .58, .12)), r.uniform(.45, .75), r.uniform(.55, .9)))


def house(r, style, w=None, h=None):
    """One building; front faces -y."""
    w, d = w or r.uniform(5, 9), r.uniform(5, 8); pal = dict(modern=("#cfd6dc", "#3c4650"), brick=("#a4553c", "#e6dcc8"), village=("#ecdfc4", "#8a4a32"), castle=("#9c968c", "#6c665e"), desert=("#d9b98a", "#a8794c"), japan=("#efe6d6", "#3a4048"), ruin=("#a79f92", "#7c756b"), barn=("#a23a30", "#f0e8dc"), factory=("#9a6a58", "#4c5258"))[style]; n = {"modern": r.randint(4, 9), "brick": r.randint(3, 5), "factory": 3, "castle": 3}.get(style, r.randint(1, 2)); H = h or n * 2.9; o = [box(w, d, H, (0, 0, H / 2), pal[0], bev=.06)]
    for i in range(max(1, int(H / 2.9))):
        for x in [(-w / 2 + (j + .5) * w / max(2, int(w / 1.9))) for j in range(max(2, int(w / 1.9)))]: o += [box(.95, .10, 1.25, (x, -d / 2 - .01, i * 2.9 + 1.75), pal[1]), box(.78, .12, 1.08, (x, -d / 2 - .02, i * 2.9 + 1.75), "glass_lit" if r.random() < .25 else "glass")] if not (i == 0 and abs(x) < .9 and style != "modern") else []
    o += [box(1.1, .14, 2.1, (0, -d / 2 - .02, 1.05), "wood", bev=.02)]
    if style in ("village", "barn", "japan"): o += [dict(s="roof", size=[w * 1.16, d * 1.16, w * (.34 if style != "japan" else .26)], at=[0, 0, H], m=pal[1] if style != "barn" else "#5a5f66", rot=[0, 0, 0])]
    elif style == "castle": o += [box(.7, .5, .7, (x, -d / 2 + .2, H + .3), pal[0]) for x in [(-w / 2 + .5 + j * 1.3) for j in range(int(w / 1.3))]] + [cyl(1.4, H * 1.35, (s * w / 2, -d / 2, H * .675), pal[0]) for s in (-1, 1)] + [cyl(1.75, 2.4, (s * w / 2, -d / 2, H * 1.35 + 1.2), "#7a3b35", r2=.05) for s in (-1, 1)]
    else: o += [box(w * 1.04, d * 1.04, .3, (0, 0, H + .12), pal[1])] + ([cyl(.5, H * .7, (w * .3, 0, H * 1.2), pal[0], r2=.38)] if style == "factory" else [box(1.2, 1, .8, (w * .2, .5, H + .6), "metal")])
    return o


# ground: colour pair + painted texture; sky time; what stands around; how far the free space in the middle reaches
PLACES = {
    "city_street": dict(g="asphalt", b="modern", n=12, clear=6.5, extra=("lamp_post",)), "old_town": dict(g="cobble", b="brick", n=12, clear=6, extra=("lamp_post", "barrel")), "village": dict(g="dirt", b="village", n=8, clear=7, trees=40, extra=("haystack", "barrel")), "farm": dict(g="grass", b="barn", n=2, clear=8, trees=40, fence=1, extra=("haystack",)),
    "desert": dict(g="sand", b="desert", n=3, clear=12, extra=("rock",), cactus=18, dunes=1), "snowfield": dict(g="snow", n=0, clear=7, pines=60, extra=("rock",)), "snow_town": dict(g="snow", b="village", n=8, clear=7, pines=25, extra=("lamp_post",)), "forest": dict(g="forest", n=0, clear=5, trees=110, extra=("rock", "log")), "beach": dict(g="sand", n=0, clear=7, palms=16, water="front", extra=("rock", "umbrella")),
    "harbor": dict(g="planks", b="brick", n=5, clear=6, water="back", extra=("crate", "barrel", "rope_coil")), "castle_yard": dict(g="cobble", b="castle", n=6, clear=9, extra=("barrel", "cannon")), "factory_yard": dict(g="concrete", b="factory", n=7, clear=8, extra=("crate", "barrel")), "railway": dict(g="gravel", n=0, clear=7, trees=40, rails=1, extra=("sign",)),
    "river_bridge": dict(g="planks", b="brick", n=6, clear=5, water="both", bridge=1, extra=("lamp_post",)), "canyon": dict(g="redrock", n=0, clear=9, mesas=12, cactus=10, extra=("rock",)), "japan_garden": dict(g="grass", b="japan", n=3, clear=7, trees=35, extra=("rock",)), "market": dict(g="cobble", b="desert", n=9, clear=7, stalls=8, extra=("barrel", "crate")), "battlefield": dict(g="mud", b="ruin", n=4, clear=9, stumps=25, extra=("crate", "rock")),
    "airfield": dict(g="concrete", b="factory", n=3, clear=16, extra=("barrel",), runway=1), "moon": dict(g="moon", n=0, clear=9, extra=("rock",), space=1), "open_sea": dict(g="sea", n=0, clear=14), "prison_yard": dict(g="concrete", b="castle", n=6, clear=8, fence=1, extra=("crate",)), "jungle": dict(g="forest", n=0, clear=5, palms=50, trees=40, extra=("rock", "log")), "workshop": dict(g="wood", room="#b98d5e", clear=4, extra=("barrel", "ladder", "crate")), "throne_room": dict(g="marble", room="#8a5a6a", clear=4.5, columns=6, extra=("statue",)), "laboratory": dict(g="tiles", room="#9fc0c4", clear=4, extra=("tv", "globe", "clock")), "office": dict(g="wood", room="#c9b79a", clear=4, extra=("chair", "clock", "book")), "kitchen": dict(g="tiles", room="#e6c98e", clear=4, extra=("barrel", "bucket")), "cave": dict(g="rockfloor", room="#5d5668", clear=5, extra=("rock",))}


def place(r, k):
    """-> list of {"at":[x,y,z],"rz":deg,"parts":[...]} plus the spec (ground, trees, water, room...) that the stage reads."""
    c = PLACES[k]; o = []; n = c.get("n", 0); cl = c["clear"]
    for i in range(n):
        side = -1 if i % 2 else 1; y = -6 + (i // 2) * 9.5 + r.uniform(-1, 1)
        if c.get("bridge"): at, rz = [(-1 if i % 2 else 1) * (16 + r.uniform(0, 14)), 62 + r.uniform(0, 16), -1], 0
        elif c.get("water") == "back": at, rz = [(-1 if i % 2 else 1) * (cl + 5), -4 + (i // 2) * 9, 0], side * 90
        elif n <= 4: at, rz = [r.choice((-1, 1)) * (cl + 4 + i * 5), 9 + i * 7 + r.uniform(0, 4), 0], r.uniform(-25, 25)
        else: at, rz = [side * (cl + 4.4), y, 0], side * 90
        o.append(dict(at=at, rz=-rz, parts=house(r, c["b"])))
    for e in c.get("extra", ()):
        for j in range(r.randint(2, 4) if e != "lamp_post" else 6): s = r.choice((-1, 1)) if e != "lamp_post" else (-1 if j % 2 else 1); o.append(dict(at=[s * (cl - .9 + r.uniform(0, .6)) if not c.get("room") else s * (cl - .7), (r.uniform(-1, 13) if e != "lamp_post" else -3 + (j // 2) * 9) if not c.get("room") else r.uniform(0, 3.2), 0], rz=r.uniform(-40, 40) if e != "lamp_post" else 0, parts=thing(r, e), pal=palette(r)))
    for j in range(c.get("stalls", 0)): s = -1 if j % 2 else 1; q = palette(r); o.append(dict(at=[s * (cl - 1), 1 + (j // 2) * 4, 0], rz=-s * 90, pal=q, parts=[box(2.6, 1.2, .9, (0, 0, .45), "wood"), box(3.0, 1.7, .08, (0, -.2, 2.5), "body", (12, 0, 0)), box(3.0, .05, .35, (0, -1.05, 2.25), "trim")] + [cyl(.05, 2.5, (x, y, 1.25), "wood") for x in (-1.35, 1.35) for y in (-.7, .5)] + [ball(.16, .16, .15, (-1.0 + i * .33, -.3, 1.0), r.choice(("red", "yellow", "green", "#e08a3c"))) for i in range(7)]))
    return o, c


if __name__ == "__main__":
    import json; n = 0
    for s in range(3):
        for k, f in VEHICLES.items(): q = f(random.Random(s), k); assert q, k; json.dumps(q); n += len(q)
        for k in OBJECTS: json.dumps(thing(random.Random(s), k))
        for k in PLACES: json.dumps(place(random.Random(s), k)[0])
    print(len(VEHICLES), "vehicles", len(OBJECTS), "objects", len(PLACES), "places ok")
