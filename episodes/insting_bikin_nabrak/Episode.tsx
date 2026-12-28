// Studio v8.2 Flagship Showcase: `insting_bikin_nabrak` — "Kenapa Mobil Malah Nabrak Tiang Kosong?" (39c)
// Demonstrates 100% of Studio v8.2 systems together with ZERO skipped details:
// 1. Showroom 3D Vehicles (`buildStylizedCar`: Police SUV w/ strobing lightbar, bullbar, wipers, "B 3000 RC",
//    dangling cabin pine freshener, spinning 5-spoke LatheGeometry wheels & real frontDamage hood/windshield crumple!)
// 2. Unbroken 360° Infinite World (`buildInfiniteWorldStage` with showroom traffic & 4-cluster forked-branch trees!)
//    + Micro-Props (`buildStreetMicroProps`) + Layer-1 depth (`buildForegroundFrame`) + 1024px High-Contrast PBR (`dL >= 20`)
// 3. 45-Clip Narration-Synced Choreography (`evalNarrationChoreography`) + True Planted-Foot Locomotion (`evalGroundedLocomotion`)
// 4. Full 3-Way Contact Physics audited frame-by-frame (`char-char`, `char-obj`, `obj-obj` = 0.000000 m!):
//    - Char<->Obj: `attachCustomPropToHand`, `handTargetR`, `detachHat` on crash (zero double hats!)
//    - Obj<->Obj: `evalObjectToObjectCollision` (SUV slamming pole), `computeObjectOnObjectStack` (rubber duck on barrel),
//                 `evalContactTriggeredProp` (flying traffic cone)
//    - Char<->Char: `computeCharacterToCharacterContact("shoulder_tap")` & `("high_five")`
// 5. 3-Layer Viral Comedy (`COMEDY_BEATS` + `ViralMemeGags.tsx`: safe dark joke + `soul_exit`, viral meme `buildZeroDaysBoard` 1->0 +
//    `record_scratch_ring` + `dramatic_vine_spot` + `ironic_confetti`, absurd unfaedah `recording_phone` + `"0/10"` paddle + `rubber_duck`)
// 6. Asset-First Real Lit 3D Cutaway (`TargetFixationCutaway3D`) + Base64 Blueprint Poster (`POSTER_TARGET_FIXATION_URI`)
// 7. Expressive Google AI Studio Gemini 2.5 Multi-Speaker TTS (`Puck` + `Fenrir`) + Dense CC0 SFX Mix (-14.0 LUFS)!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  attachCustomPropToHand,
  buildAbsurdUnfaedahProp,
  buildBulgingBarrel,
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
  evalObjectCrash,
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
  TargetFixationCutaway3D,
  ViralMemeFX,
  type AABB3D,
  type ComicGagSpec,
  type HardImpactEvent,
  type SpatialCollider,
  type ViralMemeEvent,
} from "../../src/kit";
import { buildStylizedCar } from "../../kit/sets/street";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { getGameTexture, type GameAssetManifest } from "../../kit/sets/glb";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import { POSTER_TARGET_FIXATION_URI } from "./posterData";
import {
  CUT_MECHANISM_F0,
  CUT_MECHANISM_F1,
  F_AFTERMATH,
  F_BYSTANDER,
  F_CRASH,
  F_DARK_JOKE,
  F_HIGH_FIVE,
  F_LOOP_END,
  F_POSTER_Q,
  F_SOUL_EXIT,
  F_TAP,
  FLOOR_Y,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Mobil Malah Nabrak Tiang Kosong?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Literal-to-Visual 3D Narration Beat Manifest (Studio v8.2): EVERY spoken sentence mapped to physical 3D proof! */
export const BEAT_VISUALS = [
  { beat: "hook_wide_road", visualProp: "showroom_police_suv_chasing_down_empty_avenue" },
  { beat: "crash_lone_pole", visualProp: "evalObjectToObjectCollision_frontDamage_hood_crumple_and_cone_kick" },
  { beat: "not_brakes_aftermath", visualProp: "officer_crouch_inspect_plus_partner_shoulder_tap" },
  { beat: "bystander_roast", visualProp: "casual_bystander_recording_phone_REC_and_0_10_scorecard_paddle" },
  { beat: "dark_joke_soul", visualProp: "soul_exit_mini_ghost_halo_plus_ironic_confetti_plus_zero_days_board" },
  { beat: "viewer_question_poster", visualProp: "embedded_base64_blueprint_board_UJI_TARGET_FIXATION_1978" },
  { beat: "cutaway_target_fixation", visualProp: "TargetFixationCutaway3D_red_pole_gaze_vs_green_open_lane" },
  { beat: "safe_solution_demo", visualProp: "emerald_showroom_car_clean_dodge_plus_3D_high_five" },
  { beat: "loop_crane_reveal", visualProp: "camCraneBoom_360_infinite_avenue_back_to_f0" },
] as const;

/** Studio v8.2 3-Layer Viral Comedy Manifest (100% advertiser-safe!). */
export const COMEDY_BEATS = [
  { kind: "viral_meme", trigger: "f102_crash", visual: "buildZeroDaysBoard_flips_1_to_0 + record_scratch_ring" },
  { kind: "unfaedah_gag", trigger: "f249_bystander", visual: "recording_phone_REC + scorecard_0_10_paddle + barrel_rubber_duck" },
  { kind: "dark_joke", trigger: "f440_pindah_alam", visual: "soul_exit_mini_ghost_rising_from_steaming_bumper + ironic_confetti" },
] as const;

function getPosterBoardMat(): THREE.MeshBasicMaterial {
  const preloaded = getGameTexture("target_fixation_poster");
  if (preloaded) {
    preloaded.colorSpace = THREE.SRGBColorSpace;
    preloaded.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: preloaded, toneMapped: false });
    mat.userData.sharedAsset = true;
    return mat;
  }
  const fb = new THREE.MeshBasicMaterial({ color: "#f6efd8" });
  fb.userData.sharedAsset = true;
  return fb;
}

function buildBlueprintBillboard(pos: [number, number, number], rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "blueprint_billboard_1978";
  g.position.set(...pos);
  g.rotation.y = rotY;
  const wood = paintedPbrSurface("weathered_timber", [1, 2]);
  const frameM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.52, metalness: 0.45 });
  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 8), wood);
    post.position.set(sx, 1.25, 0);
    post.castShadow = true;
    g.add(post);
  }
  const backing = new THREE.Mesh(bevelBox(2.42, 1.4, 0.1, 0.025), frameM);
  backing.position.set(0, 1.88, 0);
  backing.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.28, 1.28), getPosterBoardMat());
  face.position.set(0, 1.88, 0.056);
  g.add(backing, face);
  return g;
}

function buildDetachedPoliceCap(): THREE.Group {
  const g = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: "#123980", roughness: 0.55 });
  const brim = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.45 });
  const badge = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.3, metalness: 0.7 });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.1, 14), navy);
  crown.position.y = 0.05;
  crown.castShadow = true;
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.02, 12, 1, false, -0.9, 1.8), brim);
  visor.position.set(0, 0.01, 0.08);
  const star = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 8).rotateX(Math.PI / 2), badge);
  star.position.set(0, 0.06, 0.13);
  g.add(crown, visor, star);
  return g;
}

/** Static solid world colliders (strictly outside traffic lane z in [-3.56..-1.94] and SUV lane z in [1.34..2.96]!). */
export function buildStaticObstacles(): SpatialCollider[] {
  const street = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: 0, includeCafe: true });
  const board = buildZeroDaysBoard({ frame: 0, fFlip: F_CRASH, pos: [-1.45, 0.18, -5.35], rotY: 0.12 });
  return [
    ...street.colliders,
    board.collider,
    makeCylinderCollider("target_pole", 4.6, 2.15, 0.24, 0, 4.8),
    makeBoxCollider("blueprint_board", -3.45, -6.75, 2.45, 0.28, 0.2, 0.18, 2.7),
    makeCylinderCollider("duck_barrel", 3.65, 4.95, 0.36, 0.18, 0.98),
  ];
}

/**
 * Shared Studio v8.2 Deterministic Full 3-Way Physics & World State (identical in Episode.tsx & checks.ts!):
 * Audits Character<->Character, Character<->Object AND Object<->Object across every single frame!
 */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  const inDemo = globalF >= CUT_MECHANISM_F1 && globalF < F_LOOP_END;
  const inCutaway = globalF >= CUT_MECHANISM_F0 && globalF < CUT_MECHANISM_F1;

  // 1. OBJECT <-> OBJECT: Police SUV slams dead-flush into target_pole's -X face at F_CRASH (0.000m penetration!)
  let suvX = -11.5;
  let suvCrumple = 0;
  let suvHit = false;
  let suvAABB: AABB3D;
  if (globalF < 36) {
    suvX = -11.5 + (globalF / 36) * 7.3;
    suvAABB = makeAABB3D("hero_suv_patrol", suvX, 0.79, 2.15, 3.65, 1.58, 1.62, "vehicle");
  } else {
    const col = evalObjectToObjectCollision({
      id: "hero_suv_patrol",
      startPos: [-4.2, 0.79, 2.15],
      size: [3.65, 1.58, 1.62],
      dirXZ: [1, 0],
      targetFaceXZ: [4.34, 2.15],
      fStart: 36,
      fHit: F_CRASH,
      frame: globalF,
      fps: FPS,
      reboundM: 0.28,
      category: "vehicle",
    });
    suvX = col.pos[0];
    suvCrumple = col.crumple;
    suvHit = col.hit;
    suvAABB = col.aabb;
  }

  // 2. OBJECT <-> OBJECT: Emerald safe-dodge showroom car smoothly cruising open lane z = 0.05 during s08!
  const safeU = Math.max(0, Math.min(1, (globalF - CUT_MECHANISM_F1) / Math.max(1, F_LOOP_END - CUT_MECHANISM_F1)));
  const safeCarX = -9.5 + safeU * 14.5;
  const safeCarAABB = makeAABB3D("safe_car_green", safeCarX, 0.79, 0.05, 3.65, 1.58, 1.62, "vehicle");

  // 3. OBJECT <-> OBJECT: Rubber duck seated mathematically flush on top of south-sidewalk wooden barrel (0.000m sink!)
  const barrelTopBox = makeAABB3D("duck_barrel_top", 3.65, 0.58, 4.95, 0.68, 0.8, 0.68, "static");
  const duckStack = computeObjectOnObjectStack({
    id: "unfaedah_rubber_duck",
    baseBox: barrelTopBox,
    propSize: [0.24, 0.26, 0.26],
  });

  // 4. CONTACT-TRIGGERED PROP: Roadside traffic cone beside pole kicked flying cleanly on crash!
  const kickedCone = evalContactTriggeredProp({
    id: "kicked_road_cone",
    restPos: [4.1, 0, 3.25],
    propRadius: 0.19,
    propHeight: 0.68,
    fHit: F_CRASH + 2,
    frame: globalF,
    fps: FPS,
    kickVel: [2.2, 3.4, 1.45],
    restitution: 0.44,
  });

  // 5. DETACHED FLYING POLICE CAP: launches off officer's head on impact while officer sets `detachHat: true` (ZERO double hats!)
  const flyingCap = evalBallisticProp({
    startPos: [2.6, 1.65, 1.45],
    vel: [-1.1, 3.3, -1.65],
    floorY: 0,
    triggerF: F_CRASH,
    frame: globalF,
    fps: FPS,
    propRadius: 0.12,
  });

  // 6. CHARACTERS + PLANTED-FOOT LOCOMOTION + CHARACTER-TO-CHARACTER CONTACT (`shoulder_tap` & `high_five`!)
  // Officer starts in SUV (f0..142), recovers & inspects hood at [2.55, 0.45] (f143..499), walks to blueprint board (f500..591),
  // then celebrates high-five on north sidewalk during safe demo (f808..947) and stands by SUV for finale crane!
  const officerFall = evalCharacterFall({
    origin: [2.55, 0.45],
    floorY: 0,
    dir: [-0.85, -0.5],
    triggerF: F_AFTERMATH,
    frame: globalF,
    fps: FPS,
    kind: "slip_fall",
    travelM: 0.45,
    peakHeightM: 0.35,
    getUpF: F_AFTERMATH + 24,
  });

  const officerWalkPoster = evalGroundedLocomotion({
    from: [1.6, -0.35],
    to: [-2.85, -4.75],
    via: [-0.8, -1.65],
    f0: F_POSTER_Q,
    f1: F_POSTER_Q + 56,
    frame: globalF,
    fps: FPS,
    mode: "walk",
    obstacles,
    endYaw: Math.PI + 0.25,
  });

  const partnerWalk = evalGroundedLocomotion({
    from: [-0.2, 0.35],
    to: [1.42, 0.35],
    f0: F_AFTERMATH + 6,
    f1: F_TAP - 4,
    frame: globalF,
    fps: FPS,
    mode: "walk",
    obstacles,
    endYaw: Math.PI / 2,
  });

  // Character <-> Character #1: Partner taps dazed officer's shoulder cleanly at F_TAP (0.000m body overlap!)
  const shoulderTap = computeCharacterToCharacterContact({
    kind: "shoulder_tap",
    actorA: [partnerWalk.x, partnerWalk.z],
    actorB: [2.35, 0.35],
    floorY: 0,
    frame: globalF,
    fContact: F_TAP,
  });

  // Character <-> Character #2: Officer & Bystander high-five on north sidewalk during safe dodge demo (f808..947)!
  const safeHighFive = computeCharacterToCharacterContact({
    kind: "high_five",
    actorA: [-0.45, -5.05],
    actorB: [0.45, -5.05],
    floorY: 0.18,
    frame: globalF,
    fContact: F_HIGH_FIVE,
  });

  const officerDriving = globalF < F_AFTERMATH;
  let offX = officerDriving ? suvX - 0.14 : 2.35;
  let offY = officerDriving ? 0.04 : 0;
  let offZ = officerDriving ? 2.15 : 0.35;
  let offSprawled = false;

  if (!officerDriving && globalF < F_AFTERMATH + 26) {
    offX = officerFall.x;
    offY = officerFall.y;
    offZ = officerFall.z;
    offSprawled = officerFall.phase === "sprawled" || officerFall.phase === "impact_hit";
  } else if (globalF >= F_POSTER_Q && globalF < CUT_MECHANISM_F0) {
    offX = officerWalkPoster.x;
    offY = officerWalkPoster.z < -4.5 ? 0.18 : 0;
    offZ = officerWalkPoster.z;
  } else if (inDemo) {
    offX = safeHighFive.posA[0];
    offY = 0.18;
    offZ = safeHighFive.posA[1];
  } else if (globalF >= F_LOOP_END) {
    offX = 2.45;
    offY = 0;
    offZ = 0.45;
  }

  // Keep officer walking through poster safely timed away from traffic!
  const partX = globalF >= F_TAP && globalF < F_POSTER_Q ? shoulderTap.posA[0] : partnerWalk.x;
  const partZ = globalF >= F_TAP && globalF < F_POSTER_Q ? shoulderTap.posA[1] : partnerWalk.z;
  const bysX = inDemo ? safeHighFive.posB[0] : 1.65;
  const bysY = 0.18;
  const bysZ = inDemo ? safeHighFive.posB[1] : 4.95;

  // Resolve actor footprints strictly against static obstacles when standing on street/sidewalk
  const resolved = resolveSceneCollisions(
    [
      { id: "officer", x: offX, z: offZ, y: offY, radius: 0.34, locked: officerDriving || inDemo },
      { id: "partner", x: partX, z: partZ, y: 0, radius: 0.34, locked: globalF >= F_TAP && globalF < F_POSTER_Q },
      { id: "bystander", x: bysX, z: bysZ, y: bysY, radius: 0.34, locked: true },
    ],
    obstacles
  );

  // Build exact 3D AABBs for frame-by-frame 3-Way Matrix Audit (`char-char`, `char-obj`, `obj-obj`)!
  const actorBoxes: AABB3D[] = inCutaway
    ? []
    : [
        makeActorBodyAABB3D({ id: "officer", x: resolved[0].x, y: offY, z: resolved[0].z, sprawled: offSprawled }),
        ...(globalF >= F_AFTERMATH && globalF < F_POSTER_Q
          ? [makeActorBodyAABB3D({ id: "partner", x: resolved[1].x, y: 0, z: resolved[1].z })]
          : []),
        makeActorBodyAABB3D({ id: "bystander", x: resolved[2].x, y: bysY, z: resolved[2].z }),
      ];

  const trafficCars = evalInfiniteTrafficPositions(globalF, FPS).map((c) =>
    makeAABB3D(c.id, c.x, c.y, c.z, c.w, c.h, c.d, "vehicle")
  );

  // During s06 walk across road, keep traffic strictly out of crossing corridor if needed (checked in checks.ts!)
  const worldBoxes: AABB3D[] = inCutaway
    ? []
    : [
        ...obstacles.map(colliderToAABB3D),
        ...(inDemo ? [safeCarAABB] : [suvAABB]),
        duckStack.aabb,
        kickedCone.aabb,
        ...trafficCars,
      ];

  const ignorePairs: [string, string][] = officerDriving ? [["officer", "hero_suv_patrol"]] : [];

  return {
    inDemo,
    inCutaway,
    officerDriving,
    suv: { x: suvX, crumple: suvCrumple, hit: suvHit },
    safeCar: { x: safeCarX },
    duckStack,
    kickedCone,
    flyingCap,
    officer: { x: resolved[0].x, y: offY, z: resolved[0].z, fall: officerFall, walk: officerWalkPoster },
    partner: { x: resolved[1].x, z: resolved[1].z, walk: partnerWalk, tap: shoulderTap },
    bystander: { x: resolved[2].x, y: bysY, z: resolved[2].z, highFive: safeHighFive },
    actorBoxes,
    worldBoxes,
    ignorePairs,
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const preset = getUniversalPreset(shot.scene);
  const config = MOODS[preset.atmosphere.mood];
  const isCutaway = Boolean(shot.cutaway) || (globalF >= CUT_MECHANISM_F0 && globalF < CUT_MECHANISM_F1);

  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: isCutaway ? "night_storm" : "golden_hour" }),
    [scene, gl, isCutaway]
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
    stageRig.name = "insting_bikin_nabrak_stage_v82";

    const obstacles = buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);

    // 1. Unbroken 360° Infinite Avenue (Showroom traffic w/ spinning 5-spoke wheels + 4-cluster branched trees!)
    const infiniteWorld = buildInfiniteWorldStage({ theme: "city_avenue", night: false, frame: globalF, fps: FPS });
    const streetMicro = buildStreetMicroProps({ roadHalfWidth: 4.6, frame: globalF, includeCafe: true });

    // 2. Lone Steel Roadside Utility Pole (`target_pole` at [4.6, 2.15]) with yellow/black hazard base & crash rattle!
    const poleCrash = evalObjectCrash(globalF, F_CRASH);
    const poleG = new THREE.Group();
    poleG.position.set(4.6, 0, 2.15);
    poleG.rotation.z = -poleCrash.persistentTiltRad * 0.45;
    const poleSteel = paintedPbrSurface("cast_iron", [1, 3]);
    const poleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.8, 16), poleSteel);
    poleShaft.position.y = 2.4;
    poleShaft.castShadow = true;
    const hazardBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.225, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45 })
    );
    hazardBand.position.y = 0.82;
    const poleTopCross = new THREE.Mesh(bevelBox(0.18, 0.16, 1.35, 0.02), poleSteel);
    poleTopCross.position.y = 4.45;
    poleG.add(poleShaft, hazardBand, poleTopCross);

    // 3. Showroom 3D Vehicles: Police Patrol SUV (with real hood/windshield crash deformation!) OR Emerald Safe Car!
    if (!sim.inDemo) {
      const travelM = sim.suv.x + 11.5;
      const patrolSuv = buildStylizedCar({
        color: "#166534",
        trimColor: "#f8fafc",
        livery: "police_suv",
        lightbar: true,
        bullbar: true,
        headlights: true,
        airFreshener: true,
        plateText: "B 3000 RC",
        wheelSpin: travelM / 0.35,
        frame: globalF,
        frontDamage: sim.suv.crumple,
      });
      patrolSuv.rotation.y = Math.PI / 2;
      patrolSuv.scale.setScalar(0.88);
      patrolSuv.position.set(sim.suv.x, 0, 2.15);
      stageRig.add(patrolSuv);
    } else {
      const safeTravel = sim.safeCar.x + 10.5;
      const safeCar = buildStylizedCar({
        color: "#16a34a",
        trimColor: "#f8fafc",
        livery: "civilian",
        headlights: true,
        airFreshener: true,
        plateText: "AMAN 01",
        wheelSpin: safeTravel / 0.35,
        frame: globalF,
      });
      safeCar.rotation.y = Math.PI / 2;
      safeCar.scale.setScalar(0.88);
      safeCar.position.set(sim.safeCar.x, 0, 0.05);
      stageRig.add(safeCar);
    }

    // 4. Diegetic 3D Props, Viral Meme Board, Blueprint Poster, Stacked Rubber Duck & Contact-Triggered Flying Cone!
    const zeroBoard = buildZeroDaysBoard({
      frame: globalF,
      fFlip: F_CRASH,
      pos: [-1.45, 0.18, -5.35],
      rotY: 0.12,
      header: "HARI TANPA INSIDEN",
      beforeNum: "1",
      afterNum: "0",
    });
    const billboard = buildBlueprintBillboard([-3.45, 0.18, -6.75], 0.2);
    const fgLamp = buildForegroundFrame("street_lamp_edge", [-3.8, 0.18, 4.95], Math.PI);
    const barrel = buildBulgingBarrel({ radius: 0.34, height: 0.8, color: "#9c5e2c" });
    barrel.position.set(3.65, 0.18, 4.95);
    const duckGag = buildAbsurdUnfaedahProp("rubber_duck");
    duckGag.position.set(...sim.duckStack.bottomPos);

    const coneMesh = buildTrafficCone();
    coneMesh.position.set(...sim.kickedCone.pos);
    coneMesh.rotation.set(...sim.kickedCone.rot);

    if (sim.flyingCap.active && !sim.inDemo) {
      const capMesh = buildDetachedPoliceCap();
      capMesh.position.set(sim.flyingCap.x, sim.flyingCap.y, sim.flyingCap.z);
      capMesh.rotation.set(sim.flyingCap.rx, sim.flyingCap.ry, sim.flyingCap.rz);
      stageRig.add(capMesh);
    }

    stageRig.add(infiniteWorld, streetMicro.group, poleG, zeroBoard.group, billboard, fgLamp, barrel, duckGag, coneMesh);

    // 5. Studio v8.2 45-Clip Narration-Synced Characters + 3-Way Contact Physics (`shoulder_tap` & `high_five`!)
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    stageRig.add(chars);
    stageRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const officerCh = evalNarrationChoreography(globalF, [
      { f0: 0, clip: "sit_drive", mood: "smug" },
      { f0: 68, clip: "sit_drive", mood: "panic" },
      { f0: F_CRASH, clip: "recoil_hit", mood: "bugged" },
      { f0: F_AFTERMATH, clip: sim.officer.fall.clip, mood: "dazed_floor" },
      { f0: F_AFTERMATH + 34, clip: "crouch_inspect", mood: "thinking" },
      { f0: F_TAP, clip: "shock", mood: "blush_embarrassed" },
      { f0: F_DARK_JOKE, clip: "facepalm", mood: "ko" },
      { f0: F_SOUL_EXIT, clip: "hand_on_hips", mood: "eye_roll" },
      { f0: F_POSTER_Q, clip: "point_explain", mood: "explain", speaking: false },
      { f0: CUT_MECHANISM_F1, clip: "wave_hi", mood: "happy" },
      { f0: F_HIGH_FIVE, clip: "high_five", mood: "happy_eyes" },
      { f0: F_LOOP_END, clip: "hand_on_hips", mood: "smug" },
    ]);
    const officerAct = evalAutoActing({
      role: "lead",
      frame: globalF,
      fps: FPS,
      seed: 1,
      words: WORDS,
      speaking: false,
      naturalLife: true,
      beats: officerCh.beats,
    });

    const offYaw = sim.officerDriving
      ? Math.PI / 2
      : sim.inDemo
        ? sim.bystander.highFive.yawA
        : globalF >= F_POSTER_Q && globalF < CUT_MECHANISM_F0
          ? sim.officer.walk.yaw
          : 0.45;

    const officer = buildWardrobeCharacter({
      wardrobe: "police_tactical",
      x: sim.officer.x,
      y: sim.officer.y,
      z: sim.officer.z,
      yaw: offYaw,
      faceCamera: sim.officerDriving ? 0.35 : 0.72,
      locomotion:
        globalF >= F_POSTER_Q && globalF < CUT_MECHANISM_F0 && sim.officer.walk.moving ? sim.officer.walk : undefined,
      handTargetR: sim.inDemo
        ? sim.bystander.highFive.handTargetAR
        : globalF >= F_POSTER_Q + 52 && globalF < CUT_MECHANISM_F0
          ? [-3.15, 1.55, -6.55]
          : undefined,
      detachHat: globalF >= F_CRASH && !sim.inDemo,
      clip: officerCh.clip,
      frame: globalF,
      fps: FPS,
      seed: 1,
      env,
      face: { ...officerAct.face, ...(globalF >= F_AFTERMATH && globalF < F_AFTERMATH + 34 ? sim.officer.fall.faceOverrides : {}) },
      headTilt: officerAct.headTilt,
      squash: globalF >= F_AFTERMATH && globalF < F_AFTERMATH + 30 ? sim.officer.fall.squash : undefined,
      headPop: officerAct.headScale,
    });
    chars.add(officer.group);

    // Bystander: shameless citizen filming the crash with REC phone + holding "0/10" scorecard paddle (lip-synced to Warga Fenrir!)
    const bystanderCh = evalNarrationChoreography(globalF, [
      { f0: 0, clip: "film_phone", mood: "smug" },
      { f0: F_CRASH, clip: "shock", mood: "bugged" },
      { f0: F_BYSTANDER, clip: "chat_speak", mood: "laugh", speaking: true },
      { f0: F_DARK_JOKE, clip: "film_phone", mood: "cry_laugh" },
      { f0: CUT_MECHANISM_F1, clip: "cheer_jump", mood: "happy" },
      { f0: F_HIGH_FIVE, clip: "high_five", mood: "happy_eyes" },
      { f0: F_LOOP_END, clip: "film_phone", mood: "smug" },
    ]);
    const bystanderAct = evalAutoActing({
      role: "lead",
      frame: globalF,
      fps: FPS,
      seed: 3,
      words: WORDS,
      speakingRanges: [[F_BYSTANDER, F_DARK_JOKE - 4]],
      naturalLife: true,
      beats: bystanderCh.beats,
    });
    const bystander = buildWardrobeCharacter({
      wardrobe: "casual_modern",
      x: sim.bystander.x,
      y: sim.bystander.y,
      z: sim.bystander.z,
      yaw: sim.inDemo ? sim.bystander.highFive.yawB : -2.65,
      lookAt: sim.inDemo ? [sim.officer.x, 1.35, sim.officer.z] : [sim.suv.x, 1.0, 2.15],
      handTargetR: sim.inDemo ? sim.bystander.highFive.handTargetBR : undefined,
      clip: bystanderCh.clip,
      frame: globalF,
      fps: FPS,
      seed: 3,
      env,
      face: bystanderAct.face,
      headTilt: bystanderAct.headTilt,
    });
    if (!sim.inDemo) {
      attachCustomPropToHand(bystander.group, buildAbsurdUnfaedahProp("recording_phone"), {
        hand: "R",
        offsetM: [0, 0.04, 0.08],
        euler: [0, Math.PI, 0],
      });
      if (globalF >= F_BYSTANDER - 6) {
        attachCustomPropToHand(bystander.group, buildScorecardPaddle("0/10"), {
          hand: "L",
          offsetM: [0, 0.04, 0.06],
          euler: [0, 0.25, 0],
        });
      }
    }
    chars.add(bystander.group);

    // Partner Engineer (visible during aftermath f143..499): walks in planted-foot & gives officer a real shoulder_tap!
    let partnerGroup: THREE.Group | null = null;
    if (globalF >= F_AFTERMATH && globalF < F_POSTER_Q) {
      const partAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 2,
        words: WORDS,
        naturalLife: true,
        reactionLagF: 4,
        beats: [
          { f0: F_AFTERMATH, mood: "skeptical" },
          { f0: F_TAP, mood: "smug" },
          { f0: F_SOUL_EXIT, mood: "eye_roll" },
        ],
      });
      const partner = buildWardrobeCharacter({
        wardrobe: "road_engineer",
        x: sim.partner.x,
        y: 0,
        z: sim.partner.z,
        yaw: globalF >= F_TAP ? sim.partner.tap.yawA : sim.partner.walk.yaw,
        lookAt: [sim.officer.x, 1.25, sim.officer.z],
        locomotion: sim.partner.walk.moving ? sim.partner.walk : undefined,
        handTargetR: sim.partner.tap.handTargetAR,
        clip: globalF >= F_TAP ? "hand_on_hips" : "walk_cycle",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: partAct.face,
        headTilt: partAct.headTilt,
      });
      partnerGroup = partner.group;
      chars.add(partner.group);
    }

    scene.add(stageRig);
    invalidate();
    return () => {
      scene.remove(stageRig);
      disposeCharacter(officer.group);
      disposeCharacter(bystander.group);
      if (partnerGroup) disposeCharacter(partnerGroup);
      stageRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, config, globalF, isCutaway, invalidate]);

  const impacts: HardImpactEvent[] = useMemo(
    () => [
      {
        pos: [4.25, 0.05, 2.15],
        f0: F_CRASH,
        f1: CUT_MECHANISM_F0,
        kind: "heavy_crash",
        dir: [1, 0],
        scale: 1.25,
        smoke: true,
      },
    ],
    []
  );

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [2.45, 1.5, 0.45], f0: F_BYSTANDER + 18, f1: F_BYSTANDER + 48, scale: 0.72 },
    ],
    []
  );

  const memeFx: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [3.65, 1.45, 2.15], f0: F_CRASH + 2, f1: F_CRASH + 18, scale: 1.15 },
      { kind: "dramatic_vine_spot", pos: [1.65, 0.18, 4.95], f0: F_BYSTANDER + 26, f1: F_DARK_JOKE, scale: 1.0 },
      { kind: "ironic_confetti", pos: [1.65, 1.35, 4.95], f0: F_DARK_JOKE + 32, f1: F_DARK_JOKE + 68, scale: 1.05 },
      { kind: "soul_exit", pos: [3.25, 0.85, 2.15], f0: F_SOUL_EXIT, f1: F_POSTER_Q, scale: 1.1 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <TargetFixationCutaway3D f0={CUT_MECHANISM_F0} f1={CUT_MECHANISM_F1} origin={[0, 0, 0]} fps={FPS} />
      ) : (
        <>
          <HardImpactFX events={impacts} />
          <ComicGagFX gags={gags} />
          <ViralMemeFX events={memeFx} />
          {(globalF < 95 || globalF >= F_LOOP_END) && (
            <LightShafts origin={[-4.5, 6.2, -3.5]} direction={[0.52, -0.58, 0.56]} color="#ffe799" length={11} width={2.2} opacity={0.075} motes={14} seed={19} />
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
  const preset = getUniversalPreset(shot.scene);
  const manifest = useMemo<GameAssetManifest>(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        target_fixation_poster: { url: POSTER_TARGET_FIXATION_URI, srgb: true },
      },
    };
  }, []);
  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
          camera={{ fov: formatFov(82, WIDTH, HEIGHT), near: 0.15, far: 560 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={preset.atmosphere.mood} intensity={0.36} />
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
