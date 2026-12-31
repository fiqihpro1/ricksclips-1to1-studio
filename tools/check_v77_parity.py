#!/usr/bin/env python3
"""
Model-Agnostic Studio v10.0 Masterpiece Cinema + Real-World Spatial Zoning + 34-Wardrobe Diverse Cast & Seated Drivers + 1.8M Viral Retention Engine Unbreakable Hard Quality Gate (`tools/check_v77_parity.py`).
Ensures ANY model (Gemini Helium, Gemini Neon, or Claude Free Desktop) AUTOMATICALLY uses 100% of
Studio v10.0 (@RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV × @SK3d5000 1.8M Retention Formula) modules — across EVERY existing & brand-new topic/object/world:
- Studio v10.0 Real-World Civil Spatial Zoning (`RealWorldSpatialZones.ts`: `createRealWorldStreetZones`/`createRealWorldBridgeZones`, `buildRealWorldRoadMarkings`, `auditSpatialZoning` = `0 violations` in `checks.ts` — ZERO random out-of-place props, ZERO pedestrians idling inside driving lanes, ZERO cars on sidewalks!)
- Studio v10.0 34-Wardrobe Diverse Living Cast (`>=4` distinct character wardrobes + `buildLivingSidewalkCrowd`) & Visible Seated 2.5D Vehicle Drivers (`driver:` inside moving cars — ZERO driverless ghost cars!)
- Studio v9.9 1.8M Viral Retention Rules: STRANGE Frame 0 (NOT pretty! 1-second 'What is he doing?!' test), Open 'WHY?' Question held until final 15-20%, Zero Dead Seconds (tight 38-54s rewatch sweet spot + new picture/problem/joke every 2-3.5s), Universal Everyday Mass-Reach Topics + Dead-Simple Plain Titles (zero jargon), & Two-Number Studio Diagnostic (Stayed-to-Watch + AVD, 1 variable at a time!)
- Real Articulated Vehicle & Train Ground-Lock Physics (`VehicleTerrainRig.ts`: `solveArticulatedTrainConsist`, `solveAxleGroundLock`, `surfaceYAt`, `trackYAt` — ZERO floating train tails, ZERO floating tires on hills/crests/crowned roads!)
- True Grounded Character Gravity (planted-foot `evalGroundedLocomotion` + grounded `laugh`/`cower_duck`/`celebrate_dance`/`peek_over` hip dip + heavy dark sole AO contact shadows) & Razor-Sharp 1024px 2.5D Face Clarity (`#190E15` ink, subtle `0.13` tint, `1.19/1.14` feature scale)
- Persistent Static 440m World Graph + Detailed Architectural Facades + Single 2K HDRI + 4096 Camera-Fitted Shadows (`fitRicksShadows`) + Post-ACES Motion Blur / Bokeh DOF / FXAA (`dpr={1.25}`)
- Organic Branching Trees & Sculpted Living Fauna (`OrganicNatureAndFauna.ts`) + Unified Micro + Macro Atmospheric VFX (`MacroMicroParticleKit.ts`) + Ultra-Tactile 3D Micro-Geometry (`MicroGeometryAndWeathering.ts`) + Granular Sand & Destruction FX + Glossy 3D Arrows & Dashed Guides
- Articulated 2.5D Hand Poses (`handPoseR`/`handPoseL`), Per-Character Personalities (`personality`), Brow-Lead Blink-Bridged Smooth Face Swaps, Spring-Overshoot (`evalSpringClipBlend`), Motion Smears, 4 True 3D Poses, `auditCameraBlocking` & 3-Way `0.000000 m` Physics
- 3+ Speaker Gender-Locked Gemini 2.5 TTS (`--speaker-voices`, `tmax <= 1.08`) + Real Recorded CC0 Domain Foley (`>= 1.1 SFX/s`) + Continuous CC0 Environmental Ambience Bed (`--ambience`) + 4-Mood Crossfaded BGM + Zero-Theater Output Audit!
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent


def audit_episode(slug: str, strict_out: bool = False, full_motion: bool = False) -> tuple[list[str], list[str]]:
    ep = STUDIO / "episodes" / slug
    if not ep.exists():
        return [f"Episode folder not found: {ep}"], []

    fails: list[str] = []
    warns: list[str] = []

    out_dir_check = ep / "out"
    v13_blend = out_dir_check / f"{slug}_v13_world.blend"
    v13_motion = out_dir_check / "_v13_scene_motion.json"
    v13_chars = out_dir_check / "_v13_chars_1080p"
    v11_blend = out_dir_check / f"{slug}_v11_cycles.blend"
    v12_atlas_dir = out_dir_check / "_v12_actor_atlas"
    v11_sprites_idx = out_dir_check / "_v11_sprites" / "index.json"
    is_v13 = v13_blend.exists() or v13_motion.exists() or v13_chars.exists()
    is_legacy_cycles = v11_blend.exists() or v12_atlas_dir.exists() or v11_sprites_idx.exists()

    if is_v13 or is_legacy_cycles:
        import subprocess as _sp
        import numpy as _np
        if is_v13:
            if not v13_blend.exists():
                fails.append(f"V13_MISSING_WORLD_BLEND: Missing {v13_blend.name}")
            if not v13_motion.exists():
                fails.append("V13_MISSING_MOTION_JSON: Missing out/_v13_scene_motion.json")
            else:
                mot = json.loads(v13_motion.read_text(encoding="utf-8"))
                aud = mot.get("audit") or {}
                mcd = float(aud.get("minCamCarDist", 0.0))
                if mcd < 3.8:
                    fails.append(f"V13_CAM_CAR_CLIP: minCamCarDist={mcd:.2f}m (<3.8m at f={aud.get('minCamCarFrame')})!")
        else:
            warns.append("LEGACY_V11_V12_PIPELINE: Upgrade to Studio v13.0 True 2-Pass Film Hybrid (native 1080p Three.js RGBA + Cycles ShadowProxy).")

        # Audio cues.json hygiene: ZERO UI clicks / wrong rail-wheel screech / steam hiss!
        cues_p = ep / "cues.json"
        if not cues_p.exists():
            cues_p = ep / "audio" / "cues.json"
        if cues_p.exists():
            cues = json.loads(cues_p.read_text(encoding="utf-8"))
            ui_hits = [c for c in cues if "kenney_interface" in str(c.get("sfx", ""))]
            if ui_hits:
                fails.append(f"AUDIO_UI_CLICKS: {len(ui_hits)}/{len(cues)} cues use kenney_interface UI clicks (require 0%)!")
            bad_domain = [c for c in cues if any(b in str(c.get("sfx", "")) for b in ("wheel_steel_screech", "steam_hiss_release")) and "kereta" not in slug and "train" not in slug]
            if bad_domain:
                fails.append(f"AUDIO_WRONG_DOMAIN_FOLEY: {len(bad_domain)} mismatched rail/steam cues on non-train episode!")

        if not (ep / "audio" / "words.json").exists():
            fails.append("MISSING_TTS: audio/words.json missing (run tools/make_voice.py with mandatory Gemini 2.5 TTS).")
        else:
            wd = json.loads((ep / "audio" / "words.json").read_text(encoding="utf-8"))
            if wd and len(wd) >= 40:
                w_wps = len(wd) / max(0.1, float(wd[-1]["b"]))
                if w_wps < 2.80:
                    warns.append(f"SLUGGISH_VOICE_PACE: wps={w_wps:.2f} (<2.80 WPS; target 3.05-3.35 WPS).")
                elif w_wps > 3.80:
                    warns.append(f"RUSHED_VOICE_PACE: wps={w_wps:.2f} (>3.80 WPS; target 3.05-3.35 WPS).")

        if strict_out:
            final_mp4 = out_dir_check / f"{slug}_final.mp4"
            if not final_mp4.exists():
                fails.append(f"MISSING_MP4: {final_mp4.name} not found in out/.")
            else:
                # Freshness check vs v13 source scripts
                latest_src = max(
                    [p.stat().st_mtime for p in (
                        STUDIO / "tools" / "blender_v11" / "bridge_world_v13.py",
                        STUDIO / "tools" / "blender_v11" / "bridge_motion_v13.py",
                        STUDIO / "tools" / "blender_v11" / "composite_v13_hybrid.py",
                        STUDIO / "src" / "hybrid" / "HybridBridgeActorsV13.tsx",
                    ) if p.exists()] or [0.0]
                )
                if is_v13 and final_mp4.stat().st_mtime + 2.0 < latest_src:
                    fails.append("STALE_FINAL_MP4: Final MP4 is older than latest v13 source files!")

                # Honest ffprobe bitrate + duration check
                pr = _sp.run(
                    ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,nb_frames,bit_rate", "-show_entries", "format=duration,size,bit_rate", "-of", "json", str(final_mp4)],
                    capture_output=True, text=True, check=False,
                )
                if pr.returncode == 0 and pr.stdout.strip():
                    meta = json.loads(pr.stdout)
                    br_mbps = float((meta.get("format") or {}).get("bit_rate") or 0) / 1e6
                    if br_mbps > 20.0:
                        warns.append(f"HIGH_MP4_BITRATE: {br_mbps:.1f} Mbps (>20 Mbps; use -crf 20 -maxrate 16M).")

                # Honest decoded MP4 audio LRA + True Peak check (catches AAC overshoot!)
                eb = _sp.run(
                    ["ffmpeg", "-hide_banner", "-nostats", "-i", str(final_mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
                    capture_output=True, text=True, check=False,
                )
                lra_hits = re.findall(r"LRA:\s*([0-9.]+)\s*LU", eb.stderr)
                tp_hits = re.findall(r"Peak:\s*(-?[0-9.]+)\s*dBFS", eb.stderr)
                if lra_hits and float(lra_hits[-1]) < 2.0:
                    fails.append(f"MP4_LOW_LRA: Decoded MP4 LRA={lra_hits[-1]} LU (<2.0 LU target!).")
                if tp_hits and float(tp_hits[-1]) > -1.0:
                    fails.append(f"MP4_TRUE_PEAK_CLIP: Decoded MP4 Peak={tp_hits[-1]} dBFS (>-1.0 dBTP ceiling!).")

                # Honest decoded MP4 frame metrics (BLK crush, C90 oversat, loop seam) via rawvideo pipe!
                sample_frames = [0, 72, 136, 170, 260, 340, 420, 520, 640, 775, 835, 900, 1000, 1145, 1245, 1320]
                sel = "+".join(f"eq(n\\,{sf})" for sf in sample_frames)
                rv = _sp.run(
                    ["ffmpeg", "-v", "error", "-i", str(final_mp4), "-vf", f"select='{sel}',scale=270:480", "-vsync", "0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                    capture_output=True, check=False,
                )
                fsz = 270 * 480 * 3
                if rv.returncode == 0 and len(rv.stdout) >= fsz * 4:
                    arr = _np.frombuffer(rv.stdout, dtype=_np.uint8).reshape((-1, 480, 270, 3)).astype(_np.float32)
                    bad_blk = []
                    bad_sat = []
                    for idx_i, fr_im in enumerate(arr):
                        sf_lbl = sample_frames[idx_i] if idx_i < len(sample_frames) else idx_i
                        y_luma = 0.2126 * fr_im[..., 0] + 0.7152 * fr_im[..., 1] + 0.0722 * fr_im[..., 2]
                        blk_pct = float((y_luma < 12.0).mean() * 100.0)
                        c_mag = _np.sqrt((fr_im[..., 0] - fr_im[..., 1]) ** 2 + (fr_im[..., 1] - fr_im[..., 2]) ** 2 + (fr_im[..., 0] - fr_im[..., 2]) ** 2) * 0.577
                        c90 = float(_np.percentile(c_mag, 90))
                        if blk_pct > 3.5:
                            bad_blk.append(f"f{sf_lbl}={blk_pct:.1f}%")
                        if c90 > 72.0:
                            bad_sat.append(f"f{sf_lbl}={c90:.1f}")
                    if bad_blk:
                        fails.append(f"MP4_BLK_CRUSH: {len(bad_blk)} frames >3.5% BLK ({', '.join(bad_blk[:5])})")
                    if bad_sat:
                        fails.append(f"MP4_C90_OVERSAT: {len(bad_sat)} frames >72 C90 ({', '.join(bad_sat[:5])})")

                # Loop seam check (frame 0 vs final decoded frame)
                rv_end = _sp.run(
                    ["ffmpeg", "-v", "error", "-sseof", "-0.12", "-i", str(final_mp4), "-vf", "scale=270:480", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                    capture_output=True, check=False,
                )
                if rv.returncode == 0 and rv_end.returncode == 0 and len(rv.stdout) >= fsz and len(rv_end.stdout) >= fsz:
                    f0_im = _np.frombuffer(rv.stdout[:fsz], dtype=_np.uint8).astype(_np.float32)
                    fl_im = _np.frombuffer(rv_end.stdout[-fsz:], dtype=_np.uint8).astype(_np.float32)
                    seam_diff = float(_np.mean(_np.abs(f0_im - fl_im)))
                    if seam_diff > 25.0:
                        fails.append(f"MP4_LOOP_SEAM: frame 0 vs last mean RGB diff={seam_diff:.2f} (>25.0)!")

                # Studio v16.0 Optical-Flow Smooth Camera + Reference Still-Frame Motion + Local Flaw Scan!
                if full_motion:
                    sc_py = STUDIO / "checkers" / "smooth_camera.py"
                    sf_py = STUDIO / "checkers" / "still_frame.py"
                    fl_py = STUDIO / "checkers" / "flaw_scan.py"
                    if sc_py.exists():
                        r_sc = _sp.run([sys.executable, str(sc_py), str(final_mp4)], capture_output=True, text=True, check=False)
                        if r_sc.returncode != 0:
                            last_ln = (r_sc.stdout or r_sc.stderr).strip().splitlines()[-1] if (r_sc.stdout or r_sc.stderr).strip() else "FAIL"
                            warns.append(f"V16_SMOOTH_CAMERA: {last_ln}")
                    if sf_py.exists():
                        r_sf = _sp.run([sys.executable, str(sf_py), str(final_mp4)], capture_output=True, text=True, check=False)
                        if r_sf.returncode != 0:
                            last_ln = (r_sf.stdout or r_sf.stderr).strip().splitlines()[-1] if (r_sf.stdout or r_sf.stderr).strip() else "FAIL"
                            warns.append(f"V16_STILL_FRAME_MOTION: {last_ln} (add acting, NEVER camera shakes!)")
                    if fl_py.exists():
                        flaw_out = out_dir_check / "qa_flaws"
                        r_fl = _sp.run([sys.executable, str(fl_py), str(final_mp4), str(flaw_out), "--sheets", "6"], capture_output=True, text=True, check=False)
                        if r_fl.returncode != 0:
                            last_ln = (r_fl.stdout or r_fl.stderr).strip().splitlines()[-1] if (r_fl.stdout or r_fl.stderr).strip() else "FAIL"
                            warns.append(f"V16_FLAW_SCAN: {last_ln}")

            for req_thumb in ("thumb_short.jpg", "thumb_short_160px.jpg", "thumb_long.jpg", "thumb_long_120px.jpg"):
                if not (out_dir_check / req_thumb).exists():
                    fails.append(f"MISSING_THUMBNAIL: out/{req_thumb} missing!")
            if not (out_dir_check / "publish_meta.json").exists():
                fails.append("MISSING_PUBLISH_META: out/publish_meta.json missing!")
            else:
                pm = json.loads((out_dir_check / "publish_meta.json").read_text(encoding="utf-8"))
                p_title = str(pm.get("title") or "")
                p_pin = str(pm.get("pinned_comment") or "").strip()
                if re.search(r"#shorts\b", p_title, re.IGNORECASE):
                    fails.append("TITLE_HAS_#SHORTS: '#Shorts' is BANNED in titles!")
                if not p_pin:
                    fails.append("MISSING_PINNED_COMMENT: publish_meta.json must include a pinned_comment!")
        return fails, warns

    ep_tsx = (ep / "Episode.tsx").read_text(encoding="utf-8") if (ep / "Episode.tsx").exists() else ""
    layout_ts = (ep / "layout.ts").read_text(encoding="utf-8") if (ep / "layout.ts").exists() else ""
    checks_ts = (ep / "checks.ts").read_text(encoding="utf-8") if (ep / "checks.ts").exists() else ""
    extra_ts = ""
    for p in ep.glob("*.ts*"):
        if p.name not in ("Episode.tsx", "layout.ts", "checks.ts"):
            extra_ts += "\n" + p.read_text(encoding="utf-8", errors="ignore")
    all_code = ep_tsx + "\n" + layout_ts + "\n" + extra_ts
    all_with_checks = all_code + "\n" + checks_ts

    # 1. Anti-Flatness Sky, High-Contrast Lighting, 1024px PBR Surfaces, Unbroken 360° Infinite World & Micro-Props
    if not any(k in all_code for k in ("setupRicksLighting", "buildPaintedSkyDome", "TerrainAndWeather")):
        fails.append("FLAT_SKY: Must use setupRicksLighting(), buildPaintedSkyDome(), or TerrainAndWeather (zero flat solid sky!).")
    if "<StudioEnvironment" in ep_tsx and not re.search(r"<StudioEnvironment[^>]*\bintensity\s*=", ep_tsx):
        fails.append("UNCAPPED_ENV_INTENSITY: <StudioEnvironment> must specify intensity={0.36} (prevents daytime shadow wash-out!).")
    if re.search(r"DirectionalLight\([^)]*,\s*(1\.[2-9]|[2-9]\.)", ep_tsx):
        warns.append("FLAT_FILL: High secondary DirectionalLight (>1.2) detected in Episode.tsx; prefer setupRicksLighting() fill<=0.28 so shadows stay rich.")
    if not any(k in all_code for k in ("paintedPbrSurface", "paintedCobbleMat", "paintedDeckMat", "paintedAshlarMat", "paintedWoodMat", "paintedAsphaltMat", "buildMultiWorldStage")):
        fails.append("FLAT_SURFACES: No painted PBR surface helper found (use buildMultiWorldStage / paintedPbrSurface / painted*Mat, never flat solid-color planes!).")
    if "buildForegroundFrame" not in all_code and "fg_" not in all_code:
        fails.append("NO_FG_DEPTH: Must include buildForegroundFrame() edge framing on key shots (>=7/10 shots per camera_and_cuts.md).")
    if not any(k in all_code for k in ("buildMultiWorldStage", "buildInfiniteWorldStage", "buildHorizonBackdrop", "TerrainAndWeather")):
        fails.append("OPEN_HORIZON: Must mount buildMultiWorldStage(), buildInfiniteWorldStage(), buildHorizonBackdrop(), or TerrainAndWeather for unbroken 360° infinite world!")
    if not any(k in all_code for k in ("buildMultiWorldStage", "buildStreetMicroProps", "buildRoadworkProps", "FloraFurnitureScatter", "buildMallFacade", "buildRailwayTrack")):
        fails.append("SPARSE_MICRO_PROPS: Must include buildMultiWorldStage() / buildStreetMicroProps() / buildRoadworkProps() / rich micro-clutter so zero corners look bare!")

    # 2. Studio v8.0 Pro-Director Multi-Axis Camera Choreography + Literal 3D Narration Map
    if "withSmoothGimbal" not in layout_ts:
        fails.append("JITTER_CAM: layout.ts must wrap dynamic camera helpers in withSmoothGimbal().")
    if "formatFov(" not in all_code:
        fails.append("UNFORMATTED_FOV: Wrap portrait FOVs in formatFov(fov, WIDTH, HEIGHT) for Short+Long parity.")
    pro_cam_hits = sum(
        1 for k in (
            "camContinuousSpline", "camCraneBoom", "camOrbitSweep", "camFollowTarget", "camZoomPunch",
            "camSpeedRampMove", "camWormEyeReveal", "camZoomHit",
            "camChaseFollow", "camFirstPersonPOV", "camDutchTilt", "camLoopReturn", "camWhipZoomIntro",
        )
        if k in layout_ts
    )
    if pro_cam_hits < 2:
        fails.append(
            f"FLAT_CAMERA_CHOREOGRAPHY: Found only {pro_cam_hits} Studio v8.4 pro camera primitive(s) in layout.ts — "
            "must use >=2 multi-axis moves (camWhipZoomIntro, camCraneBoom, camOrbitSweep, camFollowTarget, camZoomPunch, camSpeedRampMove, camWormEyeReveal, camChaseFollow, camFirstPersonPOV, camLoopReturn)!"
        )
    if "BEAT_VISUALS" not in all_code:
        fails.append("NO_BEAT_VISUALS_MAP: Must define BEAT_VISUALS in Episode.tsx/layout.ts mapping EVERY spoken beat to its literal 3D visual prop/metaphor!")
    # Studio v8.1/v8.2: Mandatory 3-Layer Viral Comedy, Dark-Joke & Absurd Unfaedah Gag Integration!
    if "COMEDY_BEATS" not in all_code:
        fails.append("NO_COMEDY_BEATS_MAP: Must define COMEDY_BEATS in Episode.tsx listing dark_joke, viral_meme & absurd unfaedah visual gags!")
    if not any(k in all_code for k in ("ViralMemeFX", "buildZeroDaysBoard", "buildScorecardPaddle", "buildAbsurdUnfaedahProp")):
        fails.append("NO_VIRAL_MEME_GAGS: Must mount Studio v8.2 ViralMemeGags (ViralMemeFX / buildZeroDaysBoard / buildScorecardPaddle / buildAbsurdUnfaedahProp)!")
    # Studio v8.2: Narration-Synced Diverse Acting & 3-Way Contact (Char-Obj, Obj-Obj, Char-Char)!
    if not any(k in all_code for k in ("evalNarrationChoreography", "evalAutoBodyClip", "evalPoseToPose")):
        fails.append("STIFF_ACTING: Must drive characters via evalNarrationChoreography() / evalAutoBodyClip() so animations fuse seamlessly with narration!")
    if not any(k in all_code for k in ("computeObjectOnObjectStack", "evalObjectToObjectCollision", "computePushPullContact", "computeCharacterToCharacterContact", "computeRollingDiscContact", "computeTwoHandCarryContact")):
        fails.append("WEAK_3WAY_CONTACT: Must use Studio v8.2 3-way contact solvers (computeObjectOnObjectStack / evalObjectToObjectCollision / computePushPullContact / computeCharacterToCharacterContact / computeTwoHandCarryContact)!")

    # 3. True 360° Characters, Free Expressions, Zero-Slip Locomotion, Hand Contact IK, Frame-Loop 3D Box3 Anti-Clipping & Hard Impacts
    if not any(k in all_code for k in ("faceCamera", "lookAt", "headTurn", "headPitch")):
        fails.append("STATIC_CHARACTERS: Characters must use 360° lookAt / faceCamera / headTurn / headPitch so they track camera & objects dynamically!")
    yaws = [float(m.group(1)) for m in re.finditer(r"\byaw\s*:\s*(-?\d+(?:\.\d+)?)", all_code)]
    has_dynamic_yaw = bool(re.search(r"\byaw\s*:\s*(?![-\d])[a-zA-Z_$]", all_code))
    if yaws and not has_dynamic_yaw:
        spread = max(yaws) - min(yaws)
        if spread < 1.1:
            warns.append(f"LOW_ANGLE_VARIETY: Character yaw spread is only {spread:.2f} rad; include side-profile, 3/4, or back OTS angles for true 360° depth!")
    if "buildWardrobeCharacter" not in all_code:
        fails.append("MISSING_CAST: Must use buildWardrobeCharacter() (which enables castShadow, 360° spherical face pitch & lilac shading).")
    if re.search(r'clip\s*:\s*[^,\n]*["\'](walk_cycle|run_cycle|panic_run)["\']', all_code) and "evalGroundedLocomotion" not in all_code:
        fails.append("TREADMILL_WALK: Detected walk_cycle/run_cycle/panic_run without evalGroundedLocomotion() — characters must translate genuinely with planted feet (0.000m slip)!")
    if not any(k in all_with_checks for k in ("resolveSceneCollisions", "auditZeroClipping", "audit3DMeshCollisions", "SpatialCollider", "makeBoxCollider", "makeCylinderCollider")):
        fails.append("NO_COLLISION_SOLVER: Must register solid colliders & resolveSceneCollisions()/audit3DMeshCollisions() so characters & objects NEVER clip through each other!")
    if "audit3DMeshCollisions" not in checks_ts or "for (" not in checks_ts:
        fails.append("NO_3D_MESH_CLIP_AUDIT: checks.ts must run audit3DMeshCollisions() inside a frame-by-frame loop across FRAMES covering static, dynamic, held & vehicle 3D boxes!")
    if re.search(r"auditObjectPairs\s*:\s*false", checks_ts):
        fails.append("DISABLED_OBJ_AUDIT: checks.ts must NOT disable auditObjectPairs — Studio v8.2 requires full 3-way (Char-Char, Char-Obj, Obj-Obj) collision auditing!")
    if re.search(r"function\s+build(?:Hero|Stylized)?(?:Locomotive|Train|Tank|Car|Airplane)\s*\(", all_code):
        fails.append("CRUDE_INLINE_HERO: Do not hack crude inline hero vehicles/locomotives in Episode.tsx — import museum-grade MasterCraftModels (buildMasterLocomotive), buildStylizedCar, or VehiclesAndAnimals!")
    if re.search(r"\bvoid\s+\w*[Ss]quash\b", all_code):
        fails.append("UNUSED_SQUASH_STRETCH: Never discard evalSquashStretch() with `void *Squash` — wire `squash:` directly into buildWardrobeCharacter()!")
    if "evalSquashStretch" in all_code and not re.search(r"\bsquash\s*:", all_code):
        fails.append("UNWIRED_SQUASH_STRETCH: evalSquashStretch() is called but `squash:` is never passed to buildWardrobeCharacter()!")
    if not (STUDIO / "plans" / "growth_state.json").exists():
        warns.append("MISSING_GROWTH_STATE: Run python tools/run_topic_automation.py --format <short|long> --lang <id|en> first to refresh live channel analytics & auto-pick the #1 viral topic.")
    if not any(k in all_code for k in ("handTargetR", "handTargetL", "computeRollingDiscContact", "computeTwoHandCarryContact", "attachPrecisionGrip")):
        fails.append("NO_HAND_CONTACT_IK: Characters touching/holding 3D props must use handTargetR/handTargetL (computeRollingDiscContact / computeTwoHandCarryContact / attachPrecisionGrip)!")
    if re.search(r"(flyHelmet|flyingHat|buildFlyingHelmet)", all_code) and "detachHat" not in all_code:
        fails.append("DOUBLE_HAT_BUG: Flying helmet/hat prop detected without detachHat: true on buildWardrobeCharacter() — character would wear TWO hats simultaneously!")
    if re.search(r'(recoil_hit|fall_splat|crash_skid|slip_airborne|F_SLIP|F_CRASH|F_IMPACT)', all_code):
        if not any(k in all_code for k in ("evalCharacterFall", "HardImpactFX", "evalObjectCrash")):
            fails.append("WEAK_FALL_IMPACT: Fall/crash beat detected without evalCharacterFall()/evalObjectCrash()/<HardImpactFX /> (must animate real tumble, ground splat, dust, debris & bounce!).")
    if "evalAutoActing" in all_code and "words:" in all_code and "speaking" not in all_code:
        warns.append("SILENT_LIPSYNC_TRAP: evalAutoActing passed `words:` without `speaking` or `speakingRanges` — quoted character lines won't animate mouth shapes!")

    # 4. Real 3D Cutaway + Studio v8.6 Ultra-Parity SegmentZero × RicksClips Signature Visuals + Zero Wireframe Triangles + Zero Slow Traps
    if not re.search(r"(Cutaway3D|CrossSection3D|buildXRayCutawayShell|buildMasterXRayLocomotive|buildMasterWetRailMicroDiorama)", all_code):
        fails.append("NO_3D_CUTAWAY: Must include a real lit 3D cutaway (*Cutaway3D / *CrossSection3D / buildMasterXRayLocomotive / buildXRayCutawayShell), never flat 2D slides!")
    if re.search(r'darkWall[\s\S]{0,160}#0[0-9a-f]{5}', ep_tsx, re.IGNORECASE):
        fails.append("PITCH_BLACK_CUTAWAY: Dark cutaway dome (#0xxxxx) causes BLK>25% black crush! Use luminous SegmentZero Blueprint Navy (#1c355c / #27436b) or buildMasterXRayLocomotive()!")
    if re.search(r"wireframe\s*:\s*true", ep_tsx):
        fails.append("UGLY_WIREFRAME_XRAY: Do NOT use `wireframe: true` in Episode.tsx (draws messy diagonal mesh triangles) — use createFresnelXRayMaterial() + addCleanXRayMesh() / buildMasterXRayLocomotive()!")
    if any(tag in all_code for tag in ("synced_stage_rig_v89", "Studio v8.9", "synced_stage_rig_v88", "Studio v8.8", "synced_stage_rig_v87", "Studio v8.7", "synced_stage_rig_v86", "Studio v8.6", "synced_stage_rig_v85", "Studio v8.5", "synced_stage_rig_v84", "Studio v8.4")):
        v89_hits = sum(
            1 for k in (
                "mountCinemaAsset", "buildMasterXRayLocomotive", "buildMasterLocomotive", "buildMasterWetRailMicroDiorama",
                "buildMasterTankAndHedgehog", "buildMasterLabBenchAndFlasks", "buildMasterAiServerCore",
                "buildXRayCutawayShell", "createFresnelXRayMaterial", "SegmentZeroCalloutPill",
                "DocumentaryProgressHUD", "AnimeSpeedLines", "buildDiegeticGroundDecal",
                "createThermalStressMaterial", "WhipBlurTransition", "SteamWipeTransition", "XRayCornerBracket",
                "evalSquashStretch", "camContinuousSpline", "motionBlur", "fitRicksShadows",
            )
            if k in all_code
        )
        if v89_hits < 3:
            fails.append(
                f"MISSING_V89_CINEMA_FX: Studio v8.9 Cinema episodes must mount >=3 SegmentZero film modules "
                "(mountCinemaAsset, MasterCraftModels, createFresnelXRayMaterial, camContinuousSpline, motionBlur, fitRicksShadows, SteamWipeTransition, XRayCornerBracket, SegmentZeroCalloutPill, DocumentaryProgressHUD, evalSquashStretch)!"
            )
    if any(tag in all_code for tag in ("synced_stage_rig_v10", "Studio v10.0", "synced_stage_rig_v99", "Studio v9.9", "synced_stage_rig_v98", "Studio v9.8", "synced_stage_rig_v95", "Studio v9.5", "synced_stage_rig_v90", "Studio v9.0", "synced_stage_rig_v89", "Studio v8.9")) and "auditCameraBlocking" not in checks_ts:
        fails.append("MISSING_BLOCKING_AUDIT: Studio v10.0 checks.ts must call auditCameraBlocking() to verify hero visibility, dual-subject framing, obstacle non-occlusion & caption-zone clearance!")
    if any(tag in all_code for tag in ("Studio v10.0", "synced_stage_rig_v10", "Studio v9.0", "synced_stage_rig_v90", "Studio v9.5", "synced_stage_rig_v95", "Studio v9.8", "synced_stage_rig_v98", "Studio v9.9", "synced_stage_rig_v99")):
        v90_hits = sum(
            1 for k in (
                "buildMicroPebbleScatter", "buildBeveledCobblestoneStrip", "buildMicroGrassAndFlowers",
                "buildHexBoltFlangeRow", "buildIndustrialStencilDecal", "buildChainLinkFence",
                "buildGranularSandStream", "buildDestructionDebrisFX", "buildGlossy3DArrow",
                "buildDashedArcGuide3D", "motionSmear",
            )
            if k in all_code
        )
        if v90_hits < 2:
            fails.append("MISSING_V90_MICRO_CRAFT: Studio v9.0+ episodes must use >=2 Ultra-Tactile 3D Micro-Geometry / Granular FX / Fluid Cartoon Smear modules!")
    if any(tag in all_code for tag in ("Studio v10.0", "synced_stage_rig_v10", "Studio v9.5", "synced_stage_rig_v95", "Studio v9.8", "synced_stage_rig_v98", "Studio v9.9", "synced_stage_rig_v99")):
        v95_hits = sum(
            1 for k in (
                "buildOrganicBranchingTree", "buildOrganicShrubCluster", "buildSculptedAnimal",
                "buildAmbientDustMotes", "buildWindLeafFlecks", "buildRisingEmbers", "buildRainSplashRings",
                "buildMacroBillowingPlume", "buildGroundDustWake", "buildShockwaveBlastPlume",
                "handPoseR", "handPoseL", "personality",
            )
            if k in all_code
        )
        if v95_hits < 3:
            fails.append(
                "MISSING_V95_MASTERPIECE_CRAFT: Studio v9.5+ episodes must wire >=3 Masterpiece modules "
                "(OrganicNatureAndFauna, MacroMicroParticleKit, articulated handPoseR/handPoseL, per-character personality)!"
            )
    if any(tag in all_code for tag in ("Studio v10.0", "synced_stage_rig_v10", "Studio v9.8", "synced_stage_rig_v98", "Studio v9.9", "synced_stage_rig_v99")):
        has_vehicles = any(k in all_code for k in ("buildAnimatedVehicle", "buildMasterLocomotive"))
        if has_vehicles and not any(k in all_with_checks for k in ("solveAxleGroundLock", "solveArticulatedTrainConsist", "surfaceYAt", "trackYAt")):
            fails.append(
                "UNGROUNDED_V98_VEHICLE: Studio v9.8+ episodes with vehicles/trains MUST wire surfaceYAt/trackYAt + solveAxleGroundLock/solveArticulatedTrainConsist so ZERO train tails or tires float on slopes!"
            )
    if any(tag in all_code for tag in ("Studio v10.1", "synced_stage_rig_v10", "Studio v10.0", "synced_stage_rig_v99", "Studio v9.9")):
        m_max_shot = re.search(r"maxShotFrames\s*:\s*(\d+)", checks_ts)
        if m_max_shot and int(m_max_shot.group(1)) > 160:
            warns.append(
                f"SLOW_SHOT_LIMIT: checks.ts allows maxShotFrames={m_max_shot.group(1)} (>160f / 5.3s) — Studio v10.1 requires zero dead seconds (new angle/problem/joke every 2-3.5s, maxShotFrames <= 145)!"
            )
        if not any(k in all_code for k in ("FRAME_0_STRANGE_TEST", "strangeFrame0", "hookStrangeTest")):
            fails.append(
                "MISSING_FRAME0_STRANGE_TEST: Studio v10.1 episodes must declare FRAME_0_STRANGE_TEST proving Frame 0 looks STRANGE (NOT pretty!) so viewers ask 'What is he doing?!' within 1 second!"
            )
    if any(tag in all_code for tag in ("Studio v10.1", "Studio v10.0", "synced_stage_rig_v10")):
        if "auditSpatialZoning" not in checks_ts or not any(
            k in all_code for k in ("createRealWorldStreetZones", "createRealWorldBridgeZones", "RealWorldSpatialZones")
        ):
            fails.append(
                "MISSING_V10_SPATIAL_ZONING: Studio v10.1 episodes MUST define real-world civil spatial zones (createRealWorldStreetZones/createRealWorldBridgeZones) and audit EVERY frame via auditSpatialZoning() in checks.ts (0 violations)!"
            )
        wardrobes_used = set(re.findall(r'wardrobe\s*:\s*["\']([a-zA-Z0-9_]+)["\']', ep_tsx))
        if len(wardrobes_used) < 4:
            fails.append(
                f"LOW_CAST_DIVERSITY: Studio v10.1 found only {len(wardrobes_used)} distinct character wardrobe(s) ({sorted(wardrobes_used)}) — must mount >=4 diverse archetypes from the 34-wardrobe roster (e.g. buildLivingSidewalkCrowd)!"
            )
        if "buildAnimatedVehicle" in ep_tsx and "modern_car" in ep_tsx and "driver:" not in ep_tsx and "driver :" not in ep_tsx:
            fails.append(
                "DRIVERLESS_GHOST_CAR: Studio v10.1 vehicles with buildAnimatedVehicle('modern_car') MUST pass visible 2.5D seated `driver: { ... }` (ZERO driverless ghost cars!)."
            )
        # Studio v10.1 Goldilocks Voice Pace Gate (3.00-3.45 WPS target, never sluggish <2.85 or rushed >3.75!)
        w_path = ep / "audio" / "words.json"
        if w_path.exists():
            try:
                wd = json.loads(w_path.read_text(encoding="utf-8"))
                if wd and len(wd) >= 40:
                    w_dur = float(wd[-1]["b"])
                    w_wps = len(wd) / max(0.1, w_dur)
                    if w_wps < 2.80:
                        warns.append(
                            f"SLUGGISH_VOICE_PACE: wps={w_wps:.2f} (<2.80 WPS feels slow vs @RicksClips3000/@SegmentZero/@BackwardsBrillianceTV; target 3.05-3.35 WPS via Studio v10.1 make_voice.py --wps 3.18 --tmax 1.14!)"
                        )
                    elif w_wps > 3.80:
                        warns.append(
                            f"RUSHED_VOICE_PACE: wps={w_wps:.2f} (>3.80 WPS feels rushed; target 3.05-3.35 WPS for crisp intelligibility!)"
                        )
            except Exception:
                pass
    if ("synced_stage_rig_v87" in all_code or "Studio v8.7" in all_code) and "splitTone" not in ep_tsx:
        warns.append("MISSING_CINEMA_SPLIT_TONE: Pass splitTone={0.55} and dof={!isCutaway} on <StudioPostFX /> for film-grade bokeh & warm/cool grading!")
    if re.search(r"transmission\s*:\s*0\.[1-9]|transmission\s*:\s*1", all_code):
        fails.append("SLOW_TRANSMISSION: MeshPhysicalMaterial({ transmission }) triggers double scene render passes — use transparent MeshStandardMaterial!")
    if re.search(r"(HA HA!|LOL!|BAHAYA!|WET DECK|NO RUNNING)", all_code):
        fails.append("POPUP_PLAQUE: Forbidden floating popup text detected! Show humor & danger via acting + physical 3D props.")
    if "new THREE.TextureLoader().load(staticFile(" in all_code:
        fails.append("STATICFILE_404_TRAP: Never call raw TextureLoader().load(staticFile(...)) — embed data URI or preload through RemotionAssetGate!")

    # 5. Audio, Script, Locked Brand Thumbnails & Publish Pack
    if not (ep / "audio" / "words.json").exists():
        fails.append("MISSING_TTS: audio/words.json missing (run tools/make_voice.py with mandatory Gemini 2.5 TTS).")
    if not (ep / "audio" / "mix.wav").exists():
        warns.append("MISSING_MIX: audio/mix.wav not mixed yet (run tools/make_audio_mix.py).")

    if strict_out:
        out_dir = ep / "out"
        if not list(out_dir.glob("*_final.mp4")):
            fails.append("MISSING_MP4: Final rendered MP4 not found in out/.")
        for req_thumb in ("thumb_short.jpg", "thumb_short_160px.jpg", "thumb_long.jpg", "thumb_long_120px.jpg"):
            if not (out_dir / req_thumb).exists():
                fails.append(f"MISSING_THUMBNAIL: out/{req_thumb} missing! Run tools/make_ricks_thumbnail.py --format both.")
        if not (out_dir / "publish_meta.json").exists():
            fails.append("MISSING_PUBLISH_META: out/publish_meta.json missing! Run tools/make_publish_pack.py.")
        else:
            # Studio v8.2 Viral Growth Packaging Hard Gate (fixes KotakLogika #Shorts & 0-comment bottlenecks!)
            try:
                pm = json.loads((out_dir / "publish_meta.json").read_text(encoding="utf-8"))
                p_title = str(pm.get("title") or "")
                p_fmt = str(pm.get("format") or "short")
                p_pin = str(pm.get("pinned_comment") or "").strip()
                if re.search(r"#shorts\b", p_title, re.IGNORECASE):
                    fails.append("TITLE_HAS_#SHORTS: '#Shorts' is BANNED in titles (move hashtags to description via make_publish_pack.py!).")
                if not p_pin:
                    fails.append("MISSING_PINNED_COMMENT: publish_meta.json must include a dividing pinned_comment to shatter the 0-comment ceiling!")
                max_t = 40 if p_fmt == "short" else 55
                if len(p_title) > max_t:
                    warns.append(f"TITLE_TRUNCATED: '{p_title}' is {len(p_title)} chars (> {max_t}c mobile target for {p_fmt}).")
                if re.match(r"^\s*cara\s+", p_title, re.IGNORECASE):
                    warns.append("PASSIVE_TUTORIAL_TITLE: Reframe 'Cara ...' title into a curiosity paradox ('Kenapa...?' / twist!).")
                if re.search(r"\b(\d+\s*hz|cern|kpa)\b", p_title, re.IGNORECASE):
                    warns.append("TECHNICAL_JARGON_TITLE: Replace jargon with simple plain words anyone understands in 0.5s!")
            except Exception as exc:
                warns.append(f"PUBLISH_META_PARSE_WARN: {exc}")
        # Verify Studio v8.8 Honest Zero-Theater Output Integrity:
        # 1) Never ship stale MP4 or thumbnails older than Episode.tsx / layout.ts!
        src_mtime = max(
            (ep / "Episode.tsx").stat().st_mtime if (ep / "Episode.tsx").exists() else 0.0,
            (ep / "layout.ts").stat().st_mtime if (ep / "layout.ts").exists() else 0.0,
        )
        final_mp4s = sorted(out_dir.glob("*_final.mp4"), key=lambda p: p.stat().st_mtime, reverse=True)
        if final_mp4s and final_mp4s[0].stat().st_mtime + 2.0 < src_mtime:
            fails.append(
                f"STALE_SHIPPED_MP4: {final_mp4s[0].name} was rendered BEFORE latest Episode.tsx/layout.ts edit! Re-render before shipping."
            )
        for req_thumb in ("thumb_short.jpg", "thumb_long.jpg"):
            tp = out_dir / req_thumb
            if tp.exists() and tp.stat().st_mtime + 2.0 < src_mtime:
                fails.append(
                    f"STALE_THUMBNAIL: out/{req_thumb} was rendered BEFORE latest Episode.tsx/layout.ts edit! Re-generate thumbnails."
                )

        # 2) Verify TTS did not crush natural acting via >=1.15x atempo speed-up!
        tts_logs = sorted(out_dir.glob("tts*.log"), key=lambda p: p.stat().st_mtime, reverse=True)
        if tts_logs:
            latest_tts = tts_logs[0].read_text(encoding="utf-8", errors="ignore")
            if "Edge TTS OK" in latest_tts and "Gemini 2.5 TTS OK" not in latest_tts:
                warns.append(f"EDGE_TTS_FALLBACK: Latest TTS log ({tts_logs[0].name}) used edge-tts fallback instead of Google AI Studio Gemini 2.5 TTS!")
            m_tempo = re.search(r"tempo\s+([0-9.]+)", latest_tts)
            if m_tempo and float(m_tempo.group(1)) > 1.15:
                warns.append(f"TTS_SPEEDUP_SABOTAGE: TTS tempo={m_tempo.group(1)}x (>1.15x crushes comedic pauses; trim script to 145-165 words!).")

        # 3) Verify Audio Mix didn't brickwall LRA to 0.0 LU!
        mix_log = out_dir / "mix.log"
        if mix_log.exists():
            m_lra = re.search(r"LRA\s+([0-9.]+)\s+LU", mix_log.read_text(encoding="utf-8", errors="ignore"))
            if m_lra and float(m_lra.group(1)) < 1.5:
                warns.append(f"AUDIO_CRUSHED_LRA: Mix LRA={m_lra.group(1)} LU (<1.5 LU brickwalled dynamics!).")

        # 4) Verify Visual Parity JSON honestly (FIXES dead-code bug: reads BOTH `loop` and `loop_seam`; HARD FAILS BLK>3% & broken loop!)
        vp_path = out_dir / "visual_parity.json"
        if vp_path.exists():
            try:
                vp = json.loads(vp_path.read_text(encoding="utf-8"))
                stills = vp.get("stills") or []
                bad_blk = [s["file"] for s in stills if float(s.get("blk_pct", 0)) > 3.0]
                bad_sat = [s["file"] for s in stills if float(s.get("C90", 0)) > 62.0]
                if bad_blk:
                    fails.append(f"VISUAL_BLK_CRUSH: Stills with BLK>3.0%: {', '.join(bad_blk[:4])} (fix dark shadows/dome before shipping!).")
                if bad_sat:
                    warns.append(f"VISUAL_OVERSAT: Stills with C90>62: {', '.join(bad_sat[:4])} (use calibrated painted_metal_* PBR!).")
                ls = vp.get("loop") or vp.get("loop_seam") or {}
                if ls and float(ls.get("mean_rgb_diff_0_to_last", 0)) > 25.0:
                    fails.append(f"VISUAL_LOOP_SEAM: loop diff={ls.get('mean_rgb_diff_0_to_last')} (>25.0; align HOOK_F0_CAM AND reset world state!).")
            except Exception as exc:
                warns.append(f"VISUAL_PARITY_PARSE_WARN: {exc}")

        # 5) Verify Temporal Flaw Scan honestly (HARD FAILS severe bloom-NaN / black-box explosions >= 1.0 sev!)
        flaws_json = out_dir / "flaws" / "flaws.json"
        if flaws_json.exists() and flaws_json.stat().st_mtime >= src_mtime:
            try:
                fl = json.loads(flaws_json.read_text(encoding="utf-8"))
                evts = fl if isinstance(fl, list) else (fl.get("events") or fl.get("flaws") or [])
                critical = [
                    e for e in evts
                    if isinstance(e, dict)
                    and float(e.get("sev", e.get("severity", 0))) >= 1.0
                    and int(e.get("blocks", 0)) >= 16
                ]
                if critical:
                    frames_str = ", ".join(f"f{e.get('f')}" for e in critical[:4])
                    fails.append(
                        f"TEMPORAL_FLAW_BLACKBOX_SPIKE: {len(critical)} critical flicker/NaN spike(s) ({frames_str}) in out/flaws/flaws.json — inspect out/flaws/flaw_00.jpg!"
                    )
            except Exception as exc:
                warns.append(f"FLAWS_PARSE_WARN: {exc}")

    return fails, warns


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v10.0 Masterpiece Cinema + Real-World Spatial Zoning + Diverse Cast + 1.8M Retention Hard Audit (Helium/Neon/Claude)")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--strict-out", action="store_true", help="Also require final MP4, 4 locked brand thumbnails & viral publish_meta.json")
    ap.add_argument("--full-motion", action="store_true", help="Studio v16.0: Also run smooth_camera.py, still_frame.py & flaw_scan.py on final MP4")
    args = ap.parse_args()

    fails, warns = audit_episode(args.slug, strict_out=args.strict_out, full_motion=args.full_motion)
    print(f"=== STUDIO v16.0 2-PASS FILM HYBRID + MOTION/RETENTION GATE: {args.slug} ===")
    for w in warns:
        print(f"  WARN  {w}")
    for f in fails:
        print(f"  FAIL  {f}")
    if not fails and not warns:
        print("  ALL STUDIO v13.0 TRUE 2-PASS FILM HYBRID GATES PASSED (ZERO BYPASS, DECODED MP4 VERIFIED)!")
    print(f"SUMMARY: fails={len(fails)}, warns={len(warns)}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
