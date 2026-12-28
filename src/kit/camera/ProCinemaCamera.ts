// Studio v7.9 Pro-Director Multi-Axis Cinema Camera Choreography (@RicksClips3000 Fast-Yet-Silky Motion!)
// Solves static/repetitive camera shots by providing buttery-smooth, fast-easing director moves from ANY angle:
// - camFollowTarget: dynamic subject-tracking follow cam (walks, rolling props, chases, falls!)
// - camCraneBoom: vertical jib/crane swoop rising or diving seamlessly while arcing azimuth & radius
// - camOrbitSweep: 360° / wide parallax arc sweep showcasing true 3D world & character depth
// - camZoomPunch: crisp zoom-in / zoom-out / crash-snap FOV+dolly impulse synced to word or impact hits
// - camSpeedRampMove: fast-entry silky-deceleration multi-axis camera glide across large spaces
// - camWormEyeReveal: dramatic ultra-low ground-level upward angle past foreground props
import * as THREE from "three";
import type { CamFrame } from "../../../checkers/camera_check";
import type { V3 } from "../../../kit/director";

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** Fast start + silky perpetual glide (NEVER stalls dead at the end of a shot!). */
const snappyGlide = (t: number) => {
  const x = clamp01(t);
  return 0.72 * easeOutCubic(x) + 0.28 * x;
};
/** Ultra-fast whip arrival that settles smoothly into slow tracking drift. */
const whipArrive = (t: number) => {
  const x = clamp01(t);
  return 0.84 * (1 - Math.pow(1 - x, 4)) + 0.16 * x;
};

export type CinemaCurve = "snappy_glide" | "whip_arrive" | "ease_in_out" | "speed_ramp";

function evalCurve(t: number, curve: CinemaCurve): number {
  const x = clamp01(t);
  if (curve === "whip_arrive") return whipArrive(x);
  if (curve === "ease_in_out") return easeInOutCubic(x);
  if (curve === "speed_ramp") {
    // Fast burst in first 35%, silky cruise in middle, gentle settle at end
    return 0.55 * easeOutCubic(Math.min(1, x / 0.45)) + 0.45 * easeInOutCubic(x);
  }
  return snappyGlide(x);
}

/**
 * Dynamic Target-Tracking Follow Camera:
 * Tracks a moving character, rolling prop, or vehicle smoothly while evolving camera offset & FOV.
 */
export function camFollowTarget(opts: {
  /** Subject position at the current frame (e.g. from evalGroundedLocomotion or evalBallisticProp). */
  subjectNow: V3;
  /** Offset from subject at shot start [dx, dy, dz]. */
  offsetStart: V3;
  /** Offset from subject at shot end [dx, dy, dz]. */
  offsetEnd: V3;
  /** Optional look-at lift above subject Y (default 1.08 m for character chest/head). */
  lookLiftY?: number;
  /** Optional lead ahead of motion direction [lx, ly, lz]. */
  lookBias?: V3;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
  curve?: CinemaCurve;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = evalCurve(rawT, opts.curve ?? "snappy_glide");
  const off = lerp3(opts.offsetStart, opts.offsetEnd, t);
  const bias = opts.lookBias ?? [0, 0, 0];
  const liftY = opts.lookLiftY ?? 1.08;
  return {
    pos: [opts.subjectNow[0] + off[0], opts.subjectNow[1] + off[1], opts.subjectNow[2] + off[2]],
    target: [opts.subjectNow[0] + bias[0], opts.subjectNow[1] + liftY + bias[1], opts.subjectNow[2] + bias[2]],
    fov: lerp(opts.fovStart ?? 82, opts.fovEnd ?? (opts.fovStart ?? 82), t),
    roll: 0,
  };
}

/**
 * Vertical Crane / Jib Boom Swoop (Rise OR Plunge):
 * Moves camera cleanly up/down vertically (e.g. 0.9 m -> 9.5 m aerial reveal or 8.5 m -> 1.1 m dive!)
 * while simultaneously arcing azimuth, radius, and FOV — showcases unbroken 360° infinite worlds!
 */
export function camCraneBoom(opts: {
  pivot: V3;
  heightStart: number;
  heightEnd: number;
  radiusStart: number;
  radiusEnd: number;
  azStart: number;
  azEnd: number;
  targetStart?: V3;
  targetEnd?: V3;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
  curve?: CinemaCurve;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = evalCurve(rawT, opts.curve ?? "speed_ramp");
  const h = lerp(opts.heightStart, opts.heightEnd, t);
  const r = lerp(opts.radiusStart, opts.radiusEnd, t);
  const az = lerp(opts.azStart, opts.azEnd, t);
  const t0: V3 = opts.targetStart ?? [opts.pivot[0], opts.pivot[1] + 1.15, opts.pivot[2]];
  const t1: V3 = opts.targetEnd ?? t0;
  return {
    pos: [opts.pivot[0] + Math.sin(az) * r, opts.pivot[1] + h, opts.pivot[2] + Math.cos(az) * r],
    target: lerp3(t0, t1, t),
    fov: lerp(opts.fovStart ?? 82, opts.fovEnd ?? 88, t),
    roll: 0,
  };
}

/**
 * Smooth 360° / Wide Parallax Arc Orbit Sweep:
 * Orbits rapidly-yet-smoothly around a hero character, prop, or 3D cutaway while zooming & shifting height.
 */
export function camOrbitSweep(opts: {
  center: V3;
  azStart: number;
  azEnd: number;
  radiusStart: number;
  radiusEnd: number;
  heightStart: number;
  heightEnd: number;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
  curve?: CinemaCurve;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = evalCurve(rawT, opts.curve ?? "snappy_glide");
  const az = lerp(opts.azStart, opts.azEnd, t);
  const r = lerp(opts.radiusStart, opts.radiusEnd, t);
  const h = lerp(opts.heightStart, opts.heightEnd, t);
  return {
    pos: [opts.center[0] + Math.sin(az) * r, opts.center[1] + h, opts.center[2] + Math.cos(az) * r],
    target: [opts.center[0], opts.center[1], opts.center[2]],
    fov: lerp(opts.fovStart ?? 80, opts.fovEnd ?? 84, t),
    roll: 0,
  };
}

/**
 * Rapid Pro Zoom-In / Zoom-Out / Crash-Snap Punch:
 * Layer on top of ANY base CamFrame to add snappy @RicksClips3000 emphasis zoom synced to a word or impact!
 * - mode="zoom_in": snaps closer & narrows FOV, holds briefly, then eases smoothly back (or stays punched if holdForever).
 * - mode="zoom_out": rapid dramatic pullback reveal widening FOV!
 */
export function camZoomPunch(
  base: CamFrame,
  localF: number,
  hitF: number,
  opts: {
    mode?: "zoom_in" | "zoom_out";
    punchFrac?: number;
    fovDelta?: number;
    inFrames?: number;
    holdFrames?: number;
    outFrames?: number;
    holdForever?: boolean;
  } = {}
): CamFrame {
  const mode = opts.mode ?? "zoom_in";
  const pf = opts.punchFrac ?? 0.22;
  const fovDelta = opts.fovDelta ?? (mode === "zoom_in" ? -9.0 : 10.0);
  const fin = Math.max(1, opts.inFrames ?? 4);
  const hold = Math.max(0, opts.holdFrames ?? 3);
  const fout = Math.max(1, opts.outFrames ?? 9);

  let k = 0;
  if (localF >= hitF && localF < hitF + fin) {
    k = easeOutCubic((localF - hitF + 1) / fin);
  } else if (localF >= hitF + fin && (opts.holdForever || localF < hitF + fin + hold)) {
    k = 1;
  } else if (!opts.holdForever && localF >= hitF + fin + hold && localF < hitF + fin + hold + fout) {
    k = 1 - easeInOutCubic((localF - hitF - fin - hold) / fout);
  }
  if (k <= 0.001) return base;

  const dir = mode === "zoom_in" ? pf * k : -pf * k;
  return {
    ...base,
    pos: lerp3(base.pos, base.target, dir),
    fov: Math.max(46, Math.min(108, base.fov + fovDelta * k)),
  };
}

/**
 * Fast-Yet-Silky Multi-Axis Speed-Ramp Move:
 * Transitions rapidly across distance, height, and framing with crisp deceleration (zero mechanical linearity!).
 */
export function camSpeedRampMove(opts: {
  pos0: V3;
  pos1: V3;
  target0: V3;
  target1: V3;
  fov0: number;
  fov1: number;
  localF: number;
  durF: number;
  curve?: CinemaCurve;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = evalCurve(rawT, opts.curve ?? "speed_ramp");
  return {
    pos: lerp3(opts.pos0, opts.pos1, t),
    target: lerp3(opts.target0, opts.target1, t),
    fov: lerp(opts.fov0, opts.fov1, t),
    roll: 0,
  };
}

/**
 * Ultra-Low Worm's-Eye Ground Reveal:
 * Places lens near pavement/floor (`y = 0.22..0.68 m`) looking boldly upward past foreground action toward the sky.
 */
export function camWormEyeReveal(opts: {
  focus: V3;
  posStart: V3;
  posEnd: V3;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = snappyGlide(rawT);
  return {
    pos: lerp3(opts.posStart, opts.posEnd, t),
    target: [opts.focus[0], opts.focus[1] + lerp(0.1, 0.45, t), opts.focus[2]],
    fov: lerp(opts.fovStart ?? 90, opts.fovEnd ?? 84, t),
    roll: 0,
  };
}

/** Damped physical impact camera shake ONLY on real collisions/crashes (ZERO continuous jitter!). */
export function withImpactShake(
  cam: CamFrame,
  gf: number,
  hitF: number,
  opts: { durF?: number; ampM?: number; rollDeg?: number } = {}
): CamFrame {
  const durF = opts.durF ?? 12;
  const amp = opts.ampM ?? 0.095;
  const rollDeg = opts.rollDeg ?? 0.0;
  const dt = gf - hitF;
  if (dt < 0 || dt > durF) return cam;
  const env = Math.pow(1 - dt / durF, 1.65);
  return {
    ...cam,
    pos: [
      cam.pos[0] + Math.sin(dt * 3.1) * amp * env,
      cam.pos[1] + Math.cos(dt * 3.9) * amp * 0.78 * env,
      cam.pos[2],
    ],
    target: [
      cam.target[0] + Math.cos(dt * 3.4) * amp * 0.45 * env,
      cam.target[1] + Math.sin(dt * 2.7) * amp * 0.45 * env,
      cam.target[2],
    ],
    roll: (cam.roll ?? 0) + Math.sin(dt * 2.6) * rollDeg * env,
  };
}

/**
 * Studio v8.2 Low Rear Vehicle Chase / High Crane Pursuit Camera (tribute to @RicksClips3000 aD73kaL_PtY 0:23 / 0:47!):
 * Tracks a moving vehicle along its exact heading yaw while sliding closer or rising smoothly into an overhead chase!
 */
export function camChaseFollow(opts: {
  vehiclePos: V3;
  vehicleYaw: number;
  backStart?: number;
  backEnd?: number;
  heightStart?: number;
  heightEnd?: number;
  sideOffset?: number;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = snappyGlide(rawT);
  const back = lerp(opts.backStart ?? 5.6, opts.backEnd ?? 4.2, t);
  const h = lerp(opts.heightStart ?? 1.55, opts.heightEnd ?? 2.35, t);
  const side = opts.sideOffset ?? 0.55;
  const fx = Math.sin(opts.vehicleYaw);
  const fz = Math.cos(opts.vehicleYaw);
  const rx = fz;
  const rz = -fx;
  return {
    pos: [
      opts.vehiclePos[0] - fx * back + rx * side,
      opts.vehiclePos[1] + h,
      opts.vehiclePos[2] - fz * back + rz * side,
    ],
    target: [
      opts.vehiclePos[0] + fx * 1.6,
      opts.vehiclePos[1] + 0.95,
      opts.vehiclePos[2] + fz * 1.6,
    ],
    fov: lerp(opts.fovStart ?? 84, opts.fovEnd ?? 78, t),
    roll: 0,
  };
}

/**
 * Studio v8.2 Authentic First-Person POV Camera (tribute to @RicksClips3000 0m6G8pDtzNs 0:24 phone POV / button press!):
 * Places lens at character eye height looking cleanly at a held object/button/screen with slight subtle breathing sway.
 */
export function camFirstPersonPOV(opts: {
  eyePos: V3;
  focusStart: V3;
  focusEnd?: V3;
  localF: number;
  durF: number;
  fovStart?: number;
  fovEnd?: number;
}): CamFrame {
  const rawT = opts.durF > 1 ? opts.localF / (opts.durF - 1) : 1;
  const t = snappyGlide(rawT);
  const tgt = lerp3(opts.focusStart, opts.focusEnd ?? opts.focusStart, t);
  return {
    pos: [opts.eyePos[0], opts.eyePos[1] + Math.sin(opts.localF * 0.14) * 0.015, opts.eyePos[2]],
    target: tgt,
    fov: lerp(opts.fovStart ?? 72, opts.fovEnd ?? 66, t),
    roll: 0,
  };
}

/**
 * Studio v8.2 Smooth Controlled Dutch Horizon Tilt (tribute to @RicksClips3000 storm/tension framing Mz72MuPgnGY 0:32!):
 * Adds dramatic Dutch roll (clamped safely <= 8°, well within ROLL <= 18° checker limit!).
 */
export function camDutchTilt(base: CamFrame, degStart: number, degEnd: number, localF: number, durF: number): CamFrame {
  const rawT = durF > 1 ? localF / (durF - 1) : 1;
  const t = easeInOutCubic(rawT);
  const r = Math.max(-8, Math.min(8, lerp(degStart, degEnd, t)));
  return { ...base, roll: (base.roll ?? 0) + r };
}

/**
 * Studio v8.3 Seamless Infinite-Loop Return Camera:
 * Smoothly converges the final shot's position, target, FOV & roll onto `f0Cam` (Shot 1 frame 0)
 * so the last frame transitions seamlessly back into `f0` for maximum Shorts rewatch retention!
 */
export function camLoopReturn(fromCam: CamFrame, f0Cam: CamFrame, localF: number, durF: number): CamFrame {
  const rawT = durF > 1 ? localF / (durF - 1) : 1;
  const t = easeInOutCubic(rawT);
  return {
    pos: lerp3(fromCam.pos, f0Cam.pos, t),
    target: lerp3(fromCam.target, f0Cam.target, t),
    fov: lerp(fromCam.fov, f0Cam.fov, t),
    roll: lerp(fromCam.roll ?? 0, f0Cam.roll ?? 0, t),
  };
}

/**
 * Studio v8.4 SegmentZero (0:01) & @RicksClips3000 (0:05) Opening Whip-Zoom Intro Camera:
 * Swoops from an energetic wide distance right into `destCam` over the first `introF` frames (default 10f = 0.33s)
 * with cubic ease-out snap so frame 0..10 grabs viewer attention instantly!
 */
export function camWhipZoomIntro(
  startFarPos: V3,
  destCam: CamFrame,
  localF: number,
  introF = 10
): CamFrame {
  if (localF >= introF || introF <= 1) return destCam;
  const u = Math.max(0, Math.min(1, localF / (introF - 1)));
  // Cubic ease-out whip snap: ultra-fast start, crisp deceleration settle!
  const t = 1 - Math.pow(1 - u, 3);
  return {
    pos: lerp3(startFarPos, destCam.pos, t),
    target: destCam.target,
    fov: lerp(Math.min(108, destCam.fov + 14), destCam.fov, t),
    roll: lerp(destCam.roll ?? 0, destCam.roll ?? 0, t),
  };
}

export interface ContinuousCamKeyframe {
  f: number;
  pos: V3;
  target: V3;
  fov: number;
  roll?: number;
  /** Optional explicit focus distance override (defaults to distance(pos, target)). */
  focusDist?: number;
}

/**
 * Studio v8.8 @SegmentZero Signature "One Continuous Camera & Focus Pulls":
 * Smoothly glides through ordered keyframes via Catmull-Rom cubic interpolation with ease-in-out
 * speed curves, automatic rack-focus distance, and instantaneous camera velocity for Directional Motion Blur!
 */
export function camContinuousSpline(
  keyframes: ContinuousCamKeyframe[],
  globalF: number
): CamFrame & { focusDist: number; speedMps: number } {
  const kf = [...keyframes].sort((a, b) => a.f - b.f);
  if (kf.length === 0) {
    return { pos: [0, 2, 5], target: [0, 1, 0], fov: 80, roll: 0, focusDist: 5, speedMps: 0 };
  }
  const sampleAt = (frame: number): { pos: V3; target: V3; fov: number; roll: number; focusDist: number } => {
    if (frame <= kf[0].f) {
      const a = kf[0];
      const d = a.focusDist ?? Math.hypot(a.pos[0] - a.target[0], a.pos[1] - a.target[1], a.pos[2] - a.target[2]);
      return { pos: a.pos, target: a.target, fov: a.fov, roll: a.roll ?? 0, focusDist: d };
    }
    const last = kf[kf.length - 1];
    if (frame >= last.f) {
      const d = last.focusDist ?? Math.hypot(last.pos[0] - last.target[0], last.pos[1] - last.target[1], last.pos[2] - last.target[2]);
      return { pos: last.pos, target: last.target, fov: last.fov, roll: last.roll ?? 0, focusDist: d };
    }
    let idx = 0;
    for (let i = 0; i < kf.length - 1; i++) {
      if (frame >= kf[i].f && frame <= kf[i + 1].f) {
        idx = i;
        break;
      }
    }
    const p0 = kf[Math.max(0, idx - 1)];
    const p1 = kf[idx];
    const p2 = kf[idx + 1];
    const p3 = kf[Math.min(kf.length - 1, idx + 2)];
    const rawU = (frame - p1.f) / Math.max(1, p2.f - p1.f);
    // Silky cinematic blend between cubic ease-in-out and linear momentum (never stalls dead!)
    const u = 0.65 * easeInOutCubic(rawU) + 0.35 * rawU;
    const cr = (v0: number, v1: number, v2: number, v3: number, t: number) => {
      const t2 = t * t;
      const t3 = t2 * t;
      return 0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
    };
    const pos: V3 = [
      cr(p0.pos[0], p1.pos[0], p2.pos[0], p3.pos[0], u),
      cr(p0.pos[1], p1.pos[1], p2.pos[1], p3.pos[1], u),
      cr(p0.pos[2], p1.pos[2], p2.pos[2], p3.pos[2], u),
    ];
    const target: V3 = [
      cr(p0.target[0], p1.target[0], p2.target[0], p3.target[0], u),
      cr(p0.target[1], p1.target[1], p2.target[1], p3.target[1], u),
      cr(p0.target[2], p1.target[2], p2.target[2], p3.target[2], u),
    ];
    const fov = lerp(p1.fov, p2.fov, u);
    const roll = lerp(p1.roll ?? 0, p2.roll ?? 0, u);
    const autoDist = Math.hypot(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]);
    const focusDist =
      p1.focusDist !== undefined && p2.focusDist !== undefined
        ? lerp(p1.focusDist, p2.focusDist, u)
        : autoDist;
    return { pos, target, fov, roll, focusDist };
  };

  const now = sampleAt(globalF);
  const prev = sampleAt(Math.max(kf[0].f, globalF - 1));
  const stepDist = Math.hypot(now.pos[0] - prev.pos[0], now.pos[1] - prev.pos[1], now.pos[2] - prev.pos[2]);
  return { ...now, speedMps: stepDist * 30 };
}

export interface BlockingCheckBeat {
  label: string;
  frame: number;
  cam: CamFrame;
  /** Required visible subjects (must project cleanly inside screen NDC [-0.88..+0.88] and in front of camera!). */
  requiredSubjects: { id: string; pos: V3; keepAboveCaptions?: boolean }[];
  /** Optional blocking obstacles (AABB) that must NOT lie directly on the ray from cam -> first required subject. */
  blockingObstacles?: { id: string; min: V3; max: V3 }[];
}

export interface BlockingAuditResult {
  pass: boolean;
  checked: number;
  violations: string[];
}

/**
 * Studio v8.9 Automatic Screen-Space Blocking & Subject-Visibility Gate (`auditCameraBlocking`):
 * Projects every required hero/rival subject & obstacle ray into exact 9:16/16:9 camera NDC BEFORE rendering!
 * Catches off-screen overtake rivals, foreground gantries/boards blocking hero faces, and focal points hidden under captions.
 */
export function auditCameraBlocking(
  beats: BlockingCheckBeat[],
  width = 1080,
  height = 1920
): BlockingAuditResult {
  const violations: string[] = [];
  const aspect = width / Math.max(1, height);
  const cam = new THREE.PerspectiveCamera(75, aspect, 0.15, 560);
  const p = new THREE.Vector3();
  const cPos = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const hitPt = new THREE.Vector3();
  const ray = new THREE.Ray();
  const box = new THREE.Box3();

  for (const beat of beats) {
    cam.fov = beat.cam.fov;
    cam.position.set(...beat.cam.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...beat.cam.target);
    if (beat.cam.roll) cam.rotateZ((beat.cam.roll * Math.PI) / 180);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    cPos.copy(cam.position);

    for (const subj of beat.requiredSubjects) {
      p.set(...subj.pos);
      const distToSubj = cPos.distanceTo(p);
      p.project(cam);
      const xPct = (p.x * 0.5 + 0.5) * 100;
      const yPct = (-p.y * 0.5 + 0.5) * 100;
      if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 0.9 || Math.abs(p.y) > 0.9) {
        violations.push(
          `OFFSCREEN_SUBJECT [${beat.label} f${beat.frame}]: '${subj.id}' projected at (${xPct.toFixed(0)}%, ${yPct.toFixed(0)}%, z=${p.z.toFixed(2)}) outside frame!`
        );
      } else if (subj.keepAboveCaptions && yPct >= 66.0 && yPct <= 77.0) {
        violations.push(
          `CAPTION_ZONE_OVERLAP [${beat.label} f${beat.frame}]: '${subj.id}' sits at Y=${yPct.toFixed(1)}% directly behind caption band (66-77%)!`
        );
      }

      if (beat.blockingObstacles?.length) {
        rayDir.set(...subj.pos).sub(cPos).normalize();
        ray.set(cPos, rayDir);
        for (const obs of beat.blockingObstacles) {
          box.set(new THREE.Vector3(...obs.min), new THREE.Vector3(...obs.max));
          if (ray.intersectBox(box, hitPt)) {
            const hitDist = cPos.distanceTo(hitPt);
            if (hitDist > 0.25 && hitDist < distToSubj - 0.35) {
              violations.push(
                `OBSTACLE_OCCLUSION [${beat.label} f${beat.frame}]: '${obs.id}' blocks camera ray to '${subj.id}' at ${hitDist.toFixed(2)}m (subject at ${distToSubj.toFixed(2)}m)!`
              );
            }
          }
        }
      }
    }
  }
  return { pass: violations.length === 0, checked: beats.length, violations };
}
