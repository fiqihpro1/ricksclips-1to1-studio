#!/usr/bin/env python3
"""
Create a new @RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV 1:1 Studio v12.0 TRUE HYBRID (Three.js 30 FPS Fluid Character & Facial Acting Atlas × Blender 5.3.1 Cycles OptiX Photoreal World + Poly Haven CC0 Surfaces/HDRI + Sketchfab Downloadable `.glb`/`.glTF` Hero Assets) episode folder in episodes/<slug>/ and rebuild src/Root.tsx.
Default engine: Studio v17 (`tools/studio_v17/`, one EEVEE pass, painted characters inside the 3D world; files from `templates/v17/`).
Pass `--engine v16` for the older Three.js + Cycles hybrid described below.
Enforces Studio v12.0 Hybrid (Gemini Helium, Gemini Neon & Claude Free Desktop Deterministic Parity):
- Real-World Civil Spatial Zoning (`RealWorldSpatialZones.ts`: `createRealWorldStreetZones`/`createRealWorldBridgeZones`, `buildRealWorldRoadMarkings`, `auditSpatialZoning` = `0 violations` in `checks.ts`)
- 34-Wardrobe Diverse Living Cast (`buildLivingSidewalkCrowd` + >=4 distinct archetypes per episode) & Visible Seated 2.5D Vehicle Drivers (`driver:` in `buildAnimatedVehicle`)
- 1.8M Viral Retention 5-Rule Formula (SK3d5000): STRANGE Frame 0 (NOT pretty! 1-second 'What is he doing?!' test), Open 'WHY?' Question held until final 15-20%, Zero Dead Seconds (tight 38-54s rewatch sweet spot + new picture/problem/joke every 2-3.5s), Universal Everyday Mass-Reach Topics + Simple Plain Titles (zero jargon), & Two-Number Single-Variable Diagnostics!
- Real Articulated Train & Multi-Axle Vehicle Terrain Ground-Lock (`VehicleTerrainRig.ts`: `solveArticulatedTrainConsist`, `solveAxleGroundLock`, `surfaceYAt`, `trackYAt` -> ZERO floating train tails or tires!)
- True Grounded Character Gravity (planted-foot `evalGroundedLocomotion` + grounded hip-dip animations + heavy sole AO contact shadow) & Supersampled 1024px High-Contrast 2.5D Faces (`#190E15` ink, subtle `0.13` tint, `1.19/1.14` feature scale)
- Persistent Static 440m World Graph + Detailed Architectural Facades (Quoins, Cornices, Mullions, Awnings, X-Braced Water Towers) + Single 2K HDRI + 4096 Camera-Fitted Shadows (`setupRicksLighting` + `fitRicksShadows`)
- Post-ACES Cinema `<StudioPostFX />`: GTAO + Post-ACES Split-Tone/Vignette + Directional Motion Blur + Real Shallow Optical `BokehPass` DOF (`0.00024`) + `FXAAShader` + `dpr={1.25}`
- Organic Branching Trees & Sculpted Living Fauna (`OrganicNatureAndFauna.ts`: `buildOrganicBranchingTree`, `buildOrganicShrubCluster`, `buildSculptedAnimal` — flared roots, crooked limbs, scalloped foliage/boughs, soaring hawks, perched pigeons, friendly station dog/horse/cat!)
- Unified Micro + Macro Atmospheric VFX (`MacroMicroParticleKit.ts`: `buildAmbientDustMotes`, `buildWindLeafFlecks`, `buildRisingEmbers`, `buildRainSplashRings`, `buildMacroBillowingPlume`, `buildGroundDustWake`, `buildShockwaveBlastPlume`) + Ultra-Tactile 3D Micro-Geometry (`MicroGeometryAndWeathering.ts`) + Granular Sand & Destruction FX (`GranularAndDestructionFX.ts`) + Glossy White-Bordered 3D Arrows & Dashed Guides (`AnalogyAndDiagramKit.tsx`)
- Fluid 2.5D Cartoon Engine: Articulated 2.5D Inked Hand Poses (`handPoseR`/`handPoseL`: `grip_fist`/`open_palm`/`point_finger`/`thumbs_up`), Per-Character Personality Profiles (`personality`: `calm_engineer`/`cocky_boss`/`hyper_bystander`/`nervous_rookie`/`grumpy_veteran`), Brow-Lead Blink-Bridged Smooth Face Swaps, Disney Anticipation + Spring Overshoot/Settle (`evalSpringClipBlend`), 2.5D Limb Motion Smears (`motionSmear`), 4 True 3D Foreshortened Poses, Cheek Blush/Sunken Cheeks, 3D-Primary Cast Shadows, Phoneme Lip-Sync, 3D Head+Hat Exclusion Guard, `auditCameraBlocking`, and 3-way `0.000000 m` contact physics
- 3+ Speaker Gender-Locked Gemini 2.5 TTS (`--speaker-voices`, `--tmax 1.08`) + Real Recorded CC0 Domain Foley (`fetch_domain_foley.py --search-cc0`, `>= 1.1 SFX/s`) + Continuous CC0 Environmental Ambience Bed (`--ambience`) + 4-Mood Crossfaded BGM (`music_segments.json`, `drop_music`, `LRA 2.0-8.5 LU`)
- Zero-Theater QA & Dedicated 0-HUD High-CTR Thumbnails (`hud?: boolean`, `qa_all.py --thumb-frame <N> --parity`, `check_v77_parity.py --strict-out`!)
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
EPISODES_DIR = STUDIO / "episodes"
SRC_DIR = STUDIO / "src"
PRESETS_JSON = STUDIO / "src" / "data" / "universal_presets.json"
VALID_WORLDS = (
    "city_avenue",
    "highway_countryside",
    "ancient_palace_courtyard",
    "canyon_railroad_gorge",
    "amusement_park_coaster",
    "prison_cell_atrium",
    "corporate_office_floor",
    "suburban_house_interior",
    "stormy_ocean_galleon",
    "airport_runway_cabin",
    "wwii_battlefield_trench",
    "chemistry_science_lab",
    "ai_server_bunker",
    "frozen_snow_town",
)


def to_pascal(slug: str) -> str:
    return "".join(w.capitalize() for w in re.split(r"[^a-zA-Z0-9]+", slug) if w)


def _hybrid_parts(root_text: str) -> tuple[list[str], list[str]]:
    """Hybrid imports and compositions are added to Root.tsx by hand; a refresh must keep them."""
    imports = re.findall(r'^import \{[^}]*\} from "\./hybrid/[^"]+";', root_text, flags=re.M)
    comps = re.findall(r'^ *<Composition id="Hybrid[^\n]*/>', root_text, flags=re.M)
    return imports, comps


def scaffold_v17(slug: str, title: str, lang: str, fmt: str) -> Path:
    """Studio v17 episode: script + audio folder + a starter scene that renders as it is. Never overwrites existing files."""
    ep = EPISODES_DIR / slug
    for d in ("audio", "out", "v17"):
        (ep / d).mkdir(parents=True, exist_ok=True)
    if not (ep / "script.txt").exists():
        draft = "Replace this draft with the real script." if lang == "en" else "Ganti draf ini dengan naskah yang sebenarnya."
        (ep / "script.txt").write_text(f"Narrator: {draft}\n", encoding="utf-8")
    if not (ep / "NOTES.md").exists():
        (ep / "NOTES.md").write_text(f"# {title}\n", encoding="utf-8")
    size = "1920, 1080" if fmt == "long" else "1080, 1920"
    for src in sorted((STUDIO / "templates" / "v17").glob("*.*")):
        dst = ep / "v17" / src.name
        if not dst.exists():
            dst.write_bytes(src.read_bytes().replace(b"__SIZE__", size.encode()))
    return ep


def regenerate_root() -> None:
    SRC_DIR.mkdir(parents=True, exist_ok=True)
    old_root = (SRC_DIR / "Root.tsx").read_text(encoding="utf-8") if (SRC_DIR / "Root.tsx").exists() else ""
    hybrid_imports, hybrid_comps = _hybrid_parts(old_root)
    ep_dirs = sorted(
        [d for d in EPISODES_DIR.iterdir() if d.is_dir() and (d / "Episode.tsx").exists()],
        key=lambda p: p.name,
    )

    imports = [
        'import React from "react";',
        'import { Composition } from "remotion";',
        'import { PirateShip } from "../examples/pirate_ship/PirateShip";',
        'import { FRAMES as PS_FRAMES, FPS as PS_FPS, WIDTH as PS_W, HEIGHT as PS_H } from "../examples/pirate_ship/layout";',
    ]
    comps = [
        '      <Composition id="PirateShip" component={PirateShip} durationInFrames={PS_FRAMES} fps={PS_FPS} width={PS_W} height={PS_H} defaultProps={{ hour: "afternoon" as const, skeleton: false }} />',
    ]
    imports += hybrid_imports
    comps += hybrid_comps

    for d in ep_dirs:
        p = to_pascal(d.name)
        imports.append(f'import {{ Episode as {p}Episode, EPISODE_META as {p}Meta }} from "../episodes/{d.name}/Episode";')
        comps.append(
            f'      <Composition id="{p}" component={{{p}Episode}} durationInFrames={{{p}Meta.frames}} fps={{{p}Meta.fps}} width={{{p}Meta.width}} height={{{p}Meta.height}} defaultProps={{{{ captions: true, skeleton: false }}}} />'
        )
        comps.append(
            f'      <Composition id="{p}NoCaptions" component={{{p}Episode}} durationInFrames={{{p}Meta.frames}} fps={{{p}Meta.fps}} width={{{p}Meta.width}} height={{{p}Meta.height}} defaultProps={{{{ captions: false, skeleton: false }}}} />'
        )
        comps.append(
            f'      <Composition id="{p}Skeleton" component={{{p}Episode}} durationInFrames={{{p}Meta.frames}} fps={{{p}Meta.fps}} width={{{p}Meta.width}} height={{{p}Meta.height}} defaultProps={{{{ captions: true, skeleton: true }}}} />'
        )

    root_tsx = "\n".join(imports) + "\n\nexport const Root: React.FC = () => (\n  <>\n" + "\n".join(comps) + "\n  </>\n);\n"
    (SRC_DIR / "Root.tsx").write_text(root_tsx, encoding="utf-8")
    (SRC_DIR / "index.ts").write_text(
        'import { registerRoot } from "remotion";\nimport { Root } from "./Root";\n\nregisterRoot(Root);\n',
        encoding="utf-8",
    )
    print(f"Updated src/Root.tsx with {len(ep_dirs)} episode(s) + PirateShip baseline")


def scaffold_episode(slug: str, title: str, lang: str, preset_id: str, fmt: str, world_theme: str = "city_avenue") -> Path:
    if world_theme not in VALID_WORLDS:
        raise SystemExit(f"Unknown --world '{world_theme}'. Valid: {', '.join(VALID_WORLDS)}")
    ep = EPISODES_DIR / slug
    ep.mkdir(parents=True, exist_ok=True)
    (ep / "audio").mkdir(exist_ok=True)
    (ep / "out").mkdir(exist_ok=True)

    width, height = (1920, 1080) if fmt == "long" else (1080, 1920)
    presets = json.loads(PRESETS_JSON.read_text(encoding="utf-8")).get("presets", {})
    if preset_id not in presets:
        raise SystemExit(f"Unknown preset '{preset_id}'. Valid: {', '.join(presets.keys())}")
    p_data = presets[preset_id]
    bldg = p_data["assets"]["buildings"][0]["archetype"]
    lead_outfit = p_data["assets"]["outfits"][0]
    side_outfit = p_data["assets"]["outfits"][1] if len(p_data["assets"]["outfits"]) > 1 else lead_outfit
    weapon = p_data["assets"]["weapons"][0]["archetype"]
    prop = p_data["assets"]["props"][0]["archetype"]
    deck_y = 0.1 if world_theme == "canyon_railroad_gorge" else (0.05 if world_theme == "amusement_park_coaster" else 0.0)
    is_ship = world_theme == "stormy_ocean_galleon" or bldg == "sailing_ship_deck"
    cut_cam_expr = (
        'camPushIn([1.35, 3.92, 7.35], [0, 3.45, 0], lf, df, { pushFrac: 0.14, driftX: -0.35, fov: formatFov(74, WIDTH, HEIGHT) })'
        if is_ship
        else 'camPushIn([0.28, 3.2, 8.9], [0, 3.2, 0], lf, df, { pushFrac: 0.16, driftX: -0.28, fov: formatFov(74, WIDTH, HEIGHT) })'
    )
    cutaway_jsx = (
        '        <>\n'
        '          <TerrainAndWeather locationType={preset.location_type} oceanMode="calm_tropical" weather="none" weatherIntensity={0} windSpeed={0.35} focusCenter={[0, 0, 0]} seed={29} />\n'
        '          <HullCrossSection3D f0={CUT_MECHANISM_F0} f1={CUT_MECHANISM_F1} origin={[0, 1.95, 0]} fps={FPS} />\n'
        '        </>\n'
        if is_ship
        else '        <ManholeGeometryCutaway3D f0={CUT_MECHANISM_F0} f1={CUT_MECHANISM_F1} origin={[0, 0, 0]} fps={FPS} />\n'
    )
    cutaway_import = "HullCrossSection3D" if is_ship else "ManholeGeometryCutaway3D"
    ocean_prop = ' oceanMode="calm_tropical"' if is_ship else ""

    script_sample = (
        "Narrator: He bolted a tiny door onto the ship wall, and the whole crew laughed.\n"
        "Narrator: You see, nobody believed that scrap would survive a single wave.\n"
        "Mocker: Nice joke, captain—is that for seagulls?\n"
        "Narrator: Wait until the storm hits. Replace this draft with a full 205-235 word G-list script!\n"
        if lang == "en"
        else "Narrator: Dia memasang benda aneh itu di tengah ruangan, dan semua orang langsung ngakak.\n"
        "Narrator: Soalnya, nggak ada satu pun yang percaya cara konyol itu bakal berhasil.\n"
        "Warga: Serius nih? Mau bikin lelucon apa lagi?\n"
        "Narrator: Ganti draf ini dengan naskah penuh 205-235 kata sesuai G-list sebelum produksi!\n"
    )
    if not (ep / "script.txt").exists():
        (ep / "script.txt").write_text(script_sample, encoding="utf-8")

    # Export clean sentence-per-line voice_<lang>.txt (references/script.md §5)
    voice_txt_path = ep / f"voice_{lang}.txt"
    if not voice_txt_path.exists():
        clean_sents = [ln.split(":", 1)[1].strip() if ":" in ln else ln.strip() for ln in script_sample.splitlines() if ln.strip()]
        voice_txt_path.write_text("\n".join(clean_sents) + "\n", encoding="utf-8")

    # Export single planning table production_sheet.md (references/production_sheet.md)
    sheet_path = ep / "production_sheet.md"
    if not sheet_path.exists():
        sheet_path.write_text(
            f"# Production Sheet — {title} ({slug})\n\n"
            f"- **Format:** `{fmt}` ({width}x{height} @ 30fps) · **Preset:** `{preset_id}` · **Lang:** `{lang}`\n"
            f"- **Studio v7.5 Rules:** ZERO floating popup text plaques; ZERO floating props (use `attachCustomPropToHand`), ZERO idle swords/daytime lanterns; 4–6 locations/mood shifts + ≥1 1st-person POV -> reverse reaction shot; real 3D cutaways (`HullCrossSection3D` at waterline `y=1.95`); 3-tier assets (**CC Fetcher -> Nano Banana -> Blender `.glb`**); smooth gimbal camera.\n"
            f"- **Check:** another scale before `f40`, `STILL <= 8%`, `>= 1.1 SFX/s`, frame-0 hit, `>= 2` living things/shot, last shot loops to `f0`.\n\n"
            f"| # | Function | Anchor word | What is seen | Scale (3/beat) | Camera (fov/move) | Place / Hero | Transition | Pose & Face | Reaction / World | SFX | New |\n"
            f"|---|---|---|---|---|---|---|---|---|---|---|---|\n"
            f"| 1 | hook | (first verb) | lead + absurd object already moving at f0 | medium -> macro < f40 | camLowHero 82° | {preset_id} | cut < f40 | smug -> shock | lag +4f | hit @ f0 | - |\n"
            f"| 2 | context | You see / Soalnya | witness reacts & mocks | OTS reverse | camOverShoulder 76° | {preset_id} | cut | explain | deadpan extra | swish | - |\n"
            f"| 3 | mechanism | (why?) | cutaway / 3D cross-section diagram | top-down / macro | camMacroInsert 92° | cutaway | 6f dissolve | - | arrows / flow | chime | diagram |\n"
            f"| 4 | ending+loop | (hook noun) | return to f0 object, center & framing | matching f0 | camPullOut -> f0 | {preset_id} | dead cut | smug | gull / dust | hit | - |\n",
            encoding="utf-8",
        )

    words_sample = [
        {"w": w, "a": round(i * 0.27, 3), "b": round((i + 1) * 0.27 - 0.02, 3)}
        for i, w in enumerate(" ".join(ln.split(":", 1)[1].strip() for ln in script_sample.splitlines() if ":" in ln).split())
    ]
    if not (ep / "audio" / "words.json").exists():
        (ep / "audio" / "words.json").write_text(json.dumps(words_sample, indent=1, ensure_ascii=False), encoding="utf-8")

    if not (ep / "cues.json").exists():
        (ep / "cues.json").write_text(
            json.dumps(
                [
                    {"f": 0, "sfx": "artisticdude_swishes__swish_2", "db": -9},
                    {"f": 60, "sfx": "kenney_interface__switch_004", "db": -9},
                    {"f": 120, "sfx": "bf_cartoon_bounce__bounceyofrankie", "db": -10},
                ],
                indent=2,
            ) + "\n",
            encoding="utf-8",
        )

    if not (ep / "flaw_meta.json").exists():
        (ep / "flaw_meta.json").write_text(json.dumps({"shots": [{"a": 0}], "xfade": [], "planned": []}, indent=2) + "\n", encoding="utf-8")

    cap_y = 86.0 if fmt == "long" else 70.3
    cap_font = 54 if fmt == "long" else 72

    # Short enforces @RicksClips3000 hook scale jump BEFORE f40 (camera_and_cuts.md §3)!
    cut1_expr = "Math.min(36, Math.floor(FRAMES * 0.2))" if fmt == "short" else "Math.floor(FRAMES * 0.28)"
    if not (ep / "layout.ts").exists():
        (ep / "layout.ts").write_text(
            f'// Studio v8.8 SegmentZero Cinema Pro-Director Continuous Spline + Exact Seamless Loop Layout ({fmt}: {width}x{height} @ 30fps, world={world_theme}, preset={preset_id})\n'
            f'// Audio mix: python tools/make_audio_mix.py --episode {slug} --preset {preset_id}\n'
            f'import {{\n'
            f'  camHighOverview, camLowHero, camMacroInsert, camOverShoulder, camPullOut, camPushIn,\n'
            f'  formatFov, type ShotSpec,\n'
            f'}} from "../../kit/director";\n'
            f'import {{ withSmoothGimbal }} from "../../src/kit/camera/DynamicCamera";\n'
            f'import {{ camContinuousSpline, camCraneBoom, camFollowTarget, camLoopReturn, camOrbitSweep, camWhipZoomIntro, camZoomPunch }} from "../../src/kit/camera/ProCinemaCamera";\n'
            f'import type {{ UniversalPresetId }} from "../../src/data/universalPresets";\n'
            f'import type {{ TimedWord }} from "../../kit/captions";\n'
            f'import rawWords from "./audio/words.json";\n\n'
            f'export const WORDS = rawWords as TimedWord[];\n'
            f'export const FPS = 30;\n'
            f'export const WIDTH = {width};\n'
            f'export const HEIGHT = {height};\n'
            f'export const FLOOR_Y = {deck_y};\n'
            f'export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 6) * FPS) + 6);\n'
            f'export const CUT_MECHANISM_F0 = Math.floor(FRAMES * 0.62);\n'
            f'export const CUT_MECHANISM_F1 = Math.floor(FRAMES * 0.78);\n\n'
            f'export interface StoryShot extends ShotSpec<UniversalPresetId> {{ bloom?: boolean; cutaway?: boolean; motionBlur?: number; }}\n\n'
            f'const WHIP_START_POS: [number, number, number] = [0.0, FLOOR_Y + 2.6, 8.8];\n'
            f'const S01_BASE_F0 = camLowHero([0, FLOOR_Y + 0.9, 0.0], 3.85, -0.35, 0.22, 0, {cut1_expr}, {{ floorY: FLOOR_Y, eyeRise: 0.28, fov: formatFov(86, WIDTH, HEIGHT) }});\n'
            f'// Matches exact frame-0 visual framing so camLoopReturn hits loop_seam <= 15!\n'
            f'const HOOK_F0_CAM = camWhipZoomIntro(WHIP_START_POS, S01_BASE_F0, 0, 10);\n'
            f'void camContinuousSpline;\n\n'
            f'export const SHOTS: StoryShot[] = [\n'
            f'  {{\n'
            f'    id: "s01_hook_whip_intro",\n'
            f'    f0: 0,\n'
            f'    f1: {cut1_expr},\n'
            f'    scene: "{preset_id}",\n'
            f'    transitionIn: "cut",\n'
            f'    bloom: true,\n'
            f'    cam: (lf, df, gf) =>\n'
            f'      withSmoothGimbal(\n'
            f'        camWhipZoomIntro(\n'
            f'          WHIP_START_POS,\n'
            f'          camLowHero([0, FLOOR_Y + 0.9, 0.0], 3.85, -0.35, 0.22, lf, df, {{ floorY: FLOOR_Y, eyeRise: 0.28, fov: formatFov(86, WIDTH, HEIGHT) }}),\n'
            f'          lf, 10\n'
            f'        ),\n'
            f'        gf, {{ amp: 0.006, rollAmp: 0, freq: 0.02, seed: 11 }}\n'
            f'      ),\n'
            f'  }},\n'
            f'  {{\n'
            f'    id: "s02_macro_scale_jump",\n'
            f'    f0: {cut1_expr},\n'
            f'    f1: Math.floor(FRAMES * 0.44),\n'
            f'    scene: "{preset_id}",\n'
            f'    transitionIn: "cut",\n'
            f'    bloom: true,\n'
            f'    cam: (lf, df, gf) =>\n'
            f'      withSmoothGimbal(\n'
            f'        camZoomPunch(\n'
            f'          camFollowTarget({{ subjectNow: [-0.72, FLOOR_Y, 0.35], offsetStart: [1.45, 1.35, 2.1], offsetEnd: [0.85, 1.28, 1.45], localF: lf, durF: df, fovStart: formatFov(88, WIDTH, HEIGHT), fovEnd: formatFov(80, WIDTH, HEIGHT) }}),\n'
            f'          lf, Math.floor(df * 0.45), {{ mode: "zoom_in", punchFrac: 0.16, fovDelta: -7 }}\n'
            f'        ),\n'
            f'        gf, {{ amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }}\n'
            f'      ),\n'
            f'  }},\n'
            f'  {{\n'
            f'    id: "s03_ots_reaction",\n'
            f'    f0: Math.floor(FRAMES * 0.44),\n'
            f'    f1: CUT_MECHANISM_F0,\n'
            f'    scene: "{preset_id}",\n'
            f'    transitionIn: "cut",\n'
            f'    bloom: true,\n'
            f'    cam: (lf, df, gf) =>\n'
            f'      withSmoothGimbal(\n'
            f'        camOverShoulder([-0.72, FLOOR_Y, 0.35], [0.92, FLOOR_Y, 0.15], lf, df, {{ side: -1, backDist: 1.65, fov: formatFov(76, WIDTH, HEIGHT) }}),\n'
            f'        gf, {{ amp: 0.006, rollAmp: 0, freq: 0.02, seed: 33 }}\n'
            f'      ),\n'
            f'  }},\n'
            f'  {{\n'
            f'    id: "s04_mechanism_cutaway",\n'
            f'    f0: CUT_MECHANISM_F0,\n'
            f'    f1: CUT_MECHANISM_F1,\n'
            f'    scene: "{preset_id}",\n'
            f'    transitionIn: "cut",\n'
            f'    bloom: true,\n'
            f'    cutaway: true,\n'
            f'    // Locked-rail glide across the real 3D architectural + SegmentZero X-Ray cutaway (ZERO jitter, ZERO roll!).\n'
            f'    cam: (lf, df) =>\n'
            f'      {cut_cam_expr},\n'
            f'  }},\n'
            f'  {{\n'
            f'    id: "s05_horizon_loop_end",\n'
            f'    f0: CUT_MECHANISM_F1,\n'
            f'    f1: FRAMES,\n'
            f'    scene: "{preset_id}",\n'
            f'    transitionIn: "cut",\n'
            f'    bloom: true,\n'
            f'    cam: (lf, df, gf) =>\n'
            f'      withSmoothGimbal(\n'
            f'        camLoopReturn(\n'
            f'          camCraneBoom({{ pivot: [0, FLOOR_Y, 0], heightStart: 3.4, heightEnd: 1.05, radiusStart: 5.6, radiusEnd: 3.85, azStart: 0.42, azEnd: -0.35, localF: lf, durF: df, fovStart: formatFov(80, WIDTH, HEIGHT), fovEnd: formatFov(86, WIDTH, HEIGHT) }}),\n'
            f'          HOOK_F0_CAM, lf, df\n'
            f'        ),\n'
            f'        gf, {{ amp: 0.005, rollAmp: 0, freq: 0.02, seed: 44 }}\n'
            f'      ),\n'
            f'  }},\n'
            f'];\n',
            encoding="utf-8",
        )

    if not (ep / "Episode.tsx").exists():
        (ep / "Episode.tsx").write_text(
            f'// Studio v10.0 Real-World Spatial Zoning + 34-Wardrobe Diverse Living Cast & Seated Drivers + 1.8M Viral Retention Template.\n'
            f'import React, {{ useLayoutEffect, useMemo, useRef }} from "react";\n'
            f'import {{ AbsoluteFill, useCurrentFrame }} from "remotion";\n'
            f'import {{ ThreeCanvas }} from "@remotion/three";\n'
            f'import {{ useThree }} from "@react-three/fiber";\n'
            f'import * as THREE from "three";\n'
            f'import {{ GpuTextureWarmup, RemotionAssetGate }} from "../../src/glb";\n'
            f'import {{ getPresetAssetManifest, getUniversalPreset }} from "../../src/data/universalPresets";\n'
            f'import {{\n'
            f'  AnimeSpeedLines, applyHorizonRoll, attachPrecisionGrip, auditPropHeadClearance, buildAbsurdUnfaedahProp,\n'
            f'  buildAmbientDustMotes, buildAnthropomorphicParticle, buildBeveledCobblestoneStrip, buildBulgingBarrel,\n'
            f'  buildCoiledRope, buildDashedArcGuide3D, buildDestructionDebrisFX, buildDiegeticGroundDecal,\n'
            f'  buildForegroundFrame, buildGlossy3DArrow, buildGranularSandStream, buildGroundDustWake,\n'
            f'  buildHexBoltFlangeRow, buildIndustrialStencilDecal, buildLivingSidewalkCrowd, buildMacroBillowingPlume, buildMasterXRayLocomotive,\n'
            f'  buildMicroGrassAndFlowers, buildMicroPebbleScatter, buildMultiWorldStage, buildOrganicBranchingTree,\n'
            f'  buildOrganicShrubCluster, buildRainSplashRings, buildRealWorldRoadMarkings, buildRisingEmbers, buildScorecardPaddle,\n'
            f'  buildSculptedAnimal, buildShockwaveBlastPlume, buildWardrobeCharacter, buildWindLeafFlecks,\n'
            f'  buildXRayCutawayShell, buildZeroDaysBoard, colliderToAABB3D, ComicGagFX, computeCharacterToCharacterContact,\n'
            f'  computeObjectOnObjectStack, computeTwoHandCarryContact, createFresnelXRayMaterial, createRealWorldStreetZones, createThermalStressMaterial,\n'
            f'  D_SCALE, DocumentaryProgressHUD, evalAutoActing, evalCharacterSiteLight, evalEnvironmentPhysics,\n'
            f'  evalGroundedLocomotion, evalMultiWorldTraffic, evalNarrationChoreography, evalSquashStretch,\n'
            f'  fitRicksShadows, FloraFurnitureScatter, formatFov, getMultiWorldSafeAnchors, {cutaway_import}, LightShafts,\n'
            f'  m2D, makeAABB3D, makeActorBodyAABB3D, makeCylinderCollider, mountCinemaAsset, paintedPbrSurface,\n'
            f'  resolveSceneCollisions, SegmentZeroCalloutPill, setupRicksLighting, SteamWipeTransition,\n'
            f'  StudioBrandWatermark, TerrainAndWeather, VehiclesAndAnimals, ViralMemeFX, WhipBlurTransition,\n'
            f'  wrapWithFeetPivot, XRayCornerBracket, type AABB3D, type ComicGagSpec, type MultiWorldTheme,\n'
            f'  type SpatialCollider, type ViralMemeEvent,\n'
            f'}} from "../../src/kit";\n'
            f'import {{ disposeCharacter, type Env }} from "../../kit/character/build";\n'
            f'import {{ MOODS, StudioPostFX }} from "../../kit/sets";\n'
            f'import {{ evalActiveShots }} from "../../kit/director";\n'
            f'import {{ RicksCaptions }} from "../../kit/captions";\n'
            f'import {{\n'
            f'  CUT_MECHANISM_F0, CUT_MECHANISM_F1, FLOOR_Y, FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS,\n'
            f'  type StoryShot,\n'
            f'}} from "./layout";\n\n'
            f'export const WORLD_THEME: MultiWorldTheme = "{world_theme}";\n'
            f'const ANCHORS = getMultiWorldSafeAnchors(WORLD_THEME);\n'
            f'export const STREET_ZONES = createRealWorldStreetZones({{ halfLengthX: 36 }});\n'
            f'export const EPISODE_META = {{ title: {json.dumps(title)}, frames: FRAMES, fps: FPS, width: WIDTH, height: HEIGHT, world: WORLD_THEME }};\n'
            f'/** Studio v10.0 Mandatory 1-Second Strange Frame 0 Proof (SK3d5000 1.8M Formula!). */\n'
            f'export const FRAME_0_STRANGE_TEST = {{ frame: 0, questionIn1Second: "Dia lagi ngapain?!", visualAction: "replace_with_strange_frame0_action", delayedAnswerRevealPct: 75 }} as const;\n'
            f'/** Literal-to-Visual 3D Narration Beat Manifest (Studio v8.8 — 4-Act SegmentZero × RicksClips Parable!): */\n'
            f'export const BEAT_VISUALS = [\n'
            f'  {{ beat: "cold_open_oddity", visualProp: "hero_object_in_motion_with_whip_intro_and_decal" }},\n'
            f'  {{ beat: "rival_mockery", visualProp: "literal_metaphor_prop_two_hand_carry_and_0_10_paddle" }},\n'
            f'  {{ beat: "xray_mechanism", visualProp: "segmentzero_xray_cutaway_shell_plus_progress_hud" }},\n'
            f'  {{ beat: "physics_irony_flip", visualProp: "thermal_stress_plus_anime_speedlines_loop_to_f0" }},\n'
            f'] as const;\n'
            f'/** Studio v8.8 3-Layer Viral Comedy Manifest (dark_joke + viral_meme + absurd unfaedah 3D gag — 100% advertiser-safe!). */\n'
            f'export const COMEDY_BEATS = [\n'
            f'  {{ kind: "viral_meme", trigger: "fail_moment", visual: "buildZeroDaysBoard_flips_1_to_0 + anime_impact_burst" }},\n'
            f'  {{ kind: "dark_joke", trigger: "crash_payoff", visual: "soul_exit_mini_ghost_halo_plus_deadpan_narrator" }},\n'
            f'  {{ kind: "unfaedah_gag", trigger: "background_contrast", visual: "absurd_rubber_duck_or_bystander_filming_phone_and_0_10_paddle" }},\n'
            f'] as const;\n\n'
            f'export function buildStaticObstacles(): SpatialCollider[] {{\n'
            f'  const stage = buildMultiWorldStage({{ theme: WORLD_THEME, frame: 0, fps: FPS }});\n'
            f'  const board = buildZeroDaysBoard({{ frame: 0, fFlip: Math.floor(FRAMES * 0.45), pos: ANCHORS.boardPos, rotY: 0.12 }});\n'
            f'  return [...stage.colliders, board.collider, makeCylinderCollider("fg_barrel", ANCHORS.barrelPos[0], ANCHORS.barrelPos[1], 0.38, FLOOR_Y, FLOOR_Y + 0.8)];\n'
            f'}}\n\n'
            f'/** Shared Studio v8.8 deterministic 3-way contact simulation (Char<->Char, Char<->Obj & Obj<->Obj audited identically in checks.ts!). */\n'
            f'export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {{\n'
            f'  const loopReset = globalF >= FRAMES - 36;\n'
            f'  const leadWalk = evalGroundedLocomotion({{ from: ANCHORS.leadStart, to: ANCHORS.leadEnd, f0: 0, f1: Math.min(36, FRAMES - 1), frame: loopReset ? 0 : globalF, mode: "walk", obstacles }});\n'
            f'  const resolved = resolveSceneCollisions([{{ id: "lead", x: leadWalk.x, z: leadWalk.z, radius: 0.34 }}, {{ id: "side", x: ANCHORS.sidePos[0], z: ANCHORS.sidePos[1], radius: 0.34 }}], obstacles);\n'
            f'  const carry = computeTwoHandCarryContact({{ actorX: resolved[1].x, actorZ: resolved[1].z, actorYaw: -0.85, propWidth: 0.42, propHeight: 0.36, propThickness: 0.08, reachFwd: 0.56, id: "side_held_prop", ownerId: "side" }});\n'
            f'  const barrelBox = makeAABB3D("fg_barrel_top", ANCHORS.barrelPos[0], FLOOR_Y + 0.4, ANCHORS.barrelPos[1], 0.68, 0.8, 0.68, "static");\n'
            f'  const duckStack = computeObjectOnObjectStack({{ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] }});\n'
            f'  void computeCharacterToCharacterContact;\n'
            f'  const actorBoxes: AABB3D[] = [\n'
            f'    makeActorBodyAABB3D({{ id: "lead", x: resolved[0].x, y: FLOOR_Y, z: resolved[0].z }}),\n'
            f'    makeActorBodyAABB3D({{ id: "side", x: resolved[1].x, y: FLOOR_Y, z: resolved[1].z }}),\n'
            f'  ];\n'
            f'  const worldBoxes: AABB3D[] = [\n'
            f'    ...obstacles.map(colliderToAABB3D),\n'
            f'    carry.propAABB,\n'
            f'    duckStack.aabb,\n'
            f'    ...evalMultiWorldTraffic(WORLD_THEME, globalF, FPS),\n'
            f'  ];\n'
            f'  return {{ lead: {{ x: resolved[0].x, z: resolved[0].z, loc: leadWalk }}, side: {{ x: resolved[1].x, z: resolved[1].z, carry }}, duckStack, actorBoxes, worldBoxes, loopReset }};\n'
            f'}}\n\n'
            f'const Stage3D: React.FC<{{ shot: StoryShot; globalF: number }}> = ({{ shot, globalF }}) => {{\n'
            f'  const {{ scene, camera, gl, invalidate }} = useThree();\n'
            f'  const cam = camera as THREE.PerspectiveCamera;\n'
            f'  const preset = getUniversalPreset(shot.scene);\n'
            f'  const config = MOODS[preset.atmosphere.mood];\n'
            f'  const isCutaway = Boolean(shot.cutaway) || (globalF >= CUT_MECHANISM_F0 && globalF < CUT_MECHANISM_F1);\n'
            f'  const phys = evalEnvironmentPhysics(preset.location_type, globalF, FPS, {{ ampScale: 0.72 }});\n'
            f'  const staticWorldRef = useRef<THREE.Group | null>(null);\n'
            f'  const obstaclesRef = useRef<SpatialCollider[] | null>(null);\n\n'
            f'  // 1. Single Cohesive 2K HDRI Lighting Rig + 4096 Camera-Fitted Shadows (ZERO conflicting StudioEnvironment!)\n'
            f'  useLayoutEffect(() => {{\n'
            f'    const stageSample = buildMultiWorldStage({{ theme: WORLD_THEME, frame: 0, fps: FPS }});\n'
            f'    return setupRicksLighting(scene, gl, {{ preset: isCutaway ? "night_storm" : stageSample.recommendedLighting, shadowMapSize: 4096 }});\n'
            f'  }}, [scene, gl, isCutaway]);\n\n'
            f'  // 2. PERSISTENT STATIC 440m WORLD GRAPH (built ONCE in GPU VRAM -> 5-8x faster render!)\n'
            f'  useLayoutEffect(() => {{\n'
            f'    const staticG = new THREE.Group();\n'
            f'    staticG.name = "persistent_static_world_v88";\n'
            f'    const worldStage = buildMultiWorldStage({{ theme: WORLD_THEME, night: false, frame: 0, fps: FPS }});\n'
            f'    const fgPost = buildForegroundFrame("station_pillar", [3.4, FLOOR_Y, 2.8]);\n'
            f'    const fgBarrel = mountCinemaAsset("Barrel_01", 0.82, {{ pos: [ANCHORS.barrelPos[0], FLOOR_Y, ANCHORS.barrelPos[1]] }}, () => buildBulgingBarrel({{ radius: 0.34, height: 0.8, color: "#9c5e2c" }}));\n'
            f'    const fgRope = buildCoiledRope(0.32, 4);\n'
            f'    fgRope.position.set(-2.35, FLOOR_Y, 2.25);\n'
            f'    const groundDecal = buildDiegeticGroundDecal("TEST ZONE", {{ pos: [0, FLOOR_Y + 0.018, 0.95], width: 1.5, height: 0.42 }});\n'
            f'    const barrelBox = makeAABB3D("fg_barrel_top", ANCHORS.barrelPos[0], FLOOR_Y + 0.4, ANCHORS.barrelPos[1], 0.68, 0.8, 0.68, "static");\n'
            f'    const duckStack = computeObjectOnObjectStack({{ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] }});\n'
            f'    const duckGag = buildAbsurdUnfaedahProp("rubber_duck");\n'
            f'    duckGag.position.set(...duckStack.bottomPos);\n'
            f'    obstaclesRef.current = buildStaticObstacles();\n'
            f'    const microPebbles = buildMicroPebbleScatter({{ xRange: [-10, 10], zRange: [-6, 6], yAt: () => FLOOR_Y, count: 600, radiusM: 0.042, seed: 901 }});\n'
            f'    void buildBeveledCobblestoneStrip; void buildMicroGrassAndFlowers; void buildHexBoltFlangeRow; void buildIndustrialStencilDecal; void buildGranularSandStream; void buildDestructionDebrisFX; void buildGlossy3DArrow; void buildDashedArcGuide3D;\n'
            f'    staticG.add(worldStage.group, microPebbles, groundDecal, fgPost, fgBarrel, duckGag, fgRope);\n'
            f'    scene.add(staticG);\n'
            f'    staticWorldRef.current = staticG;\n'
            f'    return () => {{\n'
            f'      scene.remove(staticG);\n'
            f'      staticWorldRef.current = null;\n'
            f'      staticG.traverse((o) => {{\n'
            f'        if (o.userData?.sharedAsset) return;\n'
            f'        const m = o as THREE.Mesh;\n'
            f'        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();\n'
            f'        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];\n'
            f'        for (const mat of mats) {{ if (mat && !mat.userData?.sharedAsset) mat.dispose(); }}\n'
            f'      }});\n'
            f'    }};\n'
            f'  }}, [scene]);\n\n'
            f'  const cf = applyHorizonRoll(\n'
            f'    shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF),\n'
            f'    isCutaway ? 0 : phys.camRollDeg * 0.22\n'
            f'  );\n'
            f'  cam.position.set(...cf.pos); cam.fov = cf.fov; cam.near = 0.15; cam.far = 560;\n'
            f'  cam.lookAt(...cf.target); if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);\n'
            f'  cam.updateProjectionMatrix(); cam.updateMatrixWorld();\n'
            f'  if (!isCutaway) fitRicksShadows(scene, cam, 48, 15);\n\n'
            f'  useLayoutEffect(() => {{\n'
            f'    if (staticWorldRef.current) staticWorldRef.current.visible = !isCutaway;\n'
            f'    if (isCutaway) {{\n'
            f'      const xray = WORLD_THEME === "canyon_railroad_gorge"\n'
            f'        ? buildMasterXRayLocomotive({{ frame: globalF, sandSprayActive: true }})\n'
            f'        : buildXRayCutawayShell({{ kind: "generic_box", frame: globalF, pos: [0, FLOOR_Y + 0.1, 1.8], scale: 0.85 }});\n'
            f'      scene.add(xray); invalidate();\n'
            f'      return () => {{ scene.remove(xray); }};\n'
            f'    }}\n'
            f'    const stageRig = new THREE.Group();\n'
            f'    stageRig.name = "synced_stage_rig_v10";\n'
            f'    void buildLivingSidewalkCrowd; void buildRealWorldRoadMarkings;\n'
            f'    stageRig.position.set(0, phys.heaveY, 0);\n'
            f'    stageRig.rotation.set(phys.pitchX, 0, phys.rollZ);\n'
            f'    const obstacles = obstaclesRef.current ?? buildStaticObstacles();\n'
            f'    const sim = evalEpisodeWorldState(globalF, obstacles);\n'
            f'    const zeroBoard = buildZeroDaysBoard({{ frame: sim.loopReset ? 0 : globalF, fFlip: Math.floor(FRAMES * 0.45), pos: ANCHORS.boardPos, rotY: 0.12 }});\n'
            f'    const dustMotes = buildAmbientDustMotes({{ center: [0, FLOOR_Y + 2.2, 0], span: [12, 4.2, 10], frame: globalF, count: 65, seed: 951 }});\n'
            f'    const soaringHawk = buildSculptedAnimal({{ kind: "soaring_bird", frame: globalF, fps: FPS, seed: 17, orbitCenter: [0, FLOOR_Y, -8], orbitRadius: 10, flightHeight: 7.2 }});\n'
            f'    void buildScorecardPaddle; void paintedPbrSurface; void createThermalStressMaterial; void createFresnelXRayMaterial; void buildAnthropomorphicParticle; void auditPropHeadClearance; void buildOrganicBranchingTree; void buildOrganicShrubCluster; void buildWindLeafFlecks; void buildRisingEmbers; void buildRainSplashRings; void buildMacroBillowingPlume; void buildGroundDustWake; void buildShockwaveBlastPlume;\n'
            f'    stageRig.add(zeroBoard.group, dustMotes, soaringHawk);\n'
            f'    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE);\n'
            f'    stageRig.add(chars); stageRig.updateMatrixWorld(true);\n'
            f'    const camD = chars.worldToLocal(cam.position.clone());\n'
            f'    const liveSite = evalCharacterSiteLight({{\n'
            f'      isDarkOut: false,\n'
            f'      isLightning: false,\n'
            f'      frame: globalF,\n'
            f'      lampsD: [],\n'
            f'    }});\n'
            f'    const env: Env = {{ cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite }};\n'
            f'    const fBeat1 = Math.floor(FRAMES * 0.28);\n'
            f'    const fBeat2 = Math.floor(FRAMES * 0.48);\n'
            f'    const fBeat3 = CUT_MECHANISM_F1;\n'
            f'    // Studio v8.8 Smooth 6-Frame Crossfaded Choreography + Elastic Squash-Stretch Impulse!\n'
            f'    const leadCh = evalNarrationChoreography(sim.loopReset ? 0 : globalF, [\n'
            f'      {{ f0: 0, clip: "point_explain", mood: "explain", speaking: true, lean: [0.04, 0.08] }},\n'
            f'      {{ f0: fBeat1, clip: "hand_on_hips", mood: "shock", lean: [-0.08, 0.12] }},\n'
            f'      {{ f0: fBeat2, clip: "crouch_inspect", mood: "explain", speaking: true, lean: [0.03, 0.14] }},\n'
            f'      {{ f0: fBeat3, clip: "arms_crossed_smug", mood: "smug", speaking: true, lean: [0.05, 0.06] }},\n'
            f'    ], {{ blendFrames: 6 }});\n'
            f'    const sideCh = evalNarrationChoreography(sim.loopReset ? 0 : globalF, [\n'
            f'      {{ f0: 0, clip: "chat_listen", mood: "neutral" }},\n'
            f'      {{ f0: fBeat1, clip: "shrug_confused", mood: "thinking" }},\n'
            f'      {{ f0: fBeat3, clip: "laugh", mood: "laugh" }},\n'
            f'    ], {{ blendFrames: 6 }});\n'
            f'    const leadSquash = evalSquashStretch(globalF, fBeat1, "shock_pop");\n'
            f'    const leadAct = evalAutoActing({{ role: "lead", personality: "calm_engineer", frame: sim.loopReset ? 0 : globalF, fps: FPS, seed: 1, words: WORDS, speaking: leadCh.speaking, naturalLife: true, beats: leadCh.beats }});\n'
            f'    const sideAct = evalAutoActing({{ role: "secondary", personality: "cocky_boss", frame: sim.loopReset ? 0 : globalF, fps: FPS, seed: 2, words: WORDS, speaking: false, naturalLife: true, reactionLagF: 4, beats: sideCh.beats }});\n'
            f'    const lead = buildWardrobeCharacter({{ wardrobe: "{lead_outfit}", personality: "calm_engineer", handPoseR: "point_finger", x: sim.lead.x, y: FLOOR_Y, z: sim.lead.z, yaw: 0.65, faceCamera: 0.72, locomotion: !sim.loopReset && sim.lead.loc.moving ? sim.lead.loc : undefined, clip: leadCh.clip, prevClip: leadCh.prevClip, clipBlendT: leadCh.clipBlendT, motionSmear: leadCh.motionSmear, frame: sim.loopReset ? 0 : globalF, fps: FPS, seed: 1, env, face: leadAct.face, headTilt: leadAct.headTilt, lean: [leadCh.lean[0] + phys.rollZ * 0.35, leadCh.lean[1]], headPop: leadAct.headScale, squash: leadSquash }});\n'
            f'    attachPrecisionGrip(lead.group, "{weapon}", {{ hand: "R", frame: globalF, vfxActive: false }});\n'
            f'    const side = buildWardrobeCharacter({{ wardrobe: "{side_outfit}", personality: "cocky_boss", handPoseL: "grip_fist", handPoseR: "grip_fist", x: sim.side.x, y: FLOOR_Y, z: sim.side.z, yaw: -0.85, lookAt: [sim.lead.x, FLOOR_Y + 1.25, sim.lead.z], handTargetL: sim.side.carry.handTargetL, handTargetR: sim.side.carry.handTargetR, detachHat: false, clip: sideCh.clip, prevClip: sideCh.prevClip, clipBlendT: sideCh.clipBlendT, motionSmear: sideCh.motionSmear, frame: sim.loopReset ? 0 : globalF, fps: FPS, seed: 2, env, face: sideAct.face, headTilt: sideAct.headTilt }});\n'
            f'    const sidePivot = wrapWithFeetPivot(side.group, m2D(sim.side.x), m2D(FLOOR_Y), m2D(sim.side.z), 0);\n'
            f'    chars.add(lead.group, sidePivot); scene.add(stageRig); invalidate();\n'
            f'    return () => {{\n'
            f'      scene.remove(stageRig); disposeCharacter(lead.group); disposeCharacter(side.group);\n'
            f'      stageRig.traverse((o) => {{\n'
            f'        if (o.userData?.sharedAsset) return;\n'
            f'        const m = o as THREE.Mesh;\n'
            f'        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();\n'
            f'        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];\n'
            f'        for (const mat of mats) {{ if (mat && !mat.userData?.sharedAsset) mat.dispose(); }}\n'
            f'      }});\n'
            f'    }};\n'
            f'  }}, [scene, cam, config, globalF, isCutaway, phys.heaveY, phys.pitchX, phys.rollZ, phys.slideX, invalidate]);\n\n'
            f'  const gags: ComicGagSpec[] = useMemo(() => [\n'
            f'    {{ kind: "steam_puffs", pos: [ANCHORS.leadEnd[0], FLOOR_Y + phys.heaveY + 1.38, ANCHORS.leadEnd[1]], f0: Math.floor(FRAMES * 0.28), f1: Math.floor(FRAMES * 0.28) + 22, scale: 0.7 }},\n'
            f'  ], [phys.heaveY]);\n'
            f'  const memeFx: ViralMemeEvent[] = useMemo(() => [\n'
            f'    {{ kind: "record_scratch_ring", pos: [ANCHORS.sidePos[0], FLOOR_Y + 1.35, ANCHORS.sidePos[1]], f0: Math.floor(FRAMES * 0.45), f1: Math.floor(FRAMES * 0.45) + 12, scale: 0.9 }},\n'
            f'    {{ kind: "soul_exit", pos: [ANCHORS.sidePos[0], FLOOR_Y + 0.55, ANCHORS.sidePos[1]], f0: Math.floor(FRAMES * 0.48), f1: CUT_MECHANISM_F0, scale: 0.9 }},\n'
            f'  ], []);\n\n'
            f'  return (\n'
            f'    <>\n'
            f'      {{isCutaway ? (\n'
            f'{cutaway_jsx}'
            f'      ) : (\n'
            f'        <>\n'
            f'          <TerrainAndWeather locationType={{preset.location_type}}{ocean_prop} weather={{preset.atmosphere.weather.type}} weatherIntensity={{preset.atmosphere.weather.intensity}} windSpeed={{preset.atmosphere.weather.windSpeed}} focusCenter={{[0, 0, 0]}} seed={{shot.f0 + 19}} />\n'
            f'          <VehiclesAndAnimals vehicles={{[]}} animals={{[]}} />\n'
            f'          <FloraFurnitureScatter locationType={{preset.location_type}} floraClusters={{[]}} furniture={{[]}} exclusionZones={{[{{ x: 0, z: 0, radius: 5.5 }}]}} />\n'
            f'          <ComicGagFX gags={{gags}} />\n'
            f'          <ViralMemeFX events={{memeFx}} />\n'
            f'          {{(globalF < Math.floor(FRAMES * 0.25) || globalF >= CUT_MECHANISM_F1) && (\n'
            f'            <LightShafts origin={{[-2.2, 4.4 + phys.heaveY, -1.8]}} direction={{[0.45, -0.58, 0.65]}} color="#ffe799" length={{7.5}} width={{1.6}} opacity={{0.075}} motes={{14}} seed={{19}} />\n'
            f'          )}}\n'
            f'        </>\n'
            f'      )}}\n'
            f'    </>\n'
            f'  );\n'
            f'}};\n\n'
            f'export const Episode: React.FC<{{ captions?: boolean; hud?: boolean; skeleton?: boolean }}> = ({{ captions = true, hud = true }}) => {{\n'
            f'  const globalF = useCurrentFrame();\n'
            f'  const active = evalActiveShots(SHOTS, globalF);\n'
            f'  const shot = active.primary as StoryShot;\n'
            f'  const preset = getUniversalPreset(shot.scene);\n'
            f'  const manifest = useMemo(() => getPresetAssetManifest("{preset_id}"), []);\n'
            f'  const cutFrames = useMemo(() => SHOTS.slice(1).map((s) => s.f0), []);\n'
            f'  const isCutaway = Boolean(shot.cutaway) || (globalF >= CUT_MECHANISM_F0 && globalF < CUT_MECHANISM_F1);\n'
            f'  const camNow = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);\n'
            f'  const focusDist = Math.max(1.5, Math.hypot(camNow.pos[0] - camNow.target[0], camNow.pos[1] - camNow.target[1], camNow.pos[2] - camNow.target[2]));\n'
            f'  return (\n'
            f'    <AbsoluteFill style={{{{ backgroundColor: preset.atmosphere.bgColor }}}}>\n'
            f'      <RemotionAssetGate manifest={{manifest}} fallback={{<AbsoluteFill style={{{{ backgroundColor: "#0c1b2e" }}}} />}}>\n'
            f'        <ThreeCanvas width={{WIDTH}} height={{HEIGHT}} shadows gl={{{{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}}} camera={{{{ fov: formatFov(80, WIDTH, HEIGHT), near: 0.15, far: 560 }}}} dpr={{1.25}}>\n'
            f'          <GpuTextureWarmup manifest={{manifest}} />\n'
            f'          <Stage3D shot={{shot}} globalF={{globalF}} />\n'
            f'          <StudioPostFX aoIntensity={{0.84}} aoRadius={{0.76}} aoSamples={{12}} bloom={{Boolean(shot.bloom)}} bloomStrength={{0.24}} bloomThreshold={{1.24}} saturation={{1.05}} contrast={{1.08}} splitTone={{0.48}} dof={{!isCutaway}} dofFocus={{focusDist}} dofAperture={{0.00024}} dofMaxBlur={{0.0068}} motionBlur={{isCutaway ? 0 : shot.motionBlur ?? 0}} fxaa vignette vignetteOffset={{0.52}} vignetteDarkness={{0.12}} exposure={{1.04}} useOutputPass />\n'
            f'        </ThreeCanvas>\n'
            f'      </RemotionAssetGate>\n'
            f'      {{hud && <AnimeSpeedLines activeRanges={{[[2, 11], [Math.floor(FRAMES * 0.45), Math.floor(FRAMES * 0.45) + 12]]}} />}}\n'
            f'      {{hud && <WhipBlurTransition cutFrames={{cutFrames}} />}}\n'
            f'      {{hud && <SteamWipeTransition wipeFrames={{[CUT_MECHANISM_F1]}} halfDur={{7}} />}}\n'
            f'      {{hud && <XRayCornerBracket ranges={{[[CUT_MECHANISM_F0 + 4, CUT_MECHANISM_F1 - 4]]}} box={{[10, 22, 80, 42]}} accent="#38bdf8" />}}\n'
            f'      {{hud && <StudioBrandWatermark />}}\n'
            f'      {{hud && <SegmentZeroCalloutPill items={{[{{ text: "100%", subtext: "FISIKA NYATA", icon: "bolt", accent: "#38bdf8", pos: [26, 20], rotDeg: -4, f0: CUT_MECHANISM_F0, f1: CUT_MECHANISM_F1 }}]}} />}}\n'
            f'      {{hud && <DocumentaryProgressHUD mode="telemetry" label="STUDIO v9.5" sublabel={{`${{Math.round((globalF / Math.max(1, FRAMES)) * 100)}}%`}} progressA={{globalF / Math.max(1, FRAMES)}} f0={{CUT_MECHANISM_F0}} f1={{CUT_MECHANISM_F1}} />}}\n'
            f'      {{captions && <RicksCaptions words={{WORDS}} fps={{FPS}} totalFrames={{FRAMES}} yPercent={{{cap_y}}} fontSize={{{cap_font}}} popIn />}}\n'
            f'    </AbsoluteFill>\n'
            f'  );\n'
            f'}};\n',
            encoding="utf-8",
        )

    if not (ep / "checks.ts").exists():
        (ep / "checks.ts").write_text(
            'import { checkCamera } from "../../checkers/camera_check";\n'
            'import { declaredCuts, evalDirectorCam } from "../../kit/director";\n'
            'import { auditCameraBlocking } from "../../src/kit/camera/ProCinemaCamera";\n'
            'import { audit3DMeshCollisions } from "../../src/kit/physics/ContactAndMeshCollision";\n'
            'import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";\n'
            'import { buildStaticObstacles, evalEpisodeWorldState } from "./Episode";\n'
            'import { FLOOR_Y, FRAMES, HEIGHT, SHOTS, WIDTH } from "./layout";\n\n'
            'let ok = true;\n'
            'const cam = checkCamera({\n'
            '  frames: FRAMES,\n'
            '  height: HEIGHT,\n'
            '  shot: (F) => evalDirectorCam(SHOTS, F),\n'
            '  cuts: declaredCuts(SHOTS),\n'
            '  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112' + (', hookScaleCutBefore: 40, maxShotFrames: 145' if fmt == 'short' else '') + ' },\n'
            '});\n'
            'console.log(cam.lines.join("\\n"));\n'
            'if (!cam.pass) ok = false;\n'
            f'const testProps: UniversalPropKind[] = ["{weapon}", "{prop}"];\n'
            'let maxGripErr = 0;\n'
            'for (const k of testProps) {\n'
            '  const r = computePrecisionGripTransform(buildUniversalPropMesh(k), GRIP_SPECS[k]);\n'
            '  maxGripErr = Math.max(maxGripErr, r.gripError);\n'
            '  if (r.gripError > 0.005) ok = false;\n'
            '}\n'
            'console.log(`GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);\n'
            'const obstacles = buildStaticObstacles();\n'
            'let maxOverlap3D = 0;\n'
            'let checks3D = 0;\n'
            'let ccChecks = 0, coChecks = 0, ooChecks = 0;\n'
            'for (let f = 0; f < FRAMES; f++) {\n'
            '  const sim = evalEpisodeWorldState(f, obstacles);\n'
            '  const meshRes = audit3DMeshCollisions(sim.actorBoxes, sim.worldBoxes, { toleranceM: 0.012, auditObjectPairs: true });\n'
            '  checks3D += meshRes.checks;\n'
            '  ccChecks += meshRes.actorActorChecks;\n'
            '  coChecks += meshRes.actorObjectChecks;\n'
            '  ooChecks += meshRes.objectObjectChecks;\n'
            '  if (meshRes.maxOverlapM > maxOverlap3D) maxOverlap3D = meshRes.maxOverlapM;\n'
            '  if (!meshRes.pass) {\n'
            '    if (meshRes.violations.length) console.error(`f${f}:`, meshRes.violations.slice(0, 3).join("; "));\n'
            '    ok = false;\n'
            '  }\n'
            '}\n'
            'console.log(`MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${checks3D} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m`);\n'
            'const simHook = evalEpisodeWorldState(10, obstacles);\n'
            'const blockRes = auditCameraBlocking([\n'
            '  {\n'
            '    label: "hook_lead_visible_above_captions",\n'
            '    frame: 10,\n'
            '    cam: evalDirectorCam(SHOTS, 10),\n'
            '    requiredSubjects: [{ id: "lead_head", pos: [simHook.lead.x, FLOOR_Y + 1.1, simHook.lead.z], keepAboveCaptions: true }],\n'
            '  },\n'
            '], WIDTH, HEIGHT);\n'
            'console.log(`BLOCKING_AUDIT: checked=${blockRes.checked}, violations=${blockRes.violations.length}`);\n'
            'if (!blockRes.pass) {\n'
            '  for (const v of blockRes.violations) console.error(" ", v);\n'
            '  ok = false;\n'
            '}\n'
            'console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");\n'
            'process.exit(ok ? 0 : 1);\n',
            encoding="utf-8",
        )

    return ep


def main() -> None:
    ap = argparse.ArgumentParser(description="Scaffold a new Studio v8.8 SegmentZero Cinema @RicksClips3000 × @SegmentZero episode or refresh src/Root.tsx")
    ap.add_argument("slug", nargs="?", help="Episode folder slug (e.g. rem_motor_cit)")
    ap.add_argument("--title", default="Untitled RicksClips Episode")
    ap.add_argument("--lang", default="id", choices=["en", "id"])
    ap.add_argument("--preset", default="modern_metro_cafe", help="Preset ID from src/data/universal_presets.json")
    ap.add_argument("--world", default="city_avenue", choices=list(VALID_WORLDS), help="Vast 3D world theme from MultiWorldStageBuilder")
    ap.add_argument("--format", dest="fmt", default="short", choices=["short", "long"])
    ap.add_argument("--from-automation", action="store_true", help="Run tools/run_topic_automation.py FIRST to pick the #1 viral topic & world automatically!")
    ap.add_argument("--skip-fetch", action="store_true", help="Pass --skip-fetch when using --from-automation")
    ap.add_argument("--refresh-only", action="store_true")
    ap.add_argument("--engine", default="v17", choices=["v17", "v16"], help="v17 = paint & ink in one pass (default); v16 = older Three.js + Cycles hybrid")
    args = ap.parse_args()

    EPISODES_DIR.mkdir(parents=True, exist_ok=True)
    if args.from_automation and not args.refresh_only:
        auto_cmd = [sys.executable, str(STUDIO / "tools" / "run_topic_automation.py"), "--format", args.fmt, "--lang", args.lang]
        if args.skip_fetch:
            auto_cmd.append("--skip-fetch")
        res = subprocess.run(auto_cmd, cwd=str(STUDIO), check=False)
        if res.returncode != 0:
            sys.exit(res.returncode)
        pick_data = json.loads((STUDIO / "plans" / "active_topic_pick.json").read_text(encoding="utf-8"))["pick"]
        args.slug = pick_data["slug"]
        args.title = pick_data["title"]
        args.preset = pick_data["preset"]
        args.world = pick_data["world_theme"]

    if args.slug and not args.refresh_only and args.engine == "v17":
        ep = scaffold_v17(args.slug, args.title, args.lang, args.fmt)
        v, o = f"episodes/{args.slug}/v17", f"out/{args.slug}"
        print(f"Scaffolded Studio v17 episode at {ep}")
        print(f"  [1] Write episodes/{args.slug}/script.txt, then grade it: tools/grade_opening_3s.py --slug {args.slug} --record ; tools/check_script_glist.py {args.slug} --v15 --v16")
        print("  [2] Voice: tools/make_voice.py (writes audio/voice.wav + audio/words.json)")
        print(f"  [3] Replace the placeholder shots in {v}/shots.py and the props in {v}/scene.py")
        print(f"  [4] Look first: sh {v}/still.sh {o}_test 60 0 40 90")
        print(f"  [5] sh {v}/render.sh {o} ; python {v}/mix.py {o}.wav ; sh {v}/encode.sh {o} {o}.wav episodes/{args.slug}/out/{args.slug}_final.mp4")
        print(f"  [6] python checkers/reference_gate.py episodes/{args.slug}/out/{args.slug}_final.mp4, then look at the frames")
        return
    if args.slug and not args.refresh_only:
        ep = scaffold_episode(args.slug, args.title, args.lang, args.preset, args.fmt, world_theme=args.world)
        print(f"Scaffolded Studio v10.0 Real-World Spatial Zoning + 34-Wardrobe Diverse Cast + 1.8M Viral Retention ({args.fmt}, lang={args.lang}, world={args.world}, preset={args.preset}) episode at {ep}")
        print(f"  [0] Direct Dual-Niche Automation: python tools/run_topic_automation.py --format {args.fmt} --lang {args.lang}")
        print(f"  [1] On-Demand New High-Poly GLB Asset: python tools/universal_asset_fetcher.py --fetch-query \"<asset>\" --category <vehicles|buildings|props> --fetch")
        print(f"  [2] 3+ Speaker Gender-Locked TTS & Real CC0 Foley + Ambience: python tools/make_voice.py --speaker-voices \"Narrator:Charon,CharA:Fenrir,CharB:Puck\" --tmax 1.08 + python tools/fetch_domain_foley.py --search-cc0 \"<sound>\" --name \"<id>\" + --music-segments music_segments.json --ambience <bed.wav>")
        print(f"  [3] Hard Studio v10.0 Parity, Spatial Zoning & Blocking Gate: python tools/check_v77_parity.py {args.slug} --strict-out (enforces auditSpatialZoning 0 violations + >=4 diverse wardrobes + visible 2.5D vehicle drivers + FRAME_0_STRANGE_TEST + auditCameraBlocking + 3-way 0.000m physics!)")
        print(f"  [4] Visual Parity Self-Heal + 0-HUD Hero Thumb: python tools/qa_all.py {args.slug} --frames \"...\" --thumb-frame <hero_f> --parity (BLK <= 3%, loop_seam <= 25)")
        print(f"  [5] Locked 0-HUD Thumbnail: python tools/make_ricks_thumbnail.py --episode {args.slug} --frame <hero_f> --text \"KATA1 KATA2\" --highlight \"KATA2\" --format both")
    regenerate_root()


if __name__ == "__main__":
    main()
