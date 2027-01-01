#!/usr/bin/env python3
"""RicksClips Studio v19 - one command for every AI and every computer.

  python studio.py doctor                      what this computer has and what is missing
  python studio.py guide                       how to make a video, step by step (read this first)
  python studio.py research [--lang id]        what is going viral and why; writes plans/research.json
  python studio.py new <slug> [--format long]  start a story file
  python studio.py check <slug>                is the story true, new, varied, and tied to the words?
  python studio.py voice <slug>                acted narration with word timing
  python studio.py look <slug>                 every shot as a picture, measured and checked, before rendering
  python studio.py preview <slug>              play the film at once in your browser, with sound, without rendering
  python studio.py render <slug>               the film (stops and resumes safely)
  python studio.py pack <slug>                 title, description, tags, subtitles, thumbnails, sources
  python studio.py make <slug>                 check, voice, look, render and pack in one go

Needs Python, FFmpeg and Chrome or Edge. No Blender, no Node, nothing to compile."""
import argparse, json, os, platform, re, shutil, statistics, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent; S19 = ROOT / "tools/studio_v19"; sys.path[:0] = [str(S19)]
for o in (sys.stdout, sys.stderr):
    try: o.reconfigure(encoding="utf-8", errors="replace")       # Windows consoles cannot print every character
    except Exception: pass
PY = sys.executable; ENV = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}; CHANNELS = ("RicksClips3000", "SegmentZero", "BackwardsBrillianceTV"); EXAMPLE = "episodes/gajah_penguji_jembatan/story.json"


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
    shutil.which("yt-dlp") or opt.append("yt-dlp: needed only for 'research --format long'")
    for x in opt: print("optional:", x)
    for x in bad: print("MISSING :", x)
    print("READY" if not bad else "NOT READY: install what is missing, then run doctor again"); return not bad


def guide(a=None):
    import story as S; V = S.V; print((S19 / "GUIDE.md").read_text(encoding="utf-8")); print("\n## Words you can use\n")
    for k, v in (("feel (voice of a line)", S.FEELS), ("feel (face)", V["feel"]), ("do, people", [x for x in V["act"] if x not in V["gag"] and x not in V["duo"]]), ("do, movement jokes alone", V["gag"]), ("do, movement jokes with somebody (needs \"with\")", V["duo"]), ("do, animals", V["animal_act"]), ("do, vehicles and things", V["thing_act"]), ("camera type", V["camera"]), ("marks", V["mark"]), ("fx", V["fx"]), ("frame", V["frame"]), ("place kind", V["place"]), ("time", V["time"]), ("weather", [x for x in S.WEATHER if x]), ("vehicle kind", V["vehicle"]), ("object kind", V["object"]), ("object model (scanned)", V["model"]), ("animal kind", V["animal"]), ("hair", V["hair"]), ("hat", V["hat"]), ("top", V["top"]), ("hold", V["prop"]), ("glasses", ("round", "square", "sun", "goggles", "half", "gold", "monocle", "patch")), ("beard", ("full", "goatee", "long", "stubble")), ("mustache", ("classic", "walrus", "handlebar")), ("sfx", S.SFX), ("build shapes", S.SHAPES), ("label look", V["look"]), ("kit, mounted (at = its middle)", [x for x in V["kit"] if x not in V["stands"]]), ("kit, standing (at = the spot it stands on)", V["stands"]), ("m, surfaces", V["surface"])): print(f"- **{k}**: {', '.join(v)}")


def research(a):
    """Titles and view counts only. It shows which stories break out on each channel; choosing and checking the new story is the writer's job."""
    from concurrent.futures import ThreadPoolExecutor; import urllib.request; U = {"thousand": 1e3, "million": 1e6, "billion": 1e9, "K": 1e3, "M": 1e6, "B": 1e9}; why = {}
    def get(c):
        try:
            if a.format == "long":
                y = shutil.which("yt-dlp")
                if not y: raise RuntimeError("yt-dlp is not installed (pip install yt-dlp)")
                r = run(y, "--flat-playlist", "-J", "--playlist-end", "60", f"https://www.youtube.com/@{c}/videos", capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=70); return c, [(e.get("title", ""), e.get("view_count") or 0, e["id"]) for e in json.loads(r.stdout)["entries"]]
            h = urllib.request.urlopen(urllib.request.Request(f"https://www.youtube.com/@{c}/shorts?hl=en", headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en"}), timeout=30).read().decode("utf-8", "replace"); L, seen = [], set()
            for m in re.finditer(r'"accessibilityText":"((?:[^"\\]|\\.)*?), ([\d.,]+)( thousand| million| billion)? views? - play Short"(.{0,1500}?)"videoId":"([\w-]{11})"', h):
                if m[5] not in seen: seen.add(m[5]); L.append((json.loads('"' + m[1] + '"'), int(float(m[2].replace(",", "")) * U.get((m[3] or "").strip(), 1)), m[5]))
            if not L: raise RuntimeError("the page had no list (YouTube may be asking for consent)")
            return c, L
        except Exception as e: why[c] = f"{type(e).__name__}: {str(e)[:140]}"; return c, []
    with ThreadPoolExecutor(4) as ex: got = list(ex.map(get, list(CHANNELS) + (a.channel or [])))
    out = []
    for c, L in got:
        v = [x[1] for x in L if x[1]]
        if not v: print(f"@{c}: could not be read ({why.get(c, 'no view counts')})"); continue
        m = statistics.median(v); print(f"\n@{c}: median {m:,.0f} views over {len(v)} videos")
        for t, n, i in sorted(L, key=lambda x: -x[1])[:8]: print(f"  {n:>12,}  {n / m:4.1f}x  {t}"); out.append(dict(url=f"https://www.youtube.com/watch?v={i}", title=t, views=n, times_median=round(n / m, 1), channel=c))
    if not out: die("no channel could be read. Open their Shorts pages in a browser and note titles and views yourself: " + ", ".join("https://www.youtube.com/@" + c + "/shorts" for c in CHANNELS))
    (ROOT / "plans").mkdir(exist_ok=True); (ROOT / "plans/research.json").write_text(json.dumps(dict(at=time.strftime("%Y-%m-%d"), outliers=out), indent=1, ensure_ascii=False), encoding="utf-8"); import story as S; print("\nAlready told here:", "; ".join(h["title"] for h in S.used()["episodes"]) or "nothing yet"); print("\nNext: watch or read 3 of these, write down WHY they work (who is mocked, what is at stake, how it turns).\nThen find a different true story with the same engine, and confirm it on at least 2 independent websites.\nDo not retell or translate one of these titles: 'check' rejects it.")


def new(a):
    d = ROOT / "episodes" / a.slug; p = d / "story.json"; p.exists() and die(f"{rel(p)} already exists"); (d / "audio").mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(dict(title="", lang=a.lang, format=a.format, setup_word="", research=dict(references=[dict(url="", title="", views=0, why_it_works="")] * 3, sources=[dict(url="", title="", confirms="")] * 2, angle="", invented=""), cast={}, vehicles={}, objects={}, places={}, lines=[], youtube=dict(titles=[], description="", tags=[], hashtags=[], pinned_comment="", thumbnail=dict(line=0, text="", highlight=""))), indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Created {rel(p)}. Fill it in (see: python studio.py guide), using {EXAMPLE} as the pattern, then: python studio.py check {a.slug}")


def check(a, quiet=False):
    import story as S; s = story(a.slug)
    try: E, W = S.check(s, a.slug)
    except Exception as e: die(f"the story has an unexpected shape ({type(e).__name__}: {e}). Compare it with {EXAMPLE}")
    for x in W: print("note :", x)
    for x in E: print("FIX  :", x)
    if E: die(f"{len(E)} thing(s) to fix in story.json")
    n = sum(len(S.words(l["text"])) for l in s["lines"]); print(f"OK: {n} words, {sum(len(l['shots']) for l in s['lines'])} shots, {len(s['cast'])} characters, {len(s['places'])} places; nothing repeated from earlier videos"); return s


def voice(a):
    check(a); r = run(PY, S19 / "voice.py", a.slug, *(["--engine", a.engine] if getattr(a, "engine", None) else [])); r.returncode and die("the voice step failed")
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
    th = y["thumbnail"]; l = s["lines"][th["line"]]; shot = {k: v for k, v in (th.get("shot") or l["shots"][0]).items() if k not in ("from_word", "marks", "frame") or th.get("shot")}
    for shape, fmt, (WW, HH), cy, sz in (("9x16", "short", (1080, 1920), .745, .175), ("16x9", "long", (1280, 720), .74, .19)):
        t = {**s, "format": fmt, "slug": a.slug, "lines": [dict(who="Narrator", feel=l["feel"], text="a b c d e f", shots=[shot])]}; got = {}; session(dict(slug=a.slug, story=t, words=False, captions=False, mode="shots", at=[.5], w=WW, h=HH, samples=32, q=.97), on_file=got.__setitem__); f = work(a.slug) / f"thumb_{shape}.jpg"; f.write_bytes(next(iter(got.values()))); im = Image.open(f).convert("RGB"); dr = ImageDraw.Draw(im); hl = S.words(th.get("highlight", "").upper()); L = th["text"].upper().split(); L = [L] if shape == "16x9" or len(L) < 2 else [L[:(len(L) + 1) // 2], L[(len(L) + 1) // 2:]]; fnt = str(ROOT / "public/fonts/Montserrat-ExtraBold.ttf")
        for n, row in enumerate(L):
            t = " ".join(row); F = next(F for z in range(int(min(WW, HH) * sz), 20, -3) for F in (ImageFont.truetype(fnt, z),) if dr.textlength(t, font=F) < WW * .90); x = (WW - dr.textlength(t, font=F)) / 2; yy = HH * cy + n * F.size * 1.04
            for z in row: dr.text((x, yy), z, font=F, fill=(255, 214, 40) if z.strip("!?.,") in [h.strip("!?.,") for h in hl] else (255, 255, 255), anchor="lm", stroke_width=max(6, F.size // 10), stroke_fill=(14, 10, 18)); x += dr.textlength(z + " ", font=F)
        im.save(d / f"thumbnail_{shape}.png")
    for name, t in (("title.txt", "\n".join(y["titles"])), ("description.txt", desc), ("tags.txt", ", ".join(y["tags"])), ("pinned_comment.txt", y["pinned_comment"]), ("subtitles_" + s["lang"] + ".srt", "\n".join(srt)), ("script.txt", "\n".join(f"{l['who']}: {l['text']}" for l in s["lines"])), ("before_upload.md", f"# {y['titles'][0]}\n\n- [ ] Watch the whole film with sound: {a.slug}_final.mp4\n- [ ] Facts: open every source once more\n- [ ] Invented parts are honest: {s['research'].get('invented', '')}\n- [ ] Title from title.txt (first line), description, tags, subtitles, thumbnail\n- [ ] Pin the comment from pinned_comment.txt\n- [ ] Answer YouTube's question about altered or synthetic content yourself (the voice is computer-made)\n- [ ] Upload as unlisted first, check it on a phone, then publish\n")): (d / name).write_text(t + "\n", encoding="utf-8")
    print(f"YouTube pack: {rel(d)}: " + ", ".join(sorted(p.name for p in d.iterdir())))


def make(a): voice(a); look(a); render(a); pack(a)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sb = ap.add_subparsers(dest="c", required=True)
    for n in ("doctor", "guide", "research", "new", "check", "voice", "look", "preview", "render", "pack", "make"):
        p = sb.add_parser(n); n in ("doctor", "guide", "research") or p.add_argument("slug"); n in ("research", "new") and (p.add_argument("--lang", default="id", choices=("id", "en")), p.add_argument("--format", default="short", choices=("short", "long"))); n == "research" and p.add_argument("--channel", action="append"); n in ("voice", "make") and p.add_argument("--engine", choices=("auto", "gemini", "edge")); n in ("render", "make") and (p.add_argument("--minutes", type=float, default=0, help="pause after this long; run again to continue"), p.add_argument("--quality", type=int, default=16, help="pictures averaged per frame: 8 draft, 16 normal, 32 very smooth"), p.add_argument("--small", action="store_true", help="720 x 1280 instead of 1080 x 1920, for a slow computer"))
    a = ap.parse_args(); ok = globals()[a.c](a); sys.exit(1 if a.c == "doctor" and not ok else 0)
