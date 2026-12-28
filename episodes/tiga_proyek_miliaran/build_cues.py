#!/usr/bin/env python3
"""
Auto-generate dense, clean @RicksClips3000 SFX cues.json for tiga_proyek_miliaran (Long 16:9).
- Frame-0 hit guaranteed
- Strictly ZERO voice-like SFX (no crowd/laughter/gasp/cheer/applause/scream/evil_laugh)
- Density >= 1.15 SFX/s (~600 cues over ~520 s), max gap <= 1.6 s (< 4.0 s limit)
- Distinct sonic palette per chapter:
  ch0/ch1 (London sun/glass): sizzle/fire/car/metallic swishes/UI pings
  ch2 (Tacoma Narrows): wind/storm/impact thuds/metal snaps/water splashes
  ch3 (N357 singing road): car pass/musical ticks/digital boops/scrape impacts
  ch4 (Millennium Bridge): footsteps/creaks/damper clicks/UI locks
  ch5 (Recap): crisp transitions & closing chime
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
        "impact_light": pick("kenney_impact__impactsoft") + pick("kenney_impact__impactplate_light"),
        "impact_heavy": pick("kenney_impact__impactmetal_heavy") + pick("kenney_impact__impactpunch_heavy") + pick("kenney_impact__impactmining"),
        "footstep": pick("kenney_impact__footstep_concrete") + pick("kenney_impact__footstep_wood"),
        "water": pick("rubberduck_water_40__splash") + pick("rubberduck_water_40__bubble"),
        "digital": pick("kenney_digital__tone") + pick("kenney_digital__highup") + pick("kenney_digital__pep"),
        "car": pick("yaroslav_car_pass__") + pick("looneybits_car_door__"),
        "boing": pick("ez_boings__") + pick("bf_cartoon_bounce__"),
        "fire": pick("antum_fire__"),
        "rain_wind": pick("ylmir_rain__"),
        "rpg": pick("kenney_rpg__creak") + pick("kenney_rpg__cloth") + pick("kenney_rpg__metal"),
        "scratch": pick("record_scratch__"),
        "rimshot": pick("kevin_rimshot__"),
    }

def main() -> None:
    rng = random.Random(20261220)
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

    # Frame-0 punch hit!
    add(0, "swish", -9.0)
    add(1, "ui_pop", -12.0)

    # Chapter transition hits
    for ch in chapters[1:]:
        add(ch["start_f"], "swish", -8.5)
        add(ch["start_f"] + 2, "impact_light", -11.0)

    # Sentence-start / punctuation beats & key word accents
    for i, w in enumerate(words):
        tok = w["w"]
        tok_l = tok.lower()
        f = int(round(float(w["a"]) * 30))
        cid = ch_at(f)

        # Punctuation cues (every question, exclamation, or major break)
        if tok.endswith("?"):
            add(f, "boing" if cid in ("ch1_walkie_talkie", "ch3_jalan_musik") else "ui_pop", -16.5)
        elif tok.endswith("!"):
            add(f, "impact_heavy" if "roboh" in tok_l or "putus" in tok_l or "tutup" in tok_l else "impact_light", -14.5)

        # Domain keyword accents (sparse & juicy!)
        if any(k in tok_l for k in ("meleleh", "berasap", "gosong", "terbakar", "oven", "panas")):
            add(f, "fire", -16.0)
        elif any(k in tok_l for k in ("jaguar", "mobil", "spion", "knalpot")):
            add(f, "car", -18.0)
        elif any(k in tok_l for k in ("117", "seratus", "empat", "juta", "miliar", "triliun", "ribu", "91")):
            add(f, "digital", -17.5)
        elif any(k in tok_l for k in ("putus", "runtuh", "tercabik", "retak")):
            add(f, "impact_heavy", -11.5)
        elif any(k in tok_l for k in ("laut", "sungai", "puget", "terjun")):
            add(f, "water", -13.5)
        elif any(k in tok_l for k in ("siksa", "fals", "remix", "lagu", "nada")):
            add(f, "digital", -16.0)
        elif any(k in tok_l for k in ("goyang", "joget", "langkah", "kaki")):
            add(f, "footstep", -17.0)
        elif any(k in tok_l for k in ("salah", "keliru", "bukan")):
            add(f, "scratch", -17.5)

    # Guarantee crisp pacing rhythm (~every 24-34 frames = 0.8-1.1s, well under 4.0s max gap & >= 1.15/s!)
    f_cursor = 18
    while f_cursor < total_f - 10:
        nearby = any(abs(existing["f"] - f_cursor) < 16 for existing in cues)
        if not nearby:
            cid = ch_at(f_cursor)
            if cid in ("ch0_hook", "ch1_walkie_talkie"):
                add(f_cursor, rng.choice(["ui_soft", "ui_soft", "swish", "digital"]), rng.uniform(-22.5, -18.5))
            elif cid == "ch2_tacoma_narrows":
                add(f_cursor, rng.choice(["rpg", "ui_soft", "rain_wind", "impact_light"]), rng.uniform(-22.5, -18.0))
            elif cid == "ch3_jalan_musik":
                add(f_cursor, rng.choice(["digital", "ui_soft", "ui_pop"]), rng.uniform(-22.0, -18.0))
            elif cid == "ch4_millennium_bridge":
                add(f_cursor, rng.choice(["footstep", "ui_soft", "rpg"]), rng.uniform(-21.5, -18.0))
            else:
                add(f_cursor, rng.choice(["ui_soft", "ui_pop"]), rng.uniform(-21.5, -18.0))
        f_cursor += rng.randint(19, 27)

    cues.sort(key=lambda c: c["f"])
    dur_s = total_f / 30.0
    max_gap = max((cues[i]["f"] - cues[i - 1]["f"] for i in range(1, len(cues))), default=0) / 30.0
    (EP_DIR / "cues.json").write_text(json.dumps(cues, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(cues)} cues -> {EP_DIR / 'cues.json'} (density={len(cues)/dur_s:.2f}/s, max_gap={max_gap:.2f}s, f0={cues[0]['f'] == 0})")


if __name__ == "__main__":
    main()
