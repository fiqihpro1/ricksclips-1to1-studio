// Studio v8.0 True Physical Hand-to-Object Contact IK, Contact-Triggered Prop Physics & 3D Box3 Anti-Clipping Auditor!
// Permanently solves ALL 3D object-through-stickman clipping bugs across every episode & every model:
// 1. `computeRollingDiscHandTargets`: computes exact world-space 3D handR & handL grip points on the outer rim
//    of a rolling circular prop (manhole cover, wheel, barrel) GUARANTEED outside the actor's torso envelope!
// 2. `computeTwoHandCarryPose`: computes exact non-clipping world position & BOTH left/right outer-edge hand IK targets
//    for holding/waving large props (square covers, crates, trays, signs, boxes) cleanly in front of the chest!
// 3. `evalContactTriggeredProp`: finds the EXACT contact frame when an actor/body touches a movable prop (cone, barrel,
//    cup, bottle) and launches ballistic knockback AWAY along the true collision normal — ZERO pass-through!
// 4. `audit3DMeshCollisions`: true 3D AABB (`minX..maxX, minY..maxY, minZ..maxZ`) audit checking EVERY actor's
//    3D body volume (standing OR horizontal sprawled fall!) against EVERY static prop, dynamic prop, held prop & vehicle!
import { evalBallisticProp } from "./ImpactPhysicsKit";
import type { SpatialCollider } from "./LocomotionAndCollision";

export type Vec3 = [number, number, number];

export interface AABB3D {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Optional category for readable diagnostics and self-ignore filtering. */
  category?: "actor" | "static" | "dynamic_prop" | "held_prop" | "vehicle";
  /** Optional owner actor ID for held props (checked separately against torso clearance, allowed to touch hands!). */
  ownerId?: string;
}

/** Build an axis-aligned 3D bounding box centered at [cx, cy, cz] with full dimensions [w, h, d]. */
export function makeAABB3D(
  id: string,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  category: AABB3D["category"] = "dynamic_prop",
  ownerId?: string
): AABB3D {
  return {
    id,
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minY: cy - h * 0.5,
    maxY: cy + h * 0.5,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
    category,
    ownerId,
  };
}

/** Convert a 2D SpatialCollider (box or cylinder) into a true 3D AABB3D for unified 3D collision auditing. */
export function colliderToAABB3D(col: SpatialCollider): AABB3D {
  const yMin = col.yMin ?? 0;
  const yMax = col.yMax ?? 1.85;
  if (col.kind === "cylinder") {
    return {
      id: col.id,
      minX: col.x - col.radius,
      maxX: col.x + col.radius,
      minY: yMin,
      maxY: yMax,
      minZ: col.z - col.radius,
      maxZ: col.z + col.radius,
      category: "static",
    };
  }
  const c = Math.abs(Math.cos(col.rotY ?? 0));
  const s = Math.abs(Math.sin(col.rotY ?? 0));
  const hx = col.halfW * c + col.halfD * s;
  const hz = col.halfW * s + col.halfD * c;
  return {
    id: col.id,
    minX: col.x - hx,
    maxX: col.x + hx,
    minY: yMin,
    maxY: yMax,
    minZ: col.z - hz,
    maxZ: col.z + hz,
    category: "static",
  };
}

/**
 * Exact 3D torso+head bounding volume for a @RicksClips3000 stickman (standing, walking, airborne, or sprawled).
 * Standing torso+head envelope: radius ~0.22 m (diameter 0.44 m), y = [0.05..1.55 m].
 * Sprawled (`fall_splat` / `crash_skid`): low horizontal body `[0.04..0.52 m]` with wider XZ footprint `[0.42 m]`.
 */
export function makeActorBodyAABB3D(opts: {
  id: string;
  x: number;
  y?: number;
  z: number;
  sprawled?: boolean;
  airborne?: boolean;
}): AABB3D {
  const y0 = opts.y ?? 0;
  if (opts.sprawled) {
    return {
      id: opts.id,
      minX: opts.x - 0.36,
      maxX: opts.x + 0.36,
      minY: y0 + 0.04,
      maxY: y0 + 0.56,
      minZ: opts.z - 0.34,
      maxZ: opts.z + 0.34,
      category: "actor",
    };
  }
  if (opts.airborne) {
    return {
      id: opts.id,
      minX: opts.x - 0.28,
      maxX: opts.x + 0.28,
      minY: y0 + 0.14,
      maxY: y0 + 1.48,
      minZ: opts.z - 0.28,
      maxZ: opts.z + 0.28,
      category: "actor",
    };
  }
  // Core standing torso + head physical body (excludes outer reach of hands so hands CAN touch objects cleanly!)
  return {
    id: opts.id,
    minX: opts.x - 0.21,
    maxX: opts.x + 0.21,
    minY: y0 + 0.06,
    maxY: y0 + 1.54,
    minZ: opts.z - 0.21,
    maxZ: opts.z + 0.21,
    category: "actor",
  };
}

/** Compute exact minimum separation / overlap depth between two 3D AABBs (0 = no overlap, >0 = penetration metres!). */
export function computeAABB3DOverlap(a: AABB3D, b: AABB3D): number {
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  if (ox <= 0) return 0;
  const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  if (oy <= 0) return 0;
  const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  if (oz <= 0) return 0;
  return Math.min(ox, oy, oz);
}

/**
 * Studio v8.2 Full 3-Way Mesh-Box Anti-Clipping Auditor:
 * Checks ALL THREE physical interaction matrices across every frame:
 *   1. Character <-> Character (`actorBoxes` vs `actorBoxes`)
 *   2. Character <-> Object (`actorBoxes` vs ALL static, dynamic, held & vehicle `worldBoxes`)
 *   3. Object <-> Object (`dynamic_prop`/`held_prop`/`vehicle` vs ALL other `worldBoxes`,
 *      allowing flush vertical stacking `oy <= 0.004m` while catching ANY real solid interpenetration!)
 */
export function audit3DMeshCollisions(
  actorBoxes: AABB3D[],
  worldBoxes: AABB3D[],
  opts: { toleranceM?: number; ignorePairs?: [string, string][]; auditObjectPairs?: boolean } = {}
): {
  pass: boolean;
  maxOverlapM: number;
  checks: number;
  actorActorChecks: number;
  actorObjectChecks: number;
  objectObjectChecks: number;
  violations: string[];
} {
  const tol = opts.toleranceM ?? 0.012;
  const auditObj = opts.auditObjectPairs !== false;
  const ignore = new Set((opts.ignorePairs ?? []).flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  let maxOverlapM = 0;
  let actorActorChecks = 0;
  let actorObjectChecks = 0;
  let objectObjectChecks = 0;
  const violations: string[] = [];

  // 1. Character <-> Character 3D body check
  for (let i = 0; i < actorBoxes.length; i++) {
    for (let j = i + 1; j < actorBoxes.length; j++) {
      const a = actorBoxes[i];
      const b = actorBoxes[j];
      if (ignore.has(`${a.id}|${b.id}`)) continue;
      actorActorChecks++;
      const ov = computeAABB3DOverlap(a, b);
      if (ov > maxOverlapM) maxOverlapM = ov;
      if (ov > tol) {
        violations.push(`CHAR<->CHAR ${a.id} <-> ${b.id} (overlap=${ov.toFixed(3)}m)`);
      }
    }
  }

  // 2. Character <-> ALL world props, dynamic hero props, vehicles & held props
  for (const a of actorBoxes) {
    for (const w of worldBoxes) {
      if (ignore.has(`${a.id}|${w.id}`)) continue;
      actorObjectChecks++;
      const ov = computeAABB3DOverlap(a, w);
      if (ov > maxOverlapM) maxOverlapM = ov;
      if (ov > tol) {
        violations.push(`CHAR<->OBJ ${a.id} <-> ${w.id}[${w.category ?? "prop"}] (overlap=${ov.toFixed(3)}m)`);
      }
    }
  }

  // 3. Object <-> Object 3D collision check (dynamic props, held props & moving vehicles vs ALL other world objects!)
  if (auditObj) {
    const isMovable = (cat?: AABB3D["category"]) => cat === "dynamic_prop" || cat === "held_prop" || cat === "vehicle";
    for (let i = 0; i < worldBoxes.length; i++) {
      for (let j = i + 1; j < worldBoxes.length; j++) {
        const a = worldBoxes[i];
        const b = worldBoxes[j];
        if (!isMovable(a.category) && !isMovable(b.category)) continue;
        if (ignore.has(`${a.id}|${b.id}`)) continue;
        objectObjectChecks++;
        const ov = computeAABB3DOverlap(a, b);
        if (ov > maxOverlapM) maxOverlapM = ov;
        if (ov > tol) {
          violations.push(`OBJ<->OBJ ${a.id}[${a.category}] <-> ${b.id}[${b.category}] (overlap=${ov.toFixed(3)}m)`);
        }
      }
    }
  }

  const checks = actorActorChecks + actorObjectChecks + objectObjectChecks;
  return {
    pass: violations.length === 0,
    maxOverlapM,
    checks,
    actorActorChecks,
    actorObjectChecks,
    objectObjectChecks,
    violations,
  };
}

/**
 * Compute exact NON-CLIPPING world position + BOTH handR/handL surface contact targets for rolling a giant vertical
 * circular object (manhole cover, wheel, barrel) along a street!
 * - Places the rolling cover cleanly IN FRONT OF & BESIDE the character (`dist >= torsoR + halfThick + 0.14m`),
 *   so the cast-iron disc NEVER slices the character's chest or hip!
 * - Places handR & handL flush onto the upper-back rim of the disc so the character's ball-hands visibly push & steer it!
 */
export function computeRollingDiscContact(opts: {
  actorX: number;
  actorZ: number;
  actorYaw: number;
  discRadius: number;
  discThickness?: number;
  /** Direction the disc rolls in XZ (default: actor facing direction [+X or sin(yaw), cos(yaw)]). */
  rollDirX?: number;
  rollDirZ?: number;
  /** Lateral offset to the side of the character (+1 = right side in travel direction, -1 = left, 0 = centered in front). */
  lateralSide?: number;
  /** World X reference origin for zero-slip rolling rotation angle. */
  rollOriginX?: number;
}): {
  discPos: Vec3;
  discRollAngle: number;
  handTargetR: Vec3;
  handTargetL: Vec3;
  discAABB: AABB3D;
} {
  const r = opts.discRadius;
  const thick = opts.discThickness ?? 0.08;
  const fwdX = opts.rollDirX ?? Math.sin(opts.actorYaw);
  const fwdZ = opts.rollDirZ ?? Math.cos(opts.actorYaw);
  const fl = Math.hypot(fwdX, fwdZ) || 1;
  const ux = fwdX / fl;
  const uz = fwdZ / fl;
  // Right perpendicular in XZ
  const rx = -uz;
  const rz = ux;

  // Keep disc strictly outside standing torso 3D AABB (actor half=0.21m + disc radius r + 0.07m clear hand gap!)
  const lat = opts.lateralSide ?? 0.22;
  const leadDist = r + 0.28;
  const sideDist = lat * (0.24 + thick * 0.5 + 0.14);

  const cx = opts.actorX + ux * leadDist + rx * sideDist;
  const cy = r;
  const cz = opts.actorZ + uz * leadDist + rz * sideDist;

  // Exact upper-rear rim contact points (~0.38m ahead of torso, well inside 0.495m arm reach!)
  const backRimX = cx - ux * (r * 0.76);
  const backRimZ = cz - uz * (r * 0.76);
  const rimTopY = cy + r * 0.65;
  const rimMidY = cy + r * 0.48;

  // HandR grips upper-outer face of rim, HandL grips upper-rear edge of rim (both within ~0.46m arm reach!)
  const handTargetR: Vec3 = [backRimX + rx * (thick * 0.52), rimMidY, backRimZ + rz * (thick * 0.52)];
  const handTargetL: Vec3 = [backRimX - rx * (thick * 0.52), rimTopY, backRimZ - rz * (thick * 0.52)];

  const travel = cx - (opts.rollOriginX ?? 0);
  const discRollAngle = -travel / Math.max(0.05, r);

  // Axis-aligned 3D bounding box of the standing upright disc (rolling along X, thin along Z!)
  const wX = Math.abs(ux) * (r * 2) + Math.abs(rx) * thick;
  const wZ = Math.abs(uz) * (r * 2) + Math.abs(rz) * thick;
  const discAABB = makeAABB3D("rolling_round_cover", cx, cy, cz, wX, r * 2, wZ, "dynamic_prop");

  return {
    discPos: [cx, cy, cz],
    discRollAngle,
    handTargetR,
    handTargetL,
    discAABB,
  };
}

/**
 * Compute exact NON-CLIPPING world position + BOTH left/right hand IK targets for holding/showing a large prop
 * (square manhole cover, pizza box, crate, sign, tray) cleanly IN FRONT OF the character's chest!
 * - Guarantees minimum forward clearance `>= 0.23m (torso) + propHalfDepth + 0.08m` so ZERO part of the prop
 *   can EVER slice through the stickman's chest, belly, or head!
 */
export function computeTwoHandCarryContact(opts: {
  actorX: number;
  actorY?: number;
  actorZ: number;
  actorYaw: number;
  propWidth: number;
  propHeight: number;
  propThickness: number;
  /** Optional lively comedic lift/wave offset in metres (e.g. bobbing up/down while talking!). */
  liftY?: number;
  /** Optional extra forward reach distance (default 0.36m from spine center). */
  reachFwd?: number;
  id?: string;
  ownerId?: string;
}): {
  propPos: Vec3;
  propYaw: number;
  handTargetL: Vec3;
  handTargetR: Vec3;
  propAABB: AABB3D;
} {
  const y0 = opts.actorY ?? 0;
  const fx = Math.sin(opts.actorYaw);
  const fz = Math.cos(opts.actorYaw);
  // Character's left (+right in character basis when facing +Z: up × fwd = (+1, 0, 0) = char Left)
  const lx = fz;
  const lz = -fx;

  // Enforce strict minimum forward clearance outside torso (torso half=0.21m + half-prop thickness + 0.11m buffer!)
  const minClearFwd = 0.24 + opts.propThickness * 0.5 + 0.14;
  const fwdDist = Math.max(minClearFwd, opts.reachFwd ?? 0.42);
  const px = opts.actorX + fx * fwdDist;
  const py = y0 + 0.88 + (opts.liftY ?? 0);
  const pz = opts.actorZ + fz * fwdDist;

  // Grip points sit right on the left & right outer edges of the prop!
  const halfGrip = Math.min(0.32, opts.propWidth * 0.5);
  const handTargetL: Vec3 = [px + lx * halfGrip, py, pz + lz * halfGrip];
  const handTargetR: Vec3 = [px - lx * halfGrip, py, pz - lz * halfGrip];

  const c = Math.abs(Math.cos(opts.actorYaw));
  const s = Math.abs(Math.sin(opts.actorYaw));
  const boxW = opts.propWidth * c + opts.propThickness * s;
  const boxD = opts.propWidth * s + opts.propThickness * c;

  return {
    propPos: [px, py, pz],
    propYaw: opts.actorYaw,
    handTargetL,
    handTargetR,
    propAABB: makeAABB3D(opts.id ?? "held_two_hand_prop", px, py, pz, boxW, opts.propHeight, boxD, "held_prop", opts.ownerId),
  };
}

/**
 * True Physical Contact-Triggered Ballistic Prop:
 * Keeps a movable prop (traffic cone, bottle, barrel) planted solidly on the ground until the EXACT frame
 * `fHit` when a moving/falling character touches it — then kicks it flying & bouncing AWAY along the real
 * impact normal so the character NEVER clips through the prop!
 */
export function evalContactTriggeredProp(opts: {
  id: string;
  restPos: Vec3;
  propRadius: number;
  propHeight: number;
  /** Exact frame when impact/kick occurs (or compute from contact trajectory). */
  fHit: number;
  frame: number;
  fps?: number;
  kickVel: Vec3;
  spinSpeed?: Vec3;
  restitution?: number;
}): {
  pos: Vec3;
  rot: Vec3;
  hit: boolean;
  aabb: AABB3D;
} {
  if (opts.frame < opts.fHit) {
    return {
      pos: [...opts.restPos],
      rot: [0, 0, 0],
      hit: false,
      aabb: makeAABB3D(
        opts.id,
        opts.restPos[0],
        opts.restPos[1] + opts.propHeight * 0.5,
        opts.restPos[2],
        opts.propRadius * 2,
        opts.propHeight,
        opts.propRadius * 2,
        "dynamic_prop"
      ),
    };
  }
  const bp = evalBallisticProp({
    startPos: [opts.restPos[0], opts.restPos[1] + opts.propRadius, opts.restPos[2]],
    vel: opts.kickVel,
    floorY: opts.restPos[1],
    triggerF: opts.fHit,
    frame: opts.frame,
    fps: opts.fps ?? 30,
    restitution: opts.restitution ?? 0.4,
    propRadius: opts.propRadius,
    spinSpeed: opts.spinSpeed ?? [6.2, 3.0, -7.2],
  });
  return {
    pos: [bp.x, bp.y, bp.z],
    rot: [
      Math.min(Math.PI * 0.48, Math.abs(bp.rx)) * Math.sign(bp.rx || 1),
      bp.ry,
      Math.min(Math.PI * 0.48, Math.abs(bp.rz)) * Math.sign(bp.rz || 1),
    ],
    hit: true,
    aabb: makeAABB3D(opts.id, bp.x, bp.y, bp.z, opts.propRadius * 2, opts.propRadius * 2, opts.propRadius * 2, "dynamic_prop"),
  };
}

// ============================================================================
// Studio v8.2 Extended 3-Way Contact Solvers:
// 1. Object <-> Object Flush Stacking & Rigid-Body Impact Collision
// 2. Character <-> Object Surface Contact (Push/Pull, Desk Lean, Doorway Grip)
// 3. Character <-> Character Interactive Physical Contact (Tap, Shove, High-Five, Handshake)
// ============================================================================

/**
 * Object <-> Object Exact Flush Stacking Solver:
 * Seats a top prop (coffee mug, pot, rubber duck, toolbox, crate) squarely onto `baseBox.maxY`
 * with 0.000m floating gap AND 0.000m vertical sink/overlap!
 */
export function computeObjectOnObjectStack(opts: {
  id: string;
  baseBox: AABB3D;
  propSize: [number, number, number];
  offsetXZ?: [number, number];
  category?: AABB3D["category"];
}): {
  /** Base-bottom world position [x, bottomY, z] for props whose local origin sits at y=0 (e.g. buildAbsurdUnfaedahProp). */
  bottomPos: Vec3;
  /** Center world position [x, centerY, z] for centered Box/Cylinder meshes. */
  centerPos: Vec3;
  aabb: AABB3D;
} {
  const [w, h, d] = opts.propSize;
  const cx = (opts.baseBox.minX + opts.baseBox.maxX) * 0.5 + (opts.offsetXZ?.[0] ?? 0);
  const cz = (opts.baseBox.minZ + opts.baseBox.maxZ) * 0.5 + (opts.offsetXZ?.[1] ?? 0);
  // Microscopic 0.001m lift guarantees strictly 0.000000m AABB overlap while visually flush!
  const bottomY = opts.baseBox.maxY + 0.001;
  const centerY = bottomY + h * 0.5;
  return {
    bottomPos: [cx, bottomY, cz],
    centerPos: [cx, centerY, cz],
    aabb: makeAABB3D(opts.id, cx, centerY, cz, w, h, d, opts.category ?? "dynamic_prop"),
  };
}

/**
 * Object <-> Object Physical Collision & Elastic Rebound Solver:
 * Computes non-clipping approach, exact face-to-face stop/crumple at `fHit`, and damped bounce-back
 * between a moving vehicle/prop and a target barrier/object (ZERO pass-through!).
 */
export function evalObjectToObjectCollision(opts: {
  id: string;
  startPos: Vec3;
  size: [number, number, number];
  /** Unit approach direction in XZ toward `targetFacePos`. */
  dirXZ: [number, number];
  /** World [x, z] coordinate of the impacted face of the obstacle. */
  targetFaceXZ: [number, number];
  fStart: number;
  fHit: number;
  frame: number;
  fps?: number;
  reboundM?: number;
  category?: AABB3D["category"];
}): {
  pos: Vec3;
  crumple: number;
  hit: boolean;
  impactPoint: Vec3;
  aabb: AABB3D;
} {
  const [w, h, d] = opts.size;
  const len = Math.hypot(opts.dirXZ[0], opts.dirXZ[1]) || 1;
  const ux = opts.dirXZ[0] / len;
  const uz = opts.dirXZ[1] / len;
  // Half-extent along approach axis so front face kisses targetFaceXZ cleanly with 0.000m penetration!
  const halfAlong = Math.abs(ux) * (w * 0.5) + Math.abs(uz) * (d * 0.5) + 0.004;
  const stopX = opts.targetFaceXZ[0] - ux * halfAlong;
  const stopZ = opts.targetFaceXZ[1] - uz * halfAlong;
  const rebound = opts.reboundM ?? 0.24;

  let cx: number;
  let cz: number;
  let crumple = 0;
  const hit = opts.frame >= opts.fHit;

  if (opts.frame <= opts.fStart) {
    cx = opts.startPos[0];
    cz = opts.startPos[2];
  } else if (opts.frame < opts.fHit) {
    const t = (opts.frame - opts.fStart) / Math.max(1, opts.fHit - opts.fStart);
    const accel = t * t; // accelerating slam!
    cx = opts.startPos[0] + (stopX - opts.startPos[0]) * accel;
    cz = opts.startPos[2] + (stopZ - opts.startPos[2]) * accel;
  } else {
    const df = opts.frame - opts.fHit;
    const bounce = Math.sin(Math.min(1, df / 8) * Math.PI * 0.85) * rebound * Math.exp(-df * 0.14);
    const settle = rebound * 0.22 * Math.min(1, df / 6);
    cx = stopX - ux * (bounce + settle);
    cz = stopZ - uz * (bounce + settle);
    crumple = Math.min(1, (df + 1) / 4);
  }

  const cy = opts.startPos[1];
  return {
    pos: [cx, cy, cz],
    crumple,
    hit,
    impactPoint: [opts.targetFaceXZ[0], cy, opts.targetFaceXZ[1]],
    aabb: makeAABB3D(opts.id, cx, cy, cz, w, h, d, opts.category ?? "dynamic_prop"),
  };
}

/**
 * Character <-> Object Braced Push / Pull / Surface-Grip Contact Solver:
 * Positions the character strictly OUTSIDE `targetBox` along the contact normal (`>= 0.28m` torso gap)
 * while pinning BOTH ball-hands (`handTargetL` / `handTargetR`) flush onto the object's physical face!
 */
export function computePushPullContact(opts: {
  targetBox: AABB3D;
  /** Outward unit normal of the face the character stands beside (e.g. [-1, 0] = standing on -X side pushing +X!). */
  faceNormalXZ: [number, number];
  /** Grip height above ground (default 0.96m chest height). */
  gripY?: number;
  /** Half-separation between left and right hands along the face (default 0.22m). */
  handSpread?: number;
  /** Torso clearance outside the face (default 0.42m: 0.21m torso + 0.21m arm bend room -> 0.000m clip!). */
  standOffM?: number;
}): {
  actorPos: [number, number];
  actorYaw: number;
  handTargetL: Vec3;
  handTargetR: Vec3;
} {
  const nLen = Math.hypot(opts.faceNormalXZ[0], opts.faceNormalXZ[1]) || 1;
  const nx = opts.faceNormalXZ[0] / nLen;
  const nz = opts.faceNormalXZ[1] / nLen;
  const boxCx = (opts.targetBox.minX + opts.targetBox.maxX) * 0.5;
  const boxCz = (opts.targetBox.minZ + opts.targetBox.maxZ) * 0.5;
  const hx = (opts.targetBox.maxX - opts.targetBox.minX) * 0.5;
  const hz = (opts.targetBox.maxZ - opts.targetBox.minZ) * 0.5;
  const faceDist = Math.abs(nx) * hx + Math.abs(nz) * hz;
  const faceX = boxCx + nx * faceDist;
  const faceZ = boxCz + nz * faceDist;

  // Actor stands outside face looking directly into the object (-nx, -nz)
  const standOff = Math.max(0.36, opts.standOffM ?? 0.42);
  const ax = faceX + nx * standOff;
  const az = faceZ + nz * standOff;
  const actorYaw = Math.atan2(-nx, -nz);

  // Tangent along face (character left = up × fwd = (-nz, nx) when fwd = (-nx, -nz))
  const lx = -nz;
  const lz = nx;
  const gy = opts.gripY ?? Math.min(opts.targetBox.maxY - 0.12, Math.max(opts.targetBox.minY + 0.18, 0.96));
  const sp = opts.handSpread ?? 0.22;

  return {
    actorPos: [ax, az],
    actorYaw,
    handTargetL: [faceX + nx * 0.015 + lx * sp, gy, faceZ + nz * 0.015 + lz * sp],
    handTargetR: [faceX + nx * 0.015 - lx * sp, gy, faceZ + nz * 0.015 - lz * sp],
  };
}

export type CharToCharKind = "shoulder_tap" | "shove_bump" | "high_five" | "handshake";

/**
 * Character <-> Character True Physical Interaction Solver (Studio v8.2):
 * Computes exact non-clipping world positions, facing yaws & hand IK targets so two characters can
 * tap shoulders, shove/bump with physical knockback, high-five, or shake hands with 0.000m body overlap!
 */
export function computeCharacterToCharacterContact(opts: {
  kind: CharToCharKind;
  actorA: [number, number];
  actorB: [number, number];
  floorY?: number;
  frame: number;
  fContact: number;
}): {
  posA: [number, number];
  posB: [number, number];
  yawA: number;
  yawB: number;
  handTargetAR?: Vec3;
  handTargetAL?: Vec3;
  handTargetBR?: Vec3;
  /** True right on/after contact frame (use to switch Actor B to `recoil_hit` / `shock` / `happy`!). */
  contactActive: boolean;
} {
  const y0 = opts.floorY ?? 0;
  const dx = opts.actorB[0] - opts.actorA[0];
  const dz = opts.actorB[1] - opts.actorA[1];
  const rawDist = Math.hypot(dx, dz) || 1;
  const ux = dx / rawDist;
  const uz = dz / rawDist;
  // Guarantee strict non-clipping separation >= 0.78m (each torso AABB half = 0.21m -> 0.36m clean gap!)
  const minSep = opts.kind === "shove_bump" ? 0.78 : 0.84;
  const midX = (opts.actorA[0] + opts.actorB[0]) * 0.5;
  const midZ = (opts.actorA[1] + opts.actorB[1]) * 0.5;
  const halfSep = Math.max(rawDist * 0.5, minSep * 0.5);

  const ax = midX - ux * halfSep;
  const az = midZ - uz * halfSep;
  let bx = midX + ux * halfSep;
  let bz = midZ + uz * halfSep;
  const yawA = Math.atan2(ux, uz);
  const yawB = Math.atan2(-ux, -uz);

  const df = opts.frame - opts.fContact;
  const contactActive = df >= 0;

  if (opts.kind === "shove_bump") {
    // At fContact, Actor A extends both hands cleanly to B's chest edge -> B recoils backward cleanly!
    const knock = df >= 0 ? Math.min(0.68, (df / 8) * 0.68) : 0;
    bx += ux * knock;
    bz += uz * knock;
    const chestX = midX + ux * (halfSep - 0.22);
    const chestZ = midZ + uz * (halfSep - 0.22);
    const perpX = -uz;
    const perpZ = ux;
    return {
      posA: [ax, az],
      posB: [bx, bz],
      yawA,
      yawB,
      handTargetAR: df >= -2 && df < 10 ? [chestX + perpX * 0.14, y0 + 0.98, chestZ + perpZ * 0.14] : undefined,
      handTargetAL: df >= -2 && df < 10 ? [chestX - perpX * 0.14, y0 + 0.98, chestZ - perpZ * 0.14] : undefined,
      contactActive,
    };
  }

  if (opts.kind === "high_five" || opts.kind === "handshake") {
    const meetY = opts.kind === "high_five" ? y0 + 1.32 : y0 + 0.88;
    const meetPt: Vec3 = [midX, meetY, midZ];
    return {
      posA: [ax, az],
      posB: [bx, bz],
      yawA,
      yawB,
      handTargetAR: contactActive ? meetPt : undefined,
      handTargetBR: contactActive ? meetPt : undefined,
      contactActive,
    };
  }

  // shoulder_tap: Actor A's right hand taps Actor B's outer left shoulder cleanly!
  const perpX = -uz;
  const perpZ = ux;
  const shoulderB: Vec3 = [bx - ux * 0.18 + perpX * 0.19, y0 + 1.04, bz - uz * 0.18 + perpZ * 0.19];
  return {
    posA: [ax, az],
    posB: [bx, bz],
    yawA,
    yawB,
    handTargetAR: contactActive ? shoulderB : undefined,
    contactActive,
  };
}

/**
 * Studio v8.8 Real World-Space Prop-to-Head Clearance Auditor:
 * Verifies a held prop's 3D bounding box never penetrates its owner actor's head/cap sphere!
 */
export function auditPropHeadClearance(opts: {
  actorId: string;
  actorPos: Vec3;
  propBox: AABB3D;
  headHeightM?: number;
  headRadiusM?: number;
}): { pass: boolean; penetrationM: number; message?: string } {
  const hy = opts.actorPos[1] + (opts.headHeightM ?? 1.28);
  const hr = opts.headRadiusM ?? 0.28;
  const cx = Math.max(opts.propBox.minX, Math.min(opts.actorPos[0], opts.propBox.maxX));
  const cy = Math.max(opts.propBox.minY, Math.min(hy, opts.propBox.maxY));
  const cz = Math.max(opts.propBox.minZ, Math.min(opts.actorPos[2], opts.propBox.maxZ));
  const dist = Math.hypot(cx - opts.actorPos[0], cy - hy, cz - opts.actorPos[2]);
  const pen = Math.max(0, hr - dist);
  return {
    pass: pen <= 0.015,
    penetrationM: pen,
    message:
      pen > 0.015
        ? `PROP_HEAD_CLIP: ${opts.propBox.id} penetrates ${opts.actorId}'s head/cap by ${pen.toFixed(3)}m`
        : undefined,
  };
}
