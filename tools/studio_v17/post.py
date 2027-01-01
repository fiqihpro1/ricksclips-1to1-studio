#!/usr/bin/env python3
"""Studio v17 - paint & ink finish. Reads the renderer's uncompressed EXR (colour + depth + normal + ink mask) and applies,
at native 1080x1920: distance haze -> brush filter -> ink lines -> edge light -> bloom -> grade -> captions -> ffmpeg."""
from __future__ import annotations
import json, os, re, struct, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
os.environ.setdefault("NUMBA_NUM_THREADS", str(min(3, os.cpu_count() or 1)))     # numba reads this once, when it is imported
import cv2, numpy as np
from numba import njit, prange

FONT = Path(__file__).resolve().parents[2] / "public/fonts/Montserrat-ExtraBold.ttf"


def read_exr(p):
    """Parser for uncompressed scanline EXR (codec NONE); 40x faster than a generic reader and no dependency."""
    d = np.memmap(p, np.uint8, "r"); b = bytes(d[:20000]); i = 8; ch = []; dw = None
    while b[i] != 0:
        j = b.index(0, i); name = b[i:j].decode(); i = j + 1; j = b.index(0, i); i = j + 1; n = struct.unpack("<i", b[i:i + 4])[0]; i += 4; v = b[i:i + n]; i += n
        if name == "channels":
            k = 0
            while v[k] != 0: e = v.index(0, k); ch.append((v[k:e].decode(), struct.unpack("<i", v[e + 1:e + 5])[0])); k = e + 17
        elif name == "dataWindow": dw = struct.unpack("<4i", v)
        elif name == "compression": assert v[0] == 0, "EXR must be uncompressed"
    i += 1; W, H = dw[2] - dw[0] + 1, dw[3] - dw[1] + 1; i += 8 * H; bpp = [4 if t != 1 else 2 for _, t in ch]; row = 8 + W * sum(bpp); a = np.asarray(d[i:i + row * H]).reshape(H, row)[:, 8:]; out = {}; o = 0
    for (n, t), s in zip(ch, bpp): out[n] = a[:, o:o + W * s].copy().view(np.float16 if t == 1 else np.float32).astype(np.float32); o += W * s
    return out


def pick(c, *suf):
    for k in c:
        if any(k.lower().endswith(s.lower()) for s in suf): return c[k]
    raise KeyError((suf, list(c)))


@njit(parallel=True, fastmath=True, cache=True)
def kuwahara(img, keep, r):
    H, W, _ = img.shape; out = img.copy(); n = (r + 1) * (r + 1)
    for y in prange(r, H - r):
        for x in range(r, W - r):
            if keep[y, x] > .5: continue
            bw = 0.; c0 = c1 = c2 = 0.
            for q in range(4):
                sy = -r if q < 2 else 0; sx = -r if q % 2 == 0 else 0; m0 = m1 = m2 = s2 = 0.
                for j in range(sy, sy + r + 1):
                    for i in range(sx, sx + r + 1):
                        a, b, c = img[y + j, x + i, 0], img[y + j, x + i, 1], img[y + j, x + i, 2]; m0 += a; m1 += b; m2 += c; s2 += a * a + b * b + c * c
                m0 /= n; m1 /= n; m2 /= n; v = s2 / n - (m0 * m0 + m1 * m1 + m2 * m2); w = 1. / (1e-5 + v * v * 4e4 + v); bw += w; c0 += w * m0; c1 += w * m1; c2 += w * m2
            k = keep[y, x]; out[y, x, 0] = c0 / bw * (1 - k) + img[y, x, 0] * k; out[y, x, 1] = c1 / bw * (1 - k) + img[y, x, 1] * k; out[y, x, 2] = c2 / bw * (1 - k) + img[y, x, 2] * k
    return out


def tone(x, ex):
    x = np.maximum(x * ex, 0); x = np.where(x < .6, x, .6 + (1 - np.exp(-(x - .6) / .5)) * .42); x = np.clip(x, 0, 1); return np.where(x <= .0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - .055).astype(np.float32)


def finish(exr, m):
    """m: {haze:[r,g,b], haze_d, ex, sat, con, bloom, warm}"""
    c = read_exr(exr); rgb = np.stack([pick(c, "Combined.R"), pick(c, "Combined.G"), pick(c, "Combined.B")], -1); z = pick(c, "Depth.Z", "Depth.V", "Depth.X"); N = np.stack([pick(c, "Normal.X"), pick(c, "Normal.Y"), pick(c, "Normal.Z")], -1)
    ink = pick(c, "ink.X", "ink.V", "ink.Z", "ink"); H, W = z.shape; s = min(W, H) / 1080; z = np.nan_to_num(z, posinf=1e4); z = np.minimum(z, 1e4); sky = z > 300; char = np.clip((ink - 1.5) * 2, 0, 1) ; rgb = np.nan_to_num(rgb)
    hz = (1 - np.exp(-np.maximum(z - 14, 0) / m["haze_d"])) * .80 * (~sky); rgb = rgb * (1 - hz[..., None]) + np.array(m["haze"], np.float32) * hz[..., None]
    if m.get("bloom", 0):
        br = np.maximum(rgb - 1.0, 0) * (1 - .9 * char[..., None]); br = np.minimum(br, 6); sm = cv2.resize(br, (W // 4, H // 4), interpolation=cv2.INTER_AREA); g = sum(cv2.GaussianBlur(sm, (0, 0), r * s) * k for r, k in ((3, .5), (10, .35), (30, .30))); glow = cv2.resize(g, (W, H)) * m["bloom"]
    im = tone(rgb, m["ex"]); im = kuwahara(im, np.clip(char, 0, 1).astype(np.float32), max(1, int(round(3 * s))))
    # ink: second difference of 1/z (planes give zero), and creases in the normals, both limited to inked materials
    iz = 1 / np.maximum(z, .05); d2 = np.maximum(np.abs(np.roll(iz, 1, 0) + np.roll(iz, -1, 0) - 2 * iz), np.abs(np.roll(iz, 1, 1) + np.roll(iz, -1, 1) - 2 * iz)) / iz; on = np.clip(ink, 0, 1) * (char < .5); near = cv2.dilate(on.astype(np.float32), np.ones((3, 3)))
    sil = np.clip((d2 - .012 / s) / .03, 0, 1) * near; nx = 1 - (N * np.roll(N, 1, 1)).sum(-1); ny = 1 - (N * np.roll(N, 1, 0)).sum(-1); cr = np.clip((np.maximum(nx, ny) - .10) / .25, 0, 1) * on; fade = np.clip(1.25 - z / 46, .18, 1)
    L = np.maximum(sil, cr * .85) * fade; L[:2] = L[-2:] = 0; L[:, :2] = L[:, -2:] = 0; wob = cv2.resize(np.random.default_rng(7).random((H // 40, W // 40)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); k = max(2, int(round(3 * s))); L = cv2.dilate(L.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))); L = cv2.GaussianBlur(L, (0, 0), .75 * s) * (.72 + .5 * wob)
    hi = np.clip(np.roll(np.roll(L, int(3 * s), 0), int(2 * s), 1) - L, 0, 1) * on; im = im + (1 - im) * (hi * .20)[..., None]; L = np.clip(L * 1.05, 0, .93)[..., None]; im = im * (1 - L) + (im * .16 + np.array([.055, .035, .05], np.float32)) * L
    if m.get("bloom", 0): im = 1 - (1 - im) * np.exp(-glow)
    g = im @ np.array([.299, .587, .114], np.float32); im = g[..., None] + (im - g[..., None]) * m["sat"]; im = np.clip(im, 0, 1); im = im + m["con"] * (im * im * (3 - 2 * im) - im); im *= np.array(m["warm"], np.float32)
    bl = cv2.GaussianBlur(im, (0, 0), 1.4 * s); im = im + .55 * (im - bl); yy, xx = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; im *= (1 - .15 * np.clip((xx ** 2 + yy ** 2 - .7), 0, 1))[..., None]
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)


# ---------------------------------------------------------------- captions (measured: cy .705, one or two words, white, black outline)
LEAD = set("di ke dan yang itu ini dari pada si tak the a an of to in on is it and at his".split())


def cards(words, fps=30):
    out = []; i = 0
    while i < len(words):
        w = words[i]; t, b = w["w"], w["b"]; j = i + 1
        if w["w"].lower() in LEAD and j < len(words) and not re.search(r"[.,!?]$", t) and len(t) + len(words[j]["w"]) < 14: t += " " + words[j]["w"]; b = words[j]["b"]; j += 1
        out.append([t, round(w["a"] * fps), round(b * fps)]); i = j
    for a, b in zip(out, out[1:]): a[2] = b[1] if b[1] - a[2] < 9 else a[2] + 2
    return out


def caption(img, t, age, cy=.705):
    from PIL import Image, ImageDraw, ImageFont
    H, W = img.shape[:2]; s = min(W, H) / 1080; k = {0: .90, 1: 1.05}.get(age, 1.0); f = ImageFont.truetype(str(FONT), int(70 * s * k)); im = Image.fromarray(img); d = ImageDraw.Draw(im); x, y = W / 2, H * cy; sw = max(2, int(8 * s))
    d.text((x + 3 * s, y + 7 * s), t, font=f, fill=(12, 8, 14), anchor="mm", stroke_width=sw, stroke_fill=(12, 8, 14)); d.text((x, y), t, font=f, fill=(255, 255, 255), anchor="mm", stroke_width=sw, stroke_fill=(12, 8, 14)); return np.array(im)


def ready(mtime, now, start, watch):
    """Batch mode takes every frame. Watch mode takes only frames written in this run, once they have settled."""
    return not watch or (mtime > start and now - mtime > 1.2)


def workers_gone(W):
    """True when render.sh has workers and all of them have exited, so nothing more will arrive."""
    L = list(W.glob("worker_*")); return bool(L) and all(p.read_text().startswith("exit") for p in L)


def _one(a):
    exr, m, out, cap, rm = a
    cv2.setNumThreads(2); im = finish(exr, m)
    if cap: im = caption(im, *cap)
    part = out + ".part"; Path(part).write_bytes(cv2.imencode(".png", im[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1])[1].tobytes()); os.replace(part, out)     # a frame exists only once it is whole
    if rm: os.remove(exr)
    return out


if __name__ == "__main__":                      # post.py <workdir> [--keep] [--watch N]
    W = Path(sys.argv[1]); meta = json.load(open(W / "meta.json")); keep = "--keep" in sys.argv; nwatch = int(sys.argv[sys.argv.index("--watch") + 1]) if "--watch" in sys.argv else 0
    (W / "png").mkdir(exist_ok=True); cs = cards(json.load(open(meta["words"], encoding="utf8"))) if meta.get("words") else []
    def job(p): f = int(p.stem); c = next(((t, f - a, meta.get("caption_cy", .705)) for t, a, b in cs if a <= f < b), None); return (str(p), meta["grade"][str(f)], str(W / "png" / f"{f:05d}.png"), c, not keep)
    done = {p.stem for p in (W / "png").glob("*.png")} if nwatch else set(); t0 = time.time()
    with ProcessPoolExecutor(3) as ex:
        fs = []; quiet = 0
        while True:
            new = [p for p in sorted((W / "exr").glob("*.exr")) if p.stem not in done and str(int(p.stem)) in meta["sprites"] and ready(p.stat().st_mtime, time.time(), t0, nwatch)]; quiet = 0 if new else quiet + 1
            for p in new: done.add(p.stem); fs.append(ex.submit(_one, job(p)))
            if len(done) >= nwatch or (nwatch and quiet > 6 and workers_gone(W)): break
            time.sleep(.5)
        for f in fs: f.result()
    print("post", len(done), "frames", round(time.time() - t0, 1), "s")
