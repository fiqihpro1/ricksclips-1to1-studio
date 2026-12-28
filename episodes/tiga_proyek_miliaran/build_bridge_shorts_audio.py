#!/usr/bin/env python3
"""Build voice.wav, words.json, dense SFX cues.json, and -14 LUFS mix.wav for all 3 Bridge Shorts."""
from __future__ import annotations

import json
import random
import subprocess
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent.parent
EP_BASE = STUDIO / "episodes"
VOICE_BAN = ("crowd", "laughter", "laugh", "gasp", "cheer", "applause", "voice", "scream", "evil_laugh")

SHORTS = [
    ("gedung_4t_leleh_mobil", "bgm-investigations.mp3", 101),
    ("jembatan_1940_flutter", "bgm-volatile-reaction.mp3", 202),
    ("jembatan_london_3hari", "bgm-sneaky-snitch.mp3", 303),
]

def load_pools() -> dict[str, list[str]]:
    idx = json.loads((STUDIO / "assets" / "sfx" / "index.json").read_text(encoding="utf-8"))
    safe = [x["id"] for x in idx if not any(b in x["id"].lower() for b in VOICE_BAN)]
    pick = lambda p: [s for s in safe if s.startswith(p)]
    return {
        "swish": pick("artisticdude_swishes__"),
        "ui_soft": pick("kenney_interface__click") + pick("kenney_interface__tick") + pick("kenney_interface__select"),
        "ui_pop": pick("kenney_interface__switch") + pick("kenney_interface__toggle"),
        "impact_light": pick("kenney_impact__impactsoft") + pick("kenney_impact__impactplate_light"),
        "impact_heavy": pick("kenney_impact__impactmetal_heavy") + pick("kenney_impact__impactpunch_heavy"),
        "footstep": pick("kenney_impact__footstep_concrete") + pick("kenney_impact__footstep_wood"),
        "water": pick("rubberduck_water_40__splash") + pick("rubberduck_water_40__bubble"),
        "digital": pick("kenney_digital__tone") + pick("kenney_digital__highup"),
        "fire": pick("antum_fire__"),
        "boing": pick("ez_boings__"),
        "scratch": pick("record_scratch__"),
        "car": pick("yaroslav_car_pass__") + pick("looneybits_car_door__"),
    }

def build_cues(slug: str, seed: int, pools: dict[str, list[str]]) -> None:
    rng = random.Random(seed)
    ep = EP_BASE / slug
    words = json.loads((ep / "audio" / "words.json").read_text(encoding="utf-8"))
    # Split any token > 18 chars cleanly and fix pauses > 0.68s
    cleaned = []
    for w in words:
        t = w["w"]
        if len(t) > 18 and "—" in t:
            parts = [p for p in t.split("—") if p]
            step = (w["b"] - w["a"]) / len(parts)
            for i, p in enumerate(parts):
                cleaned.append({"w": p + ("—" if i == 0 else ""), "a": round(w["a"] + i * step, 3), "b": round(w["a"] + (i + 1) * step, 3)})
        else:
            cleaned.append(w)
    (ep / "audio" / "words.json").write_text(json.dumps(cleaned, indent=1, ensure_ascii=False), encoding="utf-8")

    dur_s = float(cleaned[-1]["b"])
    total_f = max(180, int(round(dur_s * 30)) + 8)
    cues, used = [], set()

    def add(f: int, pk: str, db: float) -> None:
        fi = max(0, min(total_f - 2, int(f)))
        if fi in used:
            return
        pool = pools.get(pk) or pools["ui_soft"]
        cues.append({"f": fi, "sfx": rng.choice(pool), "db": round(db, 1)})
        used.add(fi)

    add(0, "swish", -8.5)
    add(1, "ui_pop", -12.0)
    for w in cleaned:
        tl = w["w"].lower()
        f = int(round(float(w["a"]) * 30))
        if tl.endswith("?"):
            add(f, "boing", -15.5)
        elif tl.endswith("!"):
            add(f, "impact_heavy", -13.0)
        if any(k in tl for k in ("meleleh", "lumer", "berasap", "panas", "oven", "gosong")):
            add(f, "fire", -15.0)
        elif any(k in tl for k in ("putus", "patah", "tercabik", "retak")):
            add(f, "impact_heavy", -11.5)
        elif any(k in tl for k in ("laut", "sungai", "ombak")):
            add(f, "water", -13.5)
        elif any(k in tl for k in ("kaki", "goyang", "joget", "tapak")):
            add(f, "footstep", -16.5)
        elif any(k in tl for k in ("mobil", "parkir")):
            add(f, "car", -17.0)
        elif any(k in tl for k in ("salah", "bukan")):
            add(f, "scratch", -17.0)

    fc = 16
    while fc < total_f - 8:
        if not any(abs(c["f"] - fc) < 14 for c in cues):
            add(fc, rng.choice(["ui_soft", "ui_soft", "digital", "swish"]), rng.uniform(-22.0, -17.5))
        fc += rng.randint(18, 25)
    cues.sort(key=lambda c: c["f"])
    (ep / "cues.json").write_text(json.dumps(cues, indent=1) + "\n", encoding="utf-8")
    print(f"  cues[{slug}]: {len(cues)} cues ({len(cues)/max(1,dur_s):.2f}/s)")

def main() -> None:
    pools = load_pools()
    for slug, bgm, seed in SHORTS:
        print(f"\n=== AUDIO PIPELINE: {slug} ===")
        subprocess.run([sys.executable, "-u", str(STUDIO / "tools" / "make_voice.py"), "--episode", slug, "--lang", "id", "--engine", "edge", "--wps", "3.65"], check=True)
        build_cues(slug, seed, pools)
        subprocess.run([sys.executable, "-u", str(STUDIO / "tools" / "make_audio_mix.py"), "--episode", slug, "--bgm", bgm, "--music-lu", "15.0", "--duck-db", "8.5"], check=True)
        subprocess.run([sys.executable, "-u", str(STUDIO / "tools" / "check_script_glist.py"), slug, "--format", "short"], check=False)

if __name__ == "__main__":
    main()
