#!/usr/bin/env python3
"""
Studio v8.2 High-CTR Viral Packaging & Publish Pack Generator (`tools/make_publish_pack.py`).
Fixes the exact channel growth bottlenecks measured on KotakLogika:
- Automatically strips `#Shorts`/`#shorts` out of titles (places hashtags ONLY in description!).
- Lints title length cleanly (`<= 40c` for Shorts, `<= 55c` for Long) and flags passive `"Cara ..."` titles.
- Embeds mandatory dividing Pinned Comment (breaks the 0-comment ceiling!) AND Shorts -> Long
  `Related Video` funnel instructions so Shorts views directly fuel Long 4,000 Watch-Hour monetization!
Never uploads automatically — user reviews metadata & video and completes login first.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
SAU_EXE = STUDIO.parent / "social-auto-upload" / ".venv" / "Scripts" / "sau.exe"


def sanitize_viral_title(raw_title: str, fmt: str) -> tuple[str, list[str]]:
    warns: list[str] = []
    # 1. Strip any `#Shorts` / `#shorts` hashtag clutter from title (belong in description ONLY!)
    cleaned = re.sub(r"\s*#shorts\b", "", raw_title, flags=re.IGNORECASE).strip()
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    if cleaned != raw_title.strip():
        warns.append("AUTO_STRIPPED_#SHORTS: Removed '#Shorts' from title (moved to description hashtags).")
    max_len = 40 if fmt == "short" else 55
    if len(cleaned) > max_len:
        warns.append(f"TITLE_OVER_MOBILE_LIMIT: '{cleaned}' is {len(cleaned)} chars (recommended <= {max_len}c for {fmt}).")
    if re.match(r"^\s*cara\s+", cleaned, re.IGNORECASE):
        warns.append("PASSIVE_TUTORIAL_TITLE: Avoid 'Cara ...' tutorial framing — reframe as a curiosity paradox ('Kenapa...?' / concrete twist!).")
    return cleaned[:100], warns


def main() -> None:
    ap = argparse.ArgumentParser(description="Build Studio v8.2 viral publish_meta.json and upload_guide.txt")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--format", dest="fmt", default="short", choices=["short", "long"])
    ap.add_argument("--title", required=True, help="Final video title (Short <= 40c, Long <= 55c; NEVER include #Shorts!)")
    ap.add_argument("--desc", required=True, help="Video description")
    ap.add_argument("--tags", default="faktaunik,sains,animasi3d,edukasi,kotaklogika", help="Comma-separated tags")
    ap.add_argument("--hashtags", default="#FaktaUnik #Sains #Animasi3D #Edukasi #Shorts", help="Space-separated hashtags (kept in description ONLY!)")
    ap.add_argument("--pinned-comment", required=True, help="Dividing binary question for pinned comment (breaks 0-comment ceiling!)")
    ap.add_argument("--related-video", default="", help="Matching YouTube Long video ID/URL to attach as Related Video on Shorts!")
    ap.add_argument("--related-title", default="", help="Title of the paired Long/companion video")
    ap.add_argument("--visibility", default="unlisted", choices=["public", "unlisted", "private"])
    ap.add_argument("--account", default="creator", help="Local sau account alias")
    args = ap.parse_args()

    ep_dir = STUDIO / "episodes" / args.slug
    out_dir = ep_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    final_mp4 = out_dir / f"{args.slug}_final.mp4"

    title, lint_warns = sanitize_viral_title(args.title, args.fmt)
    for w in lint_warns:
        print(f"WARN: {w}")

    tags_list = [t.strip() for t in args.tags.split(",") if t.strip()]
    hashtags_clean = args.hashtags.strip()
    if args.fmt == "long":
        hashtags_clean = re.sub(r"\s*#shorts\b", "", hashtags_clean, flags=re.IGNORECASE).strip()

    desc_parts = [args.desc.strip()]
    if args.related_video.strip():
        rel_url = args.related_video.strip()
        if not rel_url.startswith("http"):
            rel_url = f"https://www.youtube.com/watch?v={rel_url}"
        rel_lbl = f" ({args.related_title.strip()})" if args.related_title.strip() else ""
        desc_parts.append(f"Tonton versi lengkap mendalamnya di sini{rel_lbl}: {rel_url}")
    desc_parts.append(hashtags_clean)
    full_desc = "\n\n".join(p for p in desc_parts if p)

    meta = {
        "slug": args.slug,
        "format": args.fmt,
        "video_file": str(final_mp4),
        "video_exists": final_mp4.exists(),
        "title": title,
        "title_length": len(title),
        "title_mobile_safe": len(title) <= (40 if args.fmt == "short" else 55),
        "title_lint_warnings": lint_warns,
        "description": full_desc,
        "tags": tags_list,
        "hashtags": hashtags_clean.split(),
        "pinned_comment": args.pinned_comment.strip(),
        "related_video": args.related_video.strip() or None,
        "related_title": args.related_title.strip() or None,
        "visibility": args.visibility,
        "credits": "SFX & BGM: CC0 / Kevin MacLeod (verify assets/bgm/ license notes).",
        "upload_commands": {
            "youtube_login": f'"{SAU_EXE}" youtube login --account {args.account}',
            "youtube_check": f'"{SAU_EXE}" youtube check --account {args.account}',
            "youtube_upload": (
                f'"{SAU_EXE}" youtube upload-video --account {args.account} '
                f'--file "{final_mp4}" --title "{title}" '
                f'--desc "{full_desc}" '
                f'--tags "{",".join(tags_list)}" --visibility {args.visibility}'
            ),
            "instagram_note": f'"{SAU_EXE}" instagram --help (verify current flags before publishing)',
            "tiktok_note": "TikTok uses social-auto-upload/uploader/tk_uploader/main_chrome.py (no sau tiktok CLI).",
        },
    }

    meta_path = out_dir / "publish_meta.json"
    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    guide = [
        f"=== STUDIO v8.2 VIRAL PUBLISH PACK: {args.slug} ({args.fmt.upper()}) ===",
        f"Video : {final_mp4} (exists={final_mp4.exists()})",
        f"Title : {title} ({len(title)} chars | mobile_safe={meta['title_mobile_safe']})",
        f"Visib : {args.visibility}",
        "",
        "Description:",
        meta["description"],
        "",
        f"Tags: {', '.join(tags_list)}",
        f"Pinned Comment (POST & PIN IMMEDIATELY to break 0-comment ceiling!): {meta['pinned_comment']}",
    ]
    if meta["related_video"]:
        guide.append(f"Related Video (ATTACH in YouTube Studio Shorts -> Related Video!): {meta['related_video']} ({meta['related_title'] or ''})")
    guide.extend([
        "",
        "1) First-time YouTube browser login (done by user):",
        meta["upload_commands"]["youtube_login"],
        "2) Check login status:",
        meta["upload_commands"]["youtube_check"],
        "3) Upload (ONLY after user confirms title, visibility & platform):",
        meta["upload_commands"]["youtube_upload"],
        "",
        f"Instagram: {meta['upload_commands']['instagram_note']}",
        f"TikTok   : {meta['upload_commands']['tiktok_note']}",
    ])
    guide_path = out_dir / "upload_guide.txt"
    guide_path.write_text("\n".join(guide) + "\n", encoding="utf-8")
    print(f"Wrote {meta_path} and {guide_path}")


if __name__ == "__main__":
    main()
