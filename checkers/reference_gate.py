#!/usr/bin/env python3
"""reference_gate.py <video.mp4> [name=other.mp4 ...] - compares a render with numbers measured on the three reference channels.

References were sampled on 2027-01-01 in the YouTube player at 1080x1920 (30-50 frames per video, one video per channel),
with the same arithmetic as here: CIELAB on a 180x320 copy, median over frames. One video each is a small sample:
treat the band as orientation, and always look at the frames too. edge = mean |dL| to the right and lower pixel."""
import sys
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
REF = {"RicksClips3000 6bQg6BE75nQ": dict(L50=40.7, L5=15.0, L95=80.6, C90=54.7, edge=6.8, bottom=3.3), "SegmentZero v6CeIQoC_Po": dict(L50=54.4, L5=11.9, L95=83.1, C90=43.5, edge=10.0, bottom=8.6), "BackwardsBrilliance _hbFIu5BJdA": dict(L50=58.3, L5=25.9, L95=87.6, C90=43.3, edge=7.5, bottom=4.9)}
KEY = ["L50", "L5", "L95", "C90", "edge", "bottom"]


def measure(p, n=50):
    c = cv2.VideoCapture(p); T = int(c.get(7)); want = set(np.linspace(0, T - 2, n).astype(int).tolist()); R = []; prev = None; mv = []; k = 0
    while True:
        ok, f = c.read()
        if not ok: break
        s = cv2.resize(f, (180, 320), interpolation=cv2.INTER_LINEAR)
        g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY).astype(np.float32)
        if prev is not None: mv.append(np.abs(g - prev).mean())
        prev = g
        if k in want:
            lab = cv2.cvtColor(s.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); L = lab[..., 0]; C = np.hypot(lab[..., 1], lab[..., 2]); e = np.abs(np.diff(L, axis=0))[:, :-1] + np.abs(np.diff(L, axis=1))[:-1]; R.append([*np.percentile(L, [50, 5, 95]), np.percentile(C, 90), e.mean(), e[240:].mean()])
        k += 1
    mv = np.array(mv); cuts = [i + 1 for i in range(len(mv)) if mv[i] > 16 and mv[i] > 2.5 * np.median(mv[max(0, i - 8):i + 9])]
    return dict(zip(KEY, np.median(R, 0))), cuts, float((mv < .15).mean()), T, (int(c.get(3)), int(c.get(4)))


if __name__ == "__main__":
    a = [x.split("=", 1) if "=" in x else ["render", x] for x in sys.argv[1:]]
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(lambda x: measure(x[1]), a))
    print(f"{'':34s}" + "".join(f"{k:>8s}" for k in KEY))
    for n, r in REF.items(): print(f"{n:34s}" + "".join(f"{r[k]:8.1f}" for k in KEY))
    bad = 0
    for i, ((n, _), (m, cuts, still, T, wh)) in enumerate(zip(a, res)):
        print(f"{n:34s}" + "".join(f"{m[k]:8.1f}" for k in KEY)); out = []
        for k in KEY:
            lo, hi = min(r[k] for r in REF.values()), max(r[k] for r in REF.values()); t = .08 * (hi + lo) / 2
            if m[k] < lo - t or (k in ("L50", "L5") and m[k] > hi + t): out.append(f"{k} {m[k]:.1f} outside {lo:.1f}-{hi:.1f}")
        print(f"   {wh[0]}x{wh[1]}, {T} frames, cuts at {cuts}, frozen frames {still:.0%} ->", "; ".join(out) or "inside the reference range"); bad += bool(out) and i == 0
    sys.exit(bad)
