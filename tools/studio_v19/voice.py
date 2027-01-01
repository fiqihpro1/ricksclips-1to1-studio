#!/usr/bin/env python3
"""voice.py <slug> [--engine gemini|edge] [--narrator Puck] : story.json -> audio/voice.wav + audio/words.json

Every line is acted from its own 'feel'. Lines by one speaker are spoken together so that the voice and the flow stay the
same: everything one person says is one request to the newest Gemini voices (a free key allows only a few requests a day).
Each take is measured; a flat one is asked for again with a stronger direction, and the liveliest take is kept."""
import argparse, asyncio, base64, difflib, hashlib, io, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path
import numpy as np, soundfile as sf
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(ROOT / "tools")]
import story as ST, voice_gate as VG
SR = 24000
MODELS = [m for m in os.environ.get("STUDIO_TTS_MODEL", "").split(",") if m] + ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"]      # one text that says how and what
NEW = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]                # a style of its own for every sentence
STYLE = dict(calm="warm and relaxed", curious="curious, leaning in", excited="excited", tense="tense, hushed, then rising", fear="panicking, shouting, voice cracking high and low", angry="furious, exploding", sad="deflated and sad", proud="proud, chest out", mocking="mocking, holding back a laugh", sarcastic="sarcastic, dry, then a sly leap", surprised="astonished", relieved="relieved, smiling", whisper="whispering a secret", triumphant="triumphant", deadpan="deadpan", urgent="urgent, rushed")
MEN = ("Orus", "Fenrir", "Enceladus", "Algieba", "Umbriel", "Rasalgethi", "Achird", "Iapetus", "Sadaltager", "Zubenelgenubi"); WOMEN = ("Kore", "Aoede", "Leda", "Zephyr", "Callirrhoe", "Despina", "Laomedeia", "Gacrux", "Sulafat", "Autonoe"); KIDS = ("Leda", "Zephyr", "Laomedeia"); OLD = ("Algenib", "Charon", "Schedar"); VOICES = {*MEN, *WOMEN, *OLD, "Puck", "Alnilam", "Sadachbia", "Achernar", "Erinome", "Vindemiatrix", "Pulcherrima"}
ID = dict(calm="santai dan hangat, nada turun di akhir", curious="penasaran, nada melengkung naik di kata kuncinya", excited="bersemangat, suara terangkat tinggi, kata kerja dihentak", tense="menegang, suara merendah lalu naik pelan", fear="gemetar ketakutan, napas pendek, nada tinggi", angry="marah meledak, kata utama dihantam", sad="lesu, nada jatuh, sedikit serak", proud="bangga membusungkan dada, tempo mantap", mocking="mengejek sambil menahan tawa, nada naik-turun mengayun", sarcastic="sinis datar di awal lalu nada melonjak di kata sindiran", surprised="terkejut, nada melompat tinggi di awal", relieved="lega, embusan napas lalu senyum", whisper="berbisik dekat telinga, sangat pelan dan rahasia", triumphant="kemenangan, suara penuh, nada menanjak sampai puncak", deadpan="datar kering dengan jeda kecil sebelum kata lucu", urgent="terburu-buru, kata-kata berkejaran")
EN = dict(calm="warm and easy, falling at the end", curious="curious, pitch curling up on the key word", excited="excited, voice lifted high, verbs punched", tense="tightening, voice drops low then creeps up", fear="trembling, short breath, high pitch", angry="exploding, the main word slammed", sad="deflated, pitch falling, slightly hoarse", proud="chest out, steady pace", mocking="mocking while holding back a laugh, sing-song swings", sarcastic="dry at first, then pitch leaps on the jab", surprised="startled, pitch jumps at the start", relieved="relieved, a breath and then a smile", whisper="whispering close to the ear, very quiet and secret", triumphant="victorious, full voice, pitch climbing to a peak", deadpan="bone dry, tiny pause before the funny word", urgent="rushed, words chasing each other")
EDGE = dict(calm=(0, -4, 0), curious=(6, 14, 0), excited=(16, 26, 14), tense=(4, -14, -6), fear=(18, 34, 0), angry=(12, 10, 24), sad=(-10, -20, -10), proud=(2, 6, 10), mocking=(8, 24, 8), sarcastic=(2, 10, 0), surprised=(14, 38, 12), relieved=(-4, -6, -4), whisper=(-4, -16, -36), triumphant=(8, 28, 20), deadpan=(0, -12, 0), urgent=(24, 16, 10))


def runs(s):
    o = []
    for i, l in enumerate(s["lines"]):
        if o and o[-1]["who"] == l["who"] and len(o[-1]["ids"]) < 3 and sum(len(ST.words(s["lines"][j]["text"])) for j in o[-1]["ids"]) < 34: o[-1]["ids"].append(i)
        else: o.append(dict(who=l["who"], ids=[i]))
    return o


def sort_of(c):
    """(name of a Gemini voice or None, who it is) from cast.<name>.voice: "Algenib", "old man, gruff" or "Algenib, old man, gruff"."""
    a, _, b = str(c.get("voice") or "").partition(","); return (a.strip(), b.strip()) if a.strip() in VOICES else (None, str(c.get("voice") or ""))


def voice_for(s, who, narrator):
    """Everybody in a film has a voice of their own."""
    if who == "Narrator": return narrator
    used = {narrator, *(sort_of(c)[0] for c in s["cast"].values())}; v = narrator
    for w in dict.fromkeys(l["who"] for l in s["lines"] if l["who"] != "Narrator"):
        c = s["cast"][w]; p = c.get("person", {}); name, k = sort_of(c); k = str(k or ("child" if p.get("size", 1) < .8 else "woman" if p.get("top") == "dress" or p.get("hair") in ("bob", "long", "bun", "ponytail", "pigtails") else "man")); low = k.lower()
        pool = KIDS if re.search(r"child|boy|girl|anak|bocah", low) else WOMEN if re.search(r"woman|female|perempuan|wanita|ibu", low) else OLD if re.search(r"\bold|tua|kakek", low) else MEN; n = int(hashlib.sha1((s.get("slug", "") + w).encode()).hexdigest(), 16)
        rest = [x for x in pool if x != narrator]; v = name or next((x for q in range(len(rest)) for x in (rest[(n + q) % len(rest)],) if x not in used), rest[n % len(rest)]); used.add(v)
        if w == who: return v
    return v


def prompt(s, r, push):
    L = s["lines"]; D = ID if s["lang"] == "id" else EN; who = r["who"]; idn = s["lang"] == "id"; d = "\n".join(f"{n + 1}. {D[L[i]['feel']]}" for n, i in enumerate(r["ids"])); t = "".join(("\n\n" if i in r.get("after", ()) else " " * bool(n)) + L[i]["text"] for n, i in enumerate(r["ids"])); age = sort_of(s["cast"].get(who, {}))[1]
    if idn: head = ("Kamu pendongeng video pendek yang jenaka dan hidup, seperti bercerita ke teman dekat. Tempo cepat tapi jelas." if who == "Narrator" else f"Kamu memerankan tokoh kartun '{who}' {('(' + age + ') ') if age else ''}dalam komedi. Mainkan, jangan membaca.") + " Ayunan nada lebar: kata penting melonjak naik, akhir kalimat jatuh. Jangan datar, jangan seperti pembaca berita."; more = " LEBIH EKSTREM: nada tertinggi dan terendah harus sangat jauh, keras dan pelan sangat kontras." * push; return f"{head}{more}\nRasa tiap kalimat, berurutan:\n{d}\n\nUcapkan hanya teks ini dalam bahasa Indonesia:\n{t}"
    head = ("You are a playful short-video storyteller talking to a close friend. Fast but clear." if who == "Narrator" else f"You play the cartoon character '{who}' {('(' + age + ') ') if age else ''}in a comedy. Act, do not read.") + " Wide pitch swings: key words leap up, sentence ends fall. Never flat, never like a newsreader."; more = " MORE EXTREME: the highest and lowest notes must be far apart, loud and soft in strong contrast." * push; return f"{head}{more}\nFeeling of each sentence, in order:\n{d}\n\nSay only this text in English:\n{t}"


SPENT = set()                                                              # models whose free requests for today are used up
def refused(m, e):
    """What to do after an error: seconds to wait before the same model is asked again, or None to go on without it."""
    t = str(e); w = re.search(r"retry in ([\d.]+)s", t)
    if "PerDay" in t or "per day" in t or "429" in t and not w: SPENT.add(m); return None
    return min(65., float(w.group(1)) + 1) if w else 6. if any(q in t.lower() for q in ("429", "500", "502", "503", "504", "unavailable", "internal", "overloaded", "timed out", "timeout", "connection")) else None


def ask(m, P, voice, key):
    """One request for speech. Asked directly, because Google's own library waits for hours without a word when the day's requests are used up."""
    b = json.dumps(dict(model=m, input=[dict(type="user_input", content=P)], response_format=dict(type="audio"), generation_config=dict(speech_config=[dict(voice=voice)]))).encode(); q = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions", b, {"Content-Type": "application/json", "x-goog-api-key": key}); found = []
    try:
        with urllib.request.urlopen(q, timeout=150) as r: j = json.load(r)
    except urllib.error.HTTPError as e: raise RuntimeError(f"{e.code} {e.read().decode(errors='replace')[:600]}") from None
    def walk(o):
        if isinstance(o, dict): isinstance(o.get("data"), str) and "audio" in str(o.get("mime_type", o.get("type", ""))) and found.append(o["data"]); [walk(v) for v in o.values()]
        elif isinstance(o, list): [walk(v) for v in o]
    walk(j)
    if not found: raise RuntimeError("500 the answer holds no sound")
    x, sr = sf.read(io.BytesIO(base64.b64decode(found[-1])), dtype="float32"); x = x if x.ndim == 1 else x.mean(1); return x if sr == SR else np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x).astype(np.float32)


def newest(s, who, R, voice, key, push):
    """Everything one person says in the film, in one request: [audio of each run] or None when no new model can do it."""
    role = "animated storyteller" if who == "Narrator" else "cartoon character in a comedy" + (", " + sort_of(s["cast"][who])[1] if sort_of(s["cast"][who])[1].lower() not in ("", "man", "woman", "child") else ""); more = ("", ", big pitch swings", ", very dramatic, from deep to high")[push]; P = []
    for n, r in enumerate(R):
        for k, i in enumerate(r["ids"]): l = s["lines"][i]; P.append(dict(type="text", text=l["text"] + (" <long pause>" if k + 1 == len(r["ids"]) and n + 1 < len(R) else ""), annotations=[dict(type="speech_metadata", style=f"{role}, {STYLE[l['feel']]}, fast{more}")]))
    for m in NEW:
        for k in range(3):
            if m in SPENT: break
            try: return parts(ask(m, P, voice, key), [" ".join(s["lines"][i]["text"] for i in r["ids"]) for r in R], s["lang"])
            except ValueError as e: print(f"  {who}: {e}; asked again", flush=True)
            except Exception as e:
                w = refused(m, e)
                if w is None: print(f"  {m} cannot be used now: {str(e)[:110]}", flush=True); break
                time.sleep(w)
    return older(s, who, R, voice, key, push) if len(R) > 1 else None


def older(s, who, R, voice, key, push):
    """The same from the older voices: one text with an empty line between its parts. A dialogue would otherwise need a request for every turn."""
    P = prompt(s, dict(who=who, ids=[i for r in R for i in r["ids"]], after={r["ids"][0] for r in R[1:]}), push); P = P.replace("\nRasa tiap kalimat", " Bicara cepat, seperti orang sungguhan yang sedang bertengkar.\nRasa tiap kalimat", 1).replace("\nFeeling of each", " Speak fast, like a real person in the middle of a quarrel.\nFeeling of each", 1) if who != "Narrator" else P
    for _ in range(2):
        try: return parts(gemini(P, voice, key), [" ".join(s["lines"][i]["text"] for i in r["ids"]) for r in R], s["lang"])
        except ValueError as e: print(f"  {who}: {e}; asked again", flush=True)
    return None


UNIT = dict(nol=0, satu=1, dua=2, tiga=3, empat=4, lima=5, enam=6, tujuh=7, delapan=8, sembilan=9, sepuluh=10, sebelas=11, seratus=100, **dict(zip("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(), range(20))), **dict(zip("twenty thirty forty fifty sixty seventy eighty ninety".split(), range(20, 100, 10))))
TIMES = dict(belas=(1, 10), puluh=(10, 0), ratus=(100, 0), hundred=(100, 0)); BIG = dict(seribu=1000, ribu=1000, thousand=1000, juta=10 ** 6, million=10 ** 6)
def numbers(words):
    """All numbers of a text in order, written as words or as digits: "dua puluh dua" and "22" are the same."""
    o = []; total = cur = last = 0; on = False
    for w in [*words, ""]:
        k = re.sub(r"[^\w]", "", w.lower()).removesuffix("nya")
        if k.isdigit(): on and o.append(total + cur + last); o.append(int(k)); total = cur = last = 0; on = False
        elif k in UNIT: cur += last; last = UNIT[k]; on = True
        elif k in TIMES and on: m, a = TIMES[k]; cur += last * m + a; last = 0
        elif k in BIG and (on or k == "seribu"): total += max(1, cur + last) * BIG[k]; cur = last = 0; on = True
        elif on and k != "and": o.append(total + cur + last); total = cur = last = 0; on = False
    return o


def parts(x, T, lang):
    """Cuts a long take in the pauses between its parts. The recognised words say where these are, and whether every word was spoken."""
    y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); text = " ".join(T); r = hear(y, lang, None); a, same = match(r, text); W = [ST.words(t) for t in T]; A, B = numbers(ST.words(text)), numbers([q["w"] for q in r]); miss = [A[k] for t, i, j, _, _ in difflib.SequenceMatcher(None, A, B, False).get_opcodes() if t in ("delete", "replace") for k in range(i, j) if A[k] > 1]
    if same < .72: raise ValueError(f"the take does not say the text exactly (match {same:.2f})")
    if miss: raise ValueError(f"the take says another number than {', '.join(map(str, miss))} (heard: {', '.join(map(str, B))})")
    cut = [0]; i = 0
    for w in W[:-1]:
        i += len(w); lo, hi = max(0., a[i - 1]["b"] - .12), min(len(x) / SR, a[i]["a"] + .12); h = int(.02 * SR); F = [(float((x[j:j + h] ** 2).mean()), j) for j in range(int(lo * SR), max(int(lo * SR) + 1, int(hi * SR) - h), h // 2)]; e = min(F)[0] * 4 + 1e-7; Q = [j for v, j in F if v <= e]; cut.append(Q[len(Q) // 2] + h // 2)
    return [x[p:q] for p, q in zip(cut, [*cut[1:], len(x)])]


def gemini(text, voice, key):
    from google import genai; from google.genai import types
    c = genai.Client(api_key=key, http_options=types.HttpOptions(api_version="v1beta")); cfg = types.GenerateContentConfig(response_modalities=["AUDIO"], speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)))); err = None
    for k in range(5):
        wait = []
        for m in [m for m in MODELS if m not in SPENT]:
            try:
                r = c.models.generate_content(model=m, contents=text, config=cfg); b = b"".join(p.inline_data.data for p in r.candidates[0].content.parts if getattr(p, "inline_data", None))
                if b: return np.frombuffer(b, np.int16).astype(np.float32) / 32768
                wait.append(3.)
            except Exception as e: err = e; w = refused(m, e); w is not None and wait.append(w)
        if not wait: break
        time.sleep(min(wait))
    raise SystemExit("Gemini cannot record now: " + ("the free requests of today are used up for every voice model. They come back at midnight Pacific time (14:00 or 15:00 in Jakarta). Finished takes are kept: run the same command again then, or use --engine edge." if len(SPENT) >= len(MODELS) else str(err)[:300]))


def edge(s, r, d):
    """Free voice: every sentence gets its own speed, pitch and volume. The service drops connections now and then, so
    each finished sentence is kept and only missing ones are asked for again."""
    import edge_tts; from concurrent.futures import ThreadPoolExecutor; n = r["who"] == "Narrator"; en = s["lang"] == "en"; low = ST.fp(r["who"])[0] < "8"; v = ("en-US-AndrewNeural" if n else "en-US-GuyNeural" if low else "en-US-JennyNeural") if en else ("id-ID-ArdiNeural" if n or low else "id-ID-GadisNeural")
    def say(i):
        l = s["lines"][i]; ra, pi, vo = EDGE[l["feel"]]; k = dict(rate=f"{ra + 8:+d}%", pitch=f"{pi + (0 if n else 18):+d}Hz", volume=f"{vo:+d}%"); f = d / f"_edge_{ST.fp([v, l['text'], k])}.mp3"; why = None
        for t in range(6):
            if f.exists() and f.stat().st_size > 1500: return load(f)
            try: asyncio.run(asyncio.wait_for(edge_tts.Communicate(l["text"], v, **k).save(str(f)), 15))
            except Exception as e: why = type(e).__name__; f.unlink(missing_ok=True); time.sleep(1 + 2 * t)
        raise SystemExit(f"The free voice service did not answer ({why}). Finished sentences are kept: run the same command again in a few minutes, or add GEMINI_API_KEY to .env")
    with ThreadPoolExecutor(3) as ex: A = list(ex.map(say, r["ids"]))
    return np.concatenate([q for x in A for q in (x, np.zeros(int(.06 * SR), np.float32))])


def load(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()


def tighten(x, keep=.13, long_=.20):
    """Shorten silences; the references leave almost none."""
    h = int(.01 * SR); e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); th = np.percentile(e, 95) * .035; q = e < th; out = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        seg = x[i * h:j * h]
        if q[i]:
            m = 0 if i == 0 or j == len(q) else int((long_ if (j - i) * .01 > .5 else keep) * SR); seg = np.concatenate([seg[:m // 2], seg[len(seg) - m + m // 2:]]) if len(seg) > m else seg
        out.append(seg); i = j
    return np.concatenate(out) if out else x


def alive(x):
    """Pitch range in semitones. One or two words (under .75 s) have no room for a full melody: 5 semitones are lively there."""
    y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); g = VG.measure(y)["range80"]; return g if len(y) > 12000 else g * 2.3


_EAR = {}
def hear(y, lang, hint):
    if "m" not in _EAR:
        sys.path.insert(0, str(ROOT / "audio")); import voice_prep as VP; VP._register_win_cuda_dlls(); from faster_whisper import WhisperModel; name = os.environ.get("STUDIO_WHISPER", "base.en" if lang == "en" else "small")
        try: _EAR["m"] = WhisperModel(name, device="cuda", compute_type="float16"); list(_EAR["m"].transcribe(np.zeros(16000, np.float32), language=lang)[0])
        except Exception: _EAR["m"] = WhisperModel(name, device="cpu", compute_type="int8")
    return [dict(w=w.word.strip(), a=w.start, b=w.end) for q in _EAR["m"].transcribe(y, word_timestamps=True, initial_prompt=hint, condition_on_previous_text=False, language=lang)[0] for w in q.words]


def match(r, text):
    """Times of every word of the text from recognised words, which may be spelled in another way ("22", "perangko"): letters
    are matched, and what does not match is spread between its neighbours. Also how good the match is, 0 to 1."""
    low = lambda w: re.sub(r"\W", "", w.lower()); W = ST.words(text); A = "".join(map(low, W)); B, E = "", []
    for q in r: n = low(q["w"]); B += n; E += [(q["a"] + (q["b"] - q["a"]) * k / len(n), q["a"] + (q["b"] - q["a"]) * (k + 1) / len(n)) for k in range(len(n))]
    if not A or not B: return [], 0.
    K = [None] * len(A); same = 0
    for tag, i, j, c, d in difflib.SequenceMatcher(None, A, B, False).get_opcodes():
        same += (j - i) * (tag == "equal")
        if tag in ("equal", "replace"): at = lambda u: np.interp(u, np.arange(d - c + 1), [E[c][0]] + [E[q][1] for q in range(c, d)]); K[i:j] = [(float(at((n - i) * (d - c) / (j - i))), float(at((n + 1 - i) * (d - c) / (j - i)))) for n in range(i, j)]
    n = 0
    while n < len(A):                                                      # letters nobody heard: between the last and the next one heard
        if K[n]: n += 1; continue
        m = n
        while m < len(A) and not K[m]: m += 1
        a = K[n - 1][1] if n else max(0., K[m][0] - .07 * m); b = K[m][0] if m < len(A) else a + .07 * (m - n); b = max(a, b); K[n:m] = [(a + (b - a) * k / (m - n), a + (b - a) * (k + 1) / (m - n)) for k in range(m - n)]; n = m
    o = []; p = 0
    for w in W: k = len(low(w)); o.append(dict(w=w, a=K[min(p, len(K) - 1)][0], b=K[max(0, p + k - 1)][1] if k else K[min(p, len(K) - 1)][0])); p += k
    rush = sum(len(low(q["w"])) > 3 and q["b"] - q["a"] < len(low(q["w"])) * .022 for q in o) / len(o); return o, same / max(len(A), len(B)) - rush      # nobody speaks 45 letters a second


def snap(W, x):
    """Puts the border between two words into the silence between them, where there is one: a word starts when it is heard."""
    h = SR // 100; e = np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)); q = e < max(np.percentile(e, 95) * .045, 1e-4)
    for p, n in zip(W, W[1:]):
        lo, hi = int((p["a"] + (p["b"] - p["a"]) * .5) * 100), int((n["b"] - (n["b"] - n["a"]) * .12) * 100); best = (0, 0); i = lo
        while i < min(hi, len(q)):
            j = i
            while j < min(hi, len(q)) and q[j]: j += 1
            if j - i > best[1] - best[0]: best = (i, j)
            i = j + 1
        if best[1] - best[0] >= 7 and best[0] > lo and best[1] < hi: p["b"], n["a"] = best[0] / 100, best[1] / 100
    return W


def words_of(x, text, lang, prompt_=None):
    """Times from the recogniser, with and without the text as a hint (with it, it sometimes leaves out whole sentences); the better
    match counts. Otherwise spread by spoken length inside this run (never off by more than the run)."""
    W = ST.words(text); dur = len(x) / SR; y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); best = ([], 0.); why = ""
    try:
        for hint in (None, text):
            o = match(hear(y, lang, hint), text)
            if o[1] > best[1]: best = o
            if best[1] > .9: break
    except Exception as e: why = f"{type(e).__name__}: {str(e)[:90]}"
    if best[1] >= .6: return snap(best[0], x), "whisper"
    n = np.array([len(re.sub(r"\W", "", w)) + 1.6 + (2.2 if re.search(r"[.,!?:;]$", w) else 0) for w in W]); t = np.concatenate([[0], np.cumsum(n)]) / n.sum() * dur; return [dict(w=w, a=float(a), b=float(a + (b - a) * .9)) for w, a, b in zip(W, t, t[1:])], "estimated (" + (why or f"match {best[1]:.2f}") + ")"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--engine", default="auto", choices=("auto", "gemini", "edge")); ap.add_argument("--narrator", default=os.environ.get("STUDIO_NARRATOR", "Puck")); a = ap.parse_args(); ep = ROOT / "episodes" / a.slug; s = json.loads((ep / "story.json").read_text(encoding="utf-8")); s["slug"] = a.slug; d = ep / "audio"; d.mkdir(exist_ok=True)
    import make_voice as MV; key = MV.load_gemini_api_key(); eng = a.engine if a.engine != "auto" else ("gemini" if key else "edge")
    if eng == "gemini" and not key: raise SystemExit("No GEMINI_API_KEY. Put it in .env, or use --engine edge (free, less expressive).")
    R_ = runs(s); text_of = lambda r: " ".join(s["lines"][i]["text"] for i in r["ids"]); file = lambda r, v: d / f"_v18_{hashlib.sha1((eng + v + prompt(s, r, 0)).encode()).hexdigest()[:12]}.wav"
    def person(who):
        """All takes of one person from the newest voices; the liveliest of up to three is kept."""
        v = voice_for(s, who, a.narrator); R = [r for r in R_ if r["who"] == who]; best = None
        if all(file(r, v).exists() for r in R): return
        for push in range(3):
            try: A = newest(s, who, R, v, key, push)
            except SystemExit:
                if best: break                                       # no more requests today: the best take so far is used
                raise
            if not A: break
            A = [tighten(x) for x in A]; n = sum(len(ST.words(text_of(r))) for r in R); g = sum(alive(x) * len(ST.words(text_of(r))) for x, r in zip(A, R)) / n; sp = n / (sum(map(len, A)) / SR); score = min(g, 20) - 6 * max(0, 2.2 - sp) - 6 * max(0, sp - 4.6); print(f"  {who}: take {push + 1}, pitch range {g:.1f} st, {sp:.2f} words/s", flush=True)
            if best is None or score > best[0]: best = (score, A)
            if g >= 11.5 and 2.2 <= sp <= 4.6: break
        if best: [sf.write(file(r, v), x, SR) for r, x in zip(R, best[1])]
    if eng == "gemini": [person(w) for w in dict.fromkeys(r["who"] for r in R_)]
    def take(r):
        v = voice_for(s, r["who"], a.narrator); text = text_of(r); c = file(r, v)
        if c.exists(): return sf.read(c, dtype="float32")[0], v
        best = None
        for push in range(3 if eng == "gemini" else 1):
            try: x = gemini(prompt(s, r, push), v, key) if eng == "gemini" else edge(s, r, d)
            except SystemExit:
                if best: break                                       # no more requests today: the best take so far is used
                raise
            x = tighten(x); g = alive(x); sp = len(ST.words(text)) / (len(x) / SR); score = min(g, 20) - 6 * max(0, 2.2 - sp) - 6 * max(0, sp - 4.6)
            if best is None or score > best[0]: best = (score, x)
            if g >= 11.5 and 2.2 <= sp <= 4.6: break
        sf.write(c, best[1], SR); return best[1], v
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3 if eng == "gemini" else 1) as ex: got = list(ex.map(take, R_))
    X, WD, t, how = [], [], 0., set()
    for n, (r, (x, v)) in enumerate(zip(R_, got)):
        text = text_of(r); g = alive(x)
        rate = len(ST.words(text)) / (len(x) / SR); k = float(np.clip(3.2 / rate, 1, 1.24))
        if k > 1.03: q = d / "_k.wav"; sf.write(q, x, SR); x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(q), "-af", f"atempo={k:.3f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
        x = x / (np.sqrt((x[np.abs(x) > .02] ** 2).mean()) + 1e-6) * .13; W, h_ = words_of(x, text, s["lang"], text); how.add(h_); WD += [dict(w=q["w"], a=round(q["a"] + t, 3), b=round(q["b"] + t, 3)) for q in W]; gap = np.zeros(int((.10 if n + 1 < len(R_) and R_[n + 1]["who"] != r["who"] else .05) * SR), np.float32); X += [x, gap]; t += (len(x) + len(gap)) / SR; print(f"  {n + 1}/{len(R_)} {r['who']} ({v}): pitch range {g:.1f} st, {rate * k:.2f} words/s", flush=True)
    for p, q in zip(WD, WD[1:]): q["a"] = max(q["a"], p["a"] + .05); p["b"] = min(max(p["b"], p["a"] + .05), q["a"])
    y = np.concatenate(X); sf.write(d / "voice.wav", np.clip(y, -1, 1), SR); (d / "words.json").write_text(json.dumps(WD, indent=1, ensure_ascii=False), encoding="utf-8"); (d / "voice_info.json").write_text(json.dumps(dict(engine=eng, timing=sorted(how), measured=VG.measure(VG.decode(d / "voice.wav"), 60), words_per_s=round(len(WD) / WD[-1]["b"], 2)), indent=1)); print((d / "voice_info.json").read_text())


if __name__ == "__main__": main()
