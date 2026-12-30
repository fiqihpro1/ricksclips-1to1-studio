#!/usr/bin/env python3
"""
Studio v15.0 12-Point Story Scorer (`tools/score_story_ideas.py`, from `7tf-im_fLuw` Step 1).

Scores every candidate story on 6 objective criteria (0..2 pts each, max 12; hard cutoff >= 9/12):
  1. strange_one_sentence : Strange/paradoxical in ONE sentence? (makes viewer ask "WHY?")
  2. visually_drawable    : Can you literally SEE & DRAW it happening in 3D?
  3. clever_turn          : One sharp, surprising clever turn/payoff?
  4. escalation           : Does something visibly grow, bend, flood, or escalate?
  5. two_sources          : Confirmed by >= 2 independent sources? (1 pt if single historical book w/ disclosure)
  6. compact_locations    : Fits cleanly inside 2-3 reusable 3D locations?

Usage:
  python tools/score_story_ideas.py --from-growth plans/growth_state_id.json
  python tools/score_story_ideas.py --input plans/story_candidates.json --min-score 9
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

from topic_freshness_engine import (
    DEFAULT_LONG_MAX_AGE_DAYS,
    DEFAULT_SHORT_MAX_AGE_DAYS,
    check_duplicate,
    sync_registry,
)

STUDIO = Path(__file__).resolve().parent.parent
CRITERIA = (
    ("strange_one_sentence", "Strange 1-Sent"),
    ("visually_drawable", "Visual/Draw"),
    ("clever_turn", "Clever Turn"),
    ("escalation", "Escalates"),
    ("two_sources", "2 Sources"),
    ("compact_locations", "2-3 Places"),
)


def heuristic_score_item(item: dict[str, Any]) -> dict[str, Any]:
    """Score a story candidate (respecting explicit 0..2 rubric overrides when provided!)."""
    rubric = dict(item.get("rubric_12") or {})
    title = str(item.get("title") or "")
    hook = str(item.get("hook_0_3s") or "")
    ref = str(item.get("benchmark_ref") or item.get("why_it_monetizes") or "")
    text = f"{title} {hook} {ref}".lower()

    if "strange_one_sentence" not in rubric:
        has_paradox = bool(re.search(r"\b(kenapa|why|ternyata|malah|tanpa|gagal|mundur|potong|lubang|melengkung|meledak|hilang|rahasia|backwards|smashes|owns itself|without)\b", text))
        rubric["strange_one_sentence"] = 2 if has_paradox and len(title) <= 58 else (1 if len(title) > 8 else 0)
    if "visually_drawable" not in rubric:
        has_concrete = bool(re.search(r"\b(jembatan|kereta|mobil|pesawat|gedung|lift|pintu|kapal|tank|pasir|salju|eskalator|gergaji|tower|bridge|train|car|plane|door|ship|wall|tree|road|post|bollard)\b", text))
        rubric["visually_drawable"] = 2 if has_concrete else 1
    if "clever_turn" not in rubric:
        has_turn = bool(re.search(r"\b(padahal|sebenarnya|malah|bukan|justru|selamat|hemat|trick|actually|instead|save|prevents|paradox)\b", text)) or bool(hook)
        rubric["clever_turn"] = 2 if has_turn else 1
    if "escalation" not in rubric:
        has_grow = bool(re.search(r"\b(panas|meledak|melengkung|retak|macet|banjir|roboh|jatuh|badai|crash|explode|crack|flood|melt|bend|grow|expand|45|miliar|billion)\b", text))
        rubric["escalation"] = 2 if has_grow else 1
    if "two_sources" not in rubric:
        srcs = item.get("sources") or []
        if len(srcs) >= 2:
            rubric["two_sources"] = 2
        elif len(srcs) == 1 or item.get("single_source_disclosure") or bool(ref):
            rubric["two_sources"] = 1
        else:
            rubric["two_sources"] = 0
    if "compact_locations" not in rubric:
        places = item.get("locations") or ([item.get("world_theme")] if item.get("world_theme") else [])
        rubric["compact_locations"] = 2 if 1 <= len(places) <= 3 else (1 if len(places) == 4 else 0)

    total = sum(max(0, min(2, int(rubric.get(k, 0)))) for k, _ in CRITERIA)
    return {
        "slug": item.get("slug", ""),
        "title": title,
        "rubric_12": {k: max(0, min(2, int(rubric.get(k, 0)))) for k, _ in CRITERIA},
        "score_12": total,
        "pass_9": total >= 9,
        "sources": item.get("sources") or [],
        "single_source_disclosure": bool(item.get("single_source_disclosure", False)),
        "world_theme": item.get("world_theme", ""),
    }


def score_pool(
    items: list[dict[str, Any]],
    min_score: int = 9,
    fmt: str = "short",
    enforce_dedup: bool = True,
    max_age_days: int | None = None,
) -> list[dict[str, Any]]:
    registry = sync_registry(save=False) if enforce_dedup else None
    age_cap = max_age_days if max_age_days is not None else (
        DEFAULT_SHORT_MAX_AGE_DAYS if fmt == "short" else DEFAULT_LONG_MAX_AGE_DAYS
    )
    scored: list[dict[str, Any]] = []
    for it in items:
        s = heuristic_score_item(it)
        status = "KEEP" if s["score_12"] >= min_score else "DROP"
        reject_reason = ""
        if enforce_dedup and registry is not None:
            is_dup, dup_reason, _ = check_duplicate(it, registry, fmt=fmt, include_planned_long=True)
            if is_dup:
                status = "DUP"
                reject_reason = dup_reason
        if status == "KEEP" and it.get("age_days") is not None and int(it["age_days"]) > age_cap:
            status = "STALE"
            reject_reason = f"age {it['age_days']}d > {age_cap}d limit"
        s["status"] = status
        s["reject_reason"] = reject_reason
        s["pass_9"] = status == "KEEP"
        s["freshness_tier"] = it.get("freshness_tier", "")
        scored.append(s)
    scored.sort(key=lambda x: (1 if x["pass_9"] else 0, x["score_12"]), reverse=True)
    return scored


def format_table(scored: list[dict[str, Any]], min_score: int = 9) -> str:
    hdr = f"| {'Score':>5} | {'Status':<7} | {'Str':>3} | {'Vis':>3} | {'Trn':>3} | {'Esc':>3} | {'Src':>3} | {'Loc':>3} | Title / Note |"
    sep = "|------:|:--------|----:|----:|----:|----:|----:|----:|:-------------|"
    rows = [hdr, sep]
    for s in scored:
        r = s["rubric_12"]
        st = s.get("status") or ("KEEP" if s["score_12"] >= min_score else "DROP")
        note = f" [{s['reject_reason'][:42]}]" if s.get("reject_reason") else ""
        rows.append(
            f"| {s['score_12']:>2}/12 | {st:<7} | {r['strange_one_sentence']:>3} | {r['visually_drawable']:>3} | "
            f"{r['clever_turn']:>3} | {r['escalation']:>3} | {r['two_sources']:>3} | {r['compact_locations']:>3} | {s['title'][:46]}{note} |"
        )
    return "\n".join(rows)


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v15.1 12-Point Story Scorer + Zero-Repeat/Anti-Stale Gate (>=9/12 cutoff)")
    ap.add_argument("--from-growth", type=Path, help="Score candidates directly from plans/growth_state_<lang>.json")
    ap.add_argument("--format", dest="fmt", default="short", choices=["short", "long"])
    ap.add_argument("--input", type=Path, help="JSON list of candidate stories")
    ap.add_argument("--min-score", type=int, default=9)
    ap.add_argument("--max-age-days", type=int, default=None)
    ap.add_argument("--no-dedup", action="store_true", help="Disable topic_history_registry duplicate blocking")
    ap.add_argument("--out-json", type=Path, default=None)
    args = ap.parse_args()

    items: list[dict[str, Any]] = []
    if args.input and args.input.exists():
        raw = json.loads(args.input.read_text(encoding="utf-8"))
        items = raw if isinstance(raw, list) else (raw.get("candidates") or [])
    elif args.from_growth and args.from_growth.exists():
        st = json.loads(args.from_growth.read_text(encoding="utf-8"))
        key = "top_viral_shorts" if args.fmt == "short" else "top_viral_longs"
        items = list(st.get(key) or [])
    else:
        raise SystemExit("Provide --from-growth <growth_state.json> or --input <candidates.json>")

    scored = score_pool(
        items,
        min_score=args.min_score,
        fmt=args.fmt,
        enforce_dedup=not args.no_dedup,
        max_age_days=args.max_age_days,
    )
    kept = [s for s in scored if s["pass_9"]]
    dups = sum(1 for s in scored if s["status"] == "DUP")
    stale = sum(1 for s in scored if s["status"] == "STALE")
    print(f"=== STUDIO v15.1 12-POINT STORY SCORER (cutoff >= {args.min_score}/12 | KEEP={len(kept)}/{len(scored)} | DUP={dups} | STALE={stale}) ===")
    print(format_table(scored[:15], min_score=args.min_score))
    if args.out_json:
        args.out_json.parent.mkdir(parents=True, exist_ok=True)
        args.out_json.write_text(json.dumps({"min_score": args.min_score, "kept": len(kept), "total": len(scored), "results": scored}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Saved -> {args.out_json}")


if __name__ == "__main__":
    main()
