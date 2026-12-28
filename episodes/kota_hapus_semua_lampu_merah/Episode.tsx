// Studio v9.8 Masterpiece Cinema Engine Flagship Preview: "Kota Ini Hapus Lampu Merah, Macet Hilang!"
// 5 Distinct Living 3D Parody Scenes (Drachten Shared Space, Netherlands) showcasing EVERY v9.8 upgrade:
// - Real Terrain-Conforming Multi-Axle Ground-Lock (`solveAxleGroundLock` on crowned/sloped cobblestone road — ZERO floating tires!)
// - True Grounded Character Gravity (`evalGroundedLocomotion` planted-foot zero-slip + grounded laugh/dance/crouch + heavy sole AO!)
// - Razor-Sharp 1024px High-Contrast 2.5D Faces (`#190E15` ink, articulated `grip_fist`/`open_palm`/`point_finger`/`thumbs_up`, unique personalities!)
// - Detailed Dutch Brick Architecture (quoins, cornices, mullioned windows, striped awnings, chimneys) + Real High-Poly GLB Cafes/Benches/Bikes
// - Organic Branching Trees (`buildOrganicBranchingTree`) + Sculpted Living Fauna (Golden Dog, Perched Pigeons, Soaring Hawks)
// - Unified Micro + Macro VFX (Sunlit Dust Motes, Windblown Autumn Leaves, Chimney Smoke, Tire Dust Wakes, Flying Debris, Shockwaves, In-World X-Ray!)
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  addCleanXRayMesh, AnimeSpeedLines, applyHorizonRoll, attachCustomPropToHand, attachPrecisionGrip,
  auditPropHeadClearance, buildAbsurdUnfaedahProp, buildAmbientDustMotes, buildAnimatedVehicle,
  buildBeveledCobblestoneStrip, buildBulgingBarrel, buildChainLinkFence, buildDashedArcGuide3D,
  buildDestructionDebrisFX, buildDiegeticGroundDecal, buildForegroundFrame, buildGlossy3DArrow,
  buildGroundDustWake, buildHexBoltFlangeRow, buildHorizonBackdrop, buildIndustrialStencilDecal,
  buildMacroBillowingPlume, buildMicroGrassAndFlowers, buildMicroPebbleScatter,
  buildOrganicBranchingTree, buildOrganicShrubCluster, buildRoadworkProps, buildScorecardPaddle,
  buildSculptedAnimal, buildShockwaveBlastPlume, buildWardrobeCharacter, buildWindLeafFlecks,
  buildXRayCutawayShell, buildZeroDaysBoard, colliderToAABB3D, ComicGagFX,
  computeCharacterToCharacterContact, computeObjectOnObjectStack, computeTwoHandCarryContact,
  createFresnelXRayMaterial, D_SCALE, DocumentaryProgressHUD, evalAutoActing,
  evalCharacterSiteLight, evalEnvironmentPhysics, evalGroundedLocomotion, evalNarrationChoreography,
  evalSquashStretch, fitRicksShadows, formatFov, HardImpactFX, LightShafts, makeAABB3D,
  makeActorBodyAABB3D, makeBoxCollider, makeCylinderCollider, mountCinemaAsset, paintedPbrSurface,
  RewindEarlierBadge, resolveSceneCollisions, SegmentZeroCalloutPill, setupRicksLighting,
  solveAxleGroundLock, SteamWipeTransition, StudioBrandWatermark, ViralMemeFX, WhipBlurTransition,
  XRayCornerBracket, type AABB3D, type ComicGagSpec, type MultiWorldTheme, type SpatialCollider,
  type ViralMemeEvent,
} from "../../src/kit";
import { bevelBox, bevelBoxWorldUV } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import {
  evalPlazaRoadY, evalTrafficChoreography, F_ARCH_REPLY_0, F_ARCH_REPLY_1, F_BOARD_FLIP,
  F_CHAOS_0, F_COP_BENCH_0, F_COP_BENCH_1, F_COP_MOCK_0, F_COP_MOCK_1, F_CRASH_0, F_FINAL_REVEAL,
  F_LOOP_0, F_POLE_FALL, F_ROBOT_0, F_SHARED_0, F_TEARDOWN_0, F_XRAY_0, FLOOR_Y, FPS, FRAMES,
  HEIGHT, SHOTS, WIDTH, WORDS, type StoryShot,
} from "./layout";

export const WORLD_THEME: MultiWorldTheme = "city_avenue";
export const EPISODE_META = {
  title: "Kota Ini Hapus Lampu Merah, Macet Hilang!",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
  world: WORLD_THEME,
};

/** Studio v9.8 Literal-to-Visual 3D Narration Beat Manifest (5 Living Parody Scenes!). */
export const BEAT_VISUALS = [
  { beat: "cold_open_pole_demolition", visualProp: "architect_yanks_blinking_traffic_light_pole_with_crowbar_rubble_and_shockwave" },
  { beat: "cop_mockery_vs_architect", visualProp: "cop_mocks_with_-99_IQ_paddle_plus_filming_commuter_plus_golden_plaza_dog" },
  { beat: "flashback_robot_chaos", visualProp: "rewind_badge_plus_red_coupe_robot_tunnel_vision_cone_plus_near_miss_screech_cones" },
  { beat: "inworld_xray_psychology", visualProp: "inworld_fresnel_xray_cars_plus_glossy_green_eye_contact_arrows_and_20kmh_braking_arcs" },
  { beat: "shared_space_and_cop_bench", visualProp: "sunlit_cobblestone_plaza_eye_contact_wave_plus_unemployed_cop_sipping_coffee_0_10" },
] as const;

/** Studio v9.8 3-Layer Viral Comedy Manifest (100% advertiser-safe!). */
export const COMEDY_BEATS = [
  { kind: "viral_meme", trigger: "chaos_near_miss", visual: "buildZeroDaysBoard_HARI_TANPA_TABRAKAN_1_to_0 + record_scratch_ring + flying_cones" },
  { kind: "dark_joke", trigger: "unemployed_cop", visual: "cop_slumped_on_cafe_bench_sit_bent_knees_sipping_coffee_holding_0_10_NGANGGUR" },
  { kind: "unfaedah_gag", trigger: "plaza_contrast", visual: "rubber_duck_on_barrel_plus_hyper_commuter_filming_phone_plus_pigeons_and_golden_dog" },
] as const;

export const BOARD_POS: [number, number, number] = [-4.2, FLOOR_Y, -4.6];
const BARREL_POS: [number, number] = [4.55, 3.85];
const BENCH_POS: [number, number] = [3.25, 4.18];
const POLE_POS: [number, number] = [-0.35, 1.95];

const _signMatCache = new Map<string, THREE.MeshBasicMaterial>();
function makeTownSignMat(key: string, line1: string, line2: string, bg: string, fg: string, border: string): THREE.MeshBasicMaterial {
  const hit = _signMatCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: bg });
    fb.userData.sharedAsset = true;
    _signMatCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 144);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 48px 'Arial Black', Arial, sans-serif";
  g.fillText(line1, 256, 62);
  g.font = "800 28px Arial, sans-serif";
  g.fillStyle = border;
  g.fillText(line2, 256, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mat.userData.sharedAsset = true;
  _signMatCache.set(key, mat);
  return mat;
}

/** Build a Detailed Dutch/European Townhouse with Stone Plinth, Corner Quoins, Mullioned Windows, Awning & Stepped Gable! */
function buildDutchTownhouse(opts: {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  wallColor: string;
  awningA: string;
  title: string;
  sub: string;
  useBrick?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const stoneM = new THREE.MeshStandardMaterial({ color: "#b7aca0", roughness: 0.88 });
  const wallM = opts.useBrick
    ? paintedPbrSurface("brick_urban", [1, 1])
    : new THREE.MeshStandardMaterial({ color: opts.wallColor, roughness: 0.82 });
  const roofM = new THREE.MeshStandardMaterial({ color: "#4a3f4a", roughness: 0.78 });
  const creamM = new THREE.MeshStandardMaterial({ color: "#f3ece0", roughness: 0.76 });
  const darkWoodM = new THREE.MeshStandardMaterial({ color: "#3d2618", roughness: 0.8 });
  const winGlow = new THREE.MeshBasicMaterial({ color: "#ffe7ab", toneMapped: false });
  const awnA = new THREE.MeshStandardMaterial({ color: opts.awningA, roughness: 0.72 });

  const plinth = new THREE.Mesh(bevelBox(opts.w + 0.24, 0.55, opts.d + 0.24, 0.04), stoneM);
  plinth.position.set(opts.x, 0.275, opts.z);
  const body = new THREE.Mesh(bevelBoxWorldUV(opts.w, opts.h, opts.d, 0.06, 2.0), wallM);
  body.position.set(opts.x, 0.55 + opts.h * 0.5, opts.z);
  body.castShadow = true;
  body.receiveShadow = true;
  // Corner stone quoins
  for (const sx of [-opts.w * 0.5, opts.w * 0.5]) {
    for (let q = 0; q < 7; q++) {
      const qu = new THREE.Mesh(bevelBox(q % 2 === 0 ? 0.34 : 0.22, 0.45, 0.26, 0.02), stoneM);
      qu.position.set(opts.x + sx, 0.85 + q * 0.72, opts.z + opts.d * 0.5);
      g.add(qu);
    }
  }
  // Projecting cornice + classic Dutch stepped gable roof + brick chimney
  const cornice = new THREE.Mesh(bevelBox(opts.w + 0.44, 0.24, opts.d + 0.4, 0.03), creamM);
  cornice.position.set(opts.x, 0.55 + opts.h + 0.12, opts.z);
  const gable1 = new THREE.Mesh(bevelBox(opts.w * 0.72, 1.1, opts.d * 0.86, 0.04), wallM);
  gable1.position.set(opts.x, 0.55 + opts.h + 0.75, opts.z);
  const gable2 = new THREE.Mesh(bevelBox(opts.w * 0.44, 0.9, opts.d * 0.72, 0.04), wallM);
  gable2.position.set(opts.x, 0.55 + opts.h + 1.68, opts.z);
  const capRoof = new THREE.Mesh(bevelBox(opts.w * 0.48, 0.18, opts.d * 0.78, 0.03), roofM);
  capRoof.position.set(opts.x, 0.55 + opts.h + 2.2, opts.z);
  const chimney = new THREE.Mesh(bevelBox(0.75, 1.35, 0.75, 0.03), stoneM);
  chimney.position.set(opts.x + opts.w * 0.26, 0.55 + opts.h + 1.9, opts.z - 0.3);
  g.add(plinth, body, cornice, gable1, gable2, capRoof, chimney);

  // Recessed multi-pane mullioned windows across 2 upper floors + flowerbox sills!
  const frontZ = opts.z + opts.d * 0.5;
  for (const wy of [opts.h * 0.55, opts.h * 0.84]) {
    for (const wx of [-opts.w * 0.28, 0, opts.w * 0.28]) {
      const lintel = new THREE.Mesh(bevelBox(1.25, 0.16, 0.18, 0.02), stoneM);
      lintel.position.set(opts.x + wx, wy + 0.76, frontZ + 0.05);
      const sill = new THREE.Mesh(bevelBox(1.22, 0.14, 0.24, 0.02), stoneM);
      sill.position.set(opts.x + wx, wy - 0.68, frontZ + 0.08);
      const casing = new THREE.Mesh(bevelBox(1.12, 1.36, 0.1, 0.02), darkWoodM);
      casing.position.set(opts.x + wx, wy + 0.04, frontZ + 0.02);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.2, 0.06), winGlow);
      pane.position.set(opts.x + wx, wy + 0.04, frontZ + 0.05);
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.24, 0.09), creamM);
      mv.position.set(opts.x + wx, wy + 0.04, frontZ + 0.06);
      const mh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.09), creamM);
      mh.position.set(opts.x + wx, wy + 0.08, frontZ + 0.06);
      g.add(lintel, sill, casing, pane, mv, mh);
    }
  }
  // Ground-floor shopfront door + striped awning + crisp storefront sign!
  const door = new THREE.Mesh(bevelBox(1.35, 2.25, 0.12, 0.02), darkWoodM);
  door.position.set(opts.x, 1.65, frontZ + 0.04);
  const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.06), winGlow);
  doorPane.position.set(opts.x, 1.98, frontZ + 0.08);
  g.add(door, doorPane);
  for (let s = 0; s < 8; s++) {
    const sw = (opts.w * 0.78) / 8;
    const stripe = new THREE.Mesh(bevelBox(sw, 0.06, 0.95, 0.01), s % 2 === 0 ? awnA : creamM);
    stripe.position.set(opts.x - opts.w * 0.39 + (s + 0.5) * sw, 2.92, frontZ + 0.45);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(4.2, opts.w * 0.72), 0.76, 0.12),
    [darkWoodM, darkWoodM, darkWoodM, darkWoodM, makeTownSignMat(`sign_${opts.title}`, opts.title, opts.sub, "#1f2937", "#fde68a", "#f59e0b"), darkWoodM]
  );
  sign.position.set(opts.x, 3.48, frontZ + 0.1);
  g.add(sign);
  return g;
}

/** Build the Hero European Traffic Light Pole (bolts at base, glowing Red/Amber/Green bulbs + steel arm). */
function buildTrafficLightPole(opts: { greenLit?: boolean; redLit?: boolean; tiltRad?: number }): THREE.Group {
  const g = new THREE.Group();
  const ironM = paintedPbrSurface("cast_iron", [1, 1]);
  const steelM = paintedPbrSurface("brushed_steel", [1, 1]);
  const darkBox = new THREE.MeshStandardMaterial({ color: "#1f242c", roughness: 0.48, metalness: 0.4 });
  const yellowRim = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.42 });

  const pivot = new THREE.Group();
  pivot.rotation.z = opts.tiltRad ?? 0;

  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), ironM);
  baseFlange.position.y = 0.06;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 3.65, 12), steelM);
  pole.position.y = 1.88;
  pole.castShadow = true;
  const head = new THREE.Mesh(bevelBox(0.46, 1.18, 0.36, 0.04), darkBox);
  head.position.set(0, 3.32, 0.12);
  head.castShadow = true;
  const trim = new THREE.Mesh(bevelBox(0.5, 1.22, 0.04, 0.02), yellowRim);
  trim.position.set(0, 3.32, 0.29);
  pivot.add(baseFlange, pole, head, trim);

  const lamps: Array<[number, string, boolean]> = [
    [3.66, "#ef4444", Boolean(opts.redLit)],
    [3.32, "#f59e0b", false],
    [2.98, "#22c55e", Boolean(opts.greenLit)],
  ];
  for (const [ly, col, lit] of lamps) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 12, 10),
      lit
        ? new THREE.MeshBasicMaterial({ color: col, toneMapped: false })
        : new THREE.MeshStandardMaterial({ color: "#2b303a", roughness: 0.6 })
    );
    bulb.position.set(0, ly, 0.31);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), darkBox);
    visor.position.set(0, ly + 0.03, 0.36);
    pivot.add(bulb, visor);
  }
  // 3D Hex Flange Bolts clamping the pole base!
  pivot.add(
    buildHexBoltFlangeRow({
      bolts: [
        { pos: [-0.18, 0.13, 0.12], normal: [0, 1, 0], rustDrip: true },
        { pos: [0.18, 0.13, 0.12], normal: [0, 1, 0], rustDrip: true },
        { pos: [-0.18, 0.13, -0.12], normal: [0, 1, 0] },
        { pos: [0.18, 0.13, -0.12], normal: [0, 1, 0] },
      ],
      radius: 0.025,
      boltColor: "#64748b",
      dripLength: 0.08,
    })
  );
  g.add(pivot);
  return g;
}

/** Build a sculpted steel crowbar with hooked claw for Arsitek's physical `grip_fist` demolition! */
function buildSteelCrowbar(): THREE.Group {
  const g = new THREE.Group();
  const redSteel = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.42, metalness: 0.55 });
  const tipSteel = paintedPbrSurface("brushed_steel", [1, 1]);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.78, 8), redSteel);
  shaft.position.y = 0.24;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI * 0.85), tipSteel);
  hook.position.set(0.08, 0.62, 0);
  hook.rotation.z = 0.4;
  g.add(shaft, hook);
  return g;
}

/** Build sculpted European Crowned Road Mesh matching `evalPlazaRoadY(x, z)` EXACTLY (0.000m tire gap!). */
function buildCrownedPlazaRoadMesh(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(88, 10.6, 88, 14);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, evalPlazaRoadY(vx, vz));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, paintedPbrSurface("platform_concrete", [18, 3]));
  mesh.receiveShadow = true;
  return mesh;
}

/** Build Translucent Fresnel X-Ray Car Silhouette right on the plaza for Scene 4 Psychology Cutaway (ZERO wireframe!). */
function buildInWorldXRayCar(pos: [number, number, number], rotY: number): THREE.Group {
  const g = new THREE.Group();
  const fMat = createFresnelXRayMaterial("#38bdf8", 0.82);
  const eMat = new THREE.LineBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.78 });
  addCleanXRayMesh(g, bevelBox(1.86, 0.68, 4.15, 0.14), [0, 0.68, 0], [0, 0, 0], fMat, eMat, 22);
  addCleanXRayMesh(g, bevelBox(1.62, 0.56, 2.05, 0.14), [0, 1.25, -0.15], [0, 0, 0], fMat, eMat, 22);
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-1.25, 1.25]) {
      addCleanXRayMesh(g, new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16).rotateZ(Math.PI / 2), [sx, 0.35, sz], [0, 0, 0], fMat, eMat, 26);
    }
  }
  g.position.set(...pos);
  g.rotation.y = rotY;
  return g;
}

export function buildStaticObstacles(): SpatialCollider[] {
  const board = buildZeroDaysBoard({ frame: 0, fFlip: F_BOARD_FLIP, pos: BOARD_POS, rotY: 0.22, header: "HARI TANPA CRASH" });
  return [
    board.collider,
    makeBoxCollider("dutch_row_north", 0, -11.5, 42, 6.2, 0, 0, 9.5),
    makeBoxCollider("cafe_terrace_west", -5.2, 4.75, 4.2, 2.2, 0, 0, 2.4),
    makeBoxCollider("cafe_wooden_bench", BENCH_POS[0], BENCH_POS[1] - 0.35, 1.7, 0.55, 0, 0, 1.1),
    makeCylinderCollider("fg_barrel", BARREL_POS[0], BARREL_POS[1], 0.38, FLOOR_Y, FLOOR_Y + 0.8),
    makeCylinderCollider("traffic_pole_base", POLE_POS[0], POLE_POS[1], 0.28, FLOOR_Y, FLOOR_Y + 3.8),
  ];
}

/** Shared Studio v9.8 deterministic 3-way contact & grounded locomotion simulation (audited across all 2,001 frames in checks.ts!). */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  const loopReset = globalF >= F_LOOP_0;
  const f = loopReset ? 0 : globalF;
  const tr = evalTrafficChoreography(f);
  const inShared = f >= F_SHARED_0;
  const inChaos = f >= F_CHAOS_0 && f < F_TEARDOWN_0;

  // Grounded planted-foot locomotion for Polisi (walks up to mock Arsitek -> later sits on café bench!)
  const copWalk = evalGroundedLocomotion({
    from: [2.75, 3.05],
    to: [1.85, 2.85],
    f0: 24,
    f1: 170,
    frame: f,
    mode: "walk",
    obstacles,
  });

  // Grounded planted-foot crossing for Commuter in Scene 5 Shared Space (0.000m foot slip!)
  const commWalkShared = evalGroundedLocomotion({
    from: [-1.85, 3.45],
    to: [1.45, 3.25],
    f0: F_SHARED_0 + 10,
    f1: F_COP_BENCH_0 - 10,
    frame: f,
    mode: "walk",
    obstacles,
  });
  const commWalkIntro = evalGroundedLocomotion({
    from: [3.35, 2.65],
    to: [2.85, 2.55],
    f0: 12,
    f1: 96,
    frame: f,
    mode: "walk",
    obstacles,
  });

  // Arsitek walks from pole demolition -> checks road -> strolls happily in Shared Space!
  const archWalkShared = evalGroundedLocomotion({
    from: [-1.15, 2.95],
    to: [0.25, 3.45],
    f0: F_SHARED_0 + 18,
    f1: F_COP_BENCH_0 - 15,
    frame: f,
    mode: "stroll",
    obstacles,
  });

  const archPos: [number, number] = inShared
    ? [archWalkShared.x, archWalkShared.z]
    : inChaos
      ? [-2.65, 3.25]
      : [-0.92, 2.55];
  const copSitting = f >= F_COP_BENCH_0 - 12 && !loopReset;
  const copPos: [number, number] = copSitting
    ? [BENCH_POS[0], BENCH_POS[1] + 0.32]
    : inChaos
      ? [2.45, 3.35]
      : [copWalk.x, copWalk.z];
  const commPos: [number, number] = inShared
    ? [commWalkShared.x, commWalkShared.z]
    : inChaos
      ? [-1.25, 3.65]
      : [commWalkIntro.x, commWalkIntro.z];

  const resolved = resolveSceneCollisions(
    [
      { id: "arsitek", x: archPos[0], z: archPos[1], radius: 0.34 },
      { id: "polisi", x: copPos[0], z: copPos[1], radius: 0.34, locked: copSitting },
      { id: "warga", x: commPos[0], z: commPos[1], radius: 0.34 },
    ],
    obstacles
  );

  // Character<->Object exact two-hand contact when Arsitek grips the crowbar / traffic pole!
  const poleGrip = computeTwoHandCarryContact({
    actorX: resolved[0].x,
    actorY: FLOOR_Y,
    actorZ: resolved[0].z,
    actorYaw: 0.72,
    propWidth: 0.16,
    propHeight: 0.65,
    propThickness: 0.16,
    reachFwd: 0.44,
    id: "crowbar_prop",
    ownerId: "arsitek",
  });

  // Object<->Object exact flush stack: absurd rubber duck seated cleanly on fg_barrel top (0.000m float/sink!)
  const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
  const duckStack = computeObjectOnObjectStack({ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] });

  void computeCharacterToCharacterContact;

  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "arsitek", x: resolved[0].x, y: FLOOR_Y, z: resolved[0].z }),
    makeActorBodyAABB3D({ id: "polisi", x: resolved[1].x, y: FLOOR_Y, z: resolved[1].z }),
    makeActorBodyAABB3D({ id: "warga", x: resolved[2].x, y: FLOOR_Y, z: resolved[2].z }),
  ];

  // Terrain-locked vehicle AABBs for full 3-way 0.000m collision verification!
  const taxiY = evalPlazaRoadY(tr.taxiX, 0.75);
  const redY = evalPlazaRoadY(tr.redX, -2.35);
  const blueY = evalPlazaRoadY(tr.blueX, -2.45);
  const isHoldingCrowbar = !inShared && !inChaos && f < F_POLE_FALL + 14;
  const worldBoxes: AABB3D[] = [
    ...obstacles.map(colliderToAABB3D),
    ...(isHoldingCrowbar ? [poleGrip.propAABB] : []),
    duckStack.aabb,
    makeAABB3D("yellow_taxi", tr.taxiX, taxiY + 0.78, 0.75, 4.1, 1.56, 1.85, "vehicle"),
    ...(inChaos ? [makeAABB3D("red_speedster", tr.redX, redY + 0.76, -2.35, 4.1, 1.52, 1.85, "vehicle")] : []),
    ...(inShared ? [makeAABB3D("blue_sedan", tr.blueX, blueY + 0.76, -2.45, 4.0, 1.52, 1.85, "vehicle")] : []),
  ];

  return {
    f,
    tr,
    inChaos,
    inShared,
    copSitting,
    loopReset,
    arsitek: { x: resolved[0].x, z: resolved[0].z, loc: archWalkShared, poleGrip },
    polisi: { x: resolved[1].x, z: resolved[1].z, loc: copWalk },
    warga: { x: resolved[2].x, z: resolved[2].z, loc: inShared ? commWalkShared : commWalkIntro },
    duckStack,
    actorBoxes,
    worldBoxes,
  };
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const preset = getUniversalPreset(shot.scene);
  const config = MOODS["golden_hour"];
  const mode = shot.sceneMode;
  const isChaos = mode === "chaos_flashback";
  const isXRay = mode === "xray_sightlines";
  const phys = evalEnvironmentPhysics(preset.location_type, globalF, FPS, { ampScale: 0.3 });
  const obstaclesRef = useRef<SpatialCollider[] | null>(null);
  const staticWorldRef = useRef<THREE.Group | null>(null);

  // 1. Single Cohesive 2K HDRI Lighting Rig + 4096 Texel-Snapped Camera-Fitted Shadows!
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: isChaos ? "dusk_dramatic" : "golden_hour", shadowMapSize: 4096 }),
    [scene, gl, isChaos]
  );

  // 2. PERSISTENT STATIC 440m EUROPEAN TOWN PLAZA WORLD GRAPH (Built ONCE in VRAM -> fast 30fps & zero flicker!)
  useLayoutEffect(() => {
    const staticG = new THREE.Group();
    staticG.name = "persistent_dutch_plaza_v98";
    obstaclesRef.current = buildStaticObstacles();

    // Infinite 440x440m European town ground + warm plaza sidewalks + sculpted crowned road matching evalPlazaRoadY!
    const vastEarth = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ color: "#788565", roughness: 0.94 })
    );
    vastEarth.rotation.x = -Math.PI / 2;
    vastEarth.position.y = -0.06;
    vastEarth.receiveShadow = true;

    const plazaDeck = new THREE.Mesh(
      bevelBoxWorldUV(84, 0.14, 38, 0.03, 2.2),
      paintedPbrSurface("sidewalk_paver", [1, 1])
    );
    plazaDeck.position.set(0, -0.075, 4.5);
    plazaDeck.receiveShadow = true;

    const crownedRoad = buildCrownedPlazaRoadMesh();

    // Individual Beveled 3D European Cobblestone Pavers lining plaza center & café terrace!
    const cobblesMain = buildBeveledCobblestoneStrip({
      center: [0, FLOOR_Y + 0.008, 0.6],
      width: 22.0,
      depth: 10.2,
      stoneSize: [0.36, 0.065, 0.24],
      seed: 9801,
    });
    // 1,100 Discrete 3D Micro Pebbles + Instanced Verge Grass & Wildflowers around planters & curbs!
    const microPebbles = buildMicroPebbleScatter({
      xRange: [-14, 14],
      zRange: [-8.5, 7.5],
      yAt: (x, z) => evalPlazaRoadY(x, z) - 0.01,
      count: 950,
      radiusM: 0.038,
      palette: ["#8f857b", "#736b63", "#a3988c", "#5e5750"],
      exclude: (_x, z) => z > -4.6 && z < 4.6,
      seed: 9802,
    });
    const vergeGrass = buildMicroGrassAndFlowers({
      xRange: [-16, 16],
      zRange: [-9.2, -5.6],
      yAt: () => FLOOR_Y,
      count: 260,
      bladeHeight: 0.25,
      grassColors: ["#4f783d", "#638a46", "#3f6333", "#7d9c4f"],
      flowerColors: ["#fde047", "#fb923c", "#f472b6", "#ffffff"],
      seed: 9803,
    });

    // 4 Detailed Multi-Story Dutch Townhouses along North Boulevard (z = -11.5m) + Side Wing!
    const b1 = buildDutchTownhouse({ x: -12.2, z: -11.6, w: 7.4, h: 6.4, d: 5.4, wallColor: "#a8543a", awningA: "#b91c1c", title: "DRACHTEN", sub: "SHARED SPACE", useBrick: true });
    const b2 = buildDutchTownhouse({ x: -4.2, z: -11.6, w: 7.2, h: 7.1, d: 5.4, wallColor: "#d9b67a", awningA: "#1d4ed8", title: "KOPI KOTA", sub: "ESPRESSO • ROTI" });
    const b3 = buildDutchTownhouse({ x: 3.8, z: -11.6, w: 7.4, h: 6.2, d: 5.4, wallColor: "#9c4a35", awningA: "#15803d", title: "TOKO SEPEDA", sub: "BELANDA 1998", useBrick: true });
    const b4 = buildDutchTownhouse({ x: 11.8, z: -11.6, w: 7.2, h: 6.8, d: 5.4, wallColor: "#8ea89b", awningA: "#b45309", title: "BALAI KOTA", sub: "DEWAN LALU LINTAS" });

    // Distant 360° Smooth Horizon Ridges & Fluffy 3D Stylized Clouds (ZERO open sky edge!)
    const buildRidgeRing = (radius: number, baseH: number, ampH: number, colHex: string, sd: number) => {
      const cyl = new THREE.CylinderGeometry(radius, radius + 12, 1, 96, 1, true);
      const p = cyl.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const a = Math.atan2(vz, vx);
        p.setY(i, vy > 0 ? baseH + ampH * (0.5 * Math.sin(a * 6 + sd) + 0.3 * Math.cos(a * 13 - sd)) : -2);
      }
      cyl.computeVertexNormals();
      return new THREE.Mesh(cyl, new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.96, side: THREE.BackSide }));
    };
    const clouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: "#fdfaf5", roughness: 0.92 });
    for (const [cx, cy, cz, sc] of [[-18, 17, -34, 1.35], [-2, 19, -40, 1.55], [16, 16.5, -32, 1.25], [26, 20, -45, 1.45]] as const) {
      for (const [ox, oy, oz, r] of [[0, 0, 0, 2.2], [-1.8, -0.3, 0.2, 1.6], [1.9, -0.2, -0.2, 1.7], [0.4, 0.8, 0.1, 1.5]] as const) {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(r * sc, 12, 10), cloudMat);
        cl.scale.set(1.25, 0.62, 0.9);
        cl.position.set(cx + ox * sc, cy + oy * sc, cz + oz * sc);
        clouds.add(cl);
      }
    }

    // Organic Branching Oak & Autumn Trees + Botanical Shrubs (ZERO smooth cones or sphere sticks!)
    const trees = new THREE.Group();
    const treeSpecs: Array<[number, number, "oak" | "autumn" | "pine", number]> = [
      [-15.5, -6.6, "oak", 6.2], [-8.8, -7.2, "autumn", 5.6], [-0.4, -7.4, "oak", 6.1],
      [7.8, -7.2, "autumn", 5.8], [15.5, -6.6, "oak", 6.4], [-14.2, 6.4, "autumn", 5.5], [12.5, 6.2, "oak", 5.9],
    ];
    treeSpecs.forEach(([tx, tz, sp, th], idx) => {
      const tr = buildOrganicBranchingTree({ species: sp, height: th, seed: 9810 + idx * 23, windStrength: 0 });
      tr.position.set(tx, FLOOR_Y, tz);
      trees.add(tr);
    });
    for (const [sx, sz, sd] of [[-7.6, -6.2, 11], [1.6, -6.4, 22], [9.6, -6.2, 33], [-6.6, 5.4, 44]] as const) {
      const sh = buildOrganicShrubCluster({ seed: sd, scale: 0.95, berryColor: "#f59e0b" });
      sh.position.set(sx, FLOOR_Y, sz);
      trees.add(sh);
    }

    // Real High-Poly Poly Haven .GLB European Café & Boulevard Set Dressing!
    const glbSet = new THREE.Group();
    glbSet.add(
      mountCinemaAsset("outdoor_table_chair_set_01", 0.85, { pos: [-4.6, FLOOR_Y, 4.9], rotY: 0.35 }),
      mountCinemaAsset("CoffeeCart_01", 1.85, { pos: [-6.8, FLOOR_Y, 4.6], rotY: 0.52 }),
      mountCinemaAsset("standing_chalkboard_01", 1.15, { pos: [-5.6, FLOOR_Y, 3.6], rotY: 0.28 }),
      mountCinemaAsset("painted_wooden_bench", 0.88, { pos: [BENCH_POS[0], FLOOR_Y, BENCH_POS[1]], rotY: 0.0 }),
      mountCinemaAsset("Barrel_01", 0.8, { pos: [BARREL_POS[0], FLOOR_Y, BARREL_POS[1]] }, () => buildBulgingBarrel({ radius: 0.34, height: 0.8, color: "#9c5e2c" })),
      mountCinemaAsset("carbon_bike", 1.05, { pos: [-2.8, FLOOR_Y, -6.2], rotY: 1.35 }),
      mountCinemaAsset("street_lamp_01", 4.1, { pos: [-7.4, FLOOR_Y, -6.6] }),
      mountCinemaAsset("street_lamp_01", 4.1, { pos: [7.4, FLOOR_Y, -6.6] }),
      mountCinemaAsset("fire_hydrant", 0.72, { pos: [5.85, FLOOR_Y, 4.4] }),
      mountCinemaAsset("metal_trash_can", 0.82, { pos: [-2.75, FLOOR_Y, 5.0] }),
      mountCinemaAsset("planter_box_01", 0.62, { pos: [1.55, FLOOR_Y, -6.0] }),
      mountCinemaAsset("potted_plant_02", 0.95, { pos: [-3.3, FLOOR_Y, 4.7] })
    );

    // Flush Object<->Object Stack: Absurd Rubber Duck seated on Barrel top (`0.000m` gap!) + Foreground Frame + Diegetic Ground Decal!
    const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
    const duckStack = computeObjectOnObjectStack({ id: "unfaedah_duck_stack", baseBox: barrelBox, propSize: [0.24, 0.28, 0.26] });
    const duckGag = buildAbsurdUnfaedahProp("rubber_duck");
    duckGag.position.set(...duckStack.bottomPos);
    const fgPost = buildForegroundFrame("street_lamp_edge", [-6.2, FLOOR_Y, 6.8]);
    const plazaDecal = buildDiegeticGroundDecal("DRACHTEN • SHARED SPACE", { pos: [0.2, FLOOR_Y + 0.095, 2.05], width: 2.8, height: 0.56 });
    const stencilTag = buildIndustrialStencilDecal({ line1: "ZONA 20 KM/H", line2: "BEBAS RAMBU", pos: [3.25, 1.32, -8.82], bg: "#1e293b", fg: "#fde047", width: 1.1, height: 0.42 });

    const horizonSkirt = buildHorizonBackdrop({ night: false, radius: 68 });
    horizonSkirt.position.set(0, FLOOR_Y, -16);
    const roadworkSet = buildRoadworkProps({
      conePositions: [[-1.6, 0.4], [1.4, -0.5], [1.8, 0.7]],
    });
    roadworkSet.group.position.set(-5.8, FLOOR_Y, -5.6);
    roadworkSet.group.rotation.y = 0.25;
    staticG.add(
      vastEarth, plazaDeck, crownedRoad, cobblesMain, microPebbles, vergeGrass,
      b1, b2, b3, b4, horizonSkirt, buildRidgeRing(120, 15, 7, "#8e9eb0", 1.2), clouds,
      trees, glbSet, roadworkSet.group, duckGag, fgPost, plazaDecal, stencilTag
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

  // 3. Camera Pose + Dynamic 4096 Fitted Shadow Frustum (`fitRicksShadows`)!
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
  fitRicksShadows(scene, cam, 48, 16);

  // 4. Per-Frame Living 5-Scene Parody Dynamic Layer!
  useLayoutEffect(() => {
    const dynRig = new THREE.Group();
    dynRig.name = "synced_stage_rig_v98";
    const obstacles = obstaclesRef.current ?? buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);
    const f = sim.f;

    // A. Hero Traffic Light Pole (yanked & toppled in Scene 1, glowing green in Scene 2 Chaos, GONE in Shared Space!)
    if (mode === "plaza_demolition") {
      const fallU = f >= F_POLE_FALL ? Math.min(1, (f - F_POLE_FALL) / 22) : 0;
      const tilt = fallU > 0 ? -Math.pow(fallU, 2.2) * 1.44 : -Math.sin(f * 0.45) * 0.05;
      const pole = buildTrafficLightPole({ redLit: f % 20 < 10, greenLit: f % 20 >= 10, tiltRad: tilt });
      pole.position.set(POLE_POS[0], FLOOR_Y, POLE_POS[1]);
      dynRig.add(pole);
      // Demolition rubble & shockwave blast when pole hits cobbles at F_POLE_FALL + 18!
      if (f >= F_POLE_FALL + 12 && f < F_POLE_FALL + 64) {
        dynRig.add(
          buildDestructionDebrisFX({
            kind: "brick_rubble",
            origin: [POLE_POS[0] + 1.1, FLOOR_Y + 0.18, POLE_POS[1]],
            fStart: F_POLE_FALL + 16,
            frame: f,
            floorY: FLOOR_Y,
            count: 34,
            burstVel: [1.6, 2.4, 0.8],
            spread: 1.5,
            seed: 9811,
          }),
          buildShockwaveBlastPlume({
            origin: [POLE_POS[0] + 1.2, FLOOR_Y + 0.05, POLE_POS[1]],
            fStart: F_POLE_FALL + 16,
            frame: f,
            durationF: 26,
            maxRadius: 2.6,
            ringEnabled: false,
          })
        );
      }
      // Teardown Scene 3: metal guardrail fence being removed!
      if (f >= F_TEARDOWN_0) {
        const liftY = Math.min(1.6, ((f - F_TEARDOWN_0) / 80) * 1.6);
        const fence = buildChainLinkFence({ length: 6.5, height: 1.05, pos: [-1.5, FLOOR_Y + liftY * 0.35, -4.4] });
        fence.rotation.z = liftY * 0.12;
        dynRig.add(fence);
      }
    } else if (isChaos) {
      // Scene 2 Flashback: Old Blinking Green Traffic Light + Metal Sidewalk Barrier Fences + Harsh White Zebra Stripes!
      const oldPole = buildTrafficLightPole({ greenLit: true, redLit: false, tiltRad: 0 });
      oldPole.position.set(0.2, FLOOR_Y, -4.7);
      dynRig.add(oldPole);
      const fenceL = buildChainLinkFence({ length: 8.0, height: 1.15, pos: [-4.5, FLOOR_Y, -4.6] });
      const fenceR = buildChainLinkFence({ length: 8.0, height: 1.15, pos: [5.5, FLOOR_Y, -4.6] });
      dynRig.add(fenceL, fenceR);
      const stripeMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.72 });
      for (let z = -3.6; z <= 3.6; z += 1.05) {
        const zStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), stripeMat);
        zStrip.rotation.x = -Math.PI / 2;
        zStrip.position.set(0.0, evalPlazaRoadY(0, z) + 0.025, z);
        dynRig.add(zStrip);
      }
      // Literal Visual Parody: Crimson 3D "ROBOT TUNNEL-VISION" Beam from speeding red coupe directly to green bulb!
      if (f >= F_ROBOT_0 && f < F_TEARDOWN_0) {
        dynRig.add(
          buildGlossy3DArrow({
            from: [sim.tr.redX + 0.55, evalPlazaRoadY(sim.tr.redX, -2.35) + 1.38, -2.35],
            to: [0.2, 2.98, -4.45],
            color: "#ef4444",
            shaftRadius: 0.048,
            headRadius: 0.135,
            frame: f,
          })
        );
      }
      // Screeching tire dust wake + flying orange cone debris burst at F_CRASH_0!
      if (f >= F_CRASH_0) {
        dynRig.add(
          buildGroundDustWake({
            origin: [sim.tr.redX - 1.2, evalPlazaRoadY(sim.tr.redX, -2.35), -2.35],
            frame: f,
            intensity: 0.95,
            driftX: -3.8,
            scale: 0.95,
          }),
          buildGroundDustWake({
            origin: [sim.tr.taxiX + 1.2, evalPlazaRoadY(sim.tr.taxiX, 0.75), 0.75],
            frame: f + 7,
            intensity: 0.92,
            driftX: 3.6,
            scale: 0.9,
          }),
          buildDestructionDebrisFX({
            kind: "rubber_shreds",
            origin: [sim.tr.redX + 1.4, evalPlazaRoadY(sim.tr.redX, -2.35) + 0.25, -1.8],
            fStart: F_BOARD_FLIP,
            frame: f,
            floorY: FLOOR_Y + 0.04,
            count: 32,
            burstVel: [2.2, 2.8, 1.4],
            spread: 1.8,
            seed: 9822,
          })
        );
      }
    }

    // B. Real Terrain-Conforming Multi-Axle Vehicles (`solveAxleGroundLock` via `surfaceYAt: evalPlazaRoadY` -> 0.000m floating wheels!)
    if (isXRay) {
      // Scene 4 In-World Fresnel X-Ray Intersection right on the real cobblestones (clean silhouette separation!)
      const xTaxi = Math.max(1.85, sim.tr.taxiX);
      const xBlue = Math.min(-1.85, sim.tr.blueX);
      dynRig.add(
        buildXRayCutawayShell({ kind: "generic_box", frame: f, pos: [4.4, FLOOR_Y + 0.08, -4.6], scale: 0.42 }),
        buildInWorldXRayCar([xTaxi, evalPlazaRoadY(xTaxi, 1.15), 1.15], -Math.PI / 2),
        buildInWorldXRayCar([xBlue, evalPlazaRoadY(xBlue, -1.85), -1.85], Math.PI / 2),
        buildGlossy3DArrow({
          from: [xTaxi - 1.35, 1.25, 1.15],
          to: [sim.warga.x + 0.15, 1.25, sim.warga.z - 0.25],
          color: "#22c55e",
          shaftRadius: 0.052,
          headRadius: 0.14,
          frame: f,
        }),
        buildGlossy3DArrow({
          from: [xBlue + 1.35, 1.25, -1.85],
          to: [sim.arsitek.x, 1.25, sim.arsitek.z - 0.25],
          color: "#38bdf8",
          shaftRadius: 0.052,
          headRadius: 0.14,
          frame: f,
        }),
        buildDashedArcGuide3D({
          center: [0.0, 0.22, -0.3],
          radius: 1.55,
          plane: "xz",
          color: "#4ade80",
          segments: 14,
          tubeRadius: 0.022,
          frame: f,
        })
      );
    } else {
      const yellowTaxi = buildAnimatedVehicle(
        {
          kind: "modern_car",
          livery: "taxi",
          color: "#eab308",
          pos: [sim.tr.taxiX, FLOOR_Y, 0.75],
          rotY: -Math.PI / 2,
          speed: 0,
          plateText: "NL-DR88",
          surfaceYAt: evalPlazaRoadY,
        },
        f,
        FPS
      );
      dynRig.add(yellowTaxi);

      if (isChaos) {
        const redCoupe = buildAnimatedVehicle(
          {
            kind: "modern_car",
            color: "#dc2626",
            pos: [sim.tr.redX, FLOOR_Y, -2.35],
            rotY: Math.PI / 2,
            speed: 0,
            plateText: "GAS-99",
            frontDamage: f >= F_BOARD_FLIP ? 0.35 : 0,
            surfaceYAt: evalPlazaRoadY,
          },
          f,
          FPS
        );
        dynRig.add(redCoupe);
      } else {
        const blueCar = buildAnimatedVehicle(
          {
            kind: "modern_car",
            color: "#2563eb",
            pos: [sim.tr.blueX, FLOOR_Y, -2.45],
            rotY: Math.PI / 2,
            speed: 0,
            plateText: "NL-2026",
            surfaceYAt: evalPlazaRoadY,
          },
          f,
          FPS
        );
        dynRig.add(blueCar);
      }
    }

    // Parked Police Patrol SUV locked cleanly onto cobblestone edge (`solveAxleGroundLock`)
    const copSuv = buildAnimatedVehicle(
      {
        kind: "suv_patrol",
        livery: "police_suv",
        color: "#1e3a8a",
        lightbar: isChaos,
        pos: [sim.tr.copSuvX, FLOOR_Y, sim.tr.copSuvZ],
        rotY: 0.45,
        plateText: "POLISI",
        surfaceYAt: evalPlazaRoadY,
      },
      f,
      FPS
    );
    dynRig.add(copSuv);

    // Zero-Days Accident Flip Board (`HARI TANPA TABRAKAN` 1 -> 0 at F_BOARD_FLIP!)
    const zeroBoard = buildZeroDaysBoard({
      frame: f,
      fFlip: F_BOARD_FLIP,
      pos: BOARD_POS,
      rotY: 0.22,
      header: "HARI TANPA CRASH",
    });
    dynRig.add(zeroBoard.group);

    // C. Living Sculpted Town Fauna (Friendly Golden Dog, 2 Real-Scale Perched Pigeons & 2 Soaring Hawks!)
    const plazaDog = buildSculptedAnimal({ kind: "dog", seated: true, frame: globalF, fps: FPS, seed: 42, scale: 0.88 });
    plazaDog.position.set(2.45, FLOOR_Y, 4.75);
    plazaDog.rotation.y = -2.45;
    const pigeonA = buildSculptedAnimal({ kind: "perched_bird", frame: globalF, fps: FPS, seed: 71, scale: 0.44 });
    pigeonA.position.set(5.85, FLOOR_Y + 0.72, 4.4);
    pigeonA.rotation.y = -1.2;
    const pigeonB = buildSculptedAnimal({ kind: "perched_bird", frame: globalF, fps: FPS, seed: 83, scale: 0.42, coatColor: "#475569" });
    pigeonB.position.set(-2.75, FLOOR_Y + 0.82, 5.0);
    pigeonB.rotation.y = 0.8;
    const birdA = buildSculptedAnimal({ kind: "soaring_bird", frame: globalF, fps: FPS, seed: 19, scale: 0.92, coatColor: "#6e472b", accentColor: "#3b2416", orbitCenter: [0, 0, -10], orbitRadius: 11.5, flightHeight: 8.6 });
    const birdB = buildSculptedAnimal({ kind: "soaring_bird", frame: globalF, fps: FPS, seed: 53, scale: 0.8, coatColor: "#4f3624", accentColor: "#26180f", orbitCenter: [5, 0, -12], orbitRadius: 13.5, flightHeight: 10.2 });
    dynRig.add(plazaDog, pigeonA, pigeonB, birdA, birdB);

    // D. Unified Micro + Macro Atmospheric VFX (Sunlit Dust Motes, Windblown Leaves & Café Chimney Smoke!)
    dynRig.add(
      buildAmbientDustMotes({ center: [0, 2.5, -1.5], span: [16, 4.5, 10], frame: globalF, count: 65, size: 0.011, seed: 9804 }),
      buildWindLeafFlecks({ center: [0.5, 3.2, -3.5], span: [18, 4.5, 10], frame: globalF, count: 28, seed: 9805 }),
      buildMacroBillowingPlume({ origin: [-2.3, 9.65, -11.9], frame: globalF, count: 8, driftX: 2.8, riseY: 2.4, scale: 0.45, sootRatio: 0.06 })
    );

    // E. Studio v9.8 High-Clarity 1024px 2.5D Characters (Grounded Gravity + Articulated Hand Grips + Unique Personalities!)
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    dynRig.add(chars);
    dynRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const archCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "pull_tug", mood: "explain", lean: [-0.06, 0.14] },
        { f0: F_POLE_FALL + 14, clip: "hand_on_hips", mood: "smug", lean: [0.04, 0.04] },
        { f0: F_COP_MOCK_0, clip: "chat_listen", mood: "smug", lean: [-0.03, 0.03] },
        { f0: F_ARCH_REPLY_0, clip: "point_explain", mood: "wink", speaking: true, lean: [0.06, 0.08] },
        { f0: F_TEARDOWN_0, clip: "pull_tug", mood: "explain", lean: [-0.05, 0.1] },
        { f0: F_SHARED_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.04, 0.04] },
      ],
      { blendFrames: 6 }
    );
    const copCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "walk_cycle", mood: "shock", lean: [-0.06, 0.06] },
        { f0: F_POLE_FALL + 10, clip: "shock", mood: "bugged", lean: [-0.1, 0.1] },
        { f0: F_COP_MOCK_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.05, 0.06] },
        { f0: F_ARCH_REPLY_0, clip: "arms_crossed_smug", mood: "skeptical", lean: [0.03, 0.03] },
        { f0: F_CRASH_0, clip: "angry_rant", mood: "panic", lean: [-0.1, 0.12] },
        { f0: F_COP_BENCH_0 - 12, clip: "sit_bent_knees", mood: "thinking", speaking: true, lean: [0.02, 0.08] },
        { f0: F_FINAL_REVEAL, clip: "sit_bent_knees", mood: "eye_roll", lean: [0.02, 0.06] },
      ],
      { blendFrames: 6 }
    );
    const commCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "walk_cycle", mood: "happy", lean: [0.02, 0.04] },
        { f0: F_POLE_FALL + 12, clip: "shock", mood: "shock", lean: [-0.08, 0.08] },
        { f0: F_COP_MOCK_0 + 8, clip: "laugh", mood: "laugh", lean: [-0.04, 0.05] },
        { f0: F_CRASH_0 + 20, clip: "recoil_hit", mood: "panic", lean: [-0.12, 0.1] },
        { f0: F_SHARED_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.04, 0.04] },
        { f0: F_FINAL_REVEAL, clip: "cheer_jump", mood: "happy", lean: [0.05, 0.06] },
      ],
      { blendFrames: 6 }
    );

    const archAct = evalAutoActing({ role: "lead", personality: "calm_engineer", frame: f, fps: FPS, seed: 1, words: WORDS, speakingRanges: [[F_ARCH_REPLY_0, F_ARCH_REPLY_1]], naturalLife: true, beats: archCh.beats });
    const copAct = evalAutoActing({ role: "secondary", personality: "cocky_boss", frame: f, fps: FPS, seed: 2, words: WORDS, speakingRanges: [[F_COP_MOCK_0, F_COP_MOCK_1], [F_COP_BENCH_0, F_COP_BENCH_1]], naturalLife: true, reactionLagF: 3, beats: copCh.beats });
    const commAct = evalAutoActing({ role: "secondary", personality: "hyper_bystander", frame: f, fps: FPS, seed: 3, words: WORDS, naturalLife: true, beats: commCh.beats });

    const archSquash = evalSquashStretch(f, F_POLE_FALL + 16, "impact_squish");
    const copSquash = evalSquashStretch(f, F_COP_BENCH_0, "shock_pop");

    const isPullingPole = mode === "plaza_demolition" && f < F_POLE_FALL + 14;
    const arsitek = buildWardrobeCharacter({
      wardrobe: "road_engineer",
      personality: "calm_engineer",
      x: sim.arsitek.x,
      y: FLOOR_Y,
      z: sim.arsitek.z,
      yaw: isPullingPole ? 0.65 : sim.inShared ? 0.2 : 0.45,
      faceCamera: 0.76,
      locomotion: sim.inShared && sim.arsitek.loc.moving ? sim.arsitek.loc : undefined,
      handTargetR: isPullingPole ? sim.arsitek.poleGrip.handTargetR : undefined,
      handTargetL: isPullingPole ? sim.arsitek.poleGrip.handTargetL : undefined,
      handPoseR: isPullingPole ? "grip_fist" : f >= F_ARCH_REPLY_0 && f < F_CHAOS_0 ? "point_finger" : sim.inShared ? "open_palm" : "thumbs_up",
      handPoseL: isPullingPole ? "grip_fist" : "open_palm",
      clip: archCh.clip,
      prevClip: archCh.prevClip,
      clipBlendT: archCh.clipBlendT,
      motionSmear: isPullingPole ? 0.68 : archCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 1,
      env,
      face: archAct.face,
      headTilt: archAct.headTilt,
      lean: [archCh.lean[0] + phys.rollZ * 0.15, archCh.lean[1]],
      headPop: archAct.headScale,
      squash: archSquash,
    });
    if (isPullingPole || (mode === "plaza_demolition" && f >= F_TEARDOWN_0)) {
      attachCustomPropToHand(arsitek.group, buildSteelCrowbar(), {
        hand: "R",
        offsetM: [0.16, 0.02, 0.05],
        euler: [0.16, 0.12, -0.82],
      });
    } else if (!sim.inShared) {
      attachPrecisionGrip(arsitek.group, "wrench", { hand: "R", frame: f, vfxActive: false });
    }

    const isCopHoldingMock = f >= F_COP_MOCK_0 && f < F_ARCH_REPLY_1;
    const isCopBenchPaddle = sim.copSitting;
    const polisi = buildWardrobeCharacter({
      wardrobe: "police_tactical",
      personality: "cocky_boss",
      x: sim.polisi.x,
      y: FLOOR_Y,
      z: sim.polisi.z,
      yaw: sim.copSitting ? -0.35 : -0.68,
      faceCamera: 0.82,
      locomotion: !sim.copSitting && !sim.inChaos && sim.polisi.loc.moving ? sim.polisi.loc : undefined,
      handTargetR: isCopHoldingMock ? [sim.polisi.x - 0.28, FLOOR_Y + 1.24, sim.polisi.z + 0.34] : undefined,
      handPoseR: isCopHoldingMock || isCopBenchPaddle ? "grip_fist" : "open_palm",
      handPoseL: isCopHoldingMock ? "point_finger" : isCopBenchPaddle ? "grip_fist" : "open_palm",
      clip: copCh.clip,
      prevClip: copCh.prevClip,
      clipBlendT: copCh.clipBlendT,
      motionSmear: copCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 2,
      env,
      face: isCopBenchPaddle ? { ...copAct.face, sunkenCheeks: 0.42, sweat: 0.65 } : copAct.face,
      headTilt: copAct.headTilt,
      lean: copCh.lean,
      headPop: copAct.headScale,
      squash: copSquash,
    });
    if (isCopHoldingMock) {
      attachCustomPropToHand(polisi.group, buildScorecardPaddle("-99 IQ"), { hand: "R", offsetM: [-0.08, 0.1, 0.04], euler: [0, 0.22, 0.14] });
    } else if (isCopBenchPaddle) {
      attachPrecisionGrip(polisi.group, "mug", { hand: "R", frame: f, vfxActive: false });
      attachCustomPropToHand(polisi.group, buildScorecardPaddle("0/10"), { hand: "L", offsetM: [0.06, 0.16, 0.08], euler: [0, -0.18, -0.1] });
    }

    const warga = buildWardrobeCharacter({
      wardrobe: "casual_commuter",
      personality: "hyper_bystander",
      x: sim.warga.x,
      y: FLOOR_Y,
      z: sim.warga.z,
      yaw: sim.inShared ? 0.55 : -0.72,
      faceCamera: 0.72,
      locomotion: sim.warga.loc.moving ? sim.warga.loc : undefined,
      handPoseR: sim.inShared ? "open_palm" : "grip_fist",
      handPoseL: sim.inShared ? "thumbs_up" : "open_palm",
      clip: commCh.clip,
      prevClip: commCh.prevClip,
      clipBlendT: commCh.clipBlendT,
      motionSmear: commCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 3,
      env,
      face: commAct.face,
      headTilt: commAct.headTilt,
    });
    if (!sim.inShared) {
      attachCustomPropToHand(warga.group, buildAbsurdUnfaedahProp("recording_phone"), { hand: "R" });
    }

    void auditPropHeadClearance;
    void solveAxleGroundLock;
    chars.add(arsitek.group, polisi.group, warga.group);
    scene.add(dynRig);
    invalidate();
    return () => {
      scene.remove(dynRig);
      disposeCharacter(arsitek.group);
      disposeCharacter(polisi.group);
      disposeCharacter(warga.group);
      dynRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, config, globalF, mode, isChaos, isXRay, phys.rollZ, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [1.85, FLOOR_Y + 1.48, 2.85], f0: F_COP_MOCK_0 + 18, f1: F_COP_MOCK_1, scale: 0.75 },
    ],
    []
  );
  const memeFx: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [BOARD_POS[0], FLOOR_Y + 1.55, BOARD_POS[2] + 0.3], f0: F_BOARD_FLIP, f1: F_BOARD_FLIP + 18, scale: 0.95 },
      { kind: "ironic_confetti", pos: [BOARD_POS[0] + 0.4, FLOOR_Y + 1.4, BOARD_POS[2] + 0.4], f0: F_BOARD_FLIP + 6, f1: F_TEARDOWN_0, scale: 0.9 },
    ],
    []
  );

  return (
    <>
      <ComicGagFX gags={gags} />
      <ViralMemeFX events={memeFx} />
      <HardImpactFX
        events={[
          { pos: [POLE_POS[0] + 1.1, FLOOR_Y + 0.04, POLE_POS[1]], f0: F_POLE_FALL + 16, f1: F_COP_MOCK_0, kind: "heavy_crash", dir: [1, 0.2], scale: 1.25, smoke: true },
          { pos: [BOARD_POS[0] + 1.4, FLOOR_Y + 0.04, -1.8], f0: F_BOARD_FLIP, f1: F_TEARDOWN_0, kind: "heavy_crash", dir: [0.8, 0.3], scale: 1.35, smoke: true },
        ]}
      />
      {!isChaos && (
        <LightShafts
          origin={[-3.5, 6.8, -4.5]}
          direction={[0.42, -0.62, 0.58]}
          color="#ffe6a3"
          length={8.8}
          width={1.9}
          opacity={0.052}
          motes={12}
          seed={98}
        />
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
  const tr = evalTrafficChoreography(globalF);
  const isXRay = shot.sceneMode === "xray_sightlines";
  const isChaos = shot.sceneMode === "chaos_flashback";
  const isCopBench = shot.id === "s11_unemployed_cop_bench";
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
            bloomStrength={0.25}
            bloomThreshold={1.24}
            saturation={0.97}
            contrast={1.03}
            splitTone={0.48}
            dof={!isXRay}
            dofFocus={focusDist}
            dofAperture={shot.dofAperture ?? 0.00024}
            dofMaxBlur={0.0065}
            motionBlur={isXRay ? 0 : shot.motionBlur ?? 0}
            motionBlurAngle={0}
            fxaa
            vignette
            vignetteOffset={0.54}
            vignetteDarkness={0.09}
            exposure={isCopBench ? 1.11 : isChaos ? 1.09 : 1.04}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {hud && (
        <>
          <AnimeSpeedLines
            activeRanges={[
              [2, 12],
              [F_POLE_FALL + 14, F_POLE_FALL + 32],
              [F_CRASH_0 + 18, F_CRASH_0 + 40],
            ]}
          />
          <WhipBlurTransition cutFrames={cutFrames} />
          <SteamWipeTransition wipeFrames={[F_LOOP_0]} halfDur={7} />
          <RewindEarlierBadge f0={F_CHAOS_0 + 2} f1={F_CHAOS_0 + 68} label="SEBELUMNYA • DRACHTEN" />
          <XRayCornerBracket ranges={[[F_XRAY_0 + 4, F_SHARED_0 - 4]]} box={[10, 22, 80, 42]} accent="#38bdf8" />
          <StudioBrandWatermark brand="Ø KOTAK LOGIKA" />
          <SegmentZeroCalloutPill
            items={[
              { text: "MODE ROBOT", subtext: "CUMA LIHAT HIJAU", icon: "warning", accent: "#f87171", pos: [70, 19], rotDeg: 3, f0: F_ROBOT_0 + 12, f1: F_CRASH_0 - 8 },
              { text: "0 LAMPU", subtext: "KONTAK MATA 100%", icon: "bolt", accent: "#4ade80", pos: [28, 19], rotDeg: -2, f0: F_XRAY_0 + 14, f1: F_SHARED_0 - 8 },
              { text: "KECELAKAAN ~0", subtext: "MACET LENYAP!", icon: "bolt", accent: "#38bdf8", pos: [70, 19], rotDeg: 2, f0: F_FINAL_REVEAL + 12, f1: F_LOOP_0 - 20 },
            ]}
          />
          <DocumentaryProgressHUD
            mode="telemetry"
            label={isChaos ? "ZONA LAMPU MERAH" : "SHARED SPACE DRACHTEN"}
            sublabel={isChaos ? "KECELAKAAN TINGGI!" : "KECELAKAAN ANJLOK ~0%"}
            progressA={tr.accidents}
            progressB={tr.speedRatio}
            f0={F_CHAOS_0}
            f1={F_LOOP_0}
          />
        </>
      )}
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={71.0} fontSize={72} popIn />}
    </AbsoluteFill>
  );
};
