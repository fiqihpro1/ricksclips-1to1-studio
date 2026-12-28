// Studio v7.8 Showcase — Living Physics, Free Natural Expressions, Zero-Slip Locomotion, Zero-Clipping & Hard Impacts!
// Episode: pintu_putar_mall ("Kenapa Pintu Mall Dibikin Muter Bukan Geser?")
// Proves ALL 4 major Studio v7.8 upgrades visually & mathematically:
// 1. Free Natural Expressions: `naturalLife: true`, `happy_eyes` (^ ^), `eye_roll`, `glow_rage`, `unhinged`,
//    `dazed_floor` (comic dirt `scuff` on face!), and true 9-shape syllable Fenrir lip-sync (`speakingRanges`)!
// 2. TRUE Planted-Foot World Locomotion: `evalGroundedLocomotion` translates characters across the plaza & sprints
//    into the glass door with 0.000m foot slip — ZERO treadmill walking-in-place!
// 3. ZERO-CLIPPING 3D Collisions: `buildMallPlazaAndColliders` + `resolveSceneCollisions` lets two pedestrians pass
//    tightly (~0.16m gap) & curve smoothly around bollards/walls with 0.000m interpenetration (audited in checks.ts)!
// 4. REAL Hard-Impact & Fall Physics: `evalObjectCrash` (crooked cracked glass door persisting across shots!) +
//    `evalCharacterFall` (anticipation -> tumble -> ground pancake squash -> bounce/skid -> `fall_splat` -> `get_up_dazed`) +
//    `evalBallisticProp` (bouncing/rolling shopping bag) + `<HardImpactFX />` (2f flash, volumetric dust, skid marks, shards)!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getGameTexture, GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  attachPrecisionGrip, buildForegroundFrame, buildHorizonBackdrop, buildMallPlazaAndColliders,
  buildRevolvingDoor, buildShoppingBagProp, buildStationDesk, buildWardrobeCharacter, ComicGagFX,
  D_SCALE, evalAutoActing, evalBallisticProp, evalCharacterFall, evalCharacterSiteLight,
  evalGroundedLocomotion, evalObjectCrash, evalPoseToPose, formatFov, HardImpactFX, m2D,
  makeCylinderCollider, paintedPbrSurface, resolveSceneCollisions, RevolvingDoorCutaway3D, setupRicksLighting,
  wrapWithFeetPivot, type ComicGagSpec, type HardImpactEvent, type RicksSkyPreset,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import {
  F_CRASH_SHOT_0, F_CUTAWAY_0, F_GET_UP, F_GLASS_SLAM, F_MOCKER_SPEAK_0, F_MOCKER_SPEAK_1,
  F_OTS_0, F_PAYOFF_0, F_POSTER_0, F_POV_0, F_SPRINT_0, F_THERMO_SURGE, FPS, FRAMES, HEIGHT,
  SHOTS, WIDTH, WORDS, type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Pintu Mall Dibikin Muter Bukan Geser",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Diegetic steel easel mounting Nano Banana "AIRLOCK TEST • 1888" poster preloaded via RemotionAssetGate! */
function buildAirlockPosterStand(pos: [number, number, number], rotY = 0, scale = 0.85): THREE.Group {
  const tex = getGameTexture("airlock_poster");
  const g = new THREE.Group();
  g.name = "airlock_poster_stand";
  g.position.set(...pos);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const frameMesh = new THREE.Mesh(bevelBox(1.88, 1.44, 0.08, 0.025), steel);
  frameMesh.position.set(0, 1.52, -0.05);
  frameMesh.castShadow = true;
  const pMat = new THREE.MeshBasicMaterial({
    color: tex ? "#ffffff" : "#f4e8cd",
    map: tex ?? undefined,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.3), pMat);
  plane.position.set(0, 1.52, 0.015);
  const postGeo = new THREE.CylinderGeometry(0.038, 0.044, 1.54, 8);
  const pL = new THREE.Mesh(postGeo, steel);
  pL.position.set(-0.74, 0.77, -0.06);
  pL.castShadow = true;
  const pR = new THREE.Mesh(postGeo, steel);
  pR.position.set(0.74, 0.77, -0.06);
  pR.castShadow = true;
  g.add(frameMesh, plane, pL, pR);
  return g;
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.mode;
  const isCutaway = mode === "airlock_cutaway";
  const isDusk = mode === "airlock_cutaway" || mode === "rotor_pov";
  const skyPreset: RicksSkyPreset = isDusk
    ? "dusk_dramatic"
    : mode === "ots_mocker" || mode === "sprint_glass_crash"
      ? "golden_hour"
      : "vivid_day";

  // 1. Calibrated Studio v7.8 lighting + painted cumulus sky dome + 2048px shadows!
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: skyPreset, fogDensity: mode === "rotor_pov" ? 0.0028 : undefined }),
    [scene, gl, skyPreset, mode]
  );

  // 2. Apply smooth-gimbal camera BEFORE computing worldToLocal(cam.position) for 360° character projection!
  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // 3. Build 3D Mall Plaza, zero-slip walking cast, zero-clipping collision resolution & hard-impact crash physics!
  useLayoutEffect(() => {
    if (isCutaway) {
      const bg = new THREE.Group();
      bg.add(buildHorizonBackdrop({ night: true, radius: 52 }));
      scene.add(bg);
      invalidate();
      return () => {
        scene.remove(bg);
        bg.traverse((o) => {
          if (o.userData?.sharedAsset) return;
          const m = o as THREE.Mesh;
          if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
        });
      };
    }

    const root = new THREE.Group();
    root.name = `stage_${mode}_f${globalF}`;
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);

    const disposedChars: THREE.Group[] = [];
    const moodCfg = MOODS[isDusk ? "industrial_dusk" : skyPreset === "golden_hour" ? "golden_hour" : "day_street"];
    const makeEnv = (lampsD: Array<{ pos: [number, number, number]; color: string; radius: number; intensity: number }> = []): Env => {
      root.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      return {
        cam: [camD.x, camD.y, camD.z],
        light: moodCfg.keyDir,
        ...moodCfg.character,
        site: evalCharacterSiteLight({
          isDarkOut: isDusk,
          isLightning: false,
          frame: globalF,
          lampsD,
        }),
      };
    };

    // Persistent door crash state: once the mocker slams the glass door at f402, it STAYS cracked & crooked!
    const doorCrash = globalF >= F_GLASS_SLAM ? evalObjectCrash(globalF, F_GLASS_SLAM) : undefined;
    const mall = buildMallPlazaAndColliders(globalF, { doorCrash, night: isDusk });
    root.add(buildHorizonBackdrop({ night: isDusk, radius: 56 }), mall.group);
    const obstacles = mall.colliders;

    // --- SHOT 1: TRUE PLANTED-FOOT WORLD LOCOMOTION + TIGHT ZERO-CLIPPING PASSING ON SUNNY MALL PLAZA! ---
    if (mode === "plaza_passing") {
      const fgPillar = buildForegroundFrame("station_pillar", [2.65, 0, 2.25]);
      root.add(fgPillar);
      const env = makeEnv();

      // Engineer walks left->right across plaza with planted feet (0.000m slip!)
      const engLoc = evalGroundedLocomotion({
        from: [-1.45, 0.88],
        to: [0.95, 0.82],
        f0: 0,
        f1: F_POSTER_0,
        frame: globalF,
        mode: "walk",
        obstacles,
      });
      // Cocky visitor walks right->left right behind engineer — passing closely (~0.18m gap) with ZERO clipping!
      const visLoc = evalGroundedLocomotion({
        from: [1.55, 0.05],
        to: [-0.85, 0.12],
        f0: 0,
        f1: F_POSTER_0,
        frame: globalF,
        mode: "walk",
        obstacles,
      });
      const resolved = resolveSceneCollisions(
        [
          { id: "eng", x: engLoc.x, z: engLoc.z, vel: [1, 0] },
          { id: "vis", x: visLoc.x, z: visLoc.z, vel: [-1, 0] },
        ],
        obstacles,
        { minObstacleGap: 0.05, minActorGap: 0.14 }
      );

      const engAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 1,
        beats: [{ f0: 0, mood: "happy_eyes" }, { f0: 18, mood: "smug" }],
      });
      const eng = buildWardrobeCharacter({
        wardrobe: "hvac_engineer",
        x: resolved[0].x,
        y: 0,
        z: resolved[0].z,
        yaw: engLoc.yaw,
        faceCamera: 0.72,
        locomotion: { ...engLoc, x: resolved[0].x, z: resolved[0].z },
        clip: "walk_cycle",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: engAct.face,
        headTilt: engAct.headTilt,
      });

      const visAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        beats: [{ f0: 0, mood: "skeptical" }, { f0: 16, mood: "eye_roll" }],
      });
      const vis = buildWardrobeCharacter({
        wardrobe: "mall_visitor",
        x: resolved[1].x,
        y: 0,
        z: resolved[1].z,
        yaw: visLoc.yaw,
        lookAt: [0, 1.4, -3.2], // Eyeing the revolving door skeptically while striding past!
        locomotion: { ...visLoc, x: resolved[1].x, z: resolved[1].z },
        clip: "walk_cycle",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: { ...visAct.face, glasses: "sunset" },
        headTilt: visAct.headTilt,
      });

      // Security guard seated cleanly on plaza bench (`sit_chair`, locked collider-safe position!)
      const secAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 2, beats: [{ f0: 0, mood: "neutral" }] });
      const sec = buildWardrobeCharacter({
        wardrobe: "mall_security",
        x: -2.68,
        y: 0,
        z: -1.24,
        yaw: 0.42,
        lookAt: [resolved[1].x, 1.25, resolved[1].z],
        clip: "sit_chair",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: secAct.face,
      });
      chars.add(eng.group, vis.group, sec.group);
      disposedChars.push(eng.group, vis.group, sec.group);
    }

    // --- SHOT 2: MACRO NANO BANANA "AIRLOCK TEST • 1888" POSTER + LEANING HVAC ENGINEER ---
    else if (mode === "macro_poster") {
      const desk = buildStationDesk();
      desk.position.set(0.52, 0, 0.16);
      const poster = buildAirlockPosterStand([-0.54, 0, -0.26], 0.12, 0.84);
      const fgPillar = buildForegroundFrame("station_pillar", [2.15, 0, 1.65]);
      root.add(desk, poster, fgPillar);
      const env = makeEnv();

      const engAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 1,
        beats: [{ f0: F_POSTER_0, mood: "explain" }, { f0: F_POSTER_0 + 42, mood: "happy_eyes" }],
      });
      const eng = buildWardrobeCharacter({
        wardrobe: "hvac_engineer",
        x: 0.56,
        y: 0,
        z: -0.58, // Cleanly behind desk edge (0.000m clipping!)
        yaw: -0.26,
        lookAt: globalF < F_POSTER_0 + 46 ? [-0.54, 1.48, -0.22] : [cam.position.x, cam.position.y, cam.position.z],
        clip: "lean_table",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: engAct.face,
        headTilt: engAct.headTilt,
      });
      chars.add(eng.group);
      disposedChars.push(eng.group);
    }

    // --- SHOT 3: TRUE BACK-VIEW OTS (ZERO GHOST FACE!) + REAL FENRIR 9-SHAPE LIP-SYNC + FREE EXPRESSIONS ---
    else if (mode === "ots_mocker") {
      const fgPost = buildForegroundFrame("signal_post", [2.45, 0, 1.45], -0.35);
      root.add(fgPost);
      const env = makeEnv();
      const isSpeaking = globalF >= F_MOCKER_SPEAK_0 && globalF <= F_MOCKER_SPEAK_1;

      const resolved = resolveSceneCollisions(
        [
          { id: "eng", x: -1.08, z: 0.88, locked: true },
          { id: "vis", x: 0.42, z: -0.82 },
        ],
        obstacles
      );

      // Foreground left: Engineer in TRUE back-view OTS (`yaw: 2.75, faceCamera: false` -> zero ghost face!)
      const eng = buildWardrobeCharacter({
        wardrobe: "hvac_engineer",
        x: resolved[0].x,
        y: 0,
        z: resolved[0].z,
        yaw: 2.75,
        faceCamera: false,
        clip: isSpeaking ? "chat_listen" : "arms_crossed_smug",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: { eyes: "deadpan", mouth: "line" },
      });

      // Midground right: Mocking visitor with FREE natural expressions + REAL syllable lip-sync!
      const visAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        words: WORDS,
        speakingRanges: [[F_MOCKER_SPEAK_0, F_MOCKER_SPEAK_1]],
        beats: [
          { f0: F_OTS_0, mood: "skeptical" },
          { f0: F_MOCKER_SPEAK_0, mood: "eye_roll" },
          { f0: F_MOCKER_SPEAK_0 + 28, mood: "laugh" },
          { f0: F_MOCKER_SPEAK_0 + 52, mood: "glow_rage" },
        ],
      });
      const visStep = evalPoseToPose(globalF, [
        { f: F_OTS_0, lean: [0.02, 0.04] },
        { f: F_MOCKER_SPEAK_0, lean: [-0.08, 0.14], snapF: 3 },
        { f: F_MOCKER_SPEAK_0 + 48, lean: [0.1, 0.18], snapF: 3 },
      ]);
      const vis = buildWardrobeCharacter({
        wardrobe: "mall_visitor",
        x: resolved[1].x,
        y: 0,
        z: resolved[1].z,
        yaw: -0.45,
        lookAt: [resolved[0].x, 1.28, resolved[0].z],
        clip: isSpeaking ? "chat_speak" : "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: { ...visAct.face, glasses: globalF < F_MOCKER_SPEAK_0 + 50 ? "sunset" : undefined },
        headTilt: visAct.headTilt,
        lean: visStep.lean,
        headPop: visAct.headScale,
      });
      attachPrecisionGrip(vis.group, "phone", { hand: "L", frame: globalF, vfxActive: false });
      chars.add(eng.group, vis.group);
      disposedChars.push(eng.group, vis.group);
    }

    // --- SHOT 4: REAL PLANTED-FOOT SPRINT -> HARD GLASS DOOR SLAM -> BALLISTIC FALL + DUST + FLYING BAG! ---
    else if (mode === "sprint_glass_crash") {
      const env = makeEnv();

      // Register standing security guard as a live obstacle so sprinting visitor curves cleanly past him (0.000m clip!)
      const sprintObstacles = [...obstacles, makeCylinderCollider("sec_guard", 1.55, -0.18, 0.36)];
      // Before slam: visitor genuinely SPRINTS across 3.4m toward right glass door (`x=3.55, z=-2.55`) with planted feet!
      const sprintLoc = evalGroundedLocomotion({
        from: [0.65, -0.42],
        to: [3.48, -2.55],
        via: [2.25, -1.55],
        f0: F_SPRINT_0,
        f1: F_GLASS_SLAM,
        frame: globalF,
        mode: "run",
        ease: "sprint_burst",
        obstacles: sprintObstacles,
      });
      // At f402 ("braak!"): REAL multi-phase collision knockback & floor splat!
      const fall = evalCharacterFall({
        origin: [3.48, -2.55],
        floorY: 0,
        dir: [-0.42, 0.91],
        triggerF: F_GLASS_SLAM,
        frame: globalF,
        kind: "wall_slam",
        travelM: 1.48,
        peakHeightM: 0.58,
      });

      const isPreSprint = globalF < F_SPRINT_0;
      const isFalling = globalF >= F_GLASS_SLAM - 3;
      const visX = isFalling ? fall.x : isPreSprint ? 0.65 : sprintLoc.x;
      const visY = isFalling ? fall.y : 0;
      const visZ = isFalling ? fall.z : isPreSprint ? -0.35 : sprintLoc.z;
      const visYaw = isFalling ? -0.38 : isPreSprint ? 0.85 : sprintLoc.yaw;

      const visAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        beats: [
          { f0: F_CRASH_SHOT_0, mood: "smug" },
          { f0: F_SPRINT_0, mood: "glow_focus" },
          { f0: F_GLASS_SLAM, mood: "dazed_floor" },
        ],
      });
      const vis = buildWardrobeCharacter({
        wardrobe: "mall_visitor",
        x: visX,
        y: visY,
        z: visZ,
        yaw: visYaw,
        faceCamera: isFalling ? 0.72 : 0.45,
        locomotion: !isPreSprint && !isFalling ? sprintLoc : undefined,
        clip: isFalling ? fall.clip : isPreSprint ? "point_explain" : "run_cycle",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: isFalling ? { ...visAct.face, ...fall.faceOverrides } : visAct.face,
        squash: isFalling ? fall.squash : undefined,
        headTilt: visAct.headTilt,
      });

      // Flying ballistic shopping bag knocked loose right at glass slam (`f402`), bouncing & rolling across plaza!
      if (globalF >= F_GLASS_SLAM) {
        const bagP = evalBallisticProp({
          startPos: [3.48, 0.95, -2.55],
          vel: [-1.85, 3.6, 1.45],
          floorY: 0,
          triggerF: F_GLASS_SLAM,
          frame: globalF,
          propRadius: 0.16,
        });
        const bag = buildShoppingBagProp("#ef4444");
        bag.position.set(bagP.x, bagP.y, bagP.z);
        bag.rotation.set(bagP.rx, bagP.ry, bagP.rz);
        root.add(bag);
      }

      // Security guard watching safely clear (`x=1.55, z=-0.18`) -> +3f chain-reaction `unhinged` shock!
      const secAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 2,
        reactionLagF: 3,
        beats: [
          { f0: F_CRASH_SHOT_0, mood: "thinking" },
          { f0: F_SPRINT_0 + 18, mood: "shock" },
          { f0: F_GLASS_SLAM, mood: "unhinged" },
        ],
      });
      const sec = buildWardrobeCharacter({
        wardrobe: "mall_security",
        x: 1.55,
        y: 0,
        z: -0.18,
        yaw: 1.95,
        lookAt: [visX, Math.max(0.5, visY + 1.15), visZ],
        clip: globalF >= F_GLASS_SLAM + 3 ? "shock" : "idle_nervous",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: secAct.face,
        headTilt: secAct.headTilt,
      });

      const visNode =
        isFalling && Math.abs(fall.airRotZ) > 0.01
          ? wrapWithFeetPivot(vis.group, m2D(visX), m2D(visY), m2D(visZ), fall.airRotZ)
          : vis.group;
      chars.add(visNode, sec.group);
      disposedChars.push(vis.group, sec.group);
    }

    // --- SHOT 6A: LOW-ANGLE 1ST-PERSON POV AROUND SPINNING 4-WING REVOLVING DOOR AIRLOCK ---
    else if (mode === "rotor_pov") {
      // Glowing cyan AC mist ribbons swirling safely inside the glass drum!
      const acMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false, transparent: true, opacity: 0.78 });
      for (let i = 0; i < 12; i++) {
        const a = globalF * 0.075 + (i * Math.PI * 2) / 12;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), acMat);
        orb.position.set(Math.cos(a) * 0.95, 0.55 + (i % 4) * 0.42, -3.2 + Math.sin(a) * 0.95);
        root.add(orb);
      }
      const fgPillar = buildForegroundFrame("station_pillar", [2.05, 0, -0.45]);
      const coolLamp = new THREE.PointLight("#7dd3fc", 14.0, 14.0, 1.3);
      coolLamp.position.set(0, 2.4, -3.2);
      root.add(fgPillar, coolLamp);
    }

    // --- SHOT 6B: SPRAWLED FLOOR SPLAT + GROGGY RECOVERY + ZERO-SLIP PASSING ENGINEER + LOOP TO f0! ---
    else if (mode === "splat_recovery_loop") {
      const fgPillar = buildForegroundFrame("station_pillar", [2.65, 0, 2.25]);
      root.add(fgPillar);
      const env = makeEnv();

      // Visitor sprawled flat on plaza floor (`fall_splat` -> `get_up_dazed` at F_GET_UP) with dirt `scuff` & askew cap!
      const isGettingUp = globalF >= F_GET_UP;
      const visX = 0.72;
      const visZ = -0.82;
      const visAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        beats: [{ f0: F_PAYOFF_0, mood: "dazed_floor" }],
      });

      // Engineer calmly strolls past him with TRUE planted-foot locomotion (`0.18m` clean passing clearance!)
      const engLoc = evalGroundedLocomotion({
        from: [-0.85, 0.55],
        to: [0.05, 0.42],
        f0: F_PAYOFF_0,
        f1: FRAMES - 2,
        frame: globalF,
        mode: "stroll",
        obstacles,
      });
      const resolved = resolveSceneCollisions(
        [
          { id: "vis", x: visX, z: visZ, locked: true },
          { id: "eng", x: engLoc.x, z: engLoc.z, vel: [1, 0] },
        ],
        obstacles,
        { minObstacleGap: 0.05, minActorGap: 0.16 }
      );

      const vis = buildWardrobeCharacter({
        wardrobe: "mall_visitor",
        x: resolved[0].x,
        y: 0,
        z: resolved[0].z,
        yaw: -0.35,
        faceCamera: 0.75,
        clip: isGettingUp ? "get_up_dazed" : "fall_splat",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: visAct.face,
      });

      const engAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 1,
        beats: [{ f0: F_PAYOFF_0, mood: "smug" }, { f0: F_GET_UP, mood: "wink" }],
      });
      const eng = buildWardrobeCharacter({
        wardrobe: "hvac_engineer",
        x: resolved[1].x,
        y: 0,
        z: resolved[1].z,
        yaw: engLoc.yaw,
        faceCamera: 0.82,
        locomotion: engLoc.moving ? { ...engLoc, x: resolved[1].x, z: resolved[1].z } : undefined,
        clip: "sip_coffee",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: engAct.face,
        headTilt: engAct.headTilt,
      });
      attachPrecisionGrip(eng.group, "mug", { hand: "R", frame: globalF, vfxActive: false });

      // Red shopping bag lying sideways on plaza tiles where it bounced & rolled!
      const restBag = buildShoppingBagProp("#ef4444");
      restBag.position.set(1.42, 0.12, -0.32);
      restBag.rotation.set(1.45, 0.5, 0.35);
      root.add(restBag);

      chars.add(vis.group, eng.group);
      disposedChars.push(vis.group, eng.group);
    }

    scene.add(root);
    invalidate();
    return () => {
      scene.remove(root);
      for (const cg of disposedChars) disposeCharacter(cg);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, mode, isCutaway, isDusk, skyPreset, globalF, invalidate]);

  // REAL Hard-Impact Physics VFX: 2f collision flash, glass shards, volumetric dust cloud, persistent ground skid marks!
  const impactEvents: HardImpactEvent[] = useMemo(
    () => [
      { pos: [3.52, 0, -2.95], f0: F_GLASS_SLAM, f1: F_CUTAWAY_0, kind: "glass_slam", dir: [-0.42, 0.91], scale: 1.05 },
      { pos: [3.08, 0, -1.68], f0: F_GLASS_SLAM + 8, f1: F_CUTAWAY_0, kind: "ground_splat", dir: [-0.42, 0.91], scale: 1.0 },
      { pos: [0.72, 0, -0.82], f0: F_PAYOFF_0, f1: FRAMES, kind: "ground_splat", dir: [-0.3, 0.9], scale: 0.9 },
    ],
    []
  );

  // Subtle classic cartoon FX (steam on angry mocker, dizzy stars over sprawled visitor!)
  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [0.42, 1.56, -0.82], f0: F_MOCKER_SPEAK_0 + 50, f1: F_MOCKER_SPEAK_1, scale: 0.65 },
      { kind: "dizzy_stars", pos: [0.72, 0.92, -0.82], f0: F_PAYOFF_0, f1: FRAMES - 2, scale: 0.82 },
    ],
    []
  );

  // Reference helper to keep lint/barrel clean
  void buildRevolvingDoor;

  return (
    <>
      {isCutaway ? (
        <RevolvingDoorCutaway3D origin={[0, 1.35, 0]} f0={F_CUTAWAY_0} f1={F_POV_0} surgeFrame={F_THERMO_SURGE} fps={FPS} />
      ) : (
        <>
          <HardImpactFX events={impactEvents} />
          <ComicGagFX gags={gags} />
        </>
      )}
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const isDusk = shot.mode === "airlock_cutaway" || shot.mode === "rotor_pov";
  const envMood = isDusk ? "industrial_dusk" : shot.mode === "ots_mocker" || shot.mode === "sprint_glass_crash" ? "golden_hour" : "day_street";

  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        airlock_poster: { url: POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isDusk ? "#1e2e5c" : "#4fa3e8" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#1e2e5c" }} />}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          camera={{ fov: formatFov(80, WIDTH, HEIGHT), near: 0.15, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={envMood} />
          <StudioPostFX
            aoIntensity={0.68}
            aoRadius={0.5}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.24}
            bloomThreshold={1.22}
            saturation={1.06}
            contrast={1.1}
            vignette
            vignetteOffset={0.5}
            vignetteDarkness={0.14}
            exposure={0.96}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
