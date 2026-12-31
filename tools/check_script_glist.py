#!/usr/bin/env python3
"""
Automated @RicksClips3000 Quality Gate Auditor for Script, Captions & SFX.
Checks an episode against measured standards in references/script.md and references/sound_and_subtitles.md.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
VOICE_LIKE_SFX_TOKENS = ("crowd", "laughter", "laugh", "gasp", "cheer", "applause", "voice", "scream", "evil_laugh")
CONNECTOR_STARTS = {
    "so", "but", "then", "and", "yet", "still",
    "jadi", "tapi", "lalu", "terus", "dan", "namun", "makanya", "padahal", "soalnya",
}


ABSTRACT_NONDRAWABLE_PATTERNS = (
    r"\b(dalam bahaya besar|mengalami masalah serius|situasi yang rumit|mengubah segalanya selamanya|sangat berbahaya bagi semua orang|hal yang luar biasa terjadi)\b",
    r"\b(was in trouble|in big trouble|everything changed forever|a serious problem occurred|things got complicated|history was made)\b",
)

WRAPUP_MORAL_PATTERNS = (
    r"\b(jadi itulah kenapa|itulah sebabnya|itulah alasannya|kesimpulannya|pelajarannya adalah|dan sejak hari itu|sejak saat itu|mengubah sejarah selamanya)\b",
    r"\b(so that'?s why|and that'?s why|and that changed history|ever since then|the lesson is|in conclusion|from that day on|had to redesign its entire)\b",
)

TEXTBOOK_OPENER_RE = re.compile(
    r"^\s*(how does|how do|why do|why does|what is|did you know|pernahkah kamu|tahukah kamu|kenapa sih|apa itu)\b",
    re.IGNORECASE,
)

DOUBTER_RE = re.compile(
    r"\b(laugh|laughed|laughs|smirk|mock|mocked|doubt|bet|wager|ketawa|tertawa|menertawakan|ngejek|mengejek|nyinyir|meremehkan|sombong|taruhan|bosnya|rival|inspektur|pejabat|polisi|kaisar|raja|sheriff|officer|boss|crowd)\b",
    re.IGNORECASE,
)


def split_sentences(text: str) -> list[str]:
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p.strip()]
    return parts


def main() -> None:
    ap = argparse.ArgumentParser(description="Audit episode script, captions & SFX against @RicksClips3000 targets")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--format", choices=["short", "legacy_short", "long"], default="short")
    ap.add_argument("--v15", action="store_true", help="Enable Studio v15.0 breath-length & drawable-sentence linter (7tf-im_fLuw Step 2)")
    ap.add_argument("--v16", action="store_true", help="Enable Studio v16.0 Mock-Genius Wall + Final-6s Anti-Swipe + Zero-Spoiler checks (default ON for shorts)")
    args = ap.parse_args()

    ep_dir = STUDIO / "episodes" / args.slug
    if not ep_dir.exists():
        raise SystemExit(f"Missing episode folder: {ep_dir}")

    report: list[str] = []
    warns = 0
    fails = 0

    script_path = ep_dir / "script.txt"
    raw_script = script_path.read_text(encoding="utf-8") if script_path.exists() else ""
    lines = [ln.strip() for ln in raw_script.splitlines() if ln.strip()]
    speakers: list[str] = []
    spoken_lines: list[tuple[str, str]] = []
    for ln in lines:
        m = re.match(r"^([A-Za-z][A-Za-z0-9_ ]{0,20}):\s*(.+)$", ln)
        if m:
            spk, txt = m.group(1).strip(), m.group(2).strip()
        else:
            spk, txt = "Narrator", ln
        if spk not in speakers:
            speakers.append(spk)
        spoken_lines.append((spk, txt))

    clean_text = " ".join(txt for _, txt in spoken_lines)
    words = [w for w in clean_text.split() if w.strip()]
    sents = split_sentences(clean_text)
    hook_words = len(sents[0].split()) if sents else 0
    connectors = sum(1 for s in sents[1:] if re.sub(r"[^a-z]+", "", s.split()[0].lower()) in CONNECTOR_STARTS)
    char_lines = [(sp, tx) for sp, tx in spoken_lines if sp.lower() not in ("narrator", "narator")]

    print(f"=== RICKSCLIPS 1:1 AUDIT: {args.slug} ({args.format}) ===")
    print(f"Script: words={len(words)}, sentences={len(sents)}, hook_words={hook_words}, speakers={speakers}, connectors={connectors}, char_lines={len(char_lines)}")

    if args.format == "short":
        if not (125 <= len(words) <= 215):
            report.append(f"WARN G1 words={len(words)} (Studio v9.9 tight high-rewatch 38-54s target: 130-195 words; ceiling 215 — cut dead seconds!)")
            warns += 1
        if not (10 <= len(sents) <= 22):
            report.append(f"WARN G14 sentences={len(sents)} (target: 11-20 punchy beats — something new every 2-3.5s!)")
            warns += 1
        # Studio v16.0 Zero-Spoiler Rule (0-45%): NEVER explain the secret before the "You see..." / "Soalnya..." turn!
        early_slice = " ".join(words[: max(15, int(len(words) * 0.45))]).lower()
        if re.search(r"\b(rahasianya adalah|jawabannya adalah|karena secara fisika|the secret is|the answer is|that's why it works|this works because)\b", early_slice):
            report.append("WARN V16_EARLY_SPOILER: Do NOT reveal the explanation in the first 45% — lock the secret behind 'You see...' / 'Soalnya...' / 'Ternyata...' at 55-65%!")
            warns += 1
        # Studio v16.0 Empirical 73.4% Wall Checks (WinkLore OPENINGS.md + Elves Work JtFWx0ZAYkw)
        if sents and TEXTBOOK_OPENER_RE.match(sents[0]):
            report.append("WARN V16_TEXTBOOK_OPENER: Opening reads like a dry Q&A ('Kenapa/How does...' = 45.4% stayed, BELOW THE 73.4% WALL!). Open mid-action on a protagonist + visible stakes!")
            warns += 1
        if sents and sents[0].count(",") >= 3:
            report.append("WARN V16_CHOPPY_OPENING: >=3 commas in Sentence 1 create swipe-trigger pauses — connect opening beats smoothly with 'dan/lalu/sampai' or 'and/so/until'!")
            warns += 1
        open_3 = " ".join(sents[:3])
        if not DOUBTER_RE.search(open_3):
            report.append("WARN V16_NO_DOUBTER_EARLY: No second person doubts, smirks, or laughs in the opening 3 sentences (9/10 shorts BELOW THE 73.4% WALL lacked a doubter!)")
            warns += 1
        last_2 = " ".join(sents[-2:]).lower() if len(sents) >= 2 else clean_text.lower()
        for wpat in WRAPUP_MORAL_PATTERNS:
            mw = re.search(wpat, last_2)
            if mw:
                report.append(f"FAIL V16_FINAL_6S_WRAPUP_KILLER: Wrap-up moral/summary '{mw.group(0)}' kills the final 6s & blocks >90% APV! Delete it and end dead on the sharpest twist/irony!")
                fails += 1
                break
    if hook_words > 15:
        report.append(f"FAIL G3 hook_words={hook_words} (max 15 words)")
        fails += 1
    if len(speakers) > 3:
        report.append(f"WARN G13 speakers={len(speakers)} (max 3)")
        warns += 1
    for sp, tx in char_lines:
        if len(tx.split()) > 12:
            report.append(f"WARN G13 char_line '{sp}' has {len(tx.split())} words (target <=10)")
            warns += 1

    # Extended G-list & anti-slop checks (references/script.md §2–§3)
    lower_all = clean_text.lower()
    if args.format == "short":
        has_yousee = any(k in lower_all[: max(60, int(len(lower_all) * 0.28))] for k in ("you see", "soalnya", "masalahnya", "jadi gini"))
        if not has_yousee:
            report.append("WARN G6 missing 'You see,' / 'Soalnya,' cue in opening 15%")
            warns += 1
        if "?" not in clean_text:
            report.append("WARN G10 missing viewer's question aloud ('?') before mechanism")
            warns += 1
        has_simile = any(k in lower_all for k in ("like a ", "like an ", "kayak ", "seperti ", "mirip "))
        if not has_simile:
            report.append("WARN G19 missing household simile ('like a...' / 'kayak...' / 'seperti...')")
            warns += 1
        has_date = re.search(r"\b(1[0-9]{3}|20[0-9]{2})\b", clean_text)
        if has_date:
            report.append(f"WARN G17 year/date '{has_date.group(0)}' found (target 0 dates)")
            warns += 1
        cta_hits = [p for p in ("subscribe", "like and", "follow", "jangan lupa", "komen di bawah", "klik link") if p in lower_all]
        if cta_hits:
            report.append(f"WARN G20 CTA/outro detected ({cta_hits}); @RicksClips3000 ends dead on image")
            warns += 1
        # Check whether the last sentence echoes a hook noun/word (>3 chars)
        if len(sents) >= 2:
            hook_kw = {re.sub(r"[^a-z]+", "", w.lower()) for w in sents[0].split() if len(w) >= 4}
            last_kw = {re.sub(r"[^a-z]+", "", w.lower()) for w in sents[-1].split() if len(w) >= 4}
            if not (hook_kw & last_kw):
                report.append("WARN G20 last sentence shares no keyword with hook sentence (loop callback weak)")
                warns += 1
    slop_hits = [p for p in ("bone-chilling", "delves into", "testament to", "not just ", "—") if p in lower_all]
    if slop_hits:
        report.append(f"WARN AI-slop phrase/em-dash found: {slop_hits}")
        warns += 1

    # Studio v15.0 Visual & Breath-Length Script Linter (`7tf-im_fLuw` Step 2):
    # 1) "If you can't draw it, cut it" -> catch abstract non-drawable filler!
    # 2) "Where you run out of breath, split that sentence" -> flag >16-word run-ons!
    long_breath = [(idx + 1, len(s.split()), s[:56]) for idx, s in enumerate(sents) if len(s.split()) > 16]
    if long_breath:
        sample = "; ".join(f"S{i}({nw}w: '{tx}...')" for i, nw, tx in long_breath[:3])
        report.append(f"WARN V15_BREATH_SPLIT: {len(long_breath)} sentence(s) >16 words (split where you run out of breath!): {sample}")
        warns += 1
    abstract_hits = []
    for pat in ABSTRACT_NONDRAWABLE_PATTERNS:
        m = re.search(pat, lower_all)
        if m:
            abstract_hits.append(m.group(0))
    if abstract_hits:
        report.append(f"WARN V15_NONDRAWABLE_FILLER: Abstract phrase(s) you can't draw -> cut/replace with concrete action: {abstract_hits}")
        warns += 1

    # Check words.json & subtitle metrics
    words_path = ep_dir / "audio" / "words.json"
    dur_s = 0.0
    if words_path.exists():
        wdata = json.loads(words_path.read_text(encoding="utf-8"))
        if wdata:
            dur_s = float(wdata[-1]["b"])
            wps = len(wdata) / max(0.1, dur_s)
            over18 = [x["w"] for x in wdata if len(x["w"]) > 18]
            print(f"Voice/Clock: dur={dur_s:.2f}s ({round(dur_s*30)}f), wps={wps:.2f}, words={len(wdata)}, max_token_len={max(len(x['w']) for x in wdata)}")
            if not (2.85 <= wps <= 3.75):
                report.append(f"WARN wps={wps:.2f} (Studio v10.1 Goldilocks target: 3.00-3.45 WPS — brisk & clear like @RicksClips3000/@SegmentZero/@BackwardsBrillianceTV, never sluggish <2.85 or rushed >3.75!)")
                warns += 1
            if over18:
                report.append(f"WARN tokens>18 chars: {over18[:5]}")
                warns += 1
            if args.format == "short" and not (36.0 <= dur_s <= 54.0):
                report.append(f"WARN duration={dur_s:.2f}s (Studio v10.1 high-rewatch AVD sweet spot: 38-50s, ceiling 54s per SK3d5000 Zero Dead Seconds!)")
                warns += 1
            # Validate actual caption-card metrics matching kit/captions.tsx (sound_and_subtitles.md §5)
            lead_fn = {"a","an","the","in","on","at","to","of","for","by","as","is","it","he","we","my","no","so","or","if","his","her","all","one","two","di","ke","si","ke-","yg","ini","itu","tak","ada","dan","pun"}
            cards: list[str] = []
            i = 0
            while i < len(wdata):
                c = wdata[i]["w"].strip()
                nxt = wdata[i + 1] if i + 1 < len(wdata) else None
                can_pair = (
                    nxt is not None
                    and not re.search(r"[.,!?;:—]$", c)
                    and re.sub(r"^[\"'\u201c\u201d\u2018\u2019(]+|[.,!?;:\"'\"'\u201c\u201d\u2018\u2019)]+$", "", c).lower() in lead_fn
                    and len(c) + 1 + len(nxt["w"].strip()) <= 13
                    and float(nxt["a"]) - float(wdata[i]["b"]) <= 0.12
                )
                if can_pair and nxt is not None:
                    cards.append(f"{c} {nxt['w'].strip()}")
                    i += 2
                else:
                    cards.append(c)
                    i += 1
            single_pct = 100.0 * sum(1 for t in cards if " " not in t) / max(1, len(cards))
            max_card = max((len(t) for t in cards), default=0)
            cards_ps = len(cards) / max(0.1, dur_s)
            hook5_w = sum(1 for x in wdata if float(x["a"]) < 5.0)
            first_a = float(wdata[0]["a"])
            max_word_gap = max((float(wdata[k]["a"]) - float(wdata[k - 1]["b"]) for k in range(1, len(wdata))), default=0.0)
            print(f"Captions: cards={len(cards)}, single_word={single_pct:.1f}% (>=60%), max_chars={max_card} (<=18), cards/s={cards_ps:.2f} (2.75-3.1)")
            print(f"Hook/Pacing: first_sound={first_a:.3f}s (<=0.10s), words_0_5s={hook5_w} (>=19), max_pause={max_word_gap:.3f}s (<=0.70s)")
            if single_pct < 60.0:
                report.append(f"WARN caption single_word={single_pct:.1f}% < 60%")
                warns += 1
            if max_card > 18:
                report.append(f"WARN caption max_chars={max_card} > 18")
                warns += 1
            if max_word_gap > 0.48:
                report.append(f"WARN voice max_pause={max_word_gap:.2f}s > 0.48s (trim dead air with make_voice.py --cut 0.24 --hold 0.14!)")
                warns += 1
            if first_a > 0.12:
                report.append(f"WARN first_sound={first_a:.3f}s > 0.10s")
                warns += 1
            if hook5_w < 17 and dur_s >= 6.0:
                report.append(f"WARN words_0_5s={hook5_w} (< 19 target for snappy hook)")
                warns += 1
    else:
        report.append("WARN missing audio/words.json")
        warns += 1

    # Check cues.json SFX density & voice-like ban
    cues_path = ep_dir / "cues.json"
    if cues_path.exists():
        cues = json.loads(cues_path.read_text(encoding="utf-8"))
        frames = sorted(int(c.get("f", 0)) for c in cues)
        has_f0 = 0 in frames
        max_gap_f = max((frames[i] - frames[i - 1] for i in range(1, len(frames))), default=0)
        density = len(cues) / max(0.1, dur_s) if dur_s > 0 else 0.0
        bad_voice = [c.get("sfx", "") for c in cues if any(tok in c.get("sfx", "").lower() for tok in VOICE_LIKE_SFX_TOKENS)]
        print(f"SFX: count={len(cues)}, density={density:.2f}/s, f0_hit={has_f0}, max_gap={max_gap_f/30:.2f}s, voice_like={bad_voice}")
        if not has_f0:
            report.append("FAIL missing frame-0 SFX hit")
            fails += 1
        if max_gap_f > 120:
            report.append(f"FAIL SFX gap {max_gap_f/30:.2f}s > 4.0s")
            fails += 1
        if density < 1.05:
            report.append(f"WARN SFX density {density:.2f}/s < 1.1/s target")
            warns += 1
        if bad_voice:
            report.append(f"WARN voice-like SFX found (sound_and_subtitles.md §3 discourages): {bad_voice}")
            warns += 1
    else:
        report.append("WARN missing cues.json")
        warns += 1

    if report:
        print("\nFindings:")
        for r in report:
            print("  " + r)
    else:
        print("\nAll @RicksClips3000 script/clock/SFX checks passed cleanly!")
    print(f"\nSUMMARY: fails={fails}, warns={warns}")
    raise SystemExit(1 if fails > 0 else 0)


if __name__ == "__main__":
    main()
