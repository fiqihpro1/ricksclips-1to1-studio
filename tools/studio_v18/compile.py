#!/usr/bin/env python3
"""compile.py <slug> <workdir> [frames...] : story.json + words.json -> painted sprites + timeline.json for the renderer.

All timing, camera and acting decisions live here, as plain arithmetic, so the same story gives the same film whichever AI wrote it."""
import hashlib, json, math, random, sys
from pathlib import Path
import numpy as np
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
import recipes as R, story as ST
from shotkit import cl, eo, grade, lp, pop, ss
FPS = 30
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
S = lambda *a: int(hashlib.sha1("|".join(map(str, a)).encode()).hexdigest()[:8], 16)


# ------------------------------------------------------------------ timing
def timing(s, words):
    """Every line gets its words in order; shots start on a word. Returns shots [{a,b,line,...}] and total frames."""
    i = 0; L = []
    for n, l in enumerate(s["lines"]):
        k = len(ST.words(l["text"])); L.append((i, i + k)); i += k
    if words and abs(len(words) - i) > max(2, i * .03): raise SystemExit(f"words.json has {len(words)} words but the story has {i}. Run the voice step again.")
    t = lambda k: words[min(k, len(words) - 1)]["a"] if words else k / 3.05
    end = (words[-1]["b"] if words else i / 3.05) + .10; N = round(end * FPS); shots = []
    for n, (l, (a, b)) in enumerate(zip(s["lines"], L)):
        for q in l["shots"]: shots.append(dict(a=0 if not shots else max(0, round(t(a + q.get("from_word", 0)) * FPS) - 1), line=n, **{k: v for k, v in q.items() if k != "from_word"}))
    for x, y in zip(shots, shots[1:] + [dict(a=N)]): x["b"] = max(x["a"] + 1, y["a"])
    spans = [(round(t(a) * FPS), round((words[min(b, len(words)) - 1]["b"] if words else b / 3.05) * FPS)) for a, b in L]
    sfx = [dict(name=x["name"], t=t(L[n][0] + x.get("word", q.get("from_word", 0))), gain=x.get("gain", 1)) for n, l in enumerate(s["lines"]) for q in l["shots"] for x in q.get("sfx", [])]
    return shots, N, spans, sfx


# ------------------------------------------------------------------ sizes
def bounds(parts):
    lo, hi = [9e9] * 3, [-9e9] * 3
    for p in parts:
        if p["s"] == "tube": P = p["pts"]; e = [p["r"]] * 3
        else: z = p["size"]; P = [p["at"]]; m = max(z) if p["s"] in ("prop",) else 0; e = {"box": [q / 2 for q in z], "ball": z, "rock": z}.get(p["s"]) or ([z[0], z[0], z[0]] if p["s"] in ("wheel", "torus") else [m or max(z) / 2] * 3 if p["s"] not in ("cyl", "cone") or any(abs(r) > 1 for r in p.get("rot", [0])) else [z[0], z[0], z[1] / 2])
        for q in P:
            for i in range(3): lo[i] = min(lo[i], q[i] - abs(e[i])); hi[i] = max(hi[i], q[i] + abs(e[i]))
    return lo, hi


class Thing:
    def __init__(s, kind, parts=None, h=1.9, w=.9, scale=1.): s.kind, s.parts, s.h, s.w, s.scale = kind, parts, h, w, scale


def things(s):
    import animals as AN; o = {}
    for k, c in s["cast"].items():
        if "person" in c: z = c["person"].get("size", 1.); o[k] = Thing("person", h=1.90 * z, w=.85 * z * c["person"].get("girth", 1), scale=.70 * z)
        else: a = c["animal"]; z = a.get("size", 1.); hh = AN.HEIGHT[a["kind"]] * z; uh, uw, ux = UNIT[a["kind"]]; o[k] = Thing("animal", h=hh, w=hh * uw / uh); o[k].off = hh * ux / uh
    for D, F in (("vehicles", R.VEHICLES), ("objects", None)):
        for k, v in s.get(D, {}).items():
            r = random.Random(S(s.get("slug", ""), k)); parts = v.get("build") or (F[v["kind"]](r, v["kind"]) if F else R.thing(r, v["kind"]))
            for p in parts: p.setdefault("m", "body"); p.setdefault("rot", [0, 0, 0]); p.setdefault("at", [0, 0, 0]); p.setdefault("size", [p.get("r", .05)])
            pal = R.palette(r); pal.update({q: v[q] for q in ("body", "trim") if q in v}); lo, hi = bounds(parts); z = v.get("scale", 1.); t = Thing(D[:-1], parts, (hi[2] - min(0, lo[2])) * z, (hi[0] - lo[0]) * z, z); t.pal = pal; t.len = (hi[1] - lo[1]) * z; o[k] = t
    return o


# ------------------------------------------------------------------ where things are
def where(q, k, f, sh, T):
    """Position of k in this shot at frame f, with heading. Motion is one eased curve per shot, never a jump."""
    v = q["put"][k]
    if v.get("on") in q["put"] and v.get("on") != k: b = T[v["on"]]; x, y, z, _, mv = where(q, v["on"], f, sh, T); d = v.get("offset", [0, 0 if b.kind in ("vehicle", "object") else -.02, b.h * (.62 if b.kind == "animal" else .5)]); return x + d[0], y + d[1], z + d[2], 0., 0.
    p = list(v["at"]) + [0.] * (3 - len(v["at"])); to = v.get("to"); a, b = sh; u = (f - a) / max(1, b - a); mv = 0.
    if to:
        to = list(to) + [p[2]] * (3 - len(to)); d = math.dist(p[:2], to[:2]); drive = v.get("do") in ("drive", "fly", "run", "walk", "swim"); w = (u * .5 + ss(u) * .5) if drive else ss(u); p = [m + (n - m) * w for m, n in zip(p, to)]; mv = d / max(1, b - a) * FPS
    do = v.get("do"); t = f - a
    if do == "jump": p[2] += abs(math.sin(t * .22)) * .35 * T[k].h * .5
    if do in ("rise", "fly") and not to: p[2] += .9 * ss(u) + .06 * math.sin(t * .12)
    if do == "sink": p[2] -= T[k].h * .55 * ss(u)
    if do == "fall" and not to: p[2] = max(0, p[2] - 4.9 * (t / FPS) ** 2)
    if do == "swim": p[2] += .07 * math.sin(t * .14)
    return p[0], p[1], p[2], float(v.get("turn", 0)), mv


# ------------------------------------------------------------------ camera: one eased move per shot, framed from real sizes
def frame_of(q, names, f, sh, T, head=False):
    """Box around the subjects. While they move it glides from the first box to the last on one curve, so people
    crossing each other never make the camera twitch."""
    a, b = sh
    if f <= a or not any(q["put"][k].get("to") or q["put"].get(q["put"][k].get("on"), {}).get("to") for k in names): return _box(q, names, a, sh, T, head)
    u = (f - a) / max(1, b - a); drive = any(q["put"][k].get("do") in ("drive", "fly", "run", "walk", "swim") for k in names); return lp(_box(q, names, a, sh, T, head), _box(q, names, b, sh, T, head), (u * .5 + ss(u) * .5) if drive else ss(u))


def _box(q, names, f, sh, T, head=False):
    X0, X1, Z0, Z1, Y = 9e9, -9e9, 9e9, -9e9, 0
    for k in names:
        x, y, z, _, _ = where(q, k, f, sh, T); t = T[k]; w = t.w
        if t.kind == "animal": v = q["put"][k]; x += t.off * (-1 if (v.get("face") or ("left" if v.get("to") and v["to"][0] < v["at"][0] - .1 else "right")) == "left" else 1)
        if t.kind in ("vehicle", "object"): a = math.radians(q["put"][k].get("turn", 0)); w = abs(t.w * math.cos(a)) + abs(t.len * math.sin(a))
        lo, hi = (z + t.h * .60, z + t.h * 1.08) if head and t.kind == "person" else (z + t.h * .45, z + t.h * 1.05) if head and t.kind == "animal" else (z, z + t.h); X0, X1, Z0, Z1, Y = min(X0, x - w / 2), max(X1, x + w / 2), min(Z0, lo), max(Z1, hi), Y + y
    return (X0 + X1) / 2, Y / len(names), (Z0 + Z1) / 2, X1 - X0, Z1 - Z0


def inside(x, lim):
    """Bend toward the limit instead of hitting it, so the camera stays in the open space without a corner in its path."""
    k = lim * .68; return x if abs(x) <= k else math.copysign(k + (lim - k) * math.tanh((abs(x) - k) / (lim - k)), x)


def camera(q, n, f, T, asp, room, free=0.):
    """asp = width / height. room: half-width of an interior. free: half-width without posts, rails or walls outdoors."""
    c = q["cam"]; a, b = q["a"], q["b"]; u = (f - a) / max(1, b - a - 1); e = ss(u) * .72 + u * .28; on = c["on"] if isinstance(c["on"], list) else [c["on"]]; ty = c["type"]; sgn = -1 if n % 2 else 1; side = {"left": -38, "right": 38, "front": 0, "back": 180}.get(c.get("from"), sgn * (9 + 5 * (n % 3)))
    fol = ty == "follow" or any(q["put"][k].get("to") for k in on); ref = f if fol else a
    if fol and ty not in ("follow",): ref = a + (f - a)                       # keep a moving subject framed
    ys = [where(q, k, a, (a, b), T)[1] for k in on]; all_ = [k for k in q["put"] if k in on or abs(where(q, k, a, (a, b), T)[1] - sum(ys) / len(ys)) < 6.5]; tight = ty in ("close",); x, y, z, w, h = frame_of(q, on, ref, (a, b), T, tight); gx, gy, gz, gw, gh = frame_of(q, all_, ref, (a, b), T)
    F = 34. if ty in ("close", "insert", "over") else 40. if ty in ("medium", "two", "orbit", "push") else 48.
    def dist(w, h, fill, fov): V = max(h / fill, w / max(.1, asp) / min(.96, fill * 1.45 + .18)); return V / 2 / math.tan(math.radians(fov) / 2)
    dep = max([(abs(T[k].len * math.cos(math.radians(q["put"][k].get("turn", 0)))) + abs(T[k].w * math.sin(math.radians(q["put"][k].get("turn", 0))))) / 2 for k in (all_ if ty in ("wide", "top") else on) if T[k].kind in ("vehicle", "object")] or [0])     # long things reach toward the lens
    def put(x, y, z, d, az, el, fov, dz=0.):
        d += dep * .9; az, el = math.radians(az), math.radians(el); return (x + d * math.sin(az) * math.cos(el), y - d * math.cos(az) * math.cos(el), max(.28, z + d * math.sin(el) + dz)), (x, y, z), fov
    low = .10 * h                                                            # leave room for captions under the subject
    if ty == "close": d = dist(w * .8, h, .41, F); A, B = put(x, y, z - h * .10, d * 1.10, side, 2, F), put(x, y, z - h * .06, d * .90, side * .6, 2, F)
    elif ty == "medium": d = dist(w, h, .60, F); A, B = put(x, y, z - low, d * 1.08, side, 3, F), put(x, y, z - low * .6, d * .90, side * .7, 2, F)
    elif ty == "two": d = dist(w, h, .52, F); A, B = put(x, y, z - low, d * 1.10, side * .8, 4, F), put(x, y, z - low, d * .94, side * .3, 3, F)
    elif ty == "wide": d = dist(gw, gh, .46, F); A, B = put(gx, gy, gz + gh * .05, d * 1.12, side * 1.4, 9, F), put(gx, gy, gz, d * .96, side * .6, 6, F)
    elif ty == "reveal":
        hx, hy, hz, hw, hh = frame_of(q, on, ref, (a, b), T, True); d0 = dist(hw * .8, hh, .46, 34.); d1 = dist(gw, gh, .44, 46.); A, B = put(hx, hy, hz - hh * .10, d0, side * .4, 1, 34.), put(gx, gy, gz, d1, -side, 7, 46.); e = ss(cl(u * 1.12 - .06)) * .9 + u * .1
    elif ty == "push": d1 = dist(gw, gh, .46, 46.); hx, hy, hz, hw, hh = frame_of(q, on, ref, (a, b), T, True); d0 = dist(hw * .8, hh, .44, 34.); A, B = put(gx, gy, gz, d1, side, 7, 46.), put(hx, hy, hz - hh * .10, d0, side * .3, 2, 34.); e = ss(u) * .9 + u * .1
    elif ty == "low": d = dist(w, h, .62, 52.); A, B = put(x, y, z + h * .10, d * 1.05, side * 1.5, -7, 52.), put(x, y, z + h * .06, d * .88, side * .8, -5, 52.)
    elif ty == "top": d = dist(gw, max(gh, gw * .8), .56, 44.); A, B = put(gx, gy, gz * .5, d * 1.10, side, 48, 44.), put(gx, gy, gz * .5, d * .95, side * .4, 40, 44.)
    elif ty == "follow": d = dist(w, h, .48, 44.); A, B = put(x, y, z - low, d * 1.05, side * 1.6, 5, 44.), put(x, y, z - low, d * .92, side * .9, 3, 44.)
    elif ty == "orbit": d = dist(w, h, .56, F); A, B = put(x, y, z - low, d, -26 * sgn, 7, F), put(x, y, z - low, d * .94, 22 * sgn, 4, F)
    elif ty == "insert": d = dist(w, h, .66, F); A, B = put(x, y, z, d * 1.12, side * 1.4, 14, F), put(x, y, z, d * .92, side * .8, 9, F)
    else: d = dist(w, h, .50, F); A, B = put(x, y, z - low, d * 1.05, 30 * sgn, 6, F), put(x, y, z - low, d * .9, 24 * sgn, 4, F)
    p, t, fv = lp(A[0], B[0], e), lp(A[1], B[1], e), lp(A[2], B[2], e); sh = 0.
    if q.get("shake"): k = f - a; sh = .05 * d * math.exp(-k / 6)
    p = (p[0] + sh * math.sin(f * 2.7), p[1], p[2] + sh * .7 * math.cos(f * 3.3)); p = (cl(p[0], -room, room), max(p[1], -room * 2 - 5), min(p[2], 4.2)) if room else (inside(p[0], free), p[1], p[2]) if free else p
    return p, t, fv, lp(-.028, .018, e) * sgn


# ------------------------------------------------------------------ acting
FACE = dict(calm=("open", "smile", 0), curious=("open", "flat", .7), excited=("happy", "laugh", .9), tense=("wide", "grit", -.2), fear=("wide", "o", 1.3), angry=("angry", "grit", -1), sad=("half", "frown", .5), proud=("half", "smile", .9), mocking=("happy", "laugh", .8), sarcastic=("half", "smirk", .9), surprised=("wide", "o", 1.2), relieved=("closed", "smile", .6), whisper=("half", "flat", .3), triumphant=("happy", "laugh", 1.), deadpan=("half", "flat", -.1), urgent=("wide", "o", .4))


def person(k, c, v, f, a, b, talk, seed, mv):
    import charpaint as C
    L = C.Look(hair=c["hair"], hair_col=rgb(c["hair_color"]), hat=c.get("hat", ""), hat_col=rgb(c.get("hat_color", "#cccccc")), top=c["top"], top_col=rgb(c["top_color"]), under_col=rgb(c.get("under_color", "#e9e2d2")), accent=rgb(c.get("accent", "#ecc446")), legs_col=rgb(c.get("legs_color", "#34262a")), boots=rgb(c.get("boots", "#7a4e2c")), mustache=bool(c.get("mustache")), glasses=c.get("glasses", ""), beard_kind=c.get("beard", ""), skin=rgb(c["skin"]) if "skin" in c else (255, 251, 244), girth=c.get("girth", 1.), long=c["top"] in ("robe", "dress", "royal"), seed=seed % 97, brow_w=.06 if c.get("mustache") or c.get("beard") else .05)
    do, fe = v.get("do", "stand"), v.get("feel", "calm"); eyes, mouth, brow = FACE[fe]; t = f - a; s = math.sin; i = eo(t / 7); ph = seed % 7; P = C.Pose(eyes=eyes, mouth=mouth, brow=brow, tilt=.045 * s(f * .09 + ph), hy=pop(f, a, .05) + .010 * s(f * .16 + ph), look=tuple(v.get("look", (.45 * s(f * .05 + ph), 0))), lh=(-.50, 1.02 + .02 * s(f * .13)), rh=(.50, 1.04 + .02 * s(f * .11 + 1)), hair_sway=.02 * s(f * .2 + ph), open=.7)
    g = lambda p0, p1: lp(p0, p1, i)
    if do == "laugh": h = abs(s(t * .52)); P.eyes, P.mouth, P.open, P.hy, P.squash, P.tilt = "happy", "laugh", .5 + .5 * h, .04 * h, .024 * h, .11 * h * (1 if ph % 2 else -1); P.lh, P.rh = (-.20, 1.02 + .03 * h), g((.5, 1.04), (.66, 1.44 + .05 * h))
    elif do == "point": d = 1 if v.get("toward", "right") == "right" else -1; q = g((.5 * d, 1.1), (.88 * d, 1.72)); P.point = "r" if d > 0 else "l"; (setattr(P, "rh", q) if d > 0 else setattr(P, "lh", q)); P.lean = -.05 * d * i; P.look = (.9 * d, .1)
    elif do == "panic": P.lh, P.rh = g((-.3, 1.2), (-.66, 2.02)), g((.3, 1.2), (.66, 2.02)); P.lh = (P.lh[0] + .05 * s(t * 1.3), P.lh[1]); P.rh = (P.rh[0] - .05 * s(t * 1.2), P.rh[1]); P.sweat = (t / 20) % 1 + .01; P.hat_dy = .28 * s(math.pi * cl(t / 15)); P.hy = pop(f, a, .11); P.eyes = "wide"; P.mouth = "o" if t < 20 else "grit"
    elif do == "think": P.rh = g((.5, 1.1), (.17, 1.64)); P.look = (.5, .8); P.tilt = .09 * i
    elif do == "cheer": h = abs(s(t * .30)); P.lh, P.rh = g((-.5, 1.2), (-.72, 2.05 + .12 * h)), g((.5, 1.2), (.72, 2.05 + .12 * h)); P.hy = .07 * h; P.eyes, P.mouth = "happy", "laugh"; P.squash = -.02 * h
    elif do == "shrug": h = ss(cl(t / 9)) * (1 - .3 * ss(cl((t - 22) / 12))); P.lh, P.rh = lp((-.5, 1.0), (-.80, 1.42), h), lp((.5, 1.0), (.80, 1.42), h); P.tilt = .13 * h; P.brow = 1.
    elif do in ("walk", "run") or mv > .25: w = max(mv, 1.2); P.step = s(t * .105 * min(w, 5) / .6); P.lh, P.rh = (-.48 - .16 * P.step, 1.10), (.48 - .16 * P.step, 1.10); P.hy = .03 * abs(P.step); P.lean = .05 if do == "run" else .02
    elif do in ("pull", "push", "carry"): h = s(t * .16); d = 1 if v.get("toward", "right") == "right" else -1; P.lh, P.rh = (.30 * d, 1.34 + .04 * h), (.56 * d, 1.26 + .04 * h); P.lean = (-.12 if do == "push" else .14 if do == "pull" else 0) * d + .04 * h; P.mouth = "grit" if do != "carry" else P.mouth
    elif do == "sip": P.prop = "mug"; h = ss(cl((t - 6) / 9)); P.rh = lp((.56, 1.5), (.15, 1.84), h); P.eyes = "closed" if h > .6 else P.eyes; P.mouth = "sip" if h > .6 else P.mouth
    elif do == "write": P.rh = (.22 + .06 * s(t * .6), 1.26 + .03 * s(t * .9)); P.lh = (-.22, 1.22); P.look = (.1, -.9)
    elif do == "sleep": P.eyes, P.mouth, P.open = "closed", "snore", .4 + .4 * s(t * .1); P.tilt = .16; P.hy = .02 * s(t * .1)
    elif do == "wave": P.rh = g((.5, 1.2), (.70 + .12 * s(t * .45), 1.98))
    elif do == "nod": P.hy = -.045 * abs(s(t * .22)); P.look = (0, -.2)
    elif do == "fall": P.tilt = .5 * i; P.lean = .4 * i; P.eyes, P.mouth = "wide", "o"
    elif do == "jump": h = abs(s(t * .22)); P.squash = .05 * (1 - h); P.lh, P.rh = (-.6, 1.3 + .5 * h), (.6, 1.3 + .5 * h)
    elif do == "hide": P.lh, P.rh = g((-.4, 1.2), (-.16, 1.92)), g((.4, 1.2), (.16, 1.92)); P.squash = .06 * i
    elif do == "look": P.look = (.9 * (1 if v.get("toward", "right") == "right" else -1), .1)
    if talk is not None:                          # this character speaks: mouth follows the recorded loudness
        m = float(talk); P.open = .25 + .85 * m; P.mouth = ("laugh" if fe in ("mocking", "excited", "triumphant", "proud", "sarcastic", "calm") else "o") if m > .16 else ("smile" if P.mouth in ("laugh", "smile", "smirk") else "flat"); P.hy += .022 * m; P.tilt += .05 * s(f * .21)
        if do in ("stand", "talk"): P.rh = (.58 + .10 * s(t * .17), 1.34 + .12 * s(t * .23 + 1)); P.lh = (-.52, 1.10 + .05 * s(t * .19))
    bl = (f + seed) % 86
    if bl < 4 and P.eyes in ("open", "half", "angry"): P.eyes = "closed"
    P.legs = not (v.get("on") and c["top"] not in ("robe", "dress", "royal")) ; return L, P


def animal(k, c, v, f, a, b, talk, seed, mv):
    import animals as AN
    A = AN.Animal(c["kind"], rgb(c["color"]), rgb(c.get("color2", "#f2e8d6")), c.get("pattern", ""), rgb(c.get("accent", "#c8402c")), c.get("gear", ""), 1., seed % 97); do, fe = v.get("do", "stand"), v.get("feel", "calm"); t = f - a; s = math.sin; ph = seed % 7
    P = AN.APose(eyes={"wide": "wide", "angry": "angry", "happy": "happy", "half": "half", "closed": "closed"}.get(FACE[fe][0], "open"), head=.10 * s(f * .07 + ph), tail=s(f * .16 + ph), trunk=.25 * s(f * .09), squash=.008 * s(f * .15 + ph)); w = max(mv, .9) / max(.5, AN.HEIGHT[c["kind"]] * .55)
    if do in ("walk", "run", "pull", "drive") or mv > .15: P.walk = t / FPS * min(w, 3.2) * .62; P.stride = 1. if do != "run" else 1.5; P.hop = .02 * abs(s(2 * math.pi * P.walk)) * (1 if do != "run" else 2.4)
    if do in ("swim", "fly"): P.walk = t / FPS * 1.3; P.wing = .5 + .5 * s(t * .5) if do == "fly" else 0
    if do in ("cheer", "jump", "laugh"): P.hop = .12 * abs(s(t * .3)); P.mouth = .5 + .5 * abs(s(t * .4)); P.trunk = 1.; P.wing = abs(s(t * .5)); P.head = .5
    if do == "panic": P.eyes, P.mouth, P.sweat = "wide", .8, 1; P.hop = .05 * abs(s(t * .8)); P.trunk = .8
    if do in ("look", "think"): P.head = .5 * ss(cl(t / 14)); P.trunk = .4 * s(t * .1)
    if do == "push": P.head = -.5; P.trunk = -.6 + .2 * s(t * .2)
    if do == "eat": P.head = -.8 + .15 * s(t * .4); P.mouth = .3 + .3 * s(t * .5)
    if do == "sleep": P.eyes = "closed"; P.head = -.5
    if talk is not None: P.mouth = .2 + .8 * float(talk)
    if (f + seed) % 90 < 4: P.eyes = "closed"
    return A, P


def main():
    slug, work = sys.argv[1], Path(sys.argv[2]).resolve(); ep = ROOT / "episodes" / slug; s = json.loads((ep / "story.json").read_text(encoding="utf-8")); s["slug"] = slug; wp = ep / "audio/words.json"; words = json.loads(wp.read_text(encoding="utf-8")) if wp.exists() else None
    if THUMB:                                     # one designed picture instead of a film frame, in its own shape and without captions
        t = s["youtube"]["thumbnail"]; l = s["lines"][t["line"]]; s["lines"] = [dict(who="Narrator", feel=l["feel"], text="a b c d e f", shots=[t.get("shot") or {k: v for k, v in l["shots"][0].items() if k != "from_word"}])]; s["format"] = THUMB; words = None
    shots, N, spans, sfx = timing(s, words); T = things(s); asp = 9 / 16 if s["format"] == "short" else 16 / 9; frames = [int(x) for x in sys.argv[3:]] or list(range(N)); env = None; vp = ep / "audio/voice.wav"
    if vp.exists() and not THUMB:
        import voice_gate as VG; x = VG.decode(vp); h = 16000 // FPS; e = np.array([np.sqrt((x[i * h:(i + 1) * h] ** 2).mean() + 1e-12) if (i + 1) * h <= len(x) else 0 for i in range(N)]); env = np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1); env = np.convolve(env, [.25, .5, .25], "same")
    work.mkdir(parents=True, exist_ok=True); (work / "spr").mkdir(exist_ok=True); jobs, D = {}, {}; ver = hashlib.md5(b"".join((ROOT / "tools/studio_v17" / q).read_bytes() for q in ("charpaint.py", "wardrobe.py", "animals.py"))).hexdigest()[:6]; rooms = {k: (R.PLACES[v["kind"]]["clear"] + 1.3 if R.PLACES[v["kind"]].get("room") else 0) for k, v in s["places"].items()}; frees = {k: 0 if rooms[k] else R.PLACES[v["kind"]]["clear"] - 1.7 for k, v in s["places"].items()}; tod = {"day": 0., "dusk": 1., "night": 2.}
    for f in frames:
        n = max(i for i, q in enumerate(shots) if q["a"] <= f); q = shots[n]; sh = (q["a"], q["b"]); ln = s["lines"][q["line"]]; p, t, fv, rl = camera(q, n, f, T, asp, rooms[q["place"]], frees[q["place"]]); ac, gr = {}, {}
        for k, v in q["put"].items():
            x, y, z, turn, mv = where(q, k, f, sh, T); th = T[k]; sd = S(slug, k); sp = spans[q["line"]]; talk = (env[f] if env is not None else .5 + .5 * math.sin(f * .9)) if ln["who"] == k and sp[0] - 2 <= f <= sp[1] + 2 else None
            if th.kind in ("person", "animal"):
                L, P = (person if th.kind == "person" else animal)(k, s["cast"][k][th.kind], v, f, q["a"], q["b"], talk, sd, mv); big = math.dist(p, (x, y, z + th.h * .7)); px = (1920 if asp < 1 else 1080) / (2 * math.tan(math.radians(fv) / 2) * max(.4, big)) * (th.scale if th.kind == "person" else th.h / 2.2); ppu = int(np.clip(math.ceil(px * 1.08 / 60) * 60, 120, 480)); key = hashlib.md5(f"{ver}{L}{P}{ppu}".encode()).hexdigest()[:15]; path = str(work / "spr" / f"{key}.png"); jobs[path] = (th.kind, L, P, ppu, path); face = v.get("face") or ("left" if v.get("to") and v["to"][0] < v["at"][0] - .1 else "right"); ac[k] = [path, [x, y, z], th.scale if th.kind == "person" else -th.h, th.kind == "animal" and face == "left"]
            else:
                do, k2 = v.get("do"), f - q["a"]; u = k2 / max(1, q["b"] - q["a"]); sc = th.scale * (lp(.2, 1., eo(u * 2)) if do == "grow" else 1.); roll = (.05 * math.sin(k2 * 1.9) if do == "shake" else 1.25 * ss(u) if do == "tip" else .03 * math.sin(k2 * .09) if z < .0 or do == "swim" else 0); tr = turn + (k2 * 3.2 if do == "spin" else 0); dist = math.dist(v.get("at", [0, 0])[:2], (x, y)) if "at" in v else 0; gr[k] = [[x, y, z + (.010 * math.sin(k2 * 1.7) if mv > 1 else 0)], tr, roll, sc, dist, bool(v.get("ghost")), k2]
        fx = []
        for w in q.get("fx", []):
            nm, _, at = w.partition("@"); base = where(q, at, f, sh, T)[:3] if at in q["put"] else t; fx.append([nm, list(base), T[at].w if at in T else 1., f - q["a"]])
        T_ = tod[s["places"][q["place"]].get("time", "day")]; D[f] = dict(place=q["place"], cam=[p, t, fv, rl], actors=ac, groups=gr, fx=fx, tod=T_)
    import pickle; (work / "jobs.pkl").write_bytes(pickle.dumps(jobs))
    if sys.argv[3:]: paint_all(jobs.values())
    for d in D.values():
        for a in d["actors"].values():
            if a[2] < 0: a[2] = -a[2] / UNIT[jobs[a[0]][1].kind][0]
    json.dump(dict(frames=D, n=N, size=[1080, 1920] if asp < 1 else [1920, 1080], places=s["places"], groups={k: dict(parts=t.parts, pal=t.pal) for k, t in T.items() if t.parts}, seed=S(slug), tex=str(ROOT / "out/v17_cache/tex")), open(work / "timeline.json", "w"))
    json.dump(dict(sprites={f: {} for f in frames}, grade={f: grade(D[f]["tod"]) for f in D}, words=str(wp) if words else "", tex=str(ROOT / "out/v17_cache/tex"), caption_cy=.705 if asp < 1 else .88), open(work / "meta.json", "w"))
    json.dump(dict(sfx=sfx, shots=[dict(a=q["a"], b=q["b"], line=q["line"], place=q["place"], cam=q["cam"]["type"]) for q in shots], n=N, spans=spans), open(work / "cues.json", "w"), indent=1); print(f"{N} frames, {len(shots)} shots, {len(jobs)} sprites")


def paint_all(J):
    from concurrent.futures import ProcessPoolExecutor
    J = [j for j in J if not Path(j[4]).exists()]
    if J:
        with ProcessPoolExecutor(WORKERS) as ex: list(ex.map(paint, J, chunksize=2))


def paint_for(work, frames):
    """Paint only what these frames need, so a long film can stop and resume anywhere."""
    import pickle; work = Path(work).resolve(); J = pickle.loads((work / "jobs.pkl").read_bytes()); F = json.loads((work / "timeline.json").read_text())["frames"]; paint_all({a[0]: J[a[0]] for f in frames for a in F[f]["actors"].values()}.values())


def paint(j):
    kind, L, P, ppu, path = j
    if not Path(path).exists():
        import animals as AN, charpaint as C; (C if kind == "person" else AN).paint(L, P, ppu, 2).save(path, compress_level=1)
    return path, 1


def _units():
    """Drawn height of every species at rest, so a horse is as tall as a horse."""
    c = ROOT / "out/v17_cache/animal_units.json"; import animals as AN; v = "2" + hashlib.md5((ROOT / "tools/studio_v17/animals.py").read_bytes()).hexdigest()
    if c.exists():
        d = json.loads(c.read_text())
        if d["v"] == v: return d["u"]
    u = {}
    for k in AN.KINDS: a = np.asarray(AN.paint(AN.Animal(k), AN.APose(), 40, 1))[..., 3]; r, c_ = np.where(a.max(1) > 40)[0], np.where(a.max(0) > 40)[0]; u[k] = [float(r.max() - r.min()) / 40, float(c_.max() - c_.min()) / 40, float(c_.max() + c_.min()) / 80 - 1.7]
    c.parent.mkdir(parents=True, exist_ok=True); c.write_text(json.dumps(dict(v=v, u=u))); return u


if __name__ == "__main__":
    import os
    WORKERS = int(os.environ.get("STUDIO_PAINTERS", "4")); UNIT = _units(); THUMB = os.environ.get("STUDIO_THUMB", ""); paint_for(sys.argv[2], sys.argv[3].split(",")) if sys.argv[1] == "--paint" else main()
