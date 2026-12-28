// Studio v8.1 Flagship Short — "Kenapa Pegangan Eskalator Lebih Cepat?" (`eskalator_pegangan_cepat`)
// - 3-Layer Advertiser-Safe Viral Comedy (`COMEDY_BEATS` + `ViralMemeGags`):
//   1. `dark_joke`: deadpan irony ("punggungmu bisa kenalan duluan sama ubin lantai satu") + floating cute `soul_exit` mini-ghost!
//   2. `viral_meme`: `record_scratch_ring` freeze-frame, `ironic_confetti`, `dramatic_vine_spot`, and `"HARI TANPA NYUNGSEP"` flipping `1 -> 0`!
//   3. `unfaedah_gag`: deadpan bystander filming with `recording_phone` (`REC`), raising `"0/10"` `scorecard`, plus perched `rubber_duck` & `red_plunger`!
// - True Hand-to-Object Contact IK (`handTargetR`/`handTargetL` riding the moving yellow-marked rubber handrail, holding phone/scorecard!).
// - Hat-Detach Hard Crash (`detachHat: true` flying yellow cap matching `mall_visitor`!), contact-triggered traffic cone, `evalCharacterFall`, `<HardImpactFX />`.
// - Unbroken 360° sunlit mall terrace overlooking `buildInfiniteWorldStage` + `buildStreetMicroProps` + real lit 3D `EscalatorDriveCutaway3D`.
// - Frame-loop 3D Box3 anti-clipping solver shared 1:1 with `checks.ts` (`0.000000 m`).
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
  makeCylinderCollider,
  paintedPbrSurface,
  resolveSceneCollisions,
  setupRicksLighting,
  ViralMemeFX,
  wrapWithFeetPivot,
  type AABB3D,
  type ActingBeatMood,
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
import { ESCALATOR_POSTER_URL } from "./posterData";
import {
  buildEscalatorPosterEasel,
  buildEscalatorSpeedGauge,
  buildMallEscalator,
  ESC_CFG,
  evalHandrailSurfaceWorld,
} from "./escalatorAssets";
import { EscalatorDriveCutaway3D } from "./EscalatorDriveCutaway3D";
import {
  F_BOARD_FLIP,
  F_BOARD_SHOW,
  F_BYSTANDER,
  F_CRASH,
  F_CUTAWAY_F0,
  F_CUTAWAY_F1,
  F_HAND_TOUCH,
  F_HOOK_CUT,
  F_LOOP_START,
  F_MOCKER_END,
  F_MOCKER_START,
  F_QUESTION,
  F_RECORD_SCRATCH,
  F_SAFE_STD,
  F_SLOW_DEMO,
  F_SOALNYA,
  F_SPLAT,
  F_STOP_ALARM,
  F_TECH_END,
  F_TECH_START,
  F_WALK_START,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Pegangan Eskalator Lebih Cepat?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Studio v8.1 Literal-to-Visual 3D Narration Beat Map (every spoken beat mapped to dedicated physical 3D props/actions!). */
export const BEAT_VISUALS = [
  { f0: 0, f1: F_SOALNYA, line: "Pegangan karet eskalator lebih cepat dari tangga", prop3D: "animated_escalator_yellow_rail_markers_overtaking_cyan_step_tab" },
  { f0: F_SOALNYA, f1: F_MOCKER_START, line: "Kalau sama persis punggung kenalan ubin", prop3D: "escalator_speed_gauge_plus2_EN115 + rubber_duck_unfaedah" },
  { f0: F_MOCKER_START, f1: F_WALK_START, line: "Eskalator rusak nih ngebut buru-buru absen", prop3D: "mall_visitor_mocking_gestures + teknisi_eye_roll" },
  { f0: F_WALK_START, f1: F_HAND_TOUCH, line: "Di mal ramai orang mengira mesin error", prop3D: "grounded_walk_along_mall_terrace_to_handrail" },
  { f0: F_HAND_TOUCH, f1: F_RECORD_SCRATCH, line: "Menempelkan telapak tangan ke rel karet hitam", prop3D: "hand_IK_touching_moving_rubber_handrail_surface" },
  { f0: F_RECORD_SCRATCH, f1: F_BYSTANDER, line: "Detik inilah sadar kaki tertinggal setengah langkah", prop3D: "record_scratch_ring + detachHat_yellow_cap + contact_cone_kick + evalCharacterFall + HardImpactFX + soul_exit + ironic_confetti" },
  { f0: F_BYSTANDER, f1: F_BOARD_SHOW, line: "Satu warga tenang merekam pakai ponsel", prop3D: "warga_holding_recording_phone_REC_and_scorecard_0_10 + dramatic_vine_spot" },
  { f0: F_BOARD_SHOW, f1: F_QUESTION, line: "Papan insiden banting satu balik ke nol", prop3D: "buildZeroDaysBoard_HARI_TANPA_NYUNGSEP_slam_1_to_0" },
  { f0: F_QUESTION, f1: F_CUTAWAY_F0, line: "Tapi kenapa sengaja bikin lari duluan", prop3D: "escalator_spec_poster_easel_EN115_blueprint" },
  { f0: F_CUTAWAY_F0, f1: F_CUTAWAY_F1, line: "Rantai baja 100% vs roda gesek karet melar selip", prop3D: "EscalatorDriveCutaway3D_toothed_sprockets_vs_orange_friction_roller" },
  { f0: F_TECH_START, f1: F_SLOW_DEMO, line: "Sengaja dua persen biar tangan nggak ketarik mundur", prop3D: "teknisi_calm_deadpan_pointing_gauge" },
  { f0: F_SLOW_DEMO, f1: F_SAFE_STD, line: "Pegangan lambat bikin bahu tertarik jungkal", prop3D: "escalator_worn_slow_mode_0_78 + amber_gauge + visitor_recoil" },
  { f0: F_SAFE_STD, f1: F_STOP_ALARM, line: "Standar dunia setel sedikit di depan", prop3D: "escalator_EN115_safe_plus2_green_gauge" },
  { f0: F_STOP_ALARM, f1: F_LOOP_START, line: "Selip 15 persen sensor darurat putus listrik", prop3D: "escalator_stopped_true + blinking_red_gauge_ALARM_STOP" },
  { f0: F_LOOP_START, f1: FRAMES, line: "Biarkan pegangan eskalator melaju lebih cepat", prop3D: "soaring_crane_boom_infinite_mall_terrace_loop_to_f0" },
] as const;

/** Studio v8.1 Mandatory 3-Layer Viral Comedy Beat Sheet (100% Advertiser-Safe!). */
export const COMEDY_BEATS = {
  dark_joke: [
    { f0: F_SOALNYA, f1: F_MOCKER_START, gag: "deadpan_ubin_lantai_satu_line" },
    { f0: F_SPLAT + 4, f1: F_BOARD_SHOW + 30, gag: "soul_exit_mini_ghost_with_halo_floating_up" },
  ],
  viral_meme: [
    { f0: F_RECORD_SCRATCH, f1: F_CRASH, gag: "record_scratch_ring_freeze_frame" },
    { f0: F_CRASH, f1: F_BYSTANDER, gag: "ironic_confetti_on_mocker_fail" },
    { f0: F_BYSTANDER, f1: F_BOARD_SHOW, gag: "dramatic_vine_spot_on_filming_bystander" },
    { f0: F_BOARD_FLIP, f1: F_QUESTION, gag: "zero_days_board_HARI_TANPA_NYUNGSEP_1_to_0" },
  ],
  unfaedah_gag: [
    { f0: 0, f1: FRAMES, gag: "rubber_duck_perched_deadpan_at_comb_plate" },
    { f0: 0, f1: FRAMES, gag: "red_plunger_standing_seriously_on_mall_edge" },
    { f0: F_BYSTANDER, f1: F_QUESTION, gag: "warga_filming_REC_phone_plus_0_10_scorecard" },
  ],
} as const;

// Fixed world coordinates for guaranteed 0.000000m clipping across ALL 1863 frames!
// WORLD_SHIFT_Z=-26.5 pushes InfiniteWorldBuilder's south building facades completely behind z=-9.95 (ZERO overlap with mall terrace!).
export const WORLD_SHIFT_Z = -26.5;
export const MICRO_SHIFT_Z = 0.0;
export const GAUGE_POS: [number, number] = [-2.65, -0.35];
export const EASEL_POS: [number, number] = [-3.45, -1.65];
export const ZERO_BOARD_POS: [number, number] = [4.15, 1.15];
export const DUCK_POS: [number, number] = [-1.92, 0.12];
export const PLUNGER_POS: [number, number] = [2.85, 0.92];
export const HERO_CONE_REST: [number, number, number] = [0.62, 0, 1.72];

/** Complete static obstacle registry shifted accurately into world space for unified 2D + 3D Box3 collision auditing. */
export function buildStaticMallObstacles(): SpatialCollider[] {
  const street = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: 0, includeCafe: true });
  const shiftedStreet = street.colliders.map((c) => ({ ...c, z: c.z + MICRO_SHIFT_Z }));
  const zeroBoardCol = buildZeroDaysBoard({ frame: 0, fFlip: F_BOARD_FLIP, pos: [ZERO_BOARD_POS[0], 0, ZERO_BOARD_POS[1]], rotY: -0.22 }).collider;
  return [
    ...shiftedStreet,
    zeroBoardCol,
    // Escalator truss + balustrades ground footprint (z = -1.07 .. +0.37, x = -1.72 .. +3.22)
    makeBoxCollider("escalator_truss", 0.75, ESC_CFG.centerZ, 4.94, 1.44, 0, 0, 2.8),
    makeBoxCollider("escalator_mezz_pillar", ESC_CFG.xEnd + 1.85, ESC_CFG.centerZ + 0.72, 0.56, 0.56, 0, 0, 2.1),
    makeCylinderCollider("speed_gauge", GAUGE_POS[0], GAUGE_POS[1], 0.36, 0, 2.2),
    makeBoxCollider("poster_easel", EASEL_POS[0], EASEL_POS[1], 1.54, 0.62, 0.35, 0, 2.15),
    makeCylinderCollider("rubber_duck_gag", DUCK_POS[0], DUCK_POS[1], 0.14, 0, 0.32),
    makeCylinderCollider("red_plunger_gag", PLUNGER_POS[0], PLUNGER_POS[1], 0.14, 0, 0.58),
  ];
}

/** Flying yellow baseball cap matching `mall_visitor` wardrobe (only visible when `detachHat: true`!). */
function buildFlyingCap(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.38 });
  const brim = new THREE.MeshStandardMaterial({ color: "#18121e", roughness: 0.45 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), yellow);
  dome.castShadow = true;
  const visor = new THREE.Mesh(bevelBox(0.24, 0.032, 0.2, 0.01), brim);
  visor.position.set(0, 0.02, -0.17); // Backwards cap orientation matching mall_visitor!
  g.add(dome, visor);
  return g;
}

/** Sleek open sunlit mall facade terrace behind the escalator (`z = -5.0`). */
function buildMallTerraceBackdrop(): THREE.Group {
  const g = new THREE.Group();
  g.name = "mall_terrace_deck";
  const plazaMat = paintedPbrSurface("platform_concrete", [10, 6]);
  const steelMat = paintedPbrSurface("brushed_steel", [2, 2]);
  const darkTrim = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.48, metalness: 0.58 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#7dd3fc",
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });

  // Broad polished mall plaza terrace sitting seamlessly above the infinite 440x440m base terrain
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(36, 18.5).rotateX(-Math.PI / 2), plazaMat);
  terrace.position.set(0, 0.004, 1.5);
  terrace.receiveShadow = true;
  g.add(terrace);

  // Subtle decorative floor tile inlay border leading eye right onto escalator yellow comb plate
  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.012, 0.22),
    new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.4 })
  );
  inlay.position.set(-1.35, 0.01, 0.72);
  g.add(inlay);

  // Sleek mall glass-arch colonnade along `z = -4.6` framing the sunlit city skyline behind!
  for (const cx of [-8.0, -4.0, 0.0, 4.0, 8.0]) {
    const col = new THREE.Mesh(bevelBox(0.38, 4.6, 0.38, 0.04), steelMat);
    col.position.set(cx, 2.3, -4.6);
    col.castShadow = true;
    g.add(col);
  }
  const headerBeam = new THREE.Mesh(bevelBox(17.5, 0.46, 0.56, 0.05), darkTrim);
  headerBeam.position.set(0, 4.55, -4.6);
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(16.0, 4.1, 0.06), glassMat);
  backGlass.position.set(0, 2.15, -4.62);
  g.add(headerBeam, backGlass);

  return g;
}

/**
 * Deterministic Studio v8.1 Full-Scene Simulation State (shared 1:1 by `Episode.tsx` & `checks.ts`!).
 * Audits standing/walking/falling actor bodies, escalator truss, speed gauge, poster easel, zero-days board,
 * street micro-props, rubber duck, plunger, contact-triggered cone, detached yellow cap, held phone/scorecard & traffic!
 */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  // 1. Teknisi (Calm Escalator Engineer): planted solidly at left-front of escalator base
  const techX = -2.28;
  const techZ = 0.92;
  const techYaw = globalF >= F_TECH_START && globalF < F_SLOW_DEMO ? 0.35 : 0.72;
  // Hand IK pointing cleanly toward speed gauge / escalator handrail during explanation beats!
  const techPointing = globalF >= F_SOALNYA && globalF < F_MOCKER_START || (globalF >= F_TECH_START && globalF < F_STOP_ALARM);
  const techHandR: [number, number, number] | undefined = techPointing ? [-2.42, 1.38, 0.52] : undefined;

  // 2. Pengunjung (Cocky Mall Visitor): mocks -> walks to handrail -> touches rail -> SLIPS & FALLS -> recovers -> recoils -> loops!
  const visWalkIn = evalGroundedLocomotion({
    from: [-1.22, 0.88],
    to: [-1.05, 0.78],
    f0: F_WALK_START,
    f1: F_HAND_TOUCH,
    frame: globalF,
    mode: "walk",
    obstacles,
  });
  const visFall = evalCharacterFall({
    origin: [-1.02, 0.96],
    floorY: 0,
    dir: [0.94, 0.28],
    triggerF: F_CRASH,
    frame: globalF,
    fps: FPS,
    kind: "slip_fall",
    travelM: 0.78,
    peakHeightM: 0.68,
    getUpF: F_CUTAWAY_F1 + 2,
  });
  const visWalkLoop = evalGroundedLocomotion({
    from: [-0.95, 1.04],
    to: [-1.22, 0.88],
    f0: F_LOOP_START,
    f1: FRAMES - 1,
    frame: globalF,
    mode: "walk",
    obstacles,
  });

  let visX = -1.22;
  let visY = 0;
  let visZ = 0.88;
  let visYaw = 0.32;
  let visLoc: ReturnType<typeof evalGroundedLocomotion> | undefined = undefined;
  const inFall = globalF >= F_CRASH - 2 && globalF < F_CUTAWAY_F1;
  const touchingRail = globalF >= F_HAND_TOUCH && globalF < F_CRASH - 2;
  const inSlowDemo = globalF >= F_SLOW_DEMO && globalF < F_SAFE_STD;

  if (globalF < F_WALK_START) {
    visX = -1.22;
    visZ = 0.88;
    visYaw = globalF >= F_MOCKER_START ? -0.22 : 0.32;
  } else if (globalF < F_HAND_TOUCH) {
    visLoc = visWalkIn;
    visX = visWalkIn.x;
    visZ = visWalkIn.z;
    visYaw = -1.85;
  } else if (globalF < F_CRASH - 2) {
    // Slides slightly right along front of escalator handrail while hand physically rides moving rubber rail!
    const u = Math.max(0, Math.min(1, (globalF - F_HAND_TOUCH) / Math.max(1, F_CRASH - F_HAND_TOUCH)));
    visX = -1.05 + u * 0.28;
    visZ = 0.78;
    visYaw = Math.PI - 0.35; // Facing toward escalator glass/handrail so reaching right hand bends cleanly!
  } else if (globalF < F_CUTAWAY_F1) {
    visX = visFall.x;
    visY = visFall.y;
    visZ = visFall.z;
    visYaw = -1.45;
  } else if (globalF < F_LOOP_START) {
    // Stands safely beside escalator watching / doing slow-handrail recoil wobble!
    const wobbleX = inSlowDemo ? Math.sin((globalF - F_SLOW_DEMO) * 0.28) * 0.14 : 0;
    visX = -0.95 + wobbleX;
    visZ = 1.04;
    visYaw = inSlowDemo ? -2.65 : -0.45;
  } else {
    visLoc = visWalkLoop;
    visX = visWalkLoop.x;
    visZ = visWalkLoop.z;
    visYaw = 0.32;
  }

  // 3. Warga (Unfaedah Deadpan Bystander): filming disaster with REC phone + raising "0/10" scorecard!
  const byX = 1.72;
  const byZ = 1.38;
  const byYaw = -1.35;
  const byHoldingGag = globalF >= F_BYSTANDER && globalF < F_QUESTION;
  const byPhonePos: [number, number, number] = [byX - 0.42, 1.18, byZ - 0.12];
  const byScorePos: [number, number, number] = [byX - 0.45, byHoldingGag ? 1.24 : 1.06, byZ + 0.22];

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

  // Hand IK strictly pinned onto the physical moving rubber handrail surface (`evalHandrailSurfaceWorld`)!
  const visHandR: [number, number, number] | undefined = touchingRail
    ? evalHandrailSurfaceWorld(vX + 0.04, "front")
    : inSlowDemo
    ? evalHandrailSurfaceWorld(vX - 0.08, "front")
    : undefined;

  // 4. Contact-Triggered Traffic Cone (kicked cleanly away before sprawled body reaches `[0.62, 1.72]`)
  const heroConeState = evalContactTriggeredProp({
    id: "hero_cone_dynamic",
    restPos: HERO_CONE_REST,
    propRadius: 0.16,
    propHeight: 0.66,
    fHit: F_CRASH + 8,
    frame: globalF,
    fps: FPS,
    kickVel: [2.45, 2.55, 1.35],
    spinSpeed: [5.5, 2.2, -6.8],
    restitution: 0.36,
  });

  // 5. Detached Flying Yellow Cap (`detachHat: true` on exact launch frame -> ZERO double caps!)
  const capDetached = globalF >= F_CRASH + 2 && globalF < F_CUTAWAY_F1;
  const capState = evalBallisticProp({
    startPos: [vX + 0.04, visY + 1.54, vZ + 0.06],
    vel: [1.85, 2.95, 1.55],
    floorY: 0.0,
    triggerF: F_CRASH + 2,
    frame: globalF,
    fps: FPS,
    restitution: 0.44,
    propRadius: 0.18,
    spinSpeed: [6.8, 3.8, -5.2],
  });

  // 6. Build TRUE 3D AABB List for Frame-Loop Zero-Clipping Audit (`audit3DMeshCollisions`)!
  const visSprawled = inFall && (visFall.phase === "impact_hit" || visFall.phase === "skid_bounce" || visFall.phase === "sprawled");
  const visAirborne = inFall && visFall.phase === "airborne";
  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "teknisi", x: tX, y: 0, z: tZ }),
    makeActorBodyAABB3D({ id: "pengunjung", x: vX, y: visY, z: vZ, sprawled: visSprawled, airborne: visAirborne }),
    makeActorBodyAABB3D({ id: "warga", x: wX, y: 0, z: wZ }),
  ];

  const worldBoxes: AABB3D[] = obstacles.map(colliderToAABB3D);
  worldBoxes.push(heroConeState.aabb);
  if (capDetached && globalF >= F_CRASH + 8) {
    worldBoxes.push(makeAABB3D("flying_cap", capState.x, capState.y, capState.z, 0.32, 0.24, 0.32, "dynamic_prop"));
  }
  // Held prop AABBs verifying phone & scorecard stay strictly outside warga torso!
  worldBoxes.push(makeAABB3D("held_rec_phone", byPhonePos[0], byPhonePos[1], byPhonePos[2], 0.14, 0.22, 0.08, "held_prop", "warga"));
  if (byHoldingGag) {
    worldBoxes.push(makeAABB3D("held_scorecard", byScorePos[0], byScorePos[1], byScorePos[2], 0.4, 0.3, 0.08, "held_prop", "warga"));
  }
  for (const car of evalInfiniteTrafficPositions(globalF, FPS)) {
    worldBoxes.push(makeAABB3D(car.id, car.x, car.y, car.z + WORLD_SHIFT_Z, car.w, car.h, car.d, "vehicle"));
  }

  return {
    tech: { x: tX, y: 0, z: tZ, yaw: techYaw, handTargetR: techHandR },
    visitor: {
      x: vX,
      y: visY,
      z: vZ,
      yaw: visYaw,
      loc: visLoc,
      fall: visFall,
      inFall,
      detachHat: capDetached,
      handTargetR: visHandR,
    },
    bystander: {
      x: wX,
      y: 0,
      z: wZ,
      yaw: byYaw,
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
        shadowSpan: isCutaway ? 10 : 16,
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
    stageRig.name = "v81_escalator_plaza_stage";

    // 1. Unbroken 360° Infinite Sunlit City Avenue behind Mall Glass Terrace
    const infiniteWorld = buildInfiniteWorldStage({
      theme: "city_avenue",
      night: false,
      frame: globalF,
      fps: FPS,
      roadHalfWidth: 4.6,
    });
    infiniteWorld.position.set(0, 0, WORLD_SHIFT_Z);
    stageRig.add(infiniteWorld);

    // 2. Open Mall Glass Terrace + Obsessive Street Micro-Props along facade edge
    stageRig.add(buildMallTerraceBackdrop());
    const streetMicro = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: globalF, includeCafe: true });
    streetMicro.group.position.set(0, 0, MICRO_SHIFT_Z);
    stageRig.add(streetMicro.group);

    // 3. Layer-1 Foreground Edge Framing (subtle depth poles outside action center)
    stageRig.add(
      buildForegroundFrame("street_lamp_edge", [-4.65, 0, 4.45], 0.15),
      buildForegroundFrame("street_lamp_edge", [4.85, 0, 4.65], Math.PI - 0.12)
    );

    // 4. Hero Animated Escalator (switches cleanly between EN 115 +2%, worn slow hazard & ASME A17.1 STOP!)
    const isSlowMode = globalF >= F_SLOW_DEMO && globalF < F_SAFE_STD;
    const isStopped = globalF >= F_STOP_ALARM && globalF < F_LOOP_START;
    const escalator = buildMallEscalator({
      frame: globalF,
      fps: FPS,
      railRelSpeed: isSlowMode ? 0.72 : ESC_CFG.railRelSpeedNormal,
      stopped: isStopped,
    });
    stageRig.add(escalator);

    // 5. Diegetic Speed Comparison Gauge + Blueprint Poster Easel + "HARI TANPA NYUNGSEP" Flip-Board!
    const gauge = buildEscalatorSpeedGauge({
      mode: isStopped ? "emergency_stop" : isSlowMode ? "worn_slow" : "normal_plus2",
      frame: globalF,
    });
    gauge.position.set(GAUGE_POS[0], 0, GAUGE_POS[1]);
    gauge.rotation.y = 0.25;
    stageRig.add(gauge);

    const easel = buildEscalatorPosterEasel();
    easel.position.set(EASEL_POS[0], 0, EASEL_POS[1]);
    easel.rotation.y = 0.35;
    stageRig.add(easel);

    const zeroBoard = buildZeroDaysBoard({
      frame: globalF,
      fFlip: F_BOARD_FLIP,
      pos: [ZERO_BOARD_POS[0], 0, ZERO_BOARD_POS[1]],
      rotY: -0.22,
      header: "HARI TANPA JATUH",
      beforeNum: "1",
      afterNum: "0",
      id: "meme_zero_days_board",
    });
    stageRig.add(zeroBoard.group);

    // 6. Absurd Unfaedah Props (`rubber_duck` beside yellow comb plate + `red_plunger` standing deadpan!)
    const duck = buildAbsurdUnfaedahProp("rubber_duck");
    duck.position.set(DUCK_POS[0], 0, DUCK_POS[1]);
    duck.rotation.y = 0.65;
    const plunger = buildAbsurdUnfaedahProp("red_plunger");
    plunger.position.set(PLUNGER_POS[0], 0, PLUNGER_POS[1]);
    stageRig.add(duck, plunger);

    // 7. Evaluate Unified Studio v8.1 Zero-Clip World State
    const obstacles = buildStaticMallObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);

    // Contact-triggered hero traffic cone + detached yellow flying cap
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

    // Held absurd gag props anchored exactly at `warga`'s IK hands (`recording_phone` + `"0/10"` scorecard!)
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

    // 8. Build Characters with Studio v8.1 Hand-Contact IK, `detachHat`, `speakingRanges` & 360° LookAt!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    stageRig.add(chars);
    stageRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({
      isDarkOut: false,
      isLightning: false,
      frame: globalF,
      lampsD: [],
    });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const techMood: ActingBeatMood =
      globalF >= F_STOP_ALARM ? "shock" : globalF >= F_TECH_START ? "explain" : globalF >= F_MOCKER_START && globalF < F_CRASH ? "eye_roll" : "happy_eyes";
    const techAct = evalAutoActing({
      role: "lead",
      frame: globalF,
      fps: FPS,
      seed: 13,
      words: WORDS,
      speakingRanges: [[F_TECH_START, F_TECH_END]],
      naturalLife: true,
      beats: [
        { f0: 0, mood: "happy_eyes" },
        { f0: F_SOALNYA, mood: "explain" },
        { f0: F_MOCKER_START, mood: "eye_roll" },
        { f0: F_CRASH, mood: "shock" },
        { f0: F_BYSTANDER, mood: "skeptical" },
        { f0: F_TECH_START, mood: "explain" },
        { f0: F_STOP_ALARM, mood: "shock" },
        { f0: F_LOOP_START, mood: "happy_eyes" },
      ],
    });
    const techBuilt = buildWardrobeCharacter({
      wardrobe: "hvac_engineer",
      x: sim.tech.x,
      y: 0,
      z: sim.tech.z,
      yaw: sim.tech.yaw,
      faceCamera: 0.72,
      handTargetR: sim.tech.handTargetR,
      clip: evalAutoBodyClip(techMood, { speaking: globalF >= F_TECH_START && globalF < F_TECH_END, seed: 13 }),
      frame: globalF,
      fps: FPS,
      seed: 13,
      env,
      face: techAct.face,
      headTilt: techAct.headTilt,
      headPop: techAct.headScale,
    });

    const visAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 29,
      words: WORDS,
      speakingRanges: [[F_MOCKER_START, F_MOCKER_END]],
      naturalLife: true,
      beats: [
        { f0: 0, mood: "smug" },
        { f0: F_MOCKER_START, mood: "laugh" },
        { f0: F_HAND_TOUCH, mood: "smug" },
        { f0: F_RECORD_SCRATCH, mood: "shock" },
        { f0: F_SPLAT, mood: "dazed_floor" },
        { f0: F_CUTAWAY_F1, mood: "skeptical" },
        { f0: F_SLOW_DEMO, mood: "shock" },
        { f0: F_SAFE_STD, mood: "happy_eyes" },
        { f0: F_STOP_ALARM, mood: "shock" },
        { f0: F_LOOP_START, mood: "smug" },
      ],
    });
    const visStep = evalPoseToPose(globalF, [
      { f: 0, lean: [0.04, 0.02] },
      { f: F_SLOW_DEMO, lean: [-0.22, 0.06], snapF: 4 },
      { f: F_SAFE_STD, lean: [0.06, 0.02], snapF: 4 },
      { f: F_STOP_ALARM, lean: [0.16, 0.04], snapF: 3 },
    ]);
    const visClip = sim.visitor.inFall
      ? sim.visitor.fall.clip
      : sim.visitor.loc?.moving
      ? "walk_cycle"
      : globalF >= F_MOCKER_START && globalF < F_MOCKER_END
      ? evalAutoBodyClip("laugh", { speaking: true, seed: 29 })
      : globalF >= F_SLOW_DEMO && globalF < F_SAFE_STD
      ? "recoil_hit"
      : "idle_chill";

    const visBuilt = buildWardrobeCharacter({
      wardrobe: "mall_visitor",
      x: sim.visitor.x,
      y: sim.visitor.y,
      z: sim.visitor.z,
      yaw: sim.visitor.yaw,
      faceCamera: sim.visitor.inFall ? 0.45 : globalF >= F_HAND_TOUCH && globalF < F_CRASH ? 0.35 : 0.78,
      locomotion: !sim.visitor.inFall && sim.visitor.loc?.moving ? sim.visitor.loc : undefined,
      handTargetR: sim.visitor.handTargetR,
      detachHat: sim.visitor.detachHat,
      clip: visClip,
      frame: globalF,
      fps: FPS,
      seed: 29,
      env,
      face: {
        ...visAct.face,
        ...(sim.visitor.inFall ? sim.visitor.fall.faceOverrides : {}),
      },
      headTilt: visAct.headTilt,
      lean: sim.visitor.inFall ? undefined : [visStep.lean[0], visStep.lean[1]],
      squash: sim.visitor.inFall ? sim.visitor.fall.squash : undefined,
      headPop: visAct.headScale,
    });
    const visObj =
      sim.visitor.inFall && Math.abs(sim.visitor.fall.airRotZ) > 0.01
        ? wrapWithFeetPivot(visBuilt.group, m2D(sim.visitor.x), m2D(sim.visitor.y), m2D(sim.visitor.z), sim.visitor.fall.airRotZ)
        : visBuilt.group;

    const byAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 47,
      words: WORDS,
      speaking: false,
      naturalLife: true,
      beats: [
        { f0: 0, mood: "eye_roll" },
        { f0: F_BYSTANDER, mood: "smug" },
        { f0: F_STOP_ALARM, mood: "shock" },
      ],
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
      clip: "idle_chill",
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
    () => [{ kind: "steam_puffs", pos: [-0.28, 1.32, 1.25], f0: F_SPLAT + 2, f1: F_CUTAWAY_F0, scale: 0.72 }],
    []
  );
  const memeEvents: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [-0.95, 1.28, 0.85], f0: F_RECORD_SCRATCH, f1: F_CRASH + 4, scale: 1.05 },
      { kind: "ironic_confetti", pos: [-0.35, 0.85, 1.15], f0: F_CRASH, f1: F_BYSTANDER + 18, scale: 1.12 },
      { kind: "soul_exit", pos: [-0.25, 0.35, 1.18], f0: F_SPLAT + 4, f1: F_BOARD_SHOW + 45, scale: 1.15 },
      { kind: "dramatic_vine_spot", pos: [1.72, 0.0, 1.38], f0: F_BYSTANDER, f1: F_BOARD_SHOW, scale: 1.0 },
    ],
    []
  );
  const impactEvents: HardImpactEvent[] = useMemo(
    () => [
      { pos: [-0.32, 0.04, 1.18], f0: F_SPLAT, f1: F_CUTAWAY_F0, kind: "ground_splat", dir: [1, 0.2], scale: 1.08 },
      { pos: [-2.65, 1.72, -0.25], f0: F_STOP_ALARM + 26, f1: F_LOOP_START, kind: "heavy_crash", dir: [0, 1], scale: 0.72 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <EscalatorDriveCutaway3D f0={F_CUTAWAY_F0} f1={F_CUTAWAY_F1} origin={[0, 0, 0]} slipStartFrac={0.42} stopFrac={0.78} />
      ) : (
        <>
          <HardImpactFX events={impactEvents} />
          <ComicGagFX gags={gags} />
          <ViralMemeFX events={memeEvents} />
          {(globalF < F_MOCKER_START || globalF >= F_SAFE_STD) && (
            <LightShafts
              origin={[-3.8, 6.4, -3.5]}
              direction={[0.48, -0.58, 0.62]}
              color="#ffe599"
              length={11.0}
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
        escalator_spec_poster: { url: ESCALATOR_POSTER_URL, srgb: true, flipY: true },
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
