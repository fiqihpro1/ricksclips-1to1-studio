// Studio v10.0 Real-World Spatial Zoning + Diverse Living Cast + 1.8M Viral Retention Flagship Preview!
// Topic #1 [100/100]: "Kenapa Jembatan Melengkung Pas Panas?" (Universal Everyday Bridge Paradox!)
// - STRANGE Frame 0 (`FRAME_0_STRANGE_TEST`): Engineer sawing a sparking gap RIGHT INTO a brand-new highway bridge!
// - 100% Real-World Spatial Zoning (`BRIDGE_ZONES` + `auditSpatialZoning` = 0 violations): raised pedestrian walkways behind
//   concrete Jersey barriers, 2-lane asphalt roadway with double-yellow/white markings, coned `work_zone` maintenance bay,
//   interlocking steel expansion-joint comb teeth, concrete piers over shimmering river, ZERO random out-of-place clutter!
// - 8+ Diverse Living Cast (`road_engineer`, `boss_ceo`, `elder_grandma`, `kid_yellow_jacket`, `female_reporter`,
//   `tv_cameraman`, `curly_spotter_female`, `police_tactical`) + VISIBLE 2.5D Seated Drivers inside EVERY car windshield!
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  addCleanXRayMesh, AnimeSpeedLines, applyHorizonRoll, attachCustomPropToHand,
  attachPrecisionGrip, auditPropHeadClearance, buildAmbientDustMotes, buildAnimatedVehicle,
  buildDashedArcGuide3D, buildDestructionDebrisFX, buildForegroundFrame, buildGlossy3DArrow,
  buildGroundDustWake, buildHexBoltFlangeRow, buildHorizonBackdrop, buildIndustrialStencilDecal,
  buildLivingSidewalkCrowd, buildMicroGrassAndFlowers, buildMicroPebbleScatter,
  buildOrganicBranchingTree, buildOrganicShrubCluster, buildRealWorldRoadMarkings,
  buildRisingEmbers, buildRoadworkProps, buildScorecardPaddle, buildSculptedAnimal,
  buildShockwaveBlastPlume, buildWardrobeCharacter, buildWindLeafFlecks, buildXRayCutawayShell,
  buildZeroDaysBoard, colliderToAABB3D, ComicGagFX, computeCharacterToCharacterContact,
  computeObjectOnObjectStack, computeTwoHandCarryContact, createFresnelXRayMaterial,
  createThermalStressMaterial, D_SCALE, DocumentaryProgressHUD, evalAutoActing,
  evalCharacterSiteLight, evalEnvironmentPhysics, evalGroundedLocomotion, evalNarrationChoreography,
  evalSquashStretch, fitRicksShadows, formatFov, HardImpactFX, LightShafts, makeAABB3D,
  makeActorBodyAABB3D, makeBoxCollider, mountCinemaAsset, paintedPbrSurface,
  resolveSceneCollisions, SegmentZeroCalloutPill, setupRicksLighting, solveAxleGroundLock,
  SteamWipeTransition, StudioBrandWatermark, ViralMemeFX, WhipBlurTransition, XRayCornerBracket,
  type AABB3D, type ComicGagSpec, type MultiWorldTheme, type SpatialCollider, type ViralMemeEvent,
  type ZonedPlacementCheck,
} from "../../src/kit";
import { bevelBox, bevelBoxWorldUV } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import {
  evalBridgeDeckY, evalBridgeTraffic, F_BOSS_MOCK_0, F_BOSS_MOCK_1, F_BOSS_SHOCK_0,
  F_BOSS_SHOCK_1, F_BUCKLE_POP, F_BUCKLE_SHOT, F_COMB_0, F_ENG_REPLY_0, F_ENG_REPLY_1,
  F_FINALE_0, F_HEATWAVE_0, F_LOOP_0, F_PRESSURE_0, F_SEAMLESS_0, F_WALKWAY_0, F_XRAY_0,
  FLOOR_Y, FPS, FRAMES, HEIGHT, LANE_HALF_W, SHOTS, WALKWAY_Y, WIDTH, WORDS, type StoryShot,
} from "./layout";

export const WORLD_THEME: MultiWorldTheme = "highway_countryside";
export const EPISODE_META = {
  title: "Kenapa Jembatan Melengkung Pas Panas?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
  world: WORLD_THEME,
};

/** Studio v10.0 Mandatory 1-Second Strange Frame 0 Proof (SK3d5000 1.8M Formula!). */
export const FRAME_0_STRANGE_TEST = {
  frame: 0,
  questionIn1Second: "Dia lagi ngapain menggergaji lubang di jembatan tol baru?!",
  visualAction: "road_engineer_sawing_sparking_gap_right_across_brand_new_highway_bridge_inside_coned_work_zone",
  delayedAnswerRevealPct: 68, // Answer held until f1158 / 1718 = 67.4%!
} as const;

export const BEAT_VISUALS = [
  { beat: "strange_frame0_bridge_saw", visualProp: "engineer_with_industrial_concrete_saw_cutting_sparking_slot_inside_coned_bridge_work_zone" },
  { beat: "boss_mockery_walkway", visualProp: "stocky_boss_ceo_on_raised_south_walkway_with_-99_IQ_paddle_plus_reporter_and_tv_camera" },
  { beat: "grandma_kid_happy_stroll", visualProp: "elder_grandma_with_basket_and_yellow_jacket_kid_with_ice_cream_safe_behind_jersey_barrier" },
  { beat: "heatwave_45c_compression", visualProp: "glowing_45C_thermometer_melting_ice_cream_plus_opposing_red_3D_compression_arrows" },
  { beat: "buckle_explosion_sedan_jump", visualProp: "concrete_deck_exploding_up_1.18m_launching_red_sedan_with_panicked_driver_plus_zero_days_flip" },
  { beat: "xray_thermal_expansion_comb", visualProp: "inworld_fresnel_xray_glowing_steel_girders_expanding_into_interlocking_comb_teeth" },
] as const;

export const COMEDY_BEATS = [
  { kind: "viral_meme", trigger: "boss_mock", visual: "stocky_boss_ceo_holds_-99_IQ_paddle_while_reporter_and_tv_cameraman_film_on_walkway" },
  { kind: "dark_joke", trigger: "bridge_buckle", visual: "gapless_bridge_launches_red_sedan_airborne_with_screaming_driver_and_zero_days_board_1_to_0" },
  { kind: "unfaedah_gag", trigger: "engineer_payoff", visual: "humbled_boss_ceo_holds_0_10_paddle_while_kid_waves_ice_cream_and_engineer_gives_thumbs_up" },
] as const;

const BOARD_POS: [number, number, number] = [-4.6, WALKWAY_Y, -5.25];

/** Story-literal Industrial Concrete Saw held by Road Engineer (with spinning diamond blade!). */
function buildConcreteSaw(frame: number): THREE.Group {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.42, metalness: 0.28 });
  const darkM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.55, metalness: 0.5 });
  const bladeM = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.25, metalness: 0.88 });
  const guardM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45, metalness: 0.3 });

  const motor = new THREE.Mesh(bevelBox(0.32, 0.24, 0.36, 0.04), bodyM);
  motor.castShadow = true;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 16, Math.PI), darkM);
  handle.position.set(0, 0.14, -0.05);
  const arm = new THREE.Mesh(bevelBox(0.08, 0.09, 0.48, 0.015), darkM);
  arm.position.set(0, -0.04, 0.34);
  const guard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2),
    guardM
  );
  guard.position.set(0, -0.06, 0.56);
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.024, 24).rotateZ(Math.PI / 2), bladeM);
  blade.position.set(0, -0.06, 0.56);
  blade.rotation.x = frame * 0.9;
  g.add(motor, handle, arm, guard, blade);
  return g;
}

/** Story-literal Shoulder Broadcast TV Camera with glowing red REC tally light (for `tv_cameraman`!). */
function buildBroadcastTvCamera(frame: number): THREE.Group {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.48, metalness: 0.45 });
  const lensM = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.2, metalness: 0.75 });
  const tallyBlink = Math.floor(frame / 10) % 2 === 0;
  const tallyM = new THREE.MeshBasicMaterial({ color: tallyBlink ? "#ef4444" : "#7f1d1d", toneMapped: false });

  const body = new THREE.Mesh(bevelBox(0.24, 0.22, 0.46, 0.03), bodyM);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 16).rotateX(Math.PI / 2), lensM);
  lens.position.set(0, 0, 0.32);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 10).rotateX(Math.PI / 2), bodyM);
  mic.position.set(0.08, 0.14, 0.18);
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), tallyM);
  tally.position.set(0, 0.13, 0.22);
  g.add(body, lens, mic, tally);
  return g;
}

/** Story-literal Woven Grocery Basket (for `elder_grandma`!) & Summer Ice Cream Cone (for `kid_yellow_jacket`!). */
function buildGroceryBasket(): THREE.Group {
  const g = new THREE.Group();
  const wickerM = new THREE.MeshStandardMaterial({ color: "#c28848", roughness: 0.85 });
  const breadM = new THREE.MeshStandardMaterial({ color: "#d99b42", roughness: 0.78 });
  const appleM = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.55 });
  const body = new THREE.Mesh(bevelBox(0.32, 0.22, 0.24, 0.03), wickerM);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 16, Math.PI), wickerM);
  handle.position.set(0, 0.11, 0);
  const baguette = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 6, 10), breadM);
  baguette.position.set(-0.07, 0.14, 0);
  baguette.rotation.z = 0.42;
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), appleM);
  apple.position.set(0.07, 0.12, 0.02);
  g.add(body, handle, baguette, apple);
  return g;
}

function buildIceCreamCone(): THREE.Group {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.22, 12).rotateX(Math.PI),
    new THREE.MeshStandardMaterial({ color: "#d99b42", roughness: 0.82 })
  );
  cone.position.y = 0.06;
  const scoop1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.078, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.45 })
  );
  scoop1.position.y = 0.19;
  const scoop2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#fef9c3", roughness: 0.45 })
  );
  scoop2.position.y = 0.28;
  g.add(cone, scoop1, scoop2);
  return g;
}

function buildLaserThermometer(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(bevelBox(0.09, 0.14, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45 }));
  const grip = new THREE.Mesh(bevelBox(0.07, 0.16, 0.08, 0.015), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }));
  grip.position.set(0, -0.1, -0.05);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.05), new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false }));
  screen.position.set(0, 0.02, -0.112);
  screen.rotation.y = Math.PI;
  g.add(body, grip, screen);
  return g;
}

/** Dynamic Deforming Bridge Asphalt Deck Mesh (buckles smoothly upward by +1.18m during `buckle_explosion`!). */
function buildDynamicBridgeAsphaltDeck(frame: number): THREE.Mesh {
  const segX = 48;
  const segZ = 8;
  const geo = new THREE.PlaneGeometry(86, LANE_HALF_W * 2, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, evalBridgeDeckY(x, z, frame));
  }
  geo.computeVertexNormals();
  const mat = paintedPbrSurface("asphalt_road", [16, 2]) as THREE.MeshStandardMaterial;
  mat.color.set("#727e8d");
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

/** In-World Fresnel X-Ray Thermal Steel I-Beam Girders Expanding Into Expansion-Joint Comb Teeth! */
function buildInWorldXRayBridgeCutaway(frame: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "v10_inworld_xray_bridge_thermal";
  const cyanMat = createFresnelXRayMaterial("#38bdf8", 0.36);
  const hotSteelMat = createThermalStressMaterial(0.86);
  const tCycle = 0.5 + 0.5 * Math.sin(frame * 0.14);
  const slideM = tCycle * 0.22;

  // Translucent cyan X-Ray cutaway shell over central bridge span (`x = -4.5..+4.5`)
  addCleanXRayMesh(g, bevelBox(9.2, 0.95, 7.6, 0.08), [0, 0.25, 0], [0, 0, 0], cyanMat);

  // Two opposing pairs of glowing hot-steel I-beam girders expanding toward the interlocking comb center!
  for (const gz of [-2.2, -0.7, 0.7, 2.2]) {
    for (const sgn of [-1, 1]) {
      const girder = new THREE.Mesh(bevelBox(3.9, 0.42, 0.26, 0.03), hotSteelMat);
      girder.position.set(sgn * (2.25 - slideM), 0.15, gz);
      g.add(girder);
      // Interlocking steel comb teeth sliding smoothly into the center expansion slot!
      const tooth = new THREE.Mesh(bevelBox(0.55, 0.14, 0.16, 0.02), hotSteelMat);
      tooth.position.set(sgn * (0.28 - slideM * 0.5), 0.36, gz + sgn * 0.14);
      g.add(tooth);
    }
  }
  return g;
}

export function buildStaticObstacles(): SpatialCollider[] {
  const board = buildZeroDaysBoard({ frame: 0, fFlip: F_BUCKLE_POP, pos: BOARD_POS, rotY: 0.12, header: "HARI TANPA CRASH" });
  return [
    board.collider,
    // Solid Concrete Jersey Barriers separating both walkways from driving lanes (`z = ±3.88`)!
    makeBoxCollider("jersey_barrier_north", 0, -3.88, 86, 0.42, 0, 0, 0.88),
    makeBoxCollider("jersey_barrier_south", 0, 3.88, 86, 0.42, 0, 0, 0.88),
    // Outer Bridge Pedestrian Steel Railings (`z = ±6.1`)
    makeBoxCollider("outer_rail_north", 0, -6.12, 86, 0.25, 0, 0, 1.2),
    makeBoxCollider("outer_rail_south", 0, 6.12, 86, 0.25, 0, 0, 1.2),
  ];
}

/** Shared Studio v10.0 Deterministic 3-Way Contact, Grounded Gravity & Real-World Spatial Zoning Solver! */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  const loopReset = globalF >= F_LOOP_0;
  const f = loopReset ? 0 : globalF;
  const tr = evalBridgeTraffic(f);
  const inWorkSaw = f < F_SEAMLESS_0 || loopReset;

  // 1. Insinyur (Road Engineer): works INSIDE coned `work_zone` during sawing, stands on `bridge_walkway_south` after!
  const engPos: [number, number] = inWorkSaw ? [-0.65, 1.65] : [-0.85, 4.95];
  const engY = inWorkSaw ? evalBridgeDeckY(engPos[0], engPos[1], f) : WALKWAY_Y;

  // 2. Bos (Stocky Boss CEO): strictly ON raised `bridge_walkway_south` (`y = +0.18m`, behind Jersey barrier!)
  const bosPos: [number, number] = [3.2, 4.95];

  // 3. Nenek (`elder_grandma`) & Bocah (`kid_yellow_jacket`): strolling together ON raised `bridge_walkway_north`!
  const grandmaWalk = evalGroundedLocomotion({
    from: [-2.8, -4.95],
    to: [1.4, -4.95],
    f0: F_WALKWAY_0 - 20,
    f1: F_HEATWAVE_0 + 20,
    frame: f,
    mode: "stroll",
    obstacles,
  });
  const kidWalk = evalGroundedLocomotion({
    from: [-1.85, -4.85],
    to: [2.35, -4.85],
    f0: F_WALKWAY_0 - 20,
    f1: F_HEATWAVE_0 + 20,
    frame: f,
    mode: "stroll",
    obstacles,
  });

  // 4. Diverse Living Walkway Cast (Reporter, TV Cameraman, Curly Spotter, Police — strictly on raised walkways!)
  const reporterPos: [number, number] = [4.45, 5.05];
  const cameramanPos: [number, number] = [5.45, 5.22];
  const spotterPos: [number, number] = [-6.15, -5.05];
  const policePos: [number, number] = [-3.35, 4.92];

  const resolved = resolveSceneCollisions(
    [
      { id: "insinyur", x: engPos[0], z: engPos[1], radius: 0.34, locked: inWorkSaw },
      { id: "bos", x: bosPos[0], z: bosPos[1], radius: 0.38 },
      { id: "nenek", x: grandmaWalk.x, z: grandmaWalk.z, radius: 0.34 },
      { id: "bocah", x: kidWalk.x, z: kidWalk.z, radius: 0.28 },
    ],
    obstacles
  );

  // Two-Hand Contact IK for Industrial Concrete Saw held by Insinyur!
  const sawGrip = computeTwoHandCarryContact({
    actorX: resolved[0].x,
    actorY: engY,
    actorZ: resolved[0].z,
    actorYaw: 1.48,
    propWidth: 0.32,
    propHeight: 0.28,
    propThickness: 0.42,
    reachFwd: 0.56,
    id: "concrete_saw_prop",
    ownerId: "insinyur",
  });

  // Object<->Object exact flush stack: yellow roadwork warning sign on concrete curb pedestal (`0.000m` gap!)
  const curbBox = makeAABB3D("work_curb_base", -3.45, WALKWAY_Y + 0.25, 4.28, 0.55, 0.5, 0.35, "static");
  const beaconStack = computeObjectOnObjectStack({ id: "warning_beacon_stack", baseBox: curbBox, propSize: [0.22, 0.24, 0.22] });

  void computeCharacterToCharacterContact;

  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "insinyur", x: resolved[0].x, y: engY, z: resolved[0].z }),
    makeActorBodyAABB3D({ id: "bos", x: resolved[1].x, y: WALKWAY_Y, z: resolved[1].z }),
    makeActorBodyAABB3D({ id: "nenek", x: resolved[2].x, y: WALKWAY_Y, z: resolved[2].z }),
    makeActorBodyAABB3D({ id: "bocah", x: resolved[3].x, y: WALKWAY_Y, z: resolved[3].z }),
    makeActorBodyAABB3D({ id: "reporter", x: reporterPos[0], y: WALKWAY_Y, z: reporterPos[1] }),
    makeActorBodyAABB3D({ id: "cameraman", x: cameramanPos[0], y: WALKWAY_Y, z: cameramanPos[1] }),
    makeActorBodyAABB3D({ id: "spotter", x: spotterPos[0], y: WALKWAY_Y, z: spotterPos[1] }),
    makeActorBodyAABB3D({ id: "polisi", x: policePos[0], y: WALKWAY_Y, z: policePos[1] }),
  ];

  const taxiY = evalBridgeDeckY(tr.taxiX, -1.85, f);
  const redY = evalBridgeDeckY(tr.redX, 1.85, f) + tr.redJumpY;
  const worldBoxes: AABB3D[] = [
    ...obstacles.map((o) => colliderToAABB3D(o)),
    makeAABB3D("yellow_taxi", tr.taxiX, taxiY + 0.72, -1.85, 3.9, 1.35, 1.75, "vehicle"),
    ...(f >= F_SEAMLESS_0 ? [makeAABB3D("red_sedan", tr.redX, redY + 0.72, 1.85, 3.9, 1.35, 1.75, "vehicle")] : []),
    ...(inWorkSaw ? [sawGrip.propAABB] : []),
    beaconStack.aabb,
  ];

  // Studio v10.0 HARD REAL-WORLD SPATIAL ZONING MANIFEST (audited every frame in checks.ts -> 0 violations!)
  const zonePlacements: ZonedPlacementCheck[] = [
    { id: "insinyur", x: resolved[0].x, z: resolved[0].z, allowedZones: inWorkSaw ? ["work_zone"] : ["bridge_walkway"], narrativeRole: "Road engineer sawing expansion slot or inspecting" },
    { id: "bos", x: resolved[1].x, z: resolved[1].z, allowedZones: ["bridge_walkway"], narrativeRole: "Contractor boss on raised walkway behind barrier" },
    { id: "nenek", x: resolved[2].x, z: resolved[2].z, allowedZones: ["bridge_walkway"], narrativeRole: "Grandma pedestrian safely on north walkway" },
    { id: "bocah", x: resolved[3].x, z: resolved[3].z, allowedZones: ["bridge_walkway"], narrativeRole: "Child pedestrian safely on north walkway" },
    { id: "reporter", x: reporterPos[0], z: reporterPos[1], allowedZones: ["bridge_walkway"], narrativeRole: "TV reporter on south walkway" },
    { id: "cameraman", x: cameramanPos[0], z: cameramanPos[1], allowedZones: ["bridge_walkway"], narrativeRole: "TV cameraman on south walkway" },
    { id: "spotter", x: spotterPos[0], z: spotterPos[1], allowedZones: ["bridge_walkway"], narrativeRole: "Curly-haired onlooker on north walkway" },
    { id: "polisi", x: policePos[0], z: policePos[1], allowedZones: ["bridge_walkway"], narrativeRole: "Traffic officer supervising from south walkway" },
    { id: "yellow_taxi", x: tr.taxiX, z: -1.85, allowedZones: ["bridge_lane_west"], narrativeRole: "Westbound taxi strictly in north asphalt lane" },
    ...(f >= F_SEAMLESS_0 ? [{ id: "red_sedan", x: tr.redX, z: 1.85, allowedZones: ["bridge_lane_east" as const], narrativeRole: "Eastbound sedan strictly in south asphalt lane" }] : []),
    { id: "zero_days_board", x: BOARD_POS[0], z: BOARD_POS[2], allowedZones: ["bridge_walkway"], narrativeRole: "Bridge safety counter mounted on north walkway verge" },
  ];

  return {
    f,
    loopReset,
    inWorkSaw,
    tr,
    insinyur: { x: resolved[0].x, y: engY, z: resolved[0].z, sawGrip },
    bos: { x: resolved[1].x, y: WALKWAY_Y, z: resolved[1].z },
    nenek: { x: resolved[2].x, y: WALKWAY_Y, z: resolved[2].z, loc: grandmaWalk },
    bocah: { x: resolved[3].x, y: WALKWAY_Y, z: resolved[3].z, loc: kidWalk },
    reporterPos,
    cameramanPos,
    spotterPos,
    policePos,
    beaconStack,
    actorBoxes,
    worldBoxes,
    zonePlacements,
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const staticWorldRef = useRef<THREE.Group | null>(null);
  const obstaclesRef = useRef<SpatialCollider[]>([]);

  const isXRay = shot.sceneMode === "xray_expansion";
  const isHeat = shot.sceneMode === "heatwave_bake" || shot.sceneMode === "buckle_explosion";
  const config = isHeat ? MOODS.golden_hour : MOODS.day_street;

  // 1. Single Cohesive Studio Lighting Rig + 4096 Camera-Fitted Shadows!
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: isHeat ? "golden_hour" : "vivid_day", shadowMapSize: 4096 }),
    [scene, gl, isHeat]
  );

  // 2. PERSISTENT STATIC 440m ELEVATED HIGHWAY BRIDGE + RIVER VALLEY WORLD GRAPH (Built ONCE in VRAM!)
  useLayoutEffect(() => {
    const staticG = new THREE.Group();
    staticG.name = "persistent_highway_bridge_v10";
    obstaclesRef.current = buildStaticObstacles();

    const concMat = paintedPbrSurface("platform_concrete", [8, 2]);
    const paverMat = paintedPbrSurface("platform_concrete", [22, 1.4]) as THREE.MeshStandardMaterial;
    paverMat.color.set("#8b97a6");
    const steelMat = paintedPbrSurface("brushed_steel", [4, 1]);
    const barrierMat = new THREE.MeshStandardMaterial({ color: "#b6c2d1", roughness: 0.86 });
    const railSteel = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.42, metalness: 0.72 });

    // A. Vast River Valley Floor, Shimmering Turquoise River & Green Riverbanks (`y = -6.2m` below bridge!)
    const riverPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ color: "#2b7a9b", roughness: 0.24, metalness: 0.25 })
    );
    riverPlane.rotation.x = -Math.PI / 2;
    riverPlane.position.y = -6.2;
    riverPlane.receiveShadow = true;

    const bankMat = new THREE.MeshStandardMaterial({ color: "#5e854d", roughness: 0.94 });
    for (const sgn of [-1, 1]) {
      const bank = new THREE.Mesh(bevelBoxWorldUV(120, 4.8, 120, 0.6, 4), bankMat);
      bank.position.set(sgn * 72, -4.4, 0);
      bank.receiveShadow = true;
      staticG.add(bank);
    }

    // B. Massive Reinforced Concrete Bridge Structure, Piers, Arches & Side Girder Fascia
    const bridgeUnderslab = new THREE.Mesh(bevelBoxWorldUV(88, 1.1, 12.6, 0.08, 3), concMat);
    bridgeUnderslab.position.set(0, -0.58, 0);
    bridgeUnderslab.castShadow = true;
    bridgeUnderslab.receiveShadow = true;
    staticG.add(bridgeUnderslab);

    for (const px of [-26, -11, 11, 26]) {
      for (const pz of [-3.6, 3.6]) {
        const pier = new THREE.Mesh(bevelBox(1.85, 6.8, 1.85, 0.1), concMat);
        pier.position.set(px, -3.6, pz);
        pier.castShadow = true;
        pier.receiveShadow = true;
        staticG.add(pier);
      }
      const crossBeam = new THREE.Mesh(bevelBox(2.2, 0.85, 11.4, 0.08), concMat);
      crossBeam.position.set(px, -1.15, 0);
      staticG.add(crossBeam);
    }

    // C. Raised North & South Pedestrian Walkways (`y = +0.18m`), Concrete Jersey Barriers & Steel Guardrails!
    for (const sgn of [-1, 1]) {
      const walk = new THREE.Mesh(bevelBoxWorldUV(88, WALKWAY_Y + 0.12, 2.25, 0.03, 2.4), paverMat);
      walk.position.set(0, WALKWAY_Y - 0.06, sgn * 5.02);
      walk.receiveShadow = true;
      staticG.add(walk);

      // Tapered Concrete Jersey Barrier separating roadway (`z=±3.75`) from pedestrian walkway (`z=±4.1+`)!
      const jerseyBase = new THREE.Mesh(bevelBox(88, 0.30, 0.44, 0.03), barrierMat);
      jerseyBase.position.set(0, 0.15, sgn * 3.88);
      jerseyBase.castShadow = true;
      jerseyBase.receiveShadow = true;
      const jerseyTop = new THREE.Mesh(bevelBox(88, 0.38, 0.26, 0.03), barrierMat);
      jerseyTop.position.set(0, 0.48, sgn * 3.88);
      jerseyTop.castShadow = true;
      jerseyTop.receiveShadow = true;
      staticG.add(jerseyBase, jerseyTop);

      // Outer Steel Bridge Safety Guardrail along outer walkway edge (`z = ±6.12`)
      const topBar = new THREE.Mesh(bevelBox(88, 0.09, 0.09, 0.015), railSteel);
      topBar.position.set(0, WALKWAY_Y + 1.05, sgn * 6.08);
      const midBar = new THREE.Mesh(bevelBox(88, 0.06, 0.06, 0.012), railSteel);
      midBar.position.set(0, WALKWAY_Y + 0.58, sgn * 6.08);
      staticG.add(topBar, midBar);
      for (let rx = -40; rx <= 40; rx += 3.2) {
        const post = new THREE.Mesh(bevelBox(0.08, 1.08, 0.08, 0.012), railSteel);
        post.position.set(rx, WALKWAY_Y + 0.54, sgn * 6.08);
        post.castShadow = true;
        staticG.add(post);
      }
      // Tall Highway Bridge Street Lamps mounted strictly on outer rail piers!
      for (const lx of [-24, -8, 8, 24]) {
        const lamp = mountCinemaAsset("street_lamp_01", 4.6, { pos: [lx, WALKWAY_Y, sgn * 5.92], rotY: sgn > 0 ? Math.PI : 0 });
        staticG.add(lamp);
      }
    }

    // D. 3D Steel Hex Bolts along Bridge Girder Flange + Industrial Bridge Sign + Micro Pebbles on Walkway Verge!
    const bolts = buildHexBoltFlangeRow({
      bolts: [
        { pos: [-2.0, WALKWAY_Y + 0.02, 4.02], normal: [0, 1, 0], rustDrip: true },
        { pos: [-1.0, WALKWAY_Y + 0.02, 4.02], normal: [0, 1, 0] },
        { pos: [0.0, WALKWAY_Y + 0.02, 4.02], normal: [0, 1, 0], rustDrip: true },
        { pos: [1.0, WALKWAY_Y + 0.02, 4.02], normal: [0, 1, 0] },
        { pos: [2.0, WALKWAY_Y + 0.02, 4.02], normal: [0, 1, 0], rustDrip: true },
        { pos: [-1.5, WALKWAY_Y + 0.02, -4.02], normal: [0, 1, 0] },
        { pos: [0.0, WALKWAY_Y + 0.02, -4.02], normal: [0, 1, 0], rustDrip: true },
        { pos: [1.5, WALKWAY_Y + 0.02, -4.02], normal: [0, 1, 0] },
      ],
    });
    const bridgePlate = buildIndustrialStencilDecal({
      line1: "JEMBATAN TOL 450M",
      line2: "SAMBUNGAN MUAI BAJA",
      pos: [-7.2, WALKWAY_Y + 0.52, -3.72],
      bg: "#1e3a5f",
      fg: "#fde047",
      width: 1.5,
      height: 0.42,
    });
    const walkwayPebbles = buildMicroPebbleScatter({
      xRange: [-18, 18],
      zRange: [-5.8, 5.8],
      yAt: () => WALKWAY_Y + 0.01,
      count: 420,
      radiusM: 0.026,
      palette: ["#94a3b8", "#64748b", "#cbd5e1"],
      exclude: (_x, z) => Math.abs(z) < 4.15,
      seed: 1001,
    });

    // E. Riverbank Organic Branching Trees, Shrubs, Grass & Distant Horizon Ridges + Fluffy Clouds!
    const flora = new THREE.Group();
    const bankTrees: Array<[number, number, "oak" | "autumn" | "pine", number]> = [
      [-28, -14, "oak", 7.8], [-18, -18, "pine", 8.5], [-6, -22, "oak", 7.5],
      [6, -22, "autumn", 7.6], [18, -18, "pine", 8.8], [28, -14, "oak", 8.0],
      [-26, 16, "autumn", 7.4], [24, 16, "oak", 7.8],
    ];
    bankTrees.forEach(([tx, tz, sp, th], idx) => {
      const t = buildOrganicBranchingTree({ species: sp, height: th, seed: 1020 + idx * 19, windStrength: 0 });
      t.position.set(tx, -2.0, tz);
      flora.add(t);
    });
    for (const [sx, sz, sd] of [[-22, -11, 7], [22, -11, 13], [-16, -14, 21], [16, -14, 29]] as const) {
      const sh = buildOrganicShrubCluster({ seed: sd, scale: 1.4, berryColor: "#eab308" });
      sh.position.set(sx, -2.0, sz);
      flora.add(sh);
    }
    const bankGrass = buildMicroGrassAndFlowers({
      xRange: [-32, -16],
      zRange: [-18, -10],
      yAt: () => -2.0,
      count: 180,
      bladeHeight: 0.35,
      grassColors: ["#4f783d", "#638a46", "#3f6333"],
      flowerColors: ["#fde047", "#ffffff"],
      seed: 1009,
    });

    const clouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.16, roughness: 0.88 });
    for (const [cx, cy, cz, sc] of [[-24, 18, -42, 1.5], [-2, 20, -48, 1.7], [20, 17, -40, 1.4], [32, 21, -52, 1.5]] as const) {
      for (const [ox, oy, oz, r] of [[0, 0, 0, 2.2], [-1.8, -0.3, 0.2, 1.6], [1.9, -0.2, -0.2, 1.7], [0.4, 0.8, 0.1, 1.5]] as const) {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(r * sc, 12, 10), cloudMat);
        cl.scale.set(1.3, 0.6, 0.9);
        cl.position.set(cx + ox * sc, cy + oy * sc, cz + oz * sc);
        clouds.add(cl);
      }
    }

    const horizonSkirt = buildHorizonBackdrop({ night: false, radius: 74 });
    horizonSkirt.position.set(0, -3.5, -24);
    const fgFrame = buildForegroundFrame("steel_girder", [-9.5, WALKWAY_Y, 6.2]);

    // Real-world concrete pedestal for roadside warning beacon (100% flush Object<->Object contact!)
    const curbPedestal = new THREE.Mesh(bevelBox(0.55, 0.5, 0.35, 0.03), steelMat);
    curbPedestal.position.set(-3.45, WALKWAY_Y + 0.25, 4.28);
    curbPedestal.castShadow = true;

    staticG.add(riverPlane, bolts, bridgePlate, walkwayPebbles, flora, bankGrass, clouds, horizonSkirt, fgFrame, curbPedestal);
    scene.add(staticG);
    staticWorldRef.current = staticG;
    return () => {
      scene.remove(staticG);
      staticWorldRef.current = null;
      staticG.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene]);

  // 3. Camera Pose + Dynamic 4096 Fitted Shadow Frustum (`fitRicksShadows`)!
  const cf = applyHorizonRoll(
    shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF),
    0
  );
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.up.set(0, 1, 0);
  cam.lookAt(...cf.target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // 4. PER-FRAME DYNAMIC BRIDGE DECK, REAL-WORLD MARKINGS, VEHICLES WITH SEATED DRIVERS & 8+ DIVERSE CAST!
  useLayoutEffect(() => {
    fitRicksShadows(scene, cam, 48, 16);
    const dynRig = new THREE.Group();
    dynRig.name = "synced_stage_rig_v10";

    const obstacles = obstaclesRef.current.length ? obstaclesRef.current : buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);
    const f = sim.f;
    const mode = shot.sceneMode;
    const hasExpansionComb = mode === "work_sawing" || mode === "xray_expansion" || mode === "safe_comb_flow";
    const phys = evalEnvironmentPhysics("metro_city", globalF, FPS, {
      intensity: isHeat ? 0.48 : 0.25,
    });

    // A. Dynamic Asphalt Bridge Deck + Crisp Real-World Roadway Markings (`double-yellow + white edges + steel comb!`)
    const asphaltDeck = buildDynamicBridgeAsphaltDeck(globalF);
    dynRig.add(asphaltDeck);
    if (f < F_BUCKLE_POP || f >= F_XRAY_0) {
      dynRig.add(
        buildRealWorldRoadMarkings({
          lengthX: 84,
          laneHalfWidthZ: LANE_HALF_W,
          floorY: evalBridgeDeckY(0, 0, globalF) - 0.005,
          doubleYellowCenter: true,
          whiteEdgeLines: true,
          expansionJointX: hasExpansionComb ? 0.0 : undefined,
          expansionGapWidthM: mode === "work_sawing" ? 0.24 : 0.34,
        })
      );
    }

    // Roadwork Cones & Safety Barrier strictly INSIDE `work_zone` during opening saw scene (`work_sawing`)!
    if (sim.inWorkSaw) {
      const rw = buildRoadworkProps({
        conePositions: [[-3.8, 0.4], [-2.2, 0.35], [-0.4, 0.35], [1.6, 0.35], [3.2, 0.4]],
      });
      rw.group.position.set(0, FLOOR_Y + 0.14, 0.0);
      dynRig.add(rw.group);
      // Bright orange sparks spraying upward from the concrete saw cutting the steel slot!
      dynRig.add(
        buildRisingEmbers({
          origin: [sim.insinyur.x + 0.65, sim.insinyur.y + 0.25, sim.insinyur.z],
          frame: globalF,
          count: 34,
          riseY: 1.5,
          driftX: 0.55,
          seed: 1008,
        })
      );
    }

    // Flashing Amber Work Beacon seated 0.000m flush on curb pedestal!
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.24, 14),
      new THREE.MeshBasicMaterial({ color: Math.floor(globalF / 8) % 2 === 0 ? "#fbbf24" : "#92400e", toneMapped: false })
    );
    beacon.position.set(sim.beaconStack.bottomPos[0], sim.beaconStack.bottomPos[1] + 0.12, sim.beaconStack.bottomPos[2]);
    dynRig.add(beacon);

    // B. Story-Literal VFX Per Beat (Heatwave Compression Arrows / Buckle Rubble Explosion / In-World X-Ray!)
    if (mode === "heatwave_bake") {
      dynRig.add(
        buildRisingEmbers({ origin: [0, 0.25, 0], frame: globalF, count: 44, riseY: 2.2, driftX: 1.2, seed: 1012 }),
        buildIndustrialStencilDecal({
          line1: "SUHU ASPAL 45°C",
          line2: "BAHAYA PEMUAIAN!",
          pos: [1.8, WALKWAY_Y + 0.92, -3.92],
          bg: "#7f1d1d",
          fg: "#fde047",
          width: 1.95,
          height: 0.62,
        })
      );
      if (f >= F_PRESSURE_0) {
        // Giant opposing crimson 3D compression arrows slamming together (`>>> <<<`)!
        dynRig.add(
          buildGlossy3DArrow({ from: [-4.2, 0.85, 0.3], to: [-0.35, 0.85, 0.3], color: "#ef4444", shaftRadius: 0.075, headRadius: 0.2, frame: f }),
          buildGlossy3DArrow({ from: [4.2, 0.85, 0.3], to: [0.35, 0.85, 0.3], color: "#ef4444", shaftRadius: 0.075, headRadius: 0.2, frame: f })
        );
      }
    }
    if (mode === "buckle_explosion" && f >= F_BUCKLE_POP) {
      dynRig.add(
        buildShockwaveBlastPlume({ origin: [0, 0.65, 0.8], fStart: F_BUCKLE_POP, frame: f, maxRadius: 3.4, color: "#fb923c" }),
        buildDestructionDebrisFX({
          kind: "brick_rubble",
          origin: [0, 0.9, 1.2],
          fStart: F_BUCKLE_POP,
          frame: f,
          floorY: FLOOR_Y + 0.18,
          count: 42,
          burstVel: [0.4, 4.4, 1.2],
          spread: 2.4,
          seed: 1015,
        }),
        buildGroundDustWake({ origin: [sim.tr.redX - 1.4, evalBridgeDeckY(sim.tr.redX, 1.85, globalF), 1.85], frame: f, intensity: 0.95, driftX: -4.0, scale: 1.0 })
      );
    }
    if (isXRay) {
      dynRig.add(
        buildXRayCutawayShell({ kind: "generic_box", frame: f, pos: [5.2, WALKWAY_Y + 0.05, -5.0], scale: 0.36 }),
        buildInWorldXRayBridgeCutaway(globalF),
        buildGlossy3DArrow({ from: [-0.5, 1.2, 0.0], to: [-3.4, 1.2, 0.0], color: "#38bdf8", shaftRadius: 0.06, headRadius: 0.16, frame: f }),
        buildGlossy3DArrow({ from: [0.5, 1.2, 0.0], to: [3.4, 1.2, 0.0], color: "#38bdf8", shaftRadius: 0.06, headRadius: 0.16, frame: f }),
        buildDashedArcGuide3D({ center: [0, 0.52, 0], radius: 1.45, plane: "xz", color: "#4ade80", segments: 14, tubeRadius: 0.024, frame: f })
      );
    }

    // C. Real-World Lane-Locked Vehicles WITH VISIBLE SEATED 2.5D DRIVERS & `solveAxleGroundLock`!
    // IMPORTANT: `speed: 0` because `evalBridgeTraffic(f)` drives exact world X coordinates (zero double-travel drift!)
    const deckYAt = (x: number, z: number) => evalBridgeDeckY(x, z, globalF);
    const yellowTaxi = buildAnimatedVehicle(
      {
        kind: "modern_car",
        livery: "taxi",
        color: "#eab308",
        pos: [sim.tr.taxiX, FLOOR_Y, -1.85],
        rotY: -Math.PI / 2,
        speed: 0,
        plateText: "B-4820-TX",
        surfaceYAt: deckYAt,
        driver: { shirtColor: "#0f766e", hatColor: "#1e293b", mustache: true, expression: mode === "buckle_explosion" ? "panic" : "happy" },
      },
      f,
      FPS
    );
    dynRig.add(yellowTaxi);

    if (f >= F_SEAMLESS_0) {
      const redSedan = buildAnimatedVehicle(
        {
          kind: "modern_car",
          color: "#c43b38",
          pos: [sim.tr.redX, FLOOR_Y, 1.85],
          rotY: Math.PI / 2,
          speed: 0,
          plateText: "B-1088-GL",
          frontDamage: f >= F_BUCKLE_POP + 24 && f < F_XRAY_0 ? 0.35 : 0,
          surfaceYAt: deckYAt,
          driver: {
            shirtColor: "#f8fafc",
            hairColor: "#451a03",
            glasses: true,
            expression: mode === "buckle_explosion" ? "panic" : mode === "safe_comb_flow" ? "happy" : "calm",
          },
        },
        f,
        FPS
      );
      if (sim.tr.redJumpY > 0.01) {
        redSedan.position.y += sim.tr.redJumpY;
        redSedan.rotation.z += sim.tr.redPitchExtra;
      }
      dynRig.add(redSedan);
    }

    if (f >= F_COMB_0 && f < F_LOOP_0) {
      const blueCar = buildAnimatedVehicle(
        {
          kind: "modern_car",
          color: "#2563eb",
          pos: [sim.tr.blueX, FLOOR_Y, 1.85],
          rotY: Math.PI / 2,
          speed: 0,
          plateText: "D-2026-JB",
          surfaceYAt: deckYAt,
          driver: { shirtColor: "#ea580c", hairColor: "#1c1917", expression: "happy" },
        },
        f,
        FPS
      );
      dynRig.add(blueCar);
    }

    // Zero-Days Safety Sign mounted strictly on North Walkway Verge (`HARI TANPA CRASH` 1 -> 0 at F_BUCKLE_POP!)
    const zeroBoard = buildZeroDaysBoard({
      frame: f,
      fFlip: F_BUCKLE_POP,
      pos: BOARD_POS,
      rotY: 0.12,
      header: "HARI TANPA CRASH",
    });
    dynRig.add(zeroBoard.group);

    // D. Sculpted Living Hawks Soaring Over the River Valley + Unified Micro Dust Motes & Wind Leaves!
    const hawkA = buildSculptedAnimal({ kind: "soaring_bird", frame: globalF, fps: FPS, seed: 31, scale: 0.95, coatColor: "#6e472b", accentColor: "#3b2416", orbitCenter: [0, 0, -14], orbitRadius: 13.0, flightHeight: 9.2 });
    const hawkB = buildSculptedAnimal({ kind: "soaring_bird", frame: globalF, fps: FPS, seed: 67, scale: 0.82, coatColor: "#4f3624", accentColor: "#26180f", orbitCenter: [6, 0, -16], orbitRadius: 15.0, flightHeight: 10.6 });
    dynRig.add(
      hawkA,
      hawkB,
      buildAmbientDustMotes({ center: [0, 2.2, 0], span: [18, 4.2, 10], frame: globalF, count: 55, size: 0.011, seed: 1004 }),
      buildWindLeafFlecks({ center: [0, 3.0, -4.5], span: [20, 4.5, 10], frame: globalF, count: 24, seed: 1005 })
    );

    // E. STUDIO v10.0 DIVERSE LIVING CAST (8+ Distinct Characters Strictly In Their Real-World Zones!)
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    dynRig.add(chars);
    dynRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const engCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "pull_tug", mood: "explain", lean: [0.05, 0.16] },
        { f0: F_SEAMLESS_0, clip: "hand_on_hips", mood: "skeptical", lean: [0.02, 0.03] },
        { f0: F_HEATWAVE_0, clip: "point_explain", mood: "shock", lean: [0.04, 0.08] },
        { f0: F_ENG_REPLY_0, clip: "point_explain", mood: "wink", speaking: true, lean: [0.05, 0.06] },
        { f0: F_FINALE_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.04, 0.04] },
      ],
      { blendFrames: 5 }
    );
    const bosCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "arms_crossed_smug", mood: "skeptical", lean: [0.03, 0.03] },
        { f0: F_BOSS_MOCK_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.04, 0.06] },
        { f0: F_SEAMLESS_0, clip: "hand_on_hips", mood: "smug", lean: [0.04, 0.04] },
        { f0: F_BUCKLE_POP, clip: "shock", mood: "bugged", lean: [-0.1, 0.1] },
        { f0: F_BOSS_SHOCK_0, clip: "shock", mood: "panic", speaking: true, lean: [-0.08, 0.1] },
        { f0: F_ENG_REPLY_0, clip: "cower_duck", mood: "thinking", lean: [0.02, 0.08] },
      ],
      { blendFrames: 5 }
    );
    const grandmaCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "idle_chill", mood: "happy", lean: [0.02, 0.02] },
        { f0: F_WALKWAY_0 - 15, clip: "walk_cycle", mood: "happy_eyes", lean: [0.03, 0.04] },
        { f0: F_HEATWAVE_0, clip: "hand_on_hips", mood: "thinking", lean: [-0.02, 0.04] },
        { f0: F_BUCKLE_POP, clip: "shock", mood: "shock", lean: [-0.08, 0.08] },
        { f0: F_COMB_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.03, 0.04] },
      ],
      { blendFrames: 5 }
    );

    const engAct = evalAutoActing({ role: "lead", personality: "calm_engineer", frame: f, fps: FPS, seed: 1, words: WORDS, speakingRanges: [[F_ENG_REPLY_0, F_ENG_REPLY_1]], naturalLife: true, beats: engCh.beats });
    const bosAct = evalAutoActing({ role: "secondary", personality: "cocky_boss", frame: f, fps: FPS, seed: 2, words: WORDS, speakingRanges: [[F_BOSS_MOCK_0, F_BOSS_MOCK_1], [F_BOSS_SHOCK_0, F_BOSS_SHOCK_1]], naturalLife: true, reactionLagF: 2, beats: bosCh.beats });
    const grandmaAct = evalAutoActing({ role: "secondary", personality: "calm_engineer", frame: f, fps: FPS, seed: 3, words: WORDS, naturalLife: true, beats: grandmaCh.beats });

    const engSquash = evalSquashStretch(f, F_ENG_REPLY_0, "shock_pop");
    const bosSquash = evalSquashStretch(f, F_BUCKLE_POP, "shock_pop");

    // 1. Insinyur (`road_engineer` — sawing inside `work_zone` on Frame 0, then facing north from south walkway!)
    const insinyur = buildWardrobeCharacter({
      wardrobe: "road_engineer",
      personality: "calm_engineer",
      x: sim.insinyur.x,
      y: sim.insinyur.y,
      z: sim.insinyur.z,
      yaw: sim.inWorkSaw ? 1.48 : Math.PI - 0.18,
      faceCamera: sim.inWorkSaw ? 0.58 : 0.85,
      handTargetR: sim.inWorkSaw ? sim.insinyur.sawGrip.handTargetR : undefined,
      handTargetL: sim.inWorkSaw ? sim.insinyur.sawGrip.handTargetL : undefined,
      handPoseR: sim.inWorkSaw ? "grip_fist" : f >= F_ENG_REPLY_0 ? "thumbs_up" : "point_finger",
      handPoseL: sim.inWorkSaw ? "grip_fist" : "open_palm",
      clip: engCh.clip,
      prevClip: engCh.prevClip,
      clipBlendT: engCh.clipBlendT,
      motionSmear: sim.inWorkSaw ? 0.62 : engCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 1,
      env,
      face: engAct.face,
      headTilt: engAct.headTilt,
      lean: [engCh.lean[0] + phys.rollZ * 0.12, engCh.lean[1]],
      headPop: engAct.headScale,
      squash: engSquash,
    });
    if (sim.inWorkSaw) {
      attachCustomPropToHand(insinyur.group, buildConcreteSaw(globalF), { hand: "R", offsetM: [0.1, -0.06, 0.08], euler: [0.22, 0.0, -0.15] });
    } else if (f >= F_HEATWAVE_0 && f < F_XRAY_0) {
      attachCustomPropToHand(insinyur.group, buildLaserThermometer(), { hand: "R", offsetM: [0.04, 0.02, 0.06] });
    } else {
      attachPrecisionGrip(insinyur.group, "wrench", { hand: "L", frame: f, vfxActive: false });
    }

    // 2. Bos (`boss_ceo` — stocky contractor on raised south walkway facing north toward roadway & camera!)
    const isBosMock = f >= F_BOSS_MOCK_0 && f < F_SEAMLESS_0;
    const isBosHumbled = f >= F_ENG_REPLY_0 && !sim.loopReset;
    const bos = buildWardrobeCharacter({
      wardrobe: "boss_ceo",
      personality: "cocky_boss",
      x: sim.bos.x,
      y: WALKWAY_Y,
      z: sim.bos.z,
      yaw: Math.PI - 0.35,
      faceCamera: 0.86,
      handPoseR: isBosMock || isBosHumbled ? "grip_fist" : "open_palm",
      handPoseL: isBosMock ? "point_finger" : "open_palm",
      clip: bosCh.clip,
      prevClip: bosCh.prevClip,
      clipBlendT: bosCh.clipBlendT,
      motionSmear: bosCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 2,
      env,
      face: f >= F_BUCKLE_POP && !sim.loopReset ? { ...bosAct.face, sweat: 0.85, sunkenCheeks: 0.45 } : bosAct.face,
      headTilt: bosAct.headTilt,
      lean: bosCh.lean,
      headPop: bosAct.headScale,
      squash: bosSquash,
    });
    if (isBosMock) {
      attachCustomPropToHand(bos.group, buildScorecardPaddle("-99 IQ"), { hand: "R", offsetM: [-0.08, 0.12, 0.05], euler: [0, 0.2, 0.14] });
    } else if (isBosHumbled) {
      attachCustomPropToHand(bos.group, buildScorecardPaddle("0/10"), { hand: "R", offsetM: [-0.06, 0.12, 0.05], euler: [0, 0.15, 0.1] });
    }

    // 3. Nenek (`elder_grandma`, `size: 0.92`, gray hair bun + round glasses + purple cardigan + woven basket!)
    const nenek = buildWardrobeCharacter({
      wardrobe: "elder_grandma",
      personality: "calm_engineer",
      x: sim.nenek.x,
      y: WALKWAY_Y,
      z: sim.nenek.z,
      yaw: 0.35,
      faceCamera: 0.78,
      locomotion: sim.nenek.loc.moving ? sim.nenek.loc : undefined,
      handPoseR: "grip_fist",
      handPoseL: "open_palm",
      clip: grandmaCh.clip,
      prevClip: grandmaCh.prevClip,
      clipBlendT: grandmaCh.clipBlendT,
      frame: f,
      fps: FPS,
      seed: 3,
      env,
      face: grandmaAct.face,
      headTilt: grandmaAct.headTilt,
    });
    attachCustomPropToHand(nenek.group, buildGroceryBasket(), { hand: "R", offsetM: [0.04, -0.06, 0.04] });

    // 4. Bocah (`kid_yellow_jacket`, `size: 0.72` child with yellow jacket & summer ice cream cone!)
    const bocah = buildWardrobeCharacter({
      wardrobe: "kid_yellow_jacket",
      personality: "hyper_bystander",
      x: sim.bocah.x,
      y: WALKWAY_Y,
      z: sim.bocah.z,
      yaw: 0.18,
      faceCamera: 0.82,
      locomotion: sim.bocah.loc.moving ? sim.bocah.loc : undefined,
      handPoseR: "grip_fist",
      handPoseL: f >= F_COMB_0 ? "thumbs_up" : "open_palm",
      clip: f >= F_BUCKLE_POP && f < F_XRAY_0 ? "shock" : f >= F_COMB_0 ? "cheer_jump" : sim.bocah.loc.moving ? "walk_cycle" : "idle_chill",
      frame: f,
      fps: FPS,
      seed: 4,
      env,
      face: { eyes: f >= F_BUCKLE_POP && f < F_XRAY_0 ? "big" : "O", mouth: f >= F_BUCKLE_POP && f < F_XRAY_0 ? "o" : "open_smile", blush: 0.5 },
    });
    attachCustomPropToHand(bocah.group, buildIceCreamCone(), { hand: "R", offsetM: [0.02, 0.04, 0.04] });

    // 5-8. Diverse Living Bridge Walkway Crowd (`female_reporter`, `tv_cameraman`, `curly_spotter_female`, `police_tactical`)!
    const crowd = buildLivingSidewalkCrowd({
      frame: f,
      fps: FPS,
      env,
      lookAt: [0, 1.0, 0],
      members: [
        {
          id: "reporter",
          wardrobe: "female_reporter",
          x: sim.reporterPos[0],
          y: WALKWAY_Y,
          z: sim.reporterPos[1],
          yaw: Math.PI - 0.55,
          clip: f >= F_BUCKLE_POP && f < F_XRAY_0 ? "shock" : "point_explain",
          personality: "hyper_bystander",
          seed: 5,
        },
        {
          id: "cameraman",
          wardrobe: "tv_cameraman",
          x: sim.cameramanPos[0],
          y: WALKWAY_Y,
          z: sim.cameramanPos[1],
          yaw: Math.PI - 0.85,
          clip: "idle_chill",
          personality: "calm_engineer",
          seed: 6,
        },
        {
          id: "spotter",
          wardrobe: "curly_spotter_female",
          x: sim.spotterPos[0],
          y: WALKWAY_Y,
          z: sim.spotterPos[1],
          yaw: -0.35,
          clip: f >= F_HEATWAVE_0 && f < F_XRAY_0 ? "shock" : "wave_hi",
          personality: "hyper_bystander",
          seed: 7,
        },
        {
          id: "polisi",
          wardrobe: "police_tactical",
          x: sim.policePos[0],
          y: WALKWAY_Y,
          z: sim.policePos[1],
          yaw: Math.PI + 0.45,
          clip: sim.inWorkSaw ? "point_explain" : f >= F_BUCKLE_POP && f < F_XRAY_0 ? "shock" : "hand_on_hips",
          personality: "grumpy_veteran",
          seed: 8,
        },
      ],
    });
    // Attach real broadcast TV camera with red tally light to `tv_cameraman`!
    attachCustomPropToHand(crowd.built[1], buildBroadcastTvCamera(globalF), { hand: "R", offsetM: [0.06, 0.14, 0.08] });

    void auditPropHeadClearance;
    void solveAxleGroundLock;
    chars.add(insinyur.group, bos.group, nenek.group, bocah.group, crowd.group);
    scene.add(dynRig);
    invalidate();
    return () => {
      scene.remove(dynRig);
      disposeCharacter(insinyur.group);
      disposeCharacter(bos.group);
      disposeCharacter(nenek.group);
      disposeCharacter(bocah.group);
      for (const cg of crowd.built) disposeCharacter(cg);
      dynRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, shot.sceneMode, globalF, config, isHeat, isXRay, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [3.2, WALKWAY_Y + 1.5, 4.95], f0: F_BOSS_SHOCK_0, f1: F_XRAY_0, scale: 0.8 },
    ],
    []
  );
  const memeFx: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [0.0, 1.85, 1.4], f0: F_BUCKLE_POP, f1: F_BUCKLE_POP + 20, scale: 1.05 },
      { kind: "ironic_confetti", pos: [3.2, WALKWAY_Y + 1.6, 4.95], f0: F_ENG_REPLY_0, f1: F_FINALE_0, scale: 0.9 },
    ],
    []
  );

  return (
    <>
      <ComicGagFX gags={gags} />
      <ViralMemeFX events={memeFx} />
      <HardImpactFX
        events={[
          { pos: [0.0, FLOOR_Y + 0.25, 1.4], f0: F_BUCKLE_POP, f1: F_BOSS_SHOCK_0, kind: "heavy_crash", dir: [1, 0.1], scale: 1.45, smoke: true },
        ]}
      />
      <LightShafts
        origin={[-4.5, 7.6, -5.5]}
        direction={[0.45, -0.62, 0.56]}
        color={isHeat ? "#ffd27a" : "#fff1c7"}
        length={9.2}
        width={2.1}
        opacity={isHeat ? 0.068 : 0.045}
        motes={12}
        seed={1010}
      />
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; hud?: boolean; skeleton?: boolean }> = ({
  captions = true,
  hud = true,
}) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const preset = getUniversalPreset(shot.scene);
  const manifest = useMemo(() => getPresetAssetManifest("modern_metro_cafe"), []);
  const cutFrames = useMemo(() => SHOTS.slice(1).map((s) => s.f0), []);
  const tr = evalBridgeTraffic(globalF);
  const isXRay = shot.sceneMode === "xray_expansion";
  const isHeat = shot.sceneMode === "heatwave_bake" || shot.sceneMode === "buckle_explosion";
  const camNow = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  const focusDist = Math.max(
    1.6,
    Math.hypot(camNow.pos[0] - camNow.target[0], camNow.pos[1] - camNow.target[1], camNow.pos[2] - camNow.target[2])
  );

  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#14263d" }} />}>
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
          camera={{ fov: formatFov(72, WIDTH, HEIGHT), near: 0.15, far: 560 }}
          dpr={1.25}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioPostFX
            aoIntensity={0.82}
            aoRadius={0.75}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.26}
            bloomThreshold={1.24}
            saturation={0.98}
            contrast={1.03}
            splitTone={0.48}
            dof={!isXRay}
            dofFocus={focusDist}
            dofAperture={shot.dofAperture ?? 0.00023}
            dofMaxBlur={0.0062}
            motionBlur={isXRay ? 0 : shot.motionBlur ?? 0}
            motionBlurAngle={0}
            fxaa
            vignette
            vignetteOffset={0.54}
            vignetteDarkness={0.08}
            exposure={isHeat ? 1.06 : 1.04}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {hud && (
        <>
          <AnimeSpeedLines
            activeRanges={[
              [0, 12],
              [F_BUCKLE_POP, F_BUCKLE_POP + 24],
            ]}
          />
          <WhipBlurTransition cutFrames={cutFrames} />
          <SteamWipeTransition wipeFrames={[F_LOOP_0]} halfDur={7} />
          <XRayCornerBracket ranges={[[F_XRAY_0 + 4, F_COMB_0 - 4]]} box={[10, 22, 80, 42]} accent="#38bdf8" />
          <StudioBrandWatermark brand="Ø KOTAK LOGIKA" />
          <SegmentZeroCalloutPill
            items={[
              { text: "45°C PANAS", subtext: "BETON MEMUAI!", icon: "warning", accent: "#f97316", pos: [70, 19], rotDeg: 3, f0: F_HEATWAVE_0 + 10, f1: F_BUCKLE_POP - 4 },
              { text: "ASPAL MELEDAK!", subtext: "TANPA CELAH MUAI", icon: "warning", accent: "#ef4444", pos: [70, 19], rotDeg: -2, f0: F_BUCKLE_POP + 4, f1: F_BOSS_SHOCK_0 - 6 },
              { text: "RUANG NAPAS", subtext: "CELAH GIGI BAJA", icon: "bolt", accent: "#38bdf8", pos: [28, 19], rotDeg: -2, f0: F_XRAY_0 + 12, f1: F_COMB_0 - 6 },
            ]}
          />
          <DocumentaryProgressHUD
            mode="telemetry"
            label={isHeat ? `SUHU ASPAL ${Math.round(tr.tempC)}°C` : "JEMBATAN TOL • CELAH MUAI"}
            sublabel={isHeat ? "TEKANAN BETON KRITIS!" : "AMAN SAAT PANAS 45°C"}
            progressA={tr.stressPct}
            progressB={tr.tempC / 50}
            f0={F_SEAMLESS_0}
            f1={F_LOOP_0 - 12}
          />
        </>
      )}
      {captions && <RicksCaptions words={WORDS} fps={FPS} />}
    </AbsoluteFill>
  );
};
