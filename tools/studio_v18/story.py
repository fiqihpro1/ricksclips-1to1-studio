"""Studio v18 - the story file: one JSON that says everything, and the checks that keep it honest, varied and watchable.
Errors are written so that any model can fix them: what is wrong, where, and what to write instead."""
import hashlib, json, re, sys
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
import recipes as R, wardrobe as WR, animals as AN
USED = ROOT / "plans/used_assets.json"
FEELS = ("calm", "curious", "excited", "tense", "fear", "angry", "sad", "proud", "mocking", "sarcastic", "surprised", "relieved", "whisper", "triumphant", "deadpan", "urgent")
DOES = ("stand", "talk", "laugh", "point", "panic", "think", "walk", "run", "cheer", "shrug", "sleep", "pull", "push", "carry", "sit", "sip", "write", "look", "fall", "drive", "fly", "swim", "eat", "jump", "shake", "tip", "sink", "rise", "grow", "spin", "still", "nod", "wave", "hide")
CAMS = ("close", "medium", "two", "wide", "reveal", "push", "low", "top", "follow", "orbit", "insert", "over")
HAIR, HATS, TOPS = ("messy", "spiky", "none", "bald_side") + WR.HAIR, ("", "hardhat") + WR.HATS, ("vest", "suit", "hoodie") + WR.TOPS
HEX = re.compile(r"^#[0-9a-fA-F]{6}$"); SHAPES = {"box": 3, "cyl": 2, "cone": 2, "ball": 3, "tube": 0, "wheel": 2, "torus": 2, "rock": 3, "roof": 3, "hull": 3, "sail": 3, "prop": 1}
SFX = ("splash", "crash", "thud", "bell", "whistle", "steam", "engine", "horn", "horse", "dog", "cat", "bird", "elephant", "crowd", "applause", "laugh", "boing", "pop", "creak", "wind", "rain", "fire", "coins", "door", "footsteps", "train", "glass", "metal", "wood", "swish", "explosion", "cow", "heartbeat", "gasp", "drumroll")
LIMIT = {"short": (28, 75), "long": (240, 1200)}


def words(t): return re.findall(r"[^\s]+", t)
def fp(o): return hashlib.sha1(json.dumps(o, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
def used(): return json.loads(USED.read_text(encoding="utf-8")) if USED.exists() else {"episodes": []}


def look_sig(c):                                  # what the eye remembers about a person: shape and colours, not exact hex
    q = lambda h: "".join("%x" % (int(h[i:i + 2], 16) // 52) for i in (1, 3, 5)) if h else "-"
    return "|".join([c.get("hair", ""), q(c.get("hair_color")), c.get("hat", ""), q(c.get("hat_color")), c.get("top", ""), q(c.get("top_color")), c.get("glasses", ""), c.get("beard", "")])


def signatures(s):
    """Everything a viewer could recognise from an earlier video."""
    o = {"person": {}, "animal": {}, "vehicle": {}, "object": {}, "place": {}}
    for k, c in s.get("cast", {}).items():
        if "person" in c: o["person"][k] = look_sig(c["person"])
        if "animal" in c: a = c["animal"]; o["animal"][k] = a.get("kind", "") + "|" + a.get("color", "") + "|" + a.get("pattern", "")
    for k, v in s.get("vehicles", {}).items(): o["vehicle"][k] = v.get("kind") or "build:" + fp(v.get("build"))
    for k, v in s.get("objects", {}).items(): o["object"][k] = v.get("kind") or "build:" + fp(v.get("build"))
    for k, v in s.get("places", {}).items(): o["place"][k] = v.get("kind", "") + "|" + v.get("time", "day")
    return o


def check(s, slug=""):
    E, Wn = [], []; e, w = E.append, Wn.append; fmt = s.get("format", "short")
    for k in ("title", "lang", "format", "research", "cast", "places", "lines", "youtube"):
        if k not in s: e(f"missing '{k}' at the top level")
    if E: return E, Wn
    # ---- research: original angle, real sources
    r = s["research"]; src = r.get("sources", [])
    if len({re.sub(r"^https?://(www\.)?", "", x.get("url", "")).split("/")[0] for x in src if x.get("url", "").startswith("http")}) < 2: e("research.sources needs at least 2 different websites that you opened and that confirm the facts (url, title, confirms)")
    for i, x in enumerate(src):
        if not x.get("confirms"): e(f"research.sources[{i}].confirms is empty: write the fact this page confirms")
    if len(r.get("references", [])) < 3: e("research.references needs at least 3 viral videos (url, views, why_it_works). Study the pattern; do not copy the topic")
    if len(r.get("angle", "")) < 40: e("research.angle: say in one or two sentences what is new here compared with the references")
    if not r.get("invented"): w("research.invented: list what you made up (dialogue, a composite person), or write 'nothing'")
    titles = [x.get("title", "").lower() for x in r.get("references", [])]; tk = lambda t: {q for q in re.findall(r"[a-zA-Z]{4,}", t.lower())}
    for t in titles:
        a, b = tk(s["title"]), tk(t)
        if a and b and len(a & b) / len(a | b) > .5: e(f"title is too close to a reference ('{t}'). Pick your own story")
    # ---- cast
    sig = signatures(s); hist = used()["episodes"]; hist = [h for h in hist if h["slug"] != slug]
    if not 2 <= len(s["cast"]) <= 9: e("cast: use 2 to 9 characters (people or animals)")
    for k, c in s["cast"].items():
        if "person" in c:
            p = c["person"]; [e(f"cast.{k}.person.{f}='{p.get(f)}' is unknown. Choose: {', '.join(map(repr, L))}") for f, L in (("hair", HAIR), ("top", TOPS)) if p.get(f) not in L]; p.get("hat", "") in HATS or e(f"cast.{k}.person.hat='{p.get('hat')}' is unknown. Choose: {', '.join(map(repr, HATS))}")
            [e(f"cast.{k}.person.{f} must be a colour like #aa5533") for f in ("hair_color", "top_color") if not HEX.match(p.get(f, ""))]; [e(f"cast.{k}.person.{f} must be a colour like #aa5533") for f in ("hat_color", "under_color", "accent", "skin", "boots") if f in p and not HEX.match(p[f])]
        elif "animal" in c: c["animal"].get("kind") in AN.KINDS or e(f"cast.{k}.animal.kind='{c['animal'].get('kind')}' is unknown. Choose: {', '.join(AN.KINDS)}"); HEX.match(c["animal"].get("color", "")) or e(f"cast.{k}.animal.color must be a colour like #aa5533")
        else: e(f"cast.{k} needs 'person' or 'animal'")
    L = list(sig["person"].items()); [e(f"cast.{a} and cast.{b} look the same: change hair, hat, top or colours") for i, (a, x) in enumerate(L) for b, y in L[i + 1:] if x == y]
    for kind, D in (("vehicles", R.VEHICLES), ("objects", R.OBJECTS)):
        for k, v in s.get(kind, {}).items():
            if "build" in v:
                for i, p in enumerate(v["build"]):
                    n = SHAPES.get(p.get("s"))
                    if n is None: e(f"{kind}.{k}.build[{i}].s='{p.get('s')}' is unknown. Choose: {', '.join(SHAPES)}")
                    elif p["s"] == "tube" and len(p.get("pts", [])) < 2: e(f"{kind}.{k}.build[{i}]: a tube needs pts (2 or more [x,y,z]) and r")
                    elif p["s"] != "tube" and (len(p.get("size", [])) < n or len(p.get("at", [])) != 3): e(f"{kind}.{k}.build[{i}]: '{p['s']}' needs size with {n} numbers and at [x,y,z]")
                len(v["build"]) >= 4 or e(f"{kind}.{k}.build: use at least 4 parts, or it will look like a plain block")
            elif v.get("kind") not in D: e(f"{kind}.{k}.kind='{v.get('kind')}' is unknown. Choose: {', '.join(D)}; or describe it yourself with 'build'")
            [e(f"{kind}.{k}.{f} must be a colour like #aa5533") for f in ("body", "trim") if f in v and not HEX.match(v[f])]
    for k, v in s["places"].items():
        v.get("kind") in R.PLACES or e(f"places.{k}.kind='{v.get('kind')}' is unknown. Choose: {', '.join(R.PLACES)}"); v.get("time", "day") in ("day", "dusk", "night") or e(f"places.{k}.time must be day, dusk or night")
    if len(s["places"]) < (2 if fmt == "short" else 4): e("places: use at least 2 different places (4 for a long video)")
    # ---- never the same thing twice
    for kind, D in sig.items():
        for k, x in D.items():
            for h in hist:
                if x in h["sig"].get(kind, {}).values():
                    if kind in ("person", "animal"): e(f"{kind} '{k}' already appeared in '{h['slug']}'. Change shape and colours")
                    elif kind in ("vehicle", "place") and h in hist[-12:]: e(f"{kind} '{k}' ({x}) was used in '{h['slug']}'. Pick another kind{' or another time of day' if kind == 'place' else ', or design one with build'}")
                    elif kind == "object" and h in hist[-4:]: w(f"object '{k}' ({x}) was used recently in '{h['slug']}'")
                    break
    # ---- lines and shots
    who = set(s["cast"]) | {"Narrator"}; things = set(s["cast"]) | set(s.get("vehicles", {})) | set(s.get("objects", {})); T = s["lines"]; seen = set(); cams = []; shots = 0; nw = 0
    for i, l in enumerate(T):
        t = l.get("text", ""); n = len(words(t)); nw += n; at = f"lines[{i}]"
        l.get("who") in who or e(f"{at}.who='{l.get('who')}' is not Narrator or a cast name"); l.get("feel") in FEELS or e(f"{at}.feel='{l.get('feel')}' is unknown. Choose: {', '.join(FEELS)}")
        if n > 20: e(f"{at} has {n} words. Split it: 20 at most, 8 to 16 is best")
        if n < 2: e(f"{at}.text is empty or too short")
        if not l.get("shots"): e(f"{at} has no shots: every line needs something to see")
        last = -1
        for j, q in enumerate(l.get("shots", [])):
            a = f"{at}.shots[{j}]"; shots += 1; cam = q.get("cam", {}); q.get("place") in s["places"] or e(f"{a}.place='{q.get('place')}' is not in places"); cam.get("type") in CAMS or e(f"{a}.cam.type='{cam.get('type')}' is unknown. Choose: {', '.join(CAMS)}"); cams.append((cam.get("type"), str(cam.get("on"))))
            on = cam.get("on"); on = on if isinstance(on, list) else [on]; put = q.get("put", {})
            if not put: e(f"{a}.put is empty: place at least one character or thing")
            [e(f"{a}.cam.on='{o}' is not placed in this shot (put: {', '.join(put) or '-'})") for o in on if o not in put]
            for k, v in put.items():
                if k not in things: e(f"{a}.put.{k} is not in cast, vehicles or objects"); continue
                seen.add(k); v.get("do", "stand") in DOES or e(f"{a}.put.{k}.do='{v.get('do')}' is unknown. Choose: {', '.join(DOES)}"); v.get("feel", "calm") in FEELS or e(f"{a}.put.{k}.feel='{v.get('feel')}' is unknown"); (isinstance(v.get("at"), list) and len(v["at"]) in (2, 3)) or v.get("on") in put or e(f"{a}.put.{k} needs at [x, y] in metres (x right, y away from camera), or on: '<name>' to ride something in this shot")
            fw = q.get("from_word", 0); (isinstance(fw, int) and last < fw < max(1, n)) or e(f"{a}.from_word={fw}: must rise from 0 and stay below {n}"); last = fw
            for x in q.get("sfx", []): x.get("name") in SFX or e(f"{a}.sfx name '{x.get('name')}' is unknown. Choose: {', '.join(SFX)}"); 0 <= x.get("word", fw) < n or e(f"{a}.sfx.word must be a word number of this line (0 to {n - 1})")
    [w(f"'{k}' is defined but never shown") for k in things - seen]
    est = nw / 3.05; lo, hi = LIMIT[fmt]
    if not lo <= est <= hi: e(f"about {est:.0f} s of speech ({nw} words). A {fmt} needs {lo} to {hi} s")
    if shots and not (1.1 if fmt == 'short' else 1.5) <= est / shots <= (4.2 if fmt == "short" else 7): e(f"{shots} shots in about {est:.0f} s. Aim for a new picture every 2 to 3.5 s")
    [e(f"shots {i + 1} to {i + 3} use the same camera on the same subject ({cams[i][0]} on {cams[i][1]}). Vary distance or subject") for i in range(len(cams) - 2) if cams[i] == cams[i + 1] == cams[i + 2]]
    if len({c for c, _ in cams}) < min(5, shots): e("use at least 5 camera types across the video")
    # ---- craft: the shape shared by the reference stories
    if T:
        f = T[0]; fs = (f.get("shots") or [{}])[0]
        if re.match(r"^(kenapa|mengapa|apa|bagaimana|tahukah|pada tahun|di tahun|why|how|what|did you|in \d{4}|have you)\b", f["text"].lower()): e("lines[0]: open on somebody doing something strange, not on a question or a date")
        if f.get("who") != "Narrator": w("lines[0] is usually the narrator")
        if fs.get("cam", {}).get("type") not in ("close", "medium", "reveal", "two", "low", "push"): e("the first shot needs a readable face: use close, medium, reveal, two, low or push")
        early = [l for l, q in zip(T, [sum(len(words(x["text"])) for x in T[:i]) for i in range(len(T))]) if q < 42]
        if not any(v.get("feel") in ("mocking", "sarcastic", "angry", "surprised") or v.get("do") == "laugh" for l in early for q in l.get("shots", []) for v in q.get("put", {}).values()): e("somebody must doubt or mock the main character in the first 12 seconds (feel: mocking or sarcastic, or do: laugh)")
        if len({l["who"] for l in T}) < 2: e("give at least one character a spoken line: a doubter early and a pay-off late")
        if len({l["feel"] for l in T}) < 5: e("use at least 5 different 'feel' values, or the voice will sound flat")
        if re.match(r"^(jadi|nah jadi|itulah|so |that's why|and that|dan sejak|pelajaran|kesimpulan)", T[-1]["text"].lower()): e("the last line must be a punchline or a reversal, not a summary")
        if s.get("setup_word") and s["setup_word"].lower() not in " ".join(l["text"] for l in T[-2:]).lower(): e(f"setup_word '{s['setup_word']}' must come back in the last two lines (the early joke turns around)")
        if not s.get("setup_word"): e("setup_word: a word from the early mockery that returns in the last two lines")
        slop = [x for x in ("di era modern", "tahukah kamu", "menakjubkan", "luar biasa sekali", "siapa sangka", "fakta menarik", "jangan lupa like", "simak terus", "mari kita", "in today's world", "you won't believe", "mind-blowing", "let's dive", "little did", "game-changer", "a testament to") if x in " ".join(l["text"] for l in T).lower()]
        if slop: e(f"worn-out phrases: {', '.join(slop)}. Say what happens instead")
    # ---- youtube
    y = s["youtube"]; tt = y.get("titles", []); cap = 60 if fmt == "short" else 70
    if len(tt) < 3: e("youtube.titles: give 3 options; the first is used")
    [e(f"youtube.titles[{i}] has {len(t)} characters, {cap} at most") for i, t in enumerate(tt) if len(t) > cap]
    for k, n in (("description", 80), ("pinned_comment", 20)): len(y.get(k, "")) >= n or e(f"youtube.{k} is missing or shorter than {n} characters")
    len(y.get("tags", [])) >= 6 or e("youtube.tags: at least 6"); 2 <= len(y.get("hashtags", [])) <= 5 or e("youtube.hashtags: 2 to 5")
    th = y.get("thumbnail", {}); (isinstance(th.get("line"), int) and 0 <= th["line"] < len(T)) or e("youtube.thumbnail.line: number of the line whose picture is used"); 1 <= len(words(th.get("text", ""))) <= 4 or e("youtube.thumbnail.text: 1 to 4 words")
    if "shot" in th:
        q = th["shot"]; c = q.get("cam", {}); on = c.get("on"); on = on if isinstance(on, list) else [on]
        q.get("place") in s["places"] and c.get("type") in CAMS and q.get("put") and all(o in q["put"] for o in on) and all(k in things for k in q["put"]) or e("youtube.thumbnail.shot needs place, cam {type, on} and put, like a shot in lines")
    return E, Wn


def remember(s, slug):
    d = used(); d["episodes"] = [h for h in d["episodes"] if h["slug"] != slug] + [dict(slug=slug, title=s["title"], sig=signatures(s))]; USED.parent.mkdir(exist_ok=True); USED.write_text(json.dumps(d, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
