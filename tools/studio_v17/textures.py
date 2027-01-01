#!/usr/bin/env python3
"""Studio v17 - painted textures (road, grass, skies, chevrons), generated once into a cache folder."""
import sys
from pathlib import Path
import cv2, numpy as np


def fbm(h, w, cells, rng, octs=4, tile=True):
    o = np.zeros((h, w), np.float32); a = 1.0; s = 0
    for k in range(octs):
        ny, nx = max(2, int(cells * 2 ** k * h / max(h, w))), max(2, int(cells * 2 ** k * w / max(h, w)))
        g = rng.random((ny, nx)).astype(np.float32)
        if tile: g = np.pad(g, ((2, 2), (2, 2)), mode="wrap")
        big = cv2.resize(g, None, fx=w / nx, fy=h / ny, interpolation=cv2.INTER_CUBIC)
        if tile: y0, x0 = int(2 * h / ny), int(2 * w / nx); big = big[y0:y0 + h, x0:x0 + w]
        big = cv2.resize(big, (w, h)); o += a * big; s += a; a *= .5
    o /= s; return (o - o.min()) / (o.max() - o.min() + 1e-9)


def strokes(img, rng, n, lmin, lmax, wmin, wmax, var, ang=None, alpha=.5):
    """Short brush strokes that pick up the colour below them and shift its tone - this is what reads as 'painted'."""
    h, w = img.shape[:2]; lay = img.copy()
    for _ in range(n):
        x, y = rng.integers(0, w), rng.integers(0, h); a = rng.uniform(0, np.pi) if ang is None else ang + rng.normal(0, .22)
        l = rng.uniform(lmin, lmax); c = np.clip(img[y, x] * (1 + rng.normal(0, var)), 0, 255)
        p = (int(x + np.cos(a) * l), int(y + np.sin(a) * l)); cv2.line(lay, (int(x), int(y)), p, c.tolist(), int(rng.integers(wmin, wmax + 1)), cv2.LINE_AA)
    return cv2.addWeighted(lay, alpha, img, 1 - alpha, 0)


def crack(img, rng, x, y, a, n, step, col, w):
    for _ in range(n):
        a += rng.normal(0, .42); nx, ny = x + np.cos(a) * step, y + np.sin(a) * step
        cv2.line(img, (int(x), int(y)), (int(nx), int(ny)), col, max(1, int(w * rng.uniform(.5, 1.2))), cv2.LINE_AA)
        if rng.random() < .10 and n > 8: crack(img, rng, nx, ny, a + rng.choice([-1, 1]) * .9, n // 3, step, col, max(1, w - 1))
        x, y = nx, ny


def road(rng):                                  # 15 m x 30 m, 136 px/m
    W, H, m = 2048, 4096, 2048 / 15.0
    n = fbm(H, W, 7, rng, 5); img = np.empty((H, W, 3), np.float32); img[:] = (142, 140, 146); img *= (.84 + .32 * n)[..., None]
    for lane in (-3.75, 0, 3.75):               # darker, oily wheel tracks
        for dx in (-.85, .85):
            x = (7.5 + lane + dx) * m; g = np.exp(-((np.arange(W) - x) / (m * .30)) ** 2)[None, :, None]; img *= 1 - .13 * g * (.6 + .8 * fbm(H, W, 5, rng, 2))[..., None]
    img = strokes(img, rng, 9000, 30, 150, 3, 12, .085, np.pi / 2, .55)
    for _ in range(26):                         # patches
        x, y, w, h = rng.integers(0, W), rng.integers(0, H), rng.integers(60, 330), rng.integers(90, 520); k = rng.uniform(.80, 1.10)
        q = np.array([[x, y], [x + w, y + rng.integers(-12, 12)], [x + w + rng.integers(-15, 15), y + h], [x, y + h]], np.int32); mk = np.zeros((H, W), np.uint8); cv2.fillPoly(mk, [q], 255); img[mk > 0] *= k; cv2.polylines(img, [q], True, (74, 70, 80), 3, cv2.LINE_AA)
    for y in range(0, H, H // 5): cv2.line(img, (0, y + 8), (W, y + 8), (72, 68, 78), 9, cv2.LINE_AA); cv2.line(img, (0, y + 17), (W, y + 17), (178, 176, 180), 3, cv2.LINE_AA)
    for _ in range(8): crack(img, rng, rng.integers(0, W), rng.integers(0, H), rng.uniform(0, 6.3), 16, 24, (84, 79, 90), 4)
    for _ in range(5): crack(img, rng, rng.integers(0, W), rng.integers(0, H), rng.uniform(1.3, 1.8), 24, 40, (72, 67, 78), 9)   # tar snakes
    def line(x, y0, y1, w, col):
        mk = np.zeros((H, W), np.float32); cv2.rectangle(mk, (int(x - w / 2), int(y0)), (int(x + w / 2), int(y1)), 1, -1)
        wear = np.clip((fbm(H, W, 90, rng, 3) - .30) * 7, .12, 1); a = (mk * wear)[..., None]; img[:] = img * (1 - a) + np.array(col, np.float32) * a
    for x in (-1.875, 1.875):
        for k in range(3): line((7.5 + x) * m, k * H / 3 + 90, k * H / 3 + 90 + 4.2 * m, .17 * m, (236, 240, 242))
    line((7.5 - 5.75) * m, 0, H, .17 * m, (236, 240, 242)); line((7.5 + 5.75) * m, 0, H, .17 * m, (52, 178, 238))
    for _ in range(7):                          # skid marks
        x = rng.uniform(.2, .8) * W; y = rng.uniform(0, H); l = rng.uniform(400, 1100)
        for d in (0, 1.5 * m): cv2.line(img, (int(x + d), int(y)), (int(x + d + 50), int(y + l)), (64, 60, 68), 20, cv2.LINE_AA)
    for _ in range(900): x, y, r = rng.integers(0, W), rng.integers(0, H), rng.integers(2, 7); cv2.circle(img, (int(x), int(y)), int(r), (np.array([150, 150, 156]) * rng.uniform(.5, 1.35)).tolist(), -1, cv2.LINE_AA)
    return np.clip(img, 0, 255).astype(np.uint8)


def grass(rng):
    S = 2048; n = fbm(S, S, 6, rng, 5)[..., None]; a, b, d = np.array([52, 132, 92.]), np.array([66, 176, 142.]), np.array([96, 168, 190.])
    img = a + (b - a) * np.clip(n * 1.5 - .25, 0, 1); dry = np.clip((fbm(S, S, 4, rng, 4)[..., None] - .62) * 5, 0, 1); img = (img + (d - img) * dry * .75).astype(np.float32)
    return np.clip(strokes(img, rng, 42000, 12, 46, 2, 7, .17, -np.pi / 2, .8), 0, 255).astype(np.uint8)


def cumulus(img, rng, cx, cy, size, top, bot):
    """One painted cumulus: piled puffs, lit from the upper left, flat cool base."""
    H, W = img.shape[:2]; R = int(size * 1.7); al = np.zeros((2 * R, 3 * R), np.float32); sh = np.zeros_like(al); n = 420
    for i in range(n):
        u = rng.normal(0, .42); hgt = max(.05, (1 - (u / 1.05) ** 2) * (.72 + .28 * np.sin(u * 7 + cx))); q = i / n; v = rng.uniform(0, hgt) * .95 if q < .3 else hgt * rng.uniform(.15, 1.) * .98; r = size * (rng.uniform(.16, .28) if q < .3 else rng.uniform(.035, .115)) * (1.1 - .4 * v); x, y = 1.5 * R + u * size * 1.45, 1.55 * R - v * size * 1.0
        yy, xx = np.ogrid[max(0, int(y - r)):min(2 * R, int(y + r)), max(0, int(x - r)):min(3 * R, int(x + r))]; d2 = ((xx - x) ** 2 + (yy - y) ** 2) / r ** 2; m = d2 < 1
        z = np.sqrt(np.clip(1 - d2, 0, 1)); lit = np.clip(.60 + .24 * (-(yy - y) / r) + .13 * (-(xx - x) / r) + .10 * z, 0, 1) * (.50 + .58 * v) * (1 - .22 * np.clip(u, -.5, 1))
        A, S_ = al[yy[0, 0]:yy[-1, 0] + 1, xx[0, 0]:xx[0, -1] + 1], sh[yy[0, 0]:yy[-1, 0] + 1, xx[0, 0]:xx[0, -1] + 1]; soft = np.clip((1 - d2) * 1.9, 0, 1) * m
        S_[:] = S_ * (1 - soft) + lit * soft; A[:] = np.maximum(A, soft)
    al[int(1.58 * R):] *= np.linspace(1, 0, al.shape[0] - int(1.58 * R))[:, None] ** 2; sh = cv2.GaussianBlur(sh, (0, 0), size * .012); al = cv2.GaussianBlur(al, (0, 0), size * .008)
    col = np.array(bot, np.float32) + (np.array(top, np.float32) - np.array(bot, np.float32)) * np.clip(sh * 1.25 - .12, 0, 1)[..., None]; x0, y0 = int(cx - 1.5 * R), int(cy - 1.5 * R)
    for yy in range(2 * R):
        Y = y0 + yy
        if 0 <= Y < H: xs = (x0 + np.arange(3 * R)) % W; a = al[yy][:, None]; img[Y, xs] = img[Y, xs] * (1 - a) + col[yy] * a


def sky(kind, rng):                             # full equirect 4096x2048, horizon at the middle row (BGR)
    W, H = (8192, 4096) if kind == "night" else (4096, 2048); v = np.linspace(1, -1, H)[:, None]; st = {"day": [(-1, (214, 222, 224)), (0, (246, 226, 196)), (.08, (242, 196, 128)), (.26, (218, 132, 40)), (1, (150, 66, 14))],
        "dusk": [(-1, (96, 130, 190)), (0, (120, 196, 255)), (.07, (104, 160, 250)), (.20, (150, 128, 212)), (.46, (150, 84, 96)), (1, (104, 46, 44))],
        "night": [(-1, (60, 32, 22)), (0, (150, 92, 50)), (.10, (134, 70, 30)), (.36, (98, 42, 17)), (1, (54, 20, 9))]}[kind]
    ks = [s[0] for s in st]; img = np.stack([np.interp(v[:, 0], ks, [s[1][c] for s in st]) for c in range(3)], 1).astype(np.float32); img = np.repeat(img[:, None], W, 1)
    wisps = np.clip((fbm(H, W, 9, rng, 4) - .55) * 3, 0, 1)[..., None] * np.clip(v * 3, 0, 1)[..., None]
    if kind == "day": img += (np.array([252, 240, 226.]) - img) * wisps * .40
    if kind == "dusk": img += (np.array([140, 168, 255.]) - img) * wisps * .55
    img = img.astype(np.float32)
    if kind == "night":
        for _ in range(5200):
            x, y = rng.integers(0, W), int(H / 2 * rng.random() ** .8); r = rng.choice([1, 1, 1, 2, 2, 3], p=[.34, .33, .22, .06, .04, .01]); k = rng.uniform(.35, 1); cv2.circle(img, (int(x), y), int(r), (img[y, x] * (1 - k) + np.array([255, 246, 232.]) * k).tolist(), -1, cv2.LINE_AA)
    cols = {"day": ((255, 253, 250), (212, 178, 156)), "dusk": ((172, 204, 255), (150, 102, 128)), "night": ((134, 84, 50), (92, 46, 22))}[kind]
    spec = [(i * W / 15 + rng.uniform(-70, 70), H / 2 - rng.uniform(40, 130), rng.uniform(40, 84)) for i in range(15)] + [(i * W / 9 + rng.uniform(-120, 120), H / 2 - rng.uniform(260, 430), rng.uniform(110, 190)) for i in range(9)]
    if kind == "night": spec = spec[:15:2]
    for x, y, s in spec: cumulus(img, rng, x, y, s, *cols)
    return np.clip(img, 0, 255).astype(np.uint8)


def chevron(a, b, w=1024, h=512, period=170, flip=True):
    yy, xx = np.mgrid[0:h, 0:w]; x = np.abs(xx - w / 2) if flip else xx; k = ((x + yy) % (2 * period)) < period; img = np.where(k[..., None], np.array(a, np.float32), np.array(b, np.float32))
    rng = np.random.default_rng(3); return np.clip(img * (.90 + .18 * fbm(h, w, 9, rng, 4))[..., None], 0, 255).astype(np.uint8)


def sign(text, bg, fg, w=768, h=256, sub=""):
    from PIL import Image, ImageDraw, ImageFont
    f = str(Path(__file__).resolve().parents[2] / "public/fonts/Montserrat-ExtraBold.ttf"); im = Image.new("RGB", (w, h), bg); d = ImageDraw.Draw(im); d.rounded_rectangle([12, 12, w - 13, h - 13], 18, outline=fg, width=8); sz = 130
    while d.textlength(text, ImageFont.truetype(f, sz)) > w - 80: sz -= 4
    d.text((w / 2, h * (.40 if sub else .5)), text, font=ImageFont.truetype(f, sz), fill=fg, anchor="mm")
    if sub: d.text((w / 2, h * .76), sub, font=ImageFont.truetype(f, int(h * .15)), fill=fg, anchor="mm")
    return cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)


def puff(rng, S=512):
    """Painted dust puff with soft edge, RGBA."""
    al = np.zeros((S, S), np.float32); sh = np.zeros_like(al); yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    for i in range(70):
        a = rng.uniform(0, 6.28); q = rng.uniform(0, .27) * S; r = S * (rng.uniform(.12, .19) if i < 26 else rng.uniform(.04, .09)); x, y = S / 2 + np.cos(a) * q * 1.1, S / 2 + np.sin(a) * q * .85; d2 = ((xx - x) ** 2 + (yy - y) ** 2) / r ** 2; s = np.clip((1 - d2) * 1.6, 0, 1); l = np.clip(.62 - .30 * (yy - y) / r - .16 * (xx - x) / r, 0, 1) * np.clip(1.25 - .7 * y / S, .5, 1.1); sh = sh * (1 - s) + l * s; al = np.maximum(al, s)
    c = np.array([118, 104, 118], np.float32) + (np.array([208, 222, 236], np.float32) - np.array([118, 104, 118])) * np.clip(sh, 0, 1)[..., None]; return np.dstack([np.clip(c, 0, 255), cv2.GaussianBlur(al, (0, 0), 5) * 255]).astype(np.uint8)


def build(out: Path, only=None):
    from concurrent.futures import ThreadPoolExecutor
    out.mkdir(parents=True, exist_ok=True)
    J = {"road": lambda: road(np.random.default_rng(4)), "grass": lambda: grass(np.random.default_rng(5)), **{f"sky_{k}": (lambda k=k: sky(k, np.random.default_rng(11))) for k in ("day", "dusk", "night")},
         "puff": lambda: puff(np.random.default_rng(21)), "chev": lambda: chevron((40, 190, 250), (30, 26, 34)), "chev_rw": lambda: chevron((62, 62, 222), (236, 240, 244), 1024, 128, 90, False),
         "sign_truck": lambda: sign("TRUK PELINDUNG", (246, 244, 236), (34, 30, 42), sub="JANGAN DITIRU, SUDAH TERLATIH"), "plate": lambda: sign("B 1707 TMA", (28, 26, 32), (244, 244, 240), 512, 160), "unit": lambda: sign("17", (238, 168, 30), (34, 28, 38), 256, 256), "toll": lambda: sign("TOL CIKARET 2 KM", (20, 104, 70), (246, 248, 244), 1024, 320, "TETAP DI LAJUR ANDA")}
    todo = [k for k in J if (only is None or k in only) and not (out / f"{k}.png").exists()]
    with ThreadPoolExecutor(6) as ex: list(ex.map(lambda k: cv2.imwrite(str(out / f"{k}.png"), J[k]()), todo))


if __name__ == "__main__": build(Path(sys.argv[1]), sys.argv[2:] or None)
