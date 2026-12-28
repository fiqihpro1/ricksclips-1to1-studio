#!/usr/bin/env python3
"""
Studio v11.0 Pure-White Captions, Subtle Documentary HUD & Final Audio Mux Compositor
(`tools/blender_v11/composite_captions_hud.py`).
Composites crisp @RicksClips3000 pure-white (`#FEFEFE` + thick `#181018` stroke, 1-3 words) captions
and sleek @SegmentZero telemetry/callout pills cleanly onto Blender Cycles OptiX rendered frames,
then encodes 1080x1920 @ 30fps H.264 + AAC 192k muxed with `audio/mix.wav`!
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

STUDIO = Path(__file__).resolve().parent.parent.parent
LEAD_FN = {
    "a", "an", "the", "in", "on", "at", "to", "of", "for", "by", "as", "is", "it", "he", "we", "my",
    "no", "so", "or", "if", "his", "her", "all", "one", "two", "di", "ke", "si", "yg", "ini", "itu",
    "tak", "ada", "dan", "pun",
}


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for cand in (
        STUDIO / "assets" / "fonts" / "Montserrat-ExtraBold.ttf",
        STUDIO / "public" / "fonts" / "Montserrat-ExtraBold.ttf",
        Path("C:/Windows/Fonts/ariblk.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
    ):
        if cand.exists():
            return ImageFont.truetype(str(cand), size)
    return ImageFont.load_default()


def build_caption_cards(words: list[dict], fps: int = 30) -> list[dict]:
    cards: list[dict] = []
    i = 0
    while i < len(words):
        c = words[i]["w"].strip()
        a = float(words[i]["a"])
        b = float(words[i]["b"])
        nxt = words[i + 1] if i + 1 < len(words) else None
        clean_c = re.sub(r"^[\"'(\u201c\u2018]+|[.,!?;:\"'()\u201d\u2019]+$", "", c).lower()
        can_pair = (
            nxt is not None
            and not re.search(r"[.,!?;:—]$", c)
            and clean_c in LEAD_FN
            and len(c) + 1 + len(nxt["w"].strip()) <= 13
            and float(nxt["a"]) - b <= 0.12
        )
        if can_pair and nxt is not None:
            cards.append({"text": f"{c} {nxt['w'].strip()}", "f0": int(round(a * fps)), "f1": int(round(float(nxt["b"]) * fps)) + 2})
            i += 2
        else:
            cards.append({"text": c, "f0": int(round(a * fps)), "f1": int(round(b * fps)) + 2})
            i += 1
    return cards


def draw_overlays_on_image(
    img: Image.Image,
    frame: int,
    cards: list[dict],
    font_cap: ImageFont.FreeTypeFont,
    font_wm: ImageFont.FreeTypeFont,
    font_pill: ImageFont.FreeTypeFont,
    font_sub: ImageFont.FreeTypeFont,
    with_captions: bool = True,
    with_hud: bool = True,
) -> Image.Image:
    w, h = img.size
    scale = w / 1080.0
    out = img.convert("RGBA")
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    if with_hud:
        # Subtle corner channel watermark
        d.text((int(42 * scale), int(38 * scale)), "Ø KOTAK LOGIKA", fill=(255, 255, 255, 130), font=font_wm)

        # Clean @SegmentZero rounded callout pills on key science/action beats (strictly y=15%, clear of faces!)
        pill = None
        if 486 <= frame < 768:
            pill = ("45°C PANAS", "BETON MEMUAI!", (249, 115, 22, 255))
        elif 774 <= frame < 880:
            pill = ("ASPAL MELEDAK!", "TANPA CELAH MUAI", (239, 68, 68, 255))
        elif 930 <= frame < 1088:
            pill = ("RUANG NAPAS", "CELAH GIGI BAJA", (56, 189, 248, 255))

        if pill:
            ptxt, psub, paccent = pill
            cx, cy = int(w * 0.50), int(h * 0.088)
            pw, ph = int(430 * scale), int(104 * scale)
            d.rounded_rectangle(
                (cx - pw // 2, cy - ph // 2, cx + pw // 2, cy + ph // 2),
                radius=int(22 * scale),
                fill=(15, 23, 42, 218),
                outline=paccent,
                width=max(2, int(4 * scale)),
            )
            d.text((cx, cy - int(16 * scale)), ptxt, fill=(255, 255, 255, 255), font=font_pill, anchor="mm")
            d.text((cx, cy + int(24 * scale)), psub, fill=paccent, font=font_sub, anchor="mm")

    if with_captions:
        active = next((c for c in cards if c["f0"] <= frame <= c["f1"]), None)
        if active:
            txt = active["text"]
            cy = int(h * 0.703)
            cx = w // 2
            sw = max(4, int(11 * scale))
            # Soft drop shadow + crisp thick plum-black outline + pure #FEFEFE white fill!
            d.text((cx, cy + int(7 * scale)), txt, fill=(10, 8, 16, 175), font=font_cap, anchor="mm", stroke_width=sw, stroke_fill=(10, 8, 16, 175))
            d.text((cx, cy), txt, fill=(254, 254, 254, 255), font=font_cap, anchor="mm", stroke_width=sw, stroke_fill=(24, 16, 26, 255))

    return Image.alpha_composite(out, ov).convert("RGB")


def composite_sequence(
    raw_dir: Path,
    out_dir: Path,
    words_json: Path,
    mix_wav: Path,
    final_mp4: Path,
    fps: int = 30,
) -> None:
    frames = sorted(raw_dir.glob("frame_*.png"))
    if not frames:
        raise FileNotFoundError(f"No Cycles PNG frames found in {raw_dir}")
    words = json.loads(words_json.read_text(encoding="utf-8")) if words_json.exists() else []
    cards = build_caption_cards(words, fps=fps)

    sample = Image.open(frames[0])
    target_w, target_h = 1080, 1920
    need_resize = sample.size != (target_w, target_h)
    sc = target_w / 1080.0
    f_cap = load_font(max(24, int(76 * sc)))
    f_wm = load_font(max(12, int(20 * sc)))
    f_pill = load_font(max(18, int(36 * sc)))
    f_sub = load_font(max(12, int(20 * sc)))

    comp_dir = out_dir / "_v11_comp_frames"
    comp_dir.mkdir(parents=True, exist_ok=True)
    for fp in frames:
        m = re.search(r"(\d+)", fp.stem)
        f_idx = int(m.group(1)) if m else 0
        im = Image.open(fp)
        if need_resize:
            im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
        res = draw_overlays_on_image(im, f_idx, cards, f_cap, f_wm, f_pill, f_sub, with_captions=True, with_hud=True)
        res.save(comp_dir / fp.name, "PNG", compress_level=1)

    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-framerate", str(fps),
        "-i", str(comp_dir / "frame_%04d.png"),
    ]
    if mix_wav.exists():
        cmd += ["-i", str(mix_wav), "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd += [
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium",
        str(final_mp4),
    ]
    subprocess.run(cmd, check=True)
    print(f"Composited & muxed Studio v11.0 Photoreal Cycles MP4 -> {final_mp4}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    ap.add_argument("--raw-dir", required=True)
    ap.add_argument("--out-mp4", default="")
    ap.add_argument("--fps", type=int, default=30)
    args = ap.parse_args()
    ep = STUDIO / "episodes" / args.episode
    out_mp4 = Path(args.out_mp4) if args.out_mp4 else (ep / "out" / f"{args.episode}_final.mp4")
    composite_sequence(
        Path(args.raw_dir),
        ep / "out",
        ep / "audio" / "words.json",
        ep / "audio" / "mix.wav",
        out_mp4,
        fps=args.fps,
    )


if __name__ == "__main__":
    main()
