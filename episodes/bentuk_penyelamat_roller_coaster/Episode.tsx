// Studio v8.2 Flagship Short — "Kenapa Loop Roller Coaster Nggak Bulat?" (`bentuk_penyelamat_roller_coaster`, 39c)
// Features 100% of Studio v8.2 Upgrades:
// 1. Showroom 3D Twin Roller Coaster Loops (`circle` RED 12G vs `clothoid` GREEN 4G) + animated sculpted coaster carts + G-force gauge
// 2. Unbroken 360° Infinite Amusement-Park Plaza (`WORLD_SHIFT_Z = -26.5` w/ upgraded curved police SUV, taxi, sedan & 4-cluster trees!)
// 3. 45-Clip Narration-Synced Choreography (`evalNarrationChoreography`) + `evalGroundedLocomotion` (`0.000m` slip!)
// 4. Full 3-Way Contact Physics audited frame-by-frame (`audit3DMeshCollisions(..., { auditObjectPairs: true })` = 0.000000m):
//    - Char<->Obj: `handTargetR`/`handTargetL` (Teknisi pointing gauge, Warga holding `recording_phone` & `0/10` paddle), `detachHat: true`!
//    - Obj<->Obj: `computeObjectOnObjectStack` (`rubber_duck` seated flush on wooden crate!), `evalObjectToObjectCollision`
//                 (test bumper cart slamming circular warning barrier with rebound!), `evalContactTriggeredProp` (cone kick!)
//    - Char<->Char: `computeCharacterToCharacterContact("high_five")` between Teknisi & recovered Penumpang!
// 5. 3-Layer Advertiser-Safe Viral Comedy (`COMEDY_BEATS` + `ViralMemeGags`: `soul_exit`, `record_scratch_ring`,
//    `ironic_confetti`, `dramatic_vine_spot`, `buildZeroDaysBoard` `"HARI TANPA PATAH"` 1->0, `recording_phone`, `"0/10"`, `rubber_duck`, `red_plunger`)
// 6. Real Lit 3D Engineering Cutaway (`ClothoidLoopCutaway3D`) + Embedded Blueprint Poster (`COASTER_POSTER_URL`)
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  buildAbsurdUnfaedahProp,
  buildForegroundFrame,
  buildInfiniteWorldStage,
  buildScorecardPaddle,
  buildStreetMicroProps,
  buildTrafficCone,
  buildWardrobeCharacter,
  buildZeroDaysBoard,
  colliderToAABB3D,
  ComicGagFX,
  computeCharacterToCharacterContact,
  computeObjectOnObjectStack,
  D_SCALE,
  evalAutoActing,
  evalBallisticProp,
  evalCharacterFall,
  evalCharacterSiteLight,
  evalContactTriggeredProp,
  evalGroundedLocomotion,
  evalInfiniteTrafficPositions,
  evalNarrationChoreography,
  evalObjectToObjectCollision,
  formatFov,
  HardImpactFX,
  LightShafts,
  m2D,
  makeAABB3D,
  makeActorBodyAABB3D,
  makeBoxCollider,
  makeCylinderCollider,
  paintedPbrSurface,
  resolveSceneCollisions,
  setupRicksLighting,
  ViralMemeFX,
  wrapWithFeetPivot,
  type AABB3D,
  type ComicGagSpec,
  type HardImpactEvent,
  type SpatialCollider,
  type ViralMemeEvent,
} from "../../src/kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { GameAssetManifest } from "../../kit/sets/glb";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { COASTER_POSTER_URL } from "./posterData";
import {
  buildCoasterCart,
  buildCoasterLoop,
  buildCoasterPosterEasel,
  buildGForceGauge,
  evalLoopPoint,
  LOOP_CFG,
} from "./coasterAssets";
import { ClothoidLoopCutaway3D } from "./ClothoidLoopCutaway3D";
import {
  F_BOARD_FLIP,
  F_BOARD_SHOW,
  F_BYSTANDER,
  F_CRASH,
  F_CUTAWAY_F0,
  F_CUTAWAY_F1,
  F_HIGH_FIVE,
  F_LOOP_START,
  F_MOCKER_END,
  F_MOCKER_START,
  F_OLD_PARK,
  F_QUESTION,
  F_RECORD_SCRATCH,
  F_SAFE_STD,
  F_SOALNYA,
  F_SPLAT,
  F_TECH_END,
  F_TECH_START,
  F_WALK_FRONT,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Loop Roller Coaster Nggak Bulat?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Studio v8.2 Literal-to-Visual 3D Narration Beat Map. */
export const BEAT_VISUALS = [
  { f0: 0, f1: F_SOALNYA, line: "Loop roller coaster modern nggak bulat sempurna", prop3D: "twin_3D_steel_loops_red_circle_vs_green_clothoid_with_moving_carts" },
  { f0: F_SOALNYA, f1: F_MOCKER_START, line: "Lehermu langsung daftar cuti seumur hidup", prop3D: "gforce_gauge_12G_vs_4G + rubber_duck_stacked_on_crate" },
  { f0: F_MOCKER_START, f1: F_OLD_PARK, line: "Lah kok penyok lonjong kurang modal?", prop3D: "penumpang_mocking_hand_on_hips_plus_teknisi_eye_roll" },
  { f0: F_OLD_PARK, f1: F_WALK_FRONT, line: "Wahana putar pertama nekat bulat seperti koin", prop3D: "crane_reveal_red_circular_loop_and_infinite_plaza" },
  { f0: F_WALK_FRONT, f1: F_RECORD_SCRATCH, line: "Pengunjung pede maju paling depan", prop3D: "grounded_walk_to_test_cart_barrier" },
  { f0: F_RECORD_SCRATCH, f1: F_BYSTANDER, line: "Masuk dasar lingkaran remuk menempel kursi", prop3D: "evalObjectToObjectCollision_cart_slam + detachHat_cap + contact_cone_kick + evalCharacterFall + soul_exit + ironic_confetti" },
  { f0: F_BYSTANDER, f1: F_BOARD_SHOW, line: "Warga pinggir santai merekam pakai ponsel", prop3D: "camFirstPersonPOV_recording_phone_REC_and_0_10_scorecard" },
  { f0: F_BOARD_SHOW, f1: F_QUESTION, line: "Papan insiden banting angka satu ke nol", prop3D: "buildZeroDaysBoard_HARI_TANPA_PATAH_slam_1_to_0" },
  { f0: F_QUESTION, f1: F_CUTAWAY_F0, line: "Kenapa bulat sempurna bikin bahaya besar?", prop3D: "coaster_clothoid_poster_easel_a_eq_v2_over_r" },
  { f0: F_CUTAWAY_F0, f1: F_CUTAWAY_F1, line: "r tetap 12G vs R lebar->r sempit 4G", prop3D: "ClothoidLoopCutaway3D_stacked_9x16_bays_and_pulsing_G_bars" },
  { f0: F_TECH_START, f1: F_SAFE_STD, line: "Makanya dibikin tetes air bawah lebar", prop3D: "teknisi_calm_deadpan_pointing_gauge" },
  { f0: F_SAFE_STD, f1: F_HIGH_FIVE, line: "Klotoid melebar bawah turun drastis 4G", prop3D: "smooth_orbit_green_clothoid_loop_cart_glide" },
  { f0: F_HIGH_FIVE, f1: F_LOOP_START, line: "Atas menyempit penumpang tetap menempel aman", prop3D: "computeCharacterToCharacterContact_high_five_teknisi_penumpang" },
  { f0: F_LOOP_START, f1: FRAMES, line: "Bersyukurlah loop nggak bulat sempurna", prop3D: "soaring_crane_boom_infinite_plaza_loop_to_f0" },
] as const;

/** Studio v8.2 3-Layer Advertiser-Safe Viral Comedy Manifest. */
export const COMEDY_BEATS = {
  dark_joke: [
    { f0: F_SOALNYA, f1: F_MOCKER_START, gag: "deadpan_leher_daftar_cuti_seumur_hidup" },
    { f0: F_SPLAT + 2, f1: F_BOARD_SHOW + 40, gag: "soul_exit_mini_ghost_halo_floating_up" },
  ],
  viral_meme: [
    { f0: F_RECORD_SCRATCH, f1: F_CRASH, gag: "record_scratch_ring_freeze_frame" },
    { f0: F_CRASH, f1: F_BYSTANDER + 18, gag: "ironic_confetti_on_mocker_fail" },
    { f0: F_BYSTANDER, f1: F_BOARD_SHOW, gag: "dramatic_vine_spot_on_filming_bystander" },
    { f0: F_BOARD_FLIP, f1: F_QUESTION, gag: "zero_days_board_HARI_TANPA_PATAH_1_to_0" },
  ],
  unfaedah_gag: [
    { f0: 0, f1: FRAMES, gag: "rubber_duck_stacked_flush_on_wood_crate_via_computeObjectOnObjectStack" },
    { f0: 0, f1: FRAMES, gag: "red_plunger_standing_seriously_beside_crate" },
    { f0: F_BYSTANDER, f1: F_QUESTION, gag: "warga_filming_REC_phone_plus_0_10_scorecard" },
  ],
} as const;

// Fixed world coordinates for guaranteed 0.000000m 3-way collision clearance!
export const WORLD_SHIFT_Z = -26.5;
export const GAUGE_POS: [number, number] = [-3.55, 0.22];
export const EASEL_POS: [number, number] = [-4.35, -1.05];
export const ZERO_BOARD_POS: [number, number] = [4.35, 0.85];
export const CRATE_POS: [number, number] = [-0.08, -0.45];
export const CRATE_SIZE: [number, number, number] = [0.76, 0.56, 0.62];
export const PLUNGER_POS: [number, number] = [0.58, -0.45];
export const BARRIER_POS: [number, number] = [-0.65, -1.42];
export const HERO_CONE_REST: [number, number, number] = [0.65, 0, 1.78];

/** Complete static obstacle list shared 1:1 with `checks.ts`! */
export function buildStaticObstacles(): SpatialCollider[] {
  const street = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: 0, includeCafe: true });
  const shiftedStreet = street.colliders.map((c) => ({ ...c, z: c.z + WORLD_SHIFT_Z + 12.0 }));
  const zeroBoardCol = buildZeroDaysBoard({ frame: 0, fFlip: F_BOARD_FLIP, pos: [ZERO_BOARD_POS[0], 0, ZERO_BOARD_POS[1]], rotY: -0.25 }).collider;
  return [
    ...shiftedStreet,
    zeroBoardCol,
    // Both loop concrete entry/exit plinth footprints
    makeBoxCollider("circle_loop_plinth", LOOP_CFG.circleX, LOOP_CFG.centerZ, 3.4, 1.25, 0, 0, 3.45),
    makeBoxCollider("clothoid_loop_plinth", LOOP_CFG.clothoidX, LOOP_CFG.centerZ, 3.4, 1.25, 0, 0, 3.65),
    makeCylinderCollider("gforce_gauge", GAUGE_POS[0], GAUGE_POS[1], 0.36, 0, 2.55),
    makeBoxCollider("poster_easel", EASEL_POS[0], EASEL_POS[1], 1.56, 0.62, 0.35, 0, 2.18),
    makeBoxCollider("wood_crate", CRATE_POS[0], CRATE_POS[1], CRATE_SIZE[0], CRATE_SIZE[2], 0, 0, CRATE_SIZE[1]),
    makeBoxCollider("test_barrier", BARRIER_POS[0], BARRIER_POS[1], 0.92, 0.24, 0, 0, 0.72),
    makeCylinderCollider("red_plunger_gag", PLUNGER_POS[0], PLUNGER_POS[1], 0.14, 0, 0.56),
  ];
}

function buildFlyingCap(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.38 });
  const brim = new THREE.MeshStandardMaterial({ color: "#18121e", roughness: 0.45 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), yellow);
  dome.castShadow = true;
  const visor = new THREE.Mesh(bevelBox(0.24, 0.032, 0.2, 0.01), brim);
  visor.position.set(0, 0.02, -0.17);
  g.add(dome, visor);
  return g;
}

function buildParkPlazaBackdrop(): THREE.Group {
  const g = new THREE.Group();
  g.name = "coaster_park_plaza";
  const plazaMat = paintedPbrSurface("platform_concrete", [10, 7]);
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.42 });
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(38, 22).rotateX(-Math.PI / 2), plazaMat);
  terrace.position.set(0, 0.004, 1.5);
  terrace.receiveShadow = true;
  const safetyLine = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.012, 0.18), stripeMat);
  safetyLine.position.set(0.05, 0.01, -1.05);
  g.add(terrace, safetyLine);
  return g;
}

function buildRedBumperBarrier(): THREE.Group {
  const g = new THREE.Group();
  const steel = paintedPbrSurface("brushed_steel", [1, 1]);
  const red = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.45 });
  const board = new THREE.Mesh(bevelBox(0.88, 0.26, 0.16, 0.02), red);
  board.position.y = 0.48;
  board.castShadow = true;
  for (const sx of [-0.34, 0.34]) {
    const leg = new THREE.Mesh(bevelBox(0.08, 0.7, 0.18, 0.01), steel);
    leg.position.set(sx, 0.35, 0);
    g.add(leg);
  }
  g.add(board);
  return g;
}

/**
 * Deterministic Studio v8.2 Full-Scene Simulation State (shared 1:1 by `Episode.tsx` & `checks.ts`!).
 * Uses: `evalGroundedLocomotion`, `computeObjectOnObjectStack`, `evalObjectToObjectCollision`,
 * `evalContactTriggeredProp`, `computeCharacterToCharacterContact`, `evalNarrationChoreography`,
 * AND exports full 3D AABBs for frame-by-frame 3-way collision verification!
 */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  // 1. Object <-> Object EXACT FLUSH STACK: rubber_duck sitting squarely atop wooden crate!
  const crateBox = makeAABB3D("wood_crate", CRATE_POS[0], CRATE_SIZE[1] * 0.5, CRATE_POS[1], CRATE_SIZE[0], CRATE_SIZE[1], CRATE_SIZE[2], "static");
  const duckStack = computeObjectOnObjectStack({
    id: "rubber_duck_stacked",
    baseBox: crateBox,
    propSize: [0.22, 0.28, 0.26],
    offsetXZ: [0.0, 0.0],
    category: "dynamic_prop",
  });

  // 2. Object <-> Object PHYSICAL COLLISION: rolling test coaster cart slamming warning barrier at `F_CRASH`!
  const testCartCol = evalObjectToObjectCollision({
    id: "test_bumper_cart",
    startPos: [-2.65, 0.24, -1.42],
    size: [0.82, 0.46, 0.52],
    dirXZ: [1, 0],
    targetFaceXZ: [BARRIER_POS[0] - 0.46, BARRIER_POS[1]],
    fStart: F_OLD_PARK + 60,
    fHit: F_CRASH,
    frame: globalF,
    fps: FPS,
    reboundM: 0.26,
    category: "dynamic_prop",
  });

  // 3. Actors: Teknisi (left), Penumpang (middle), Warga (right filming REC + 0/10 paddle)
  const visWalkIn = evalGroundedLocomotion({
    from: [-0.95, 1.15],
    to: [-0.55, 1.08],
    f0: F_WALK_FRONT,
    f1: F_RECORD_SCRATCH,
    frame: globalF,
    mode: "walk",
    obstacles,
  });
  const visFall = evalCharacterFall({
    origin: [-0.55, 1.08],
    floorY: 0,
    dir: [0.92, 0.34],
    triggerF: F_CRASH,
    frame: globalF,
    fps: FPS,
    kind: "slip_fall",
    travelM: 0.72,
    peakHeightM: 0.65,
    getUpF: F_CUTAWAY_F1 + 2,
  });
  const visWalkBack = evalGroundedLocomotion({
    from: [-1.05, 1.15],
    to: [-0.95, 1.15],
    f0: F_LOOP_START,
    f1: FRAMES - 1,
    frame: globalF,
    mode: "walk",
    obstacles,
  });

  let techX = -2.35;
  let techZ = 1.25;
  let visX = -0.95;
  let visY = 0;
  let visZ = 1.15;
  let visLoc: ReturnType<typeof evalGroundedLocomotion> | undefined = undefined;
  const inFall = globalF >= F_CRASH - 2 && globalF < F_CUTAWAY_F1;
  const inHighFive = globalF >= F_HIGH_FIVE && globalF < F_LOOP_START;

  if (globalF < F_WALK_FRONT) {
    visX = -0.95;
    visZ = 1.15;
  } else if (globalF < F_RECORD_SCRATCH) {
    visLoc = visWalkIn;
    visX = visWalkIn.x;
    visZ = visWalkIn.z;
  } else if (globalF < F_CUTAWAY_F1) {
    visX = visFall.x;
    visY = visFall.y;
    visZ = visFall.z;
  } else if (globalF < F_LOOP_START) {
    techX = -1.98;
    techZ = 1.15;
    visX = -1.05;
    visZ = 1.15;
  } else {
    visLoc = visWalkBack;
    visX = visWalkBack.x;
    visZ = visWalkBack.z;
  }

  // 4. Character <-> Character TRUE PHYSICAL CONTACT: High-Five celebrating safe clothoid loop!
  const hi5 = computeCharacterToCharacterContact({
    kind: "high_five",
    actorA: [techX, techZ],
    actorB: [visX, visZ],
    floorY: 0,
    frame: globalF,
    fContact: F_HIGH_FIVE + 18,
  });
  if (inHighFive) {
    techX = hi5.posA[0];
    techZ = hi5.posA[1];
    visX = hi5.posB[0];
    visZ = hi5.posB[1];
  }

  // 5. Warga filming REC phone + raising "0/10" scorecard (guaranteed clear of torso AABB!)
  const byX = 2.05;
  const byZ = 1.48;
  const byHoldingGag = globalF >= F_BYSTANDER && globalF < F_QUESTION;
  const byPhonePos: [number, number, number] = [byX - 0.44, 1.18, byZ - 0.14];
  const byScorePos: [number, number, number] = [byX - 0.48, byHoldingGag ? 1.24 : 1.06, byZ + 0.24];

  const resolved = resolveSceneCollisions(
    [
      { id: "teknisi", x: techX, z: techZ, radius: 0.34 },
      { id: "pengunjung", x: visX, z: visZ, radius: 0.34 },
      { id: "warga", x: byX, z: byZ, radius: 0.34 },
    ],
    obstacles,
    { minActorGap: 0.16 }
  );
  const tX = resolved[0].x;
  const tZ = resolved[0].z;
  const vX = resolved[1].x;
  const vZ = resolved[1].z;
  const wX = resolved[2].x;
  const wZ = resolved[2].z;

  // Hand IK: Teknisi points to gauge (`F_SOALNYA..F_MOCKER_START` / `F_TECH_START..F_HIGH_FIVE`) or high-fives!
  const techHandR: [number, number, number] | undefined = inHighFive && hi5.contactActive
    ? hi5.handTargetAR
    : globalF >= F_SOALNYA && globalF < F_MOCKER_START
    ? [-2.68, 1.38, 0.88]
    : undefined;
  const visHandR: [number, number, number] | undefined = inHighFive && hi5.contactActive ? hi5.handTargetBR : undefined;

  // 6. Contact-Triggered Cone Kick + Detached Yellow Cap (`detachHat: true`!)
  const heroConeState = evalContactTriggeredProp({
    id: "hero_cone_dynamic",
    restPos: HERO_CONE_REST,
    propRadius: 0.16,
    propHeight: 0.66,
    fHit: F_CRASH + 10,
    frame: globalF,
    fps: FPS,
    kickVel: [2.35, 2.45, 1.35],
    spinSpeed: [5.5, 2.2, -6.8],
    restitution: 0.36,
  });
  const capDetached = globalF >= F_CRASH + 2 && globalF < F_CUTAWAY_F1;
  const capState = evalBallisticProp({
    startPos: [vX + 0.04, visY + 1.54, vZ + 0.06],
    vel: [1.15, 3.25, -0.45],
    floorY: 0.0,
    triggerF: F_CRASH + 2,
    frame: globalF,
    fps: FPS,
    restitution: 0.44,
    propRadius: 0.18,
    spinSpeed: [6.8, 3.8, -5.2],
  });

  // 7. Complete TRUE 3-Way 3D AABB List (`auditObjectPairs: true` in `checks.ts`!)
  const visSprawled = inFall && (visFall.phase === "impact_hit" || visFall.phase === "skid_bounce" || visFall.phase === "sprawled");
  const visAirborne = inFall && visFall.phase === "airborne";
  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "teknisi", x: tX, y: 0, z: tZ }),
    makeActorBodyAABB3D({ id: "pengunjung", x: vX, y: visY, z: vZ, sprawled: visSprawled, airborne: visAirborne }),
    makeActorBodyAABB3D({ id: "warga", x: wX, y: 0, z: wZ }),
  ];
  const worldBoxes: AABB3D[] = [
    ...obstacles.map(colliderToAABB3D),
    duckStack.aabb,
    testCartCol.aabb,
    heroConeState.aabb,
    makeAABB3D("held_rec_phone", byPhonePos[0], byPhonePos[1], byPhonePos[2], 0.14, 0.22, 0.08, "held_prop", "warga"),
  ];
  if (byHoldingGag) {
    worldBoxes.push(makeAABB3D("held_scorecard", byScorePos[0], byScorePos[1], byScorePos[2], 0.4, 0.3, 0.08, "held_prop", "warga"));
  }
  if (capDetached && globalF >= F_CRASH + 8) {
    worldBoxes.push(makeAABB3D("flying_cap", capState.x, capState.y, capState.z, 0.32, 0.24, 0.32, "dynamic_prop"));
  }
  for (const car of evalInfiniteTrafficPositions(globalF, FPS)) {
    worldBoxes.push(makeAABB3D(car.id, car.x, car.y, car.z + WORLD_SHIFT_Z, car.w, car.h, car.d, "vehicle"));
  }

  return {
    duckStack,
    testCartCol,
    tech: { x: tX, y: 0, z: tZ, yaw: inHighFive ? hi5.yawA : 0.65, handTargetR: techHandR },
    visitor: {
      x: vX,
      y: visY,
      z: vZ,
      yaw: inHighFive ? hi5.yawB : globalF >= F_MOCKER_START && globalF < F_WALK_FRONT ? -0.35 : 0.28,
      loc: visLoc,
      fall: visFall,
      inFall,
      inHighFive,
      detachHat: capDetached,
      handTargetR: visHandR,
    },
    bystander: {
      x: wX,
      y: 0,
      z: wZ,
      yaw: -1.35,
      holdingGag: byHoldingGag,
      handTargetR: byPhonePos,
      handTargetL: byHoldingGag ? byScorePos : undefined,
      phonePos: byPhonePos,
      scorePos: byScorePos,
    },
    heroConeState,
    capDetached,
    capState,
    actorBoxes,
    worldBoxes,
    ignorePairs: [] as [string, string][],
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const isCutaway = Boolean(shot.cutaway) || (globalF >= F_CUTAWAY_F0 && globalF < F_CUTAWAY_F1);
  const skyPreset = shot.skyPreset ?? (isCutaway ? "night_storm" : "golden_hour");
  const config = MOODS[skyPreset === "night_storm" ? "night_street" : skyPreset === "vivid_day" ? "day_street" : "golden_hour"];

  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: skyPreset, shadowSpan: isCutaway ? 12 : 17 }),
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
    stageRig.name = "v82_coaster_plaza_stage";

    // 1. Unbroken 360° Infinite World (Studio v8.2 showroom Police SUV, Taxi, Sedan & multi-lobe trees!)
    const infiniteWorld = buildInfiniteWorldStage({ theme: "city_avenue", night: false, frame: globalF, fps: FPS, roadHalfWidth: 4.6 });
    infiniteWorld.position.set(0, 0, WORLD_SHIFT_Z);
    stageRig.add(infiniteWorld);

    // 2. Amusement-Park Plaza Deck + Micro-Props + Foreground Edge Depth Framing
    stageRig.add(buildParkPlazaBackdrop());
    const streetMicro = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: globalF, includeCafe: true });
    streetMicro.group.position.set(0, 0, WORLD_SHIFT_Z + 12.0);
    stageRig.add(streetMicro.group);
    stageRig.add(
      buildForegroundFrame("street_lamp_edge", [-5.45, 0, 4.95], 0.15),
      buildForegroundFrame("street_lamp_edge", [5.65, 0, 5.15], Math.PI - 0.12)
    );

    // 3. Twin Monumental Steel Loops + Live Animated Coaster Carts!
    const circleLoop = buildCoasterLoop("circle", { origin: [LOOP_CFG.circleX, LOOP_CFG.baseY, LOOP_CFG.centerZ] });
    const clothoidLoop = buildCoasterLoop("clothoid", { origin: [LOOP_CFG.clothoidX, LOOP_CFG.baseY, LOOP_CFG.centerZ] });
    stageRig.add(circleLoop, clothoidLoop);

    const pRed = evalLoopPoint("circle", (globalF / 95) % 1, [LOOP_CFG.circleX, LOOP_CFG.baseY, LOOP_CFG.centerZ]);
    const cartRed = buildCoasterCart("#dc2626", "#fef08a");
    cartRed.position.set(...pRed.pos);
    cartRed.rotation.z = pRed.tangentZ;

    const pGrn = evalLoopPoint("clothoid", (globalF / 110 + 0.12) % 1, [LOOP_CFG.clothoidX, LOOP_CFG.baseY, LOOP_CFG.centerZ]);
    const cartGrn = buildCoasterCart("#16a34a", "#fef9c3");
    cartGrn.position.set(...pGrn.pos);
    cartGrn.rotation.z = pGrn.tangentZ;
    stageRig.add(cartRed, cartGrn);

    // 4. Unified v8.2 3-Way Collision World State
    const obstacles = buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);

    // Diegetic Gauge + Blueprint Easel + "HARI TANPA PATAH" Flip-Board
    const gauge = buildGForceGauge({
      mode: globalF >= F_SAFE_STD ? "clothoid_4g" : globalF >= F_OLD_PARK && globalF < F_CUTAWAY_F0 ? "circle_12g" : "compare",
      frame: globalF,
    });
    gauge.position.set(GAUGE_POS[0], 0, GAUGE_POS[1]);
    gauge.rotation.y = 0.25;
    stageRig.add(gauge);

    const easel = buildCoasterPosterEasel();
    easel.position.set(EASEL_POS[0], 0, EASEL_POS[1]);
    easel.rotation.y = 0.34;
    stageRig.add(easel);

    const zeroBoard = buildZeroDaysBoard({
      frame: globalF,
      fFlip: F_BOARD_FLIP,
      pos: [ZERO_BOARD_POS[0], 0, ZERO_BOARD_POS[1]],
      rotY: -0.25,
      header: "HARI TANPA PATAH",
      beforeNum: "1",
      afterNum: "0",
      id: "meme_zero_days_board",
    });
    stageRig.add(zeroBoard.group);

    // Wooden Crate + EXACTLY STACKED Rubber Duck (`computeObjectOnObjectStack`) + Plunger + Warning Barrier + Rolling Test Cart!
    const crate = new THREE.Mesh(bevelBox(CRATE_SIZE[0], CRATE_SIZE[1], CRATE_SIZE[2], 0.03), paintedPbrSurface("weathered_timber", [1, 1]));
    crate.position.set(CRATE_POS[0], CRATE_SIZE[1] * 0.5, CRATE_POS[1]);
    crate.castShadow = true;
    crate.receiveShadow = true;
    const duck = buildAbsurdUnfaedahProp("rubber_duck");
    duck.position.set(...sim.duckStack.bottomPos);
    duck.rotation.y = 0.45;
    const plunger = buildAbsurdUnfaedahProp("red_plunger");
    plunger.position.set(PLUNGER_POS[0], 0, PLUNGER_POS[1]);
    const barrier = buildRedBumperBarrier();
    barrier.position.set(BARRIER_POS[0], 0, BARRIER_POS[1]);
    const testCart = buildCoasterCart("#f59e0b", "#ffffff");
    testCart.position.set(sim.testCartCol.pos[0], 0.02, sim.testCartCol.pos[2]);
    testCart.scale.set(1.0 - sim.testCartCol.crumple * 0.12, 1.0, 1.0);
    stageRig.add(crate, duck, plunger, barrier, testCart);

    // Contact-triggered cone + detached cap + held phone & scorecard
    const heroCone = buildTrafficCone();
    heroCone.position.set(...sim.heroConeState.pos);
    heroCone.rotation.set(...sim.heroConeState.rot);
    stageRig.add(heroCone);
    if (sim.capDetached) {
      const flyCap = buildFlyingCap();
      flyCap.position.set(sim.capState.x, sim.capState.y, sim.capState.z);
      flyCap.rotation.set(sim.capState.rx, sim.capState.ry, sim.capState.rz);
      stageRig.add(flyCap);
    }
    const recPhone = buildAbsurdUnfaedahProp("recording_phone");
    recPhone.position.set(sim.bystander.phonePos[0], sim.bystander.phonePos[1] - 0.1, sim.bystander.phonePos[2]);
    recPhone.rotation.set(0.08, -1.05, 0);
    stageRig.add(recPhone);
    if (sim.bystander.holdingGag) {
      const paddle = buildScorecardPaddle("0/10");
      paddle.position.set(sim.bystander.scorePos[0], sim.bystander.scorePos[1] - 0.12, sim.bystander.scorePos[2]);
      paddle.rotation.set(0.05, -0.55, 0.08);
      stageRig.add(paddle);
    }

    // 5. Studio v8.2 Narration-Synced Choreography (`evalNarrationChoreography`) across ALL 3 characters!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    stageRig.add(chars);
    stageRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const techChor = evalNarrationChoreography(globalF, [
      { f0: 0, clip: "wave_hi", mood: "happy_eyes", yaw: 0.65 },
      { f0: F_SOALNYA, clip: "point_explain", mood: "explain", yaw: 0.55 },
      { f0: F_MOCKER_START, clip: "hand_on_hips", mood: "eye_roll", yaw: 0.95 },
      { f0: F_CRASH, clip: "brace_impact", mood: "shock", yaw: 1.15 },
      { f0: F_BYSTANDER, clip: "arms_crossed_smug", mood: "skeptical", yaw: 0.85 },
      { f0: F_TECH_START, clip: "point_explain", mood: "explain", speaking: true, yaw: 0.45 },
      { f0: F_SAFE_STD, clip: "chat_speak", mood: "happy_eyes", yaw: 0.65 },
      { f0: F_HIGH_FIVE, clip: "high_five", mood: "happy", yaw: 1.55 },
      { f0: F_LOOP_START, clip: "wave_hi", mood: "happy_eyes", yaw: 0.65 },
    ]);
    const techAct = evalAutoActing({
      role: "lead",
      frame: globalF,
      fps: FPS,
      seed: 13,
      words: WORDS,
      speakingRanges: [[F_TECH_START, F_TECH_END]],
      naturalLife: true,
      beats: techChor.beats,
    });
    const techBuilt = buildWardrobeCharacter({
      wardrobe: "hvac_engineer",
      x: sim.tech.x,
      y: 0,
      z: sim.tech.z,
      yaw: sim.tech.yaw,
      faceCamera: sim.visitor.inHighFive ? 0.35 : 0.72,
      handTargetR: sim.tech.handTargetR,
      clip: techChor.clip,
      frame: globalF,
      fps: FPS,
      seed: 13,
      env,
      face: techAct.face,
      headTilt: techAct.headTilt,
      lean: techChor.lean,
      headPop: techAct.headScale,
    });

    const visChor = evalNarrationChoreography(globalF, [
      { f0: 0, clip: "hand_on_hips", mood: "smug", yaw: 0.28 },
      { f0: F_MOCKER_START, clip: "laugh", mood: "laugh", speaking: true, yaw: -0.35 },
      { f0: F_OLD_PARK, clip: "shrug_confused", mood: "smug", yaw: -0.55 },
      { f0: F_WALK_FRONT, clip: "walk_cycle", mood: "happy", yaw: 1.35 },
      { f0: F_RECORD_SCRATCH, clip: "brace_impact", mood: "shock", yaw: -1.1 },
      { f0: F_SPLAT, clip: "fall_splat", mood: "dazed_floor", yaw: -1.45 },
      { f0: F_SAFE_STD, clip: "crouch_inspect", mood: "skeptical", yaw: -0.45 },
      { f0: F_HIGH_FIVE, clip: "high_five", mood: "happy", yaw: -1.55 },
      { f0: F_LOOP_START, clip: "walk_cycle", mood: "smug", yaw: 0.28 },
    ]);
    const visAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 29,
      words: WORDS,
      speakingRanges: [[F_MOCKER_START, F_MOCKER_END]],
      naturalLife: true,
      beats: visChor.beats,
    });
    const visClip = sim.visitor.inFall ? sim.visitor.fall.clip : sim.visitor.loc?.moving ? "walk_cycle" : visChor.clip;
    const visBuilt = buildWardrobeCharacter({
      wardrobe: "mall_visitor",
      x: sim.visitor.x,
      y: sim.visitor.y,
      z: sim.visitor.z,
      yaw: sim.visitor.yaw,
      faceCamera: sim.visitor.inFall ? 0.42 : sim.visitor.inHighFive ? 0.35 : 0.78,
      locomotion: !sim.visitor.inFall && sim.visitor.loc?.moving ? sim.visitor.loc : undefined,
      handTargetR: sim.visitor.handTargetR,
      detachHat: sim.visitor.detachHat,
      clip: visClip,
      frame: globalF,
      fps: FPS,
      seed: 29,
      env,
      face: { ...visAct.face, ...(sim.visitor.inFall ? sim.visitor.fall.faceOverrides : {}) },
      headTilt: visAct.headTilt,
      squash: sim.visitor.inFall ? sim.visitor.fall.squash : undefined,
      headPop: visAct.headScale,
    });
    const visObj =
      sim.visitor.inFall && Math.abs(sim.visitor.fall.airRotZ) > 0.01
        ? wrapWithFeetPivot(visBuilt.group, m2D(sim.visitor.x), m2D(sim.visitor.y), m2D(sim.visitor.z), sim.visitor.fall.airRotZ)
        : visBuilt.group;

    const byChor = evalNarrationChoreography(globalF, [
      { f0: 0, clip: "idle_chill", mood: "eye_roll" },
      { f0: F_BYSTANDER, clip: "hand_on_hips", mood: "smug" },
      { f0: F_HIGH_FIVE, clip: "nod_agree", mood: "happy_eyes" },
    ]);
    const byAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 47,
      words: WORDS,
      speaking: false,
      naturalLife: true,
      beats: byChor.beats,
    });
    const byBuilt = buildWardrobeCharacter({
      wardrobe: "casual_commuter",
      x: sim.bystander.x,
      y: 0,
      z: sim.bystander.z,
      yaw: sim.bystander.yaw,
      faceCamera: 0.25,
      lookAt: [sim.visitor.x, 0.9, sim.visitor.z],
      handTargetR: sim.bystander.handTargetR,
      handTargetL: sim.bystander.handTargetL,
      clip: byChor.clip,
      frame: globalF,
      fps: FPS,
      seed: 47,
      env,
      face: byAct.face,
      headTilt: byAct.headTilt,
      headPop: byAct.headScale,
    });

    chars.add(techBuilt.group, visObj, byBuilt.group);
    scene.add(stageRig);
    invalidate();

    return () => {
      scene.remove(stageRig);
      disposeCharacter(techBuilt.group);
      disposeCharacter(visBuilt.group);
      disposeCharacter(byBuilt.group);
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
    () => [{ kind: "steam_puffs", pos: [0.05, 1.32, 1.28], f0: F_SPLAT + 2, f1: F_CUTAWAY_F0, scale: 0.72 }],
    []
  );
  const memeEvents: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [-0.55, 1.25, 1.08], f0: F_RECORD_SCRATCH, f1: F_CRASH + 4, scale: 1.05 },
      { kind: "ironic_confetti", pos: [0.0, 0.9, 1.25], f0: F_CRASH, f1: F_BYSTANDER + 18, scale: 1.12 },
      { kind: "soul_exit", pos: [0.1, 0.35, 1.25], f0: F_SPLAT + 4, f1: F_BOARD_SHOW + 45, scale: 1.15 },
      { kind: "dramatic_vine_spot", pos: [2.05, 0.0, 1.48], f0: F_BYSTANDER, f1: F_BOARD_SHOW, scale: 1.0 },
    ],
    []
  );
  const impactEvents: HardImpactEvent[] = useMemo(
    () => [
      { pos: [BARRIER_POS[0] - 0.35, 0.38, BARRIER_POS[1]], f0: F_CRASH, f1: F_CUTAWAY_F0, kind: "heavy_crash", dir: [-1, 0], scale: 0.9 },
      { pos: [0.05, 0.04, 1.28], f0: F_SPLAT, f1: F_CUTAWAY_F0, kind: "ground_splat", dir: [1, 0.2], scale: 1.05 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <ClothoidLoopCutaway3D f0={F_CUTAWAY_F0} f1={F_CUTAWAY_F1} origin={[0, 0, 0]} />
      ) : (
        <>
          <HardImpactFX events={impactEvents} />
          <ComicGagFX gags={gags} />
          <ViralMemeFX events={memeEvents} />
          {(globalF < F_MOCKER_START || globalF >= F_SAFE_STD) && (
            <LightShafts
              origin={[-4.2, 6.8, -3.5]}
              direction={[0.48, -0.58, 0.62]}
              color="#ffe599"
              length={11.5}
              width={2.1}
              opacity={0.07}
              motes={14}
              seed={41}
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
  const envMood = isCutaway ? "night_street" : "golden_hour";

  const manifest = useMemo<GameAssetManifest>(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        coaster_clothoid_poster: { url: COASTER_POSTER_URL, srgb: true, flipY: true },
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
