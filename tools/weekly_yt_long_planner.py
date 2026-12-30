#!/usr/bin/env python3
"""
Weekly Saturday YouTube Long Research & Planning Collector.
Gathers channel metrics/videos via yt-dlp (best-effort, non-blocking if offline),
reads local learning memory if available, lists existing episodes to prevent repeats,
and generates a dated scaffold under plans/yt_long_<YYYY-MM-DD>.json for the upcoming week.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

from channel_growth_analyzer import LONG_HUB_BLUEPRINTS
from score_story_ideas import heuristic_score_item
from topic_freshness_engine import (
    DEFAULT_LONG_MAX_AGE_DAYS,
    get_fresh_candidates,
    sync_registry,
)

STUDIO = Path(__file__).resolve().parent.parent
PLANS_DIR = STUDIO / "plans"
EPISODES_DIR = STUDIO / "episodes"
MEMORY_PATHS = [
    Path(r"C:\Users\WINDOWS 11\Videos\DioramaShorts\CHANNEL_LEARNING_MEMORY.json"),
    Path(r"C:\Users\WINDOWS 11\Videos\DioramaShorts\LEARNING_RULES.md"),
]


def fetch_tab_entries(yt_dlp: str, url: str, limit: int) -> tuple[str | None, list[dict[str, Any]], str]:
    cmd = [yt_dlp, "--flat-playlist", "--dump-single-json", "--playlist-end", str(limit), url]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=45, check=False)
    if res.returncode != 0 or not res.stdout.strip():
        return None, [], (res.stderr or "")[:240]
    data = json.loads(res.stdout)
    entries = [
        {
            "id": e.get("id"),
            "title": e.get("title"),
            "view_count": e.get("view_count"),
            "duration": e.get("duration"),
            "url": e.get("url") or f"https://youtube.com/watch?v={e.get('id')}",
        }
        for e in (data.get("entries") or [])[:limit]
        if isinstance(e, dict)
    ]
    return data.get("title"), entries, ""


def fetch_channel_snapshot(channel_id: str, limit: int = 20) -> dict[str, Any]:
    yt_dlp = shutil.which("yt-dlp") or shutil.which("yt-dlp.exe")
    if not yt_dlp:
        return {"status": "yt-dlp_not_found", "videos": []}
    try:
        title_v, long_vids, err_v = fetch_tab_entries(yt_dlp, f"https://www.youtube.com/channel/{channel_id}/videos", limit)
        _, short_vids, _ = fetch_tab_entries(yt_dlp, f"https://www.youtube.com/channel/{channel_id}/shorts", limit)
        long_vids.sort(key=lambda x: x.get("view_count") or 0, reverse=True)
        if not long_vids and not short_vids:
            return {"status": "fetch_failed", "stderr": err_v[:300], "videos": [], "shorts_for_dedup": []}
        return {
            "status": "ok",
            "channel_title": title_v,
            "format_scope": "youtube_long_only",
            "long_count": len(long_vids),
            "videos": long_vids,
            "shorts_for_dedup": [{"id": s["id"], "title": s["title"], "format": "short"} for s in short_vids],
        }
    except Exception as exc:
        return {"status": "error", "error": str(exc), "videos": [], "shorts_for_dedup": []}


def next_week_dates(today: dt.date) -> dict[str, str]:
    # Next Sunday..Saturday window starting the day after Saturday run
    days_to_sun = (6 - today.weekday()) % 7
    if days_to_sun == 0:
        days_to_sun = 7
    sun = today + dt.timedelta(days=days_to_sun)
    sat = sun + dt.timedelta(days=6)
    return {"week_start": sun.isoformat(), "week_end": sat.isoformat()}


def main() -> None:
    ap = argparse.ArgumentParser(description="Collect data for the Saturday YouTube Long weekly planner (v15.1 Zero-Repeat & Freshness)")
    ap.add_argument("--channel-id", default="UC5l1ji6d5uryb_IzhrICYWA", help="YouTube channel ID")
    ap.add_argument("--lang", default="id", choices=["id", "en"])
    ap.add_argument("--max-age-days", type=int, default=DEFAULT_LONG_MAX_AGE_DAYS, help="Max age in days for live-scouted Long trends (default 180)")
    ap.add_argument("--out-dir", type=Path, default=PLANS_DIR)
    ap.add_argument("--skip-ytdlp", action="store_true")
    ap.add_argument("--refresh-scout", action="store_true")
    args = ap.parse_args()

    today = dt.date.today()
    week = next_week_dates(today)
    args.out_dir.mkdir(parents=True, exist_ok=True)

    existing_eps = sorted(d.name for d in EPISODES_DIR.iterdir() if d.is_dir()) if EPISODES_DIR.exists() else []
    mem_found = [str(p) for p in MEMORY_PATHS if p.exists()]
    channel = {"status": "skipped", "videos": [], "shorts_for_dedup": []} if args.skip_ytdlp else fetch_channel_snapshot(args.channel_id)

    # Sync canonical anti-repeat registry with ALL uploaded Longs, Shorts, local episodes & past weekly plans!
    extra_vids = [
        *[{"id": v.get("id"), "title": v.get("title"), "format": "long"} for v in (channel.get("videos") or [])],
        *(channel.get("shorts_for_dedup") or []),
    ]
    registry = sync_registry(extra_videos=extra_vids, save=True)
    fresh_longs, blocked_longs, fresh_meta = get_fresh_candidates(
        fmt="long",
        lang=args.lang,
        static_bank=LONG_HUB_BLUEPRINTS,
        registry=registry,
        max_age_days=args.max_age_days,
        skip_fetch=args.skip_ytdlp,
        force_refresh_scout=args.refresh_scout,
    )
    scored_fresh_longs = [{**c, **heuristic_score_item(c)} for c in fresh_longs]
    banned_history_list = [
        {
            "slug": e["slug"],
            "title": e["title"],
            "status": e["status"],
            "format": e["format"],
            "date": e["date"],
            "concepts": e.get("concepts", []),
        }
        for e in (registry.get("entries") or [])
    ]

    presets_path = STUDIO / "src" / "data" / "universal_presets.json"
    preset_ids = list(json.loads(presets_path.read_text(encoding="utf-8")).get("presets", {}).keys()) if presets_path.exists() else []

    payload = {
        "studio_version": "15.1",
        "generated_on": today.isoformat(),
        "upcoming_week": week,
        "format_scope": "youtube_long_only",
        "channel_id": args.channel_id,
        "channel_snapshot": {k: v for k, v in channel.items() if k != "shorts_for_dedup"},
        "existing_episodes": existing_eps,
        "available_3d_presets": preset_ids,
        "learning_memory_files": mem_found,
        "anti_repeat_and_freshness_gate": {
            "registry_file": str(PLANS_DIR / "topic_history_registry.json"),
            "registry_counts": registry["counts"],
            "max_age_days_long": args.max_age_days,
            "scout_status": fresh_meta["scout_status"],
            "recent_long_pillars_cooldown": registry.get("recent_long_pillars", [])[:3],
            "hard_rules": [
                "NEVER propose ANY concept already uploaded (Long or Short), rendered locally in episodes/, auto-picked, or planned in previous plans/yt_long_*.md files!",
                f"NEVER propose stale/old reference concepts older than {args.max_age_days} days; prioritize HOT_THIS_WEEK / FRESH_THIS_MONTH candidates from fresh_long_candidates below!",
                "Verify every chosen Long concept scores >= 9/12 on Studio v15.0 Story Scorer and checks out against >= 2 independent factual sources.",
            ],
        },
        "fresh_long_candidates": scored_fresh_longs[:10],
        "blocked_stale_or_duplicate_longs": blocked_longs[:15],
        "strictly_banned_topics_and_concepts": banned_history_list,
        "viral_retention_rules_v99": {
            "source_ref": "SK3d5000 1.8M Viral Animation Formula (https://youtu.be/-TWgV77eiWo)",
            "rule_1_strange_first_frame_and_thumb": "Thumbnail & Frame 0 must look STRANGE (NOT pretty!) — pass the 1-second 'What is he doing?!' test.",
            "rule_2_open_why_delayed_answer": "Open with a deliberate oddity that forces viewers to ask 'WHY?' and hold the true payoff answer until the final chapter.",
            "rule_3_zero_dead_seconds": "Cut every slow/boring section; keep a fresh visual reveal, problem escalation, or physical 3D comedy gag arriving continuously.",
            "rule_4_universal_everyday_tam_and_plain_title": "Choose universal everyday objects/experiences everyone knows (bridges, houses, boats, cars, planes, roads, trains, elevators, money) with dead-simple plain titles <=52c and ZERO jargon.",
            "rule_5_two_number_single_variable_iteration": "Diagnose ONLY CTR/First-Impression + AVD/Retention (plus Topic TAM) and change ONE variable at a time — NEVER blame hashtags or upload timing.",
        },
        "required_deliverables": [
            "YouTube Long (16:9, 8-12 min) performance diagnosis ONLY using the 2-Number + Single-Variable framework — no Shorts analysis, no hashtag/posting-time excuses",
            "3 analyzed YouTube Long (8-12 min, 16:9) video concepts on universal everyday mass-reach topics with strange-frame-0 spec, delayed-'WHY?' answer, zero-dead-seconds retention curve & 3-act/5-act chapter outline",
            "Dead-simple Plain Title + Strange 1280x720 Thumbnail pairing for each concept (<=52 chars, zero jargon, zero duplicated text, passes 1-second curiosity test)",
            "Hook scripts (first 30 seconds) planting an open 'WHY?' question + SEO description/tags/keywords + personal-experience pinned comment",
            "Long-to-Long binge-loop strategy (end-screen next-video pairing, playlist series, pinned link — NO Shorts)",
            "Day-by-day YouTube Long production & upload calendar (Sunday through Saturday) using 'ricksclips long id: <topic>'",
        ],
    }

    out_json = args.out_dir / f"yt_long_{today.isoformat()}_data.json"
    out_json.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote weekly YouTube Long research data (v15.1 Zero-Repeat) -> {out_json}")
    print(
        f"Upcoming week: {week['week_start']} .. {week['week_end']} | channel_status={channel['status']} "
        f"| banned_history={len(banned_history_list)} | fresh_longs={len(scored_fresh_longs)} | blocked={len(blocked_longs)}"
    )


if __name__ == "__main__":
    main()
