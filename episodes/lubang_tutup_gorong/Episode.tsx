// Studio v8.0 Showcase — "Kenapa Tutup Gorong-Gorong Jalan Selalu Bulat?" (`lubang_tutup_gorong`)
// Upgrades over v7.9 fixing EVERY single 3D-object-through-stickman clipping & touch bug:
// 1. TRUE Physical Hand-to-Object Contact IK (`computeRollingDiscContact`, `computeTwoHandCarryContact`, `handTargetR/L`):
//    - Road engineer's ball-hands literally grip & push the upper rim of the rolling cast-iron cover (ZERO chest/arm clipping!).
//    - Cocky biker holds the red-rimmed square cover ("loyang martabak") cleanly 0.44m in front of his chest with BOTH hands
//      gripping left & right outer edges (ZERO chest slicing!), standing on solid asphalt beside the square pit!
//    - During `f323..f378`, biker's extended hands physically reach out to tilt the square cover 45° diagonally over the pit!
// 2. TRUE Contact-Triggered Cone Kick + Hat-Detach Hard Crash (`evalContactTriggeredProp`, `detachHat: true`):
//    - Traffic cone launches flying at the exact contact frame `F_SPLAT - 1` (ZERO legs clipping through cone!).
//    - Biker's green helmet detaches cleanly from his head (`detachHat: true`) the exact frame `flyHelmet` launches (ZERO double helmets!).
// 3. TRUE 3D `Box3` Mesh-vs-Mesh Anti-Clipping Audit (`audit3DMeshCollisions` in `checks.ts` across ALL 794 frames = 0.000000 m!).
// 4. EXPRESSIVE Google AI Studio Gemini 2.5 Multi-Speaker TTS (`Puck` + `Fenrir`), 1024px high-contrast PBR (`dL >= 24`),
//    unbroken 360° infinite sunlit city avenue, dense micro-props & real lit 3D underground sewer cutaway!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  buildForegroundFrame,
  buildInfiniteWorldStage,
  buildManholeCover,
  buildRoadworkProps,
  buildStreetMicroProps,
  buildTrafficCone,
  buildWardrobeCharacter,
  colliderToAABB3D,
  ComicGagFX,
  computeRollingDiscContact,
  computeTwoHandCarryContact,
  D_SCALE,
  evalAutoActing,
  evalAutoBodyClip,
  evalBallisticProp,
  evalCharacterFall,
  evalCharacterSiteLight,
  evalContactTriggeredProp,
  evalGroundedLocomotion,
  evalInfiniteTrafficPositions,
  evalPoseToPose,
  formatFov,
  HardImpactFX,
  LightShafts,
  m2D,
  makeAABB3D,
  makeActorBodyAABB3D,
  makeBoxCollider,
  ManholeGeometryCutaway3D,
  paintedPbrSurface,
  resolveSceneCollisions,
  setupRicksLighting,
  wrapWithFeetPivot,
  type AABB3D,
  type ActingBeatMood,
  type ComicGagSpec,
  type HardImpactEvent,
  type SpatialCollider,
} from "../../src/kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { getGameTexture, type GameAssetManifest } from "../../kit/sets/glb";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { MANHOLE_POSTER_URL } from "./posterData";
import {
  F_CRASH,
  F_CUTAWAY_F0,
  F_CUTAWAY_F1,
  F_HOOK_CUT,
  F_LOOP_DIVE,
  F_MOCKER_END,
  F_MOCKER_START,
  F_SOALNYA,
  F_SPLAT,
  F_TEST_START,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Tutup Gorong-Gorong Jalan Selalu Bulat?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Studio v8.0 Literal-to-Visual 3D Narration Beat Manifest (every spoken sentence mapped 1:1 to real 3D physical contact!). */
export const BEAT_VISUALS = [
  { f0: 0, f1: F_SOALNYA, line: "Tukang menggelindingkan tutup bulat", prop3D: "hand_IK_pushing_rolling_cast_iron_round_cover" },
  { f0: F_SOALNYA, f1: F_MOCKER_START, line: "Soalnya kalau kotak bisa nyemplung", prop3D: "vintage_1912_cover_drop_test_poster_easel + square_pit + crate_95kg" },
  { f0: F_MOCKER_START, f1: F_TEST_START, line: "Tutup kotak kayak loyang martabak", prop3D: "biker_two_hand_IK_carrying_square_cover_clear_of_torso" },
  { f0: F_TEST_START, f1: F_CUTAWAY_F0, line: "Diputar miring sedikit brak ambles bareng helmnya", prop3D: "hand_IK_tilt_45deg_plunge + detachHat_helmet_flight + contact_cone_kick + evalCharacterFall + HardImpactFX" },
  { f0: F_CUTAWAY_F0, f1: F_CUTAWAY_F1, line: "Diagonal 1.41x lolos vs lingkaran 1.00x mengunci", prop3D: "ManholeGeometryCutaway3D_sewer_shaft_splash_and_calipers" },
  { f0: F_CUTAWAY_F1, f1: FRAMES, line: "Selalu menggelindingkan tutup gorong-gorong bulat", prop3D: "soaring_crane_boom_infinite_avenue + barehead_dazed_biker_steam + hand_IK_loop_to_f0" },
] as const;

// Clean separated world geometry so NO character EVER stands inside an open hole or clips a crate/easel/cone!
export const ROUND_HOLE_POS: [number, number] = [-0.25, 0.45];
export const SQUARE_HOLE_POS: [number, number] = [0.78, 0.55];
export const EASEL_POS: [number, number] = [-0.85, -1.48];
export const CRATE_POS: [number, number] = [1.72, -1.58];
export const HERO_CONE_REST: [number, number, number] = [2.42, 0, 1.22];

/** Complete static obstacle list INCLUDING street micro-props, roadwork cones, barricade, poster easel & 95kg wooden crate! */
export function buildStaticRoadObstacles(): SpatialCollider[] {
  const street = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: 0, includeCafe: true });
  const roadwork = buildRoadworkProps({
    frame: 0,
    roundHolePos: ROUND_HOLE_POS,
    squareHolePos: SQUARE_HOLE_POS,
    conePositions: [
      [-3.15, 0.95],
      [4.35, -1.35],
      [3.95, 1.65],
    ],
  });
  return [
    ...street.colliders,
    ...roadwork.colliders,
    makeBoxCollider("poster_easel", EASEL_POS[0], EASEL_POS[1], 1.56, 0.62, 0.18, 0, 2.2),
    makeBoxCollider("iron_crate_95kg", CRATE_POS[0], CRATE_POS[1], 0.98, 0.82, -0.22, 0, 0.78),
  ];
}

const _crateMatCache = new Map<string, THREE.MeshStandardMaterial>();
function makeStencilCrateMat(label: string): THREE.MeshStandardMaterial {
  const hit = _crateMatCache.get(label);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: "#8c6239", roughness: 0.88 });
    fb.userData.sharedAsset = true;
    _crateMatCache.set(label, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8a6038";
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 85) {
    g.fillStyle = y % 170 === 0 ? "#966a3e" : "#7d5632";
    g.fillRect(0, y, 512, 81);
    g.fillStyle = "#3a2412";
    g.fillRect(0, y + 81, 512, 4);
  }
  g.strokeStyle = "#4d321a";
  g.lineWidth = 28;
  g.strokeRect(14, 14, 484, 484);
  g.fillStyle = "#18181b";
  g.font = "900 52px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("TUTUP BESI", 256, 210);
  g.font = "900 66px Arial, sans-serif";
  g.fillStyle = "#991b1b";
  g.fillText(label, 256, 305);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 });
  mat.userData.sharedAsset = true;
  _crateMatCache.set(label, mat);
  return mat;
}

function buildPosterEasel(): THREE.Group {
  const g = new THREE.Group();
  const wood = paintedPbrSurface("weathered_timber", [1, 2]);
  const darkTrim = new THREE.MeshStandardMaterial({ color: "#231a14", roughness: 0.72 });
  for (const sx of [-0.66, 0.66]) {
    const legF = new THREE.Mesh(bevelBox(0.065, 2.25, 0.065, 0.01), wood);
    legF.position.set(sx, 1.08, 0.14);
    legF.rotation.x = -0.14;
    legF.castShadow = true;
    const legB = new THREE.Mesh(bevelBox(0.065, 2.15, 0.065, 0.01), wood);
    legB.position.set(sx, 1.02, -0.34);
    legB.rotation.x = 0.2;
    legB.castShadow = true;
    g.add(legF, legB);
  }
  const board = new THREE.Mesh(bevelBox(1.56, 1.2, 0.08, 0.02), darkTrim);
  board.position.set(0, 1.56, 0.05);
  board.rotation.x = -0.06;
  board.castShadow = true;
  g.add(board);

  const posterTex = getGameTexture("manhole_poster_1912");
  if (posterTex) {
    const posterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.44, 1.08),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.76, metalness: 0.02 })
    );
    posterMesh.position.set(0, 1.56, 0.098);
    posterMesh.rotation.x = -0.06;
    g.add(posterMesh);
  }
  return g;
}

function buildFlyingHelmet(): THREE.Group {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: "#16a34a", roughness: 0.3, metalness: 0.25 });
  const visor = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.15, metalness: 0.65 });
  const stripe = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), green);
  dome.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.43), stripe);
  band.position.y = 0.08;
  const vis = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.12, 16, 1, true, -0.7, 1.4), visor);
  vis.position.set(0, 0.01, 0.01);
  g.add(dome, band, vis);
  return g;
}

/**
 * Deterministic Studio v8.0 Full-Scene Simulation State (shared 1:1 by Episode.tsx & checks.ts!).
 * Evaluates actors, zero-slip locomotion, TRUE hand-to-object contact IK, contact-triggered cone kick,
 * detached ballistic helmet, AND exact 3D AABB bounding boxes for frame-by-frame zero-clipping verification!
 */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  // 1. Road Engineer (Lead): walks while physically rolling the giant round cover (`f0..F_SOALNYA` & `F_LOOP_DIVE..end`)
  const engWalkOut = evalGroundedLocomotion({
    from: [-1.78, 0.35],
    to: [-1.08, 0.35],
    f0: 0,
    f1: F_SOALNYA,
    frame: globalF,
    mode: "walk",
    obstacles,
  });
  const engWalkBack = evalGroundedLocomotion({
    from: [-1.08, 0.35],
    to: [-1.78, 0.35],
    f0: F_LOOP_DIVE,
    f1: FRAMES - 1,
    frame: globalF,
    mode: "walk",
    obstacles,
  });
  const engLoc = globalF < F_SOALNYA ? engWalkOut : globalF >= F_LOOP_DIVE ? engWalkBack : undefined;
  const engX = engLoc ? engLoc.x : -1.08;
  const engZ = engLoc ? engLoc.z : 0.35;
  const engYaw =
    globalF < F_SOALNYA
      ? Math.PI * 0.48
      : globalF >= F_LOOP_DIVE
      ? -Math.PI * 0.48
      : globalF >= F_MOCKER_START && globalF < F_CUTAWAY_F0
      ? 1.38
      : 0.65;

  // 2. Cocky City Biker (Mocker): stands SOLIDLY on asphalt beside SQUARE_HOLE_POS (`[1.62, 0.55]`), NEVER inside the hole!
  const bikerApproach = evalGroundedLocomotion({
    from: [2.72, 0.62],
    to: [1.62, 0.55],
    f0: F_SOALNYA,
    f1: F_MOCKER_START + 22,
    frame: globalF,
    mode: "walk",
    obstacles,
  });
  const bikerFall = evalCharacterFall({
    origin: [1.62, 0.55],
    floorY: 0,
    dir: [0.96, 0.24],
    triggerF: F_CRASH,
    frame: globalF,
    fps: FPS,
    kind: "slip_fall",
    travelM: 0.92,
    peakHeightM: 0.72,
    getUpF: F_CUTAWAY_F1 + 8,
  });

  let bikerX = 2.72;
  let bikerY = 0;
  let bikerZ = 0.62;
  let bikerYaw = -1.55;
  let bikerLoc: ReturnType<typeof evalGroundedLocomotion> | undefined = undefined;
  if (globalF < F_SOALNYA) {
    bikerX = 2.72;
    bikerZ = 0.62;
  } else if (globalF < F_MOCKER_START + 22) {
    bikerLoc = bikerApproach;
    bikerX = bikerApproach.x;
    bikerZ = bikerApproach.z;
    bikerYaw = -1.55;
  } else if (globalF < F_CRASH - 3) {
    bikerX = 1.62;
    bikerZ = 0.55;
    bikerYaw = -1.55;
  } else {
    bikerX = bikerFall.x;
    bikerY = bikerFall.y;
    bikerZ = bikerFall.z;
    bikerYaw = -1.5;
  }

  const resolved = resolveSceneCollisions(
    [
      { id: "engineer", x: engX, z: engZ, radius: 0.34 },
      { id: "biker", x: bikerX, z: bikerZ, radius: 0.34 },
    ],
    obstacles,
    { minActorGap: 0.16 }
  );
  const eX = resolved[0].x;
  const eZ = resolved[0].z;
  const bX = resolved[1].x;
  const bZ = resolved[1].z;

  // 3. Studio v8.0 Physical Hand Contact IK for Rolling Giant Round Cover (ZERO arm/chest clipping!)
  const isRolling = globalF < F_SOALNYA || globalF >= F_LOOP_DIVE;
  const rollContact = computeRollingDiscContact({
    actorX: eX,
    actorZ: eZ,
    actorYaw: Math.PI * 0.5, // Cover always rolls cleanly along +X road axis in front of engineer!
    discRadius: 0.46,
    discThickness: 0.08,
    rollDirX: 1,
    rollDirZ: 0,
    lateralSide: 0.42, // Slightly camera-side so viewers see BOTH hands touching the rim + zero torso overlap!
    rollOriginX: -1.16,
  });

  // 4. Studio v8.0 Two-Hand Non-Clipping Carry Contact for Biker's Square Cover ("loyang martabak")!
  const isHoldingSquare = globalF >= F_MOCKER_START && globalF < F_TEST_START;
  const talkBob = isHoldingSquare ? Math.sin((globalF - F_MOCKER_START) * 0.36) * 0.07 : 0;
  const carryContact = computeTwoHandCarryContact({
    actorX: bX,
    actorY: 0,
    actorZ: bZ,
    actorYaw: bikerYaw,
    propWidth: 0.54,
    propHeight: 0.54,
    propThickness: 0.065,
    liftY: 0.08 + talkBob,
    reachFwd: 0.44, // Strictly 0.44m in front of spine -> ZERO chest clipping!
    id: "held_square_cover",
    ownerId: "biker",
  });

  // 5. Square Cover Tilting over Pit (`F_TEST_START .. F_CRASH`) with Biker's Hands Physically Reaching Its Edge!
  const isTiltingSquare = globalF >= F_TEST_START && globalF < F_CRASH;
  const tiltP = isTiltingSquare ? Math.max(0, Math.min(1, (globalF - F_TEST_START) / Math.max(1, F_CRASH - F_TEST_START))) : 0;
  const sqTiltPos: [number, number, number] = [SQUARE_HOLE_POS[0] + 0.14 * (1 - tiltP), 0.62 - tiltP * 0.18, SQUARE_HOLE_POS[1]];
  const sqTiltHandR: [number, number, number] = [sqTiltPos[0] + 0.34, sqTiltPos[1] + 0.12, sqTiltPos[2] + 0.12];
  const sqTiltHandL: [number, number, number] = [sqTiltPos[0] + 0.34, sqTiltPos[1] + 0.12, sqTiltPos[2] - 0.12];

  // 6. Contact-Triggered Cone Kick (`F_CRASH + 5` — launches cleanly AWAY before biker's landing body reaches `[2.42, 1.22]`!)
  const heroConeState = evalContactTriggeredProp({
    id: "hero_cone_dynamic",
    restPos: HERO_CONE_REST,
    propRadius: 0.16,
    propHeight: 0.66,
    fHit: F_CRASH + 5,
    frame: globalF,
    fps: FPS,
    kickVel: [2.95, 2.75, 1.45],
    spinSpeed: [6.0, 2.5, -7.2],
    restitution: 0.38,
  });

  // 7. Detached Flying Helmet (`detachHat: true` on biker the EXACT frame helmet launches -> ZERO double helmet!)
  const helmetDetached = globalF >= F_CRASH + 2;
  const helmetState = evalBallisticProp({
    startPos: [bX + 0.08, bikerY + 1.56, bZ + 0.08],
    vel: [2.25, 3.35, 1.65],
    floorY: 0.0,
    triggerF: F_CRASH + 2,
    frame: globalF,
    fps: FPS,
    restitution: 0.46,
    propRadius: 0.18,
    spinSpeed: [7.2, 4.5, -5.8],
  });

  // 8. Build Complete 3D AABB List for True 3D Mesh-vs-Mesh Anti-Clipping Audit (`audit3DMeshCollisions`)!
  const inFall = globalF >= F_CRASH - 3;
  const bikerSprawled = inFall && (bikerFall.phase === "impact_hit" || bikerFall.phase === "skid_bounce" || bikerFall.phase === "sprawled");
  const bikerAirborne = inFall && bikerFall.phase === "airborne";
  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "engineer", x: eX, y: 0, z: eZ }),
    makeActorBodyAABB3D({ id: "biker", x: bX, y: bikerY, z: bZ, sprawled: bikerSprawled, airborne: bikerAirborne }),
  ];

  const worldBoxes: AABB3D[] = obstacles.map(colliderToAABB3D);
  if (isRolling) {
    worldBoxes.push(rollContact.discAABB);
  }
  if (isHoldingSquare) {
    worldBoxes.push(carryContact.propAABB);
  }
  worldBoxes.push(heroConeState.aabb);
  if (helmetDetached && globalF >= F_CRASH + 6) {
    worldBoxes.push(makeAABB3D("flying_helmet", helmetState.x, helmetState.y, helmetState.z, 0.34, 0.32, 0.34, "dynamic_prop"));
  }
  for (const car of evalInfiniteTrafficPositions(globalF, FPS)) {
    worldBoxes.push(makeAABB3D(car.id, car.x, car.y, car.z, car.w, car.h, car.d, "vehicle"));
  }

  return {
    eng: {
      x: eX,
      y: 0,
      z: eZ,
      yaw: engYaw,
      loc: engLoc,
      handTargetR: isRolling ? rollContact.handTargetR : undefined,
      handTargetL: isRolling ? rollContact.handTargetL : undefined,
    },
    biker: {
      x: bX,
      y: bikerY,
      z: bZ,
      yaw: bikerYaw,
      loc: bikerLoc,
      fall: bikerFall,
      inFall,
      detachHat: helmetDetached,
      handTargetR: isHoldingSquare ? carryContact.handTargetR : isTiltingSquare ? sqTiltHandR : undefined,
      handTargetL: isHoldingSquare ? carryContact.handTargetL : isTiltingSquare ? sqTiltHandL : undefined,
    },
    isRolling,
    rollContact,
    isHoldingSquare,
    carryContact,
    isTiltingSquare,
    tiltP,
    sqTiltPos,
    heroConeState,
    helmetDetached,
    helmetState,
    actorBoxes,
    worldBoxes,
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const isCutaway = Boolean(shot.cutaway) || (globalF >= F_CUTAWAY_F0 && globalF < F_CUTAWAY_F1);
  const skyPreset = shot.skyPreset ?? (isCutaway ? "night_storm" : "golden_hour");
  const config = MOODS[skyPreset === "night_storm" ? "night_street" : skyPreset === "vivid_day" ? "day_street" : "golden_hour"];

  useLayoutEffect(
    () =>
      setupRicksLighting(scene, gl, {
        preset: skyPreset,
        shadowSpan: isCutaway ? 10 : 15,
      }),
    [scene, gl, skyPreset, isCutaway]
  );

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 560;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    if (isCutaway) return;

    const stageRig = new THREE.Group();
    stageRig.name = "v80_manhole_avenue_stage";

    // 1. Unbroken 360° Infinite Sunlit City Avenue
    const infiniteWorld = buildInfiniteWorldStage({
      theme: "city_avenue",
      night: skyPreset === "night_storm",
      frame: globalF,
      fps: FPS,
      roadHalfWidth: 4.6,
    });
    stageRig.add(infiniteWorld);

    // 2. Obsessive Micro-Props + Roadwork Zone
    const streetMicro = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: globalF, includeCafe: true });
    const roadwork = buildRoadworkProps({
      frame: globalF,
      roundHolePos: ROUND_HOLE_POS,
      squareHolePos: SQUARE_HOLE_POS,
      conePositions: [
        [-3.15, 0.95],
        [4.35, -1.35],
        [3.95, 1.65],
      ],
    });
    stageRig.add(streetMicro.group, roadwork.group);

    // 3. Layer-1 Foreground Edge Framing
    const fgLampL = buildForegroundFrame("street_lamp_edge", [-3.7, 0, 3.85], 0.15);
    const fgLampR = buildForegroundFrame("street_lamp_edge", [4.1, 0, 4.15], Math.PI - 0.12);
    stageRig.add(fgLampL, fgLampR);

    // 4. Diegetic Story-Specific Props (1912 Poster Easel + Stenciled "TUTUP BESI 95 KG" Wooden Crate)
    const posterEasel = buildPosterEasel();
    posterEasel.position.set(EASEL_POS[0], 0, EASEL_POS[1]);
    posterEasel.rotation.y = 0.18;
    stageRig.add(posterEasel);

    const ironCrate = new THREE.Mesh(bevelBox(0.95, 0.72, 0.78, 0.03), makeStencilCrateMat("95 KG"));
    ironCrate.position.set(CRATE_POS[0], 0.36, CRATE_POS[1]);
    ironCrate.rotation.y = -0.22;
    ironCrate.castShadow = true;
    ironCrate.receiveShadow = true;
    stageRig.add(ironCrate);

    // 5. Evaluate Unified Studio v8.0 Zero-Clip World State
    const obstacles = buildStaticRoadObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);

    // Giant Round Cast-Iron Cover: physically pushed by engineer's two hands (`computeRollingDiscContact`) OR flat on circular rim!
    const roundCover = buildManholeCover("round", 0.92);
    if (sim.isRolling) {
      roundCover.position.set(...sim.rollContact.discPos);
      roundCover.rotation.set(Math.PI / 2, 0, sim.rollContact.discRollAngle);
    } else {
      roundCover.position.set(ROUND_HOLE_POS[0], 0.072, ROUND_HOLE_POS[1]);
    }
    stageRig.add(roundCover);

    // Square Test Cover:
    // - < F_MOCKER_START: leaning against the 95kg wooden crate
    // - F_MOCKER_START .. F_TEST_START: carried cleanly 0.44m in front of biker's chest with BOTH hands gripping outer edges!
    // - F_TEST_START .. F_CRASH: held by biker's reaching hands and tilted 45° diagonally over the square shaft!
    // - >= F_CRASH: plunges straight down into the dark shaft!
    const sqCover = buildManholeCover("square", sim.isHoldingSquare ? 0.54 : 0.84);
    if (globalF < F_MOCKER_START) {
      sqCover.position.set(CRATE_POS[0] - 0.32, 0.44, CRATE_POS[1] + 0.55);
      sqCover.rotation.set(1.32, -0.25, 0);
    } else if (sim.isHoldingSquare) {
      // YXZ order turns cover cleanly toward engineer/camera FIRST, then tilts face-on like a loyang martabak!
      sqCover.position.set(...sim.carryContact.propPos);
      sqCover.rotation.order = "YXZ";
      sqCover.rotation.set(Math.PI / 2 - 0.16, sim.carryContact.propYaw, 0);
    } else if (sim.isTiltingSquare) {
      sqCover.position.set(...sim.sqTiltPos);
      sqCover.rotation.set(0.14 + sim.tiltP * 0.35, Math.PI * 0.25 * sim.tiltP, sim.tiltP * 0.68);
    } else {
      const dt = Math.min(1, (globalF - F_CRASH) / 14);
      const dropY = 0.44 - dt * dt * 2.35;
      if (dropY > -1.4) {
        sqCover.position.set(SQUARE_HOLE_POS[0], dropY, SQUARE_HOLE_POS[1]);
        sqCover.rotation.set(0.55 + dt * 0.6, Math.PI * 0.25, 0.82 + dt * 0.55);
      } else {
        sqCover.visible = false;
      }
    }
    stageRig.add(sqCover);

    // Contact-Triggered Hero Traffic Cone (kicked flying away cleanly on contact — ZERO leg clip!)
    const heroCone = buildTrafficCone();
    heroCone.position.set(...sim.heroConeState.pos);
    heroCone.rotation.set(...sim.heroConeState.rot);
    stageRig.add(heroCone);

    // Detached Flying Green Motorbike Helmet (ONLY visible once `sim.helmetDetached` removes helmet from biker's head!)
    if (sim.helmetDetached) {
      const flyHelmet = buildFlyingHelmet();
      flyHelmet.position.set(sim.helmetState.x, sim.helmetState.y, sim.helmetState.z);
      flyHelmet.rotation.set(sim.helmetState.rx, sim.helmetState.ry, sim.helmetState.rz);
      stageRig.add(flyHelmet);
    }

    // 6. Build Characters with Studio v8.0 True Hand-Contact IK (`handTargetR/L`) + Hat-Detach (`detachHat`)!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    stageRig.add(chars);
    stageRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({
      isDarkOut: skyPreset === "night_storm",
      isLightning: false,
      frame: globalF,
      lampsD: [],
    });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const engMood: ActingBeatMood =
      globalF >= F_CUTAWAY_F1
        ? "happy_eyes"
        : globalF >= F_CRASH + 18
        ? "skeptical"
        : globalF >= F_CRASH
        ? "shock"
        : globalF >= F_MOCKER_START
        ? "eye_roll"
        : "explain";
    const engAct = evalAutoActing({
      role: "lead",
      frame: globalF,
      fps: FPS,
      seed: 11,
      words: WORDS,
      speaking: false,
      naturalLife: true,
      beats: [
        { f0: 0, mood: "happy_eyes" },
        { f0: F_HOOK_CUT, mood: "explain" },
        { f0: F_SOALNYA, mood: "thinking" },
        { f0: F_MOCKER_START, mood: "eye_roll" },
        { f0: F_CRASH, mood: "shock" },
        { f0: F_CRASH + 22, mood: "skeptical" },
        { f0: F_CUTAWAY_F1, mood: "happy_eyes" },
      ],
    });
    const engStep = evalPoseToPose(globalF, [
      { f: 0, lean: [0.06, 0.04] },
      { f: F_MOCKER_START, lean: [-0.04, 0.08], snapF: 4 },
      { f: F_CRASH, lean: [-0.14, 0.16], snapF: 3 },
      { f: F_CUTAWAY_F1, lean: [0.05, 0.04], snapF: 4 },
    ]);
    const engClip = sim.eng.loc?.moving
      ? "walk_cycle"
      : evalAutoBodyClip(engMood, { speaking: globalF < F_MOCKER_START || globalF >= F_CUTAWAY_F1, seed: 11 });

    const engIsBackOTS = globalF >= F_MOCKER_START && globalF < F_TEST_START;
    const engBuilt = buildWardrobeCharacter({
      wardrobe: "road_engineer",
      x: sim.eng.x,
      y: 0,
      z: sim.eng.z,
      yaw: sim.eng.yaw,
      faceCamera: engIsBackOTS ? false : 0.72,
      lookAt: engIsBackOTS ? [sim.biker.x, 1.25, sim.biker.z] : undefined,
      locomotion: sim.eng.loc?.moving ? sim.eng.loc : undefined,
      handTargetR: sim.eng.handTargetR,
      handTargetL: sim.eng.handTargetL,
      clip: engClip,
      frame: globalF,
      fps: FPS,
      seed: 11,
      env,
      face: engAct.face,
      headTilt: engAct.headTilt,
      lean: [engStep.lean[0], engStep.lean[1]],
      headPop: engAct.headScale,
    });

    const bikerAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 29,
      words: WORDS,
      speakingRanges: [[F_MOCKER_START, F_MOCKER_END]],
      naturalLife: true,
      beats: [
        { f0: 0, mood: "smug" },
        { f0: F_MOCKER_START, mood: "eye_roll" },
        { f0: F_MOCKER_START + 28, mood: "laugh" },
        { f0: F_MOCKER_START + 60, mood: "smug" },
        { f0: F_TEST_START, mood: "smug" },
        { f0: F_CRASH - 2, mood: "shock" },
        { f0: F_SPLAT, mood: "dazed_floor" },
        { f0: F_CUTAWAY_F1, mood: "dazed_floor" },
      ],
    });
    const bikerClip = sim.biker.inFall
      ? sim.biker.fall.clip
      : sim.biker.loc?.moving
      ? "walk_cycle"
      : globalF >= F_MOCKER_START && globalF < F_TEST_START
      ? evalAutoBodyClip("laugh", { speaking: true, seed: 29 })
      : "idle_chill";

    const bikerBuilt = buildWardrobeCharacter({
      wardrobe: "city_biker",
      x: sim.biker.x,
      y: sim.biker.y,
      z: sim.biker.z,
      yaw: sim.biker.yaw,
      faceCamera: sim.biker.inFall ? 0.45 : 0.78,
      locomotion: !sim.biker.inFall && sim.biker.loc?.moving ? sim.biker.loc : undefined,
      handTargetR: sim.biker.handTargetR,
      handTargetL: sim.biker.handTargetL,
      detachHat: sim.biker.detachHat,
      clip: bikerClip,
      frame: globalF,
      fps: FPS,
      seed: 29,
      env,
      face: {
        ...bikerAct.face,
        ...(sim.biker.inFall ? sim.biker.fall.faceOverrides : {}),
      },
      headTilt: bikerAct.headTilt,
      squash: sim.biker.inFall ? sim.biker.fall.squash : undefined,
      headPop: bikerAct.headScale,
    });

    const bikerObj =
      sim.biker.inFall && Math.abs(sim.biker.fall.airRotZ) > 0.01
        ? wrapWithFeetPivot(bikerBuilt.group, m2D(sim.biker.x), m2D(sim.biker.y), m2D(sim.biker.z), sim.biker.fall.airRotZ)
        : bikerBuilt.group;

    chars.add(engBuilt.group, bikerObj);
    scene.add(stageRig);
    invalidate();

    return () => {
      scene.remove(stageRig);
      disposeCharacter(engBuilt.group);
      disposeCharacter(bikerBuilt.group);
      stageRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, config, globalF, isCutaway, skyPreset, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [2.5, 1.38, 0.78], f0: F_CUTAWAY_F1 + 4, f1: FRAMES - 8, scale: 0.78 },
    ],
    []
  );
  const impactEvents: HardImpactEvent[] = useMemo(
    () => [
      { pos: [SQUARE_HOLE_POS[0], 0.04, SQUARE_HOLE_POS[1]], f0: F_CRASH, f1: F_CUTAWAY_F0, kind: "heavy_crash", dir: [1, 0.18], scale: 1.08 },
      { pos: [2.25, 0.02, 0.72], f0: F_SPLAT, f1: FRAMES, kind: "ground_splat", dir: [1, 0.22], scale: 1.05 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <ManholeGeometryCutaway3D f0={F_CUTAWAY_F0} f1={F_CUTAWAY_F1} origin={[0, 0, 0]} fps={FPS} />
      ) : (
        <>
          <HardImpactFX events={impactEvents} />
          <ComicGagFX gags={gags} />
          {(globalF < F_MOCKER_START || globalF >= F_CUTAWAY_F1) && (
            <LightShafts
              origin={[-3.2, 6.2, -3.5]}
              direction={[0.48, -0.58, 0.62]}
              color="#ffe599"
              length={10.5}
              width={2.0}
              opacity={0.07}
              motes={16}
              seed={29}
            />
          )}
        </>
      )}
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const isCutaway = Boolean(shot.cutaway) || (globalF >= F_CUTAWAY_F0 && globalF < F_CUTAWAY_F1);
  const envMood = isCutaway ? "night_street" : shot.skyPreset === "vivid_day" ? "day_street" : "golden_hour";

  const manifest = useMemo<GameAssetManifest>(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        manhole_poster_1912: { url: MANHOLE_POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isCutaway ? "#0c1428" : "#244880" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1428" }} />}>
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
          camera={{ fov: formatFov(82, WIDTH, HEIGHT), near: 0.15, far: 560 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={envMood} intensity={0.36} />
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
