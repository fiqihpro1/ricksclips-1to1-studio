#!/usr/bin/env python3
"""
Automated @RicksClips3000 Visual Parity Auditor (CIELAB + Hue Balance + Black Pixels + Loop Seam).
Measures every QA still under episodes/<slug>/out/qa_stills/ against references/look_and_light.md §1-§2,
and optionally inspects the rendered MP4 loop seam (last frame vs frame 0) per camera_and_cuts.md §5.
"""
from __future__ import annotations

import argparse
import glob
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

STUDIO = Path(__file__).resolve().parent.parent


def srgb_to_lab(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    rgb = arr.astype(np.float32) / 255.0
    rgb = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array(
        [
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041],
        ],
        dtype=np.float32,
    )
    xyz = rgb @ M.T
    xyz[..., 0] /= 0.95047
    xyz[..., 2] /= 1.08883
    eps, kappa = 0.008856, 903.3
    f = np.where(xyz > eps, np.cbrt(xyz), (kappa * xyz + 16.0) / 116.0)
    return 116.0 * f[..., 1] - 16.0, 500.0 * (f[..., 0] - f[..., 1]), 200.0 * (f[..., 1] - f[..., 2])


def measure_image(path: Path) -> dict:
    img = np.array(Image.open(path).convert("RGB"))
    L, a, b = srgb_to_lab(img)
    C = np.hypot(a, b)
    hue = (np.degrees(np.arctan2(b, a)) + 360.0) % 360.0
    sat = C >= 12.0
    if sat.any():
        hh = hue[sat]
        ob = float(np.mean((hh >= 30) & (hh < 110)) * 100.0)
        gr = float(np.mean((hh >= 110) & (hh < 200)) * 100.0)
        bv = float(np.mean((hh >= 200) & (hh < 320)) * 100.0)
        pr = float(np.mean((hh >= 320) | (hh < 30)) * 100.0)
    else:
        ob = gr = bv = pr = 0.0
    L50, L90 = np.percentile(L, [50, 90])
    C50, C90 = np.percentile(C, [50, 90])
    blk = float(np.mean(L < 5.0) * 100.0)
    return {
        "file": path.name,
        "L50": round(float(L50), 1),
        "L90": round(float(L90), 1),
        "dL": round(float(L90 - L50), 1),
        "C50": round(float(C50), 1),
        "C90": round(float(C90), 1),
        "blk_pct": round(blk, 2),
        "hue": {"OB": round(ob, 1), "GR": round(gr, 1), "BV": round(bv, 1), "PR": round(pr, 1)},
    }


def check_loop_seam(video_path: Path, out_jpg: Path) -> dict | None:
    if not video_path.exists():
        return None
    pr = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames,width,height", "-of", "json", str(video_path)],
        capture_output=True, text=True, check=False,
    )
    if pr.returncode != 0:
        return None
    info = json.loads(pr.stdout)["streams"][0]
    nb = int(info.get("nb_frames", 0))
    if nb < 2:
        return None

    def grab(idx: int) -> np.ndarray:
        raw = subprocess.check_output(
            ["ffmpeg", "-v", "error", "-i", str(video_path), "-vf", f"select=eq(n\\,{idx})", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
        )
        return np.frombuffer(raw, dtype=np.uint8).reshape((int(info["height"]), int(info["width"]), 3))

    f0 = grab(0)
    fl = grab(nb - 1)
    diff = float(np.mean(np.abs(f0.astype(np.float32) - fl.astype(np.float32))))
    # Build side-by-side seam check image scaled to ~800px wide
    tw = 400
    th = int(tw * f0.shape[0] / f0.shape[1])
    im0 = Image.fromarray(f0).resize((tw, th))
    iml = Image.fromarray(fl).resize((tw, th))
    sheet = Image.new("RGB", (tw * 2 + 8, th), (18, 18, 24))
    sheet.paste(iml, (0, 0))
    sheet.paste(im0, (tw + 8, 0))
    out_jpg.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_jpg, quality=88)
    return {"nb_frames": nb, "mean_rgb_diff_0_to_last": round(diff, 2), "seam_sheet": str(out_jpg)}


def main() -> None:
    ap = argparse.ArgumentParser(description="Audit CIELAB visual parity & loop seam for an episode")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--video", type=Path, help="Optional final MP4 path for loop-seam check")
    ap.add_argument("--strict-blk", type=float, default=3.0, help="Max allowed black pixel % (default 3.0)")
    args = ap.parse_args()

    out_dir = STUDIO / "episodes" / args.slug / "out"
    stills = sorted(Path(p) for p in glob.glob(str(out_dir / "qa_stills" / "s*.jpg")))
    if not stills:
        raise SystemExit(f"No stills found in {out_dir / 'qa_stills'}")

    print(f"=== VISUAL PARITY AUDIT: {args.slug} ({len(stills)} stills) ===")
    results = []
    warns = 0
    fails = 0
    for sp in stills:
        m = measure_image(sp)
        results.append(m)
        h = m["hue"]
        max_h_name, max_h_val = max(h.items(), key=lambda kv: kv[1])
        flags = []
        if m["blk_pct"] > args.strict_blk:
            flags.append(f"BLK>{args.strict_blk}%")
            fails += 1
        if max_h_val > 80.0:
            flags.append(f"HUE_{max_h_name}={max_h_val:.0f}%>80%")
            warns += 1
        if m["dL"] < 20.0:
            flags.append(f"LOW_CONTRAST(dL={m['dL']:.1f}<20)")
            warns += 1
        if m["C90"] > 58.0:
            flags.append(f"OVERSAT(C90={m['C90']:.1f}>58)")
            warns += 1
        flag_str = " | " + ", ".join(flags) if flags else ""
        print(
            f"  {m['file']:<14} L50={m['L50']:4.1f} L90={m['L90']:4.1f} dL={m['dL']:4.1f} "
            f"C50={m['C50']:4.1f} C90={m['C90']:4.1f} blk={m['blk_pct']:4.2f}% | "
            f"OB={h['OB']:4.0f}% GR={h['GR']:4.0f}% BV={h['BV']:4.0f}% PR={h['PR']:4.0f}%{flag_str}"
        )

    video = args.video or (out_dir / f"{args.slug}_final.mp4")
    loop = check_loop_seam(video, out_dir / "loop_seam.jpg")
    if loop:
        print(f"Loop seam (last f{loop['nb_frames']-1} -> f0): mean_rgb_diff={loop['mean_rgb_diff_0_to_last']} -> {loop['seam_sheet']}")
        if loop["mean_rgb_diff_0_to_last"] > 25.0:
            print(f"  WARN loop seam diff {loop['mean_rgb_diff_0_to_last']} > 25 (last frame does not closely match f0)")
            warns += 1

    font_ttf = STUDIO / "public" / "fonts" / "Montserrat-ExtraBold.ttf"
    if not font_ttf.exists():
        print("  WARN missing public/fonts/Montserrat-ExtraBold.ttf (captions will fall back to Inter)")
        warns += 1

    report_p = out_dir / "visual_parity.json"
    report_p.write_text(json.dumps({"stills": results, "loop": loop, "fails": fails, "warns": warns}, indent=2) + "\n", encoding="utf-8")
    print(f"SUMMARY: fails={fails}, warns={warns} -> {report_p}")
    raise SystemExit(1 if fails > 0 else 0)


if __name__ == "__main__":
    main()
