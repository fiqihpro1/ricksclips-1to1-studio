#!/usr/bin/env python3
"""RicksClips Studio v19 - one command for every AI and every computer.

  python studio.py doctor                      what this computer has and what is missing
  python studio.py guide                       how to make a video, step by step (read this first)
  python studio.py learn                       what the own channel shows, and the one thing to change next
  python studio.py topics [--lang id]          what breaks out right now, measured; patterns to use, stories to leave alone
  python studio.py ideas <file.json>           ranks your ideas and refuses copies, weak titles and sources that do not exist
  python studio.py read <address>              the text of a web page or PDF, to check a source yourself
  python studio.py new <slug> [--format long]  start a story file
  python studio.py check <slug>                is the story true, new, varied, and tied to the words?
  python studio.py voice <slug>                acted narration with word timing
  python studio.py look <slug>                 every shot as a picture, measured and checked, before rendering
  python studio.py preview <slug>              play the film at once in your browser, with sound, without rendering
  python studio.py render <slug>               the film (stops and resumes safely)
  python studio.py pack <slug>                 title, description, tags, subtitles, thumbnails, sources
  python studio.py make <slug>                 check, voice, look, render and pack in one go
  python studio.py join <slug> <episode> ...   three or more finished Shorts become one long 16:9 video, without new recordings
  python studio.py install [--dry]             puts the rules, skills and automations into Antigravity and Claude

Needs Python, FFmpeg and Chrome or Edge. No Blender, no Node, nothing to compile."""
import argparse, json, os, platform, re, shutil, statistics, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent; S19 = ROOT / "tools/studio_v19"; sys.path[:0] = [str(S19)]
for o in (sys.stdout, sys.stderr):
    try: o.reconfigure(encoding="utf-8", errors="replace")       # Windows consoles cannot print every character
    except Exception: pass
PY = sys.executable; ENV = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}; CHANNELS = ("RicksClips3000", "SegmentZero", "BackwardsBrillianceTV"); EXAMPLE = "episodes/penjaga_palang_ambulans/story.json"


def die(m): print("STOP:", m); sys.exit(1)
def run(*a, **k): return subprocess.run([str(x) for x in a], cwd=ROOT, env=ENV, **k)
def rel(p): return Path(p).resolve().relative_to(ROOT).as_posix()
def work(slug): d = ROOT / "out/v19" / slug; d.mkdir(parents=True, exist_ok=True); return d
def story(slug):
    p = ROOT / "episodes" / slug / "story.json"
    if not p.exists(): die(f"{rel(p)} not found. Start with: python studio.py new {slug}")
    try: return json.loads(p.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e: die(f"story.json is not valid JSON: {e}")


def doctor(a=None):
    import engine; bad, opt = [], []; print(f"System   {platform.system()} {platform.release()}, {os.cpu_count()} cores"); print(f"Python   {platform.python_version()}"); sys.version_info >= (3, 10) or bad.append("Python 3.10 or newer")
    for m, n in (("numpy", "numpy"), ("cv2", "opencv-python"), ("PIL", "pillow"), ("scipy", "scipy"), ("soundfile", "soundfile")):
        try: __import__(m)
        except Exception: bad.append(f"pip install {n}")
    print("ffmpeg  ", shutil.which("ffmpeg") or "MISSING"); shutil.which("ffmpeg") or bad.append("ffmpeg: https://ffmpeg.org/download.html"); b = engine.browser(); print("Browser ", b or "MISSING"); b or bad.append("Google Chrome or Microsoft Edge (or set STUDIO_BROWSER=/path/to/chrome)")
    if b:
        try:
            with engine.Session(dict(dev="card"), quiet=True) as s: g = s.wait(60)
            print("Graphics", g["card"]); print("Speed   ", f"about {g['ms']} ms for a test picture"); g["float"] or bad.append("a graphics card or driver with float textures (update the driver)")
            if g["soft"]: opt.append("no graphics card was found, so the processor draws the pictures. 'check', 'voice' and 'look' work, but a whole film takes many hours even with --small --quality 8. Render it on a computer with a graphics card")
        except Exception as e: bad.append(f"the browser could not draw: {str(e)[:200]}")
    print("Sounds  ", "library" if (ROOT / "assets/sfx").exists() and (ROOT / "assets/bgm").exists() else "built-in (the program makes its own sounds and music)"); sys.path.insert(0, str(ROOT / "tools"))
    try: import make_voice; key = bool(make_voice.load_gemini_api_key())
    except Exception: key = bool(os.environ.get("GEMINI_API_KEY"))
    print("Voice   ", "Gemini (acted)" if key else "no GEMINI_API_KEY"); key or opt.append("GEMINI_API_KEY in .env for an acted voice; without it: pip install edge-tts (less expressive)")
    for m, n in (("faster_whisper", "faster-whisper: exact word timing; without it timing is estimated"), *((("google.genai", "google-genai"),) if key else ())):
        try: __import__(m)
        except Exception: opt.append("pip install " + n)
    try: shutil.which("pdftotext") or __import__("pypdf")
    except Exception: opt.append("pip install pypdf: to check sources that are PDFs")
    shutil.which("yt-dlp") or opt.append("yt-dlp: needed only for long videos in 'topics' and 'learn'")
    for x in opt: print("optional:", x)
    for x in bad: print("MISSING :", x)
    print("READY" if not bad else "NOT READY: install what is missing, then run doctor again"); return not bad


def guide(a=None):
    import story as S; V = S.V; print((S19 / "GUIDE.md").read_text(encoding="utf-8")); print("\n## Words you can use\n")
    for k, v in (("feel (voice of a line)", S.FEELS), ("feel (face)", V["feel"]), ("do, people", [x for x in V["act"] if x not in V["gag"] and x not in V["duo"]]), ("do, movement jokes alone", V["gag"]), ("do, movement jokes with somebody (needs \"with\")", V["duo"]), ("do, animals", V["animal_act"]), ("do, vehicles and things", V["thing_act"]), ("camera type", V["camera"]), ("marks", V["mark"]), ("fx", V["fx"]), ("frame", V["frame"]), ("place kind", V["place"]), ("time", V["time"]), ("weather", [x for x in S.WEATHER if x]), ("vehicle kind", V["vehicle"]), ("object kind", V["object"]), ("object model (scanned)", V["model"]), ("animal kind", V["animal"]), ("hair", V["hair"]), ("hat", V["hat"]), ("top", V["top"]), ("hold", V["prop"]), ("glasses", ("round", "square", "sun", "goggles", "half", "gold", "monocle", "patch")), ("beard", ("full", "goatee", "long", "stubble")), ("mustache", ("classic", "walrus", "handlebar")), ("sfx", S.SFX), ("build shapes", S.SHAPES), ("label look", V["look"]), ("kit, mounted (at = its middle)", [x for x in V["kit"] if x not in V["stands"]]), ("kit, standing (at = the spot it stands on)", V["stands"]), ("m, surfaces", V["surface"])): print(f"- **{k}**: {', '.join(v)}")


def topics(a):
    """What breaks out on the channels of this language right now: patterns with their strength, and examples whose story must be left alone."""
    import viral as V; idn = a.lang == "id"; old = V.load(V.BOARD, {}).get(f"{a.format}_{a.lang}"); b = V.board(a.lang, a.format, a.channel or []); say = (lambda i, e: i) if idn else (lambda i, e: e)
    if not b["titles"]:
        if not old: die("no channel page could be read (no connection, or YouTube asks for consent). Try again later")
        print("note : the pages could not be read now; this is the board of", old["at"]); D = V.load(V.BOARD, {}); D[f"{a.format}_{a.lang}"] = old; V.save(V.BOARD, D); b = old
    print(say(f"PAPAN TOPIK {b['at']} ({a.format}, {a.lang})", f"TOPIC BOARD {b['at']} ({a.format}, {a.lang})")); print("  " + "; ".join(f"{c['channel']}: {c['read']} video, {say('tengah', 'middle')} {V.n_(c['median'], idn)}" if c.get("median") else f"{c['channel']}: -" for c in b["channels"]))
    print(say("\nPola judul, dari yang terkuat hari ini (kali median kanal: dengan pola / tanpa pola; berapa yang tembus 3 kali):", "\nTitle patterns, strongest first (times the channel median: with / without; share that reaches 3 times):"))
    for p in b["patterns"]: print(f"  {p['power']:4.1f}x  {p['pattern']}: {p['middle']} / {p['without']}; {p['reach3']:.0%} / {p['reach3_without']:.0%} (n={p['n']})")
    b["patterns"] or print(say("  (terlalu sedikit video untuk diukur; pakai pola papan Short)", "  (too few videos to measure; use the patterns of the board for Shorts)"))
    print(say("\nContoh yang meledak. Pelajari polanya, JANGAN ambil ceritanya dan jangan terjemahkan judulnya:", "\nWhat broke out. Learn the pattern, NEVER take the story or translate the title:"))
    for r in b["top"][:18]: print(f"  {V.n_(r['views'], idn):>8}  {r['times']:5.1f}x  {r['channel']}: {r['title']}  https://youtu.be/{r['id']}")
    L = V.load(V.LESSONS, {})
    for x in [x for x in L.get("advice", []) if x.get("format", "short") == a.format and idn][:1]: print(say(f"\nPelajaran dari kanalmu: {x['data']}. Ubah satu hal: {x['change']}.", f"\nFrom the own channel: {x['data']}. Change one thing: {x['change']}."))
    lo, hi, mid = V.LENGTH[a.format, a.lang]; print(say(f"\nPanjang yang kuat: {lo} sampai {hi} detik (tengah {mid}).", f"\nStrong length: {lo} to {hi} s (middle {mid}).")); f = f"plans/ideas_{'panjang_' if a.format == 'long' else ''}{time.strftime('%Y-%m-%d')}.json"
    print("\nNEXT: think of 10 stories of your own. " + ("A whole village, class, market or crew behaves strangely for one person or one thing; outsiders forbid, laugh or report it; every chapter answers one small question, the last quarter the big one, for a reason that can be checked." if a.format == "long" else "Ordinary people in Indonesia (kampung, pasar, sekolah, jalan, sawah, bengkel ...) who do something that looks wrong; others are angry, forbid or laugh; at the end it was right, for a reason that can be checked." if idn else "Somebody does something that looks wrong with a big machine or a well-known thing; others are angry, forbid or laugh; at the end it was right, for a reason that can be checked.") + f"\nOpen the sources yourself. Write the ideas as a JSON list into {f}, every idea with:"); [print(f"  {k}: {v}") for k, v in {**V.NEED, **(V.NEED_LONG if a.format == "long" else {})}.items()]; print(f"Then: python studio.py ideas {f} --lang {a.lang} --format {a.format}")


def ideas(a):
    """Ranks ideas and refuses the weak ones."""
    import viral as V; f = Path(a.file) if Path(a.file).is_absolute() else ROOT / a.file; f.exists() or die(f"{a.file} not found")
    try: L = json.loads(f.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e: die(f"{a.file} is not valid JSON: {e}")
    a.offline or V.load(V.BOARD, {}).get(f"{a.format}_{a.lang}") or topics(argparse.Namespace(lang=a.lang, format=a.format, channel=None)); known = V.titles_known(f); R = sorted(((*V.judge(x, a.lang, a.format, known, not a.offline), x) for x in (L if isinstance(L, list) else L.get("ideas", []))), key=lambda r: (bool(r[1]), -r[0])); ok = [r for r in R if not r[1]]
    for p, no, notes, x in R:
        print(f"\n{'REFUSED' if no else f'{p:3d} points'}  {x.get('title', '(no title)')}"); [print("   FIX :", n) for n in no]; [print("   note:", n) for n in notes]
    print(f"\n{len(ok)} of {len(R)} ideas pass." + (f" Take: {ok[0][3]['title']}" + (f" ({ok[0][0]} points). 70 and more is strong; below 50 look for a better one." if ok else "") if ok else " Write better ones; do not argue with the gate.")); ok and V.save(ROOT / "plans/idea_picks.json", [{**x, "points": p} for p, _, _, x in ok[:5]]); ok or sys.exit(1)


def read(a):
    """The text of one page, for tools that may not open the internet by themselves."""
    import viral as V; r = V.opened(a.url); r["ok"] is False and die(f"this page does not exist ({r['status'] or 'no such website'}): {a.url}"); r["ok"] is None and die(f"the page did not let the program in ({r['status'] or 'no answer'}). Open it in a browser"); t = V.text_of(a.url); t or die("this page has no text that a program can read. If it is a PDF: pip install pypdf. Otherwise open it in a browser"); k = t.lower().find(a.find.lower()) if a.find else 0; a.find and k < 0 and print(f"note : '{a.find}' is not on this page"); print(t[max(0, k - 300):max(0, k - 300) + a.chars])


def learn(a):
    """Public numbers of the own channel, plus the table that YouTube Studio exports."""
    import viral as V; D = V.learn(a.channel, a.csv, (a.video, dict(s15=a.s15, apv=a.apv, stayed=a.stayed)) if a.video else None); S = [v for v in D["videos"] if v["format"] == "short"]; L = [v for v in D["videos"] if v["format"] == "long"]
    if not D["videos"]: die("no video could be read. Give the channel once: python studio.py learn --channel <UC... or handle>")
    for n, Q in (("Short", S), ("Panjang", L)):
        if not Q: continue
        m = statistics.median(v["views"] for v in Q); print(f"\n{n}: {len(Q)} video, tengah {V.n_(m)} view")
        for v in sorted(Q, key=lambda v: -v["views"])[:5]: print(f"  {V.n_(v['views']):>7}  {v['title'][:70]}" + "".join(f"  {k} {v[q]:.0f}%" for k, q in (("menonton", "stayed"), ("ditonton", "apv"), ("detik 15", "s15")) if v.get(q)))
    for n, k in (("Short", "short"), ("video panjang", "long")):
        A = [x for x in D["advice"] if x["format"] == k]
        if A: print(f"\nPELAJARAN untuk {n} berikutnya (ubah satu hal saja: yang nomor 1)"); [print(f"  {i}. {x['data']}.\n     -> {x['change']}") for i, x in enumerate(A, 1)]
    print("\nJangan habiskan waktu di panjang judul atau tagar: di 367 judul kanal Indonesia yang diukur, keduanya hampir tidak berpengaruh.\nTersimpan di plans/lessons.json")


def new(a):
    d = ROOT / "episodes" / a.slug; p = d / "story.json"; p.exists() and die(f"{rel(p)} already exists"); (d / "audio").mkdir(parents=True, exist_ok=True)
    import viral as V; p.write_text(json.dumps(dict(title="", lang=a.lang, format=a.format, setup_word="", clue="", spoiler=[], research=dict(references=[dict(url="", title="", views=0, why_it_works="")] * 3, sources=[dict(url="", title="", confirms="")] * 2, angle="", invented=""), cast={}, vehicles={}, objects={}, places={}, lines=[], youtube=dict(titles=[], fight=[], description="", tags=[], hashtags=[], pinned_comment="", thumbnail=dict(line=0, text="", highlight=""))), indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Created {rel(p)}. Fill it in (see: python studio.py guide), using {EXAMPLE} as the pattern, then: python studio.py check {a.slug}")


def check(a, quiet=False):
    import story as S; s = story(a.slug)
    try: E, W = S.check(s, a.slug)
    except Exception as e: die(f"the story has an unexpected shape ({type(e).__name__}: {e}). Compare it with {EXAMPLE}")
    import viral as V; R = [x.get("url", "") for k in ("sources", "references") for x in s["research"].get(k, []) if str(x.get("url", "")).startswith("http")]
    for r in [] if quiet or os.environ.get("STUDIO_OFFLINE") else V.sources(R):
        if r["ok"] is False: E.append(f"research: this page does not exist ({r['status'] or 'no such website'}): {r['url']}. Never write an address from memory; open it first")
        elif r["ok"] is None: W.append(f"research: {r['url']} could not be opened by the program ({r['status'] or 'no answer'}). Open it yourself")
    for x in W: print("note :", x)
    for x in E: print("FIX  :", x)
    if E: die(f"{len(E)} thing(s) to fix in story.json")
    n = sum(len(S.words(l["text"])) for l in s["lines"]); print(f"OK: {n} words, {sum(len(l['shots']) for l in s['lines'])} shots, {len(s['cast'])} characters, {len(s['places'])} places; nothing repeated from earlier videos"); return s


def voice(a):
    s = check(a); s.get("joined") and die("the voices of this collection come from its episodes; there is nothing to record"); r = run(PY, S19 / "voice.py", a.slug, *(["--engine", a.engine] if getattr(a, "engine", None) else [])); r.returncode and die("the voice step failed")
    i = json.loads((ROOT / f"episodes/{a.slug}/audio/voice_info.json").read_text()); m = i["measured"]; flat = m["range80"] < 11 or m["loud_range"] < 12; print(f"Voice: pitch range {m['range80']} semitones (references 12.5-15.8), loudness range {m['loud_range']} dB (15.4-19.8), {i['words_per_s']} words/s", "-> FLAT" if flat else "-> lively")
    if flat and i["engine"] == "gemini": die("the narration is flat. Use stronger and more varied 'feel' values, then run voice again")
    if flat: print("note : this free voice cannot act much. Add GEMINI_API_KEY for a livelier one")


def session(job, seconds=240, **k):
    import engine
    try: return engine.ask(job, seconds, quiet=True, **k)
    except RuntimeError as e: die(f"the renderer stopped: {str(e)[:900]}")


def small(s): return (540, 960) if s["format"] == "short" else (960, 540)
def sheet(files, out, cols, width=260):
    from PIL import Image; I = [Image.open(f).convert("RGB") for f in files]; w = width; h = round(I[0].height * w / I[0].width); S = Image.new("RGB", (w * min(cols, len(I)), h * -(-len(I) // cols)), (16, 16, 20))
    for i, m in enumerate(I): S.paste(m.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
    S.save(out, quality=88); return out


def look(a):
    """Two pictures of every shot, and the film's own measurements."""
    import engine; s = check(a); w, h = small(s); d = work(a.slug) / "look"; shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True); job = dict(slug=a.slug, w=w, h=h, samples=12); session(dict(job, mode="shots", at=[.3, .8]), on_file=lambda n, b: (d / Path(n).name).write_bytes(b)); r = session(dict(job, mode="qa", shadow=1024)); o = sheet(sorted(d.glob("s*.jpg")), ROOT / f"episodes/{a.slug}/look.jpg", 12 if s["format"] == "short" else 6)
    fly = sum(q["move"].startswith("fly") for q in r["shots"]); print(f"Camera: {fly} flights inside a place, {sum(q['move'].startswith('whip') for q in r['shots'])} whips and {sum(q['move'].startswith('melt') for q in r['shots'])} dissolves to another place, {sum(q['move'] == 'cut' for q in r['shots'])} cuts"); bad = [x for x in r["issues"]["list"] if x["level"] == "fix"]
    for x in sorted(r["issues"]["list"], key=lambda x: x["level"]): print("FIX  :" if x["level"] == "fix" else "note :", f"shot {x['shot']} (line {x['line']}): {x['what']}. {x['fix']}")
    print(f"Open {rel(o)}: two pictures per shot, left to right. Is the face readable? Is anything cut off, hidden or floating? Does the picture show what the line says?")
    if bad: die(f"{len(bad)} shot(s) to fix in story.json, then look again")
    return r


def preview(a):
    """The film in a normal browser window, with the recorded voice. Close this program to stop."""
    import engine, webbrowser; check(a); s = engine.Session(dict(slug=a.slug, mode="play", stay=True), quiet=True, show=True); s.serve(); print("Preview:", s.url, "- press Ctrl+C here to stop"); webbrowser.open(s.url)
    try:
        while not s.error: time.sleep(.5)
        print("STOP:", s.error[:600])
    except KeyboardInterrupt: pass


def render(a):
    import film as FM; s = check(a); ep = ROOT / "episodes" / a.slug; (ep / "audio/words.json").exists() or die(f"no narration yet. Run: python studio.py voice {a.slug}"); w = work(a.slug); t0 = time.time(); print("Drawing the film. This continues where it stopped if it is interrupted."); pic, f = FM.render(a.slug, w / "picture.mp4", minutes=a.minutes, samples=a.quality, **(dict(zip(("w", "h"), (720, 1280) if s["format"] == "short" else (1280, 720))) if a.small else {}))
    if not pic: print(f"PAUSED: run the same command again to continue ({f['left']} of {f['of']} pieces left)"); sys.exit(3)
    (w / "cues.json").write_text(json.dumps({k: f[k] for k in ("frames", "seconds_film", "spans", "shots", "sfx")})); run(PY, S19 / "mix.py", a.slug, w, w / "mix.wav", check=True); d = ep / "out"; d.mkdir(exist_ok=True); o = d / f"{a.slug}_final.mp4"; run("ffmpeg", "-v", "error", "-y", "-i", pic, "-i", w / "mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "apad", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", o, check=True)
    import cv2; from PIL import Image; c = cv2.VideoCapture(str(o)); D = w / "sheet"; shutil.rmtree(D, ignore_errors=True); D.mkdir(); L = []
    for q in f["shots"]:
        for p in (.15, .5, .85):
            c.set(1, int((q["a"] + (q["b"] - q["a"]) * p) * 30)); ok, im = c.read()
            if ok: L.append(D / f"{len(L):04d}.jpg"); cv2.imwrite(str(L[-1]), cv2.resize(im, None, fx=.3, fy=.3, interpolation=cv2.INTER_AREA))
    sheet(L, d / "contact_sheet.jpg", 12 if s["format"] == "short" else 6, 220); run(PY, ROOT / "checkers/reference_gate.py", o); import story as S; S.remember(s, a.slug); print(f"Film: {rel(o)} ({time.time() - t0:.0f} s of work)\nLook at {rel(d / 'contact_sheet.jpg')} and listen to the film before you call it finished.")


def pack(a):
    s = check(a); import story as S, engine; from PIL import Image, ImageDraw, ImageFont; d = ROOT / f"episodes/{a.slug}/youtube"; d.mkdir(exist_ok=True); y = s["youtube"]; idn = s["lang"] == "id"; cp = work(a.slug) / "cues.json"; cp.exists() or die(f"render first: python studio.py render {a.slug}"); c = json.loads(cp.read_text()); W = json.loads((ROOT / f"episodes/{a.slug}/audio/words.json").read_text(encoding="utf-8")); desc = y["description"].strip() + "\n\n"
    if s["format"] == "long" and y.get("chapters"): desc += "\n".join(f"{int(c['spans'][q['line']][0]) // 60:02d}:{int(c['spans'][q['line']][0]) % 60:02d} {q['title']}" for q in y["chapters"]) + "\n\n"
    desc += ("Sumber:\n" if idn else "Sources:\n") + "\n".join(f"- {x['title']}: {x['url']}" for x in s["research"]["sources"]) + "\n\n" + " ".join(y["hashtags"]); T = lambda t: f"{int(t // 3600):02d}:{int(t // 60) % 60:02d}:{int(t) % 60:02d},{int(t * 1000) % 1000:03d}"; srt, i, n = [], 0, 1
    for l in s["lines"]:
        k = len(S.words(l["text"])); q = W[i:i + k]; i += k
        for j in range(0, k, 7): z = q[j:j + 7]; srt.append(f"{n}\n{T(z[0]['a'])} --> {T(z[-1]['b'])}\n{' '.join(x['w'] for x in z)}\n"); n += 1
    th = y["thumbnail"]; l = s["lines"][th["line"]]; shot = {k: v for k, v in (th.get("shot") or l["shots"][0]).items() if k not in ("from_word", "marks", "frame") or th.get("shot")}; fnt = str(ROOT / "public/fonts/Montserrat-ExtraBold.ttf"); hl = [w.strip("!?.,") for w in S.words(th.get("highlight", "").upper())]; [p.unlink() for p in d.glob("thumbnail_*.png")]
    def draw(q, fmt, WW, HH, name):
        st = {**s, "format": fmt, "slug": a.slug, "lines": [dict(who="Narrator", feel=l["feel"], text="a b c d e f", shots=[q])]}; got = {}; session(dict(slug=a.slug, story=st, words=False, captions=False, mode="shots", at=[.5], w=WW, h=HH, samples=32, q=.97), on_file=got.__setitem__); f = work(a.slug) / f"thumb_{name}.jpg"; f.write_bytes(next(iter(got.values()))); return Image.open(f).convert("RGB")
    def write(im, text, box, rows, size):
        """The words inside box (x0, y0, x1, y1 as parts of the picture), in so many rows, as large as they fit."""
        WW, HH = im.size; dr = ImageDraw.Draw(im); L = text.upper().split(); rows = min(rows, len(L)); cut = [round(i * len(L) / rows) for i in range(rows + 1)]; L = [L[p:q] for p, q in zip(cut, cut[1:])]; x0, y0, x1, y1 = (v * (WW, HH)[i % 2] for i, v in enumerate(box)); F = next(F for z in range(int(size), 20, -3) for F in (ImageFont.truetype(fnt, z),) if all(dr.textlength(" ".join(r), font=F) < x1 - x0 for r in L) and z * 1.06 * rows < (y1 - y0) * 1.04)
        for n, r in enumerate(L):
            x = x0 + ((x1 - x0) - dr.textlength(" ".join(r), font=F)) / 2; yy = (y0 + y1) / 2 + (n - (rows - 1) / 2) * F.size * 1.06
            for z in r: dr.text((x, yy), z, font=F, fill=(255, 214, 40) if z.strip("!?.,") in hl else (255, 255, 255), anchor="lm", stroke_width=max(6, F.size // 10), stroke_fill=(14, 10, 18)); x += dr.textlength(z + " ", font=F)
        return im
    words_ = [*(th.get("texts") or []), th["text"]]; tall = s["format"] == "short"; draw(shot, "short", 1080, 1920, "9x16").save(d / "thumbnail_9x16_polos.png"); write(Image.open(d / "thumbnail_9x16_polos.png"), th["text"], (.06, .68, .94, .86), 2, 189).save(d / "thumbnail_9x16.png")
    # three different ideas for YouTube's "Test & compare": words below, face on the right with words on the left, and the picture alone from nearer
    write(draw(shot, "long", 1280, 720, "16x9"), th["text"], (.05, .74, .87, .95), 1, 132).save(d / "thumbnail_A.png")
    if not tall: wide = draw(shot, "long", 1920, 720, "B"); write(wide.crop((110, 0, 1390, 720)), words_[0], (.03, .12, .47, .88), 3, 150).save(d / "thumbnail_B.png"); near = dict(shot, cam={**shot["cam"], "type": "medium" if shot["cam"]["type"] in ("close", "crash") else "close"}); draw(near, "long", 1280, 720, "C").save(d / "thumbnail_C.png")
    made = "\n".join([f"# {y['titles'][0]}", "", "Dibuat dengan RicksClips Studio. Ide, naskah, dan adegan ditulis dengan bantuan AI atas arahan pemilik kanal. Sumbernya dibuka dan diperiksa. Gambarnya digambar oleh program di komputer sendiri, suaranya suara komputer." if idn else "Made with RicksClips Studio. Idea, script and scenes were written with the help of AI under the direction of the owner of the channel. The sources were opened and checked. The pictures are drawn by the program on the own computer, the voices are computer voices.", "", ("Yang baru di video ini: " if idn else "What is new here: ") + s["research"].get("angle", ""), "", ("Rekaan: " if idn else "Invented: ") + (s["research"].get("invented") or "-"), "", "Sumber:" if idn else "Sources:", *[f"- {x['title']}: {x['url']} ({x['confirms']})" for x in s["research"]["sources"]]])
    for name, t in (("title.txt", "\n".join(y["titles"])), ("description.txt", desc), ("tags.txt", ", ".join(y["tags"])), ("pinned_comment.txt", y["pinned_comment"]), ("subtitles_" + s["lang"] + ".srt", "\n".join(srt)), ("script.txt", "\n".join(f"{l['who']}: {l['text']}" for l in s["lines"])), ("how_it_was_made.md", made), ("before_upload.md", upload_sheet(s, a.slug))): (d / name).write_text(t + "\n", encoding="utf-8")
    print(f"YouTube pack: {rel(d)}: " + ", ".join(sorted(p.name for p in d.iterdir())))


def upload_sheet(s, slug):
    """Everything that is set at the upload, and what is read two days later."""
    y = s["youtube"]; tall = s["format"] == "short"; en = s["lang"] == "en"; lang = "Inggris" if en else "Indonesia"
    return f"""# {y['titles'][0]}

## Sebelum mengunggah
- [ ] Tonton {slug}_final.mp4 sampai habis dengan suara
- [ ] Buka setiap sumber di description.txt sekali lagi
- [ ] Bagian rekaan jujur: {s['research'].get('invented', '')}

## Isi di YouTube
- [ ] Judul: baris pertama title.txt. Deskripsi, tag, dan subtitle dari folder ini
- [ ] {"Sampul (di aplikasi YouTube di HP): geser ke detik 0, bingkai pertama film. Jangan biarkan YouTube memilih sendiri" if tall else "Thumbnail: pakai 'Uji & bandingkan' dengan thumbnail_A, thumbnail_B, dan thumbnail_C. YouTube memilih pemenangnya dari waktu tonton"}
- [ ] Penonton: 'Tidak, ini bukan konten anak-anak'
- [ ] Bahasa video dan bahasa judul: {lang}. Kategori: Pendidikan
- [ ] Konten yang diubah atau sintetis: jawab sendiri dengan jujur (suara dibuat komputer, gambar animasi)
- [ ] {"Video terkait: tautkan ke video panjang atau Short lain dengan tema yang sama" if tall else "Layar akhir: video berikutnya dengan tema yang sama; bab dari deskripsi"}
- [ ] Visibilitas: 'Tidak publik' dulu. Tunggu kualitas HD dan pemeriksaan hak cipta selesai, cek di HP, baru 'Publik'
- [ ] Sematkan komentar dari pinned_comment.txt

## Dua hari kemudian
- [ ] Analytics > Interaksi: catat tiga angka. Masih menonton di detik {"15" if tall else "30"}, rata-rata persentase ditonton, dan {"menonton dibanding menggeser" if tall else "rasio klik-tayang"}
- [ ] `python studio.py learn --video "{y['titles'][0]}" --s15 .. --apv ..{" --stayed .." if tall else ""}`
- [ ] Sepi? Tetap unggah video berikutnya, dan ubah satu hal saja: yang disebut nomor 1 oleh perintah itu
"""


def make(a): story(a.slug).get("joined") or voice(a); look(a); render(a); pack(a)
def join(a):
    """Own Shorts as one long video: drawn again in 16:9, with the voices they have."""
    import join as J, story as S; p = ROOT / "episodes" / a.slug / "story.json"; p.exists() and not json.loads(p.read_text(encoding="utf-8")).get("joined") and die(f"{rel(p)} already exists and is another story")
    try: s, sec = J.write(a.slug, a.episodes, a.title)
    except (ValueError, FileNotFoundError, KeyError) as e: die(f"these episodes cannot be joined: {e}")
    print(f"{rel(p)}: {len(a.episodes)} stories, {sec / 60:.1f} minutes. Collections that worked last 8 to 22 minutes."); print(f"Next: python studio.py check {a.slug}, look, render and pack. Write a title of your own for the whole collection (youtube.titles) before you pack it.")
def install(a): sys.path.append(str(ROOT / "tools")); import install_ai; install_ai.install(a.dry)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sb = ap.add_subparsers(dest="c", required=True)
    for n in ("doctor", "guide", "learn", "topics", "ideas", "read", "new", "check", "voice", "look", "preview", "render", "pack", "make", "join", "install"):
        p = sb.add_parser(n); n in ("doctor", "guide", "learn", "topics", "ideas", "read", "install") or p.add_argument("slug"); n == "install" and p.add_argument("--dry", action="store_true", help="only say what would change"); n == "read" and (p.add_argument("url"), p.add_argument("--find", help="start near this word"), p.add_argument("--chars", type=int, default=6000)); n in ("topics", "ideas", "new") and (p.add_argument("--lang", default="id", choices=("id", "en")), p.add_argument("--format", default="short", choices=("short", "long"))); n == "topics" and p.add_argument("--channel", action="append", help="one more channel to read (handle or UC...)"); n in ("voice", "make") and p.add_argument("--engine", choices=("auto", "gemini", "edge")); n in ("render", "make") and (p.add_argument("--minutes", type=float, default=0, help="pause after this long; run again to continue"), p.add_argument("--quality", type=int, default=16, help="pictures averaged per frame: 8 draft, 16 normal, 32 very smooth"), p.add_argument("--small", action="store_true", help="720 x 1280 instead of 1080 x 1920, for a slow computer"))
        n == "join" and (p.add_argument("episodes", nargs="+"), p.add_argument("--title")); n == "ideas" and (p.add_argument("file"), p.add_argument("--offline", action="store_true")); n == "learn" and [p.add_argument(x, **k) for x, k in (("--channel", dict(help="own channel, once: UC... or handle")), ("--csv", dict(help="the table exported from YouTube Studio")), ("--video", dict(help="a title or id, with the figures below")), ("--s15", dict(type=float, help="percent still watching at second 15")), ("--apv", dict(type=float, help="average percentage viewed")), ("--stayed", dict(type=float, help="percent that stayed to watch")))]
    a = ap.parse_args(); ok = globals()[a.c](a); sys.exit(1 if a.c == "doctor" and not ok else 0)
