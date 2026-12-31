#!/usr/bin/env python3
"""
Studio v9.9 Direct Topic, Universal-TAM & 1.8M Viral Retention Automation Runner (`tools/run_topic_automation.py`).

MANDATORY Step 0 executed automatically whenever the user runs ANY video creation command:
- `ricksclips id` / `ricksclips long id`
- `ricksclips en` / `ricksclips long en`
- `ricksclips` / `bikin short` / `viral short id` / `ricks clips`

What it does automatically:
1. Executes `tools/channel_growth_analyzer.py` for the requested language (`id` or `en`), auditing EVERY
   uploaded Short & Long video live on YouTube across ALL 8 combined `@RicksClips3000` (10M–37M) +
   `@SegmentZero` (2.5M–6.4M Shorts & 122K–425K Long!) viral niche pillars.
2. Reads `plans/growth_state_<lang>.json` and selects the #1 highest-scoring FRESH viral topic (not yet
   uploaded AND prioritizing episodes not yet rendered locally) for `--format short` or `--format long`.
3. Matches the exact 3D Vast World (`world_theme` from the 14-world `MultiWorldStageBuilder` library),
   `preset`, 4-Act SegmentZero × RicksClips Parable Blueprint, locked thumbnail pairing, 0–3s hook,
   absurd 3D unfaedah comment-magnet gag, dividing `pinned_comment`, and companion YouTube `related_video` URL!
4. Saves the active selection to `plans/active_topic_pick.json` (plus `plans/active_topic_pick_<format>_<lang>.json`).
5. When `--scaffold` is passed, immediately creates the Studio v8.4 episode via `tools/new_episode.py`!
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

from score_story_ideas import heuristic_score_item
from topic_freshness_engine import (
    DEFAULT_LONG_MAX_AGE_DAYS,
    DEFAULT_SHORT_MAX_AGE_DAYS,
    check_duplicate,
    register_pick,
    release_slug,
    sync_registry,
)

STUDIO = Path(__file__).resolve().parent.parent
PLANS_DIR = STUDIO / "plans"
ACTIVE_PICK_JSON = PLANS_DIR / "active_topic_pick.json"

WORLD_KEYWORD_MAP: list[tuple[str, str, tuple[str, ...]]] = [
    ("wwii_battlefield_trench", "medieval_castle", ("tank", "perang", "tentara", "bunker", "landak ceko", "czech", "wwii", "nazi", "trench", "sniper", "ditch")),
    ("chemistry_science_lab", "modern_metro_cafe", ("nobel", "asam", "kimia", "lab", "aqua regia", "emas", "flask", "chemistry", "acid", "scientist", "dissolve")),
    ("ai_server_bunker", "modern_metro_cafe", ("ai ", " ai", "server", "robot", "algoritma", "shutdown", "off switch", "takeover", "hacker", "autonomous", "kode")),
    ("frozen_snow_town", "modern_metro_cafe", ("salju", "beku", "es ", "musim dingin", "rusia", "rumput kosong", "blackout", "snow", "frozen", "winter", "russia")),
    ("ancient_palace_courtyard", "medieval_castle", ("istana", "kerajaan", "guci", "gempa", "kuno", "kaisar", "kuburan", "empire", "ancient", "palace", "castle", "dynasty")),
    ("canyon_railroad_gorge", "modern_metro_cafe", ("kereta", "rel", "stasiun", "lokomotif", "pasir", "railroad", "train", "canyon", "track", "sand")),
    ("amusement_park_coaster", "modern_metro_cafe", ("roller coaster", "wahana", "dufan", "loop", "bianglala", "coaster", "ferris", "amusement", "golf")),
    ("prison_cell_atrium", "modern_metro_cafe", ("penjara", "napi", "sel", "sipir", "prison", "inmate", "cell", "jail", "pink")),
    ("corporate_office_floor", "modern_metro_cafe", ("kantor", "bos", "gaji", "lembur", "kerja", "bengong", "office", "desk", "salary", "boss", "random", "angka")),
    ("suburban_house_interior", "modern_metro_cafe", ("rumah", "sofa", "maling", "kamar", "perabot", "furniture", "burglar", "house", "living room")),
    ("stormy_ocean_galleon", "pirate_storm_sea", ("kapal", "laut", "badai", "pelaut", "ombak", "bajak laut", "sailor", "ship", "ocean", "storm", "galleon", "wave")),
    ("airport_runway_cabin", "modern_metro_cafe", ("pesawat", "bandara", "pilot", "kabin", "terbang", "plane", "airport", "flight", "runway", "window")),
    ("highway_countryside", "modern_metro_cafe", ("tol", "mobil", "nabrak", "polisi", "jalan raya", "motor", "highway", "crash", "driver", "traffic", "fixation")),
]


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return (s[:40].rstrip("_") or "riks_episode")


def infer_world_and_preset(topic_text: str) -> tuple[str, str]:
    low = topic_text.lower()
    for world_theme, preset, kws in WORLD_KEYWORD_MAP:
        if any(k in low for k in kws):
            return world_theme, preset
    return "city_avenue", "modern_metro_cafe"


def pick_best_related_long(state: dict[str, Any]) -> str:
    videos = (state.get("diagnosis") or {}).get("videos") or []
    longs = [v for v in videos if v.get("format") == "long" and v.get("url")]
    if not longs:
        return ""
    longs.sort(key=lambda x: (int(x.get("views") or 0), str(x.get("upload_date") or "")), reverse=True)
    return str(longs[0]["url"])


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v15.1 Zero-Repeat & Live-Freshness Topic Automation Runner")
    ap.add_argument("--format", dest="fmt", default="short", choices=["short", "long"], help="Video format (short 9:16 or long 16:9)")
    ap.add_argument("--lang", default="id", choices=["id", "en"], help="Target audience language (id or en)")
    ap.add_argument("--niche", default="", help="Optional niche pillar filter (railway_civil_eng, wwii_coldwar_espionage, ai_survival_future, hidden_science_survival, brain_instinct, everyday_paradox, loophole_social, history_mechanism)")
    ap.add_argument("--channel-id", default="UC5l1ji6d5uryb_IzhrICYWA", help="YouTube channel ID")
    ap.add_argument("--topic", default="", help="Optional manual topic override (still runs growth analyzer & checks anti-repeat registry)")
    ap.add_argument("--rank", type=int, default=1, help="1-indexed candidate rank to pick (default: 1 = highest fresh viral score)")
    ap.add_argument("--max-age-days", type=int, default=None, help="Max reference trend age in days (default: 90 Short, 180 Long)")
    ap.add_argument("--refresh-scout", action="store_true", help="Force live refresh of reference trend scout cache")
    ap.add_argument("--skip-fetch", action="store_true", help="Reuse latest cached YouTube snapshot & scout cache instead of live yt-dlp pull")
    ap.add_argument("--dry-run", action="store_true", help="Preview next fresh topic WITHOUT locking it into plans/topic_history_registry.json")
    ap.add_argument("--allow-repeat", action="store_true", help="Explicit override to allow a manual --topic even if already in history registry")
    ap.add_argument("--release", default="", help="Release a previously auto-picked/unmade slug from plans/topic_history_registry.json and exit")
    ap.add_argument("--scaffold", action="store_true", help="Immediately scaffold the picked episode via tools/new_episode.py")
    args = ap.parse_args()

    if args.release:
        ok = release_slug(args.release)
        print(f"RELEASE {'OK' if ok else 'NO_MATCH'}: {args.release}")
        return

    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    analyzer_cmd = [
        sys.executable,
        str(STUDIO / "tools" / "channel_growth_analyzer.py"),
        "--channel-id",
        args.channel_id,
        "--lang",
        args.lang,
    ]
    if args.niche:
        analyzer_cmd.extend(["--niche", args.niche])
    if args.skip_fetch:
        analyzer_cmd.append("--skip-fetch")
    if args.refresh_scout:
        analyzer_cmd.append("--refresh-scout")
    if args.max_age_days is not None:
        flag = "--max-age-days" if args.fmt == "short" else "--max-age-days-long"
        analyzer_cmd.extend([flag, str(args.max_age_days)])

    res = subprocess.run(analyzer_cmd, cwd=str(STUDIO), capture_output=True, text=True, check=False)
    if res.stdout:
        print(res.stdout.strip())
    if res.returncode != 0:
        if res.stderr:
            print(res.stderr.strip(), file=sys.stderr)
        sys.exit(res.returncode)

    state_path = PLANS_DIR / f"growth_state_{args.lang}.json"
    if not state_path.exists():
        state_path = PLANS_DIR / "growth_state.json"
    state = json.loads(state_path.read_text(encoding="utf-8"))
    related_long_url = pick_best_related_long(state) if args.fmt == "short" else ""

    registry = sync_registry(extra_videos=(state.get("diagnosis") or {}).get("videos") or [], save=True)
    max_age = args.max_age_days if args.max_age_days is not None else (
        DEFAULT_SHORT_MAX_AGE_DAYS if args.fmt == "short" else DEFAULT_LONG_MAX_AGE_DAYS
    )

    manual_topic = args.topic.strip()
    if manual_topic:
        world_theme, preset = infer_world_and_preset(manual_topic)
        max_len = 40 if args.fmt == "short" else 55
        clean_title = re.sub(r"\s*#shorts\b", "", manual_topic, flags=re.IGNORECASE).strip()
        if len(clean_title) > max_len:
            clean_title = clean_title[:max_len].rstrip(" ,;:-")
        is_dup, dup_reason, _ = check_duplicate({"slug": slugify(clean_title), "title": clean_title}, registry, fmt=args.fmt)
        if is_dup and not args.allow_repeat:
            print(f"BLOCKED REPEAT TOPIC: '{clean_title}' -> {dup_reason}", file=sys.stderr)
            print("Pass --allow-repeat ONLY if you intentionally want to remake this topic, or omit --topic for a 100% fresh auto-pick!", file=sys.stderr)
            sys.exit(2)
        pick: dict[str, Any] = {
            "source": "manual_topic_with_live_automation",
            "slug": slugify(clean_title),
            "lang": args.lang,
            "format": args.fmt,
            "title": clean_title,
            "title_len": len(clean_title),
            "viral_score": 92,
            "freshness_tier": "MANUAL_OVERRIDE" if is_dup else "MANUAL_FRESH",
            "preset": preset,
            "world_theme": world_theme,
            "thumb_text": "RAHASIA GILA!" if args.lang == "id" else "HIDDEN TRUTH!",
            "thumb_highlight": "GILA!" if args.lang == "id" else "TRUTH!",
            "hook_0_3s": f"Visual paradox hook for: {clean_title}",
            "unfaedah_gag": "Bystander filming REC phone + '0/10' paddle + rubber duck easter egg",
            "pinned_comment": (
                "Menurutmu ini jenius atau malah bikin geleng-geleng? Tim Setuju 👍 vs Tim Ragu 🤔?"
                if args.lang == "id"
                else "Genius hidden design or total madness? Vote below! 👇"
            ),
            "related_video_url": related_long_url,
            "benchmark_ref": "@RicksClips3000 10M-37M visual paradox formula",
        }
    else:
        pool_key = "top_viral_shorts" if args.fmt == "short" else "top_viral_longs"
        pool: list[dict[str, Any]] = list(state.get(pool_key) or [])
        # HARD ZERO-REPEAT & ANTI-STALE FILTER: NEVER fall back to already-uploaded, rendered, picked, or stale topics!
        strict_fresh: list[dict[str, Any]] = []
        for c in pool:
            if c.get("already_rendered_locally"):
                continue
            if c.get("origin") == "live_trend_scout" and int(c.get("age_days", 0)) > max_age:
                continue
            is_dup, _, _ = check_duplicate(c, registry, fmt=args.fmt, include_planned_long=True)
            if is_dup:
                continue
            strict_fresh.append(c)

        if not strict_fresh:
            print(
                f"ERROR: Zero fresh non-repeating {args.fmt} candidates left for lang={args.lang}! "
                "Re-run with --refresh-scout to fetch newest reference uploads or expand FRESH_UNTAPPED banks.",
                file=sys.stderr,
            )
            sys.exit(1)

        # Prioritize 100% fresh topics passing Studio v15.0 >=9/12 Story Scorer (`7tf-im_fLuw` Step 1)!
        enriched = [{**c, **heuristic_score_item(c)} for c in strict_fresh]
        qualified = [c for c in enriched if c["score_12"] >= 9] or enriched
        idx = max(0, min(len(qualified) - 1, args.rank - 1))
        chosen = qualified[idx]
        pick = {
            "source": f"auto_fresh_zero_repeat ({chosen.get('origin', 'live')})",
            "slug": chosen["slug"],
            "lang": args.lang,
            "format": args.fmt,
            "pillar": chosen.get("pillar", "railway_civil_eng"),
            "title": chosen["title"],
            "title_len": len(chosen["title"]),
            "source_title_en": chosen.get("source_title_en", ""),
            "source_id": chosen.get("source_id", ""),
            "source_url": chosen.get("source_url", ""),
            "source_channel": chosen.get("source_channel", ""),
            "source_upload_date": chosen.get("source_upload_date", ""),
            "age_days": chosen.get("age_days"),
            "freshness_tier": chosen.get("freshness_tier", "FRESH"),
            "needs_id_localization": bool(chosen.get("needs_id_localization", False)),
            "viral_score": chosen.get("viral_score", 95),
            "story_score_12": chosen.get("score_12", 10),
            "story_rubric_12": chosen.get("rubric_12", {}),
            "preset": chosen.get("preset", "modern_metro_cafe"),
            "world_theme": chosen.get("world_theme", "city_avenue"),
            "thumb_text": chosen.get("thumb_text", ""),
            "thumb_highlight": chosen.get("thumb_highlight", ""),
            "hook_0_3s": chosen.get("hook_0_3s", ""),
            "unfaedah_gag": chosen.get("unfaedah_gag", ""),
            "pinned_comment": chosen.get("pinned_comment", ""),
            "hub_long_slug": chosen.get("hub_long_slug", ""),
            "feeder_shorts": chosen.get("feeder_shorts", []),
            "chapters": chosen.get("chapters", []),
            "related_video_url": related_long_url,
            "benchmark_ref": chosen.get("benchmark_ref", chosen.get("why_it_monetizes", "")),
        }

    payload = {
        "studio_version": "16.0",
        "picked_at": dt.datetime.now().isoformat(timespec="seconds"),
        "dry_run": bool(args.dry_run),
        "anti_repeat_and_freshness": state.get("anti_repeat_and_freshness"),
        "channel_id": state.get("channel_id", args.channel_id),
        "channel_name": state.get("channel_name", args.channel_id),
        "subs": state.get("subs"),
        "monetization_ypp": state.get("monetization_ypp"),
        "niche_pillars": state.get("niche_pillars"),
        "two_number_diagnostic_protocol": state.get("two_number_diagnostic_protocol"),
        "parable_5act_mock_genius_blueprint": {
            "act1_frame0_mid_action_and_close_face_0_3s": "FRAME 0 ALREADY MID-ACTION + CLOSE READABLE FACE (0-1s) + SCALE JUMP BEFORE f40 (1.3s)! Open as a high-stakes human scene ('He + verb + absurd act' with job/life/money on the line — NEVER a date 'In 1995...' or textbook Q&A 'Kenapa X?'), zero choppy commas/pauses, cross the 73.4% Stayed-to-Watch Wall!",
            "act2_second_person_doubts_or_smirks_2_12s": "INSTANT HUMAN CONFLICT: A second character (boss, rival, official, crowd) doubts, smirks, or laughs at the hero within 0-12s (19/21 Shorts ABOVE THE WALL have a doubter; vary the device across last 5 shorts — no repeated crutch!). Link opening clauses smoothly with flowing connectors!",
            "act3_escalation_and_zero_spoiler_12_30s": "ZERO-SPOILER RULE (0-50%): Escalate physical chaos & stakes with 4-scale camera cycling (tight medium, extreme CU on emotional peaks, full body for motion, macro prop insert every 6-8s; never hold 1 face >1.5s; no character frozen >12f!).",
            "act4_you_see_xray_cutaway_30_40s": "MAGIC TURN ('You see...' / 'Soalnya...' / 'Ternyata...' at 55-65%): Cut straight into the 3D Fresnel X-Ray mechanism cutaway with one crisp household simile.",
            "act5_final_6s_anti_swipe_and_loop_40_48s": "KILL THE FINAL-6s CLIFF (>90-105% APV -> multi-million tier!): ZERO wrap-up moral or summary ('Jadi itulah kenapa...' / 'So that's why...'). Land the sharpest irony/mocker's punishment in the LAST 2-3 SECONDS, trim tail silence <0.08s, and glue directly back into Frame 0!",
        },
        "pick": pick,
        "next_commands": {
            "scaffold": f'python tools/new_episode.py {pick["slug"]} --format {args.fmt} --lang {args.lang} --preset {pick["preset"]} --world {pick["world_theme"]} --title "{pick["title"]}"',
            "grade_opening": f'python tools/grade_opening_3s.py --slug {pick["slug"]} --record',
            "lint_script": f'python tools/check_script_glist.py {pick["slug"]} --format {args.fmt} --v15 --v16',
            "tts": f'python tools/make_voice.py --episode {pick["slug"]} --lang {args.lang} --speaker-voices "Narrator:Charon,CharA:Fenrir,CharB:Puck" --tmax 1.08',
            "qa_stills": f'python tools/qa_all.py {pick["slug"]} --frames "0,30,120,240,420,620,820" --thumb-frame 0 --parity',
            "parity_gate": f'python tools/check_v77_parity.py {pick["slug"]} --strict-out --full-motion',
        },
    }
    if not args.dry_run:
        ACTIVE_PICK_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        scoped_pick = PLANS_DIR / f"active_topic_pick_{args.fmt}_{args.lang}.json"
        scoped_pick.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        register_pick(pick, status="picked", source="run_topic_automation.py")

    print("")
    mode_lbl = "DRY-RUN PREVIEW" if args.dry_run else "LOCKED IN ANTI-REPEAT REGISTRY"
    print(f"=== STUDIO v15.1 ZERO-REPEAT FRESH TOPIC ({args.fmt.upper()} | {args.lang.upper()} | {mode_lbl}) ===")
    print(f"  Slug        : {pick['slug']}")
    print(f"  Title       : {pick['title']} ({pick['title_len']}c)")
    print(f"  Freshness   : {pick.get('freshness_tier', 'FRESH')} | Source: {pick.get('source_channel') or pick.get('source')} {pick.get('source_upload_date', '')}")
    print(f"  Niche       : {pick.get('pillar', 'auto')} | Viral: {pick['viral_score']}/100 | Story12: {pick.get('story_score_12', '?')}/12")
    print(f"  World 3D    : {pick['world_theme']} (preset={pick['preset']})")
    print(f"  Thumb Text  : {pick['thumb_text']} [highlight={pick['thumb_highlight']}]")
    if pick.get("source_title_en"):
        print(f"  Ref EN      : {pick['source_title_en']} ({pick.get('source_url', '')})")
    if pick.get("hook_0_3s"):
        print(f"  Hook 0-3s   : {pick['hook_0_3s']}")
    if pick.get("pinned_comment"):
        print(f"  Pinned Cmt  : {pick['pinned_comment']}")
    if related_long_url:
        print(f"  Related Vid : {related_long_url}")
    if not args.dry_run:
        print(f"  Saved       : {ACTIVE_PICK_JSON} (+ locked in plans/topic_history_registry.json)")

    if args.scaffold:
        sc_cmd = [
            sys.executable,
            str(STUDIO / "tools" / "new_episode.py"),
            pick["slug"],
            "--format",
            args.fmt,
            "--lang",
            args.lang,
            "--preset",
            pick["preset"],
            "--world",
            pick["world_theme"],
            "--title",
            pick["title"],
        ]
        sc_res = subprocess.run(sc_cmd, cwd=str(STUDIO), capture_output=True, text=True, check=False)
        if sc_res.stdout:
            print(sc_res.stdout.strip())
        if sc_res.returncode != 0:
            if sc_res.stderr:
                print(sc_res.stderr.strip(), file=sys.stderr)
            sys.exit(sc_res.returncode)


if __name__ == "__main__":
    main()
