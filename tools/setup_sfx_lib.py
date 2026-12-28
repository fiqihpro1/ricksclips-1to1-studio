#!/usr/bin/env python3
"""
Make curated CC0 SFX & BGM libraries self-contained inside ricksclips-1to1-studio/assets/
by copying selected packs from local b-audio-library and indexing with audio/sfxlib.py.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
SFX_DIR = STUDIO / "assets" / "sfx"
BGM_DIR = STUDIO / "assets" / "bgm"
B_AUDIO_SRC = Path(r"C:\Users\WINDOWS 11\.gemini\config\skills\stickman-video-director\assets\b-audio-library\audio")

CURATED_SFX = [
    "aeva-boing",
    "antoine-nature",
    "antum-bicycle-horn",
    "antum-fire",
    "artisticdude-swishes",
    "bart-squeak-toys",
    "bf-cartoon-bounce",
    "expl0it3r-applause",
    "ez-boings",
    "fupi-erase",
    "horse-gallop",
    "horse-trotting",
    "isaiah-birds",
    "joedeshon-slide-whistle",
    "kenney-digital",
    "kenney-impact",
    "kenney-interface",
    "kenney-rpg",
    "kerzoven-cat",
    "kevin-rimshot",
    "kresiek-amb-outside",
    "looneybits-car-door",
    "looneybits-engine-start",
    "owlish-home-202",
    "pauliuw-dog",
    "record-scratch",
    "rubberduck-water-40",
    "starninjas-crowd",
    "supergeek-laughter",
    "venn-evil-laugh",
    "yaroslav-car-pass",
    "ylmir-rain",
]

CURATED_BGM = [
    "bgm-investigations.mp3",
    "bgm-sneaky-snitch.mp3",
    "bgm-scheming-weasel-faster.mp3",
    "bgm-marty-gots-a-plan.mp3",
    "bgm-decisions.mp3",
    "bgm-cipher.mp3",
    "bgm-volatile-reaction.mp3",
    "bgm-quirky-dog.mp3",
]


def main() -> None:
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    BGM_DIR.mkdir(parents=True, exist_ok=True)

    if B_AUDIO_SRC.exists():
        music_src = B_AUDIO_SRC / "music"
        copied_bgm = 0
        for name in CURATED_BGM:
            src_f = music_src / name
            dst_f = BGM_DIR / name
            if src_f.exists() and not dst_f.exists():
                shutil.copy2(src_f, dst_f)
                copied_bgm += 1
        print(f"BGM ready in {BGM_DIR} ({copied_bgm} new tracks copied)")

        copied_sfx = 0
        for pack in CURATED_SFX:
            src_sub = B_AUDIO_SRC / pack
            dst_sub = SFX_DIR / pack
            if src_sub.exists() and not dst_sub.exists():
                shutil.copytree(src_sub, dst_sub)
                copied_sfx += 1
        print(f"SFX packs ready in {SFX_DIR} ({copied_sfx} new packs copied)")
    else:
        print(f"WARN: source library not found at {B_AUDIO_SRC}; indexing existing files in {SFX_DIR}")

    sfxlib = STUDIO / "audio" / "sfxlib.py"
    subprocess.run([sys.executable, str(sfxlib), "build-index", str(SFX_DIR)], check=True)


if __name__ == "__main__":
    main()
