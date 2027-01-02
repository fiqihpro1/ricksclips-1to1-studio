"""Several finished Shorts become one long 16:9 video: the scenes are drawn again in the wide format, the recorded voices stay.

Compilations of own Shorts are one of the two kinds of long video that worked on the Indonesian channels measured on
2027-01-02. Nothing is repeated from another channel, and every part has been checked on its own already."""
import copy, json
from pathlib import Path
import numpy as np, soundfile as sf
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; GAP, SHORTEST = .45, 240          # seconds: silence between two stories, and the shortest collection


def renamed(s, p):
    """The same story with names of its own ("a_sopir"), so that two stories do not share people or places by accident."""
    s = copy.deepcopy(s); K = {*s.get("cast", {}), *s.get("vehicles", {}), *s.get("objects", {})}; n = lambda k: p + k if k in K else k + "_" + p[:-1] if isinstance(k, str) and k.startswith("crowd") else k; ref = lambda x: [ref(y) for y in x] if isinstance(x, list) else n(x) if isinstance(x, str) else x
    def act(d): return {k: ref(v) if k in ("with", "toward", "look", "on") else act(v) if k == "do" and isinstance(v, dict) else [act(y) if isinstance(y, dict) else y for y in v] if k == "do" and isinstance(v, list) else v for k, v in d.items()}
    def shot(q):
        q = {**q, "place": p + q["place"], "cam": {**q["cam"], **({"on": ref(q["cam"]["on"])} if "on" in q["cam"] else {})}, "put": {n(k): act(v) for k, v in q.get("put", {}).items()}}
        if q.get("marks"): q["marks"] = [{**m, **({"on": ref(m["on"])} if "on" in m else {})} for m in q["marks"]]
        if q.get("fx"): q["fx"] = [("@".join([f.partition("@")[0], n(f.partition("@")[2])]) if "@" in f else f) if isinstance(f, str) else {**f, **({"on": ref(f["on"])} if "on" in f else {})} for f in q["fx"]]
        return q
    for k in ("cast", "vehicles", "objects"): s[k] = {p + a: b for a, b in s.get(k, {}).items()}
    s["places"] = {p + k: {**v, "stage": {n(a): act(b) for a, b in v.get("stage", {}).items()}} for k, v in s["places"].items()}; s["lines"] = [{**l, "who": n(l["who"]), "shots": [shot(q) for q in l["shots"]]} for l in s["lines"]]; t = s["youtube"].get("thumbnail", {})
    if "shot" in t: t["shot"] = shot(t["shot"])
    return s


def joined(slugs, title=None):
    """(story, voice, words, rate) of one long film made of these episodes."""
    o = dict(title="", lang="", format="long", joined=list(slugs), setup_word="", research=dict(references=[], sources=[], angle="", invented=""), cast={}, vehicles={}, objects={}, places={}, lines=[], youtube={}); X, W, t, sr, ch, names, Y = [], [], 0., 24000, [], [], []
    for i, slug in enumerate(slugs):
        d = ROOT / "episodes" / slug; s = json.loads((d / "story.json").read_text(encoding="utf-8")); w = json.loads((d / "audio/words.json").read_text(encoding="utf-8")); x, rate = sf.read(d / "audio/voice.wav", dtype="float32")
        if i and rate != sr: raise ValueError(f"{slug}: its voice has {rate} samples per second, the others {sr}. Record it again: python studio.py voice {slug}")
        sr = rate
        if sum(len(l["text"].split()) for l in s["lines"]) != len(w): raise ValueError(f"{slug}: the recording does not fit the story any more. Run: python studio.py voice {slug}")
        if o["lang"] not in ("", s["lang"]): raise ValueError(f"{slug} is in another language than the first story")
        r = renamed(s, chr(97 + i) + "_"); ch.append(dict(title=s["youtube"]["titles"][0], line=len(o["lines"]))); names.append(s["youtube"]["titles"][0]); Y.append(r["youtube"]); q = r["lines"][0]["shots"][0]; on = q["cam"].get("on"); on = on[0] if isinstance(on, list) else on
        if on: q["marks"] = [*q.get("marks", []), dict(kind="label", text=f"{'CERITA' if s['lang'] == 'id' else 'STORY'} {i + 1} / {len(slugs)}", on=on)]
        for k in ("cast", "vehicles", "objects", "places"): o[k] |= r[k]
        for k in ("references", "sources"):
            for y in s["research"].get(k, []): (not y.get("url") or y["url"] not in {z.get("url") for z in o["research"][k]}) and o["research"][k].append(y)
        o["research"]["invented"] += (" " if i else "") + s["research"].get("invented", ""); o["lang"] = s["lang"]; o["setup_word"] = s["setup_word"]; o["lines"] += r["lines"]; W += [dict(w=y["w"], a=round(y["a"] + t, 3), b=round(y["b"] + t, 3)) for y in w]; x = np.concatenate([x, np.zeros(int(GAP * sr), np.float32)]); X.append(x); t += len(x) / sr
    idn = o["lang"] == "id"; n = len(slugs); o["title"] = title or f"{n} {'Cerita' if idn else 'Stories'}: {names[0]}"; y = Y[0]; o["research"]["angle"] = ("Kumpulan cerita dari kanal sendiri, digambar ulang untuk layar lebar: " if idn else "A collection of own stories, drawn again for the wide screen: ") + "; ".join(names)
    o["youtube"] = dict(titles=[o["title"], names[0], f"{names[-1]} (+{n - 1})"], description=("Isi video ini:\n" if idn else "In this video:\n") + "\n".join(f"{i}. {a}" for i, a in enumerate(names, 1)) + "\n\n" + "\n\n".join(z["description"] for z in Y), tags=list(dict.fromkeys(a for z in Y for a in z["tags"]))[:15], hashtags=[h for h in y["hashtags"] if h.lower() != "#shorts"][:3] + (["#CeritaAnimasi"] if idn else ["#AnimatedStories"]), pinned_comment=("Cerita nomor berapa yang paling bikin kamu salah tebak?" if idn else "Which story fooled you most?"), chapters=ch, thumbnail=y["thumbnail"])
    o["youtube"]["hashtags"] = list(dict.fromkeys(o["youtube"]["hashtags"])); return o, np.concatenate(X), W, sr


def write(slug, slugs, title=None):
    if len(slugs) < 3 or len(set(slugs)) < len(slugs): raise ValueError("give at least three different episodes")
    if slug in slugs: raise ValueError(f"'{slug}' is one of the episodes; the collection needs a name of its own")
    s, x, W, sr = joined(slugs, title)
    if len(x) / sr < SHORTEST: raise ValueError(f"together they last only {len(x) / sr / 60:.1f} minutes. A long video needs at least {SHORTEST // 60}, and the collections that worked last 8 to 22. Add more episodes")
    d = ROOT / "episodes" / slug; (d / "audio").mkdir(parents=True, exist_ok=True); (d / "story.json").write_text(json.dumps(s, indent=1, ensure_ascii=False) + "\n", encoding="utf-8"); sf.write(d / "audio/voice.wav", x, sr); (d / "audio/words.json").write_text(json.dumps(W, indent=1, ensure_ascii=False), encoding="utf-8"); (d / "audio/voice_info.json").write_text(json.dumps(dict(engine="joined", timing=["joined"], words_per_s=round(len(W) / W[-1]["b"], 2)), indent=1)); return s, len(x) / sr
