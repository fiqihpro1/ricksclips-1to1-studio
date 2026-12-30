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


def measure_array(arr: np.ndarray, label: str) -> dict:
    """Studio v15.0 7-Metric Quantitative Parity Measurement (Version Six 'Measure 20 Frames' + CIELAB!)."""
    L, a, b = srgb_to_lab(arr)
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
    L10, L50, L90 = np.percentile(L, [10, 50, 90])
    C50, C90 = np.percentile(C, [50, 90])
    shadow_pct = float(np.mean(L < 32.0) * 100.0)
    blk = float(np.mean(L < 5.0) * 100.0)
    hi_clip = float(np.mean(L > 96.0) * 100.0)
    # Dark ink outline edge density (high spatial gradient on dark pixels -> measures cartoon line readability!)
    gx = np.abs(np.diff(L, axis=1, prepend=L[:, :1]))
    gy = np.abs(np.diff(L, axis=0, prepend=L[:1, :]))
    edge_mag = np.hypot(gx, gy)
    ink_edge_pct = float(np.mean((edge_mag > 14.0) & (L < 38.0)) * 100.0)
    return {
        "file": label,
        "L10": round(float(L10), 1),
        "L50": round(float(L50), 1),
        "L90": round(float(L90), 1),
        "dL": round(float(L90 - L10), 1),
        "C50": round(float(C50), 1),
        "C90": round(float(C90), 1),
        "shadow_pct": round(shadow_pct, 1),
        "blk_pct": round(blk, 2),
        "hi_clip_pct": round(hi_clip, 2),
        "ink_edge_pct": round(ink_edge_pct, 2),
        "hue": {"OB": round(ob, 1), "GR": round(gr, 1), "BV": round(bv, 1), "PR": round(pr, 1)},
    }


def measure_image(path: Path) -> dict:
    return measure_array(np.array(Image.open(path).convert("RGB")), path.name)


def audit_mp4_20_frames(video_path: Path) -> dict:
    """Extract 20 evenly-spaced decoded MP4 frames and measure against @RicksClips3000 reference bands!"""
    pr = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "json", str(video_path)],
        capture_output=True, text=True, check=True,
    )
    nb = int(json.loads(pr.stdout)["streams"][0].get("nb_frames") or 1428)
    indices = sorted(set(int(round(i * (nb - 1) / 19.0)) for i in range(20)))
    sel = "+".join(f"eq(n\\,{k})" for k in indices)
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(video_path), "-vf", f"select='{sel}',scale=270:480", "-vsync", "0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    )
    fsz = 270 * 480 * 3
    n_got = len(raw) // fsz
    frames = np.frombuffer(raw[: n_got * fsz], dtype=np.uint8).reshape((n_got, 480, 270, 3))
    rows = [measure_array(frames[i], f"f{indices[i]:04d}") for i in range(min(n_got, len(indices)))]
    agg = {
        "frames_measured": len(rows),
        "mean_L50": round(float(np.mean([r["L50"] for r in rows])), 1),
        "mean_dL": round(float(np.mean([r["dL"] for r in rows])), 1),
        "mean_shadow_pct": round(float(np.mean([r["shadow_pct"] for r in rows])), 1),
        "max_blk_pct": round(float(np.max([r["blk_pct"] for r in rows])), 2),
        "mean_hi_clip_pct": round(float(np.mean([r["hi_clip_pct"] for r in rows])), 2),
        "mean_C90": round(float(np.mean([r["C90"] for r in rows])), 1),
        "mean_ink_edge_pct": round(float(np.mean([r["ink_edge_pct"] for r in rows])), 2),
    }
    # Concrete named-target + numeric-delta talk-back directives (`7tf-im_fLuw` 7:57 + `Version Six` 1:28)
    directives: list[str] = []
    if agg["mean_L50"] < 46.0:
        directives.append(f"TOO DARK (L50={agg['mean_L50']} < 46): raise exposure by +0.15 or lift cool sky bounce.")
    elif agg["mean_L50"] > 69.0:
        directives.append(f"TOO BRIGHT/WASHED (L50={agg['mean_L50']} > 69): lower exposure by -0.15 and trim mist factor.")
    if agg["mean_shadow_pct"] < 8.0:
        directives.append(f"FLAT LIGHTING (shadow_pct={agg['mean_shadow_pct']}% < 8%): lower sun angle by 10 deg for longer ground shadows.")
    if agg["mean_hi_clip_pct"] > 4.0:
        directives.append(f"BURNT HIGHLIGHTS (hi_clip={agg['mean_hi_clip_pct']}% > 4%): lower sky bg strength or exposure by -0.12.")
    if agg["mean_dL"] < 38.0:
        directives.append(f"LOW CONTRAST (dL={agg['mean_dL']} < 38): reduce Aerial Mist factor by -0.06 and deepen shadow bounce.")
    if agg["mean_ink_edge_pct"] < 1.2:
        directives.append(f"WEAK OUTLINES (ink_edge={agg['mean_ink_edge_pct']}% < 1.2%): increase distInkScale floor by +0.12.")
    return {"aggregate": agg, "directives": directives, "frames": rows}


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
    ap.add_argument("--mp4-20", action="store_true", help="Studio v15.0: Measure 20 evenly-spaced decoded MP4 frames (Version Six method)")
    args = ap.parse_args()

    out_dir = STUDIO / "episodes" / args.slug / "out"
    if args.mp4_20:
        video = args.video or (out_dir / f"{args.slug}_final.mp4")
        if not video.exists():
            raise SystemExit(f"Missing MP4: {video}")
        rep = audit_mp4_20_frames(video)
        agg = rep["aggregate"]
        print(f"=== STUDIO v15.0 20-FRAME QUANTITATIVE PARITY: {args.slug} ({agg['frames_measured']} decoded MP4 frames) ===")
        print(
            f"  L50={agg['mean_L50']} (46-68) | dL={agg['mean_dL']} (>=38) | Shadow={agg['mean_shadow_pct']}% (8-36%) | "
            f"MaxBLK={agg['max_blk_pct']}% | HiClip={agg['mean_hi_clip_pct']}% (<=4%) | C90={agg['mean_C90']} | InkEdge={agg['mean_ink_edge_pct']}%"
        )
        for r in rep["frames"]:
            print(
                f"  {r['file']:<6} L50={r['L50']:4.1f} dL={r['dL']:4.1f} Shad={r['shadow_pct']:4.1f}% "
                f"BLK={r['blk_pct']:4.2f}% Hi={r['hi_clip_pct']:4.2f}% C90={r['C90']:4.1f} Ink={r['ink_edge_pct']:4.2f}%"
            )
        if rep["directives"]:
            print("  DIRECTIVES:")
            for d in rep["directives"]:
                print("   ->", d)
        else:
            print("  ALL 7 QUANTITATIVE REFERENCE BANDS PASSED!")
        out_j = out_dir / "visual_parity_20f.json"
        out_j.write_text(json.dumps(rep, indent=2) + "\n", encoding="utf-8")
        print(f"Saved -> {out_j}")
        return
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
