#!/usr/bin/env python3
"""
Mix episode voice.wav + timed SFX cues.json + continuous ducked BGM (single or multi-chapter crossfade)
+ optional era-matched CC0 ambience bed (-14 LUFS, <= -1 dBTP).
Automatically ensures assets/sfx/index.json is indexed and selects preset-matched BGM/ambience when --preset is passed.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent

PRESET_AUDIO_MAP: dict[str, dict[str, str | None]] = {
    "prehistoric_jungle": {
        "bgm": "bgm-sneaky-snitch.mp3",
        "ambience": "antoine-nature/Nature Sounds Pack/Ambient/AmbientNatureBirdsWater01.wav",
    },
    "medieval_castle": {
        "bgm": "bgm-decisions.mp3",
        "ambience": "antum-fire/fire-1.wav",
    },
    "pirate_stormy_sea": {
        "bgm": "bgm-volatile-reaction.mp3",
        "ambience": "rubberduck-water-40/loop_rain.ogg",
    },
    "traditional_market": {
        "bgm": "bgm-quirky-dog.mp3",
        "ambience": "kresiek-amb-outside/amb_outdoor1_loop.ogg",
    },
    "desert_caravan": {
        "bgm": "bgm-cipher.mp3",
        "ambience": "kresiek-amb-outside/amb_outdoor1_loop.ogg",
    },
    "snow_mountain": {
        "bgm": "bgm-investigations.mp3",
        "ambience": "antoine-nature/Nature Sounds Pack/Ambient/AmbientNatureOutside.wav",
    },
    "tropical_beach": {
        "bgm": "bgm-marty-gots-a-plan.mp3",
        "ambience": "rubberduck-water-40/loop_water_01.ogg",
    },
    "modern_metro_cafe": {
        "bgm": "bgm-scheming-weasel-faster.mp3",
        "ambience": "kresiek-amb-outside/amb_outdoor1_loop.ogg",
    },
    "scifi_space_station": {
        "bgm": "bgm-cipher.mp3",
        "ambience": None,
    },
}


def resolve_asset_path(raw: str, base_dir: Path) -> Path:
    p = Path(raw)
    if p.exists():
        return p
    cand = base_dir / raw
    return cand


def main() -> None:
    ap = argparse.ArgumentParser(description="Build -14 LUFS master audio mix for an episode")
    ap.add_argument("--episode", required=True, help="Episode slug or path")
    ap.add_argument("--preset", default=None, choices=sorted(PRESET_AUDIO_MAP.keys()), help="Auto-select BGM & ambience bed for this preset")
    ap.add_argument("--bgm", default=None, help="BGM filename in assets/bgm/ or path (or 'none')")
    ap.add_argument("--music-segments", default=None, help="JSON list of {t0, t1, file} chapters with 1.5s equal-power crossfade")
    ap.add_argument("--music-lu", type=float, default=17.5, help="Music LU below voice before ducking (yields breathing LRA 2.8-6.0 LU)")
    ap.add_argument("--duck-db", type=float, default=10.5, help="Sidechain ducking depth under speech")
    ap.add_argument("--ambience", default=None, help="Ambience bed path (under assets/sfx/ or absolute, or 'none')")
    ap.add_argument("--ambience-lu", type=float, default=26.0, help="Ambience LU below voice")
    ap.add_argument("--fps", type=float, default=30.0)
    args = ap.parse_args()

    ep_dir = Path(args.episode)
    if not ep_dir.exists():
        ep_dir = STUDIO / "episodes" / args.episode
    if not ep_dir.exists():
        raise SystemExit(f"Episode folder not found: {args.episode}")

    sfx_dir = STUDIO / "assets" / "sfx"
    bgm_dir = STUDIO / "assets" / "bgm"
    if not (sfx_dir / "index.json").exists():
        subprocess.run([sys.executable, str(STUDIO / "tools" / "setup_sfx_lib.py")], check=True)

    audio_dir = ep_dir / "audio"
    voice_wav = audio_dir / "voice.wav"
    cues_json = audio_dir / "cues.json"
    if not cues_json.exists():
        cues_json = ep_dir / "cues.json"
    if not voice_wav.exists():
        raise SystemExit(f"Missing {voice_wav} (run tools/make_voice.py first)")
    if not cues_json.exists():
        cues_json.write_text("[]\n", encoding="utf-8")

    out_wav = audio_dir / "mix.wav"
    sound_py = STUDIO / "audio" / "sound.py"

    cmd = [
        sys.executable,
        str(sound_py),
        "--voice", str(voice_wav),
        "--cues", str(cues_json),
        "--sfx-lib", str(sfx_dir),
        "--fps", str(args.fps),
        "--music-lu", str(args.music_lu),
        "--duck-db", str(args.duck_db),
        "--ambience-lu", str(args.ambience_lu),
        "--out", str(out_wav),
    ]

    preset_cfg = PRESET_AUDIO_MAP.get(args.preset) if args.preset else None

    if args.music_segments:
        seg_path = Path(args.music_segments)
        if not seg_path.exists():
            seg_path = ep_dir / args.music_segments
        if not seg_path.exists():
            raise SystemExit(f"Missing --music-segments file: {args.music_segments}")
        raw_segs = json.loads(seg_path.read_text(encoding="utf-8"))
        resolved = []
        for s in raw_segs:
            f_raw = s.get("file", "")
            f_path = resolve_asset_path(f_raw, bgm_dir)
            if not f_path.exists():
                f_path = resolve_asset_path(f_raw, seg_path.parent)
            if not f_path.exists():
                raise SystemExit(f"Music segment file not found: {f_raw}")
            resolved.append({**s, "file": str(f_path.resolve())})
        resolved_json = audio_dir / "_resolved_music_segments.json"
        resolved_json.write_text(json.dumps(resolved, indent=2), encoding="utf-8")
        cmd.extend(["--music-segments", str(resolved_json)])
    else:
        chosen_bgm = args.bgm if args.bgm is not None else (preset_cfg["bgm"] if preset_cfg else "bgm-investigations.mp3")
        if chosen_bgm and chosen_bgm.lower() != "none":
            bgm_path = resolve_asset_path(chosen_bgm, bgm_dir)
            if bgm_path.exists():
                cmd.extend(["--music", str(bgm_path)])
            else:
                print(f"WARN: BGM '{chosen_bgm}' not found; mixing without music")

    chosen_amb = args.ambience if args.ambience is not None else (preset_cfg["ambience"] if preset_cfg else None)
    if chosen_amb and chosen_amb.lower() != "none":
        amb_path = resolve_asset_path(chosen_amb, sfx_dir)
        if amb_path.exists():
            cmd.extend(["--ambience", str(amb_path)])
        else:
            print(f"WARN: Ambience '{chosen_amb}' not found; mixing without ambience")

    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    main()
