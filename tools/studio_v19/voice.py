#!/usr/bin/env python3
"""voice.py <slug> [--engine gemini|edge] [--narrator Puck] : story.json -> audio/voice.wav + audio/words.json

Every line is acted from its own 'feel'. Lines by one speaker are spoken together (up to three) so the flow stays natural.
Each take is measured; a flat one is asked for again with a stronger direction, and the liveliest take is kept."""
import argparse, asyncio, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
import numpy as np, soundfile as sf
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(ROOT / "tools")]
import story as ST, voice_gate as VG
SR = 24000
MODELS = [m for m in os.environ.get("STUDIO_TTS_MODEL", "").split(",") if m] + ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"]
MEN = ("Orus", "Fenrir", "Enceladus", "Algieba", "Umbriel", "Rasalgethi", "Achird", "Iapetus", "Sadaltager", "Zubenelgenubi"); WOMEN = ("Kore", "Aoede", "Leda", "Zephyr", "Callirrhoe", "Despina", "Laomedeia", "Gacrux", "Sulafat", "Autonoe"); KIDS = ("Leda", "Zephyr", "Laomedeia")
ID = dict(calm="santai dan hangat, nada turun di akhir", curious="penasaran, nada melengkung naik di kata kuncinya", excited="bersemangat, suara terangkat tinggi, kata kerja dihentak", tense="menegang, suara merendah lalu naik pelan", fear="gemetar ketakutan, napas pendek, nada tinggi", angry="marah meledak, kata utama dihantam", sad="lesu, nada jatuh, sedikit serak", proud="bangga membusungkan dada, tempo mantap", mocking="mengejek sambil menahan tawa, nada naik-turun mengayun", sarcastic="sinis datar di awal lalu nada melonjak di kata sindiran", surprised="terkejut, nada melompat tinggi di awal", relieved="lega, embusan napas lalu senyum", whisper="berbisik dekat telinga, sangat pelan dan rahasia", triumphant="kemenangan, suara penuh, nada menanjak sampai puncak", deadpan="datar kering dengan jeda kecil sebelum kata lucu", urgent="terburu-buru, kata-kata berkejaran")
EN = dict(calm="warm and easy, falling at the end", curious="curious, pitch curling up on the key word", excited="excited, voice lifted high, verbs punched", tense="tightening, voice drops low then creeps up", fear="trembling, short breath, high pitch", angry="exploding, the main word slammed", sad="deflated, pitch falling, slightly hoarse", proud="chest out, steady pace", mocking="mocking while holding back a laugh, sing-song swings", sarcastic="dry at first, then pitch leaps on the jab", surprised="startled, pitch jumps at the start", relieved="relieved, a breath and then a smile", whisper="whispering close to the ear, very quiet and secret", triumphant="victorious, full voice, pitch climbing to a peak", deadpan="bone dry, tiny pause before the funny word", urgent="rushed, words chasing each other")
EDGE = dict(calm=(0, -4, 0), curious=(6, 14, 0), excited=(16, 26, 14), tense=(4, -14, -6), fear=(18, 34, 0), angry=(12, 10, 24), sad=(-10, -20, -10), proud=(2, 6, 10), mocking=(8, 24, 8), sarcastic=(2, 10, 0), surprised=(14, 38, 12), relieved=(-4, -6, -4), whisper=(-4, -16, -36), triumphant=(8, 28, 20), deadpan=(0, -12, 0), urgent=(24, 16, 10))


def runs(s):
    o = []
    for i, l in enumerate(s["lines"]):
        if o and o[-1]["who"] == l["who"] and len(o[-1]["ids"]) < 3 and sum(len(ST.words(s["lines"][j]["text"])) for j in o[-1]["ids"]) < 34: o[-1]["ids"].append(i)
        else: o.append(dict(who=l["who"], ids=[i]))
    return o


def voice_for(s, who, narrator):
    if who == "Narrator": return narrator
    c = s["cast"][who]; p = c.get("person", {}); k = c.get("voice") or ("child" if p.get("size", 1) < .8 else "woman" if p.get("top") == "dress" or p.get("hair") in ("bob", "long", "bun", "ponytail", "pigtails") else "man"); pool = [v for v in {"child": KIDS, "woman": WOMEN}.get(k, MEN) if v != narrator]; return pool[int(hashlib.sha1((s.get("slug", "") + who).encode()).hexdigest(), 16) % len(pool)]


def prompt(s, r, push):
    L = s["lines"]; D = ID if s["lang"] == "id" else EN; who = r["who"]; idn = s["lang"] == "id"; d = "\n".join(f"{n + 1}. {D[L[i]['feel']]}" for n, i in enumerate(r["ids"])); t = " ".join(L[i]["text"] for i in r["ids"]); age = s["cast"].get(who, {}).get("voice", "")
    if idn: head = ("Kamu pendongeng video pendek yang jenaka dan hidup, seperti bercerita ke teman dekat. Tempo cepat tapi jelas." if who == "Narrator" else f"Kamu memerankan tokoh kartun '{who}' {('(' + age + ') ') if age else ''}dalam komedi. Mainkan, jangan membaca.") + " Ayunan nada lebar: kata penting melonjak naik, akhir kalimat jatuh. Jangan datar, jangan seperti pembaca berita."; more = " LEBIH EKSTREM: nada tertinggi dan terendah harus sangat jauh, keras dan pelan sangat kontras." * push; return f"{head}{more}\nRasa tiap kalimat, berurutan:\n{d}\n\nUcapkan hanya teks ini dalam bahasa Indonesia:\n{t}"
    head = ("You are a playful short-video storyteller talking to a close friend. Fast but clear." if who == "Narrator" else f"You play the cartoon character '{who}' {('(' + age + ') ') if age else ''}in a comedy. Act, do not read.") + " Wide pitch swings: key words leap up, sentence ends fall. Never flat, never like a newsreader."; more = " MORE EXTREME: the highest and lowest notes must be far apart, loud and soft in strong contrast." * push; return f"{head}{more}\nFeeling of each sentence, in order:\n{d}\n\nSay only this text in English:\n{t}"


def gemini(text, voice, key):
    from google import genai; from google.genai import types
    c = genai.Client(api_key=key, http_options=types.HttpOptions(api_version="v1beta")); cfg = types.GenerateContentConfig(response_modalities=["AUDIO"], speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)))); err = None
    for k in range(5):
        for m in MODELS:
            try:
                r = c.models.generate_content(model=m, contents=text, config=cfg); b = b"".join(p.inline_data.data for p in r.candidates[0].content.parts if getattr(p, "inline_data", None))
                if b: return np.frombuffer(b, np.int16).astype(np.float32) / 32768
            except Exception as e: err = e
        if err and not any(q in str(err).lower() for q in ("429", "quota", "exhausted", "503", "500", "unavailable", "internal")): break
        time.sleep(12 * (k + 1))
    raise RuntimeError(f"Gemini speech failed: {str(err)[:300]}")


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
    return [dict(w=w.word.strip(), a=w.start, b=w.end) for q in _EAR["m"].transcribe(y, word_timestamps=True, initial_prompt=hint, language=lang)[0] for w in q.words]


def words_of(x, text, lang, prompt_):
    """Whisper times when available; otherwise spread by spoken length inside this run (never off by more than the run)."""
    W = ST.words(text); dur = len(x) / SR
    try:
        import make_voice as MV; r = hear(np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32), lang, prompt_); a = MV.align_words_to_script([dict(w=q["w"], a=q["a"], b=q["b"]) for q in r], text)
        if len(a) == len(W): return [dict(w=w, a=float(q["a"]), b=float(q["b"])) for w, q in zip(W, a)], "whisper"
        why = f"{len(a)} of {len(W)} words"
    except Exception as e: why = f"{type(e).__name__}: {str(e)[:90]}"
    n = np.array([len(re.sub(r"\W", "", w)) + 1.6 + (2.2 if re.search(r"[.,!?:;]$", w) else 0) for w in W]); t = np.concatenate([[0], np.cumsum(n)]) / n.sum() * dur; return [dict(w=w, a=float(a), b=float(a + (b - a) * .9)) for w, a, b in zip(W, t, t[1:])], "estimated (" + why + ")"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--engine", default="auto", choices=("auto", "gemini", "edge")); ap.add_argument("--narrator", default=os.environ.get("STUDIO_NARRATOR", "Puck")); a = ap.parse_args(); ep = ROOT / "episodes" / a.slug; s = json.loads((ep / "story.json").read_text(encoding="utf-8")); s["slug"] = a.slug; d = ep / "audio"; d.mkdir(exist_ok=True)
    import make_voice as MV; key = MV.load_gemini_api_key(); eng = a.engine if a.engine != "auto" else ("gemini" if key else "edge")
    if eng == "gemini" and not key: raise SystemExit("No GEMINI_API_KEY. Put it in .env, or use --engine edge (free, less expressive).")
    R_ = runs(s); text_of = lambda r: " ".join(s["lines"][i]["text"] for i in r["ids"])
    def take(r):
        v = voice_for(s, r["who"], a.narrator); text = text_of(r); c = d / f"_v18_{hashlib.sha1((eng + v + prompt(s, r, 0)).encode()).hexdigest()[:12]}.wav"
        if c.exists(): return sf.read(c, dtype="float32")[0], v
        best = None
        for push in range(3 if eng == "gemini" else 1):
            x = gemini(prompt(s, r, push), v, key) if eng == "gemini" else edge(s, r, d); x = tighten(x); g = alive(x); sp = len(ST.words(text)) / (len(x) / SR); score = min(g, 20) - 6 * max(0, 2.2 - sp) - 6 * max(0, sp - 4.6)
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
