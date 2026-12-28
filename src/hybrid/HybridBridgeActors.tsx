/**
 * Studio v12.0 TRUE HYBRID THREE.JS 30 FPS ACTOR ATLAS -> BLENDER 5.3.1 CYCLES OPTIX!
 *
 * Best-of-both-worlds architecture:
 * - Three.js (`buildWardrobeCharacter`, `evalNarrationChoreography`, `evalAutoActing`, `evalGroundedLocomotion`,
 *   `evalSquashStretch`, 1024px faces, 9-shape syllable lip-sync, articulated inked hands, smooth 30 FPS bone interpolation,
 *   continuous 360° camera-matched turn angles) renders ALL 10 expressive characters into a crisp 2560x1024 (5x2)
 *   transparent RGBA atlas at TRUE 30 FPS (~60-90 seconds for all 1,428 frames!).
 * - Blender 5.3.1 Cycles OptiX (RTX 4050) maps each tile onto its `LOCKED_TRACK` Image Plane grounded at Z=0.000m
 *   inside the photorealistic Poly Haven (4K HDRI + 5-map 2K PBR) + Sketchfab/High-Poly GLB world — giving genuine
 *   3D Z-depth occlusion (behind barriers/cones/windshields), real Cycles sunlight, and 30 FPS ray-traced cast shadows!
 */
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  attachCustomPropToHand,
  attachPrecisionGrip,
  buildScorecardPaddle,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalGroundedLocomotion,
  evalNarrationChoreography,
  evalSquashStretch,
} from "../kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import {
  F_BOSS_MOCK_0,
  F_BOSS_MOCK_1,
  F_BOSS_SHOCK_0,
  F_BOSS_SHOCK_1,
  F_BUCKLE_JUMP_0,
  F_BUCKLE_POP,
  F_BUCKLE_SHOT,
  F_COMB_0,
  F_ENG_REPLY_0,
  F_ENG_REPLY_1,
  F_FINALE_0,
  F_FINALE_B,
  F_HEATWAVE_0,
  F_HEATWAVE_B,
  F_HOOK_SCALE_0,
  F_LOOP_0,
  F_PRESSURE_0,
  F_PRESSURE_B,
  F_SEAMLESS_0,
  F_SEAMLESS_B,
  F_WALKWAY_0,
  F_XRAY_0,
  F_XRAY_B,
  FPS,
  FRAMES,
  WORDS,
} from "../../episodes/kenapa_jembatan_melengkung_panas/layout";

export const HYBRID_ATLAS_WIDTH = 2560;
export const HYBRID_ATLAS_HEIGHT = 1024;
export const HYBRID_ATLAS_COLS = 5;
export const HYBRID_ATLAS_ROWS = 2;
export const HYBRID_CELL_SIZE_M = 2.36;
export const HYBRID_FOOT_OFFSET_M = 0.14; // v_foot = 0.14 / 2.36 = 0.05932 -> plane z_min = -0.14m => exact Z=0.000m!
export const HYBRID_FRAMES = FRAMES;
export const HYBRID_FPS = FPS;

/** Exact mirror of Blender's `eval_camera_blender(frame)` (returns Blender Z-Up coordinates!). */
function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  const s = c * c * (3 - 2 * c);
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
}

function evalBlenderCameraPos(frame: number): [number, number, number] {
  const HOOK_POS: [number, number, number] = [2.15, -3.55, 1.48];
  const s = (f0: number, f1: number) => Math.max(0, Math.min(1, (frame - f0) / Math.max(1, f1 - f0)));
  if (frame < F_HOOK_SCALE_0) return lerp3(HOOK_POS, [1.55, -3.15, 1.42], s(0, F_HOOK_SCALE_0));
  if (frame < F_BOSS_MOCK_0) return lerp3([-2.15, -2.95, 0.98], [-1.45, -2.55, 0.96], s(F_HOOK_SCALE_0, F_BOSS_MOCK_0));
  if (frame < F_SEAMLESS_0) return lerp3([2.10, -2.40, 1.55], [2.50, -2.80, 1.52], s(F_BOSS_MOCK_0, F_SEAMLESS_0));
  if (frame < F_SEAMLESS_B) return lerp3([-5.2, -7.8, 5.1], [-0.8, -6.9, 3.0], s(F_SEAMLESS_0, F_SEAMLESS_B));
  if (frame < F_WALKWAY_0) return lerp3([4.6, -3.65, 1.92], [3.3, -3.25, 1.75], s(F_SEAMLESS_B, F_WALKWAY_0));
  if (frame < F_HEATWAVE_0) return lerp3([2.45, 3.55, 1.58], [4.55, 3.55, 1.56], s(F_WALKWAY_0, F_HEATWAVE_0));
  if (frame < F_HEATWAVE_B) return lerp3([2.8, -5.6, 2.55], [0.5, -5.2, 2.20], s(F_HEATWAVE_0, F_HEATWAVE_B));
  if (frame < F_PRESSURE_0) return lerp3([-1.95, 1.05, 1.92], [-1.15, 1.45, 1.85], s(F_HEATWAVE_B, F_PRESSURE_0));
  if (frame < F_PRESSURE_B) return lerp3([-4.2, -4.45, 2.05], [-2.9, -3.85, 1.85], s(F_PRESSURE_0, F_PRESSURE_B));
  if (frame < F_BUCKLE_SHOT) return lerp3([3.65, -4.15, 1.95], [2.45, -3.45, 1.72], s(F_PRESSURE_B, F_BUCKLE_SHOT));
  if (frame < F_BUCKLE_JUMP_0) return lerp3([-3.8, -4.55, 1.95], [-2.6, -3.95, 1.85], s(F_BUCKLE_SHOT, F_BUCKLE_JUMP_0));
  if (frame < F_BOSS_SHOCK_0) return lerp3([5.1, -4.95, 2.25], [3.6, -4.45, 2.08], s(F_BUCKLE_JUMP_0, F_BOSS_SHOCK_0));
  if (frame < F_XRAY_0) return lerp3([2.35, -2.55, 1.52], [2.65, -2.95, 1.48], s(F_BOSS_SHOCK_0, F_XRAY_0));
  if (frame < F_XRAY_B) return lerp3([-4.4, -5.8, 5.4], [-3.1, -5.0, 4.7], s(F_XRAY_0, F_XRAY_B));
  if (frame < F_COMB_0) return lerp3([3.4, -4.4, 4.2], [2.2, -3.7, 3.5], s(F_XRAY_B, F_COMB_0));
  if (frame < F_ENG_REPLY_0) return lerp3([1.95, -3.25, 1.95], [0.65, -2.95, 1.72], s(F_COMB_0, F_ENG_REPLY_0));
  if (frame < F_FINALE_0) return lerp3([-1.80, -2.53, 1.52], [-1.50, -2.87, 1.48], s(F_ENG_REPLY_0, F_FINALE_0));
  if (frame < F_FINALE_B) return lerp3([5.4, -6.4, 3.6], [4.1, -5.4, 3.0], s(F_FINALE_0, F_FINALE_B));
  if (frame < F_LOOP_0) return lerp3([-4.2, -5.2, 3.2], HOOK_POS, s(F_FINALE_B, F_LOOP_0));
  return HOOK_POS;
}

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

function buildReporterMic(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.24, 12), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 }));
  handle.position.y = 0.04;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.65 }));
  head.position.y = 0.18;
  g.add(handle, head);
  return g;
}

/**
 * Compute continuous Three.js local yaw & subtle elevation pitch so an actor rendered in an isolated
 * orthographic cell matches the EXACT 360° angle seen by Blender's `MainCamera`!
 * (Blender Z-up `(bx, by, bz)` -> Three.js Y-up `(bx, bz, -by)`.)
 */
function computeRelativeViewAngle(
  actorBlenderPos: [number, number, number],
  actorThreeYaw: number,
  camBlenderPos: [number, number, number]
): { relYaw: number; tiltX: number; isBackView: boolean } {
  const dx = camBlenderPos[0] - actorBlenderPos[0];
  const dz = actorBlenderPos[1] - camBlenderPos[1]; // (-cby) - (-aby)
  const dy = camBlenderPos[2] - (actorBlenderPos[2] + 0.95);
  const horiz = Math.hypot(dx, dz) || 1e-4;
  const camAz = Math.atan2(dx, dz);
  let relYaw = actorThreeYaw - camAz;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;
  const el = Math.max(-0.14, Math.min(0.42, Math.atan2(dy, horiz)));
  const isBackView = Math.abs(relYaw) > 1.85;
  return { relYaw, tiltX: el * 0.42, isBackView };
}

function cellOrigin(col: number, rowFromBottom: number): [number, number] {
  const halfW = (HYBRID_ATLAS_COLS * HYBRID_CELL_SIZE_M) * 0.5;
  const halfH = (HYBRID_ATLAS_ROWS * HYBRID_CELL_SIZE_M) * 0.5;
  const cx = -halfW + (col + 0.5) * HYBRID_CELL_SIZE_M;
  const by = -halfH + rowFromBottom * HYBRID_CELL_SIZE_M + HYBRID_FOOT_OFFSET_M;
  return [cx, by];
}

const HybridAtlasScene: React.FC = () => {
  const globalF = useCurrentFrame();
  const { scene, camera, gl } = useThree();

  useLayoutEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.localClippingEnabled = true;

    const cam = camera as THREE.OrthographicCamera;
    const halfW = (HYBRID_ATLAS_COLS * HYBRID_CELL_SIZE_M) * 0.5;
    const halfH = (HYBRID_ATLAS_ROWS * HYBRID_CELL_SIZE_M) * 0.5;
    cam.left = -halfW;
    cam.right = halfW;
    cam.top = halfH;
    cam.bottom = -halfH;
    cam.near = 0.1;
    cam.far = 100;
    cam.position.set(0, 0, 22);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const f = globalF >= F_LOOP_0 ? 0 : globalF;
    const inWorkSaw = f < F_SEAMLESS_0 || globalF >= F_LOOP_0;
    const isHeat = f >= F_HEATWAVE_0 && f < F_XRAY_0;
    const isBuckle = f >= F_BUCKLE_POP && f < F_XRAY_0;
    const isBosMock = f >= F_BOSS_MOCK_0 && f < F_SEAMLESS_0;
    const isBosHumbled = f >= F_ENG_REPLY_0 && globalF < F_LOOP_0;
    const camB = evalBlenderCameraPos(globalF);

    const root = new THREE.Group();
    root.name = "hybrid_v12_actor_atlas";
    // Crisp neutral studio lighting for held 3D props (basket, ice cream, paddle, mic, wrench)
    const amb = new THREE.AmbientLight("#ffffff", 1.15);
    const key = new THREE.DirectionalLight("#fff8eb", 1.55);
    key.position.set(6, 12, 14);
    const rim = new THREE.DirectionalLight("#dbeafe", 0.55);
    rim.position.set(-8, 6, 8);
    root.add(amb, key, rim);

    const disposables: THREE.Object3D[] = [];
    const clonedMats: THREE.Material[] = [];

    // Shared pure-alpha Env (NO Three.js ground shadow blobs — Blender Cycles OptiX casts real shadows!)
    const makeCellEnv = (cx: number, by: number): Env => ({
      cam: [0, 2.2, 48],
      light: isHeat ? [0.55, 0.72, 0.42] : [0.45, 0.78, 0.48],
      ground: 0,
      shadowStrength: 0,
      site: {
        color: isHeat ? "#fff1dc" : "#ffffff",
        ambient: isHeat ? "#e2d6dc" : "#d8d6e8",
      },
    });

    const mountInCell = (
      col: number,
      row: number,
      actorBlenderPos: [number, number, number],
      actorThreeYaw: number,
      builder: (relYaw: number, env: Env, isBack: boolean) => { group: THREE.Group; extra?: THREE.Object3D },
      opts?: { seatedClip?: boolean; extraScale?: number }
    ) => {
      const [cx, by] = cellOrigin(col, row);
      const { relYaw, tiltX, isBackView } = computeRelativeViewAngle(actorBlenderPos, actorThreeYaw, camB);
      const cell = new THREE.Group();
      cell.position.set(cx, opts?.seatedClip ? by - 0.52 : by, 0);
      cell.rotation.x = opts?.seatedClip ? 0.08 : tiltX;
      const charHolder = new THREE.Group();
      charHolder.scale.setScalar(D_SCALE * (opts?.extraScale ?? 1.0));
      const built = builder(relYaw, makeCellEnv(cx, by), isBackView);
      charHolder.add(built.group);
      disposables.push(built.group);
      if (opts?.seatedClip) {
        // Hide legs & shoes below waist cleanly without mutating shared inkMat/paintMat or leaking across atlas rows!
        cell.updateMatrixWorld(true);
        const legFloorY = by + 0.08;
        const box = new THREE.Box3();
        charHolder.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (!m.isMesh) return;
          box.setFromObject(m);
          if (box.min.y < legFloorY) {
            m.visible = false;
          }
        });
      }
      cell.add(charHolder);
      root.add(cell);
    };

    // --- 30 FPS Fluid Choreography & Expressive Acting Timelines (Synced 1:1 to words.json!) ---
    const engCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "pull_tug", mood: "explain", lean: [0.05, 0.14] },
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
        { f0: F_BUCKLE_POP, clip: "shock", mood: "bugged", lean: [-0.10, 0.10] },
        { f0: F_BOSS_SHOCK_0, clip: "shock", mood: "panic", speaking: true, lean: [-0.08, 0.10] },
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
    const repAct = evalAutoActing({ role: "secondary", personality: "hyper_bystander", frame: f, fps: FPS, seed: 5, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "explain" }, { f0: F_BUCKLE_POP, mood: "panic" }, { f0: F_COMB_0, mood: "happy_eyes" }] });
    const spotAct = evalAutoActing({ role: "secondary", personality: "hyper_bystander", frame: f, fps: FPS, seed: 7, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "happy" }, { f0: F_HEATWAVE_0, mood: "shock" }, { f0: F_COMB_0, mood: "happy_eyes" }] });
    const polAct = evalAutoActing({ role: "secondary", personality: "grumpy_veteran", frame: f, fps: FPS, seed: 8, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "skeptical" }, { f0: F_BUCKLE_POP, mood: "shock" }, { f0: F_COMB_0, mood: "explain" }] });

    const engSquash = evalSquashStretch(f, F_ENG_REPLY_0, "shock_pop");
    const bosSquash = evalSquashStretch(f, F_BUCKLE_POP, "shock_pop");

    const walkU = Math.max(0, Math.min(1, (f - (F_WALKWAY_0 - 15)) / Math.max(1, (F_HEATWAVE_0 + 15) - (F_WALKWAY_0 - 15))));
    const isWalking = f >= F_WALKWAY_0 - 15 && f <= F_HEATWAVE_0 + 15;
    const nenekX = -2.8 + walkU * 4.2;
    const bocahX = -1.85 + walkU * 4.2;
    const grandmaLoc = evalGroundedLocomotion({ from: [-2.8, -4.95], to: [1.4, -4.95], f0: F_WALKWAY_0 - 15, f1: F_HEATWAVE_0 + 15, frame: f, fps: FPS, mode: "stroll" });
    const bocahLoc = evalGroundedLocomotion({ from: [-1.85, -4.82], to: [2.35, -4.82], f0: F_WALKWAY_0 - 15, f1: F_HEATWAVE_0 + 15, frame: f, fps: FPS, mode: "walk" });

    // TILE 0 (0,0): Insinyur (`road_engineer`)
    const engBPos: [number, number, number] = inWorkSaw ? [-0.82, -1.58, 0.16] : [-0.85, -4.95, 0.18];
    mountInCell(0, 0, engBPos, inWorkSaw ? 1.52 : Math.PI - 0.18, (relYaw, env, isBack) => {
      const built = buildWardrobeCharacter({
        wardrobe: "road_engineer",
        personality: "calm_engineer",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : inWorkSaw ? 0.28 : 0.45,
        handPoseR: inWorkSaw ? "grip_fist" : f >= F_ENG_REPLY_0 ? "thumbs_up" : "point_finger",
        handPoseL: inWorkSaw ? "grip_fist" : "open_palm",
        clip: engCh.clip,
        prevClip: engCh.prevClip,
        clipBlendT: engCh.clipBlendT,
        motionSmear: inWorkSaw ? 0.45 : engCh.motionSmear,
        frame: f,
        fps: FPS,
        seed: 1,
        env,
        face: { ...engAct.face, featureScale: 1.22 },
        headTilt: engAct.headTilt,
        lean: engCh.lean,
        headPop: engAct.headScale,
        squash: engSquash,
      });
      if (!inWorkSaw) {
        if (isHeat) {
          attachCustomPropToHand(built.group, buildLaserThermometer(), { hand: "R", offsetM: [0.04, 0.02, 0.06] });
        } else {
          attachPrecisionGrip(built.group, "wrench", { hand: "L", frame: f, vfxActive: false });
        }
      }
      return built;
    });

    // TILE 1 (1,0): Bos CEO (`boss_ceo`)
    mountInCell(1, 0, [3.2, -4.95, 0.18], Math.PI - 0.35, (relYaw, env, isBack) => {
      const built = buildWardrobeCharacter({
        wardrobe: "boss_ceo",
        personality: "cocky_boss",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.42,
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
        face: { ...(isBuckle ? { ...bosAct.face, sweat: 0.9, sunkenCheeks: 0.45 } : bosAct.face), featureScale: 1.22 },
        headTilt: bosAct.headTilt,
        lean: bosCh.lean,
        headPop: bosAct.headScale,
        squash: bosSquash,
      });
      if (isBosMock) {
        attachCustomPropToHand(built.group, buildScorecardPaddle("-99 IQ"), { hand: "R", offsetM: [-0.06, 0.14, 0.06], euler: [0, 0.15, 0.10] });
      } else if (isBosHumbled) {
        attachCustomPropToHand(built.group, buildScorecardPaddle("0/10"), { hand: "R", offsetM: [-0.05, 0.14, 0.06], euler: [0, 0.12, 0.08] });
      }
      return built;
    });

    // TILE 2 (2,0): Nenek (`elder_grandma`)
    mountInCell(2, 0, [nenekX, 4.95, 0.18], isWalking ? Math.PI / 2 : 0.18, (relYaw, env, isBack) => {
      const built = buildWardrobeCharacter({
        wardrobe: "elder_grandma",
        personality: "calm_engineer",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.38,
        locomotion: grandmaLoc.moving ? { ...grandmaLoc, x: 0, z: 0 } : undefined,
        handPoseR: "grip_fist",
        handPoseL: "open_palm",
        clip: grandmaCh.clip,
        prevClip: grandmaCh.prevClip,
        clipBlendT: grandmaCh.clipBlendT,
        frame: f,
        fps: FPS,
        seed: 3,
        env,
        face: { ...grandmaAct.face, featureScale: 1.22 },
        headTilt: grandmaAct.headTilt,
      });
      attachCustomPropToHand(built.group, buildGroceryBasket(), { hand: "R", offsetM: [0.04, -0.06, 0.04] });
      return built;
    });

    // TILE 3 (3,0): Bocah (`kid_yellow_jacket`)
    mountInCell(3, 0, [bocahX, 4.82, 0.18], isWalking ? Math.PI / 2 : 0.12, (relYaw, env, isBack) => {
      const built = buildWardrobeCharacter({
        wardrobe: "kid_yellow_jacket",
        personality: "hyper_bystander",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.42,
        locomotion: bocahLoc.moving ? { ...bocahLoc, x: 0, z: 0 } : undefined,
        handPoseR: "grip_fist",
        handPoseL: f >= F_COMB_0 ? "thumbs_up" : "open_palm",
        clip: isBuckle ? "shock" : f >= F_COMB_0 ? "cheer_jump" : bocahLoc.moving ? "walk_cycle" : "idle_chill",
        frame: f,
        fps: FPS,
        seed: 4,
        env,
        face: {
          eyes: isBuckle ? "big" : "O",
          mouth: isBuckle ? "o" : "open_smile",
          blush: 0.55,
          sweat: isBuckle ? 0.7 : 0,
          featureScale: 1.24,
        },
      });
      attachCustomPropToHand(built.group, buildIceCreamCone(), { hand: "R", offsetM: [0.02, 0.04, 0.04] });
      return built;
    });

    // TILE 4 (4,0): Female Reporter (`female_reporter`)
    mountInCell(4, 0, [4.45, -5.05, 0.18], Math.PI - 0.55, (relYaw, env, isBack) => {
      const built = buildWardrobeCharacter({
        wardrobe: "female_reporter",
        personality: "hyper_bystander",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.40,
        handPoseR: "grip_fist",
        handPoseL: "open_palm",
        clip: isBuckle ? "shock" : "point_explain",
        frame: f,
        fps: FPS,
        seed: 5,
        env,
        face: { ...repAct.face, featureScale: 1.22 },
        headTilt: repAct.headTilt,
      });
      attachCustomPropToHand(built.group, buildReporterMic(), { hand: "R", offsetM: [0.02, 0.04, 0.04] });
      return built;
    });

    // TILE 5 (0,1): TV Cameraman (`tv_cameraman`)
    mountInCell(0, 1, [5.45, -5.22, 0.18], Math.PI - 0.85, (relYaw, env, isBack) =>
      buildWardrobeCharacter({
        wardrobe: "tv_cameraman",
        personality: "calm_engineer",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.30,
        clip: isBuckle ? "shock" : "idle_chill",
        frame: f,
        fps: FPS,
        seed: 6,
        env,
        face: { eyes: isBuckle ? "big" : "O", mouth: isBuckle ? "o" : "smile", featureScale: 1.20 },
      })
    );

    // TILE 6 (1,1): Curly Spotter Female (`curly_spotter_female`)
    mountInCell(1, 1, [-6.15, 5.05, 0.18], -0.35, (relYaw, env, isBack) =>
      buildWardrobeCharacter({
        wardrobe: "curly_spotter_female",
        personality: "hyper_bystander",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.42,
        clip: isHeat ? "shock" : "wave_hi",
        frame: f,
        fps: FPS,
        seed: 7,
        env,
        face: { ...spotAct.face, featureScale: 1.22 },
        headTilt: spotAct.headTilt,
      })
    );

    // TILE 7 (2,1): Police Officer (`police_tactical`)
    mountInCell(2, 1, [-3.35, -4.92, 0.18], Math.PI + 0.45, (relYaw, env, isBack) =>
      buildWardrobeCharacter({
        wardrobe: "police_tactical",
        personality: "grumpy_veteran",
        x: 0,
        y: 0,
        z: 0,
        yaw: relYaw,
        faceCamera: isBack ? 0.0 : 0.35,
        clip: isBuckle ? "shock" : "point_explain",
        frame: f,
        fps: FPS,
        seed: 8,
        env,
        face: { ...polAct.face, featureScale: 1.22 },
        headTilt: polAct.headTilt,
      })
    );

    // TILE 8 (3,1): Seated Ferrari Driver (Upper torso + expressive head clipped cleanly at waist!)
    mountInCell(
      3,
      1,
      [0.0, -1.85, 0.65],
      Math.PI / 2,
      (relYaw, env) =>
        buildWardrobeCharacter({
          wardrobe: "casual_modern",
          personality: "nervous_rookie",
          x: 0,
          y: 0,
          z: 0,
          yaw: Math.max(-1.1, Math.min(1.1, relYaw * 0.55)),
          faceCamera: 0.45,
          handPoseR: "grip_fist",
          handPoseL: "grip_fist",
          clip: isBuckle ? "shock" : "idle_chill",
          frame: f,
          fps: FPS,
          seed: 9,
          env,
          face: {
            eyes: isBuckle ? "big" : "O",
            mouth: isBuckle ? "o" : "open_smile",
            glasses: "round",
            sweat: isBuckle ? 0.95 : 0,
            featureScale: 1.28,
          },
        }),
      { seatedClip: true, extraScale: 1.05 }
    );

    // TILE 9 (4,1): Seated Taxi Driver (Upper torso + expressive cap/mustache head clipped at waist!)
    mountInCell(
      4,
      1,
      [0.0, 1.85, 0.65],
      -Math.PI / 2,
      (relYaw, env) =>
        buildWardrobeCharacter({
          wardrobe: "mechanic_trucker",
          personality: "grumpy_veteran",
          x: 0,
          y: 0,
          z: 0,
          yaw: Math.max(-1.1, Math.min(1.1, relYaw * 0.55)),
          faceCamera: 0.45,
          handPoseR: "grip_fist",
          handPoseL: "grip_fist",
          clip: isBuckle ? "shock" : "idle_chill",
          frame: f,
          fps: FPS,
          seed: 10,
          env,
          face: {
            eyes: isBuckle ? "big" : "moon",
            lid: isBuckle ? 0 : 0.35,
            mouth: isBuckle ? "o" : "smirk",
            sweat: isBuckle ? 0.85 : 0,
            featureScale: 1.28,
          },
        }),
      { seatedClip: true, extraScale: 1.05 }
    );

    scene.add(root);
    return () => {
      scene.remove(root);
      for (const d of disposables) disposeCharacter(d);
      for (const cm of clonedMats) cm.dispose();
    };
  }, [scene, camera, gl, globalF]);

  return null;
};

export const HybridBridgeActors: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <ThreeCanvas
        orthographic
        width={HYBRID_ATLAS_WIDTH}
        height={HYBRID_ATLAS_HEIGHT}
        style={{ background: "transparent" }}
        gl={{
          alpha: true,
          premultipliedAlpha: false,
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <HybridAtlasScene />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
