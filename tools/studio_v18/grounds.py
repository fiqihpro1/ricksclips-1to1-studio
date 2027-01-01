"""Painted ground textures for every place (1024 px tiles, cached)."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "studio_v17"))
from textures import crack, fbm, strokes
S = 1024
G = {"asphalt": ((98, 96, 104), "crack"), "concrete": ((150, 150, 156), "slab"), "cobble": ((118, 124, 138), "stones"), "dirt": ((92, 128, 166), "pebble"), "mud": ((62, 84, 108), "pebble"), "sand": ((142, 196, 228), "ripple"), "snow": ((250, 242, 234), "ripple"), "grass": ((60, 150, 112), "blades"), "forest": ((44, 104, 88), "blades"), "gravel": ((112, 118, 128), "pebble"), "redrock": ((74, 110, 190), "crack"), "moon": ((128, 126, 128), "crater"),
     "planks": ((88, 130, 172), "planks"), "wood": ((80, 126, 176), "planks"), "marble": ((206, 210, 216), "marble"), "tiles": ((206, 212, 214), "tiles"), "rockfloor": ((92, 88, 100), "crack"), "sea": ((150, 110, 36), "waves")}


def make(k):
    c, p = G[k]; rng = np.random.default_rng(sum(map(ord, k))); n = fbm(S, S, 5, rng, 5)[..., None]; im = (np.array(c, np.float32) * (.82 + .34 * n)).astype(np.float32)
    if p in ("planks",):
        for i in range(8):
            x = i * S // 8; im[:, x:x + S // 8] *= rng.uniform(.86, 1.12)
        im = strokes(im, rng, 5000, 40, 170, 1, 5, .12, np.pi / 2, .6)
        for i in range(9): cv2.line(im, (i * S // 8, 0), (i * S // 8, S), (np.array(c) * .38).tolist(), 7, cv2.LINE_AA)
        for i in range(8): y = int(rng.uniform(0, S)); cv2.line(im, (i * S // 8, y), ((i + 1) * S // 8, y), (np.array(c) * .42).tolist(), 5, cv2.LINE_AA); [cv2.circle(im, (i * S // 8 + dx, y + 14), 5, (np.array(c) * .35).tolist(), -1, cv2.LINE_AA) for dx in (22, S // 8 - 22)]
        return np.clip(im, 0, 255).astype(np.uint8)
    if p == "stones" or p == "tiles":
        m = 10 if p == "stones" else 6; q = S / m
        for j in range(-1, m + 1):
            for i in range(-1, m + 1):
                x, y = (i + (.5 if j % 2 and p == "stones" else 0)) * q, j * q; k2 = rng.uniform(.80, 1.18); a = np.array([[x + 5, y + 5], [x + q - 5, y + 5], [x + q - 5, y + q - 5], [x + 5, y + q - 5]]) + (rng.normal(0, 5, (4, 2)) if p == "stones" else 0); col = (np.array(c) * k2 if p == "stones" else np.array(c) * (1.06 if (i + j) % 2 else .80)).tolist(); cv2.fillPoly(im, [a.astype(np.int32)], col, cv2.LINE_AA); cv2.polylines(im, [a.astype(np.int32)], True, (np.array(c) * .42).tolist(), 5, cv2.LINE_AA)
        return np.clip(strokes(im, rng, 5000, 8, 50, 2, 7, .10, None, .5), 0, 255).astype(np.uint8)
    im = strokes(im, rng, 9000 if p != "blades" else 26000, 10, 46, 2, 7, .10 if p != "blades" else .20, -np.pi / 2 if p == "blades" else None, .7)
    if p == "crack": [crack(im, rng, rng.integers(0, S), rng.integers(0, S), rng.uniform(0, 6.3), 14, 24, (np.array(c) * .55).tolist(), 4) for _ in range(7)]
    if p == "slab":
        for t in (0, S // 2): cv2.line(im, (0, t + 4), (S, t + 4), (np.array(c) * .55).tolist(), 7, cv2.LINE_AA); cv2.line(im, (t + 4, 0), (t + 4, S), (np.array(c) * .55).tolist(), 7, cv2.LINE_AA)
        [crack(im, rng, rng.integers(0, S), rng.integers(0, S), rng.uniform(0, 6.3), 12, 24, (np.array(c) * .62).tolist(), 3) for _ in range(4)]
    if p == "pebble": [cv2.ellipse(im, (int(x), int(y)), (int(r), int(r * .7)), rng.uniform(0, 180), 0, 360, (np.array(c) * rng.uniform(.6, 1.4)).tolist(), -1, cv2.LINE_AA) for x, y, r in zip(rng.uniform(0, S, 520), rng.uniform(0, S, 520), rng.uniform(3, 11, 520))]
    if p in ("ripple", "waves"):
        xx = np.arange(0, S + 8, 8)
        for i in range(26 if p == "ripple" else 40): y = i * S / (26 if p == "ripple" else 40); ys = y + 12 * np.sin(xx * 2 * np.pi * 3 / S + i) + 6 * np.sin(xx * 2 * np.pi * 7 / S + i * 2); pts = np.stack([xx, ys], 1).astype(np.int32); a = rng.integers(0, len(xx) - 40); cv2.polylines(im, [pts[a:a + rng.integers(20, 60)]], False, (np.array(c) * (.88 if i % 2 else 1.12)).tolist() if p == "ripple" else (236, 214, 150) if i % 3 else (255, 250, 236), 5 if p == "ripple" else 4, cv2.LINE_AA)
    if p == "crater": [(cv2.circle(im, (int(x), int(y)), int(r), (np.array(c) * .74).tolist(), -1, cv2.LINE_AA), cv2.circle(im, (int(x + r * .14), int(y + r * .16)), int(r * .82), (np.array(c) * 1.02).tolist(), -1, cv2.LINE_AA)) for x, y, r in zip(rng.uniform(0, S, 26), rng.uniform(0, S, 26), rng.uniform(12, 70, 26))]
    if p == "marble":
        [crack(im, rng, rng.integers(0, S), rng.integers(0, S), rng.uniform(0, 6.3), 20, 40, (186, 176, 172), 5) for _ in range(8)]
        for t in (0, S // 2): cv2.line(im, (0, t + 3), (S, t + 3), (140, 134, 140), 5); cv2.line(im, (t + 3, 0), (t + 3, S), (140, 134, 140), 5)
    return np.clip(im, 0, 255).astype(np.uint8)


def build(out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True); t = [k for k in G if not (out / f"g_{k}.png").exists()]
    with ThreadPoolExecutor(6) as ex: list(ex.map(lambda k: cv2.imwrite(str(out / f"g_{k}.png"), make(k)), t))


if __name__ == "__main__": build(sys.argv[1])
