#!/usr/bin/env python3
"""
Embed a poster image (PNG/JPG/WebP) as a resized JPEG base64 data URI inside
episodes/<slug>/posterData.ts AND save public/posters/<name>.jpg.

Use this in Claude Free Desktop (or any environment without Nano Banana subagent)
to stay 100% 404-free inside RemotionAssetGate manifest.textures.

Example:
  python tools/embed_poster.py batu_rel_kereta path/to/poster.png --name rail_bed_blueprint
"""
from __future__ import annotations

import argparse
import base64
from pathlib import Path
from PIL import Image

STUDIO = Path(__file__).resolve().parent.parent


def main() -> None:
    ap = argparse.ArgumentParser(description="Embed poster image into episodes/<slug>/posterData.ts")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("image", help="Source image path (PNG, JPG, WebP)")
    ap.add_argument("--name", default="", help="Output filename stem under public/posters/ (defaults to <slug>_poster)")
    ap.add_argument("--var", default="POSTER_URL", help="Exported TS constant name (default: POSTER_URL)")
    ap.add_argument("--width", type=int, default=960, help="Target width (default: 960)")
    ap.add_argument("--height", type=int, default=720, help="Target height (default: 720)")
    ap.add_argument("--quality", type=int, default=85, help="JPEG quality 1-95 (default: 85)")
    args = ap.parse_args()

    src = Path(args.image)
    if not src.exists():
        raise SystemExit(f"Source image not found: {src}")

    ep_dir = STUDIO / "episodes" / args.slug
    if not ep_dir.exists():
        raise SystemExit(f"Episode folder not found: {ep_dir}")

    stem = args.name or f"{args.slug}_poster"
    dst = STUDIO / "public" / "posters" / f"{stem}.jpg"
    dst.parent.mkdir(parents=True, exist_ok=True)

    img = Image.open(src).convert("RGB").resize((args.width, args.height), Image.Resampling.LANCZOS)
    img.save(dst, format="JPEG", quality=args.quality, optimize=True)
    b64 = base64.b64encode(dst.read_bytes()).decode("ascii")

    ts_path = ep_dir / "posterData.ts"
    ts_path.write_text(f'export const {args.var} = "data:image/jpeg;base64,{b64}";\n', encoding="utf-8")

    print(f"Saved poster JPEG -> {dst} ({dst.stat().st_size} bytes)")
    print(f"Wrote base64 module -> {ts_path} (export const {args.var})")


if __name__ == "__main__":
    main()
