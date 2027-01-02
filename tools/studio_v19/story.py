"""The story file: one JSON that says everything, and the checks that keep it true, new, varied, and tied to the words.

Messages are written so that any model can act on them: what is wrong, where, and what to write instead."""
import hashlib, json, re, unicodedata
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; USED = ROOT / "plans/used_assets.json"
V = json.loads((H / "vocab.json").read_text(encoding="utf-8"))          # every word comes from the code that draws it
FEELS = ("calm", "curious", "excited", "tense", "fear", "angry", "sad", "proud", "mocking", "sarcastic", "surprised", "relieved", "whisper", "triumphant", "deadpan", "urgent")
DIRS = ("left", "right", "up", "down", "camera", "back", "away")
SFX = ("splash", "crash", "thud", "bell", "whistle", "steam", "engine", "horn", "horse", "dog", "cat", "bird", "elephant", "crowd", "applause", "laugh", "boing", "pop", "creak", "wind", "rain", "fire", "coins", "door", "footsteps", "train", "glass", "metal", "wood", "swish", "explosion", "cow", "heartbeat", "gasp", "drumroll", "slap", "scribble", "zip", "slide_up", "slide_down", "squeak", "gulp", "sneeze", "sizzle", "shatter", "click", "ratchet", "clink", "ding", "siren", "crossing", "honks", "train_pass")
SHAPES = {"box": 3, "cyl": 2, "cone": 2, "ball": 3, "tube": 0, "wheel": 2, "torus": 2, "rock": 3, "roof": 3, "hull": 3, "sail": 3, "prop": 1, "dome": 1, "capsule": 2, "arch": 3, "wedge": 3, "plate": 1, "label": 2, "kit": 0}
MOVE = {"lid", "door", "flap", "drawer", "rise", "push", "turn", "slide", "spin", "swing", "bob", "grow", "pivot", "on", "time", "hz"}; MOVE_ON = ("open", "start", "press", "fill", "ring")
PAINT = {"body", "trim", "glass", "glass_lit"}
HEX = re.compile(r"^#[0-9a-fA-F]{6}$"); LIMIT = {"short": (28, 175), "long": (240, 1500)}; MOVES = ("fly", "whip", "melt", "cut"); WEATHER = ("", "rain", "snow", "fog", "storm")
SLOP = ("di era modern", "tahukah kamu", "menakjubkan", "luar biasa sekali", "siapa sangka", "fakta menarik", "jangan lupa like", "simak terus", "mari kita", "in today's world", "you won't believe", "mind-blowing", "let's dive", "little did", "game-changer", "a testament to")


def words(t): return re.findall(r"[^\s]+", t)
def lst(x): return [] if x is None else x if isinstance(x, list) else [x]
def fp(o): return hashlib.sha1(json.dumps(o, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
def used(): return json.loads(USED.read_text(encoding="utf-8")) if USED.exists() else {"episodes": []}


def look_sig(c):
    """What the eye remembers about a person: shape and rough colours, not exact numbers."""
    q = lambda h: "".join("%x" % (int(h[i:i + 2], 16) // 52) for i in (1, 3, 5)) if h else "-"; return "|".join([c.get("hair", ""), q(c.get("hair_color")), c.get("hat", ""), q(c.get("hat_color")), c.get("top", ""), q(c.get("top_color")), c.get("glasses", ""), str(c.get("beard", ""))])


def signatures(s):
    """Everything a viewer could recognise from an earlier video."""
    o = {"person": {}, "animal": {}, "vehicle": {}, "object": {}, "place": {}}
    for k, c in s.get("cast", {}).items():
        if "person" in c: o["person"][k] = look_sig(c["person"])
        if "animal" in c: a = c["animal"]; o["animal"][k] = a.get("kind", "") + "|" + a.get("color", "") + "|" + a.get("pattern", "")
    for kind, D in (("vehicle", "vehicles"), ("object", "objects")):
        for k, v in s.get(D, {}).items(): o[kind][k] = v.get("kind") or ("model:" + v["model"] if "model" in v else "build:" + fp(v.get("build")))
    for k, v in s.get("places", {}).items(): o["place"][k] = v.get("kind", "") + "|" + v.get("time", "day")
    return o


def beats(v):
    """'do' is one action or a list of actions, each on its own word."""
    return [d if isinstance(d, dict) else {"act": d} for d in lst(v.get("do"))] or [{}]


def parts(v): return [p for k in ("build", "add") for p in v.get(k) or [] if isinstance(p, dict)]
def held(h): return [x if isinstance(x, dict) else {"kind": x} for x in (h.values() if isinstance(h, dict) and "kind" not in h else [h]) if x]


def visible(s, q): st = s["places"].get(q.get("place"), {}).get("stage", {}); put = q.get("put", {}); return {k for k in {*st, *put} if not put.get(k, {}).get("hidden")}


def check(s, slug=""):
    E, W = [], []; e, w = E.append, W.append; fmt = s.get("format", "short"); pick = lambda L: ", ".join(map(str, L))
    for k in ("title", "lang", "format", "research", "cast", "places", "lines", "youtube"):
        if k not in s: e(f"missing '{k}' at the top level")
    if E: return E, W
    research(s, e, w); things = names(s, e, w, slug, pick); scenes(s, things, e, w, fmt, pick)
    if s["lines"]: craft(s, e, w)
    youtube(s, things, e, fmt)
    if s["lines"] and not s.get("joined"):                                  # a collection of finished Shorts: each was checked on its own
        import viral
        old = slug and not any("beat" in l for l in s["lines"]) and (ROOT / f"episodes/{slug}/out/{slug}_final.mp4").exists()      # finished before these rules: they are notes, so that it can still be packed
        try: viral.keep(s, w if old else e, w, slug)
        except (KeyError, TypeError, IndexError, AttributeError) as x: E or e(f"the story has an unexpected shape ({type(x).__name__}: {x})")      # the checks above name the place
    return E, W


def research(s, e, w):
    r = s["research"]; src = r.get("sources", [])
    if len({re.sub(r"^https?://(www\.)?", "", x.get("url", "")).split("/")[0] for x in src if x.get("url", "").startswith("http")}) < 2: e("research.sources needs at least 2 different websites that you opened and that confirm the facts (url, title, confirms)")
    for i, x in enumerate(src):
        if not x.get("confirms"): e(f"research.sources[{i}].confirms is empty: write the fact this page confirms")
    if len(r.get("references", [])) < 3: e("research.references needs at least 3 viral videos (url, views, why_it_works). Study the pattern; do not copy the topic")
    if len(r.get("angle", "")) < 40: e("research.angle: say in one or two sentences what is new here compared with the references")
    if not r.get("invented"): w("research.invented: list what you made up (dialogue, a composite person), or write 'nothing'")
    tk = lambda t: {q for q in re.findall(r"[a-zA-Z]{4,}", t.lower())}; a = tk(s["title"])
    for t in (x.get("title", "").lower() for x in r.get("references", [])):
        b = tk(t)
        if a and b and len(a & b) / len(a | b) > .5: e(f"title is too close to a reference ('{t}'). Pick your own story")


def names(s, e, w, slug, pick):
    """Who and what is in the story, and nothing that an earlier video already showed."""
    if not 2 <= len(s["cast"]) <= (99 if s.get("joined") else 12): e("cast: use 2 to 12 characters (people or animals)")
    for k, c in s["cast"].items():
        if "person" in c:
            p = c["person"]
            for f, L in (("hair", V["hair"]), ("top", V["top"]), ("hat", ["", *V["hat"]])):
                if p.get(f, "" if f == "hat" else None) not in L: e(f"cast.{k}.person.{f}='{p.get(f)}' is unknown. Choose: {pick(x or repr(x) for x in L)}")
            for f in ("hair_color", "top_color", "hat_color", "under_color", "accent", "skin", "boots", "legs_color"):
                if (f in ("hair_color", "top_color") or f in p) and not HEX.match(str(p.get(f, ""))): e(f"cast.{k}.person.{f} must be a colour like #aa5533")
            if p.get("legs", "normal") not in ("short", "normal", "long", "child"): e(f"cast.{k}.person.legs: short, normal, long or child")
            if p.get("hold") and p["hold"] not in V["prop"]: e(f"cast.{k}.person.hold='{p['hold']}' is unknown. Choose: {pick(V['prop'])}")
        elif "animal" in c:
            a = c["animal"]; a.get("kind") in V["animal"] or e(f"cast.{k}.animal.kind='{a.get('kind')}' is unknown. Choose: {pick(V['animal'])}"); HEX.match(a.get("color", "")) or e(f"cast.{k}.animal.color must be a colour like #aa5533")
        else: e(f"cast.{k} needs 'person' or 'animal'")
    sig = signatures(s); L = list(sig["person"].items()); [e(f"cast.{a} and cast.{b} look the same: change hair, hat, top or colours") for i, (a, x) in enumerate(L) for b, y in L[i + 1:] if x == y and not s.get("joined")]
    for kind in ("vehicles", "objects"):
        for k, v in s.get(kind, {}).items():
            at = f"{kind}.{k}"
            for i, p in enumerate(parts(v)): part(p, f"{at}.{'build' if i < len(v.get('build') or []) else 'add'}[{i if i < len(v.get('build') or []) else i - len(v.get('build') or [])}]", e, pick)
            if "build" in v: len(v["build"]) >= 4 or e(f"{at}.build: use at least 4 parts, or it will look like a plain block")
            elif "model" in v: v["model"] in V["model"] or e(f"{at}.model='{v['model']}' is unknown. Choose: {pick(V['model'])}")
            elif v.get("kind") not in V[kind[:-1]]: e(f"{at}.kind='{v.get('kind')}' is unknown. Choose: {pick(V[kind[:-1]])}; or describe it yourself with 'build'")
            [e(f"{at}.{f} must be a colour like #aa5533") for f in ("body", "trim") if f in v and not HEX.match(v[f])]
    clash = {*s["cast"]} & {*s.get("vehicles", {})} | {*s["cast"]} & {*s.get("objects", {})} | {*s.get("vehicles", {})} & {*s.get("objects", {})}; clash and e(f"the same name is used twice: {pick(clash)}"); things = {*s["cast"], *s.get("vehicles", {}), *s.get("objects", {})}
    for k, p in s["places"].items():
        p.get("kind") in V["place"] or e(f"places.{k}.kind='{p.get('kind')}' is unknown. Choose: {pick(V['place'])}"); p.get("time", "day") in V["time"] or e(f"places.{k}.time='{p.get('time')}' is unknown. Choose: {pick(V['time'])}"); p.get("weather", "") in WEATHER or e(f"places.{k}.weather: {pick(x or 'leave it out' for x in WEATHER)}")
        for n, v in p.get("stage", {}).items():
            if n not in things and not n.startswith("crowd"): e(f"places.{k}.stage.{n} is not in cast, vehicles or objects")
            elif not spot(v) and not v.get("on"): e(f"places.{k}.stage.{n} needs at [x, y] in metres (x right, y away from the camera)")
    hist = [] if s.get("joined") else [h for h in used()["episodes"] if h["slug"] != slug]
    for kind, D in sig.items():
        for k, x in D.items():
            for h in hist:
                if x in h["sig"].get(kind, {}).values():
                    if kind in ("person", "animal"): e(f"{kind} '{k}' already appeared in '{h['slug']}'. Change shape and colours")
                    elif kind in ("vehicle", "place") and h in hist[-12:]: e(f"{kind} '{k}' ({x}) was used in '{h['slug']}'. Pick another kind{' or another time of day' if kind == 'place' else ', or design one with build'}")
                    elif kind == "object" and h in hist[-4:]: w(f"object '{k}' ({x}) was used recently in '{h['slug']}'")
                    break
    return things


def part(p, at, e, pick):
    """One part of a thing that the story invents."""
    k = p.get("s"); n = SHAPES.get(k); z = p.get("size"); z = z if isinstance(z, list) else [] if z is None else [z]
    if n is None: return e(f"{at}.s='{k}' is unknown. Choose: {pick(SHAPES)}")
    if k == "tube" or p.get("kind") in ("chain", "pipe", "hose", "cable", "rope", "bolts", "screws"):
        if len(p.get("pts", [])) < 2: e(f"{at}: '{p.get('kind', k)}' needs pts (2 or more [x,y,z])")
    elif len(z) < n or len(p.get("at", [])) != 3: e(f"{at}: '{k}' needs size with {n} numbers and at [x,y,z]")
    m = p.get("m")
    if m and not (HEX.match(str(m)) or m in PAINT or m in V["surface"] or k == "label"): e(f"{at}.m='{m}' is unknown. Use a colour like #aa5533, {pick(sorted(PAINT))} or a surface: {pick(V['surface'])}")
    if k == "label":
        p.get("look", "plate") in V["look"] or e(f"{at}.look='{p.get('look')}' is unknown. Choose: {pick(V['look'])}"); p.get("text") or p.get("icon") or e(f"{at}: a label needs text (lines are separated by |) or an icon")
        if any(len(t) > 26 for t in str(p.get("text", "")).split("|")): e(f"{at}.text: 26 characters at most in one line; separate lines with |")
    if k == "kit" and p.get("kind") not in V["kit"]: e(f"{at}.kind='{p.get('kind')}' is unknown. Choose: {pick(V['kit'])}")
    for x in p.get("move") or {}:
        if x not in MOVE: e(f"{at}.move.{x} is unknown. Choose: {pick(sorted(MOVE))}")
    if (p.get("move") or {}).get("on", "open") not in MOVE_ON: e(f"{at}.move.on: {pick(MOVE_ON)}, or leave it out and use the action 'move' with 'part'")


def spot(v): a = v.get("at"); return isinstance(a, list) and len(a) in (2, 3) and all(isinstance(x, (int, float)) for x in a)


def scenes(s, things, e, w, fmt, pick):
    T = s["lines"]; who = {*s["cast"], "Narrator"}; seen, cams, hops, shots, nw, prev = set(), [], 0, 0, 0, None
    if len(s["places"]) < (2 if fmt == "short" else 4): e("places: use at least 2 different places (4 for a long video)")
    acts = lambda k: V["animal_act"] if "animal" in s["cast"].get(k, {}) else V["act"] if k in s["cast"] or k.startswith("crowd") else V["thing_act"]
    for i, l in enumerate(T):
        t = l.get("text", ""); n = len(words(t)); nw += n; at = f"lines[{i}]"; num = lambda x, lo=0: isinstance(x, int) and lo <= x < max(1, n); timed = False
        saw = set(); l.get("who") in who or e(f"{at}.who='{l.get('who')}' is not Narrator or a cast name"); l.get("feel") in FEELS or e(f"{at}.feel='{l.get('feel')}' is unknown. Choose: {pick(FEELS)}")
        if n > 20: e(f"{at} has {n} words. Split it: 20 at most, 8 to 16 is best")
        if n < 2: e(f"{at}.text is empty or too short")
        if not l.get("shots"): e(f"{at} has no shots: every line needs something to see")
        last = -1
        for j, q in enumerate(l.get("shots", [])):
            a = f"{at}.shots[{j}]"; shots += 1; cam = q.get("cam", {}); put = q.get("put", {}); fw = q.get("from_word", 0)
            if q.get("place") not in s["places"]: e(f"{a}.place='{q.get('place')}' is not in places"); continue
            vis = visible(s, q); seen |= vis; prev is not None and prev != q["place"] and (hops := hops + 1); prev = q["place"]; timed |= fw > 0 if isinstance(fw, int) else False
            cam.get("type") in V["camera"] or e(f"{a}.cam.type='{cam.get('type')}' is unknown. Choose: {pick(V['camera'])}"); cams.append((cam.get("type"), str(cam.get("on"))))
            if not vis: e(f"{a} shows nobody: put characters or things on the place's stage or in put")
            for o in lst(cam.get("on")) or [None]:
                if o not in vis: e(f"{a}.cam.on='{o}' is not in this shot. Visible here: {pick(sorted(vis)) or '-'}")
            for o, v in [(o, {**s["places"][q["place"]].get("stage", {}).get(o, {}), **put.get(o, {})}) for o in vis]: saw |= shown(s, o, v)
            saw |= {q["place"], *q["place"].split("_"), s["places"][q["place"]].get("kind"), s["places"][q["place"]].get("weather")} | {t for m in q.get("marks", []) for f in ("text", "title", "icon", "bars") for t in said(m.get(f) or "")} | {(x.partition("@")[0] if isinstance(x, str) else x.get("name")) for x in q.get("fx", [])}
            if cam.get("move") not in (None, *MOVES): e(f"{a}.cam.move: {pick(MOVES)}, or leave it out")
            if isinstance(cam.get("part"), str) and cam["part"] not in ("head", "feet", "hands", "trunk"): e(f"{a}.cam.part: head, feet, hands or trunk")
            if not (isinstance(fw, int) and last < fw < max(1, n)): e(f"{a}.from_word={fw}: must rise from 0 and stay below {n}")
            last = fw if isinstance(fw, int) else last
            for k, v in put.items():
                b = f"{a}.put.{k}"
                if k not in things and not k.startswith("crowd"): e(f"{b} is not in cast, vehicles or objects"); continue
                st = s["places"][q["place"]].get("stage", {})
                if k not in st and not spot(v) and v.get("on") not in vis and not v.get("hidden"): e(f"{b} needs at [x, y] in metres (x right, y away from the camera), or on: '<name>' to ride something, or a position in places.{q['place']}.stage")
                if v.get("on") and v["on"] not in vis: e(f"{b}.on='{v['on']}' is not in this shot")
                for m, d in enumerate(beats(v)):
                    c = b + (f".do[{m}]" if isinstance(v.get("do"), list) else ""); x = d.get("act", "stand" if k in s["cast"] or k.startswith("crowd") else "still"); v.get("hidden") or x in acts(k) or e(f"{c}='{x}' is unknown for {k}. Choose: {pick(acts(k))}"); f = d.get("feel", v.get("feel", "calm")); f in V["feel"] or e(f"{c}.feel='{f}' is unknown. Choose: {pick(V['feel'])}")
                    if "word" in d: num(d["word"]) or e(f"{c}.word={d['word']}: a word number of this line, 0 to {n - 1}"); timed = True
                    for g in ("toward", "look"):
                        z = d.get(g, v.get(g))
                        if isinstance(z, str) and z not in DIRS and z not in things: e(f"{c}.{g}='{z}': use a name from this story or one of {pick(DIRS)}")
                    for p in held(d.get("hold", v.get("hold"))) + held(d.get("item")):
                        if p.get("kind") not in V["prop"]: e(f"{c}.hold='{p.get('kind')}' is unknown. Choose: {pick(V['prop'])}")
                        if p.get("look") and p["look"] not in V["look"]: e(f"{c}.hold.look='{p['look']}' is unknown. Choose: {pick(V['look'])}")
                    o = d.get("with")
                    if x in V["duo"] and k in s["cast"] and not o: e(f"{c}='{x}' needs somebody: \"with\": \"<name>\"")
                    if o and (o == k or o not in vis): e(f"{c}.with='{o}' is not in this shot, or is {k} itself")
                    if d.get("color") and not HEX.match(str(d["color"])): e(f"{c}.color must be a colour like #aa5533")
                    if (x == "move" or x in ("light", "dark") and d.get("part")) and k not in s["cast"]:
                        G = {p.get("group") for p in parts({**s.get("objects", {}), **s.get("vehicles", {})}.get(k, {}))} - {None}; d.get("part") in G or e(f"{c}: '{x}' needs \"part\": the name of a group in {k}. It has: {pick(sorted(G)) or 'none; give some parts a group and a move'}")
            for x in q.get("marks", []):
                x.get("kind") in V["mark"] or e(f"{a}.marks kind '{x.get('kind')}' is unknown. Choose: {pick(V['mark'])}"); "word" in x and (num(x["word"]) or e(f"{a}.marks.word={x['word']}: 0 to {n - 1}")); timed |= "word" in x
                if isinstance(x.get("on"), str) and x["on"] not in vis: e(f"{a}.marks.on='{x['on']}' is not in this shot")
                if x.get("kind") in ("label", "number", "stamp", "info", "news") and not 1 <= len(str(x.get("text", ""))) <= 26: e(f"{a}.marks: {x.get('kind')} needs a text of 1 to 26 characters")
            for x in q.get("fx", []):
                nm, on = (x.partition("@")[0], x.partition("@")[2]) if isinstance(x, str) else (x.get("name"), x.get("on")); nm in V["fx"] or e(f"{a}.fx '{nm}' is unknown. Choose: {pick(V['fx'])}"); on and on not in vis and e(f"{a}.fx on '{on}', which is not in this shot")
                if isinstance(x, dict) and "word" in x: num(x["word"]) or e(f"{a}.fx.word={x['word']}: 0 to {n - 1}"); timed = True
            for x in q.get("sfx", []): x.get("name") in SFX or e(f"{a}.sfx name '{x.get('name')}' is unknown. Choose: {pick(SFX)}"); num(x.get("word", fw)) or e(f"{a}.sfx.word must be a word number of this line (0 to {n - 1})")
            fr = q.get("frame"); fr = fr.get("kind") if isinstance(fr, dict) else fr; fr in (None, *V["frame"]) or e(f"{a}.frame: {pick(V['frame'])}, or leave it out")
        for a_, b_ in unseen(t, saw, s["lang"]): w(f"{at}: the voice says '{a_}' but nothing like it is in the picture. Show it ({pick(b_[:5])}), or let a mark or a label name it")
        if not timed and n > 5: w(f"{at}: nothing happens on a particular word. Give an action, a mark or a second shot a word number, so the picture follows the voice")
    [w(f"'{k}' is defined but never shown") for k in sorted(things - seen)]; est = nw / 3.05; lo, hi = LIMIT[fmt]; lo = 0 if s.get("joined") else lo      # the real length of a collection is known from its voices (join.py)
    if not lo <= est <= hi: e(f"about {est:.0f} s of speech ({nw} words). A {fmt} needs {lo} to {hi} s")
    if shots and not (.95 if fmt == "short" or s.get("joined") else 1.3) <= est / shots <= (3.4 if fmt == "short" else 5.5): e(f"{shots} shots in about {est:.0f} s. Aim for a new picture every 1.3 to 2.5 s (add shots with from_word)")
    if shots > 6 and hops / (shots - 1) > .62: e(f"the place changes at {hops} of {shots - 1} shot changes. Keep two or three shots in one place, so the camera can fly from one person to the next")
    [e(f"shots {i + 1} to {i + 3} use the same camera on the same subject ({cams[i][0]} on {cams[i][1]}). Vary distance or subject") for i in range(len(cams) - 2) if cams[i] == cams[i + 1] == cams[i + 2]]
    if len({c for c, _ in cams}) < min(6, shots): e("use at least 6 camera types across the video")
    idle = sum(1 for l in T if len(words(l.get("text", ""))) > 5 and not any(q.get("from_word") or any("word" in m for m in q.get("marks", [])) or any(isinstance(f, dict) and "word" in f for f in q.get("fx", [])) or any("word" in d for v in q.get("put", {}).values() for d in beats(v)) for q in l.get("shots", [])))
    if T and idle > len(T) * .35: e(f"{idle} of {len(T)} lines have nothing that happens on a word. Tie the pictures to the voice: an action with 'word', a mark, or a second shot with from_word")
    marks = sum(len(q.get("marks", [])) for l in T for q in l.get("shots", []))
    if marks < max(2, est / 12): e(f"only {marks} marks (arrow, circle, number, icon ...). Point at what the voice names: at least {max(2, int(est / 12) + 1)} in this video")


def shown(s, k, v):
    """Every word that says what a viewer sees of one person or thing in a shot."""
    o = {*k.lower().split("_")}; c = s["cast"].get(k, {}); t = {**s.get("vehicles", {}), **s.get("objects", {})}.get(k, {})
    if "person" in c: p = c["person"]; o |= {p.get("top"), p.get("hat"), "hat" if p.get("hat") else None}
    if "animal" in c: o.add(c["animal"].get("kind"))
    o |= {t.get("kind"), t.get("model")} | {x for p in parts(t) for x in (p.get("kind"), p.get("look"), p.get("group"), p.get("m"))} | {w for p in [t, *parts(t)] for f in ("text", "icon", "lines") for w in said(p.get(f) or "")}
    for d in beats(v): o.add(d.get("act")); o |= {x for p in held(d.get("hold", v.get("hold"))) + held(d.get("item")) for x in (p.get("kind"), p.get("look"), *said(p.get("text", "")), *said(p.get("icon", "")))}
    return {x for x in o if x}


def said(t):
    """Words of a text, and what its emoji show: an elephant emoji counts as 'elephant'."""
    t = str(t); return set(re.findall(r"\w+", t.lower())) | {w for c in t if ord(c) > 0x2100 for w in unicodedata.name(c, "").lower().split()}


NOUNS = {w: (R.split(), {*R.split(), *a.split()}) for L in (H / "nouns.txt").read_text(encoding="utf-8").splitlines() if "=" in L and L[0] != "#" for a, R in [L.split("=")] for w in a.split()}


NUM = r"(?:\d+|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|ratus|berapa|beberapa|setengah|per)"; HOURS = rf"\b{NUM}\s+jam\b|\bjam\s+{NUM}\b"      # "tiga jam" is a time, not a clock


def unseen(text, saw, lang="id"):
    """Things the voice names and the picture does not show: [(word, what would show it)]."""
    forms = lambda x: (x, re.sub(r"(nya|ku|mu|kah|lah|pun)$", "", x), *([x.rstrip("s")] if lang == "en" else []))
    T = re.sub(HOURS, " ", re.sub(r"[^\w\s-]", " ", text.lower())).split(); two = {i: "-".join(x) for i, x in enumerate(zip(T, T[1:])) if any(y in NOUNS for y in forms("-".join(x)))}; o = []
    for x in [two.get(i, x) for i, x in enumerate(T) if i - 1 not in two]:
        for y in forms(x):
            if y in NOUNS and not (lang == "en" and y == "ban"):
                if not saw & NOUNS[y][1] and y not in (a for a, _ in o): o.append((y, NOUNS[y][0]))
                break
    return o


def craft(s, e, w):
    """The shape shared by the reference stories."""
    T = s["lines"]; f = T[0]; fs = (f.get("shots") or [{}])[0]; cum = [sum(len(words(x["text"])) for x in T[:i]) for i in range(len(T))]
    if re.match(r"^(%s)\b" % ("pada tahun|di tahun|tahukah|did you|in \\d{4}|have you" if f.get("who") != "Narrator" else "kenapa|mengapa|apa|bagaimana|tahukah|pada tahun|di tahun|why|how|what|did you|in \\d{4}|have you"), f["text"].lower()): e("lines[0]: open on somebody doing something strange, not on a question of the narrator or a date")
    if fs.get("cam", {}).get("type") not in ("close", "medium", "reveal", "two", "low", "push", "crash", "dutch"): e("the first shot needs a readable face: use close, medium, reveal, two, low, crash, dutch or push")
    early = [q for l, c in zip(T, cum) if c < 42 for q in l.get("shots", [])]; mock = lambda d, v: d.get("feel", v.get("feel")) in ("mocking", "sarcastic", "angry", "surprised", "smug") or d.get("act") == "laugh"
    if not any(mock(d, v) for q in early for v in q.get("put", {}).values() for d in beats(v)): e("somebody must doubt or mock the main character in the first 12 seconds (feel: mocking, smug or sarcastic, or act: laugh)")
    if len({l["who"] for l in T}) < 2: e("give at least one character a spoken line: a doubter early and a pay-off late")
    if len({l["feel"] for l in T}) < 5: e("use at least 5 different 'feel' values, or the voice will sound flat")
    if re.match(r"^(jadi|nah jadi|itulah|so |that's why|and that|dan sejak|pelajaran|kesimpulan)", T[-1]["text"].lower()): e("the last line must be a punchline or a reversal, not a summary")
    things = {**s.get("vehicles", {}), **s.get("objects", {})}; own = [k for k, v in things.items() if sum(p.get("s") in ("label", "kit") for p in parts(v)) >= 2]; acts = [d.get("act") for l in T for q in l.get("shots", []) for v in q.get("put", {}).values() for d in beats(v)]; fun = [x for x in acts if x in V["gag"] or x in V["duo"]]
    if not own: e("nothing in this story was made for it. Invent at least one thing with 'build' (or 'add' on a ready one) and give it two or more parts of the kind 'label' or 'kit': a machine with a gauge, a tank with its name on it, an envelope, a board")
    elif len(own) < 2: w("only one thing was made for this story; the reference videos have three or more (a labelled tank, a poster, a gauge)")
    if not fun: e(f"no movement joke in the whole video. Use at least two: alone ({', '.join(V['gag'][:12])} ...) or with somebody ({', '.join(V['duo'])})")
    elif len(fun) < 3: w(f"only {len(fun)} movement joke(s): {', '.join(fun)}. Three to six make a Short livelier")
    if not s.get("setup_word"): e("setup_word: a word from the early mockery that returns in the last two lines")
    elif s["setup_word"].lower() not in " ".join(l["text"] for l in T[-2:]).lower(): e(f"setup_word '{s['setup_word']}' must come back in the last two lines (the early joke turns around)")
    slop = [x for x in SLOP if x in " ".join(l["text"] for l in T).lower()]; slop and e(f"worn-out phrases: {', '.join(slop)}. Say what happens instead")


def youtube(s, things, e, fmt):
    y = s["youtube"]; tt = y.get("titles", []); cap = 90
    if len(tt) < 3: e("youtube.titles: give 3 options; the first is used")
    [e(f"youtube.titles[{i}] has {len(t)} characters, {cap} at most") for i, t in enumerate(tt) if len(t) > cap]
    for k, n in (("description", 80), ("pinned_comment", 20)): len(y.get(k, "")) >= n or e(f"youtube.{k} is missing or shorter than {n} characters")
    len(y.get("tags", [])) >= 6 or e("youtube.tags: at least 6"); 2 <= len(y.get("hashtags", [])) <= 5 or e("youtube.hashtags: 2 to 5"); th = y.get("thumbnail", {}); (isinstance(th.get("line"), int) and 0 <= th["line"] < len(s["lines"])) or e("youtube.thumbnail.line: number of the line whose picture is used"); 1 <= len(words(th.get("text", ""))) <= 4 or e("youtube.thumbnail.text: 1 to 4 words")
    if "shot" in th:
        q = th["shot"]; c = q.get("cam", {}); (q.get("place") in s["places"] and c.get("type") in V["camera"] and lst(c.get("on")) and all(o in visible(s, q) for o in lst(c.get("on"))) and all(k in things for k in q.get("put", {}))) or e("youtube.thumbnail.shot needs place, cam {type, on} and put, like a shot in lines")


def remember(s, slug):
    if s.get("joined"): return
    d = used(); d["episodes"] = [h for h in d["episodes"] if h["slug"] != slug] + [dict(slug=slug, title=s["title"], sig=signatures(s), form=__import__("viral").form(s))]; USED.parent.mkdir(exist_ok=True); USED.write_text(json.dumps(d, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
