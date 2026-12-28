// Multi-shot camera choreographer, continuous travel primitives, and word-synced timeline utilities.
// Matches RicksClips3000 camera telemetry (P023-P043, P051, P121):
// - Frame almost never static (continuous gentle drift/push/pull/pan)
// - Moves ease in/out smoothly (P035)
// - Pull-outs faster/shorter than push-ins (P051)
// - 6-frame linear cross-dissolve default (or hard cut), with both shots moving during the blend
import * as THREE from "three";
import type { CamFrame } from "../checkers/camera_check";
import type { TimedWord } from "./captions";

export type V3 = [number, number, number];
export type TransitionKind = "cut" | "dissolve";

export interface ShotSpec<S extends string = string> {
  id: string;
  f0: number;
  f1: number;
  scene: S;
  transitionIn?: TransitionKind;
  dissolveFrames?: number; // default 6 frames (P038)
  cam: (localF: number, durF: number, globalF: number) => CamFrame;
}

export interface ActiveShotState<S extends string = string> {
  primary: ShotSpec<S>;
  outgoing: ShotSpec<S> | null;
  blend: number; // 1 = full primary, 0..1 = linear dissolve progress from outgoing -> primary
}

export const easeInOut = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

export const easeOutCubic = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
};

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const lerp3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Continuous eased dolly/pan/crane between two camera states. Never locked flat. */
export function camMove(
  from: { pos: V3; target: V3; fov?: number; roll?: number },
  to: { pos: V3; target: V3; fov?: number; roll?: number },
  localF: number,
  durF: number,
  ease: (t: number) => number = easeInOut
): CamFrame {
  const t = ease(durF > 1 ? localF / (durF - 1) : 1);
  return {
    pos: lerp3(from.pos, to.pos, t),
    target: lerp3(from.target, to.target, t),
    fov: lerp(from.fov ?? 87.7, to.fov ?? from.fov ?? 87.7, t),
    roll: lerp(from.roll ?? 0, to.roll ?? from.roll ?? 0, t),
  };
}

/** Smooth push-in toward target along view ray with gentle horizontal drift & optional smooth roll. */
export function camPushIn(
  pos: V3,
  target: V3,
  localF: number,
  durF: number,
  opts: {
    pushFrac?: number;
    driftX?: number;
    driftY?: number;
    fov?: number;
    fovEnd?: number;
    roll?: number;
    rollStart?: number;
    rollEnd?: number;
  } = {}
): CamFrame {
  const raw = durF > 1 ? Math.max(0, Math.min(1, localF / (durF - 1))) : 1;
  const t = 0.62 * easeOutCubic(raw) + 0.38 * raw;
  const pf = opts.pushFrac ?? 0.22;
  const endPos: V3 = [
    lerp(pos[0], target[0], pf) + (opts.driftX ?? 0),
    lerp(pos[1], target[1], pf * 0.45) + (opts.driftY ?? 0),
    lerp(pos[2], target[2], pf),
  ];
  const r0 = opts.rollStart ?? opts.roll ?? 0;
  const r1 = opts.rollEnd ?? opts.roll ?? r0;
  return {
    pos: lerp3(pos, endPos, t),
    target: lerp3(target, [target[0] + (opts.driftX ?? 0) * 0.25, target[1], target[2]], t),
    fov: lerp(opts.fov ?? 84, opts.fovEnd ?? opts.fov ?? 84, t),
    roll: lerp(r0, r1, t),
  };
}

/** Quick, punchy pull-out reveal (P051: pull-outs are brisker than push-ins). */
export function camPullOut(
  nearPos: V3,
  farPos: V3,
  nearTarget: V3,
  farTarget: V3,
  localF: number,
  durF: number,
  opts: { fovStart?: number; fovEnd?: number; rollStart?: number; rollEnd?: number } = {}
): CamFrame {
  const raw = durF > 1 ? Math.max(0, Math.min(1, localF / (durF - 1))) : 1;
  const t = 0.65 * easeOutCubic(raw) + 0.35 * raw;
  return {
    pos: lerp3(nearPos, farPos, t),
    target: lerp3(nearTarget, farTarget, t),
    fov: lerp(opts.fovStart ?? 82, opts.fovEnd ?? 89, t),
    roll: lerp(opts.rollStart ?? 0, opts.rollEnd ?? 0, t),
  };
}

/** Orbital pan around a focal point, great for cutaways, mechanisms, and group beats. */
export function camOrbit(
  center: V3,
  radius: number,
  height: number,
  azStart: number,
  azEnd: number,
  localF: number,
  durF: number,
  opts: { radiusEnd?: number; heightEnd?: number; fov?: number; fovEnd?: number; rollStart?: number; rollEnd?: number } = {}
): CamFrame {
  const t = easeInOut(durF > 1 ? localF / (durF - 1) : 1);
  const az = lerp(azStart, azEnd, t);
  const r = lerp(radius, opts.radiusEnd ?? radius, t);
  const h = lerp(height, opts.heightEnd ?? height, t);
  return {
    pos: [center[0] + Math.sin(az) * r, center[1] + h, center[2] + Math.cos(az) * r],
    target: center,
    fov: lerp(opts.fov ?? 85, opts.fovEnd ?? opts.fov ?? 85, t),
    roll: lerp(opts.rollStart ?? 0, opts.rollEnd ?? 0, t),
  };
}

/** Energetic cartoon punch-zoom: drifts before `snapF`, whips cleanly into `to` over `snapDur` (>= 8f), and keeps drifting. */
export function camSnapZoom(
  from: { pos: V3; target: V3; fov?: number; roll?: number },
  to: { pos: V3; target: V3; fov?: number; roll?: number },
  localF: number,
  durF: number,
  snapF: number,
  snapDur = 10
): CamFrame {
  const sd = Math.max(8, snapDur);
  const f0 = Math.max(1, snapF);
  const fovFrom = from.fov ?? 84;
  const fovTo = to.fov ?? 76;
  const rFrom = from.roll ?? 0;
  const rTo = to.roll ?? 0;

  // Subtle drift endpoint before snap & after snap so velocity never stalls at 0 px/f
  const preEndPos: V3 = lerp3(from.pos, to.pos, 0.14);
  const postEndPos: V3 = [
    to.pos[0] + (to.pos[0] - from.pos[0]) * 0.08,
    to.pos[1] + (to.pos[1] - from.pos[1]) * 0.08,
    to.pos[2] + (to.pos[2] - from.pos[2]) * 0.08,
  ];

  if (localF < f0) {
    const k = localF / f0;
    return {
      pos: lerp3(from.pos, preEndPos, k),
      target: lerp3(from.target, to.target, k * 0.12),
      fov: lerp(fovFrom, lerp(fovFrom, fovTo, 0.1), k),
      roll: lerp(rFrom, rTo, k * 0.1),
    };
  }
  if (localF <= f0 + sd) {
    const k = easeOutCubic((localF - f0) / sd);
    return {
      pos: lerp3(preEndPos, to.pos, k),
      target: lerp3(lerp3(from.target, to.target, 0.12), to.target, k),
      fov: lerp(lerp(fovFrom, fovTo, 0.1), fovTo, k),
      roll: lerp(lerp(rFrom, rTo, 0.1), rTo, k),
    };
  }
  const rem = Math.max(1, durF - (f0 + sd));
  const k = Math.min(1, (localF - (f0 + sd)) / rem);
  return {
    pos: lerp3(to.pos, postEndPos, k),
    target: to.target,
    fov: lerp(fovTo, fovTo - 2.2, k),
    roll: lerp(rTo, rTo * 0.75, k),
  };
}

/** Add lively handheld cartoon energy (organic sway + subtle tilt) so no shot ever feels robotic or frozen. */
export function withCartoonMotion(
  cam: CamFrame,
  globalF: number,
  opts: { amp?: number; rollAmp?: number; seed?: number } = {}
): CamFrame {
  const amp = opts.amp ?? 0.028;
  const rollAmp = opts.rollAmp ?? 0.85;
  const seed = opts.seed ?? 1;
  const t = globalF * 0.085 + seed * 1.9;
  const dx = Math.sin(t * 1.1) * amp;
  const dy = Math.sin(t * 1.7 + 0.8) * amp * 0.75;
  const dRoll = Math.sin(t * 0.9 + 1.4) * rollAmp;
  return {
    ...cam,
    pos: [cam.pos[0] + dx, cam.pos[1] + dy, cam.pos[2]],
    target: [cam.target[0] + dx * 0.35, cam.target[1] + dy * 0.35, cam.target[2]],
    roll: (cam.roll ?? 0) + dRoll,
  };
}

/** Drone fly-through along smooth Catmull-Rom splines over control points. */
export function camDroneFly(
  posPoints: V3[],
  targetPoints: V3[],
  u: number,
  fov0 = 42,
  fov1 = 42,
  roll0 = 0,
  roll1 = 0
): CamFrame {
  const clampU = Math.max(0, Math.min(1, u));
  const t = clampU * clampU * (3 - 2 * clampU);
  const pCurve = new THREE.CatmullRomCurve3(posPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const tCurve = new THREE.CatmullRomCurve3(targetPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const pv = pCurve.getPoint(t);
  const tv = tCurve.getPoint(t);
  return {
    pos: [pv.x, pv.y, pv.z],
    target: [tv.x, tv.y, tv.z],
    fov: fov0 + (fov1 - fov0) * t,
    roll: roll0 + (roll1 - roll0) * t,
  };
}

/** Sweeping vertical crane rise / drop over a focal point with subtle push/pull. */
export function camCraneRise(
  target: V3,
  radius: number,
  azDeg: number,
  y0: number,
  y1: number,
  u: number,
  fov = 38,
  roll = 0
): CamFrame {
  const clampU = Math.max(0, Math.min(1, u));
  const t = clampU * clampU * (3 - 2 * clampU);
  const rad = (azDeg * Math.PI) / 180;
  const y = y0 + (y1 - y0) * t;
  return {
    pos: [target[0] + Math.sin(rad) * radius, y, target[2] + Math.cos(rad) * radius],
    target,
    fov,
    roll,
  };
}

/** Add subtle single-axis impact shake only on physical collisions/explosions (never on emotions). */
export function withImpactShake(cam: CamFrame, localF: number, hitF: number, amp = 0.08, frames = 8): CamFrame {
  const df = localF - hitF;
  if (df < 0 || df >= frames) return cam;
  const decay = (1 - df / frames) * amp * Math.sin(df * 2.5);
  return {
    ...cam,
    pos: [cam.pos[0], cam.pos[1] + decay, cam.pos[2]],
    target: [cam.target[0], cam.target[1] + decay * 0.6, cam.target[2]],
  };
}

/** Resolve active shot and optional outgoing dissolve shot at frame F. */
export function evalActiveShots<S extends string>(shots: ShotSpec<S>[], F: number): ActiveShotState<S> {
  let idx = shots.findIndex((s) => F >= s.f0 && F < s.f1);
  if (idx < 0) idx = F < shots[0].f0 ? 0 : shots.length - 1;
  const primary = shots[idx];

  if (idx > 0 && (primary.transitionIn ?? "dissolve") === "dissolve") {
    const df = primary.dissolveFrames ?? 6;
    const elapsed = F - primary.f0;
    if (elapsed >= 0 && elapsed < df) {
      return {
        primary,
        outgoing: shots[idx - 1],
        blend: (elapsed + 0.5) / df, // linear source-time ramp (P043)
      };
    }
  }
  return { primary, outgoing: null, blend: 1 };
}

/** Extract hard-cut frames for checkers/camera_check.ts (dissolve joins are smooth or declared cuts). */
export function declaredCuts<S extends string>(shots: ShotSpec<S>[]): number[] {
  const cuts: number[] = [];
  for (let i = 1; i < shots.length; i++) {
    cuts.push(shots[i].f0);
  }
  return cuts;
}

/** Camera path evaluator for checkers/camera_check.ts. */
export function evalDirectorCam<S extends string>(shots: ShotSpec<S>[], F: number): CamFrame {
  const st = evalActiveShots(shots, F);
  const s = st.primary;
  return s.cam(F - s.f0, Math.max(1, s.f1 - s.f0), F);
}

/** Lookup frame index of the Nth occurrence (0-based) of a word/substring in words.json. */
export function findWordFrame(words: TimedWord[], needle: string, occurrence = 0, fps = 30): number {
  const q = needle.toLowerCase().trim();
  let seen = 0;
  for (const w of words) {
    if (w.w.toLowerCase().includes(q)) {
      if (seen === occurrence) return Math.round(w.a * fps);
      seen++;
    }
  }
  return 0;
}

export {
  withSimplexHandheld,
  withSmoothGimbal,
  camAutoFrameSubjectAndProp,
  formatFov,
  camLowHero,
  camHighOverview,
  camWhipPan,
  camMacroInsert,
  camOverShoulder,
  camZoomHit,
  camTopDownReveal,
  camReactionHold,
  camThroughFrame,
  camMatchCut,
} from "../src/kit/camera/DynamicCamera";
