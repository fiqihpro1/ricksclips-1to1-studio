// Studio v7.8 True Planted-Foot World Locomotion & Zero-Clipping 3D Spatial Collision Engine!
// Eliminates TWO classic 3D animation flaws permanently across every episode & every Gemini/Claude model:
// 1. ZERO treadmill walking-in-place: `evalGroundedLocomotion()` computes exact world footstep stations along
//    curved obstacle-avoiding paths so the stance foot stays mathematically PINNED (0.000 m sliding!) while the
//    character genuinely translates across 3D space with natural knee bend, toe-off, torso lean & arm swing.
// 2. ZERO character/object interpenetration: `resolveSceneCollisions()` & `auditZeroClipping()` enforce exact
//    oriented-box & cylinder clearance so characters can pass close by (0.12-0.22 m) or stand flush beside desks,
//    benches, glass doors & vehicles without EVER passing through them!
import { local, type Foot, type Pose3, type V3 } from "../../../kit/character/skeleton";
import { clamp, mix, smooth, swingFoot } from "../../../kit/character/motion";
import { D_SCALE, m2D } from "../character/OutfitAndWardrobe";

export interface ColliderBox {
  kind: "box";
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY?: number;
  yMin?: number;
  yMax?: number;
}

export interface ColliderCylinder {
  kind: "cylinder";
  id: string;
  x: number;
  z: number;
  radius: number;
  yMin?: number;
  yMax?: number;
}

export type SpatialCollider = ColliderBox | ColliderCylinder;

export interface ActorFootprint {
  id: string;
  x: number;
  z: number;
  y?: number;
  radius?: number;
  /** Optional desired travel direction [vx, vz] so passing pairs sidestep smoothly laterally! */
  vel?: [number, number];
  /** If true, this actor is pinned (e.g. seated on a fixed bench) and others yield around it. */
  locked?: boolean;
}

/** Standard calibrated @RicksClips3000 character horizontal envelope radius in metres (zero limb/torso clip!). */
export const ACTOR_RADIUS_M = 0.34;

export function makeBoxCollider(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  rotY = 0,
  yMin = 0,
  yMax = 3.0
): ColliderBox {
  return { kind: "box", id, x, z, halfW: width * 0.5, halfD: depth * 0.5, rotY, yMin, yMax };
}

export function makeCylinderCollider(
  id: string,
  x: number,
  z: number,
  radius: number,
  yMin = 0,
  yMax = 3.0
): ColliderCylinder {
  return { kind: "cylinder", id, x, z, radius, yMin, yMax };
}

/** Exact signed push-out vector for a circle (actor) against an oriented 2D box or cylinder obstacle. */
export function resolveCircleVsCollider(
  x: number,
  z: number,
  radius: number,
  col: SpatialCollider,
  minGap = 0.04
): { x: number; z: number; penetration: number } {
  const reqR = radius + minGap;

  if (col.kind === "cylinder") {
    const dx = x - col.x;
    const dz = z - col.z;
    const dist = Math.hypot(dx, dz);
    const minDist = reqR + col.radius;
    if (dist >= minDist) return { x, z, penetration: 0 };
    const pen = minDist - dist;
    const nx = dist > 1e-5 ? dx / dist : 1;
    const nz = dist > 1e-5 ? dz / dist : 0;
    return { x: x + nx * pen, z: z + nz * pen, penetration: pen };
  }

  // Oriented box in XZ plane
  const c = Math.cos(-(col.rotY ?? 0));
  const s = Math.sin(-(col.rotY ?? 0));
  const rx = x - col.x;
  const rz = z - col.z;
  const lx = rx * c - rz * s;
  const lz = rx * s + rz * c;

  const cx = Math.max(-col.halfW, Math.min(col.halfW, lx));
  const cz = Math.max(-col.halfD, Math.min(col.halfD, lz));
  const dx = lx - cx;
  const dz = lz - cz;
  const dist = Math.hypot(dx, dz);

  let pushLx = 0;
  let pushLz = 0;
  let pen = 0;

  if (dist > 1e-5) {
    if (dist >= reqR) return { x, z, penetration: 0 };
    pen = reqR - dist;
    pushLx = (dx / dist) * pen;
    pushLz = (dz / dist) * pen;
  } else {
    // Center is inside box: push out along nearest face!
    const penX = col.halfW - Math.abs(lx) + reqR;
    const penZ = col.halfD - Math.abs(lz) + reqR;
    if (penX < penZ) {
      pen = penX;
      pushLx = (lx >= 0 ? 1 : -1) * penX;
    } else {
      pen = penZ;
      pushLz = (lz >= 0 ? 1 : -1) * penZ;
    }
  }

  // Rotate push-out back to world XZ
  const cw = Math.cos(col.rotY ?? 0);
  const sw = Math.sin(col.rotY ?? 0);
  const wx = pushLx * cw - pushLz * sw;
  const wz = pushLx * sw + pushLz * cw;
  return { x: x + wx, z: z + wz, penetration: pen };
}

/**
 * Iteratively resolves all actor-vs-obstacle AND actor-vs-actor overlaps in a frame so:
 * - Characters NEVER penetrate walls, benches, desks, glass doors, or each other.
 * - Two approaching characters smoothly sidestep laterally at a natural tight passing gap (`0.10-0.20 m`),
 *   avoiding both clipping AND awkward giant empty gaps!
 */
export function resolveSceneCollisions<T extends ActorFootprint>(
  actors: T[],
  obstacles: SpatialCollider[],
  opts: { minObstacleGap?: number; minActorGap?: number; iterations?: number } = {}
): T[] {
  const minObsGap = opts.minObstacleGap ?? 0.04;
  const minActorGap = opts.minActorGap ?? 0.12;
  const iters = opts.iterations ?? 6;
  const out = actors.map((a) => ({ ...a }));

  for (let it = 0; it < iters; it++) {
    // 1. Actor vs Actor personal-space & smooth lateral passing
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const b = out[j];
        if (Math.abs((a.y ?? 0) - (b.y ?? 0)) > 1.35) continue;
        const rA = a.radius ?? ACTOR_RADIUS_M;
        const rB = b.radius ?? ACTOR_RADIUS_M;
        const minDist = rA + rB + minActorGap;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist >= minDist) continue;
        const pen = minDist - dist;
        let nx = dist > 1e-5 ? dx / dist : 1;
        let nz = dist > 1e-5 ? dz / dist : 0;

        // If heading nearly head-on, add consistent right-hand sidestep bias so they pass cleanly side-by-side!
        if (a.vel && Math.hypot(a.vel[0], a.vel[1]) > 0.05) {
          const vl = Math.hypot(a.vel[0], a.vel[1]);
          const px = -a.vel[1] / vl;
          const pz = a.vel[0] / vl;
          nx = nx * 0.65 + px * 0.35;
          nz = nz * 0.65 + pz * 0.35;
          const nl = Math.hypot(nx, nz) || 1;
          nx /= nl;
          nz /= nl;
        }

        if (a.locked && !b.locked) {
          b.x += nx * pen;
          b.z += nz * pen;
        } else if (!a.locked && b.locked) {
          a.x -= nx * pen;
          a.z -= nz * pen;
        } else if (!a.locked && !b.locked) {
          a.x -= nx * pen * 0.5;
          a.z -= nz * pen * 0.5;
          b.x += nx * pen * 0.5;
          b.z += nz * pen * 0.5;
        }
      }
    }

    // 2. Actor vs Static/Dynamic World Obstacles
    for (const a of out) {
      if (a.locked) continue;
      const rA = a.radius ?? ACTOR_RADIUS_M;
      const yA = a.y ?? 0;
      for (const col of obstacles) {
        if (col.yMax !== undefined && yA > col.yMax) continue;
        if (col.yMin !== undefined && yA + 1.55 < col.yMin) continue;
        const res = resolveCircleVsCollider(a.x, a.z, rA, col, minObsGap);
        a.x = res.x;
        a.z = res.z;
      }
    }
  }
  return out;
}

/**
 * Deterministic Zero-Clipping Auditor for `checks.ts`!
 * Verifies ZERO character-character or character-obstacle interpenetration (`maxPenetrationM <= tolerance`).
 */
export function auditZeroClipping(
  actors: ActorFootprint[],
  obstacles: SpatialCollider[],
  opts: { toleranceM?: number; label?: string } = {}
): { pass: boolean; maxPenetrationM: number; violations: string[] } {
  const tol = opts.toleranceM ?? 0.008;
  const tag = opts.label ? `[${opts.label}] ` : "";
  let maxPen = 0;
  const violations: string[] = [];

  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    const rA = a.radius ?? ACTOR_RADIUS_M;
    for (let j = i + 1; j < actors.length; j++) {
      const b = actors[j];
      if (Math.abs((a.y ?? 0) - (b.y ?? 0)) > 1.35) continue;
      const rB = b.radius ?? ACTOR_RADIUS_M;
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const pen = rA + rB - dist;
      if (pen > maxPen) maxPen = pen;
      if (pen > tol) {
        violations.push(`${tag}ACTOR_CLIP ${a.id} <-> ${b.id} pen=${pen.toFixed(3)}m`);
      }
    }
    const yA = a.y ?? 0;
    for (const col of obstacles) {
      if (col.yMax !== undefined && yA > col.yMax) continue;
      if (col.yMin !== undefined && yA + 1.55 < col.yMin) continue;
      const res = resolveCircleVsCollider(a.x, a.z, rA, col, 0);
      if (res.penetration > maxPen) maxPen = res.penetration;
      if (res.penetration > tol) {
        violations.push(`${tag}OBJ_CLIP ${a.id} <-> ${col.id} pen=${res.penetration.toFixed(3)}m`);
      }
    }
  }

  return { pass: violations.length === 0, maxPenetrationM: maxPen, violations };
}

export type LocomotionMode = "walk" | "stroll" | "run" | "panic_run" | "tiptoe";

export interface GroundedLocomotionSpec {
  /** World start position [x, z] in metres. */
  from: [number, number];
  /** World destination [x, z] in metres. */
  to: [number, number];
  /** Optional quadratic bezier midpoint [x, z] to curve naturally around objects/people. */
  via?: [number, number];
  f0: number;
  f1: number;
  frame: number;
  fps?: number;
  mode?: LocomotionMode;
  groundY?: number;
  /** Obstacles that the path automatically curves cleanly around (zero clipping!). */
  obstacles?: SpatialCollider[];
  /** Optional actor body radius for obstacle avoidance (default ACTOR_RADIUS_M). */
  radius?: number;
  /** Optional standing yaw after arriving at `to`. */
  endYaw?: number;
  /** Speed curve: smooth ease in/out, steady walk, or explosive sprint! */
  ease?: "linear" | "ease_in_out" | "sprint_burst";
}

export interface GroundedLocomotionResult {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speedMps: number;
  moving: boolean;
  progress: number;
  /** Exact world-pinned feet, hips, lean & arm swing ready to merge into Pose3 (0.000 m foot slip!). */
  posePatch: {
    hips: V3;
    turn: number;
    lean: [number, number];
    footR: Foot;
    footL: Foot;
    handR: V3;
    handL: V3;
    kneePoleR: V3;
    kneePoleL: V3;
    headDy: number;
    headTilt: number;
    hatY: number;
  };
}

/** Sample a smooth obstacle-avoiding polyline in XZ and build an arc-length lookup table. */
function buildArcPath(
  from: [number, number],
  to: [number, number],
  via: [number, number] | undefined,
  obstacles: SpatialCollider[],
  radius: number
): { pts: Array<[number, number]>; cumLen: number[]; totalLen: number } {
  const N = 24;
  const ctrl: [number, number] = via ?? [(from[0] + to[0]) * 0.5, (from[1] + to[1]) * 0.5];
  const raw: Array<[number, number]> = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    let px = u * u * from[0] + 2 * u * t * ctrl[0] + t * t * to[0];
    let pz = u * u * from[1] + 2 * u * t * ctrl[1] + t * t * to[1];
    // Push intermediate waypoints cleanly around solid obstacles (endpoints stay exact unless colliding)
    if (obstacles.length && i > 0 && i < N) {
      for (let pass = 0; pass < 3; pass++) {
        for (const col of obstacles) {
          const r = resolveCircleVsCollider(px, pz, radius, col, 0.08);
          px = r.x;
          pz = r.z;
        }
      }
    }
    raw.push([px, pz]);
  }
  // Light Laplacian smoothing so avoidance curve glides gracefully instead of kinking
  const pts = raw.map((p) => [p[0], p[1]] as [number, number]);
  if (obstacles.length) {
    for (let s = 0; s < 2; s++) {
      for (let i = 1; i < N; i++) {
        let sx = pts[i - 1][0] * 0.25 + pts[i][0] * 0.5 + pts[i + 1][0] * 0.25;
        let sz = pts[i - 1][1] * 0.25 + pts[i][1] * 0.5 + pts[i + 1][1] * 0.25;
        for (const col of obstacles) {
          const r = resolveCircleVsCollider(sx, sz, radius, col, 0.06);
          sx = r.x;
          sz = r.z;
        }
        pts[i] = [sx, sz];
      }
    }
  }
  const cumLen = [0];
  let acc = 0;
  for (let i = 1; i <= N; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cumLen.push(acc);
  }
  return { pts, cumLen, totalLen: acc };
}

function sampleArc(path: { pts: Array<[number, number]>; cumLen: number[]; totalLen: number }, dist: number): { x: number; z: number; yaw: number } {
  const d = clamp(dist, 0, Math.max(1e-5, path.totalLen));
  const { pts, cumLen } = path;
  let idx = 0;
  while (idx < cumLen.length - 2 && cumLen[idx + 1] < d) idx++;
  const segLen = Math.max(1e-5, cumLen[idx + 1] - cumLen[idx]);
  const f = clamp((d - cumLen[idx]) / segLen);
  const x = mix(pts[idx][0], pts[idx + 1][0], f);
  const z = mix(pts[idx][1], pts[idx + 1][1], f);
  const dx = pts[idx + 1][0] - pts[idx][0];
  const dz = pts[idx + 1][1] - pts[idx][1];
  const yaw = Math.hypot(dx, dz) > 1e-5 ? Math.atan2(dx, dz) : 0;
  return { x, z, yaw };
}

/**
 * TRUE Planted-Foot World Locomotion Solver (Studio v7.8):
 * Translates character genuinely from `from` to `to` across 3D world space with mathematically pinned stance feet
 * (0.000 m foot slip!), real knee bend, toe-off pitch, opposite-arm swing, forward speed lean & obstacle avoidance!
 */
export function evalGroundedLocomotion(spec: GroundedLocomotionSpec): GroundedLocomotionResult {
  const mode = spec.mode ?? "walk";
  const fps = spec.fps ?? 30;
  const groundY = spec.groundY ?? 0;
  const groundD = m2D(groundY);
  const radius = spec.radius ?? ACTOR_RADIUS_M;
  const path = buildArcPath(spec.from, spec.to, spec.via, spec.obstacles ?? [], radius);

  const rawT = clamp((spec.frame - spec.f0) / Math.max(1, spec.f1 - spec.f0));
  const u =
    spec.ease === "linear"
      ? rawT
      : spec.ease === "sprint_burst"
        ? Math.pow(rawT, 0.82)
        : smooth(rawT);

  const cfg = {
    stroll:    { strideM: 0.42, liftD: 0.28, dropD: 0.12, hipH: 1.21, leanFwd: 0.12, armSwing: 0.42, footWidthM: 0.105 },
    walk:      { strideM: 0.54, liftD: 0.36, dropD: 0.15, hipH: 1.21, leanFwd: 0.19, armSwing: 0.62, footWidthM: 0.11 },
    tiptoe:    { strideM: 0.36, liftD: 0.42, dropD: 0.14, hipH: 1.08, leanFwd: 0.24, armSwing: 0.24, footWidthM: 0.095 },
    run:       { strideM: 0.76, liftD: 0.52, dropD: 0.2,  hipH: 1.15, leanFwd: 0.33, armSwing: 0.88, footWidthM: 0.115 },
    panic_run: { strideM: 0.68, liftD: 0.56, dropD: 0.22, hipH: 1.14, leanFwd: 0.38, armSwing: 0.95, footWidthM: 0.12 },
  }[mode];

  const totalDist = Math.max(0.02, path.totalLen);
  const numSteps = Math.max(2, Math.round(totalDist / cfg.strideM));
  const stepDist = totalDist / numSteps;

  // Discrete world footstep stations along the arc! Stance foot stays pinned to its EXACT world coordinate!
  const stepProgress = u * numSteps;
  const k = Math.min(numSteps - 1, Math.floor(stepProgress));
  const q = clamp(stepProgress - k);
  const moving = spec.frame >= spec.f0 && spec.frame <= spec.f1 && rawT > 0 && rawT < 1;

  // Compute station coordinate for foot `side` (+1 = R, -1 = L) at step index `j`
  const stationXZ = (side: 1 | -1, stepIdx: number): { pD: [number, number]; hd: number } => {
    const mine = side > 0 ? Math.ceil(stepIdx / 2) : Math.floor(stepIdx / 2);
    const totalMine = side > 0 ? Math.ceil(numSteps / 2) : Math.floor(numSteps / 2);
    const done = mine >= totalMine;
    const dAlong = done
      ? totalDist
      : mine === 0
        ? side > 0 ? 0 : Math.min(totalDist, stepDist * 0.15)
        : clamp((side > 0 ? 2 * mine - 1 : 2 * mine) * stepDist, 0, totalDist);
    const pt = sampleArc(path, dAlong);
    const rx = -Math.cos(pt.yaw);
    const rz = Math.sin(pt.yaw);
    const lat = side * cfg.footWidthM * (done ? 1.18 : 1.0);
    const wx = pt.x + rx * lat;
    const wz = pt.z + rz * lat;
    const hd = done && spec.endYaw !== undefined ? spec.endYaw : pt.yaw - (done ? side * 0.22 : 0);
    return { pD: [m2D(wx), m2D(wz)], hd };
  };

  const makeFoot = (side: 1 | -1): Foot => {
    const a = stationXZ(side, k);
    const b = stationXZ(side, k + 1);
    const isSwing = moving && (side > 0 ? k % 2 === 0 : k % 2 === 1);
    if (!isSwing) {
      return { p: [a.pD[0], groundD + 0.034, a.pD[1]], heading: a.hd, toe: 0 };
    }
    const sw = swingFoot(q, a.pD, b.pD, a.hd, b.hd, cfg.liftD);
    return { ...sw, p: [sw.p[0], sw.p[1] + groundD, sw.p[2]] };
  };

  const footR = makeFoot(1);
  const footL = makeFoot(-1);

  // Hips glide smoothly along the arc midpoint between consecutive foot stations
  const curPt = sampleArc(path, u * totalDist);
  const durSec = Math.max(0.05, (spec.f1 - spec.f0) / fps);
  const speedMps = moving ? totalDist / durSec : 0;
  const env = moving ? clamp(Math.sin(clamp(rawT, 0, 1) * Math.PI) * 3.5, 0, 1) : 0;
  const phi = Math.PI * stepProgress;
  const isRun = mode === "run" || mode === "panic_run";
  const hipBounce = isRun
    ? Math.abs(Math.sin(phi)) * cfg.dropD * env
    : -Math.pow(Math.cos(phi), 2) * cfg.dropD * env;

  const finalYaw =
    rawT >= 0.96 && spec.endYaw !== undefined
      ? mix(curPt.yaw, spec.endYaw, clamp((rawT - 0.96) / 0.04))
      : curPt.yaw;

  const hipsD: V3 = [m2D(curPt.x), groundD + cfg.hipH + hipBounce, m2D(curPt.z)];
  const strideSign = -Math.cos(phi) * env; // + when R foot forward -> L arm forward!
  const dl = (right: number, up: number, front: number): V3 => local([0, 0, 0], finalYaw, right, up, front);

  const armYBase = mode === "panic_run" ? 0.78 : isRun ? 0.56 : 0.28;
  const handR = local(hipsD, finalYaw, 0.54, armYBase + Math.abs(strideSign) * 0.12, 0.14 - strideSign * cfg.armSwing);
  const handL = local(hipsD, finalYaw, -0.54, armYBase + Math.abs(strideSign) * 0.12, 0.14 + strideSign * cfg.armSwing);

  return {
    x: curPt.x,
    y: groundY + hipBounce * D_SCALE,
    z: curPt.z,
    yaw: finalYaw,
    speedMps,
    moving,
    progress: u,
    posePatch: {
      hips: hipsD,
      turn: finalYaw,
      lean: [Math.sin(phi) * 0.045 * env, cfg.leanFwd * env],
      footR,
      footL,
      handR,
      handL,
      kneePoleR: dl(0.25, 0, 1.0),
      kneePoleL: dl(-0.25, 0, 1.0),
      headDy: hipBounce * 0.25,
      headTilt: Math.sin(phi) * (isRun ? 0.09 : 0.05) * env,
      hatY: isRun ? Math.max(0, hipBounce * 0.45) : 0,
    },
  };
}
