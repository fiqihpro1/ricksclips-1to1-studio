#!/usr/bin/env python3
"""
Locked Consistent High-CTR Brand Thumbnail Generator for Studio v7.6 (@RicksClips3000 style).
Guarantees EVERY video (Short 1080x1920 & Long 1280x720) shares an unmistakable, clickable,
consistent visual brand defined in config/thumbnail_brand.json:
- Punchy color/contrast/sharpness grading + subtle dramatic radial vignette
- Locked top #FACC15 hairline brand bar (no ugly giant watermarks!)
- Montserrat-ExtraBold ALL-CAPS (2-3 words max, ZERO title duplication!)
- #FEFEFE primary + 1 vivid #FACC15 shock highlight word + thick #18121E plum-black stroke + shadow
- Optional crisp crimson/yellow curiosity arrow & glowing warning ring pointing at the story clue
- Auto-exports mobile shelf previews: thumb_short_160px.jpg (160x284) & thumb_long_120px.jpg (120x68)
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

STUDIO = Path(__file__).resolve().parent.parent
BRAND_PATH = STUDIO / "config" / "thumbnail_brand.json"


def hex_rgba(h: str, a: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def load_brand() -> dict:
    return json.loads(BRAND_PATH.read_text(encoding="utf-8"))


def extract_hero_frame(episode_dir: Path, frame_idx: int, src_mp4: Path | None = None) -> Path:
    out_dir = episode_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    # Prefer no-caption MP4 so captions never clash with big thumbnail hook text!
    candidates = [
        src_mp4,
        out_dir / f"{episode_dir.name}_nocap.mp4",
        out_dir / f"{episode_dir.name}_final.mp4",
    ]
    video = next((p for p in candidates if p and p.exists()), None)
    if video is None:
        mp4s = sorted(out_dir.glob("*_nocap.mp4")) + sorted(out_dir.glob("*_final.mp4"))
        if not mp4s:
            raise FileNotFoundError(f"No rendered MP4 found under {out_dir}")
        video = mp4s[0]

    hero_png = out_dir / "_thumb_hero_raw.png"
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-i", str(video),
        "-vf", f"select='eq(n,{frame_idx})'", "-frames:v", "1", str(hero_png),
    ]
    subprocess.run(cmd, check=True)
    if not hero_png.exists():
        raise RuntimeError(f"Failed to extract frame {frame_idx} from {video}")
    return hero_png


def cover_crop(img: Image.Image, target_w: int, target_h: int, focus_x: float = 0.5, focus_y: float = 0.45, zoom: float = 1.0) -> Image.Image:
    sw, sh = img.size
    zoom = max(1.0, min(2.4, zoom))
    target_ar = target_w / target_h
    src_ar = sw / sh
    if src_ar > target_ar:
        crop_h = int(sh / zoom)
        crop_w = int(crop_h * target_ar)
    else:
        crop_w = int(sw / zoom)
        crop_h = int(crop_w / target_ar)
    crop_w = min(sw, max(16, crop_w))
    crop_h = min(sh, max(16, crop_h))
    x0 = int(max(0, min(sw - crop_w, (sw - crop_w) * focus_x)))
    y0 = int(max(0, min(sh - crop_h, (sh - crop_h) * focus_y)))
    img = img.crop((x0, y0, x0 + crop_w, y0 + crop_h))
    return img.resize((target_w, target_h), Image.Resampling.LANCZOS)


def apply_brand_grade(img: Image.Image, brand: dict, is_short: bool) -> Image.Image:
    g = brand["grading"]
    out = ImageEnhance.Brightness(img.convert("RGB")).enhance(g["brightness"])
    out = ImageEnhance.Contrast(out).enhance(g["contrast"])
    out = ImageEnhance.Color(out).enhance(g["saturation"])
    out = ImageEnhance.Sharpness(out).enhance(g["sharpness"])

    w, h = out.size
    vig = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vig)
    rgb = tuple(brand["colors"]["vignette_rgb"])
    # Soft top readability gradient so big hook text ALWAYS pops effortlessly
    top_h = int(h * (0.34 if is_short else 0.38))
    for y in range(top_h):
        alpha = int(170 * ((1.0 - y / max(1, top_h)) ** 1.65))
        vd.line([(0, y), (w, y)], fill=(rgb[0], rgb[1], rgb[2], alpha))
    # Subtle outer corner vignette
    max_r = math.hypot(w * 0.5, h * 0.5)
    for step in range(14, 0, -1):
        frac = step / 14.0
        a = int(115 * g["vignette_strength"] * (frac ** 2))
        rx = w * (0.48 + (1.0 - frac) * 0.22)
        ry = h * (0.48 + (1.0 - frac) * 0.22)
        # draw border frame softly by blurring an outer mask
    edge = Image.new("L", (w, h), 0)
    ed = ImageDraw.Draw(edge)
    ed.rectangle([0, 0, w, h], fill=140)
    ed.ellipse([int(w * 0.06), int(h * 0.08), int(w * 0.94), int(h * 0.92)], fill=0)
    edge = edge.filter(ImageFilter.GaussianBlur(int(min(w, h) * 0.12)))
    vig_layer = Image.new("RGBA", (w, h), (rgb[0], rgb[1], rgb[2], 0))
    vig_layer.putalpha(edge.point(lambda p: int(p * g["vignette_strength"])))

    comp = Image.alpha_composite(out.convert("RGBA"), vig_layer)
    comp = Image.alpha_composite(comp, vig)
    return comp


def draw_curved_arrow(draw: ImageDraw.ImageDraw, x0: float, y0: float, x1: float, y1: float, color: str, stroke_col: str, width: int) -> None:
    mx = (x0 + x1) * 0.5 + (y0 - y1) * 0.18
    my = (y0 + y1) * 0.5 + (x1 - x0) * 0.14
    pts = []
    for i in range(25):
        t = i / 24.0
        px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t ** 2 * x1
        py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t ** 2 * y1
        pts.append((px, py))
    # Dark outer outline for instant separation over busy 3D backgrounds
    draw.line(pts, fill=hex_rgba(stroke_col), width=width + 12, joint="curve")
    draw.line(pts, fill=hex_rgba(color), width=width, joint="curve")
    # Arrowhead
    dx, dy = pts[-1][0] - pts[-4][0], pts[-1][1] - pts[-4][1]
    ang = math.atan2(dy, dx)
    head_len = width * 2.45
    left = (x1 - head_len * math.cos(ang - 0.52), y1 - head_len * math.sin(ang - 0.52))
    right = (x1 - head_len * math.cos(ang + 0.52), y1 - head_len * math.sin(ang + 0.52))
    tip = (x1 + math.cos(ang) * width * 0.6, y1 + math.sin(ang) * width * 0.6)
    draw.polygon([tip, left, right], fill=hex_rgba(color), outline=hex_rgba(stroke_col), width=6)


def draw_brand_text(
    comp: Image.Image,
    text: str,
    highlight: str,
    brand: dict,
    cfg: dict,
    is_short: bool,
) -> None:
    w, h = comp.size
    font_path = STUDIO / brand["font_path"]
    words = text.upper().split()
    hi = highlight.upper().strip(".,!?;: ")
    colors = brand["colors"]

    # Auto-fit 2-3 punchy words so text NEVER clips horizontally!
    max_w = int(w * (0.88 if is_short else 0.84))
    font_size = int(cfg["font_size"])
    probe = ImageDraw.Draw(comp)
    while font_size > 44:
        font = ImageFont.truetype(str(font_path), font_size)
        line_w = sum(probe.textlength(wd + " ", font=font) for wd in words)
        if line_w <= max_w:
            break
        font_size -= 4
    font = ImageFont.truetype(str(font_path), font_size)
    stroke_w = max(8, int(font_size * cfg["stroke_ratio"]))

    # Split into 2 stacked lines for Short if 3+ words, else crisp single bold punch line
    lines: list[list[str]] = []
    if is_short and len(words) >= 3:
        mid = len(words) // 2
        lines = [words[:mid], words[mid:]]
    else:
        lines = [words]

    # Shadow pass on separate alpha layer
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    fg = ImageDraw.Draw(comp)

    y_cursor = int(h * cfg["top_band_y_ratio"])
    line_step = int(font_size * 1.12)
    for line in lines:
        full_line = " ".join(line)
        line_w = fg.textlength(full_line, font=font)
        x_cursor = (w - line_w) * 0.5 if is_short else int(w * cfg.get("text_x_ratio", 0.06))
        for wd in line:
            clean = wd.strip(".,!?;:")
            fill_hex = colors["text_highlight"] if hi and clean == hi else colors["text_primary"]
            sd.text(
                (x_cursor + 6, y_cursor + 10),
                wd, font=font, fill=(10, 8, 18, 185),
                stroke_width=stroke_w, stroke_fill=(10, 8, 18, 185),
            )
            fg.text(
                (x_cursor, y_cursor),
                wd, font=font, fill=hex_rgba(fill_hex),
                stroke_width=stroke_w, stroke_fill=hex_rgba(colors["stroke"]),
            )
            x_cursor += fg.textlength(wd + " ", font=font)
        y_cursor += line_step

    shadow = shadow.filter(ImageFilter.GaussianBlur(7))
    # Composite shadow underneath crisp text by redrawing fg over shadow
    tmp = Image.alpha_composite(comp, shadow)
    fg2 = ImageDraw.Draw(tmp)
    y_cursor = int(h * cfg["top_band_y_ratio"])
    for line in lines:
        full_line = " ".join(line)
        line_w = fg2.textlength(full_line, font=font)
        x_cursor = (w - line_w) * 0.5 if is_short else int(w * cfg.get("text_x_ratio", 0.06))
        for wd in line:
            clean = wd.strip(".,!?;:")
            fill_hex = colors["text_highlight"] if hi and clean == hi else colors["text_primary"]
            fg2.text(
                (x_cursor, y_cursor),
                wd, font=font, fill=hex_rgba(fill_hex),
                stroke_width=stroke_w, stroke_fill=hex_rgba(colors["stroke"]),
            )
            x_cursor += fg2.textlength(wd + " ", font=font)
        y_cursor += line_step
    comp.paste(tmp)


def render_variant(
    raw_img: Image.Image,
    brand: dict,
    text: str,
    highlight: str,
    is_short: bool,
    out_path: Path,
    preview_path: Path,
    focus_x: float = 0.5,
    focus_y: float = 0.44,
    zoom: float = 1.0,
    ring_norm: tuple[float, float, float] | None = None,
    arrow_norm: tuple[float, float, float, float] | None = None,
) -> None:
    cfg = brand["short" if is_short else "long"]
    w, h = cfg["width"], cfg["height"]
    base = cover_crop(raw_img, w, h, focus_x=focus_x, focus_y=focus_y, zoom=zoom)
    comp = apply_brand_grade(base, brand, is_short=is_short)
    draw = ImageDraw.Draw(comp)
    colors = brand["colors"]

    # Curiosity warning ring pointing at exact defect/secret (normalized coords 0..1!)
    if ring_norm:
        rx, ry, rr = ring_norm[0] * w, ring_norm[1] * h, ring_norm[2] * min(w, h)
        glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], outline=hex_rgba(colors["accent_danger"], 220), width=18)
        glow = glow.filter(ImageFilter.GaussianBlur(12))
        comp = Image.alpha_composite(comp, glow)
        draw = ImageDraw.Draw(comp)
        draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], outline=hex_rgba(colors["stroke"]), width=16)
        draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], outline=hex_rgba(colors["accent_danger"]), width=10)

    # Signature curved red/yellow curiosity pointer arrow
    if arrow_norm:
        draw_curved_arrow(
            draw,
            arrow_norm[0] * w, arrow_norm[1] * h,
            arrow_norm[2] * w, arrow_norm[3] * h,
            colors["accent_danger"], colors["stroke"],
            width=18 if is_short else 13,
        )

    # Locked top hairline brand strip (skipped when brand_bar_height == 0 for pure cinema edge!)
    if int(cfg.get("brand_bar_height", 0)) > 0:
        draw.rectangle([0, 0, w, cfg["brand_bar_height"]], fill=hex_rgba(colors["brand_bar"]))
    draw_brand_text(comp, text, highlight, brand, cfg, is_short=is_short)

    rgb = comp.convert("RGB")
    rgb.save(out_path, "JPEG", quality=93, optimize=True)
    pw, ph = (160, 284) if is_short else (120, 68)
    rgb.resize((pw, ph), Image.Resampling.LANCZOS).save(preview_path, "JPEG", quality=88)
    print(f"Saved {out_path} ({w}x{h}) + preview {preview_path} ({pw}x{ph})")


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v7.6 Locked Brand High-CTR Thumbnail Builder")
    ap.add_argument("--episode", required=True, help="Episode slug under episodes/")
    ap.add_argument("--frame", type=int, default=0, help="Hero frame index to extract")
    ap.add_argument("--image", default="", help="Optional direct image path instead of extracting from MP4")
    ap.add_argument("--text", required=True, help="2-3 punchy hook words (NO title duplication!)")
    ap.add_argument("--highlight", default="", help="Single shock word highlighted in #FACC15")
    ap.add_argument("--format", dest="fmt", default="both", choices=["short", "long", "both"])
    ap.add_argument("--focus-x", type=float, default=0.5, help="Horizontal crop anchor (0=left, 1=right)")
    ap.add_argument("--focus-y", type=float, default=0.45, help="Vertical crop anchor (0=top, 1=bottom)")
    ap.add_argument("--zoom", type=float, default=1.0, help="Hero punch-in zoom factor (1.0..2.4)")
    ap.add_argument("--ring", default="", help="Normalized cx,cy,r circle over the secret/defect")
    ap.add_argument("--arrow", default="", help="Normalized x0,y0,x1,y1 curved curiosity arrow")
    args = ap.parse_args()

    brand = load_brand()
    ep_dir = STUDIO / "episodes" / args.episode
    out_dir = ep_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Prefer dedicated 0-HUD 1080x1920 clean render pass (`_thumb_hero_clean.png`) if present and fresh!
    clean_hero = out_dir / "_thumb_hero_clean.png"
    if args.image:
        raw_path = Path(args.image)
    elif clean_hero.exists() and (not (ep_dir / "Episode.tsx").exists() or clean_hero.stat().st_mtime >= (ep_dir / "Episode.tsx").stat().st_mtime):
        raw_path = clean_hero
        print(f"Using dedicated 0-HUD 1080x1920 hero still: {clean_hero}")
    else:
        raw_path = extract_hero_frame(ep_dir, args.frame)
    raw_img = Image.open(raw_path).convert("RGB")
    ring = tuple(float(v) for v in args.ring.split(",")) if args.ring else None
    arrow = tuple(float(v) for v in args.arrow.split(",")) if args.arrow else None

    if args.fmt in ("short", "both"):
        render_variant(
            raw_img, brand, args.text, args.highlight, True,
            out_dir / "thumb_short.jpg", out_dir / "thumb_short_160px.jpg",
            focus_x=args.focus_x, focus_y=args.focus_y, zoom=args.zoom, ring_norm=ring, arrow_norm=arrow,
        )
    if args.fmt in ("long", "both"):
        render_variant(
            raw_img, brand, args.text, args.highlight, False,
            out_dir / "thumb_long.jpg", out_dir / "thumb_long_120px.jpg",
            focus_x=args.focus_x, focus_y=args.focus_y, zoom=args.zoom, ring_norm=ring, arrow_norm=arrow,
        )


if __name__ == "__main__":
    main()
