#!/usr/bin/env python3
"""
Studio v16.0 Pre-Animation 3-Second Opening Wall & 5-Point Retention Grader (`tools/grade_opening_3s.py`).

Unifies the BEST empirical retention mechanics from:
  1. WinkLore `OPENINGS_BENCHMARK.md` (31 real published Shorts + The 73.4% Stayed-to-Watch Wall
     + >90% APV 2.8M–3.5M viral threshold + "Somebody laughs/smirks: yes/no" + Anti-Crutch
     repeated opening device detector across last 5 shorts).
  2. Elves Work `shorts-retention-auditor` & 6-Step Viral Algorithm Trigger:
     - 0–3s Scroll Stopper & Continuous Flow (zero dates, zero greetings, zero choppy pauses)
     - 3–10s Early-Drop Shield (action escalation + flowing connectors + <f40 scale jump)
     - Zero-Spoiler Rule (hold real explanation behind "You see..." / "Soalnya..." at 50–70%)
     - Final-6s Anti-Swipe Killer (BAN wrap-up moral/summary sentences; peak irony in final 2–3s!)
     - Seamless Loop (<0.08–0.20s tail silence + grammatical/keyword callback to Word 1).
  3. KotakLogika's own live channel data (`plans/channel_history.json` & `plans/topic_history_registry.json`).

Run BEFORE animating a single frame:
  python tools/grade_opening_3s.py --slug <episode_slug> [--frame0 "Close-up of hero & smirking boss..."]
  python tools/grade_opening_3s.py --line "He chewed dry rice..." --frame0 "Close face + smirking emperor"
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path
from typing import Any

STUDIO = Path(__file__).resolve().parent.parent
PLANS_DIR = STUDIO / "plans"
EPISODES_DIR = STUDIO / "episodes"
OPENING_HISTORY_JSON = PLANS_DIR / "opening_devices_history.json"

# Empirical benchmarks from references/OPENINGS_BENCHMARK.md (31 published Shorts; The Wall = 73.4% Stayed!)
WALL_THRESHOLD_PCT = 73.4
EMPIRICAL_BENCHMARKS: list[dict[str, Any]] = [
    {"rank": 1, "side": "ABOVE", "stayed": 85.2, "apv": 81.6, "views": 51007, "doubter": "no (smirk)", "device": "life_bet_absurd_act", "line": "He chewed dry rice in front of the emperor, knowing that if it came out dry, he'd lose his head."},
    {"rank": 4, "side": "ABOVE", "stayed": 83.9, "apv": 90.7, "views": 3503236, "doubter": "no (smirk)", "device": "life_bet_absurd_act", "line": "The cook swallowed poison in front of the emperor, or so the silver said."},
    {"rank": 6, "side": "ABOVE", "stayed": 82.9, "apv": 93.7, "views": 2831714, "doubter": "yes", "device": "property_bet_challenge", "line": "A farmer split a stick in two and told the sheriff, if these halves ever stop matching, take my farm."},
    {"rank": 7, "side": "ABOVE", "stayed": 82.9, "apv": 82.5, "views": 44852, "doubter": "yes", "device": "sabotage_while_mocked", "line": "He moved one tiny mark on a dipstick while a Nazi officer laughed behind him."},
    {"rank": 11, "side": "ABOVE", "stayed": 81.3, "apv": 82.2, "views": 92691, "doubter": "yes", "device": "absurd_volunteer_stakes", "line": "He volunteered to carry red-hot iron with his bare hand just to prove he wasn't a thief."},
    {"rank": 12, "side": "ABOVE", "stayed": 81.2, "apv": 83.4, "views": 200293, "doubter": "yes", "device": "counterintuitive_survival", "line": "He blew a whistle and 30 kids dove under their wooden desks to hide from an atomic bomb."},
    {"rank": 15, "side": "ABOVE", "stayed": 80.0, "apv": 92.0, "views": 61752, "doubter": "yes", "device": "david_vs_goliath_act", "line": "A boy attacked a cannon with a bucket of water."},
    {"rank": 22, "side": "BELOW", "stayed": 71.8, "apv": 58.7, "views": 4413, "doubter": "no", "device": "location_trivia_opener", "line": "In Japan, train drivers point at nothing and shout at no one all day long."},
    {"rank": 25, "side": "BELOW", "stayed": 63.2, "apv": 52.7, "views": 1770, "doubter": "no", "device": "solo_worker_no_doubter", "line": "He drilled a hole in a cheap coin and Japan's vending machines started paying him."},
    {"rank": 28, "side": "BELOW", "stayed": 60.9, "apv": 69.1, "views": 2678, "doubter": "no", "device": "static_bio_opener", "line": "He was the best rat catcher in all of Hanoi and he had never killed a single rat."},
    {"rank": 31, "side": "BELOW", "stayed": 45.4, "apv": 74.2, "views": 2516, "doubter": "no", "device": "textbook_question_explainer", "line": "How does a painkiller know where it hurts?"},
]

DOUBTER_PATTERNS = re.compile(
    r"\b(laugh|laughed|laughs|smirk|smirked|mock|mocked|mocking|scoff|jeer|sneer|doubted|doubt|bet|wager|"
    r"ketawa|tertawa|menertawakan|ngejek|mengejek|nyinyir|meremehkan|senyum\s*sinis|taruhan|tantang|menantang|"
    r"bosnya|inspektur|rival|polisi|pejabat|raja|kaisar|sheriff|officer|boss|crowd|kerumunan|sombong|konyol|gila)\b",
    re.IGNORECASE,
)

ACTION_STAKES_PATTERNS = re.compile(
    r"\b((?:meng|mem|men|me|di|ber)?(?:gergaji|potong|bor|pecah|banting|lempar|bakar|banjiri|tabrak|lompat|cabut|selamatkan|tenggelam|hantam|ledak|hancur)|"
    r"nyawa|meledak|hancur|mati|dipecat|penjara|miliar|triliun|taruhan|"
    r"saw|sawed|sawing|cut|cutting|drilled|smashed|burned|flooded|crashed|jumped|ripped|swallowed|chewed|split|lifted|dumped|blew|attacked|drove|"
    r"life|head|farm|fired|explode|shatter|sink|kill|die|prison|billion|million|worth|bet|lose)\b",
    re.IGNORECASE,
)

CLOSE_FACE_PATTERNS = re.compile(
    r"\b(close[\s-]*up|close\s+face|face\s+to\s+face|wajah\s+dekat|dekat\s+kamera|tatap\s+muka|ekspresi|smirk|grin|shock|panik|kamera\s+dekat|hero.*lens|looks?\s+at\s+(the\s+)?camera|medium[\s-]*close)\b",
    re.IGNORECASE,
)

WRAPUP_MORAL_PATTERNS = re.compile(
    r"\b(jadi\s+itulah\s+kenapa|itulah\s+sebabnya|itulah\s+alasan(nya)?|kesimpulannya|pelajarannya\s+adalah|"
    r"dan\s+sejak\s+(hari\s+)?itu|sejak\s+saat\s+itu|akhirnya\s+semua\s+orang\s+sadar|mengubah\s+sejarah\s+selamanya|"
    r"so\s+that'?s\s+why|and\s+that'?s\s+why|and\s+that\s+changed\s+history|ever\s+since\s+then|the\s+lesson\s+is|"
    r"in\s+conclusion|so\s+\w+\s+had\s+to\s+redesign|from\s+that\s+day\s+on)\b",
    re.IGNORECASE,
)

EARLY_SPOILER_PATTERNS = re.compile(
    r"\b(rahasianya\s+adalah|jawabannya\s+adalah|karena\s+secara\s+fisika|itu\s+disebabkan\s+oleh|"
    r"the\s+secret\s+is|the\s+answer\s+is|this\s+works\s+because|the\s+physics\s+behind\s+it\s+is)\b",
    re.IGNORECASE,
)

TURN_CUE_PATTERNS = re.compile(
    r"\b(you\s+see|well,|here'?s\s+why|turns\s+out|soalnya|ternyata|masalahnya|faktanya|padahal|nah,)\b",
    re.IGNORECASE,
)

FLOW_CONNECTORS = re.compile(
    r"\b(and|so|until|but|yet|while|then|dan|lalu|sampai|tapi|padahal|sementara|hingga|terus)\b",
    re.IGNORECASE,
)

DATE_LECTURE_RE = re.compile(
    r"\b(in\s+1[0-9]{3}|in\s+20[0-2][0-9]|back\s+in\s+\d{4}|di\s+tahun\s+\d{4}|pada\s+tahun\s+\d{4}|tahun\s+1[0-9]{3}|tahun\s+20[0-2][0-9])\b",
    re.IGNORECASE,
)

TEXTBOOK_OPENER_RE = re.compile(
    r"^\s*(how\s+does|how\s+do|why\s+do|why\s+does|what\s+is|did\s+you\s+know|pernahkah\s+kamu|tahukah\s+kamu|kenapa\s+sih|apa\s+itu)\b",
    re.IGNORECASE,
)


def classify_opening_device(line: str) -> str:
    low = line.lower().strip()
    if re.search(r"\b(or\s+a|atau)\b.*\?", low):
        return "a_or_b_joke_crutch"
    if TEXTBOOK_OPENER_RE.match(low):
        return "textbook_question_explainer"
    if DATE_LECTURE_RE.search(low):
        return "date_history_lecture"
    if re.search(r"\b(bet|wager|taruhan|tantang|lose\s+his|ambil\s+rumah|dipecat)\b", low):
        return "high_stakes_bet"
    if re.search(r"\b(laugh|laughed|smirk|mock|ketawa|menertawakan|ngejek|sombong)\b", low):
        return "immediate_mockery_conflict"
    if re.search(r"\b(he|she|pria\s+ini|tukang\s+ini|petani\s+ini|pilot\s+ini|masinis\s+ini|ilmuwan\s+ini|pekerja\s+ini|sopir\s+ini)\b", low):
        return "protagonist_absurd_action"
    return "general_scene_hook"


def split_sentences(text: str) -> list[str]:
    return [p.strip() for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p.strip()]


def load_recent_devices(limit: int = 5) -> list[dict[str, Any]]:
    if not OPENING_HISTORY_JSON.exists():
        return []
    try:
        data = json.loads(OPENING_HISTORY_JSON.read_text(encoding="utf-8"))
        return list(data.get("recent") or [])[:limit]
    except Exception:
        return []


def record_opening_device(slug: str, line: str, device: str, verdict: str) -> None:
    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    hist = load_recent_devices(limit=25)
    hist = [h for h in hist if h.get("slug") != slug]
    hist.insert(0, {
        "date": dt.date.today().isoformat(),
        "slug": slug,
        "device": device,
        "verdict": verdict,
        "opening_line": line[:140],
    })
    OPENING_HISTORY_JSON.write_text(
        json.dumps({"updated_at": dt.datetime.now().isoformat(timespec="seconds"), "recent": hist[:25]}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def grade_opening_and_script(
    opening_line: str,
    frame0_desc: str = "",
    full_script: str = "",
    words_json: list[dict[str, Any]] | None = None,
    recent_devices: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    sents = split_sentences(full_script) if full_script.strip() else [opening_line]
    first_sent = opening_line.strip() or (sents[0] if sents else "")
    open_window = " ".join(sents[:3]) if len(sents) >= 2 else first_sent
    all_text = full_script.strip() or first_sent
    words = [w for w in all_text.split() if w.strip()]
    n_words = len(words)

    device = classify_opening_device(first_sent)
    recent_5 = recent_devices if recent_devices is not None else load_recent_devices(5)
    repeated_count = sum(1 for r in recent_5 if r.get("device") == device)

    # --- A. 4-Question Empirical Wall Test (WinkLore OPENINGS_BENCHMARK.md) ---
    q1_mid_action = bool(ACTION_STAKES_PATTERNS.search(first_sent + " " + frame0_desc)) and not bool(TEXTBOOK_OPENER_RE.match(first_sent))
    q2_close_face = bool(CLOSE_FACE_PATTERNS.search(frame0_desc)) if frame0_desc.strip() else bool(
        re.search(r"\b(pria|tukang|sopir|pekerja|pilot|petani|koki|ilmuwan|he|she|guy|man|cook|farmer|worker|driver)\b", first_sent, re.I)
    )
    q3_doubter_3s = bool(DOUBTER_PATTERNS.search(open_window + " " + frame0_desc))
    somebody_laughs_literal = bool(re.search(r"\b(laugh|laughed|laughs|ketawa|tertawa|menertawakan|ngejek|mengejek)\b", open_window, re.I))
    q4_repeated_device = repeated_count >= 2 or (device == "a_or_b_joke_crutch" and repeated_count >= 1)

    # --- B. 5-Point Shorts Retention Audit (Elves Work + shorts-retention-auditor) ---
    leaks: list[str] = []
    # 1) 0-3s Scroll Stopper & Continuous Flow (zero dates, zero greetings, low choppy punctuation)
    s1_score = 10
    if DATE_LECTURE_RE.search(first_sent):
        s1_score -= 4
        leaks.append("HOOK_DATE_LECTURE: Remove year/date from opening ('In 1995...' / 'Di tahun 1940...') — open directly on a vivid present/past physical action!")
    if TEXTBOOK_OPENER_RE.match(first_sent):
        s1_score -= 4
        leaks.append("HOOK_TEXTBOOK_EXPLAINER: Opening reads like a dry Q&A ('Kenapa/How does...' = 45.4% stayed, Rank #31!). Start with a protagonist doing something absurd with visible stakes!")
    if len(first_sent.split()) > 17:
        s1_score -= 2
        leaks.append(f"HOOK_TOO_LONG: Opening sentence has {len(first_sent.split())} words (>16 max) — tighten so the picture lands in <=3.5s!")
    if first_sent.count(",") >= 3:
        s1_score -= 2
        leaks.append("HOOK_CHOPPY_COMMAS: >=3 commas in sentence 1 create swipe-trigger pauses — link smoothly with 'dan/lalu/sampai' or 'and/so/until'!")
    if not q1_mid_action:
        s1_score -= 3
        leaks.append("FRAME0_PASSIVE: Frame 0/line 1 lacks an immediate physical verb + visible stakes!")
    s1_score = max(1, min(10, s1_score))

    # 2) 3-10s Early-Drop Shield (doubter/conflict + flowing connectors)
    s2_score = 10
    if not q3_doubter_3s:
        s2_score -= 4
        leaks.append("MISSING_DOUBTER_CONFLICT: No second person doubts, smirks, or laughs in opening 0-12s (9/10 shorts BELOW THE 73.4% WALL lacked a doubter!)")
    if not FLOW_CONNECTORS.search(open_window):
        s2_score -= 2
        leaks.append("CHOPPY_EARLY_FLOW: Opening beats lack flowing connectors (dan/lalu/tapi/sampai or and/so/but/until).")
    if not q2_close_face:
        s2_score -= 2
        leaks.append("NO_CLOSE_FACE_F0: Specify a close readable face in Frame 0–1s (not a distant wide shot with tiny heads!).")
    s2_score = max(1, min(10, s2_score))

    # 3) Zero-Spoiler Rule (0–50% holds explanation; "You see..." / "Soalnya..." turn at 50–70%)
    s3_score = 10
    if n_words >= 40:
        first_45_pct = " ".join(words[: int(n_words * 0.45)])
        mid_45_75 = " ".join(words[int(n_words * 0.42) : int(n_words * 0.78)])
        if EARLY_SPOILER_PATTERNS.search(first_45_pct):
            s3_score -= 5
            leaks.append("EARLY_SPOILER_LEAK: Script spoils the explanation before 45% — lock the secret behind 'You see...' / 'Soalnya...' / 'Ternyata...' at 55-65%!")
        if not TURN_CUE_PATTERNS.search(mid_45_75) and not TURN_CUE_PATTERNS.search(all_text):
            s3_score -= 2
            leaks.append("MISSING_TURN_CUE: Add an explicit mechanism pivot ('Soalnya...', 'Ternyata...', or 'You see...') before the 3D X-Ray cutaway!")
    s3_score = max(1, min(10, s3_score))

    # 4) Final-6s Anti-Swipe Killer (Elves Work Step 6: ZERO wrap-up morals or summary sentences!)
    s4_score = 10
    last_20_pct = " ".join(sents[-2:]) if len(sents) >= 2 else first_sent
    m_wrap = WRAPUP_MORAL_PATTERNS.search(last_20_pct)
    if m_wrap:
        s4_score -= 6
        leaks.append(f"FINAL_6S_WRAPUP_KILLER: Wrap-up/moral phrase '{m_wrap.group(0)}' in ending kills the final 6s & destroys 95%+ APV! Delete it and end dead on the sharpest twist/irony!")
    if re.search(r"\b(subscribe|like|follow|komen\s+di\s+bawah|jangan\s+lupa)\b", last_20_pct, re.I):
        s4_score -= 5
        leaks.append("OUTRO_CTA_KILLER: CTA in spoken ending triggers immediate swipe-away!")
    s4_score = max(1, min(10, s4_score))

    # 5) Seamless Loop & Share Trigger
    s5_score = 10
    if len(sents) >= 2:
        h_kw = {re.sub(r"[^a-z]+", "", w.lower()) for w in sents[0].split() if len(w) >= 4}
        l_kw = {re.sub(r"[^a-z]+", "", w.lower()) for w in sents[-1].split() if len(w) >= 4}
        if not (h_kw & l_kw):
            s5_score -= 3
            leaks.append("WEAK_LOOP_CALLBACK: Final sentence shares no anchor noun/word with Sentence 1 — echo the opening object/clause to pull viewers into an automatic replay!")
    if words_json and len(words_json) >= 5:
        first_a = float(words_json[0].get("a", 0.0))
        if first_a > 0.10:
            s5_score -= 2
            leaks.append(f"LATE_FIRST_WORD: Voice starts at {first_a:.2f}s (>0.10s) — trim leading silence so audio slams on frame 0!")
    if q4_repeated_device:
        s5_score -= 3
        leaks.append(f"REPEATED_OPENING_CRUTCH: Opening device '{device}' was already used {repeated_count}x in the last 5 shorts — switch opening conflict style!")
    s5_score = max(1, min(10, s5_score))

    wall_yes = sum([q1_mid_action, q2_close_face, q3_doubter_3s, not q4_repeated_device])
    avg_5pt = round((s1_score + s2_score + s3_score + s4_score + s5_score) / 5.0, 1)
    above_wall = (wall_yes >= 3) and (s1_score >= 7) and (s4_score >= 7) and not q4_repeated_device
    verdict = "ABOVE_THE_WALL" if above_wall else "BELOW_THE_WALL"

    # Pick 3 closest benchmark rows (2 above wall, 1 below wall for contrast)
    above_refs = [b for b in EMPIRICAL_BENCHMARKS if b["side"] == "ABOVE"]
    below_refs = [b for b in EMPIRICAL_BENCHMARKS if b["side"] == "BELOW"]
    closest = [above_refs[1], above_refs[2], below_refs[-1 if TEXTBOOK_OPENER_RE.match(first_sent) else 1]]

    return {
        "verdict": verdict,
        "wall_threshold_pct": WALL_THRESHOLD_PCT,
        "opening_line": first_sent,
        "opening_device": device,
        "repeated_in_last_5": repeated_count,
        "somebody_laughs_or_mocks": "yes" if somebody_laughs_literal else ("smirk/doubt" if q3_doubter_3s else "no"),
        "wall_4q": {
            "a_mid_action_frame0": q1_mid_action,
            "b_close_face_first_sec": q2_close_face,
            "c_second_person_doubts_3s": q3_doubter_3s,
            "d_fresh_non_repeated_device": not q4_repeated_device,
            "yes_count": wall_yes,
        },
        "retention_5pt": {
            "0_3s_scroll_stopper": s1_score,
            "3_10s_early_drop_shield": s2_score,
            "zero_spoiler_rule": s3_score,
            "final_6s_anti_swipe": s4_score,
            "seamless_loop_and_variety": s5_score,
            "average": avg_5pt,
        },
        "closest_benchmarks": closest,
        "leaks": leaks,
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v16.0 Pre-Animation 3-Second Wall & 5-Point Retention Grader")
    ap.add_argument("--slug", default="", help="Episode slug under episodes/ to grade (reads script.txt & audio/words.json)")
    ap.add_argument("--line", default="", help="Opening sentence to grade directly before scripting")
    ap.add_argument("--frame0", default="", help="Description of what is visible on screen at second 0")
    ap.add_argument("--script-file", type=Path, default=None, help="Optional script file to audit full 5-point retention")
    ap.add_argument("--record", action="store_true", help="Record opening device into plans/opening_devices_history.json")
    ap.add_argument("--out-json", type=Path, default=None)
    args = ap.parse_args()

    full_script = ""
    words_json = None
    slug = args.slug.strip()
    if slug:
        ep_dir = EPISODES_DIR / slug
        sc = ep_dir / "script.txt"
        if sc.exists():
            lines = []
            for ln in sc.read_text(encoding="utf-8").splitlines():
                ln = re.sub(r"\[[A-Z0-9_ -]+\]", " ", ln).strip()
                ln = re.sub(r"^[A-Za-z][A-Za-z0-9_ ]{0,20}:\s*", "", ln).strip()
                if ln:
                    lines.append(ln)
            full_script = " ".join(lines)
        wj = ep_dir / "audio" / "words.json"
        if wj.exists():
            try:
                words_json = json.loads(wj.read_text(encoding="utf-8"))
            except Exception:
                words_json = None
    elif args.script_file and args.script_file.exists():
        full_script = args.script_file.read_text(encoding="utf-8")

    opening_line = args.line.strip() or (split_sentences(full_script)[0] if full_script else "")
    if not opening_line:
        raise SystemExit("Provide --slug <slug>, --line '<opening>', or --script-file <path>")

    res = grade_opening_and_script(
        opening_line=opening_line,
        frame0_desc=args.frame0,
        full_script=full_script,
        words_json=words_json,
    )
    if args.record and slug:
        record_opening_device(slug, res["opening_line"], res["opening_device"], res["verdict"])

    w4 = res["wall_4q"]
    r5 = res["retention_5pt"]
    print(f"=== STUDIO v16.0 3-SECOND OPENING WALL & 5-POINT RETENTION GRADER ({slug or 'DRAFT'}) ===")
    print(f"Opening Line   : {res['opening_line']}")
    print(f"Opening Device : {res['opening_device']} (used {res['repeated_in_last_5']}x in last 5 shorts)")
    print(f"Somebody laughs: {res['somebody_laughs_or_mocks']}")
    print(
        f"4-Question Wall ({w4['yes_count']}/4 vs 73.4% Wall): "
        f"(a)MidAction={'YES' if w4['a_mid_action_frame0'] else 'NO'} | "
        f"(b)CloseFace={'YES' if w4['b_close_face_first_sec'] else 'NO'} | "
        f"(c)Doubter3s={'YES' if w4['c_second_person_doubts_3s'] else 'NO'} | "
        f"(d)FreshDevice={'YES' if w4['d_fresh_non_repeated_device'] else 'NO'}"
    )
    print(
        f"5-Point Audit (avg {r5['average']}/10): "
        f"0-3s={r5['0_3s_scroll_stopper']} | 3-10s={r5['3_10s_early_drop_shield']} | "
        f"ZeroSpoiler={r5['zero_spoiler_rule']} | Final6s={r5['final_6s_anti_swipe']} | Loop={r5['seamless_loop_and_variety']}"
    )
    print("Closest Empirical Benchmarks (WinkLore 31-Short Wall = 73.4% Stayed; >90% APV = Multi-Million):")
    for b in res["closest_benchmarks"]:
        print(f"  - [{b['side']:5s} | {b['stayed']:4.1f}% stayed | {b['apv']:4.1f}% APV | {b['views']:>9,}v] {b['line']}")
    if res["leaks"]:
        print("Retention Leaks to Fix BEFORE Animating:")
        for lk in res["leaks"]:
            print("  ->", lk)
    print(f"VERDICT: {res['verdict']}" + (" (Ready to animate!)" if res["verdict"] == "ABOVE_THE_WALL" else " (REWRITE OPENING/ENDING BEFORE ANIMATING!)"))

    if args.out_json:
        args.out_json.parent.mkdir(parents=True, exist_ok=True)
        args.out_json.write_text(json.dumps(res, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    sys.exit(0 if res["verdict"] == "ABOVE_THE_WALL" else 1)


if __name__ == "__main__":
    main()
