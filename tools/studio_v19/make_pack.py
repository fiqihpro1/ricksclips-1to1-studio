#!/usr/bin/env python3
"""Builds tools/studio_v19/pack/tex: the surface library every scene is dressed with.

Two sources, both free to use and share:
  * CC0 scans from Poly Haven and ambientCG, when they are in public/ on this computer
  * surfaces computed here (snow, sand, cobble, roof tiles, hide, ...), so nothing has to be downloaded

Each surface is two pictures: <name>_a.webp = colour, <name>_n.webp = normal x, normal y, roughness.
Run only to rebuild the library; the finished files are part of the repository."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(__file__).resolve().parent / "pack/tex"; S = 1024
G, P = ROOT / "public/game_assets/textures", ROOT / "public/photoreal_assets/textures"

# name: (folder, metres per tile, normal strength)
SCANS = dict(asphalt=(G / "Asphalt031", 2.2, 1), road=(G / "asphalt_02", 3.5, 1), brick=(G / "red_brick_03", 1.7, 1), oldbrick=(G / "castle_brick_02_red", 2.4, 1), planks=(P / "wood_planks", 1.7, 1), oldplanks=(G / "weathered_brown_planks", 1.8, 1), oak=(G / "oak_wood_planks", 1.6, 1), darkfloor=(G / "WoodFloor041", 2.2, 1), concrete=(G / "brushed_concrete", 2.6, 1), slabs=(G / "concrete_wall_001", 3.0, 1), plasterold=(G / "grey_plaster_02", 2.6, 1), corrugated=(G / "CorrugatedSteel009", 1.6, 1), bluemetal=(G / "blue_metal_plate", 2.2, 1), rust=(P / "rusty_metal_04", 2.0, 1), grass=(G / "Grass005", 1.6, 1), meadow=(G / "aerial_grass_rock", 6.0, 1), pavers=(P / "concrete_pavers_02", 2.0, 1), paving=(G / "PavingStones153", 2.4, 1), brickpave=(G / "brick_pavement_02", 1.8, 1), marble=(G / "Marble012", 2.4, 1), checker=(G / "Tiles074", 1.8, 1), tiles=(G / "Tiles141", 1.8, 1), tileswarm=(G / "Tiles143", 1.8, 1), tilesdark=(G / "Tiles140", 1.8, 1), bark=(P / "bark_brown_02", 1.2, 1), gravel=(P / "gravel_road", 2.6, 1), facade=(G / "Facade021A", 30., 1))


def fft(beta, seed, lo=1., hi=1e9, ax=1., ay=1.):
    """Tileable noise with a 1/f^beta spectrum. A small ay makes streaks along x, a small ax makes streaks along y."""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(S, S))); ky, kx = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S, indexing="ij"); k = np.hypot(kx * ax, ky * ay); k[0, 0] = 1; w = k ** (-beta / 2) * (k >= lo) * (k <= hi); w[0, 0] = 0
    n = np.fft.ifft2(f * w).real; a, b = np.percentile(n, (1, 99)); return np.clip((n - a) / (b - a), 0, 1)


def cells(g, seed, jit=.85, sx=1, sy=1):
    """Tileable Voronoi: distance to the nearest and second nearest seed, and the seed's number. sx, sy = seeds per side."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); nx, ny = g * sx, g * sy; X, Y = np.meshgrid(np.arange(nx), np.arange(ny)); p = np.stack([(X + .5 + (Y % 2) * .5 * (jit < .7) + r.uniform(-.5, .5, X.shape) * jit) / nx % 1, (Y + .5 + r.uniform(-.5, .5, X.shape) * jit) / ny % 1], -1).reshape(-1, 2) % 1
    q = (np.stack(np.meshgrid(np.arange(S), np.arange(S)), -1).reshape(-1, 2) + .5) / S; d, i = cKDTree(p, boxsize=1).query(q, k=2, workers=1); return d[:, 0].reshape(S, S) * g, d[:, 1].reshape(S, S) * g, i[:, 0].reshape(S, S)


def warp(a, dx, dy): Y, X = np.mgrid[0:S, 0:S]; return a[(Y + dy).astype(int) % S, (X + dx).astype(int) % S]
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k * S / 512; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k * S / 512; z = 1 / np.sqrt(gx * gx + gy * gy + 1); return np.stack([-gx * z, gy * z], -1) * .5 + .5
def ramp(t, *c): c = np.array(c, float); x = np.clip(t, 0, 1) * (len(c) - 1); i = np.minimum(x.astype(int), len(c) - 2); f = (x - i)[..., None]; return c[i] * (1 - f) + c[i + 1] * f
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, r): return np.asarray(Image.fromarray((np.tile(np.clip(a, 0, 1), (3, 3))[S - 64:2 * S + 64, S - 64:2 * S + 64] * 65535).astype(np.uint16).astype(np.int32), "I").convert("F").filter(ImageFilter.GaussianBlur(r)))[64:-64, 64:-64] / 65535
def pick(ids, seed, lo, hi): return np.random.default_rng(seed).uniform(lo, hi, ids.max() + 1)[ids]
Y01, X01 = np.mgrid[0:S, 0:S] / S


def snow(): h = fft(2.6, 1, 1, 60) * .7 + fft(1.2, 2, 30) * .16; g = fft(0, 3); return ramp(h * .9 + .1, (.74, .82, .95), (.90, .94, 1.), (1, 1, 1)) * (.96 + .08 * (g > .97)[..., None]), h, 3.2, .72 - .3 * (g > .985), 3.0
def sand(): w = fft(2.4, 5, 1, 12) * 90; h = warp(.5 + .5 * np.sin(2 * np.pi * Y01 * 14), 0, w) ** 1.5 * .5 + fft(2, 6, 2) * .5; return ramp(h * .7 + fft(.2, 7) * .35, (.60, .41, .24), (.80, .60, .37), (.95, .80, .56)), h + fft(.2, 8) * .06, 2.4, .9 + 0 * h, 3.0
def stones(g, seed, cols, gap, jit=.85, rnd=1.):
    a, b, i = cells(g, seed, jit); e = (b - a) + fft(1.6, seed + 1, 4) * .10 - .05; d = sm(.02, .34, e); h = d ** .6 * (.75 + .25 * pick(i, seed + 2, 0, 1)) + fft(1.8, seed + 3, 8) * .10 * d; c = ramp(pick(i, seed + 4, 0, 1), *cols) * (.78 + .34 * fft(1.6, seed + 5, 3))[..., None]; m = sm(.0, .16, e)[..., None]; return c * m + np.array(gap) * (.7 + .5 * fft(1, seed + 6))[..., None] * (1 - m), h, d
def cobble(): c, h, d = stones(7, 11, ((.34, .30, .27), (.52, .46, .39), (.64, .56, .46), (.45, .43, .43)), (.20, .16, .10)); return c, h, 5.5, .78 - .22 * d, 2.1
def pebbles():
    c, h, d = stones(13, 21, ((.36, .24, .19), (.56, .41, .33), (.66, .60, .56), (.42, .41, .45), (.60, .35, .25)), (.14, .10, .09), .95); return c, h, 6., .8 + 0 * h, 1.3
def dirt(): h = fft(2, 31, 2) * .7; a, b, i = cells(46, 32, .95); s = (pick(i, 33, 0, 1) > .84) * sm(.05, .3, b - a); return ramp(h + fft(.6, 34) * .3, (.26, .16, .09), (.45, .30, .18), (.60, .43, .27)) * (1 - .0 * s)[..., None] + (s * .07)[..., None], h * .7 + s * .35, 3.0, .92 + 0 * h, 2.4
def mud(): h = fft(2.2, 41, 2); return ramp(h * .8 + fft(.5, 42) * .2, (.12, .085, .06), (.24, .17, .11), (.38, .29, .19)), h, 4.5, .25 + .6 * sm(.3, .62, h), 2.6
def cliff(): w = fft(2.4, 51, 1, 20) * 70; L = np.interp(np.arange(S), np.linspace(0, S, 29), np.r_[np.random.default_rng(52).uniform(0, 1, 28), 0]); L[-1] = L[0]; b = warp(np.repeat(L[:, None], S, 1), 0, w); h = b * .5 + fft(1.9, 53, 3, ay=.35) * .55; cr = sm(.0, .05, np.abs(fft(2.2, 54, 2, ax=.5, ay=1.6) - .5)); return ramp(b * .5 + h * .5, (.38, .33, .30), (.62, .56, .50), (.84, .78, .70)) * (.55 + .45 * cr)[..., None], h * (.6 + .4 * cr), 7., .9 + 0 * h, 5.0
def rock(): a, b, i = cells(4, 61, 1.); h = pick(i, 62, .2, 1) * .35 + fft(1.9, 63, 2) * .65; cr = sm(.0, .06, b - a + fft(1.6, 64) * .12 - .03); return ramp(h, (.36, .35, .35), (.58, .56, .54), (.80, .78, .74)) * (.62 + .38 * cr)[..., None], h * (.75 + .25 * cr), 6.5, .88 + 0 * h, 2.6
def shingles(rows, cols, seed, pal, curve=0.):
    v = Y01 * rows; r = np.floor(v).astype(int); u = X01 * cols + (r % 2) * .5 + np.random.default_rng(seed).uniform(-.06, .06, rows)[r]; i = (np.floor(u).astype(int) % cols) + r * cols; fu, fv = u % 1, v % 1; dx = np.minimum(fu, 1 - fu) * 2; n = np.random.default_rng(seed + 1).uniform(0, 1, rows * cols)[i]; h = fv * .65 + n * .18 + (curve * np.sqrt(np.clip(1 - (2 * fu - 1) ** 2, 0, 1)) if curve else 0) + fft(1.6, seed + 2, 6) * .10; e = sm(0, .07, dx) * sm(0, .06, 1 - fv) ; return ramp(n * .8 + fft(1.4, seed + 3, 3) * .3, *pal) * (.35 + .65 * e)[..., None] * (.80 + .25 * fv)[..., None], h * (.4 + .6 * e)
def slate(): c, h = shingles(9, 7, 71, ((.20, .22, .27), (.31, .34, .40), (.43, .45, .50))); return c, h, 5., .62 + 0 * h, 2.2
def claytile(): c, h = shingles(8, 8, 81, ((.46, .18, .10), (.66, .30, .17), (.80, .44, .26)), .9); return c, h, 5., .80 + 0 * h, 2.0
def strands(seed, pal, ax, ay, n=5):
    h = np.maximum.reduce([fft(.9, seed + q, 6, 400, ax, ay) for q in range(n)]); return ramp((h - .35) * 1.5, *pal), h
def thatch(): c, h = strands(91, ((.24, .17, .08), (.56, .42, .20), (.80, .66, .36)), .06, 1, 3); return c, h, 5., .95 + 0 * h, 1.6
def hay():
    im = Image.new("L", (S, S), 40); d = ImageDraw.Draw(im); r = np.random.default_rng(101)
    for q in range(9000):
        x, y, a, l = r.uniform(0, S), r.uniform(0, S), r.normal(0, .8), r.uniform(20, 90); s = int(60 + 195 * (q / 9000) * r.uniform(.6, 1))
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                if -100 < x + ox < S + 100 and -100 < y + oy < S + 100: d.line([x + ox, y + oy, x + ox + l * np.cos(a), y + oy + l * np.sin(a)], fill=s, width=int(r.integers(2, 5)))
    h = np.asarray(im, float) / 255; return ramp(h, (.22, .15, .06), (.62, .47, .20), (.92, .78, .42)), h, 5., .95 + 0 * h, 1.2
def plaster(): h = fft(2.2, 111, 3, ax=.7) * .6 + fft(1, 112, 20) * .2; st = fft(1.8, 113, 1, ax=.25, ay=3); return ramp(h * .5 + .5 - .25 * sm(.62, 1, st), (.62, .60, .57), (.88, .87, .85), (1, 1, .99)), h, 2.0, .9 + 0 * h, 2.6
def siding(): v = Y01 * 8; fv = v % 1; r = np.floor(v).astype(int); n = np.random.default_rng(121).uniform(.88, 1.06, 8)[r]; g = fft(1.5, 122, 4, ax=1, ay=.12); ch = sm(.80, .88, fft(1.8, 123, 4, ay=.4)); h = fv * .7 + g * .10 - ch * .12; e = sm(0, .08, fv) * sm(0, .03, 1 - fv); c = (np.full((S, S, 3), .93) * (n * (.90 + .14 * g))[..., None]) * (.30 + .70 * e)[..., None]; w = ramp(g, (.40, .30, .22), (.62, .50, .38)); return c * (1 - ch[..., None]) + w * ch[..., None], h * (.5 + .5 * e), 4., .6 + .3 * ch, 1.6
def paint():
    h = fft(1.6, 131, 10) * .25; im = Image.new("L", (S, S), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(132)
    for _ in range(190): x, y, a, l = r.uniform(0, S), r.uniform(0, S), r.normal(0, .5) + (r.random() < .2) * 1.5, r.exponential(46) + 8; d.line([x, y, x + l * np.cos(a), y + l * np.sin(a)], fill=int(r.uniform(40, 200)), width=1)
    sc = np.asarray(im, float) / 255; gr = fft(2, 133, 2); st = sm(.55, .95, fft(1.6, 134, 2, ax=.18, ay=2.6)); return np.full((S, S, 3), .90) * (.92 + .10 * gr - .13 * st)[..., None] + (sc * .10)[..., None], h - sc * .25, 1.0, .36 + .22 * gr + .2 * sc, 2.4
def brushed(): h = fft(.5, 141, 8, ax=1, ay=.03); return ramp(h * .7 + fft(2, 142, 2) * .3, (.56, .57, .60), (.74, .75, .78), (.90, .91, .93)), h, 1.0, .32 + .25 * h, 1.2
def leather(): a, b, i = cells(46, 151, .95); h = sm(0, .5, b - a) * .5 + fft(2, 152, 3) * .4; return ramp(h, (.56, .55, .54), (.86, .86, .86), (1, 1, 1)), h, 2.2, .52 + .2 * (1 - h), .5
def knit(): u, v = X01 * 24, Y01 * 30; fu = u % 1; fv = (v + np.abs(fu - .5) * 1.1) % 1; h = np.sqrt(np.clip(1 - (2 * ((fu * 2) % 1) - 1) ** 2, 0, 1)) * (1 - np.abs(2 * fv - 1) ** 3); return ramp(h * .85 + fft(.4, 161) * .15, (.48, .48, .48), (.86, .86, .86), (1, 1, 1)), h, 3.2, .95 + 0 * h, .5
def canvas(): u, v = X01 * 90, Y01 * 90; h = np.where((np.floor(u) + np.floor(v)) % 2 == 0, np.sin(np.pi * (u % 1)), np.sin(np.pi * (v % 1))); return ramp(h * .6 + fft(1.8, 171, 2) * .4, (.66, .66, .65), (.90, .90, .89), (1, 1, 1)), h, 1.6, .92 + 0 * h, .6
def moon():
    h = fft(2, 181, 2) * .5; r = np.random.default_rng(182)
    for _ in range(70):
        x, y, q = r.uniform(0, 1), r.uniform(0, 1), .012 / r.uniform(.12, 1); dx, dy = (X01 - x + .5) % 1 - .5, (Y01 - y + .5) % 1 - .5; d = np.hypot(dx, dy) / q; h += np.where(d < 1.5, np.exp(-((d - 1) / .16) ** 2) * .16 - .22 * np.clip(1 - d ** 2, 0, 1), 0) * min(1, q * 30)
    return ramp(h * .8 + fft(.5, 183) * .25, (.30, .30, .32), (.54, .54, .55), (.78, .77, .75)), h, 6., .97 + 0 * h, 6.0
def ice(): a, b, _ = cells(4, 191, 1.); cr = 1 - sm(0, .03, b - a + fft(1.5, 192) * .05 - .02); h = fft(2.2, 193, 2) * .3 - cr * .3; return ramp(fft(2.2, 194, 2) * .8 + cr * .4, (.42, .66, .82), (.68, .86, .95), (.95, .99, 1.)), h, 1.6, .12 + .3 * fft(2, 195, 3), 2.8
def leaves(seed, pal, n, base, size):
    im = Image.new("RGB", (S, S), tuple(int(255 * v) for v in base)); hm = Image.new("L", (S, S), 30); d, e = ImageDraw.Draw(im), ImageDraw.Draw(hm); r = np.random.default_rng(seed)
    for q in range(n):
        x, y, a, l = r.uniform(0, S), r.uniform(0, S), r.uniform(0, 6.28), size * r.uniform(.6, 1.3); k = (q / n); c = np.array(pal[r.integers(len(pal))]) * (.45 + .65 * k) * r.uniform(.85, 1.15); t = np.linspace(0, 1, 7); w = np.sin(np.pi * t) ** .8 * l * .28; up = np.stack([t * l, w], 1); pts = np.concatenate([up, (up * (1, -1))[::-1]]) @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                if -size * 2 < x + ox < S + size * 2 and -size * 2 < y + oy < S + size * 2: z = pts + (x + ox, y + oy); d.polygon([tuple(v) for v in z], fill=tuple(int(np.clip(v, 0, 1) * 255) for v in c), outline=tuple(int(np.clip(v * .55, 0, 1) * 255) for v in c)); d.line([tuple(z[0]), tuple(z[6])], fill=tuple(int(np.clip(v * .7, 0, 1) * 255) for v in c)); e.polygon([tuple(v) for v in z], fill=int(40 + 210 * k))
    return np.asarray(im, float) / 255, np.asarray(hm, float) / 255
def forest(): c, h = leaves(201, ((.45, .25, .10), (.62, .36, .12), (.34, .30, .10), (.52, .20, .08), (.30, .36, .12)), 2600, (.13, .09, .05), 44); return c, h, 2.2, .9 + 0 * h, 1.8
def hedge(): c, h = leaves(211, ((.16, .36, .07), (.25, .50, .10), (.36, .60, .14), (.12, .28, .06)), 4200, (.04, .09, .03), 40); return c, h, 3.0, .75 + 0 * h, 1.3
def wood(): w = fft(2.4, 221, 1, 10) * 60; g = warp(fft(1.1, 222, 3, 300, ax=1, ay=.035), 0, w); k = fft(2, 223, 2, ay=.3); return ramp(g * .75 + k * .3, (.42, .27, .15), (.66, .46, .28), (.82, .63, .42)), g, 1.8, .58 + .2 * g, 1.0
def paper(): h = fft(1.2, 231, 6); return ramp(h * .5 + fft(2.2, 232, 1) * .5, (.80, .77, .70), (.94, .92, .86), (1, .99, .95)), h, .8, .95 + 0 * h, 1.
def rubber(): h = fft(.8, 241, 10); return ramp(h * .6 + fft(2, 242, 2) * .4, (.050, .050, .055), (.085, .085, .09), (.15, .145, .14)), h, 1.0, .82 + .1 * h, .8
def velvet(): h = fft(.3, 251, 30); p = .5 + .5 * np.cos(2 * np.pi * (X01 * 4 + Y01 * 4)) * np.cos(2 * np.pi * (X01 * 4 - Y01 * 4)); return ramp(h * .35 + p * .25 + .35, (.50, .50, .50), (.86, .86, .86), (1, 1, 1)), h * .3 + p * .3, 1.4, .97 + 0 * h, 1.2
def hide(): a, b, i = cells(13, 261, .95, 1, 2); c_ = sm(0, .22, b - a + fft(1.6, 262, 4) * .2 - .1); w = fft(1.5, 263, 4, ax=.35, ay=1.2); h = c_ * .45 + sm(.25, .55, w) * .35 + fft(1, 264, 30) * .1; return ramp(h, (.58, .56, .57), (.86, .85, .85), (1, 1, 1)), h, 3.6, .74 + 0 * h, 1.1
def fur(): h = np.maximum(fft(.8, 271, 8, 380, .14, 1), fft(.8, 272, 8, 380, .16, 1)); return ramp(h, (.55, .54, .53), (.86, .85, .84), (1, 1, 1)), h, 2.2, .88 + 0 * h, .7
def feathers(): c, h = shingles(16, 12, 281, ((.72, .72, .72), (.90, .90, .90), (1, 1, 1))); return c, h, 2.6, .75 + 0 * h, .7
def scales(): c, h = shingles(22, 16, 291, ((.66, .68, .70), (.88, .89, .90), (1, 1, 1)), .5); return c, h, 2.0, .30 + 0 * h, .7
def plank1(): w = fft(2.4, 301, 1, 8) * 40; g = warp(fft(1.1, 302, 3, 300, ax=1, ay=.03), 0, w); k = fft(2, 303, 2, ay=.25); cr = sm(.0, .05, np.abs(fft(1.6, 304, 2, ax=1, ay=.05) - .5)); return ramp(g * .65 + k * .35, (.50, .47, .43), (.78, .75, .71), (.97, .95, .92)) * (.70 + .30 * cr)[..., None], g * .6 + cr * .3, 2.6, .82 + 0 * g, 1.2
MADE = [snow, sand, cobble, pebbles, dirt, mud, cliff, rock, slate, claytile, thatch, hay, plaster, siding, paint, brushed, leather, knit, canvas, moon, ice, forest, hedge, wood, paper, rubber, velvet, hide, fur, feathers, scales, plank1]


def save(name, a, n, metres):
    a = np.clip(a, 0, 1); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(OUT / f"{name}_a.webp", quality=76, method=6); Image.fromarray((np.clip(n, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT / f"{name}_n.webp", quality=72, method=6); lin = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    return name, dict(m=metres, mean=[round(float(v), 4) for v in lin.reshape(-1, 3).mean(0)])


def made(i): f = MADE[i]; c, h, k, r, m = f(); return save(f.__name__, c, np.concatenate([normal(h, k), np.broadcast_to(np.clip(r, .04, 1)[..., None] if np.ndim(r) else r, (S, S, 1))], -1), m)


def scan(name):
    d, m, k = SCANS[name]; F = {}
    for f in d.iterdir():
        s = f.stem.lower()
        for key, tags in dict(diff=("diff", "color"), nor=("nor", ), rough=("rough", ), ao=("_ao", )).items():
            if any(t in s for t in tags): F.setdefault(key, f)
    L = lambda f, mode: np.asarray(Image.open(f).convert(mode).resize((S, S), Image.LANCZOS), float) / 255
    a = L(F["diff"], "RGB")
    if "ao" in F: a = a * (.55 + .45 * L(F["ao"], "L"))[..., None]
    im = Image.open(F["nor"]); n = np.asarray(im.convert("RGB").resize((S, S), Image.LANCZOS), float) / 255 if im.mode not in ("I;16", "I") else L(F["nor"], "RGB"); r = L(F["rough"], "L") if "rough" in F else np.full((S, S), .7); return save(name, a, np.dstack([n[..., 0], n[..., 1], r]), m)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[1:]; J = json.loads((OUT / "tex.json").read_text()) if (OUT / "tex.json").exists() else {}
    with ProcessPoolExecutor(5) as ex:
        a = ex.map(made, [i for i, f in enumerate(MADE) if not only or f.__name__ in only]); b = ex.map(scan, [k for k, v in SCANS.items() if (not only or k in only) and v[0].exists()])
        for k, v in list(a) + list(b): J[k] = v
    (OUT / "tex.json").write_text(json.dumps(dict(sorted(J.items())), indent=0)); print(len(J), "surfaces", round(sum(f.stat().st_size for f in OUT.iterdir()) / 1e6, 1), "MB")
