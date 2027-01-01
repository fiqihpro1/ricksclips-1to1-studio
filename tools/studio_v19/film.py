#!/usr/bin/env python3
"""Turns a story into a film file: the browser draws the frames, FFmpeg packs them. Stops and resumes at any time.

  python tools/studio_v19/film.py <slug> [--minutes 1.5] [--draft]"""
import argparse, hashlib, json, subprocess, sys, threading, time
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path.insert(0, str(H)); import engine
SEG = 150


def stamp(slug, extra=""):
    """Changes when the story, the voice or the renderer changes, so old pieces are never mixed with new ones."""
    h = hashlib.sha1(extra.encode()); ep = ROOT / "episodes" / slug
    for f in [ep / "story.json", ep / "audio/words.json", ep / "audio/voice.wav", *sorted((H / "web").rglob("*.js")), *sorted((H / "pack").rglob("*.json"))]:
        if f.exists() and "dev" not in f.parts: h.update(f.name.encode()); h.update(f.read_bytes())
    return h.hexdigest()[:12]


class Pipe:
    """FFmpeg with a small waiting room, because frames may arrive in a slightly different order."""
    def __init__(s, path, w, h, fps, crf, preset): s.path = Path(path); s.tmp = s.path.with_suffix(".part.mp4"); s.wait = {}; s.next = None; s.lock = threading.Lock(); s.p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", str(crf), "-preset", preset, "-maxrate", "18M", "-bufsize", "36M", "-g", "30", "-bf", "2", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(s.tmp)], stdin=subprocess.PIPE)
    def put(s, i, b):
        with s.lock:
            s.wait[i] = b
            try:
                while s.next in s.wait: s.p.stdin.write(s.wait.pop(s.next)); s.next += s.step
            except OSError: raise RuntimeError("the video writer stopped (the computer may be short of memory)") from None
    def close(s, ok=True):
        try: s.p.stdin.close()
        except OSError: ok = False
        s.p.wait(); good = ok and not s.p.returncode and not s.wait
        if good: s.tmp.replace(s.path)
        else: s.tmp.unlink(missing_ok=True)
        return good


def info(slug, **kw):
    return engine.ask(dict(slug=slug, mode="info", w=270, h=480, **kw), quiet=True)


def render(slug, out, w=None, h=None, samples=16, minutes=0, crf=19, preset="medium", step=1, quiet=False, story=None, rng=None, **kw):
    """Returns (path or None when time ran out, facts). step=3 draws every third frame for quick motion checks."""
    st = story or json.loads((ROOT / "episodes" / slug / "story.json").read_text(encoding="utf-8")); tall = st.get("format", "short") == "short"; w = w or (1080 if tall else 1920); h = h or (1920 if tall else 1080); out = Path(out); D = out.parent / (out.stem + "_parts"); D.mkdir(parents=True, exist_ok=True); key = stamp(slug, f"{w}x{h}s{samples}c{crf}x{step}{sorted(kw.items())}"); t0 = time.time(); N = None; mark = D / "stamp.txt"
    if mark.exists() and mark.read_text() != key: [f.unlink() for f in D.glob("seg_*.mp4")]
    mark.write_text(key); facts = {}; job0 = dict(slug=slug, w=w, h=h, samples=samples, **kw)
    if story: job0["story"] = story
    I = info(slug, **({"story": story} if story else {})); N = I["frames"]; a0, b0 = rng or (0, N); S = [(a, min(a + SEG * step, b0)) for a in range(a0, b0, SEG * step)]; todo = [x for x in S if not (D / f"seg_{x[0]:06d}.mp4").exists()]; done = len(S) - len(todo); faults = 0
    if not quiet and done: print(f"continuing: {done} of {len(S)} pieces are ready")
    while todo:
        runs = [todo[0]]                                         # neighbouring pieces share one browser
        while len(runs) < 12 and len(runs) < len(todo) and todo[len(runs)][0] == runs[-1][1]: runs.append(todo[len(runs)])
        cur = {}; lock = threading.Lock(); stop = threading.Event()
        def frame(i, b):
            a = (i - a0) // (SEG * step) * SEG * step + a0
            with lock:
                if a not in cur: cur[a] = Pipe(D / f"seg_{a:06d}.mp4", w, h, 30 / step, crf, preset); cur[a].next = a; cur[a].step = step; cur[a].end = min(a + SEG * step, b0)
            p = cur[a]; p.put(i, b)
            if p.next >= p.end and not getattr(p, "shut", 0): p.shut = 1; p.close()
        with engine.Session(dict(job0, mode="render", range=[runs[0][0], runs[-1][1]], step=step), on_frame=frame, quiet=quiet) as s:
            while not s.done.wait(.3):
                if s.p.poll() is not None: s.error = s.error or "the browser stopped"; break
                if time.time() - s.beat > 120: s.error = "no sign of life from the renderer for 120 s"; break
                if minutes and time.time() - t0 > minutes * 60 and any(getattr(p, "shut", 0) for p in cur.values()): stop.set(); break
            facts = s.result or facts
        for p in cur.values():
            if not getattr(p, "shut", 0): p.close(False)
        if s.error and not stop.is_set():
            faults += 1
            if faults > 4 or not any(t in s.error for t in engine.AGAIN): raise RuntimeError(s.error[:3000])
            print("  drawing stopped (" + s.error.split(": ")[-1][:90] + "); going on from the last finished piece", flush=True); time.sleep(4 * faults)
        todo = [x for x in S if not (D / f"seg_{x[0]:06d}.mp4").exists()]
        if stop.is_set() and todo: return None, dict(left=len(todo), of=len(S))
    L = D / "list.txt"; L.write_text("".join(f"file 'seg_{a:06d}.mp4'\n" for a, _ in S)); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(L), "-c", "copy", str(out)], check=True); facts = {**I, **facts, "frames": N, "seconds_film": I["seconds"], "work": round(time.time() - t0, 1)}; return out, facts


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("slug"); A.add_argument("--minutes", type=float, default=0); A.add_argument("--draft", action="store_true"); A.add_argument("--out"); a = A.parse_args(); o = Path(a.out or ROOT / f"out/v19/{a.slug}{'_draft' if a.draft else ''}.mp4"); o.parent.mkdir(parents=True, exist_ok=True); r, f = render(a.slug, o, **(dict(w=540, h=960, samples=8, crf=20) if a.draft else {}), minutes=a.minutes); print("Picture:" if r else "MORE: run the same command again.", r or "", {k: v for k, v in f.items() if not isinstance(v, (list, dict))})
