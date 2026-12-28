// Studio v9.5 Masterpiece Cinema Engine Flagship Showcase: "Kenapa Kereta Api Wajib Bawa Pasir?"
// - Persistent Static 440m World Graph + Architectural Brick Depot (Quoins, Mullions, Awning, Chimney) + X-Braced Water Tower
// - Organic Branching Trees (Flared Roots, Crooked Limbs, Scalloped Foliage & Conifer Boughs) + Living Fauna (Hawks, Station Dog, Pigeons)
// - Articulated 2.5D Inked Hand Poses (grip_fist clamping red lever & wire-bail bucket, open_palm panic, point_finger explain)
// - Per-Character Personality Profiles (calm_engineer, cocky_boss, hyper_bystander) + Brow-Lead Blink-Bridged Smooth Face Swaps
// - Unified Micro + Macro VFX (Sunlit Dust Motes, Wind Leaf Flecks, Rising Embers, Rain Splash Rings, Multi-Layer Billowing Plumes & Ground Dust Wakes!)
// - 3-Speaker Gender-Locked Gemini 2.5 TTS + 12 Real Recorded CC0 Domain Foley + Canyon Ambience Bed + 4-Mood Crossfaded BGM!
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  AnimeSpeedLines, applyHorizonRoll, attachCustomPropToHand, attachPrecisionGrip,
  auditPropHeadClearance, buildAbsurdUnfaedahProp, buildAmbientDustMotes, buildBulgingBarrel,
  buildCoiledRope, buildDestructionDebrisFX, buildForegroundFrame, buildGranularSandStream,
  buildGroundDustWake, buildMacroBillowingPlume, buildMasterLocomotive,
  buildMasterWetRailMicroDiorama, buildMasterXRayLocomotive, buildMicroGrassAndFlowers,
  buildMicroPebbleScatter, buildMultiWorldStage, buildScorecardPaddle, buildSculptedAnimal,
  buildShockwaveBlastPlume, buildWardrobeCharacter, buildWindLeafFlecks, buildZeroDaysBoard,
  colliderToAABB3D, ComicGagFX, computeCharacterToCharacterContact,
  computeObjectOnObjectStack, computeTwoHandCarryContact, D_SCALE, DocumentaryProgressHUD,
  evalAutoActing, evalCharacterSiteLight, evalEnvironmentPhysics, evalGroundedLocomotion,
  evalNarrationChoreography, evalSquashStretch, fitRicksShadows, formatFov, LightShafts,
  makeAABB3D, makeActorBodyAABB3D, makeBoxCollider, makeCylinderCollider, mountCinemaAsset,
  paintedPbrSurface, resolveSceneCollisions, SegmentZeroCalloutPill, setupRicksLighting,
  SteamWipeTransition, StudioBrandWatermark, ViralMemeFX, WhipBlurTransition, XRayCornerBracket,
  type AABB3D, type ComicGagSpec, type MultiWorldTheme, type SpatialCollider, type ViralMemeEvent,
} from "../../src/kit";
import { bevelBox, bevelBoxWorldUV } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import {
  evalTrackElevation, evalTrainRaceState, F_BOS_MOCK_0, F_BOS_MOCK_1, F_BOS_PANIC_0,
  F_BOS_PANIC_1, F_LEAVES_0, F_LEAVES_1, F_LEVER_PULL, F_LOOP_0, F_MAS_REPLY_0, F_MAS_REPLY_1,
  F_OVERTAKE_0, F_RACE_START, F_SAND_SPRAY_0, F_SAND_SPRAY_1, F_THERMAL_0, F_XRAY_0, F_XRAY_1,
  F_ZERO_FLIP, FLOOR_Y, FPS, FRAMES, HEIGHT, rotTrainLocal, SHOTS, WIDTH, WORDS,
  type StoryShot,
} from "./layout";

export const WORLD_THEME: MultiWorldTheme = "canyon_railroad_gorge";
export const EPISODE_META = {
  title: "Kenapa Kereta Api Wajib Bawa Pasir?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
  world: WORLD_THEME,
};

/** Studio v8.9 Literal-to-Visual 3D Narration Beat Manifest. */
export const BEAT_VISUALS = [
  { beat: "cold_open_oddity", visualProp: "masinis_on_sanding_gantry_gripping_wire_bail_bucket_pouring_sand_into_brass_dome" },
  { beat: "rival_mockery_reply", visualProp: "arrogant_bos_mocks_below_gantry_plus_living_bystander_plus_calm_masinis_reply" },
  { beat: "dual_train_hill_race", visualProp: "both_crimson_and_navy_locomotives_climbing_real_3d_sloped_canyon_grade_in_frame" },
  { beat: "inworld_xray_dime_contact", visualProp: "inworld_segmentzero_spoked_fresnel_xray_locomotive_on_real_rails_plus_corner_ticks" },
  { beat: "wet_leaves_earth_cutaway", visualProp: "crushed_3d_autumn_leaves_pectin_slick_plus_layered_soil_pebbles_roots_cutaway" },
  { beat: "hill3_backward_slide_overtake", visualProp: "semi_anchored_backward_slide_68_sparks_plus_true_hand_IK_cab_lever_plus_dual_train_overtake_plus_steam_wipe" },
] as const;

/** Studio v8.9 3-Layer Viral Comedy Manifest (100% advertiser-safe!). */
export const COMEDY_BEATS = [
  { kind: "viral_meme", trigger: "boss_slips_hill3", visual: "buildZeroDaysBoard_HARI_TANPA_SELIP_1_to_0 + anime_record_scratch_burst + ironic_confetti" },
  { kind: "dark_joke", trigger: "boss_cab_panic", visual: "flying_station_master_cap_detach_inside_sliding_crimson_cab_plus_jaw_drop_overtake" },
  { kind: "unfaedah_gag", trigger: "station_contrast", visual: "animated_commuter_filming_and_laughing_plus_0_10_paddle_plus_rubber_duck_on_barrel" },
] as const;

// BOARD_POS moved cleanly out to left background so ZERO hook camera or caption occlusion ever occurs!
export const BOARD_POS: [number, number, number] = [-4.45, FLOOR_Y, -0.72];
const BARREL_POS: [number, number] = [3.05, 2.35];
const CRATE_POS: [number, number] = [-2.35, 2.15];
// Wooden trackside sanding gantry cleanly outside Navy locomotive boiler (-2.15m) with 0.000m overlap!
export const GANTRY_POS: [number, number, number] = [-1.08, 1.82, -1.42];

/** Studio v8.9 Sand Bucket with Curved Wire Bail Handle (white hand grips cleanly OUTSIDE the bucket, zero arm pierce!). */
function buildSandBucket(pourActive: boolean, frame: number): THREE.Group {
  const g = new THREE.Group();
  const bucketM = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.44, metalness: 0.22 });
  const rimM = paintedPbrSurface("brushed_steel", [1, 1]);
  const sandM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.84 });
  // Wire bail handle centered at local [0, 0, 0] (hand grip point!), bucket body hangs cleanly BELOW handle!
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 8, 18, Math.PI), rimM);
  handle.position.set(0, -0.15, 0);
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.125, 0.3, 16), bucketM);
  pail.position.set(0, -0.26, 0.04);
  pail.rotation.x = pourActive ? 0.48 : 0.0;
  pail.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 18).rotateX(Math.PI / 2), rimM);
  rim.position.set(0, 0.145, 0);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), sandM);
  mound.scale.set(1, 0.46, 1);
  mound.position.set(0, 0.12, 0);
  pail.add(rim, mound);
  g.add(handle, pail);
  if (pourActive) {
    // Studio v9.0 Volumetric Granular Sand Stream + 300 Discrete Bouncing Quartz Sand Grains + Silica Dust Puffs!
    g.add(
      buildGranularSandStream({
        origin: [0.0, -0.09, 0.14],
        target: [0.0, -0.52, 0.96],
        frame,
        grainCount: 300,
        streamRadius: 0.046,
        impactDust: true,
        impactMound: true,
        palette: ["#fef08a", "#fde047", "#f59e0b", "#eab308", "#fcd34d"],
        bounceDir: [0, 0.16, 0.18],
        seed: 707,
      })
    );
  }
  return g;
}

/** Build the Trackside Wooden Sanding Gantry next to Track 1 so Masinis genuinely pours sand into the dome! */
function buildSandingGantry(): THREE.Group {
  const g = new THREE.Group();
  g.name = "trackside_sanding_gantry";
  const woodM = paintedPbrSurface("weathered_timber", [1, 1]);
  const ironM = paintedPbrSurface("cast_iron", [1, 1]);
  const deck = new THREE.Mesh(bevelBoxWorldUV(1.85, 0.14, 1.12, 0.03, 1.2), woodM);
  deck.position.set(GANTRY_POS[0], GANTRY_POS[1] - 0.07, GANTRY_POS[2]);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);
  for (const [lx, lz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) {
    const leg = new THREE.Mesh(bevelBox(0.11, GANTRY_POS[1], 0.11, 0.02), woodM);
    leg.position.set(GANTRY_POS[0] + lx, GANTRY_POS[1] * 0.5, GANTRY_POS[2] + lz);
    leg.castShadow = true;
    g.add(leg);
  }
  for (const sx of [-0.84, 0.84]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.82, 8), ironM);
    post.position.set(GANTRY_POS[0] + sx, GANTRY_POS[1] + 0.41, GANTRY_POS[2] + 0.46);
    g.add(post);
  }
  const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 8).rotateZ(Math.PI / 2), ironM);
  backRail.position.set(GANTRY_POS[0], GANTRY_POS[1] + 0.78, GANTRY_POS[2] + 0.46);
  g.add(backRail);
  return g;
}

/** Build the REAL 3D Sloped Track Extension + Fixed Trackside Milepost Landmarks (makes Hill 3 backward slide unmistakable!) */
function buildSlopedHillTracks(): THREE.Group {
  const g = new THREE.Group();
  g.name = "sloped_3hill_track_grade";
  const gravelM = paintedPbrSurface("gravel_bed", [3, 1]);
  const tieM = paintedPbrSurface("weathered_timber", [1, 1]);
  const railM = paintedPbrSurface("brushed_steel", [4, 1]);
  const postM = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.75 });
  const redCapM = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.6 });
  const segLen = 2.0;
  for (const trackZ of [-3.2, -7.4]) {
    for (let x = 3.5; x < 34.0; x += segLen) {
      const e0 = evalTrackElevation(x);
      const e1 = evalTrackElevation(x + segLen);
      const midX = x + segLen * 0.5;
      const midY = (e0.y + e1.y) * 0.5;
      const pitch = Math.atan2(e1.y - e0.y, segLen);
      const len3D = Math.hypot(segLen, e1.y - e0.y) + 0.06;

      // Sloped foundation pier strictly below min(e0, e1) - 0.22 (ZERO step corners ever pierce wheels!)
      const pierTop = Math.min(e0.y, e1.y) - 0.22;
      if (pierTop > -0.1) {
        const pierH = pierTop + 0.18;
        const pier = new THREE.Mesh(bevelBox(segLen + 0.1, pierH, 3.85, 0.04), gravelM);
        pier.position.set(midX, -0.18 + pierH * 0.5, trackZ);
        pier.receiveShadow = true;
        g.add(pier);
      }
      const deckBed = new THREE.Mesh(bevelBox(len3D + 0.08, 0.24, 3.75, 0.04), gravelM);
      deckBed.position.set(midX, midY - 0.26, trackZ);
      deckBed.rotation.z = pitch;
      deckBed.receiveShadow = true;
      g.add(deckBed);

      for (const frac of [0.25, 0.75]) {
        const tx = x + segLen * frac;
        const ty = e0.y + (e1.y - e0.y) * frac;
        const tie = new THREE.Mesh(bevelBox(0.22, 0.1, 2.55, 0.02), tieM);
        tie.position.set(tx, ty - 0.11, trackZ);
        tie.rotation.z = pitch;
        tie.castShadow = true;
        g.add(tie);
      }
      for (const rz of [-0.85, 0.85]) {
        const rail = new THREE.Mesh(bevelBox(len3D, 0.12, 0.1, 0.02), railM);
        rail.position.set(midX, midY - 0.02, trackZ + rz);
        rail.rotation.z = pitch;
        rail.castShadow = true;
        g.add(rail);
      }
    }
  }
  // Fixed red-capped railway grade mileposts every 3.2m along Hill 1-3 so backward sliding motion reads instantly!
  for (let mx = 8.0; mx <= 28.0; mx += 3.2) {
    const my = evalTrackElevation(mx).y;
    const mp = new THREE.Mesh(bevelBox(0.16, 1.35, 0.16, 0.02), postM);
    mp.position.set(mx, my + 0.48, -9.65);
    mp.castShadow = true;
    const cap = new THREE.Mesh(bevelBox(0.22, 0.28, 0.22, 0.02), redCapM);
    cap.position.set(mx, my + 1.18, -9.65);
    g.add(mp, cap);
  }
  // Studio v9.0 1,100 Discrete 3D Ballast Pebbles & Canyon Verge Grass hugging the real 3-Hill sloped grade!
  g.add(
    buildMicroPebbleScatter({
      xRange: [3.6, 30.0],
      zRange: [-9.2, -1.4],
      yAt: (x) => evalTrackElevation(x).y - 0.14,
      count: 1100,
      radiusM: 0.046,
      palette: ["#8c7e70", "#70655c", "#a6947f", "#5e564f", "#b29c81"],
      exclude: (_x, z) => (z > -5.5 && z < -4.9) || Math.abs(z + 4.05) < 0.14 || Math.abs(z + 2.35) < 0.14 || Math.abs(z + 8.25) < 0.14 || Math.abs(z + 6.55) < 0.14,
      seed: 9091,
    }),
    buildMicroGrassAndFlowers({
      xRange: [4.5, 29.0],
      zRange: [-11.2, -9.3],
      yAt: (x) => evalTrackElevation(x).y - 0.26,
      count: 180,
      bladeHeight: 0.26,
      grassColors: ["#687d3f", "#8a7c40", "#5b7039", "#9e884a"],
      flowerColors: ["#fde68a", "#fb923c"],
      seed: 9092,
    })
  );
  return g;
}

export function buildStaticObstacles(): SpatialCollider[] {
  const stage = buildMultiWorldStage({ theme: WORLD_THEME, frame: 0, fps: FPS, disableAmbientTraffic: true });
  const board = buildZeroDaysBoard({ frame: 0, fFlip: F_ZERO_FLIP, pos: BOARD_POS, rotY: 0.24, header: "HARI TANPA SELIP" });
  return [
    ...stage.colliders,
    board.collider,
    makeBoxCollider("sanding_gantry_base", GANTRY_POS[0], GANTRY_POS[2], 1.9, 1.15, 0, 0, GANTRY_POS[1] - 0.05),
    makeCylinderCollider("fg_barrel", BARREL_POS[0], BARREL_POS[1], 0.38, FLOOR_Y, FLOOR_Y + 0.8),
    makeBoxCollider("sand_crate", CRATE_POS[0], CRATE_POS[1], 0.82, 0.72, 0.08, FLOOR_Y, FLOOR_Y + 0.65),
  ];
}

/** Shared Studio v8.9 deterministic 3-way contact simulation (exact pitched-cab coordinates + audited in checks.ts!). */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  const race = evalTrainRaceState(globalF);
  // Reset cleanly right behind the opaque SteamWipeTransition at F_LOOP_0 (ZERO visible board pop!)
  const loopReset = globalF >= F_LOOP_0;
  const bosWalk = evalGroundedLocomotion({
    from: [2.05, 1.32],
    to: [1.02, 1.18],
    f0: 36,
    f1: 146,
    frame: loopReset ? 0 : globalF,
    mode: "walk",
    obstacles,
  });
  const bysWalk = evalGroundedLocomotion({
    from: [2.72, 0.42],
    to: [2.38, 0.28],
    f0: 14,
    f1: 72,
    frame: loopReset ? 0 : globalF,
    mode: "walk",
    obstacles,
  });
  const resolved = resolveSceneCollisions(
    [
      { id: "bos", x: bosWalk.x, z: bosWalk.z, radius: 0.34 },
      { id: "bystander", x: bysWalk.x, z: bysWalk.z, radius: 0.34 },
    ],
    obstacles
  );

  const masInCab = globalF >= F_RACE_START && globalF < F_LOOP_0;
  const bosInCab = globalF >= F_RACE_START && globalF < F_LOOP_0;

  // Exact pitched cab world positions via `rotTrainLocal` (fixes the 44 cm pitched-cab float bug!)
  const masCabW = rotTrainLocal(-3.35, 0.94, 0.24, race.sandTrainX, race.sandTrainY, -3.2, race.sandPitch);
  const bosCabW = rotTrainLocal(-3.35, 0.94, 0.24, race.bossTrainX, race.bossTrainY, -7.4, race.bossPitch);

  const masX = masInCab ? masCabW[0] : GANTRY_POS[0];
  const masY = masInCab ? masCabW[1] : GANTRY_POS[1];
  const masZ = masInCab ? masCabW[2] : GANTRY_POS[2];

  const bosX = bosInCab ? bosCabW[0] : resolved[0].x;
  const bosY = bosInCab ? bosCabW[1] : FLOOR_Y;
  const bosZ = bosInCab ? bosCabW[2] : resolved[0].z;

  // Character<->Object exact two-hand contact for Masinis gripping the sand bucket wire-bail handle!
  const bucketCarry = computeTwoHandCarryContact({
    actorX: masX,
    actorY: masY,
    actorZ: masZ,
    actorYaw: Math.PI,
    propWidth: 0.32,
    propHeight: 0.3,
    propThickness: 0.28,
    reachFwd: 0.44,
    id: "sand_bucket_prop",
    ownerId: "masinis",
  });

  // Exact pitched world coordinates of the Navy locomotive's red brass sand-lever knob for real Masinis left-hand IK!
  const leverPull01 =
    globalF >= F_LEVER_PULL && globalF < F_LOOP_0 ? Math.min(1, (globalF - F_LEVER_PULL) / 18) : 0;
  const leverAng = -0.34 + leverPull01 * 0.78;
  const cabLeverKnobPos = rotTrainLocal(
    -3.35 + 0.34 - Math.sin(leverAng) * 0.44,
    1.46 + Math.cos(leverAng) * 0.44,
    0.34,
    race.sandTrainX,
    race.sandTrainY,
    -3.2,
    race.sandPitch
  );

  // Object<->Object exact flush stack: rubber duck seated cleanly on fg_barrel top (0.000m gap, 0.000m sink!)
  const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
  const duckStack = computeObjectOnObjectStack({ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] });

  const rivalContact = computeCharacterToCharacterContact({
    kind: "shoulder_tap",
    actorA: [resolved[0].x, resolved[0].z],
    actorB: [resolved[1].x, resolved[1].z],
    floorY: FLOOR_Y,
    frame: globalF,
    fContact: F_BOS_MOCK_0 + 16,
  });
  void rivalContact;

  const bosPaddleBox = makeAABB3D(
    "bos_scorecard_paddle",
    bosX - 0.5,
    bosY + 0.96,
    bosZ + 0.38,
    0.26,
    0.34,
    0.06,
    "held_prop",
    "bos"
  );

  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "masinis", x: masX, y: masY, z: masZ }),
    makeActorBodyAABB3D({ id: "bos", x: bosX, y: bosY, z: bosZ }),
    makeActorBodyAABB3D({ id: "bystander", x: resolved[1].x, y: FLOOR_Y, z: resolved[1].z }),
  ];

  // Physically true hollow-cab locomotive colliders pitched along the 3D canyon hill!
  const sBoil = rotTrainLocal(0.65, 1.23, 0, race.sandTrainX, race.sandTrainY, -3.2, race.sandPitch);
  const sTend = rotTrainLocal(-6.45, 1.06, 0, race.sandTrainX, race.sandTrainY, -3.2, race.sandPitch);
  const bBoil = rotTrainLocal(0.65, 1.23, 0, race.bossTrainX, race.bossTrainY, -7.4, race.bossPitch);
  const bTend = rotTrainLocal(-6.45, 1.06, 0, race.bossTrainX, race.bossTrainY, -7.4, race.bossPitch);
  const worldBoxes: AABB3D[] = [
    ...obstacles.map(colliderToAABB3D),
    bucketCarry.propAABB,
    duckStack.aabb,
    makeAABB3D("kereta_pasir_boiler", sBoil[0], sBoil[1], sBoil[2], 5.1, 2.5, 2.1, "vehicle"),
    makeAABB3D("kereta_pasir_tender", sTend[0], sTend[1], sTend[2], 3.3, 1.6, 2.1, "vehicle"),
    makeAABB3D("kereta_bos_boiler", bBoil[0], bBoil[1], bBoil[2], 5.1, 2.5, 2.1, "vehicle"),
    makeAABB3D("kereta_bos_tender", bTend[0], bTend[1], bTend[2], 3.3, 1.6, 2.1, "vehicle"),
  ];

  return {
    race,
    leverPull01,
    cabLeverKnobPos,
    masinis: { x: masX, y: masY, z: masZ, inCab: masInCab, bucketCarry },
    bos: { x: bosX, y: bosY, z: bosZ, inCab: bosInCab, loc: bosWalk, paddleBox: bosPaddleBox },
    bystander: { x: resolved[1].x, z: resolved[1].z, loc: bysWalk },
    duckStack,
    actorBoxes,
    worldBoxes,
    loopReset,
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const preset = getUniversalPreset(shot.scene);
  const config = MOODS["golden_hour"];
  const cutMode = shot.cutawayMode ?? "none";
  const isWetDiorama = cutMode === "wet_leaves";
  const isInWorldXRay = cutMode === "xray_hopper" || cutMode === "sand_spray";
  const phys = evalEnvironmentPhysics(preset.location_type, globalF, FPS, { ampScale: 0.45 });
  const obstaclesRef = useRef<SpatialCollider[] | null>(null);
  const staticWorldRef = useRef<THREE.Group | null>(null);

  // 1. Single Cohesive Golden-Hour / Wet-Diorama Lighting Rig (4096 shadows + 2K HDRI!)
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: isWetDiorama ? "night_storm" : "golden_hour", shadowMapSize: 4096 }),
    [scene, gl, isWetDiorama]
  );

  // 2. PERSISTENT STATIC 440m WORLD GRAPH (built ONCE -> stays mounted during BOTH normal AND In-World X-Ray beats!)
  useLayoutEffect(() => {
    const staticG = new THREE.Group();
    staticG.name = "persistent_static_world_v89";
    const worldStage = buildMultiWorldStage({
      theme: WORLD_THEME,
      night: false,
      frame: 0,
      fps: FPS,
      disableAmbientTraffic: true,
    });
    const obstacles = buildStaticObstacles();
    obstaclesRef.current = obstacles;

    const foreApron = new THREE.Mesh(bevelBoxWorldUV(36, 0.18, 6.4, 0.04, 2.2), paintedPbrSurface("gravel_bed", [1, 1]));
    foreApron.position.set(0, 0.01, 5.6);
    foreApron.receiveShadow = true;
    const boardFill = new THREE.PointLight("#ffebd0", 2.4, 8.5, 1.6);
    boardFill.position.set(BOARD_POS[0] + 1.2, FLOOR_Y + 2.4, BOARD_POS[2] + 2.2);
    const ballast2 = new THREE.Mesh(bevelBoxWorldUV(240, 0.32, 4.0, 0.08, 2.2), paintedPbrSurface("gravel_bed", [1, 1]));
    ballast2.position.set(0, 0.02, -7.4);
    ballast2.receiveShadow = true;
    const railM = paintedPbrSurface("brushed_steel", [28, 1]);
    for (const rz of [-8.25, -6.55]) {
      const r2 = new THREE.Mesh(bevelBox(240, 0.16, 0.1, 0.02), railM);
      r2.position.set(0, 0.34, rz);
      staticG.add(r2);
    }

    const sandingGantry = buildSandingGantry();
    const slopedHills = buildSlopedHillTracks();
    const fgPost = buildForegroundFrame("station_pillar", [5.6, FLOOR_Y, 4.1]);
    const fgBarrel = mountCinemaAsset(
      "Barrel_01",
      0.8,
      { pos: [BARREL_POS[0], FLOOR_Y, BARREL_POS[1]] },
      () => buildBulgingBarrel({ radius: 0.34, height: 0.8, color: "#9c5e2c" })
    );
    const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
    const duckStack = computeObjectOnObjectStack({ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] });
    const duckGag = buildAbsurdUnfaedahProp("rubber_duck");
    duckGag.position.set(...duckStack.bottomPos);
    const fgRope = buildCoiledRope(0.32, 4);
    fgRope.position.set(-2.95, FLOOR_Y, 2.85);
    const crateMesh = new THREE.Mesh(bevelBox(0.82, 0.65, 0.72, 0.04), paintedPbrSurface("weathered_timber", [2, 2]));
    crateMesh.position.set(CRATE_POS[0], FLOOR_Y + 0.325, CRATE_POS[1]);
    crateMesh.rotation.y = 0.08;
    crateMesh.castShadow = true;

    staticG.add(
      worldStage.group,
      foreApron,
      boardFill,
      ballast2,
      sandingGantry,
      slopedHills,
      fgPost,
      fgBarrel,
      duckGag,
      fgRope,
      crateMesh
    );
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

  // 3. Camera Pose + Dynamic Texel-Snapped 4096 Shadow Frustum Fitting (`fitRicksShadows`)!
  const cf = applyHorizonRoll(
    shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF),
    0
  );
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 560;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  if (!isWetDiorama) {
    fitRicksShadows(scene, cam, 52, 16);
  }

  // 4. Lightweight Per-Frame Dynamic Layer (with TRUE In-World X-Ray RIGHT ON THE REAL CANYON TRACK!)
  useLayoutEffect(() => {
    if (staticWorldRef.current) {
      staticWorldRef.current.visible = !isWetDiorama;
    }

    if (isWetDiorama) {
      const cutG = buildMasterWetRailMicroDiorama(globalF);
      scene.add(cutG);
      invalidate();
      return () => {
        scene.remove(cutG);
        cutG.traverse((o) => {
          if (o.userData?.sharedAsset) return;
          const m = o as THREE.Mesh;
          if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
        });
      };
    }

    const dynRig = new THREE.Group();
    dynRig.name = "synced_stage_rig_v95";
    const obstacles = obstaclesRef.current ?? buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);

    // During X-Ray beats (`xray_hopper` / `sand_spray`), replace the solid Navy shell IN-WORLD with the glowing Fresnel X-Ray right on Track 1!
    if (isInWorldXRay) {
      const xrayLoco = buildMasterXRayLocomotive({
        frame: globalF,
        sandSprayActive: cutMode === "sand_spray",
        inWorld: true,
      });
      xrayLoco.position.set(sim.race.sandTrainX, sim.race.sandTrainY - 0.34, -3.2);
      xrayLoco.rotation.z = sim.race.sandPitch;
      dynRig.add(xrayLoco);
    } else {
      const sandTrain = buildMasterLocomotive({
        livery: "sand_navy",
        frame: globalF,
        wheelSpin: sim.race.sandTrainX * 2.1,
        hasSandDome: true,
        sandSprayActive: globalF >= F_SAND_SPRAY_0 && globalF < F_LOOP_0,
        withTenderAndCar: true,
        leverPull: sim.leverPull01,
        numberPlate: "PASIR-01",
        worldX: sim.race.sandTrainX,
        trackYAt: (wx) => evalTrackElevation(wx).y,
      });
      sandTrain.position.set(sim.race.sandTrainX, sim.race.sandTrainY, -3.2);
      sandTrain.rotation.z = sim.race.sandPitch;
      dynRig.add(sandTrain);
    }

    const bossSpin =
      globalF >= F_THERMAL_0 && globalF < F_OVERTAKE_0
        ? globalF * 0.96
        : sim.race.bossTrainX * 2.1;
    const bossTrain = buildMasterLocomotive({
      livery: "express_crimson",
      frame: globalF,
      wheelSpin: bossSpin,
      thermalStress: sim.race.thermalStress,
      withTenderAndCar: true,
      numberPlate: "BOS-99",
      worldX: sim.race.bossTrainX,
      trackYAt: (wx) => evalTrackElevation(wx).y,
    });
    bossTrain.position.set(sim.race.bossTrainX, sim.race.bossTrainY, -7.4);
    bossTrain.rotation.z = sim.race.bossPitch;

    const zeroBoard = buildZeroDaysBoard({
      frame: sim.loopReset ? 0 : globalF,
      fFlip: F_ZERO_FLIP,
      pos: BOARD_POS,
      rotY: 0.24,
      header: "HARI TANPA SELIP",
    });

    dynRig.add(bossTrain, zeroBoard.group);

    // Studio v9.5 Living Canyon Fauna (2 Warm-Brown Soaring Hawks, Seated Friendly Station Dog & 2 Real-Scale Perched Pigeons!)
    const hawkA = buildSculptedAnimal({
      kind: "soaring_bird",
      frame: globalF,
      fps: FPS,
      seed: 19,
      scale: 0.96,
      coatColor: "#7c4d2d",
      accentColor: "#3e2718",
      orbitCenter: [3.5, 0, -14.5],
      orbitRadius: 11.5,
      flightHeight: 7.4,
    });
    const hawkB = buildSculptedAnimal({
      kind: "soaring_bird",
      frame: globalF,
      fps: FPS,
      seed: 47,
      scale: 0.85,
      coatColor: "#5c3922",
      accentColor: "#2d1a0f",
      orbitCenter: [11.0, 0, -16.0],
      orbitRadius: 13.5,
      flightHeight: 8.8,
    });
    const stationDog = buildSculptedAnimal({
      kind: "dog",
      seated: true,
      frame: globalF,
      fps: FPS,
      seed: 42,
      scale: 0.88,
    });
    stationDog.position.set(-5.35, FLOOR_Y, 2.55);
    stationDog.rotation.y = 0.72;
    // Cute realistic-scale pigeon perched cleanly on the FAR-LEFT gantry railing corner (100% clear of Masinis's face & sand pour!)
    const gantryPigeon = buildSculptedAnimal({
      kind: "perched_bird",
      frame: globalF,
      fps: FPS,
      seed: 88,
      scale: 0.44,
    });
    gantryPigeon.position.set(GANTRY_POS[0] - 0.76, GANTRY_POS[1] + 0.805, GANTRY_POS[2] + 0.46);
    gantryPigeon.rotation.y = 0.95;
    const cratePigeon = buildSculptedAnimal({
      kind: "perched_bird",
      frame: globalF,
      fps: FPS,
      seed: 93,
      scale: 0.46,
      coatColor: "#526071",
    });
    cratePigeon.position.set(CRATE_POS[0] - 0.24, FLOOR_Y + 0.65, CRATE_POS[1] - 0.18);
    cratePigeon.rotation.y = 0.52;
    dynRig.add(hawkA, hawkB, stationDog, gantryPigeon, cratePigeon);

    // Studio v9.5 Unified Micro + Macro Atmospheric VFX (Sunlit Dust Motes, Wind Leaf Flecks, Depot Chimney Smoke & Train Dust Wakes!)
    const focusX = (sim.race.sandTrainX + sim.race.bossTrainX) * 0.5;
    dynRig.add(
      buildAmbientDustMotes({
        center: [focusX, 2.6, -4.2],
        span: [16, 4.4, 8],
        frame: globalF,
        count: 64,
        size: 0.011,
        seed: 9501,
      }),
      buildWindLeafFlecks({
        center: [focusX + 1.5, 3.2, -6.5],
        span: [20, 4.5, 10],
        frame: globalF,
        count: 26,
        seed: 9502,
      }),
      buildMacroBillowingPlume({
        origin: [-8.15, 5.42, 4.45],
        frame: globalF,
        count: 8,
        driftX: -2.4,
        riseY: 2.2,
        scale: 0.42,
        sootRatio: 0.08,
      })
    );
    if (globalF >= F_RACE_START && globalF < F_LOOP_0) {
      dynRig.add(
        buildGroundDustWake({
          origin: [sim.race.sandTrainX - 2.6, sim.race.sandTrainY - 0.05, -3.2],
          frame: globalF,
          intensity: 0.72,
          driftX: -5.2,
          scale: 0.92,
        }),
        buildGroundDustWake({
          origin: [sim.race.bossTrainX - 2.6, sim.race.bossTrainY - 0.05, -7.4],
          frame: globalF + 9,
          intensity: globalF >= F_THERMAL_0 ? 0.95 : 0.76,
          driftX: globalF >= F_THERMAL_0 ? 3.8 : -5.4,
          scale: 1.05,
        })
      );
    }
    if (globalF >= F_ZERO_FLIP && globalF < F_ZERO_FLIP + 32) {
      dynRig.add(
        buildShockwaveBlastPlume({
          origin: [sim.race.bossTrainX + 0.1, sim.race.bossTrainY + 0.08, -7.0],
          fStart: F_ZERO_FLIP,
          frame: globalF,
          durationF: 28,
          maxRadius: 2.8,
          ringEnabled: false,
        })
      );
    }
    // Studio v9.0 Dynamic Destruction Debris Burst when Bos's wheels violently slip & slam zero-days flip on Hill 3!
    if (globalF >= F_ZERO_FLIP && globalF < F_OVERTAKE_0) {
      dynRig.add(
        buildDestructionDebrisFX({
          kind: "metal_shards",
          origin: [sim.race.bossTrainX + 0.1, sim.race.bossTrainY + 0.22, -6.55],
          fStart: F_ZERO_FLIP,
          frame: globalF,
          floorY: sim.race.bossTrainY - 0.12,
          count: 42,
          burstVel: [-3.4, 2.6, 0.9],
          spread: 1.6,
          seed: 9088,
        })
      );
    }

    // Characters Group (D_SCALE = 0.45) — omitted only when Navy shell is X-Ray so hologram internals read 100% pure!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    dynRig.add(chars);
    dynRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    // Smooth 6-frame crossfaded narration choreography for Masinis, Bos & Living Bystander!
    const masCh = evalNarrationChoreography(
      sim.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "pour_tilt", mood: "explain", speaking: false, lean: [0.04, 0.12] },
        { f0: F_BOS_MOCK_0, clip: "chat_listen", mood: "contempt", lean: [-0.04, 0.04] },
        { f0: F_MAS_REPLY_0, clip: "point_explain", mood: "smug", speaking: true, lean: [0.06, 0.08] },
        { f0: F_RACE_START, clip: "hand_on_hips", mood: "smug", lean: [0.04, 0.06] },
        { f0: F_THERMAL_0, clip: "arms_crossed_smug", mood: "wink", lean: [0.03, 0.04] },
        { f0: 1278, clip: "pull_tug", mood: "explain", lean: [-0.07, 0.12] },
        { f0: F_OVERTAKE_0, clip: "cheer_jump", mood: "happy", lean: [0.05, 0.08] },
        { f0: F_LOOP_0, clip: "pour_tilt", mood: "explain", lean: [0.04, 0.12] },
      ],
      { blendFrames: 6 }
    );
    const bosCh = evalNarrationChoreography(
      sim.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "walk_cycle", mood: "smug", lean: [0.03, 0.05] },
        { f0: F_BOS_MOCK_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.06, 0.08] },
        { f0: F_MAS_REPLY_0, clip: "arms_crossed_smug", mood: "smug", lean: [0.04, 0.04] },
        { f0: F_RACE_START, clip: "celebrate_dance", mood: "laugh", lean: [0.05, 0.07] },
        { f0: F_THERMAL_0, clip: "shock", mood: "shock", lean: [-0.12, 0.14] },
        { f0: F_BOS_PANIC_0, clip: "angry_rant", mood: "panic", speaking: true, lean: [-0.14, 0.18] },
        { f0: F_OVERTAKE_0, clip: "cower_duck", mood: "bugged", lean: [-0.1, 0.12] },
      ],
      { blendFrames: 6 }
    );
    const bysCh = evalNarrationChoreography(
      sim.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "walk_cycle", mood: "happy", lean: [0.02, 0.04] },
        { f0: 74, clip: "inspect_lean", mood: "thinking", lean: [0.03, 0.08] },
        { f0: F_BOS_MOCK_0 + 10, clip: "laugh", mood: "laugh", lean: [-0.05, 0.06] },
        { f0: F_MAS_REPLY_0, clip: "shrug_confused", mood: "skeptical", lean: [0.04, 0.03] },
        { f0: F_RACE_START, clip: "wave_hi", mood: "happy_eyes", lean: [0.05, 0.06] },
        { f0: F_ZERO_FLIP, clip: "cheer_jump", mood: "shock", lean: [-0.04, 0.08] },
      ],
      { blendFrames: 6 }
    );

    const masAct = evalAutoActing({
      role: "lead",
      personality: "calm_engineer",
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 1,
      words: WORDS,
      speakingRanges: [[F_MAS_REPLY_0, F_MAS_REPLY_1]],
      naturalLife: true,
      beats: masCh.beats,
    });
    const bosAct = evalAutoActing({
      role: "secondary",
      personality: "cocky_boss",
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 2,
      words: WORDS,
      speakingRanges: [
        [F_BOS_MOCK_0, F_BOS_MOCK_1],
        [F_BOS_PANIC_0, F_BOS_PANIC_1],
      ],
      naturalLife: true,
      reactionLagF: 3,
      beats: bosCh.beats,
    });
    const bysAct = evalAutoActing({
      role: "secondary",
      personality: "hyper_bystander",
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 3,
      naturalLife: true,
      beats: bysCh.beats,
    });

    const masSquash = evalSquashStretch(globalF, globalF >= F_OVERTAKE_0 ? F_OVERTAKE_0 : F_LEVER_PULL, globalF >= F_OVERTAKE_0 ? "jump_stretch" : "snappy_settle");
    const bosSquash = evalSquashStretch(globalF, F_BOS_PANIC_0, "shock_pop");

    const isPouringAct = !sim.masinis.inCab && (globalF < F_BOS_MOCK_0 || globalF >= F_LOOP_0);
    const isPullingCabLever = sim.masinis.inCab && globalF >= 1278 && globalF < F_SAND_SPRAY_0;

    // Gentle cab sway on sloped moving train!
    const cabSway = sim.masinis.inCab ? Math.sin(globalF * 0.45) * 0.045 : 0;

    const masinis = buildWardrobeCharacter({
      wardrobe: "rail_engineer",
      personality: "calm_engineer",
      x: sim.masinis.x,
      y: sim.masinis.y,
      z: sim.masinis.z,
      yaw: sim.masinis.inCab ? 0.25 : isPouringAct ? Math.PI : 0.25,
      faceCamera: isPouringAct ? 0.45 : 0.78,
      // TRUE Show-Don't-Tell: Inside pitched cab, Masinis's LEFT hand pins 0.000m dead-center onto the red sand lever knob!
      handTargetL: isPouringAct
        ? sim.masinis.bucketCarry.handTargetL
        : isPullingCabLever
        ? sim.cabLeverKnobPos
        : undefined,
      handTargetR: isPouringAct ? sim.masinis.bucketCarry.handTargetR : undefined,
      handPoseL: isPouringAct || isPullingCabLever ? "grip_fist" : globalF >= F_MAS_REPLY_0 && globalF < F_MAS_REPLY_1 ? "open_palm" : undefined,
      handPoseR: isPouringAct
        ? "grip_fist"
        : globalF >= F_MAS_REPLY_0 && globalF < F_MAS_REPLY_1
        ? "point_finger"
        : globalF >= F_OVERTAKE_0 && globalF < F_LOOP_0
        ? "thumbs_up"
        : undefined,
      clip: masCh.clip,
      prevClip: masCh.prevClip,
      clipBlendT: masCh.clipBlendT,
      motionSmear: isPullingCabLever ? 0.72 : masCh.motionSmear,
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 1,
      env,
      face: masAct.face,
      headTilt: masAct.headTilt,
      lean: [masCh.lean[0] + phys.rollZ * 0.2 + cabSway, masCh.lean[1]],
      headPop: masAct.headScale,
      squash: masSquash,
    });
    if (isPouringAct) {
      // Bucket wire-bail handle sits at hand origin -> white hands cleanly grip OUTSIDE handle!
      attachCustomPropToHand(masinis.group, buildSandBucket(true, globalF), { hand: "R", offsetM: [0.0, 0.02, 0.04] });
    } else if (!sim.masinis.inCab) {
      attachPrecisionGrip(masinis.group, "wrench", { hand: "R", frame: globalF, vfxActive: false });
    }

    const hatDetached = globalF >= F_BOS_PANIC_0 + 12 && globalF < F_LOOP_0;
    const isBosHoldingPaddle = !sim.bos.inCab && globalF >= F_BOS_MOCK_0 && globalF < F_MAS_REPLY_1;
    const bos = buildWardrobeCharacter({
      wardrobe: "station_master",
      personality: "cocky_boss",
      x: sim.bos.x,
      y: sim.bos.y,
      z: sim.bos.z,
      yaw: sim.bos.inCab ? -0.18 : -0.82,
      faceCamera: sim.bos.inCab ? 0.85 : undefined,
      lookAt: sim.bos.inCab ? undefined : [sim.masinis.x, sim.masinis.y + 1.25, sim.masinis.z],
      locomotion: !sim.bos.inCab && !sim.loopReset && sim.bos.loc.moving ? sim.bos.loc : undefined,
      handTargetR: isBosHoldingPaddle ? [sim.bos.x - 0.28, FLOOR_Y + 1.22, sim.bos.z + 0.34] : undefined,
      handPoseR: isBosHoldingPaddle ? "grip_fist" : globalF >= F_THERMAL_0 && globalF < F_LOOP_0 ? "open_palm" : undefined,
      handPoseL: isBosHoldingPaddle ? "point_finger" : globalF >= F_THERMAL_0 && globalF < F_LOOP_0 ? "open_palm" : undefined,
      detachHat: hatDetached,
      clip: bosCh.clip,
      prevClip: bosCh.prevClip,
      clipBlendT: bosCh.clipBlendT,
      motionSmear: sim.bos.inCab && globalF >= F_BOS_PANIC_0 && globalF < F_LOOP_0 ? 0.8 : bosCh.motionSmear,
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 2,
      env,
      face:
        globalF >= F_OVERTAKE_0 && globalF < F_LOOP_0
          ? { ...bosAct.face, eyes: "bugged", mouth: "jaw_drop", sweat: 0.95, sunkenCheeks: 0.75 }
          : globalF >= F_BOS_PANIC_0 && globalF < F_OVERTAKE_0
          ? { ...bosAct.face, sunkenCheeks: 0.58 }
          : bosAct.face,
      headTilt: bosAct.headTilt,
      lean: [bosCh.lean[0] + (sim.bos.inCab ? Math.sin(globalF * 0.65) * 0.06 : 0), bosCh.lean[1]],
      headPop: bosAct.headScale,
      squash: bosSquash,
    });
    if (isBosHoldingPaddle) {
      attachCustomPropToHand(bos.group, buildScorecardPaddle("-99 IQ"), {
        hand: "R",
        offsetM: [-0.02, 0.08, 0.04],
        euler: [0, 0.22, 0.06],
      });
    }

    const bystander = buildWardrobeCharacter({
      wardrobe: "casual_commuter",
      personality: "hyper_bystander",
      x: sim.bystander.x,
      y: FLOOR_Y,
      z: sim.bystander.z,
      yaw: -0.62,
      faceCamera: 0.68,
      locomotion: !sim.loopReset && sim.bystander.loc.moving ? sim.bystander.loc : undefined,
      handPoseR: "grip_fist",
      handPoseL: !sim.loopReset && globalF >= F_ZERO_FLIP && globalF < F_LOOP_0 ? "grip_fist" : "open_palm",
      clip: bysCh.clip,
      prevClip: bysCh.prevClip,
      clipBlendT: bysCh.clipBlendT,
      motionSmear: bysCh.motionSmear,
      frame: sim.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 3,
      env,
      face: bysAct.face,
      headTilt: bysAct.headTilt,
    });
    attachCustomPropToHand(bystander.group, buildAbsurdUnfaedahProp("recording_phone"), { hand: "R" });
    if (!sim.loopReset && globalF >= F_ZERO_FLIP && globalF < F_LOOP_0) {
      attachCustomPropToHand(bystander.group, buildScorecardPaddle("0/10"), { hand: "L", offsetM: [-0.14, 0, 0.1] });
    }

    void auditPropHeadClearance;
    if (!isInWorldXRay) {
      chars.add(masinis.group, bos.group, bystander.group);
    } else {
      chars.add(bos.group, bystander.group);
    }
    scene.add(dynRig);
    invalidate();
    return () => {
      scene.remove(dynRig);
      disposeCharacter(masinis.group);
      disposeCharacter(bos.group);
      disposeCharacter(bystander.group);
      dynRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, config, globalF, isWetDiorama, isInWorldXRay, cutMode, phys.rollZ, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [1.02, FLOOR_Y + 1.45, 1.18], f0: F_BOS_MOCK_0 + 18, f1: F_BOS_MOCK_1, scale: 0.78 },
    ],
    []
  );
  const memeFx: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [BOARD_POS[0], FLOOR_Y + 1.55, BOARD_POS[2] + 0.3], f0: F_ZERO_FLIP, f1: F_ZERO_FLIP + 16, scale: 0.95 },
      { kind: "ironic_confetti", pos: [BOARD_POS[0] + 0.6, FLOOR_Y + 1.4, BOARD_POS[2] + 0.4], f0: F_ZERO_FLIP + 4, f1: F_BOS_PANIC_0, scale: 0.9 },
    ],
    []
  );

  return (
    <>
      {!isWetDiorama && (
        <>
          <ComicGagFX gags={gags} />
          <ViralMemeFX events={memeFx} />
          {(globalF < 220 || globalF >= F_OVERTAKE_0) && (
            <LightShafts
              origin={[-3.2, 6.2, -3.8]}
              direction={[0.42, -0.62, 0.62]}
              color="#ffe49e"
              length={8.5}
              width={1.8}
              opacity={0.055}
              motes={12}
              seed={19}
            />
          )}
        </>
      )}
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
  const race = evalTrainRaceState(globalF);
  const cutMode = shot.cutawayMode ?? "none";
  const isWetDiorama = cutMode === "wet_leaves";
  const isInWorldXRay = cutMode === "xray_hopper" || cutMode === "sand_spray";
  const camNow = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  const focusDist = Math.max(
    1.6,
    Math.hypot(
      camNow.pos[0] - camNow.target[0],
      camNow.pos[1] - camNow.target[1],
      camNow.pos[2] - camNow.target[2]
    )
  );
  const hudSub =
    globalF < F_THERMAL_0
      ? "BOS UNGGUL • BUKIT 1-2"
      : globalF < F_OVERTAKE_0
      ? "BUKIT 3 • RODA SELIP!"
      : "PASIR MENANG • BUKIT 3!";

  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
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
          camera={{ fov: formatFov(76, WIDTH, HEIGHT), near: 0.15, far: 560 }}
          dpr={1.25}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioPostFX
            aoIntensity={0.85}
            aoRadius={0.78}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.26}
            bloomThreshold={1.22}
            saturation={1.04}
            contrast={1.03}
            splitTone={0.52}
            dof={!isWetDiorama && !isInWorldXRay}
            dofFocus={focusDist}
            dofAperture={shot.dofAperture ?? 0.00024}
            dofMaxBlur={0.0068}
            motionBlur={isWetDiorama || isInWorldXRay ? 0 : race.motionBlur}
            motionBlurAngle={0}
            fxaa
            vignette
            vignetteOffset={0.54}
            vignetteDarkness={0.1}
            exposure={1.04}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {hud && (
        <>
          <AnimeSpeedLines
            activeRanges={[
              [2, 10],
              [F_OVERTAKE_0 + 8, F_OVERTAKE_0 + 28],
            ]}
          />
          <WhipBlurTransition cutFrames={cutFrames} />
          <SteamWipeTransition wipeFrames={[F_LOOP_0]} halfDur={7} />
          <XRayCornerBracket
            ranges={[
              [F_XRAY_0 + 4, F_XRAY_1 - 4],
              [F_SAND_SPRAY_0 + 4, F_SAND_SPRAY_1 - 4],
            ]}
            box={[10, 22, 80, 42]}
            accent={cutMode === "sand_spray" ? "#4ade80" : "#38bdf8"}
          />
          <StudioBrandWatermark brand="Ø KOTAK LOGIKA" />
          <SegmentZeroCalloutPill
            items={[
              { text: "1 TON", subtext: "TANGKI PASIR", icon: "sand_mound", accent: "#38bdf8", pos: [26, 19], rotDeg: -3, f0: F_XRAY_0 + 8, f1: F_XRAY_1 - 6 },
              { text: "μ = 0,02", subtext: "SELICIN ES BATU!", icon: "warning", accent: "#f87171", pos: [72, 19], rotDeg: 3, f0: F_LEAVES_0 + 18, f1: F_LEAVES_1 - 6 },
              { text: "GRIP 100%", subtext: "PASIR MENGUNCI", icon: "bolt", accent: "#4ade80", pos: [28, 19], rotDeg: -2, f0: F_SAND_SPRAY_0 + 14, f1: F_SAND_SPRAY_1 - 6 },
            ]}
          />
          <DocumentaryProgressHUD
            mode="elevation_race"
            label="BALAPAN 3 BUKIT"
            sublabel={hudSub}
            progressA={race.blueProg}
            progressB={race.redProg}
            f0={F_RACE_START}
            f1={F_LOOP_0}
          />
        </>
      )}
      {captions && (
        <RicksCaptions
          words={WORDS}
          fps={FPS}
          totalFrames={FRAMES}
          yPercent={71.0}
          fontSize={72}
          popIn
        />
      )}
    </AbsoluteFill>
  );
};
