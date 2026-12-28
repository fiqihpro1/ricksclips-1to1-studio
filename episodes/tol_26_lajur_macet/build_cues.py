#!/usr/bin/env python3
"""
Auto-generate dense, clean @RicksClips3000 SFX cues.json for tol_26_lajur_macet (Long 16:9).
- Frame-0 hit guaranteed
- Strictly ZERO voice-like SFX
- Density >= 1.15 SFX/s, max gap <= 1.8 s (< 4.0 s limit)
- Chapter-matched city/traffic/brake/river/BRT/math sound design!
"""
from __future__ import annotations

import json
import random
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent.parent
EP_DIR = Path(__file__).resolve().parent
VOICE_BAN = ("crowd", "laughter", "laugh", "gasp", "cheer", "applause", "voice", "scream", "evil_laugh")


def load_safe_ids() -> dict[str, list[str]]:
    idx = json.loads((STUDIO / "assets" / "sfx" / "index.json").read_text(encoding="utf-8"))
    safe = [x["id"] for x in idx if not any(b in x["id"].lower() for b in VOICE_BAN)]

    def pick(prefix: str, substr: str = "") -> list[str]:
        return [s for s in safe if s.startswith(prefix) and (not substr or substr in s.lower())]

    return {
        "swish": pick("artisticdude_swishes__"),
        "ui_soft": pick("kenney_interface__click") + pick("kenney_interface__tick") + pick("kenney_interface__select"),
        "ui_pop": pick("kenney_interface__switch") + pick("kenney_interface__toggle") + pick("kenney_interface__confirmation"),
        "ui_err": pick("kenney_interface__error"),
        "impact_light": pick("kenney_impact__impactsoft") + pick("kenney_impact__impactplate_light"),
        "impact_heavy": pick("kenney_impact__impactmetal_heavy") + pick("kenney_impact__impactmining") + pick("kenney_impact__impactwood_heavy"),
        "water": pick("rubberduck_water_40__splash") + pick("rubberduck_water_40__bubble"),
        "digital": pick("kenney_digital__tone") + pick("kenney_digital__highup") + pick("kenney_digital__pep"),
        "car": pick("yaroslav_car_pass__") + pick("looneybits_car_door__"),
        "boing": pick("ez_boings__") + pick("bart_squeak_toys__"),
        "scratch": pick("record_scratch__"),
        "footstep": pick("kenney_impact__footstep_concrete"),
    }


def main() -> None:
    rng = random.Random(20261223)
    pools = load_safe_ids()
    meta = json.loads((EP_DIR / "audio" / "chapters_meta.json").read_text(encoding="utf-8"))
    words = json.loads((EP_DIR / "audio" / "words.json").read_text(encoding="utf-8"))
    total_f = int(meta["final_frames"])
    chapters = meta["chapters"]

    def ch_at(f: int) -> str:
        for ch in chapters:
            if ch["start_f"] <= f <= ch["end_f"]:
                return ch["id"]
        return chapters[-1]["id"]

    cues: list[dict] = []
    used_frames: set[int] = set()

    def add(f: int, pool_key: str, db: float, fallback: str = "kenney_interface__click_001") -> None:
        fi = max(0, min(total_f - 2, int(f)))
        if fi in used_frames:
            return
        pool = pools.get(pool_key) or []
        sfx = rng.choice(pool) if pool else fallback
        cues.append({"f": fi, "sfx": sfx, "db": round(db, 1)})
        used_frames.add(fi)

    # Frame-0 hit!
    add(0, "car", -9.5)
    add(2, "swish", -10.5)

    for ch in chapters[1:]:
        add(ch["start_f"], "swish", -8.5)
        add(ch["start_f"] + 2, "impact_light", -11.5)

    for w in words:
        tok = w["w"]
        tl = tok.lower()
        f = int(round(float(w["a"]) * 30))
        cid = ch_at(f)

        if tok.endswith("?"):
            add(f, "boing" if cid in ("ch0_hook", "ch2_sugiyama_ring") else "ui_pop", -16.5)
        elif tok.endswith("!"):
            add(f, "impact_heavy" if any(k in tl for k in ("runtuh", "rem", "macet", "meledak", "tutup")) else "impact_light", -14.5)

        if any(k in tl for k in ("mobil", "tol", "lajur", "truk", "klakson")):
            add(f, "car", -18.5)
        elif any(k in tl for k in ("rem", "berhenti", "merah", "macet", "neraka")):
            add(f, "ui_err", -19.0)
        elif any(k in tl for k in ("sungai", "seoul", "biru", "mengalir", "cheonggyecheon")):
            add(f, "water", -15.5)
        elif any(k in tl for k in ("empat", "dua", "enam", "menit", "triliun", "persen", "seratus")):
            add(f, "digital", -18.5)
        elif any(k in tl for k in ("runtuh", "bongkar", "hancur", "pintas")):
            add(f, "impact_heavy", -12.5)
        elif any(k in tl for k in ("salah", "bukan", "paradoks")):
            add(f, "scratch", -18.5)

    f_cursor = 18
    while f_cursor < total_f - 10:
        if not any(abs(e["f"] - f_cursor) < 16 for e in cues):
            cid = ch_at(f_cursor)
            if cid == "ch1_braess_stuttgart":
                add(f_cursor, rng.choice(["ui_soft", "digital", "ui_pop"]), rng.uniform(-22.5, -18.5))
            elif cid == "ch2_sugiyama_ring":
                add(f_cursor, rng.choice(["car", "ui_err", "ui_soft"]), rng.uniform(-22.5, -18.5))
            elif cid == "ch3_katy_vs_seoul":
                add(f_cursor, rng.choice(["car", "water", "ui_soft", "swish"]), rng.uniform(-22.0, -18.5))
            else:
                add(f_cursor, rng.choice(["ui_soft", "ui_pop", "swish"]), rng.uniform(-22.0, -18.5))
        f_cursor += rng.randint(19, 26)

    cues.sort(key=lambda c: c["f"])
    dur_s = total_f / 30.0
    max_gap = max((cues[i]["f"] - cues[i - 1]["f"] for i in range(1, len(cues))), default=0) / 30.0
    (EP_DIR / "cues.json").write_text(json.dumps(cues, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(cues)} cues -> {EP_DIR / 'cues.json'} (density={len(cues)/dur_s:.2f}/s, max_gap={max_gap:.2f}s, f0={cues[0]['f'] == 0})")


if __name__ == "__main__":
    main()
