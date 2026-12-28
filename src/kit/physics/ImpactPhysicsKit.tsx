// Studio v7.8 Real Hard-Impact, Fall, Crash, Crumple, Ballistic Props & Dust/Debris VFX Engine!
// Matches real @RicksClips3000 physical slapstick & collision choreography (LC8hYwUZ-kU 0:14/0:29, aD73kaL_PtY 0:05/0:28-0:36):
// - Multi-phase Character Fall / Knockback: anticipation -> parabolic airborne tumble -> hard ground pancake squash ->
//   secondary damped bounce + friction skid -> sprawled floor splat with dirt scuff -> groggy get-up recovery!
// - Rigid-body Ballistic Props (`evalBallisticProp`): detached hats, mugs, bags, tires bounce & roll >= 16f with gravity!
// - Hard Object / Vehicle Crash (`evalObjectCrash`): front dent/crumple, crooked tilt, persistent crack, rising smoke!
// - `<HardImpactFX />`: 2-frame white/gold impact flash + spark streaks + volumetric dust cloud + persistent ground skid/crack marks + bouncing debris!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Face } from "../../../kit/character/skeleton";
import type { ProceduralClipName } from "../../../kit/assets/animation";
import { clamp, mix } from "../../../kit/character/motion";
import { INK, inkMat } from "../../../kit/character/paint";

export type FallKind = "slip_fall" | "knockback_crash" | "wall_slam";

export interface CharacterFallSpec {
  origin: [number, number];
  floorY: number;
  /** Normalized horizontal knockback/fall direction [dx, dz]. */
  dir: [number, number];
  /** Frame when slip/hit triggers! */
  triggerF: number;
  frame: number;
  fps?: number;
  kind?: FallKind;
  /** Horizontal flight + skid distance in metres (default 1.55m). */
  travelM?: number;
  /** Parabolic peak height above floorY in metres (default 0.72m). */
  peakHeightM?: number;
  /** Optional frame when character begins groggy `get_up_dazed` recovery. */
  getUpF?: number;
}

export interface CharacterFallState {
  phase: "before" | "anticipation" | "airborne" | "impact_hit" | "skid_bounce" | "sprawled" | "getting_up";
  x: number;
  y: number;
  z: number;
  /** Whole-character tumble rotation around Z (rad) for airborne phase (0 once using sprawled `fall_splat` clip!). */
  airRotZ: number;
  /** Squash & stretch multiplier [sx, sy] applied to head/body on jump & hard ground splat! */
  squash: [number, number];
  clip: ProceduralClipName;
  faceOverrides: Partial<Face>;
  /** Exact frame when character hits the floor/object hard! */
  impactF: number;
  /** Exact world coordinate of the hard impact point (pass straight to `<HardImpactFX />`!). */
  impactPos: [number, number, number];
  /** True during the 2-3f hard ground impact window (triggers camera impact shake!). */
  isImpactFrame: boolean;
}

/**
 * Multi-phase physical character fall / collision knockback solver (Studio v7.8):
 * Produces genuine airborne arc, hard ground splat squash, secondary bounce, friction skid, dirt scuff & recovery!
 */
export function evalCharacterFall(spec: CharacterFallSpec): CharacterFallState {
  const kind = spec.kind ?? "slip_fall";
  const fps = spec.fps ?? 30;
  const travel = spec.travelM ?? (kind === "knockback_crash" ? 2.15 : kind === "wall_slam" ? 1.15 : 1.45);
  const peakH = spec.peakHeightM ?? (kind === "knockback_crash" ? 0.92 : kind === "wall_slam" ? 0.52 : 0.68);
  const dLen = Math.hypot(spec.dir[0], spec.dir[1]) || 1;
  const ux = spec.dir[0] / dLen;
  const uz = spec.dir[1] / dLen;

  const flightF = kind === "knockback_crash" ? 12 : kind === "wall_slam" ? 8 : 10;
  const skidF = 11;
  const impactF = spec.triggerF + flightF;
  const impactPos: [number, number, number] = [
    spec.origin[0] + ux * travel * 0.64,
    spec.floorY,
    spec.origin[1] + uz * travel * 0.64,
  ];
  const df = spec.frame - spec.triggerF;

  if (df < -3) {
    return {
      phase: "before",
      x: spec.origin[0],
      y: spec.floorY,
      z: spec.origin[1],
      airRotZ: 0,
      squash: [1, 1],
      clip: "idle_chill",
      faceOverrides: {},
      impactF,
      impactPos,
      isImpactFrame: false,
    };
  }

  // Phase 1: 3f crisp anticipation wind-up / foot slip!
  if (df < 0) {
    const p = (df + 3) / 3;
    return {
      phase: "anticipation",
      x: spec.origin[0] - ux * 0.08 * p,
      y: spec.floorY,
      z: spec.origin[1] - uz * 0.08 * p,
      airRotZ: -0.18 * p * Math.sign(ux || 1),
      squash: [1 + 0.08 * p, 1 - 0.08 * p],
      clip: "slip_airborne",
      faceOverrides: { eyes: "bugged", mouth: "o", sweat: 0.6 },
      impactF,
      impactPos,
      isImpactFrame: false,
    };
  }

  // Phase 2: Parabolic airborne tumble (`20-26 deg/f` card spin + vertical stretch!)
  if (df < flightF) {
    const u = df / flightF;
    const h = 4 * peakH * u * (1 - u);
    const dist = travel * 0.64 * u;
    const spinSign = ux >= 0 ? -1 : 1;
    return {
      phase: "airborne",
      x: spec.origin[0] + ux * dist,
      y: spec.floorY + h,
      z: spec.origin[1] + uz * dist,
      airRotZ: spinSign * (0.28 + u * 1.18),
      squash: [0.89, 1.14],
      clip: "slip_airborne",
      faceOverrides: { eyes: "panic", mouth: "scream", sweat: 1.0 },
      impactF,
      impactPos,
      isImpactFrame: false,
    };
  }

  const afterHit = df - flightF;
  // Phase 3: 3f HARD GROUND IMPACT — pancake squash `[1.26, 0.74]` + instant `x` eyes + scuff!
  if (afterHit < 3) {
    const u = afterHit / 3;
    const dist = travel * (0.64 + 0.08 * u);
    return {
      phase: "impact_hit",
      x: spec.origin[0] + ux * dist,
      y: spec.floorY,
      z: spec.origin[1] + uz * dist,
      airRotZ: 0,
      squash: [mix(1.28, 1.12, u), mix(0.72, 0.88, u)],
      clip: "crash_skid",
      faceOverrides: { eyes: "x", mouth: "grimace", scuff: 0.92, sweat: 1.0 },
      impactF,
      impactPos,
      isImpactFrame: true,
    };
  }

  // Phase 4: Secondary damped ground bounce (`e = 0.30`) + friction skid across floor!
  if (afterHit < 3 + skidF) {
    const u = (afterHit - 3) / skidF;
    const easeDecel = 1 - Math.pow(1 - u, 2.2);
    const bounceH = u < 0.52 ? 4 * (peakH * 0.24) * (u / 0.52) * (1 - u / 0.52) : 0;
    const dist = travel * (0.72 + 0.28 * easeDecel);
    return {
      phase: "skid_bounce",
      x: spec.origin[0] + ux * dist,
      y: spec.floorY + bounceH,
      z: spec.origin[1] + uz * dist,
      airRotZ: 0,
      squash: [1 + (1 - u) * 0.08, 1 - (1 - u) * 0.06],
      clip: u < 0.65 ? "crash_skid" : "fall_splat",
      faceOverrides: { eyes: u < 0.5 ? "x" : "spiral", mouth: u < 0.5 ? "grimace" : "wavy", scuff: 0.92, sweat: 0.9 },
      impactF,
      impactPos,
      isImpactFrame: false,
    };
  }

  const endX = spec.origin[0] + ux * travel;
  const endZ = spec.origin[1] + uz * travel;

  // Phase 5: Optional groggy `get_up_dazed` recovery!
  if (spec.getUpF !== undefined && spec.frame >= spec.getUpF) {
    return {
      phase: "getting_up",
      x: endX,
      y: spec.floorY,
      z: endZ,
      airRotZ: 0,
      squash: [1, 1],
      clip: "get_up_dazed",
      faceOverrides: { eyes: "spiral", mouth: "wavy", scuff: 0.88, eyeBags: 0.65, sweat: 0.6 },
      impactF,
      impactPos,
      isImpactFrame: false,
    };
  }

  // Phase 4b: Collapsed horizontal `fall_splat` resting cleanly on ground with dirt scuff!
  const settleSec = (afterHit - 3 - skidF) / fps;
  return {
    phase: "sprawled",
    x: endX,
    y: spec.floorY,
    z: endZ,
    airRotZ: 0,
    squash: [1, 1],
    clip: "fall_splat",
    faceOverrides: {
      eyes: Math.floor(settleSec * 2) % 2 === 0 ? "spiral" : "x",
      mouth: "tongue",
      scuff: 0.95,
      sweat: 0.85,
    },
    impactF,
    impactPos,
    isImpactFrame: false,
  };
}

/** Deterministic rigid-body parabolic flight + multi-bounce + ground rolling decay (`>= 16f` per acting_and_poses.md §4!). */
export function evalBallisticProp(opts: {
  startPos: [number, number, number];
  vel: [number, number, number];
  floorY: number;
  triggerF: number;
  frame: number;
  fps?: number;
  gravity?: number;
  restitution?: number;
  propRadius?: number;
  spinSpeed?: [number, number, number];
}): { x: number; y: number; z: number; rx: number; ry: number; rz: number; active: boolean; bounces: number } {
  const df = opts.frame - opts.triggerF;
  if (df < 0) {
    return { x: opts.startPos[0], y: opts.startPos[1], z: opts.startPos[2], rx: 0, ry: 0, rz: 0, active: false, bounces: 0 };
  }
  const fps = opts.fps ?? 30;
  const dt = 1 / fps;
  const g = opts.gravity ?? 14.5;
  const e = opts.restitution ?? 0.42;
  const r = opts.propRadius ?? 0.08;
  const spin = opts.spinSpeed ?? [5.5, 3.8, 7.2];

  let x = opts.startPos[0];
  let y = opts.startPos[1];
  let z = opts.startPos[2];
  let vx = opts.vel[0];
  let vy = opts.vel[1];
  let vz = opts.vel[2];
  let rx = 0;
  let ry = 0;
  let rz = 0;
  let bounces = 0;

  // Deterministic fixed-timestep integration (tiny loop: <= 90 steps, ~0.01ms!)
  const steps = Math.min(180, df);
  for (let s = 0; s < steps; s++) {
    vy -= g * dt;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;
    const speedRatio = Math.min(1, Math.hypot(vx, vy, vz) / 2.2);
    rx += spin[0] * dt * speedRatio;
    ry += spin[1] * dt * speedRatio;
    rz += spin[2] * dt * speedRatio;
    if (y <= opts.floorY + r) {
      y = opts.floorY + r;
      if (Math.abs(vy) > 0.45) {
        vy = -vy * e;
        vx *= 0.78;
        vz *= 0.78;
        bounces++;
      } else {
        vy = 0;
        // Smooth rolling friction decay (>= 16f roll after landing!)
        vx *= 0.93;
        vz *= 0.93;
      }
    }
  }
  return { x, y, z, rx, ry, rz, active: true, bounces };
}

/** Persistent physical damage & deformation curve for crashed doors, glass panels, cars, carts & signs! */
export function evalObjectCrash(frame: number, impactF: number): {
  hit: boolean;
  crumple: number;
  rattleRad: number;
  persistentTiltRad: number;
  crackGrow: number;
  smokeIntensity: number;
} {
  const df = frame - impactF;
  if (df < 0) {
    return { hit: false, crumple: 0, rattleRad: 0, persistentTiltRad: 0, crackGrow: 0, smokeIntensity: 0 };
  }
  const snap = clamp((df + 1) / 3);
  const rattle = Math.exp(-df * 0.16) * Math.sin(df * 1.45) * 0.16;
  return {
    hit: true,
    crumple: 0.22 * snap, // stays visibly dented/crumpled in following frames!
    rattleRad: rattle,
    persistentTiltRad: 0.14 * snap + rattle,
    crackGrow: clamp((df + 1) / 5),
    smokeIntensity: clamp((df - 2) / 14),
  };
}

export interface HardImpactEvent {
  /** World [x, floorY, z] where the collision/fall impact happens! */
  pos: [number, number, number];
  /** Exact impact frame! */
  f0: number;
  /** End frame of persistent debris/skid mark (typically end of shot!). */
  f1: number;
  kind: "ground_splat" | "glass_slam" | "heavy_crash";
  /** Optional debris/skid forward direction [dx, dz]. */
  dir?: [number, number];
  scale?: number;
  /** Optional smoke plume color (for vehicle/machine crashes). */
  smoke?: boolean;
}

/**
 * 3D Hard-Impact VFX Renderer (Studio v7.8):
 * Renders 2f collision flash + spark streak, expanding volumetric dust cloud, persistent dark ground skid/crack marks,
 * and rigid-body bouncing debris/shards (matching LC8hYwUZ-kU 0:29 & aD73kaL_PtY 0:28-0:31!).
 */
export const HardImpactFX: React.FC<{ events: HardImpactEvent[] }> = ({ events }) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    const active = events.filter((ev) => frame >= ev.f0 && frame < ev.f1);
    if (!active.length) return;

    const root = new THREE.Group();
    root.name = `hard_impact_fx_f${frame}`;
    root.userData.noAO = true;
    root.userData.noInk = true;

    for (const ev of active) {
      const df = frame - ev.f0;
      const sc = ev.scale ?? 1.0;
      const [px, py, pz] = ev.pos;
      const dir = ev.dir ?? [1, 0];
      const dLen = Math.hypot(dir[0], dir[1]) || 1;
      const ux = dir[0] / dLen;
      const uz = dir[1] / dLen;
      const g = new THREE.Group();
      g.position.set(px, py, pz);

      // 1. Crisp 2-3f bright collision impact flash + horizontal strike streak!
      if (df < 4) {
        const u = df / 4;
        const flashG = new THREE.Group();
        flashG.position.y = ev.kind === "glass_slam" ? 0.95 * sc : 0.28 * sc;
        const fMat = new THREE.MeshBasicMaterial({
          color: df < 2 ? "#ffffff" : "#fde047",
          transparent: true,
          opacity: 0.95 * (1 - u * 0.75),
          toneMapped: false,
        });
        const core = new THREE.Mesh(new THREE.CircleGeometry((0.46 + u * 0.35) * sc, 16), fMat);
        flashG.add(core);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.15;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08 * sc, (0.78 + u * 0.4) * sc, 4), fMat);
          sp.position.set(Math.cos(a) * 0.36 * sc, Math.sin(a) * 0.36 * sc, 0.01);
          sp.rotation.z = a - Math.PI / 2;
          flashG.add(sp);
        }
        flashG.quaternion.copy(camera.quaternion);
        g.add(flashG);
      }

      // 2. Expanding volumetric cartoon dust puffs (ONLY on big impacts, smoothly dissipates over 22f!)
      if (df < 24) {
        const p = df / 24;
        const dustCol = ev.kind === "glass_slam" ? "#e2f2ff" : "#e8dcc8";
        const dustMat = new THREE.MeshStandardMaterial({
          color: dustCol,
          roughness: 0.95,
          transparent: true,
          opacity: 0.78 * Math.pow(1 - p, 1.35),
        });
        const rimMat = inkMat(INK, THREE.BackSide);
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2 + 0.4;
          const rad = (0.28 + p * 0.92) * sc;
          const puffR = (0.11 + Math.sin(p * Math.PI) * 0.14) * sc * (0.85 + (i % 3) * 0.16);
          const puff = new THREE.Mesh(new THREE.SphereGeometry(puffR, 10, 8), dustMat);
          puff.position.set(
            Math.cos(ang) * rad + ux * p * 0.4 * sc,
            0.1 + p * (0.34 + (i % 3) * 0.12) * sc,
            Math.sin(ang) * rad + uz * p * 0.4 * sc
          );
          if (p < 0.55) {
            const hull = new THREE.Mesh(new THREE.SphereGeometry(puffR * 1.09, 10, 8), rimMat);
            puff.add(hull);
          }
          g.add(puff);
        }
      }

      // 3. Persistent radial ground skid / crack lines etched on floor until end of shot (acting_and_poses.md §6!)
      if (ev.kind !== "glass_slam") {
        const markMat = new THREE.MeshBasicMaterial({ color: "#2b1d26", transparent: true, opacity: 0.55 });
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.18 * sc, 0.24 * sc, 18).rotateX(-Math.PI / 2),
          markMat
        );
        ring.position.y = 0.014;
        g.add(ring);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          const line = new THREE.Mesh(new THREE.PlaneGeometry(0.04 * sc, (0.48 + (i % 2) * 0.24) * sc).rotateX(-Math.PI / 2), markMat);
          line.position.set(Math.cos(a) * 0.45 * sc, 0.015, Math.sin(a) * 0.45 * sc);
          line.rotation.y = -a + Math.PI / 2;
          g.add(line);
        }
      }

      // 4. Rigid-body bouncing debris / glass shards / splinters persisting until end of shot!
      const shardCount = ev.kind === "heavy_crash" ? 10 : 7;
      const shardCol = ev.kind === "glass_slam" ? "#bae6fd" : ev.kind === "heavy_crash" ? "#78716c" : "#cbb89d";
      const shardMat = new THREE.MeshStandardMaterial({
        color: shardCol,
        roughness: ev.kind === "glass_slam" ? 0.15 : 0.85,
        metalness: ev.kind === "glass_slam" ? 0.35 : 0.05,
      });
      const shardGeo = new THREE.DodecahedronGeometry(0.068 * sc, 0);
      for (let i = 0; i < shardCount; i++) {
        const a = (i / shardCount) * Math.PI * 2 + 0.55;
        const spd = (1.6 + (i % 3) * 0.9) * sc;
        const bp = evalBallisticProp({
          startPos: [0, ev.kind === "glass_slam" ? 0.95 * sc : 0.22 * sc, 0],
          vel: [Math.cos(a) * spd + ux * 0.9, 2.8 + (i % 3) * 1.05, Math.sin(a) * spd + uz * 0.9],
          floorY: 0,
          triggerF: ev.f0,
          frame,
          propRadius: 0.05 * sc,
        });
        const sh = new THREE.Mesh(shardGeo, shardMat);
        sh.position.set(bp.x, bp.y, bp.z);
        sh.rotation.set(bp.rx + i, bp.ry, bp.rz);
        sh.scale.set(1.2, 0.55, 0.9);
        sh.castShadow = true;
        g.add(sh);
      }

      // 5. Optional continuous rising grey smoke plumes after mechanical/vehicle crash!
      if (ev.smoke && df >= 2) {
        const smMat = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.95, transparent: true, opacity: 0.52 });
        for (let k = 0; k < 5; k++) {
          const p = ((df * 0.045 + k * 0.2) % 1);
          const puff = new THREE.Mesh(new THREE.SphereGeometry((0.18 + p * 0.36) * sc, 10, 8), smMat);
          puff.position.set(Math.sin(p * 6 + k) * 0.22 * sc, 0.55 + p * 2.4 * sc, Math.cos(p * 5 + k) * 0.18 * sc);
          g.add(puff);
        }
      }

      root.add(g);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) mat?.dispose?.();
      });
    };
  }, [scene, camera, events, frame]);

  return null;
};
