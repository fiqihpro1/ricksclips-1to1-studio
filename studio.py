#!/usr/bin/env python3
"""RicksClips Studio v18 - one command for every AI and every computer.

  python studio.py doctor                      what this computer has and what is missing
  python studio.py guide                       how to make a video, step by step (read this first)
  python studio.py research [--lang id]        what is going viral and why; writes plans/research.json
  python studio.py new <slug> [--format long]  start a story file
  python studio.py check <slug>                is the story true, new, varied and watchable?
  python studio.py voice <slug>                acted narration with word timing
  python studio.py look <slug>                 one picture per shot, before rendering
  python studio.py render <slug>               the film (stops and resumes safely)
  python studio.py pack <slug>                 title, description, tags, subtitles, thumbnail, sources
  python studio.py make <slug>                 check, voice, look, render and pack in one go
"""
import argparse, json, os, platform, re, shutil, statistics, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent; V18, V17 = ROOT / "tools/studio_v18", ROOT / "tools/studio_v17"; sys.path[:0] = [str(V18), str(V17)]
for o in (sys.stdout, sys.stderr):
    try: o.reconfigure(encoding="utf-8", errors="replace")       # Windows consoles cannot print every character
    except Exception: pass
PY = sys.executable; ENV = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
CHANNELS = ("RicksClips3000", "SegmentZero", "BackwardsBrillianceTV")


def die(m): print("STOP:", m); sys.exit(1)
def run(*a, **k): return subprocess.run([str(x) for x in a], cwd=ROOT, env=ENV, **k)
def story(slug):
    p = ROOT / "episodes" / slug / "story.json"
    if not p.exists(): die(f"{p.relative_to(ROOT)} not found. Start with: python studio.py new {slug}")
    try: return json.loads(p.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e: die(f"story.json is not valid JSON: {e}")


def blender():
    c = [os.environ.get("BLENDER", ""), shutil.which("blender") or "", "/Applications/Blender.app/Contents/MacOS/Blender", "/snap/bin/blender"] + [str(p) for b in (os.environ.get("ProgramFiles", "C:/Program Files"),) for p in sorted(Path(b, "Blender Foundation").glob("Blender */blender.exe"), reverse=True)] if platform.system() == "Windows" else [os.environ.get("BLENDER", ""), shutil.which("blender") or "", "/Applications/Blender.app/Contents/MacOS/Blender", "/snap/bin/blender"]
    return next((x for x in c if x and Path(x).exists()), None)


def ram():
    try:
        if platform.system() == "Windows":
            import ctypes
            class M(ctypes.Structure): _fields_ = [("l", ctypes.c_ulong), ("p", ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in "abcdefg"]
            m = M(); m.l = ctypes.sizeof(M); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.a / 2 ** 30
        if platform.system() == "Darwin": return int(subprocess.check_output(["sysctl", "-n", "hw.memsize"])) / 2 ** 30
        return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 2 ** 30
    except Exception: return 8.


def plan():
    """How hard to push this computer: weaker machines do the same film, only slower."""
    r, c = ram(), os.cpu_count() or 4; return dict(ram=round(r, 1), cores=c, blenders=1 if r < 11 else 2 if r < 30 else 3, finishers=max(1, min(c // 4, int(r // 4), 6)), painters=max(1, min(c // 2, int(r // 2.5), 8)))


def doctor(a=None):
    bad = []; p = plan(); print(f"System   {platform.system()} {platform.release()}, {p['cores']} cores, {p['ram']} GB memory -> {p['blenders']} render worker(s)")
    print(f"Python   {platform.python_version()}"); sys.version_info >= (3, 10) or bad.append("Python 3.10 or newer")
    for m, n in (("numpy", "numpy"), ("cv2", "opencv-python"), ("PIL", "pillow"), ("scipy", "scipy"), ("soundfile", "soundfile"), ("numba", "numba")):
        try: __import__(m)
        except Exception: bad.append(f"pip install {n}")
    for t, w in (("ffmpeg", "https://ffmpeg.org/download.html"),): print(f"{t:8s} {shutil.which(t) or 'MISSING'}"); shutil.which(t) or bad.append(f"{t}: {w}")
    b = blender(); print("Blender ", b or "MISSING"); b or bad.append("Blender 5.0 or newer from blender.org (or set BLENDER=/path/to/blender)")
    if b:
        v = subprocess.run([b, "--version"], capture_output=True, text=True).stdout.split("\n")[0]; print("        ", v); n = re.search(r"(\d+)\.", v)
        if n and int(n[1]) < 5: bad.append("Blender 5.0 or newer: " + v + " is too old")
    print("Sounds  ", "library" if (ROOT / "assets/sfx").exists() and (ROOT / "assets/bgm").exists() else "built-in (the program makes its own sounds and music)")
    opt = []; sys.path.insert(0, str(ROOT / "tools"))
    try: import make_voice; key = bool(make_voice.load_gemini_api_key())
    except Exception: key = bool(os.environ.get("GEMINI_API_KEY"))
    print("Voice   ", "Gemini (acted)" if key else "no GEMINI_API_KEY"); key or opt.append("GEMINI_API_KEY in .env for an acted voice; without it: pip install edge-tts (less expressive)")
    for m, n in (("faster_whisper", "faster-whisper: exact word timing; without it timing is estimated"), *((("google.genai", "google-genai"),) if key else ())):
        try: __import__(m)
        except Exception: opt.append("pip install " + n)
    shutil.which("yt-dlp") or opt.append("yt-dlp: needed only for 'research'")
    for x in opt: print("optional:", x)
    for x in bad: print("MISSING :", x)
    print("READY" if not bad else "NOT READY: install what is missing, then run doctor again"); return not bad


def guide(a=None): print((V18 / "GUIDE.md").read_text(encoding="utf-8")); import story as S, recipes as R, animals as AN; print("\n## Words you can use\n"); [print(f"- **{k}**: {', '.join(x or '(empty)' for x in v)}") for k, v in (("feel", S.FEELS), ("do", S.DOES), ("camera type", S.CAMS), ("place kind", R.PLACES), ("vehicle kind", R.VEHICLES), ("object kind", R.OBJECTS), ("animal kind", AN.KINDS), ("hair", S.HAIR), ("hat", S.HATS), ("top", S.TOPS), ("glasses", ("", "round", "square", "sun", "goggles", "patch")), ("beard", ("", "full", "goatee")), ("sfx", S.SFX), ("fx", ("dust", "smoke", "steam", "splash", "sand", "snow")), ("build shapes", S.SHAPES))]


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
    (ROOT / "plans").mkdir(exist_ok=True); (ROOT / "plans/research.json").write_text(json.dumps(dict(at=time.strftime("%Y-%m-%d"), outliers=out), indent=1, ensure_ascii=False), encoding="utf-8")
    u = ROOT / "plans/used_assets.json"; d = json.loads(u.read_text(encoding="utf-8"))["episodes"] if u.exists() else []
    print("\nAlready told here:", "; ".join(h["title"] for h in d) or "nothing yet"); print("\nNext: watch or read 3 of these, write down WHY they work (who is mocked, what is at stake, how it turns).\nThen find a different true story with the same engine, and confirm it on at least 2 independent websites.\nDo not retell or translate one of these titles: 'check' rejects it.")


def new(a):
    d = ROOT / "episodes" / a.slug; p = d / "story.json"; p.exists() and die(f"{p.relative_to(ROOT)} already exists"); (d / "audio").mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(dict(title="", lang=a.lang, format=a.format, setup_word="", research=dict(references=[dict(url="", title="", views=0, why_it_works="")] * 3, sources=[dict(url="", title="", confirms="")] * 2, angle="", invented=""), cast={}, vehicles={}, objects={}, places={}, lines=[], youtube=dict(titles=[], description="", tags=[], hashtags=[], pinned_comment="", thumbnail=dict(line=0, text="", highlight=""))), indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Created {p.relative_to(ROOT)}. Fill it in (see: python studio.py guide), using episodes/gajah_penguji_jembatan/story.json as the pattern, then: python studio.py check {a.slug}")


def check(a, quiet=False):
    import story as S; s = story(a.slug)
    try: E, W = S.check(s, a.slug)
    except Exception as e: die(f"the story has an unexpected shape ({type(e).__name__}: {e}). Compare it with episodes/gajah_penguji_jembatan/story.json")
    for x in W: print("note :", x)
    for x in E: print("FIX  :", x)
    if E: die(f"{len(E)} thing(s) to fix in story.json")
    n = sum(len(S.words(l["text"])) for l in s["lines"]); print(f"OK: {n} words, {sum(len(l['shots']) for l in s['lines'])} shots, {len(s['cast'])} characters, {len(s['places'])} places; nothing repeated from earlier videos"); return s


def voice(a):
    check(a); r = run(PY, V18 / "voice.py", a.slug, *(["--engine", a.engine] if getattr(a, "engine", None) else [])); r.returncode and die("the voice step failed")
    i = json.loads((ROOT / f"episodes/{a.slug}/audio/voice_info.json").read_text()); m = i["measured"]; flat = m["range80"] < 11 or m["loud_range"] < 12; print(f"Voice: pitch range {m['range80']} semitones (references 12.5-15.8), loudness range {m['loud_range']} dB (15.4-19.8), {i['words_per_s']} words/s", "-> FLAT" if flat else "-> lively")
    if flat and i["engine"] == "gemini": die("the narration is flat. Use stronger and more varied 'feel' values, then run voice again")
    if flat: print("note : this free voice cannot act much. Add GEMINI_API_KEY for a livelier one")


def W_(slug): return ROOT / "out/v18" / slug
def textures(): run(PY, V17 / "textures.py", ROOT / "out/v17_cache/tex", check=True); run(PY, V18 / "grounds.py", ROOT / "out/v17_cache/tex", check=True)


def smooth(work):
    """Camera motion inside each shot, measured before rendering: no jumps, no jitter."""
    import math, numpy as np; d = json.loads((work / "timeline.json").read_text()); F = d["frames"]; c = json.loads((work / "cues.json").read_text()); bad = []
    for q in c["shots"]:
        P = [F[str(f)]["cam"] for f in range(q["a"], q["b"]) if str(f) in F]
        if len(P) < 5: continue
        v = np.array([np.array(t) - np.array(p) for p, t, _, _ in P]); L = np.linalg.norm(v, axis=1); u = v / L[:, None]; ang = np.degrees(np.arccos(np.clip((u[1:] * u[:-1]).sum(1), -1, 1))); mv = np.linalg.norm(np.diff(np.array([p for p, *_ in P]), axis=0), axis=1) / L[1:] * 57.3; j = max(np.abs(np.diff(ang)).max(), np.abs(np.diff(mv)).max())
        if j > .42: bad.append((q["a"], round(float(j), 2)))
    return bad


def compile_(slug, frames=(), work=None): ENV["STUDIO_PAINTERS"] = str(plan()["painters"]); w = work or W_(slug); r = run(PY, V18 / "compile.py", slug, w, *frames); r.returncode and die("the scenes could not be built"); return w


def blend(work, lists, scale, redo=False):
    b = blender() or die("Blender is missing. Run: python studio.py doctor"); ps = []
    for k, L in enumerate(lists): (work / f"worker_{k}").write_text("running"); ps.append((k, subprocess.Popen([b, "-b", "--factory-startup", "-P", str(V18 / "render18.py"), "--", str(work), str(scale), ",".join(map(str, L))] + (["--redo"] if redo else []), stdout=open(work / f"log_{k}.txt", "w"), stderr=subprocess.STDOUT, cwd=ROOT, env=ENV)))
    return ps


def sheet(work, frames, out, cols=6):
    import cv2, numpy as np; I = [cv2.imread(str(work / "png" / f"{f:05d}.png")) for f in frames]; I = [i for i in I if i is not None]
    if not I: return None
    h, w = I[0].shape[:2]; k = 300 / min(h, w); I = [cv2.resize(i, (int(w * k), int(h * k)), interpolation=cv2.INTER_AREA) for i in I]; I += [I[0] * 0] * (-len(I) % cols); cv2.imwrite(str(out), np.vstack([np.hstack(I[i:i + cols]) for i in range(0, len(I), cols)])); return out


def look(a):
    check(a); textures(); w = ROOT / "out/v18" / (a.slug + "_look"); compile_(a.slug, work=w, frames=[0]); q = json.loads((w / "cues.json").read_text())["shots"]; fr = sorted({int(x["a"] + (x["b"] - x["a"]) * .72) for x in q} | {0}); compile_(a.slug, work=w, frames=fr); n = plan()["blenders"]; ps = blend(w, [fr[i::n] for i in range(n)], 45, True); [p.wait() for _, p in ps]
    if any(p.returncode or "Traceback" in (w / f"log_{k}.txt").read_text(errors="replace") for k, p in ps): print((w / "log_0.txt").read_text(errors="replace")[-1500:]); die("the preview failed")
    run(PY, V17 / "post.py", w, check=True); o = sheet(w, fr, ROOT / f"episodes/{a.slug}/look.png"); print(f"Open {o.relative_to(ROOT)} and check every shot: is the face readable, is anything cut off, hidden or floating? Fix 'at', 'cam' or 'do' in story.json and look again.")


def render(a):
    check(a); (ROOT / f"episodes/{a.slug}/audio/words.json").exists() or die(f"no narration yet. Run: python studio.py voice {a.slug}"); textures(); w = compile_(a.slug); b = smooth(w); b and die(f"camera jolts at frames {b}. Report this: the camera code should never do this"); print("Camera: smooth in every shot")
    import hashlib; h = hashlib.sha1((w / "timeline.json").read_bytes()).hexdigest(); st = w / "made_from.txt"; (w / "png").mkdir(exist_ok=True); old = json.loads(st.read_text()) if st.exists() else {}; F = json.loads((w / "timeline.json").read_text())["frames"]; now = {k: hashlib.sha1(json.dumps(v, sort_keys=True).encode()).hexdigest()[:10] for k, v in F.items()}
    for k, v in now.items():                            # a frame is redone only when its own content changed
        p = w / "png" / f"{int(k):05d}.png"
        if p.exists() and old.get(k) != v: p.unlink()
    [p.unlink() for p in (w / "png").glob("*.png") if p.stem.lstrip("0") not in now and p.stem != "00000"]; st.write_text(json.dumps(now)); N = len(F); n = plan(); size = a.chunk; t0 = time.time()
    while True:
        miss = [f for f in range(N) if not (w / "png" / f"{f:05d}.png").exists()]
        if not miss: break
        c = miss[:size]; run(PY, V18 / "compile.py", "--paint", w, ",".join(map(str, c)), check=True); ps = blend(w, [c[i::n["blenders"]] for i in range(n["blenders"])], 100); r = run(PY, V17 / "post.py", w, "--watch", N - len(miss) + len(c), stdout=subprocess.DEVNULL); [p.wait() for _, p in ps]; left = sum(not (w / "png" / f"{f:05d}.png").exists() for f in range(N))
        if left == len(miss): print((w / "log_0.txt").read_text(errors="replace")[-1500:]); die("no frame was finished; see the log above")
        print(f"  {N - left}/{N} frames, {(time.time() - t0) / 60:.1f} min", flush=True)
        if a.minutes and (time.time() - t0) / 60 >= a.minutes and left: print(f"PAUSED: run the same command again to continue ({left} frames left)"); sys.exit(3)
    d = ROOT / f"episodes/{a.slug}/out"; d.mkdir(exist_ok=True); run(PY, V18 / "mix18.py", a.slug, w, w / "mix.wav", check=True); o = d / f"{a.slug}_final.mp4"
    run("ffmpeg", "-v", "error", "-y", "-framerate", "30", "-start_number", "0", "-i", w / "png/%05d.png", "-i", w / "mix.wav", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-maxrate", "24M", "-bufsize", "48M", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-af", "apad", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", o, check=True)
    q = json.loads((w / "cues.json").read_text())["shots"]; sheet(w, sorted({int(x["a"] + (x["b"] - x["a"]) * p) for x in q for p in (.1, .5, .9)}), d / "contact_sheet.jpg", 9); run(PY, ROOT / "checkers/reference_gate.py", o); import story as S; S.remember(story(a.slug), a.slug); print(f"Film: {o.relative_to(ROOT)}\nLook at {(d / 'contact_sheet.jpg').relative_to(ROOT)} and listen to the film before you call it finished.")


def pack(a):
    s = check(a); import story as S, cv2, numpy as np; from PIL import Image, ImageDraw, ImageFont; d = ROOT / f"episodes/{a.slug}/youtube"; d.mkdir(exist_ok=True); y = s["youtube"]; idn = s["lang"] == "id"; w = W_(a.slug); cp = w / "cues.json"; cp.exists() or die(f"render first: python studio.py render {a.slug}"); c = json.loads(cp.read_text()); W = json.loads((ROOT / f"episodes/{a.slug}/audio/words.json").read_text(encoding="utf-8"))
    desc = y["description"].strip() + "\n\n"
    if s["format"] == "long" and y.get("chapters"): desc += "\n".join(f"{int(c['spans'][q['line']][0] / 30) // 60:02d}:{int(c['spans'][q['line']][0] / 30) % 60:02d} {q['title']}" for q in y["chapters"]) + "\n\n"
    desc += ("Sumber:\n" if idn else "Sources:\n") + "\n".join(f"- {x['title']}: {x['url']}" for x in s["research"]["sources"]) + "\n\n" + " ".join(y["hashtags"]); T = lambda t: f"{int(t // 3600):02d}:{int(t // 60) % 60:02d}:{int(t) % 60:02d},{int(t * 1000) % 1000:03d}"; srt, i, n = [], 0, 1
    for l in s["lines"]:
        k = len(S.words(l["text"])); q = W[i:i + k]; i += k
        for j in range(0, k, 7): z = q[j:j + 7]; srt.append(f"{n}\n{T(z[0]['a'])} --> {T(z[-1]['b'])}\n{' '.join(x['w'] for x in z)}\n"); n += 1
    th = y["thumbnail"]
    for shape, fmt, (WW, HH), cy, sz in (("9x16", "short", (1080, 1920), .745, .175), ("16x9", "long", (1280, 720), .74, .19)):
        w = ROOT / "out/v18" / f"{a.slug}_thumb_{shape}"; ENV["STUDIO_THUMB"] = fmt; compile_(a.slug, work=w, frames=[30]); ps = blend(w, [[30]], 100, True); [q.wait() for _, q in ps]; del ENV["STUDIO_THUMB"]; run(PY, V17 / "post.py", w, check=True); f = w / "png/00030.png"; f.exists() or die("the thumbnail could not be drawn; see " + str(w / "log_0.txt")); im = Image.open(f).convert("RGB").resize((WW, HH), Image.LANCZOS); dr = ImageDraw.Draw(im); hl = S.words(th.get("highlight", "").upper()); L = th["text"].upper().split(); L = [L] if shape == "16x9" or len(L) < 2 else [L[:(len(L) + 1) // 2], L[(len(L) + 1) // 2:]]; fnt = str(ROOT / "public/fonts/Montserrat-ExtraBold.ttf")
        for n, row in enumerate(L):
            t = " ".join(row); F = next(F for z in range(int(min(WW, HH) * sz), 20, -3) for F in (ImageFont.truetype(fnt, z),) if dr.textlength(t, font=F) < WW * .90); x = (WW - dr.textlength(t, font=F)) / 2; yy = HH * cy + n * F.size * 1.04
            for z in row: dr.text((x, yy), z, font=F, fill=(255, 214, 40) if z.strip("!?.,") in [h.strip("!?.,") for h in hl] else (255, 255, 255), anchor="lm", stroke_width=max(6, F.size // 10), stroke_fill=(14, 10, 18)); x += dr.textlength(z + " ", font=F)
        im.save(d / f"thumbnail_{shape}.png")
    for name, t in (("title.txt", "\n".join(y["titles"])), ("description.txt", desc), ("tags.txt", ", ".join(y["tags"])), ("pinned_comment.txt", y["pinned_comment"]), ("subtitles_" + s["lang"] + ".srt", "\n".join(srt)), ("script.txt", "\n".join(f"{l['who']}: {l['text']}" for l in s["lines"])), ("before_upload.md", f"# {y['titles'][0]}\n\n- [ ] Watch the whole film with sound: {a.slug}_final.mp4\n- [ ] Facts: open every source once more\n- [ ] Invented parts are honest: {s['research'].get('invented', '')}\n- [ ] Title from title.txt (first line), description, tags, subtitles, thumbnail\n- [ ] Pin the comment from pinned_comment.txt\n- [ ] Answer YouTube's question about altered or synthetic content yourself (the voice is computer-made)\n- [ ] Upload as unlisted first, check it on a phone, then publish\n")): (d / name).write_text(t + "\n", encoding="utf-8")
    print(f"YouTube pack: {d.relative_to(ROOT)}: " + ", ".join(sorted(p.name for p in d.iterdir())))


def make(a): voice(a); look(a); render(a); pack(a)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sb = ap.add_subparsers(dest="c", required=True)
    for n in ("doctor", "guide", "research", "new", "check", "voice", "look", "render", "pack", "make"):
        p = sb.add_parser(n); n in ("doctor", "guide", "research") or p.add_argument("slug"); n in ("research", "new") and (p.add_argument("--lang", default="id", choices=("id", "en")), p.add_argument("--format", default="short", choices=("short", "long"))); n == "research" and p.add_argument("--channel", action="append"); n in ("voice", "make") and p.add_argument("--engine", choices=("auto", "gemini", "edge")); n in ("render", "make") and (p.add_argument("--minutes", type=float, default=0, help="pause after this long; run again to continue"), p.add_argument("--chunk", type=int, default=90))
    a = ap.parse_args(); ok = globals()[a.c](a); sys.exit(1 if a.c == "doctor" and not ok else 0)
