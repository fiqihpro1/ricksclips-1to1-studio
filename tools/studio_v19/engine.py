#!/usr/bin/env python3
"""Opens the renderer (web/) in the computer's own browser without a window, hands it a job and collects the result.

Needs only Python and Chrome, Edge, Brave or Chromium. No Blender, no Node, nothing to compile."""
import http.server, json, os, shutil, socketserver, subprocess, sys, tempfile, threading, time, urllib.parse
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parents[1]
TYPES = {".js": "text/javascript", ".html": "text/html; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".glb": "model/gltf-binary", ".ttf": "font/ttf", ".otf": "font/otf", ".wav": "audio/wav", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".css": "text/css"}


def browser():
    """First browser that can run the renderer. STUDIO_BROWSER overrides it."""
    if os.environ.get("STUDIO_BROWSER"): return os.environ["STUDIO_BROWSER"]
    pf = [os.environ.get(k, "") for k in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA")]; L = [Path(p) / q for q in ("Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe", "BraveSoftware/Brave-Browser/Application/brave.exe", "Chromium/Application/chrome.exe") for p in pf if p]
    L += [Path("/Applications") / q for q in ("Google Chrome.app/Contents/MacOS/Google Chrome", "Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "Brave Browser.app/Contents/MacOS/Brave Browser", "Chromium.app/Contents/MacOS/Chromium")]
    for p in L:
        if p.exists(): return str(p)
    for n in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser", "chrome", "msedge"):
        if shutil.which(n): return shutil.which(n)
    return ""


class Session:
    """with Session(job, on_frame=f, on_file=g) as s: s.wait(seconds)"""
    def __init__(s, job, on_frame=None, on_file=None, on_json=None, quiet=False, show=False): s.job, s.on_frame, s.on_file, s.on_json, s.quiet, s.show = job, on_frame, on_file, on_json, quiet, show; s.done = threading.Event(); s.result = None; s.error = ""; s.beat = time.time(); s.lines = []; s.gone = []; s.closing = False

    def serve(s):
        """Only the web server: the preview opens in the person's own browser."""
        me = s; roots = {"engine": H / "web", "pack": H / "pack", "fonts": ROOT / "public/fonts", "ep": ROOT / "episodes", "models": ROOT / "public"}

        class Hd(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"
            def log_message(self, *a): pass
            def _send(self, code, b=b"", t="text/plain"):
                self.send_response(code); self.send_header("Content-Type", t); self.send_header("Content-Length", str(len(b))); self.send_header("Cache-Control", "no-store"); self.end_headers(); self.wfile.write(b)
            def do_GET(self):
                p = urllib.parse.unquote(urllib.parse.urlparse(self.path).path).strip("/"); me.beat = time.time()
                if p == "job": return self._send(200, json.dumps(me.job).encode(), TYPES[".json"])
                if p in ("", "index.html"): p = "engine/index.html"
                k, _, q = p.partition("/"); base = roots.get(k); f = (base / q).resolve() if base else None
                if not f or not f.is_file() or not str(f).startswith(str(base.resolve())):
                    if p != "favicon.ico": me.gone.append(p)
                    return self._send(404)
                self._send(200, f.read_bytes(), TYPES.get(f.suffix.lower(), "application/octet-stream"))
            def do_POST(self):
                u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query)); b = self.rfile.read(int(self.headers.get("Content-Length", 0))); me.beat = time.time(); out = b""
                try:
                    if u.path == "/frame": me.on_frame(int(q["i"]), b)
                    elif u.path == "/file": me.on_file(q["name"], b)
                    elif u.path == "/log":
                        t = b.decode("utf8", "replace")
                        if me.closing: return self._send(200)          # a closing browser always reports a lost picture
                        me.lines.append(t)
                        if not me.quiet: print("  |", t[:1500], flush=True)
                        if t.startswith("FATAL"): me.error = t; me.done.set()
                    elif u.path == "/json": out = json.dumps(me.on_json(q.get("name", ""), json.loads(b)) if me.on_json else None).encode()
                    elif u.path == "/done": me.result = json.loads(b or b"null"); me.done.set()
                    self._send(200, out)
                except Exception as e: me.error = f"{type(e).__name__}: {e}"; me.done.set(); self._send(500)

        class Sv(socketserver.ThreadingMixIn, http.server.HTTPServer):
            daemon_threads = True; request_queue_size = 64
            def handle_error(self, *a): pass                     # the browser simply closed a connection
        s.sv = Sv(("127.0.0.1", 0), Hd); threading.Thread(target=s.sv.serve_forever, daemon=True).start(); s.url = f"http://127.0.0.1:{s.sv.server_port}/"

    def __enter__(s):
        s.serve(); exe = browser()
        if not exe: s.sv.shutdown(); raise SystemExit("No browser found. Install Google Chrome or Microsoft Edge, or set STUDIO_BROWSER to its program file.")
        s.prof = tempfile.mkdtemp(prefix="studio19_"); gl = os.environ.get("STUDIO_GL", "d3d11" if os.name == "nt" else "metal" if sys.platform == "darwin" else "gl")
        A = [exe, "--headless=new", f"--use-angle={gl}", "--enable-gpu", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--enable-unsafe-swiftshader", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-features=Translate,MediaRouter", "--mute-audio", "--hide-scrollbars", "--window-size=1280,900", f"--user-data-dir={s.prof}"]
        if sys.platform.startswith("linux"): A += ["--no-sandbox", "--disable-dev-shm-usage"]
        s.p = subprocess.Popen(A + [s.url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return s

    def wait(s, seconds=600, idle=90):
        t0 = time.time()
        while not s.done.wait(.25):
            if s.p.poll() is not None: s.error = s.error or f"the browser stopped (code {s.p.returncode})"; break
            if time.time() - s.beat > idle: s.error = f"no sign of life from the renderer for {idle} s"; break
            if time.time() - t0 > seconds: s.error = "time limit"; break
        if s.error: raise RuntimeError(s.error[:3000] + ("\nMissing files (get the whole repository again): " + ", ".join(sorted(set(s.gone))[:6]) if s.gone else ""))
        return s.result

    def __exit__(s, *a):
        s.closing = True; s.p.terminate()
        try: s.p.wait(8)
        except subprocess.TimeoutExpired: s.p.kill()
        s.sv.shutdown(); s.sv.server_close(); shutil.rmtree(s.prof, ignore_errors=True)


AGAIN = ("context lost", "the browser stopped", "no sign of life", "the video writer stopped", "Failed to fetch")   # faults of the machine, not of the story


def ask(job, seconds=240, tries=3, **k):
    """Runs a job and returns its answer. When the graphics card resets itself, the job simply starts again."""
    for n in range(tries):
        try:
            with Session(job, **k) as s: return s.wait(seconds)
        except RuntimeError as e:
            if n + 1 == tries or not any(t in str(e) for t in AGAIN): raise
            print("  the graphics card or browser stopped; trying once more", flush=True); time.sleep(3 * (n + 1))


def shots(job, out, seconds=240, quiet=False):
    """Runs a job whose result is a set of pictures; returns their paths."""
    out = Path(out); out.mkdir(parents=True, exist_ok=True); L = []
    def save(n, b): f = out / Path(n).name; f.write_bytes(b); L.append(f)
    ask(job, seconds, on_file=save, quiet=quiet); return sorted(set(L))


if __name__ == "__main__":      # engine.py <outdir> '<job json>'
    t = time.time(); r = shots(json.loads(sys.argv[2]), sys.argv[1]); print(len(r), "files", round(time.time() - t, 1), "s"); [print(" ", f) for f in r]
