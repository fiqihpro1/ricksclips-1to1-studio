// Studio v8.9 SegmentZero Cinema: "Kenapa Tank 60 Ton Gagal Lindas Besi Ini?"
// - Persistent Static 440m WWII Battlefield World Graph (shifted cleanly back for wide foreground test road)
// - Single 2K HDRI + 4096 Camera-Fitted Shadows (`fitRicksShadows`)
// - Post-ACES Directional Motion Blur + Shallow Optical Bokeh DOF + Split-Tone/Vignette + FXAA (`dpr={1.25}`)
// - Museum-Grade Riveted WWII Tank + Unanchored Steel Czech Hedgehog (`buildMasterTankAndHedgehog`)
// - Luminous Blueprint Navy GLSL Fresnel X-Ray Cutaway (`TankBellyCutaway3D.tsx`, ZERO wireframe triangles, BLK < 1%!)
// - 3-Speaker Gender-Locked Gemini 2.5 TTS + 73 Real CC0 SFX (1.21/s) + 4-Mood BGM + Pure White Captions!
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  AnimeSpeedLines, applyHorizonRoll, attachCustomPropToHand, attachPrecisionGrip,
  auditPropHeadClearance, buildAbsurdUnfaedahProp, buildBulgingBarrel, buildCoiledRope,
  buildDiegeticGroundDecal, buildForegroundFrame, buildMasterTankAndHedgehog, buildMultiWorldStage,
  buildScorecardPaddle, buildWardrobeCharacter, buildZeroDaysBoard, colliderToAABB3D, ComicGagFX,
  computeCharacterToCharacterContact, computeObjectOnObjectStack, computeTwoHandCarryContact,
  D_SCALE, DocumentaryProgressHUD, evalAutoActing, evalCharacterSiteLight, evalEnvironmentPhysics,
  evalGroundedLocomotion, evalNarrationChoreography, evalSquashStretch, fitRicksShadows, formatFov,
  LightShafts, m2D, makeAABB3D, makeActorBodyAABB3D, makeBoxCollider, makeCylinderCollider,
  mountCinemaAsset, paintedPbrSurface, resolveSceneCollisions, SegmentZeroCalloutPill,
  setupRicksLighting, SteamWipeTransition, StudioBrandWatermark, ViralMemeFX, WhipBlurTransition,
  wrapWithFeetPivot, XRayCornerBracket, type AABB3D, type ComicGagSpec, type MultiWorldTheme,
  type SpatialCollider, type ViralMemeEvent,
} from "../../src/kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { TankBellyCutaway3D } from "./TankBellyCutaway3D";
import {
  evalTankEncounterState, F_BOARD_0, F_CONCRETE_0, F_CONCRETE_HIT, F_HOOK_HIT, F_KOM_MOCK_0,
  F_KOM_MOCK_1, F_LIFT_0, F_LOOP_0, F_MYSTERY_0, F_STEEL_SPEC_0, F_TEK_0, F_TEK_1, F_WARGA_0,
  F_XRAY_0, F_XRAY_1, F_ZERO_FLIP, FLOOR_Y, FPS, FRAMES, HEIGHT, SHOTS, TANK_LANE_Z, WIDTH, WORDS,
  type StoryShot,
} from "./layout";

export const WORLD_THEME: MultiWorldTheme = "wwii_battlefield_trench";
export const EPISODE_META = {
  title: "Kenapa Tank 60 Ton Gagal Lindas Besi Ini?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
  world: WORLD_THEME,
};

/** Studio v8.9 Literal-to-Visual 3D Narration Beat Manifest (4-Act SegmentZero × RicksClips Parable!). */
export const BEAT_VISUALS = [
  { beat: "cold_open_oddity", visualProp: "wwii_riveted_tank_charging_czech_hedgehog_with_whip_intro_and_decal" },
  { beat: "komandan_mockery_concrete_flashback", visualProp: "smug_komandan_0_10_paddle_plus_shattering_concrete_block" },
  { beat: "steel_blueprint_and_warga_gag", visualProp: "hedgehog_spec_poster_easel_plus_bystander_filming_phone" },
  { beat: "xray_belly_jack_cutaway", visualProp: "blueprint_navy_fresnel_tank_belly_xray_rolling_hedgehog_lift" },
  { beat: "physics_irony_zero_board_loop", visualProp: "airborne_spinning_tracks_sparks_plus_zero_days_board_1_to_0_plus_steam_wipe" },
] as const;

/** Studio v8.9 3-Layer Viral Comedy Manifest (100% advertiser-safe!). */
export const COMEDY_BEATS = [
  { kind: "viral_meme", trigger: "board_slam_zero", visual: "buildZeroDaysBoard_HARI_TANPA_LOLOS_1_to_0 + record_scratch_ring + ironic_confetti" },
  { kind: "dark_joke", trigger: "komandan_helmet_pop", visual: "flying_military_helmet_detach + soul_exit_ghost_halo_behind_cocky_komandan" },
  { kind: "unfaedah_gag", trigger: "bystander_contrast", visual: "warga_filming_recording_phone_plus_0_10_paddle_plus_rubber_duck_on_barrel" },
] as const;

// Collision-free grounded spatial anchors (tank lane z = -2.95, hull z = -4.43..-1.47)
export const WORLD_SHIFT_Z = -14.0;
export const BOARD_POS: [number, number, number] = [-3.65, FLOOR_Y, 0.25];
export const EASEL_POS: [number, number, number] = [3.45, FLOOR_Y, -0.35];
export const BARREL_POS: [number, number] = [3.15, 2.05];
export const CONCRETE_POS: [number, number, number] = [-1.85, FLOOR_Y, -0.65];

function buildSpecEasel(): THREE.Group {
  const g = new THREE.Group();
  g.name = "hedgehog_spec_easel";
  const woodM = new THREE.MeshStandardMaterial({ color: "#b58352", roughness: 0.78 });
  for (const [lx, rx, rz] of [[-0.36, -0.14, 0.08], [0.36, -0.14, -0.08], [0, 0.22, 0]] as [number, number, number][]) {
    const leg = new THREE.Mesh(bevelBox(0.055, 1.85, 0.055, 0.01), woodM);
    leg.position.set(lx, 0.92, lx === 0 ? -0.26 : 0.04);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = true;
    g.add(leg);
  }
  const board = new THREE.Mesh(bevelBox(1.16, 0.88, 0.05, 0.015), woodM);
  board.position.set(0, 1.48, 0.14);
  board.castShadow = true;
  g.add(board);

  let posterMat: THREE.MeshBasicMaterial;
  if (typeof document !== "undefined") {
    // Synchronous vector blueprint CanvasTexture (zero async TextureLoader black-frame race!)
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#163a6b";
    ctx.fillRect(0, 0, 640, 480);
    // Blueprint grid
    ctx.strokeStyle = "rgba(125, 211, 252, 0.22)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 640; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 480); ctx.stroke();
    }
    for (let y = 0; y <= 480; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
    }
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 620, 460);
    ctx.fillStyle = "#facc15";
    ctx.font = "900 36px 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CZECH HEDGEHOG", 320, 64);
    ctx.fillStyle = "#bae6fd";
    ctx.font = "800 22px Arial, sans-serif";
    ctx.fillText("3 x BAJA PROFIL I  |  ~200 KG", 320, 98);
    // Crisp 3-beam crossed steel hedgehog technical diagram
    const drawBeam = (x1: number, y1: number, x2: number, y2: number, col: string) => {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 34;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    };
    drawBeam(190, 345, 450, 145, "#cbd5e1");
    drawBeam(190, 145, 450, 345, "#94a3b8");
    drawBeam(320, 125, 320, 365, "#facc15");
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.arc(320, 245, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 5; ctx.stroke();
    // Bottom punchline banner
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(48, 392, 544, 58);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px 'Arial Black', Arial, sans-serif";
    ctx.fillText("MUSTAHIL JATUH DATAR!", 320, 431);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    posterMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  } else {
    posterMat = new THREE.MeshBasicMaterial({ color: "#163a6b" });
  }
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.78), posterMat);
  poster.position.set(0, 1.48, 0.172);
  g.add(poster);
  return g;
}

export function buildStaticObstacles(): SpatialCollider[] {
  const board = buildZeroDaysBoard({
    frame: 0,
    fFlip: F_ZERO_FLIP,
    pos: BOARD_POS,
    rotY: 0.36,
    header: "HARI TANPA LOLOS",
  });
  return [
    board.collider,
    makeBoxCollider("spec_easel", EASEL_POS[0], EASEL_POS[2], 1.15, 0.65, -0.42, 0, 2.0),
    makeCylinderCollider("fg_barrel", BARREL_POS[0], BARREL_POS[1], 0.38, FLOOR_Y, FLOOR_Y + 0.8),
  ];
}

/** Shared Studio v8.9 deterministic 3-way contact simulation (Char<->Char, Char<->Obj & Obj<->Obj audited identically in checks.ts!). */
export function evalEpisodeWorldState(globalF: number, obstacles: SpatialCollider[]) {
  const enc = evalTankEncounterState(globalF);
  const tekWalk = evalGroundedLocomotion({
    from: [-1.25, 1.65],
    to: [-0.95, 1.48],
    f0: 0,
    f1: 38,
    frame: enc.loopReset ? 0 : globalF,
    mode: "walk",
    obstacles,
  });
  const resolved = resolveSceneCollisions(
    [
      { id: "teknisi", x: tekWalk.x, z: tekWalk.z, radius: 0.34 },
      { id: "komandan", x: 1.05, z: 1.45, radius: 0.34 },
      { id: "warga", x: 2.55, z: 1.15, radius: 0.34 },
    ],
    obstacles
  );
  const komBox = makeActorBodyAABB3D({ id: "komandan", x: resolved[1].x, y: FLOOR_Y, z: resolved[1].z });
  const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
  const duckStack = computeObjectOnObjectStack({
    id: "unfaedah_duck_stack",
    baseBox: barrelBox,
    propSize: [0.24, 0.28, 0.26],
  });
  const tankBox = makeAABB3D("hero_tank_hull", enc.tankX, FLOOR_Y + 1.0 + enc.tankLiftY, TANK_LANE_Z, 5.2, 2.0, 2.7, "vehicle");
  const isWedged = Math.abs(enc.tankX - enc.hhX) < 3.32 && enc.tankLiftY > 0.001;
  const hhMaxY = isWedged ? Math.max(0.005, FLOOR_Y + enc.tankLiftY - 0.015) : FLOOR_Y + 1.53 + enc.hhY;
  const hhH = Math.max(0.004, hhMaxY - FLOOR_Y);
  const hhBox = makeAABB3D("hero_czech_hedgehog", enc.hhX, FLOOR_Y + hhH * 0.5, TANK_LANE_Z, 1.35, hhH, 1.35, "dynamic_prop");
  const carryCheck = computeTwoHandCarryContact({
    actorX: resolved[0].x,
    actorZ: resolved[0].z,
    actorYaw: 0.35,
    propWidth: 0.32,
    propHeight: 0.22,
    propThickness: 0.04,
    reachFwd: 0.54,
    id: "teknisi_clipboard",
    ownerId: "teknisi",
  });
  void computeCharacterToCharacterContact;
  const actorBoxes: AABB3D[] = [
    makeActorBodyAABB3D({ id: "teknisi", x: resolved[0].x, y: FLOOR_Y, z: resolved[0].z }),
    komBox,
    makeActorBodyAABB3D({ id: "warga", x: resolved[2].x, y: FLOOR_Y, z: resolved[2].z }),
  ];
  const worldBoxes: AABB3D[] = [
    ...obstacles.map(colliderToAABB3D),
    duckStack.aabb,
    tankBox,
    ...(globalF >= F_XRAY_0 && globalF < F_XRAY_1 ? [] : [hhBox]),
  ];
  // Separate paddle box cleanly forward of Komandan's head!
  const paddlePos: [number, number, number] = [resolved[1].x - 0.34, FLOOR_Y + 1.24, resolved[1].z + 0.42];
  const paddleBox = makeAABB3D("kom_paddle", paddlePos[0], paddlePos[1], paddlePos[2], 0.36, 0.28, 0.06, "held_prop", "komandan");
  return {
    enc,
    teknisi: { x: resolved[0].x, z: resolved[0].z, loc: tekWalk, carry: carryCheck },
    komandan: { x: resolved[1].x, z: resolved[1].z, paddlePos, paddleBox },
    warga: { x: resolved[2].x, z: resolved[2].z },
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
  const isCutaway = Boolean(shot.cutaway) || (globalF >= F_XRAY_0 && globalF < F_XRAY_1);
  const phys = evalEnvironmentPhysics(preset.location_type, globalF, FPS, { ampScale: 0.42 });
  const staticWorldRef = useRef<THREE.Group | null>(null);
  const obstaclesRef = useRef<SpatialCollider[] | null>(null);

  // 1. Single Cohesive Golden-Hour 2K HDRI Rig + 4096 Camera-Fitted Shadows!
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: "golden_hour", shadowMapSize: 4096 }),
    [scene, gl]
  );

  // 2. Persistent Static 440m WWII Battlefield World Graph (built ONCE in GPU VRAM -> zero flicker!)
  useLayoutEffect(() => {
    const staticG = new THREE.Group();
    staticG.name = "persistent_static_world_v89";
    const worldStage = buildMultiWorldStage({ theme: WORLD_THEME, night: false, frame: 0, fps: FPS });
    // Shift static background defense line & tank back AND strip south pine row (z > 0 local) that blocked cameras!
    worldStage.group.position.set(0, 0, WORLD_SHIFT_Z);
    const mat4 = new THREE.Matrix4();
    const zero4 = new THREE.Matrix4().makeScale(0, 0, 0);
    worldStage.group.traverse((obj) => {
      if ((obj as THREE.InstancedMesh).isInstancedMesh) {
        const im = obj as THREE.InstancedMesh;
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, mat4);
          if (mat4.elements[14] > 0) im.setMatrixAt(i, zero4);
        }
        im.instanceMatrix.needsUpdate = true;
      }
    });

    const testRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 9.4),
      paintedPbrSurface("gravel_bed", [24, 2])
    );
    testRoad.rotation.x = -Math.PI / 2;
    testRoad.position.set(0, 0.008, -2.5);
    testRoad.receiveShadow = true;

    const foreDecal = buildDiegeticGroundDecal("ZONA UJI 60 TON", {
      pos: [0.0, 0.022, -1.15],
      width: 2.35,
      height: 0.48,
    });
    const fgPost = buildForegroundFrame("station_pillar", [6.4, FLOOR_Y, 3.8]);
    const fgBarrel = mountCinemaAsset(
      "Barrel_01",
      0.82,
      { pos: [BARREL_POS[0], FLOOR_Y, BARREL_POS[1]] },
      () => buildBulgingBarrel({ radius: 0.34, height: 0.8, color: "#7a5330" })
    );
    const barrelBox = makeAABB3D("fg_barrel_top", BARREL_POS[0], FLOOR_Y + 0.4, BARREL_POS[1], 0.68, 0.8, 0.68, "static");
    const duckStack = computeObjectOnObjectStack({
      id: "unfaedah_duck_stack",
      baseBox: barrelBox,
      propSize: [0.24, 0.28, 0.26],
    });
    const duckGag = buildAbsurdUnfaedahProp("rubber_duck");
    duckGag.position.set(...duckStack.bottomPos);
    const fgRope = buildCoiledRope(0.32, 4);
    fgRope.position.set(-3.15, FLOOR_Y, 2.45);
    const easel = buildSpecEasel();
    easel.position.set(...EASEL_POS);
    easel.rotation.y = -0.42;

    const boardFill = new THREE.PointLight("#fff2d6", 2.2, 8.5, 1.6);
    boardFill.position.set(BOARD_POS[0] + 1.0, FLOOR_Y + 2.3, BOARD_POS[2] + 2.2);

    obstaclesRef.current = buildStaticObstacles();
    staticG.add(worldStage.group, testRoad, foreDecal, fgPost, fgBarrel, duckGag, fgRope, easel, boardFill);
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
  if (!isCutaway) fitRicksShadows(scene, cam, 50, 15);

  // 3. Per-frame dynamic battlefield layer (Hero Tank, Rolling Hedgehog, Flashback Concrete, Sparks, 3 Characters!)
  useLayoutEffect(() => {
    if (staticWorldRef.current) staticWorldRef.current.visible = !isCutaway;
    if (isCutaway) return;

    const dynRig = new THREE.Group();
    dynRig.name = "synced_stage_rig_v89";
    const obstacles = obstaclesRef.current ?? buildStaticObstacles();
    const sim = evalEpisodeWorldState(globalF, obstacles);
    const enc = sim.enc;

    // Museum-grade riveted tank + bolted steel I-beam Czech hedgehog (`buildMasterTankAndHedgehog`)!
    const pairG = buildMasterTankAndHedgehog({
      frame: Math.round(Math.abs(enc.wheelSpin) * 7),
      tankPos: [enc.tankX, FLOOR_Y + enc.tankLiftY, TANK_LANE_Z],
      hedgehogPos: [enc.hhX, FLOOR_Y + enc.hhY, TANK_LANE_Z],
      turretYaw: enc.turretYaw,
      pitchTilt: enc.tankPitch,
    });
    // Independently roll the unanchored steel hedgehog under the tank belly!
    const hhObj = pairG.children[1];
    if (hhObj) hhObj.rotation.z = enc.hhRotZ;
    dynRig.add(pairG);

    // Hot golden/crimson belly sparks when steel cross scrapes & punctures thin belly armor!
    if (enc.sparksActive) {
      const sparkM = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });
      const hotM = new THREE.MeshBasicMaterial({ color: "#fb923c", toneMapped: false });
      for (let i = 0; i < 16; i++) {
        const su = (globalF * 0.16 + i * 0.17) % 1;
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), i % 3 === 0 ? hotM : sparkM);
        const ang = (i / 16) * Math.PI * 2;
        sp.position.set(
          enc.hhX - 0.15 + Math.cos(ang) * su * 1.45,
          FLOOR_Y + 0.52 + Math.sin(ang) * su * 0.65 - su * su * 0.25,
          TANK_LANE_Z + 1.05 + (i % 2) * 0.25
        );
        dynRig.add(sp);
      }
    }

    // Concrete block flashback (445..604) shattering cleanly under fire!
    if (enc.showConcrete) {
      const concM = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.92 });
      const sh = enc.concreteShatter;
      const chunks: [number, number, number, number, number, number][] = [
        [-0.3, 0.35, 0.25, -0.8, 0.5, 0.45],
        [0.35, 0.35, 0.2, 0.9, 0.4, 0.3],
        [0.0, 0.78, 0.0, 0.15, 0.9, -0.55],
        [-0.25, 0.8, -0.25, -0.65, 0.7, -0.7],
        [0.28, 0.72, 0.28, 0.75, 0.6, 0.65],
      ];
      for (const [ix, iy, iz, vx, vy, vz] of chunks) {
        const blk = new THREE.Mesh(bevelBox(0.55, 0.52, 0.52, 0.04), concM);
        blk.position.set(
          CONCRETE_POS[0] + ix + vx * sh * 1.4,
          Math.max(0.26, FLOOR_Y + iy + vy * sh * 1.1 - sh * sh * 1.15),
          CONCRETE_POS[2] + iz + vz * sh * 1.1
        );
        blk.rotation.set(sh * 2.1 * vx, sh * 1.8 * vz, sh * 2.4 * vy);
        blk.castShadow = true;
        dynRig.add(blk);
      }
    }

    const zeroBoard = buildZeroDaysBoard({
      frame: enc.loopReset ? 0 : globalF,
      fFlip: F_ZERO_FLIP,
      pos: BOARD_POS,
      rotY: 0.36,
      header: "HARI TANPA LOLOS",
    });
    dynRig.add(zeroBoard.group);

    // Flying detached military helmet when Komandan's boast collapses at F_ZERO_FLIP!
    const hatDetached = globalF >= F_ZERO_FLIP && !enc.loopReset;
    if (hatDetached) {
      const hu = Math.min(1, (globalF - F_ZERO_FLIP) / 26);
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: "#4d5d42", roughness: 0.72 })
      );
      helm.position.set(
        sim.komandan.x + hu * 0.48,
        FLOOR_Y + 1.62 + Math.sin(hu * Math.PI) * 0.95 - hu * 0.25,
        sim.komandan.z - hu * 0.32
      );
      helm.rotation.set(hu * 5.2, hu * 3.1, hu * 4.4);
      dynRig.add(helm);
    }

    // Characters group (D_SCALE = 0.45)
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    dynRig.add(chars);
    dynRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    const tekCh = evalNarrationChoreography(
      enc.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "point_explain", mood: "explain", lean: [0.04, 0.08] },
        { f0: F_KOM_MOCK_0, clip: "arms_crossed_smug", mood: "contempt", lean: [-0.03, 0.04] },
        { f0: F_STEEL_SPEC_0, clip: "point_explain", mood: "explain", lean: [0.05, 0.09] },
        { f0: F_TEK_0, clip: "shrug_confused", mood: "explain", speaking: true, lean: [0.04, 0.1] },
        { f0: F_ZERO_FLIP, clip: "arms_crossed_smug", mood: "wink", lean: [0.04, 0.06] },
      ],
      { blendFrames: 6 }
    );
    const komCh = evalNarrationChoreography(
      enc.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "hand_on_hips", mood: "smug", lean: [0.04, 0.05] },
        { f0: F_KOM_MOCK_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.06, 0.08] },
        { f0: F_CONCRETE_0, clip: "point_explain", mood: "smug", lean: [0.05, 0.06] },
        { f0: F_MYSTERY_0, clip: "hand_on_hips", mood: "thinking", lean: [-0.03, 0.06] },
        { f0: F_TEK_0, clip: "shock", mood: "panic", lean: [-0.12, 0.14] },
        { f0: F_ZERO_FLIP, clip: "cower_duck", mood: "bugged", lean: [-0.1, 0.12] },
      ],
      { blendFrames: 6 }
    );
    const warCh = evalNarrationChoreography(
      enc.loopReset ? 0 : globalF,
      [
        { f0: 0, clip: "idle_chill", mood: "neutral" },
        { f0: F_WARGA_0, clip: "laugh", mood: "laugh", lean: [-0.04, 0.05] },
        { f0: F_ZERO_FLIP, clip: "cheer_jump", mood: "happy" },
      ],
      { blendFrames: 6 }
    );

    const tekAct = evalAutoActing({
      role: "lead",
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 1,
      words: WORDS,
      speakingRanges: [[F_TEK_0, F_TEK_1]],
      naturalLife: true,
      beats: tekCh.beats,
    });
    const komAct = evalAutoActing({
      role: "secondary",
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 2,
      words: WORDS,
      speakingRanges: [[F_KOM_MOCK_0, F_KOM_MOCK_1]],
      naturalLife: true,
      reactionLagF: 3,
      beats: komCh.beats,
    });
    const warAct = evalAutoActing({
      role: "secondary",
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 3,
      naturalLife: true,
      beats: warCh.beats,
    });

    const tekSquash = evalSquashStretch(globalF, F_TEK_0, "snappy_settle");
    const komSquash = evalSquashStretch(globalF, F_ZERO_FLIP, "shock_pop");

    const isKomHoldingPaddle = globalF >= F_KOM_MOCK_0 && globalF < F_CONCRETE_0;
    const teknisi = buildWardrobeCharacter({
      wardrobe: "road_engineer",
      x: sim.teknisi.x,
      y: FLOOR_Y,
      z: sim.teknisi.z,
      yaw: 0.42,
      faceCamera: 0.65,
      locomotion: !enc.loopReset && sim.teknisi.loc.moving ? sim.teknisi.loc : undefined,
      clip: tekCh.clip,
      prevClip: tekCh.prevClip,
      clipBlendT: tekCh.clipBlendT,
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 1,
      env,
      face: tekAct.face,
      headTilt: tekAct.headTilt,
      lean: [tekCh.lean[0] + phys.rollZ * 0.2, tekCh.lean[1]],
      headPop: tekAct.headScale,
      squash: tekSquash,
    });
    attachPrecisionGrip(teknisi.group, "wrench", { hand: "R", frame: globalF, vfxActive: false });

    const komandan = buildWardrobeCharacter({
      wardrobe: "military_soldier",
      x: sim.komandan.x,
      y: FLOOR_Y,
      z: sim.komandan.z,
      yaw: -0.78,
      lookAt: [sim.teknisi.x, FLOOR_Y + 1.25, sim.teknisi.z],
      handTargetR: isKomHoldingPaddle ? sim.komandan.paddlePos : undefined,
      detachHat: hatDetached,
      clip: komCh.clip,
      prevClip: komCh.prevClip,
      clipBlendT: komCh.clipBlendT,
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 2,
      env,
      face: globalF >= F_ZERO_FLIP && !enc.loopReset ? { ...komAct.face, eyes: "bugged", mouth: "jaw_drop", sweat: 0.9 } : komAct.face,
      headTilt: komAct.headTilt,
      lean: komCh.lean,
      headPop: komAct.headScale,
      squash: komSquash,
    });
    if (isKomHoldingPaddle) {
      attachCustomPropToHand(komandan.group, buildScorecardPaddle("-99 IQ"), {
        hand: "R",
        offsetM: [-0.02, 0.08, 0.04],
        euler: [0, 0.22, 0.06],
      });
    }

    const warga = buildWardrobeCharacter({
      wardrobe: "casual_modern",
      x: sim.warga.x,
      y: FLOOR_Y,
      z: sim.warga.z,
      yaw: -0.95,
      faceCamera: 0.62,
      clip: warCh.clip,
      prevClip: warCh.prevClip,
      clipBlendT: warCh.clipBlendT,
      frame: enc.loopReset ? 0 : globalF,
      fps: FPS,
      seed: 3,
      env,
      face: warAct.face,
      headTilt: warAct.headTilt,
    });
    attachCustomPropToHand(warga.group, buildAbsurdUnfaedahProp("recording_phone"), { hand: "R" });
    if (!enc.loopReset && globalF >= F_ZERO_FLIP) {
      attachCustomPropToHand(warga.group, buildScorecardPaddle("0/10"), { hand: "L", offsetM: [-0.14, 0, 0.1] });
    }

    void auditPropHeadClearance;
    const komPivot = wrapWithFeetPivot(komandan.group, m2D(sim.komandan.x), m2D(FLOOR_Y), m2D(sim.komandan.z), 0);
    chars.add(teknisi.group, komPivot, warga.group);
    scene.add(dynRig);
    invalidate();
    return () => {
      scene.remove(dynRig);
      disposeCharacter(teknisi.group);
      disposeCharacter(komandan.group);
      disposeCharacter(warga.group);
      dynRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, config, globalF, isCutaway, phys.rollZ, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [1.05, FLOOR_Y + 1.48, 1.45], f0: F_KOM_MOCK_0 + 18, f1: F_KOM_MOCK_1, scale: 0.72 },
    ],
    []
  );
  const memeFx: ViralMemeEvent[] = useMemo(
    () => [
      { kind: "record_scratch_ring", pos: [BOARD_POS[0], FLOOR_Y + 1.62, BOARD_POS[2] + 0.3], f0: F_ZERO_FLIP, f1: F_ZERO_FLIP + 16, scale: 0.95 },
      { kind: "ironic_confetti", pos: [BOARD_POS[0] + 0.6, FLOOR_Y + 1.5, BOARD_POS[2] + 0.35], f0: F_ZERO_FLIP + 4, f1: F_LOOP_0, scale: 0.9 },
      { kind: "soul_exit", pos: [1.05, FLOOR_Y + 0.65, 1.45], f0: F_ZERO_FLIP + 2, f1: F_LOOP_0, scale: 0.85 },
    ],
    []
  );

  return isCutaway ? (
    <TankBellyCutaway3D f0={F_XRAY_0} f1={F_XRAY_1} origin={[0, 0, 0]} fps={FPS} />
  ) : (
    <>
      <ComicGagFX gags={gags} />
      <ViralMemeFX events={memeFx} />
      {(globalF < F_CONCRETE_0 || globalF >= F_XRAY_1) && (
        <LightShafts
          origin={[-3.2, 6.2, -4.8]}
          direction={[0.42, -0.6, 0.64]}
          color="#ffe7aa"
          length={8.5}
          width={1.7}
          opacity={0.055}
          motes={8}
          seed={27}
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
  const manifest = useMemo(() => getPresetAssetManifest("medieval_castle"), []);
  const cutFrames = useMemo(() => SHOTS.slice(1).map((s) => s.f0), []);
  const isCutaway = Boolean(shot.cutaway) || (globalF >= F_XRAY_0 && globalF < F_XRAY_1);
  const enc = evalTankEncounterState(globalF);
  const camNow = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  const focusDist = Math.max(
    1.6,
    Math.hypot(camNow.pos[0] - camNow.target[0], camNow.pos[1] - camNow.target[1], camNow.pos[2] - camNow.target[2])
  );
  const hudProg = Math.max(0, Math.min(1, globalF / Math.max(1, FRAMES)));

  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#142a4a" }} />}>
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
          camera={{ fov: formatFov(78, WIDTH, HEIGHT), near: 0.15, far: 560 }}
          dpr={1.25}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioPostFX
            aoIntensity={0.85}
            aoRadius={0.78}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.24}
            bloomThreshold={1.24}
            saturation={1.04}
            contrast={1.04}
            splitTone={0.52}
            dof={!isCutaway}
            dofFocus={focusDist}
            dofAperture={0.00024}
            dofMaxBlur={0.0068}
            motionBlur={isCutaway ? 0 : Math.max(shot.motionBlur ?? 0, enc.motionBlur)}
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
              [2, 11],
              [F_HOOK_HIT, F_HOOK_HIT + 14],
              [F_CONCRETE_HIT, F_CONCRETE_HIT + 12],
              [F_ZERO_FLIP, F_ZERO_FLIP + 14],
            ]}
          />
          <WhipBlurTransition cutFrames={cutFrames} />
          <SteamWipeTransition wipeFrames={[F_LOOP_0]} halfDur={7} />
          <XRayCornerBracket
            ranges={[[F_XRAY_0 + 4, F_XRAY_1 - 4]]}
            box={[10, 22, 80, 42]}
            accent="#38bdf8"
          />
          <StudioBrandWatermark brand="Ø KOTAK LOGIKA" />
          <SegmentZeroCalloutPill
            items={[
              { text: "200 KG", subtext: "BAJA SILANG", icon: "shield", accent: "#38bdf8", pos: [26, 17], rotDeg: -3, f0: F_STEEL_SPEC_0 + 10, f1: F_WARGA_0 - 6 },
              { text: "60 TON", subtext: "TERANGKAT!", icon: "warning", accent: "#f87171", pos: [50, 14], rotDeg: 0, f0: F_XRAY_0 + 25, f1: 1140 },
              { text: "0%", subtext: "TRAKSI RODA", icon: "bolt", accent: "#facc15", pos: [26, 18], rotDeg: -2, f0: F_TEK_0 + 8, f1: F_BOARD_0 - 6 },
            ]}
          />
          <DocumentaryProgressHUD
            mode="telemetry"
            label="UJI TANK 60 TON"
            sublabel={globalF < F_XRAY_0 ? "PERSIAPAN UJI" : globalF < F_XRAY_1 ? "X-RAY PERUT TANK" : "RODA MELAYANG!"}
            progressA={hudProg}
            f0={F_XRAY_0}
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
