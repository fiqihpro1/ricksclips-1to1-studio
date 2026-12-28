// Step 5: Silky Steadicam/Gimbal drift & Portrait Auto-Framing Camera Helpers (tuned for @RicksClips3000).
// ZERO erratic handheld jitter: smooth single-octave breathing + snappy ease-out-cubic glides + locked horizons.
import type { CamFrame } from "../../../checkers/camera_check";
import type { V3 } from "../../../kit/director";
import { simplex1D } from "../noise";

/**
 * Silky-smooth low-frequency gimbal breathing (replaces jittery 2-octave handheld wobble).
 * Keeps frames alive without visible vibration — matches @RicksClips3000's clean, fast, locked-on camera.
 * Pass explicit higher `amp`/`rollAmp`/`freq` only when intentional chaos/shaky-cam is desired.
 */
export function withSimplexHandheld(
  cam: CamFrame,
  globalF: number,
  opts: { amp?: number; rollAmp?: number; freq?: number; seed?: number } = {}
): CamFrame {
  const amp = opts.amp ?? 0.008;
  const rollAmp = opts.rollAmp ?? 0.0;
  const freq = opts.freq ?? 0.022;
  const seed = opts.seed ?? 29;

  if (amp <= 0 && rollAmp <= 0) return cam;

  const t = globalF * freq;
  const dx = simplex1D(t, seed) * amp;
  const dy = simplex1D(t * 0.87 + 7.4, seed + 13) * amp * 0.65;
  const dz = simplex1D(t * 0.72 + 3.2, seed + 21) * amp * 0.3;
  const dRoll = rollAmp > 0 ? simplex1D(t * 0.65 + 11.7, seed + 37) * rollAmp : 0;

  return {
    ...cam,
    pos: [cam.pos[0] + dx, cam.pos[1] + dy, cam.pos[2] + dz],
    target: [cam.target[0] + dx * 0.15, cam.target[1] + dy * 0.15, cam.target[2]],
    roll: (cam.roll ?? 0) + dRoll,
  };
}

/** Semantic alias for silky Steadicam gimbal drift (same zero-jitter math). */
export const withSmoothGimbal = withSimplexHandheld;

/**
 * Compute vertical 9:16 framing ensuring BOTH the character (head-to-toe) AND held weapon/tool tip
 * stay comfortably inside the 1080x1920 viewport without cropping.
 */
export function camAutoFrameSubjectAndProp(opts: {
  charPos: V3;
  charHeight?: number;
  propTipPos?: V3;
  yawRad: number;
  fov?: number;
  padFactor?: number;
  aspect?: number;
  pitchLift?: number;
}): { pos: V3; target: V3; fov: number } {
  const charH = opts.charHeight ?? 1.95;
  const aspect = opts.aspect ?? 1080 / 1920;
  const fov = opts.fov ?? 52;
  const pad = opts.padFactor ?? 1.38;

  const minX = Math.min(opts.charPos[0] - 0.55, opts.propTipPos ? opts.propTipPos[0] - 0.25 : opts.charPos[0] - 0.55);
  const maxX = Math.max(opts.charPos[0] + 0.55, opts.propTipPos ? opts.propTipPos[0] + 0.25 : opts.charPos[0] + 0.55);
  const minY = Math.min(opts.charPos[1], opts.propTipPos ? opts.propTipPos[1] : opts.charPos[1]);
  const maxY = Math.max(opts.charPos[1] + charH, opts.propTipPos ? opts.propTipPos[1] + 0.25 : opts.charPos[1] + charH);
  const minZ = Math.min(opts.charPos[2] - 0.55, opts.propTipPos ? opts.propTipPos[2] - 0.25 : opts.charPos[2] - 0.55);
  const maxZ = Math.max(opts.charPos[2] + 0.55, opts.propTipPos ? opts.propTipPos[2] + 0.25 : opts.charPos[2] + 0.55);

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.52;
  const cz = (minZ + maxZ) * 0.5;
  const spanY = Math.max(1.2, maxY - minY);
  const spanH = Math.max(1.1, Math.hypot(maxX - minX, maxZ - minZ));

  const vHalfTan = Math.tan((fov * Math.PI) / 360);
  const hHalfTan = vHalfTan * aspect;
  const distV = (spanY * 0.5 * pad) / Math.max(0.1, vHalfTan);
  const distH = (spanH * 0.5 * pad) / Math.max(0.1, hHalfTan);
  const dist = Math.max(3.4, distV, distH);

  return {
    pos: [
      cx + Math.sin(opts.yawRad) * dist,
      cy + (opts.pitchLift ?? 0.42),
      cz + Math.cos(opts.yawRad) * dist,
    ],
    target: [cx, cy, cz],
    fov,
  };
}

const _easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const _easeInOut = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
/** @RicksClips3000 signature snappy-yet-silky gimbal curve: enters briskly on f0, glides smoothly with zero dead stall. */
const _snappyGlide = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return 0.68 * _easeOutCubic(x) + 0.32 * x;
};
const _lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const _lerp3 = (a: V3, b: V3, t: number): V3 => [_lerp(a[0], b[0], t), _lerp(a[1], b[1], t), _lerp(a[2], b[2], t)];

/** Convert a 9:16 @RicksClips3000 vertical FOV (74–105°) to a natural rectilinear 16:9 Long FOV (~52–68°). */
export function formatFov(portraitFov: number, width = 1080, height = 1920): number {
  if (width <= height) return portraitFov;
  const aspectP = 9 / 16;
  const aspectL = width / Math.max(1, height);
  const hFov = 2 * Math.atan(Math.tan((portraitFov * Math.PI) / 360) * aspectP);
  const scaledHFov = Math.min(Math.PI * 0.56, hFov * 1.48); // lush wide cinematic landscape without fisheye bend
  const vFov = (2 * Math.atan(Math.tan(scaledHFov * 0.5) / aspectL) * 180) / Math.PI;
  return Math.max(46, Math.min(72, Number(vFov.toFixed(1))));
}

/** Dramatic 10–30° low-angle hero framing (camera at 0.35–0.5× character height, looking slightly upward). */
export function camLowHero(
  subject: V3,
  dist: number,
  azStart: number,
  azEnd: number,
  localF: number,
  durF: number,
  opts: { floorY?: number; eyeRise?: number; fov?: number; rollStart?: number; rollEnd?: number } = {}
): CamFrame {
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  const az = _lerp(azStart, azEnd, t);
  const floorY = opts.floorY ?? 0;
  const camY = floorY + _lerp(0.48, 0.72, t);
  return {
    pos: [subject[0] + Math.sin(az) * dist, camY, subject[2] + Math.cos(az) * dist],
    target: [subject[0], subject[1] + (opts.eyeRise ?? 0.32), subject[2]],
    fov: opts.fov ?? 82,
    roll: _lerp(opts.rollStart ?? 0, opts.rollEnd ?? 0, t),
  };
}

/** Sweeping high-angle establishing crane (15–30° down) showcasing the vast 360° world horizon. */
export function camHighOverview(
  center: V3,
  radius: number,
  heightStart: number,
  heightEnd: number,
  azStart: number,
  azEnd: number,
  localF: number,
  durF: number,
  opts: { fovStart?: number; fovEnd?: number } = {}
): CamFrame {
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  const az = _lerp(azStart, azEnd, t);
  const r = _lerp(radius * 0.9, radius * 1.12, t);
  const h = _lerp(heightStart, heightEnd, t);
  return {
    pos: [center[0] + Math.sin(az) * r, center[1] + h, center[2] + Math.cos(az) * r],
    target: [center[0], center[1] + 1.35, center[2] - 1.8],
    fov: _lerp(opts.fovStart ?? 78, opts.fovEnd ?? 86, t),
    roll: 0,
  };
}

/** Fast 4–12f sharp whip pan inside the same location (camera_and_cuts.md §2). */
export function camWhipPan(
  pos: V3,
  fromTarget: V3,
  toTarget: V3,
  localF: number,
  whipFrames = 8,
  opts: { fov?: number; rollPeak?: number } = {}
): CamFrame {
  const t = _easeOutCubic(localF / Math.max(1, whipFrames));
  const peak = Math.sin(Math.min(1, localF / Math.max(1, whipFrames)) * Math.PI) * (opts.rollPeak ?? 2.2);
  const drift = localF > whipFrames ? (localF - whipFrames) * 0.008 : 0;
  return {
    pos: [pos[0] + drift, pos[1], pos[2] - drift * 0.8],
    target: _lerp3(fromTarget, toTarget, t),
    fov: opts.fov ?? 82,
    roll: peak,
  };
}

/** Tight rectilinear fisheye-energy macro insert on a hero prop or face (fov 92–104° per camera_and_cuts.md §1). */
export function camMacroInsert(
  focus: V3,
  offsetStart: V3,
  offsetEnd: V3,
  localF: number,
  durF: number,
  fov = 96
): CamFrame {
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  const off = _lerp3(offsetStart, offsetEnd, t);
  return {
    pos: [focus[0] + off[0], focus[1] + off[1], focus[2] + off[2]],
    target: focus,
    fov,
    roll: 0,
  };
}

/** Classic conversational Over-the-Shoulder (OTS) reverse shot framing speaker B past character A. */
export function camOverShoulder(
  shoulderOwnerPos: V3,
  speakerTargetPos: V3,
  localF: number,
  durF: number,
  opts: { side?: 1 | -1; backDist?: number; fov?: number } = {}
): CamFrame {
  const side = opts.side ?? -1;
  const dx = speakerTargetPos[0] - shoulderOwnerPos[0];
  const dz = speakerTargetPos[2] - shoulderOwnerPos[2];
  const len = Math.max(0.2, Math.hypot(dx, dz));
  const ux = dx / len;
  const uz = dz / len;
  const rx = -uz;
  const rz = ux;
  const back = opts.backDist ?? 1.55;
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  const p0: V3 = [
    shoulderOwnerPos[0] - ux * back + rx * side * 0.72,
    shoulderOwnerPos[1] + 1.48,
    shoulderOwnerPos[2] - uz * back + rz * side * 0.72,
  ];
  const p1: V3 = [
    p0[0] + ux * 0.62,
    p0[1] - 0.1,
    p0[2] + uz * 0.62,
  ];
  return {
    pos: _lerp3(p0, p1, t),
    target: [speakerTargetPos[0], speakerTargetPos[1] + 1.18, speakerTargetPos[2]],
    fov: opts.fov ?? 76,
    roll: 0,
  };
}

/** Rapid +14–26% impact punch-zoom within 3–5 frames of a word or contact hit! */
export function camZoomHit(
  base: CamFrame,
  localF: number,
  hitF: number,
  opts: { punchFrac?: number; inFrames?: number; outFrames?: number } = {}
): CamFrame {
  const pf = opts.punchFrac ?? 0.2;
  const fin = Math.max(1, opts.inFrames ?? 3);
  const fout = Math.max(1, opts.outFrames ?? 7);
  let k = 0;
  if (localF >= hitF && localF < hitF + fin) {
    k = _easeOutCubic((localF - hitF + 1) / fin);
  } else if (localF >= hitF + fin && localF < hitF + fin + fout) {
    k = 1 - _easeInOut((localF - hitF - fin) / fout);
  }
  if (k <= 0.001) return base;
  return {
    ...base,
    pos: _lerp3(base.pos, base.target, pf * k),
    fov: base.fov - 5.5 * k,
  };
}

/** Overhead cutaway / cross-section reveal for physics mechanisms ("You see..."). */
export function camTopDownReveal(
  center: V3,
  heightStart: number,
  heightEnd: number,
  localF: number,
  durF: number,
  fov = 76
): CamFrame {
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  return {
    pos: [center[0] + _lerp(-0.4, 0.4, t), center[1] + _lerp(heightStart, heightEnd, t), center[2] + _lerp(2.4, 1.35, t)],
    target: center,
    fov,
    roll: 0,
  };
}

/** Deadpan reaction hold (camera_and_cuts.md §2: 12-31 f locked camera while the character swaps faces every <= 8 f). */
export function camReactionHold(pos: V3, target: V3, fov = 80, roll = 0): CamFrame {
  return { pos: [...pos], target: [...target], fov, roll };
}

/** Shot peeking through foreground bars, window, doorway or magnifier (camera_and_cuts.md §1 & §4). */
export function camThroughFrame(
  frameCenter: V3,
  nearOffset: V3,
  farOffset: V3,
  target: V3,
  localF: number,
  durF: number,
  fov = 78
): CamFrame {
  const t = _snappyGlide(durF > 1 ? localF / (durF - 1) : 1);
  const off = _lerp3(nearOffset, farOffset, t);
  return {
    pos: [frameCenter[0] + off[0], frameCenter[1] + off[1], frameCenter[2] + off[2]],
    target,
    fov,
    roll: 0,
  };
}

/** Shape-aligned camera bridge for 6 f match-cut cross-fades (camera_and_cuts.md §4). */
export function camMatchCut(
  fromCenter: V3,
  toCenter: V3,
  dist: number,
  localF: number,
  durF: number,
  fov = 82
): CamFrame {
  const t = _easeInOut(durF > 1 ? localF / (durF - 1) : 1);
  const c = _lerp3(fromCenter, toCenter, t);
  return {
    pos: [c[0], c[1] + 0.35, c[2] + dist],
    target: c,
    fov,
    roll: 0,
  };
}
