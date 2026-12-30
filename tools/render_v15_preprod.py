#!/usr/bin/env python3
"""
Studio v15.0 Pre-Production Visualizer (`tools/render_v15_preprod.py`, from `7tf-im_fLuw` Steps 3-6):
  --mode people     : Renders 1-page Character Silhouette & 4-Face Sheet (`out/people_sheet_v15.png`)
                      + verifies black-silhouette distinctiveness across the hero cast!
  --mode storyboard : Renders 1-page numbered Storyboard Grid (`out/storyboard_v15.jpg`) showing EVERY
                      shot mid-frame with distance band (MACRO/CLOSE/MEDIUM/WIDE/AERIAL) BEFORE full render!
  --mode first10s   : Renders 20-frame 10-Second Silent Critique Sheet (`out/critique_10s_v15.jpg`, 1 frame
                      every 0.5s over 0..10s) so you inspect visual clarity with sound OFF & fix Top 3 defects!
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

STUDIO = Path(__file__).resolve().parent.parent


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for cand in (
        STUDIO / "public" / "fonts" / "Montserrat-ExtraBold.ttf",
        Path("C:/Windows/Fonts/arialbd.ttf"),
    ):
        if cand.exists():
            return ImageFont.truetype(str(cand), size)
    return ImageFont.load_default()


def grab_frame(out_dir: Path, mp4: Path, fr: int) -> Image.Image:
    """Prefer already-rendered nocap/world+char frames; fall back cleanly to decoded MP4."""
    nocap = out_dir / "_v13_nocap_frames" / f"frame_{fr:04d}.png"
    if nocap.exists():
        return Image.open(nocap).convert("RGB")
    wp = out_dir / "_v13_world_frames" / f"frame_{fr:04d}.png"
    cp = out_dir / "_v13_chars_1080p" / f"element-{fr:04d}.png"
    if wp.exists():
        im = Image.open(wp).convert("RGBA").resize((1080, 1920), Image.Resampling.LANCZOS)
        if cp.exists():
            c_im = Image.open(cp).convert("RGBA").resize((1080, 1920), Image.Resampling.LANCZOS)
            im = Image.alpha_composite(im, c_im)
        return im.convert("RGB")
    if mp4.exists():
        tmp = out_dir / f"_tmp_preprod_f{fr}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-vf", f"select='eq(n,{fr})'", "-frames:v", "1", str(tmp)],
            check=True,
        )
        im = Image.open(tmp).convert("RGB")
        tmp.unlink(missing_ok=True)
        return im
    raise FileNotFoundError(f"No frame source available for frame {fr} under {out_dir}")


def run_people_sheet(slug: str, comp_id: str, bundle_dir: Path) -> Path:
    out_dir = STUDIO / "episodes" / slug / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_png = out_dir / "people_sheet_v15.png"
    npx = "npx.cmd" if sys.platform == "win32" else "npx"
    if not bundle_dir.exists():
        subprocess.run(
            [npx, "remotion", "bundle", "src/index.ts", f"--out-dir={bundle_dir}", "--public-dir=src/hybrid/_empty_public"],
            cwd=str(STUDIO), check=True,
        )
    subprocess.run(
        [npx, "remotion", "still", str(bundle_dir), comp_id, str(out_png), "--frame=0", "--image-format=png", "--gl=angle"],
        cwd=str(STUDIO), check=True,
    )
    # Stamp crisp header & row labels onto the 1280x720 character sheet
    im = Image.open(out_png).convert("RGB")
    dr = ImageDraw.Draw(im)
    f_hdr = load_font(22)
    f_lbl = load_font(16)
    dr.rectangle([0, 0, im.width, 38], fill=(24, 18, 30))
    dr.text((16, 8), f"STUDIO v15.0 CHARACTER SILHOUETTE & 4-FACE SHEET — {slug}", fill=(254, 254, 254), font=f_hdr)
    dr.text((16, 46), "ROW 1: Full Color + Pure-Black Silhouette Test (distinct hat/hair/coat shapes)", fill=(35, 30, 42), font=f_lbl)
    dr.text((16, 405), "ROW 2: 4 Required Facial Expressions per Cast (Calm | Scared | Angry | Proud)", fill=(35, 30, 42), font=f_lbl)
    im.save(out_png, "PNG")
    print(f"[v15.0 People Sheet] Saved -> {out_png}")
    return out_png


def run_storyboard(slug: str) -> Path:
    out_dir = STUDIO / "episodes" / slug / "out"
    mot_p = out_dir / "_v13_scene_motion.json"
    mp4 = out_dir / f"{slug}_final.mp4"
    mot = json.loads(mot_p.read_text(encoding="utf-8"))
    sa = mot.get("shotAudit") or {}
    shots = sa.get("shots") or []
    if not shots:
        cuts = [0] + sorted(mot.get("shotCuts", [])) + [int(mot.get("frames", 1428))]
        shots = [{"idx": i, "f0": cuts[i], "f1": cuts[i + 1] - 1, "mid": (cuts[i] + cuts[i + 1] - 1) // 2, "durS": round((cuts[i + 1] - cuts[i]) / 30.0, 2), "band": "SHOT"} for i in range(len(cuts) - 1)]

    cols = 5
    rows = math.ceil(len(shots) / cols)
    tw, th = 270, 480
    pad = 8
    hdr_h = 46
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, hdr_h + rows * (th + pad) + pad), (18, 20, 28))
    dr_s = ImageDraw.Draw(sheet)
    f_hdr = load_font(22)
    f_tag = load_font(17)
    same_pairs = sa.get("consecutiveSameBand") or []
    dr_s.text((14, 10), f"STORYBOARD ({len(shots)} shots) | Cuts 0-5s: {sa.get('cutsInFirst5s', '?')} | Same-Dist Pairs: {len(same_pairs)}", fill=(254, 254, 254), font=f_hdr)

    for i, sh in enumerate(shots):
        fr = int(sh["mid"])
        tile = grab_frame(out_dir, mp4, fr).resize((tw, th), Image.Resampling.LANCZOS)
        dr = ImageDraw.Draw(tile)
        band = str(sh.get("band", "SHOT"))
        bcol = {"MACRO": (220, 38, 38), "CLOSE": (234, 88, 12), "MEDIUM": (37, 99, 235), "WIDE": (22, 163, 74), "AERIAL": (124, 58, 237)}.get(band, (51, 65, 85))
        dr.rectangle([0, 0, tw, 30], fill=(15, 16, 24))
        dr.rectangle([tw - 88, 2, tw - 4, 28], fill=bcol)
        dr.text((6, 5), f"S{i:02d} f{fr} ({sh.get('durS', 0):.1f}s)", fill=(254, 254, 254), font=f_tag)
        dr.text((tw - 82, 5), band, fill=(254, 254, 254), font=f_tag)
        c, r = i % cols, i // cols
        sheet.paste(tile, (pad + c * (tw + pad), hdr_h + pad + r * (th + pad)))

    out_jpg = out_dir / "storyboard_v15.jpg"
    sheet.save(out_jpg, "JPEG", quality=90)
    print(f"[v15.0 Storyboard] {len(shots)} shots | same_dist_pairs={same_pairs} -> {out_jpg}")
    return out_jpg


def run_first10s_critique(slug: str) -> Path:
    out_dir = STUDIO / "episodes" / slug / "out"
    mp4 = out_dir / f"{slug}_final.mp4"
    fps = 30
    frames = [i * (fps // 2) for i in range(20)]  # 0.0s, 0.5s, 1.0s ... 9.5s (20 stills!)
    cols, rows = 5, 4
    tw, th = 270, 480
    pad, hdr_h = 8, 46
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, hdr_h + rows * (th + pad) + pad), (18, 20, 28))
    dr_s = ImageDraw.Draw(sheet)
    f_hdr = load_font(22)
    f_tag = load_font(18)
    dr_s.text((14, 10), f"FIRST 10 SECONDS SILENT CRITIQUE (0.5s step) — Watch Muted & Fix Top-3 Weakest Things", fill=(250, 204, 21), font=f_hdr)

    for idx, fr in enumerate(frames):
        tile = grab_frame(out_dir, mp4, fr).resize((tw, th), Image.Resampling.LANCZOS)
        dr = ImageDraw.Draw(tile)
        dr.rectangle([4, 4, 152, 32], fill=(14, 16, 24))
        dr.text((10, 7), f"t={fr / fps:.1f}s (f{fr})", fill=(254, 254, 254), font=f_tag)
        c, r = idx % cols, idx // cols
        sheet.paste(tile, (pad + c * (tw + pad), hdr_h + pad + r * (th + pad)))

    out_jpg = out_dir / "critique_10s_v15.jpg"
    sheet.save(out_jpg, "JPEG", quality=90)
    print(f"[v15.0 10s Critique Sheet] 20 silent stills (0.0s..9.5s) -> {out_jpg}")
    return out_jpg


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v15.0 Pre-Production Sheet Generator (People, Storyboard, First-10s Critique)")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--mode", required=True, choices=["people", "storyboard", "first10s", "all"])
    ap.add_argument("--people-comp", default="HybridBridgePeopleSheetV15")
    ap.add_argument("--bundle-dir", default="out/bundle_v15")
    args = ap.parse_args()

    if args.mode in ("people", "all"):
        run_people_sheet(args.slug, args.people_comp, STUDIO / args.bundle_dir)
    if args.mode in ("storyboard", "all"):
        run_storyboard(args.slug)
    if args.mode in ("first10s", "all"):
        run_first10s_critique(args.slug)


if __name__ == "__main__":
    main()
