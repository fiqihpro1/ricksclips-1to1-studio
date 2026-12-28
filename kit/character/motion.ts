// character · motion: walking with planted feet, blinks and face changes. Everything is a pure function of the frame (sheet §11).
import type { Face, MouthShape, Foot, V3 } from "./skeleton";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Step measured on the target style: 10.6 f (sheet §11). */
export const STEP_F = 10.6;
const ANKLE = 0.034;

type XZ = [number, number];
/** Three-stride plan: the R foot lands on R[0] → R[1] → R[2] and the L foot on L[0] → L[1]. Each station is a fixed point in the world. */
export interface WalkPlan { f0: number; R: [XZ, XZ, XZ]; L: [XZ, XZ]; headR: [number, number, number]; headL: [number, number]; height: number; drop: number }

/** Default stations: stride L between the feet at each double support (sheet: 1.07-1.25 D). */
export function stations(origin: XZ, heading: number, L: number, width: number): { R: [XZ, XZ, XZ]; L: [XZ, XZ] } {
  const u: XZ = [Math.sin(heading), Math.cos(heading)], r: XZ = [-Math.cos(heading), Math.sin(heading)];
  const p = (s: number, lat: number): XZ => [origin[0] + u[0] * s + r[0] * lat, origin[1] + u[1] * s + r[1] * lat];
  return { R: [p(-0.08, width), p(L, width), p(2 * L - 0.14, width)], L: [p(0.06, -width), p(2 * L + 0.06, -width)] };
}

export function swingFoot(q: number, a: XZ, b: XZ, ra: number, rb: number, lift: number): Foot {
  const e = smooth(q);
  const y = ANKLE + lift * Math.sin(Math.PI * Math.pow(clamp(q), 0.8));
  const toe = 1.0 * Math.sin(Math.PI * q) * (1 - q) - 0.45 * Math.sin(Math.PI * clamp((q - 0.62) / 0.38));
  return { p: [mix(a[0], b[0], e), y, mix(a[1], b[1], e)], heading: mix(ra, rb, e), toe };
}
const planted = (a: XZ, r: number): Foot => ({ p: [a[0], ANKLE, a[1]], heading: r, toe: 0 });

/** Returns hips and feet at frame f. While planted, each foot ALWAYS returns the same world point (planted feet). */
export function walk(pl: WalkPlan, f: number) {
  const T = STEP_F, tau = clamp(f - pl.f0, 0, 3 * T), k = Math.min(2, Math.floor(tau / T)), q = clamp(tau / T - k);
  const footR = k === 0 ? swingFoot(q, pl.R[0], pl.R[1], pl.headR[0], pl.headR[1], 0.34) : k === 1 ? planted(pl.R[1], pl.headR[1]) : swingFoot(q, pl.R[1], pl.R[2], pl.headR[1], pl.headR[2], 0.26);
  const footL = k === 1 ? swingFoot(q, pl.L[0], pl.L[1], pl.headL[0], pl.headL[1], 0.42) : planted(k === 0 ? pl.L[0] : pl.L[1], k === 0 ? pl.headL[0] : pl.headL[1]);
  const m = (a: XZ, b: XZ): XZ => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const knots = [m(pl.R[0], pl.L[0]), m(pl.R[1], pl.L[0]), m(pl.R[1], pl.L[1]), m(pl.R[2], pl.L[1])];
  const x = mix(knots[k][0], knots[k + 1][0], q), z = mix(knots[k][1], knots[k + 1][1], q);
  const env = ramp(tau, 0, T / 2) * (1 - ramp(tau, 2.5 * T, 3 * T));
  const phi = (Math.PI * tau) / T;
  // the head drops when the foot lands and rises on the passing step: a bounce of `drop` peak to peak (sheet: 0.18 D)
  const y = pl.height - pl.drop * Math.pow(Math.cos(phi), 2) * env;
  return { hips: [x, y, z] as V3, footR, footL, env, phi, forwardR: -Math.cos(phi) * env };
}

/** 4 f blink that starts at each frame in `when`. */
export function blinkAt(f: number, when: number[]): number {
  for (const c of when) { const d = f - c; if (d >= 0 && d < 4) return [0.65, 1, 1, 0.5][Math.floor(d)]; }
  return 0;
}

/** Face change in ~10 f: the eyes change inside a blink (f3-f6) and the mouth afterwards (f6-f8), with an in-between drawing. */
export function faceChange(a: Face, b: Face, q: number): Face {
  if (q <= 0) return a; if (q >= 1) return b;
  const blink = q < 0.25 ? 0 : q < 0.42 ? (q - 0.25) / 0.17 : q < 0.6 ? 1 - (q - 0.42) / 0.18 : 0;
  const eyes = q < 0.42 ? a : b, mouth = q < 0.68 ? a : b;
  return {
    ...eyes, blink: Math.max(blink, eyes.blink ?? 0),
    mouth: mouth.mouth, mouthTilt: mouth.mouthTilt, mouthX: mouth.mouthX,
    mouthScale: q < 0.68 ? 1 - 0.4 * ramp(q, 0.5, 0.68) : 0.55 + 0.45 * ramp(q, 0.68, 0.9),
    mouthOpen: q < 0.68 ? mouth.mouthOpen : mix(0.35, mouth.mouthOpen ?? 1, ramp(q, 0.68, 0.95)),
  };
}

/** Walk of n steps in a straight line with planted feet (generalises `walk`): the right foot takes the even steps. The last step closes next to the other foot and opens the toes. */
export interface StepPlan { f0: number; origin: XZ; heading: number; L: number; width: number; steps: number; height: number; drop: number; splay?: number; close?: number }
export function stepWalk(pl: StepPlan, f: number) {
  const T = STEP_F, n = pl.steps, tau = clamp(f - pl.f0, 0, n * T), k = Math.min(n - 1, Math.floor(tau / T)), q = clamp(tau / T - k);
  const u: XZ = [Math.sin(pl.heading), Math.cos(pl.heading)], r: XZ = [-Math.cos(pl.heading), Math.sin(pl.heading)];
  const splay = pl.splay ?? 0.4, end = (n - 1) * pl.L + (pl.close ?? 0.14);
  const st = (side: number, j: number): { p: XZ; hd: number } => {
    const mine = side > 0 ? Math.ceil(j / 2) : Math.floor(j / 2), total = side > 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
    const lastIsMine = side > 0 ? (n - 1) % 2 === 0 : (n - 1) % 2 === 1, done = mine >= total;
    let s = mine === 0 ? (side > 0 ? -0.08 : 0.06) : side > 0 ? (2 * mine - 1) * pl.L : 2 * mine * pl.L;
    if (done && lastIsMine) s = end;
    const lat = side * pl.width * (done ? 1.5 : 1);
    return { p: [pl.origin[0] + u[0] * s + r[0] * lat, pl.origin[1] + u[1] * s + r[1] * lat], hd: pl.heading - (done ? side * splay : 0) };
  };
  const foot = (side: number): Foot => {
    const a = st(side, k), b = st(side, k + 1), moves = side > 0 ? k % 2 === 0 : k % 2 === 1;
    return moves ? swingFoot(q, a.p, b.p, a.hd, b.hd, k === n - 1 ? 0.26 : k % 2 ? 0.42 : 0.34) : planted(a.p, a.hd);
  };
  const knot = (j: number): XZ => { const a = st(1, j).p, b = st(-1, j).p; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const n0 = knot(k), n1 = knot(k + 1);
  const env = ramp(tau, 0, T / 2) * (1 - ramp(tau, (n - 0.5) * T, n * T)), phi = (Math.PI * tau) / T;
  return { hips: [mix(n0[0], n1[0], q), pl.height - pl.drop * Math.pow(Math.cos(phi), 2) * env, mix(n0[1], n1[1], q)] as V3, footR: foot(1), footL: foot(-1), env, phi, forwardR: -Math.cos(phi) * env };
}

// ---------- mouth while talking (sheet §6): 9 shapes, one per syllable, changing in 1 frame ----------
export interface Word { t: string; f0: number; f1: number }
export const MOUTHS: Record<string, MouthShape> = {
  closed: { w: 0.12, h: 0 }, M: { w: 0.085, h: 0 },
  A: { w: 0.2, h: 0.17, teeth: 1, tongue: 1 }, E: { w: 0.24, h: 0.09, teeth: 1 }, I: { w: 0.2, h: 0.055, teeth: 1 },
  O: { w: 0.12, h: 0.14, round: 1 }, U: { w: 0.075, h: 0.08, round: 1 }, L: { w: 0.16, h: 0.12, tongue: 1 }, F: { w: 0.15, h: 0.04, teeth: 1 },
};
function syllables(t: string): { vowel: string; close?: string }[] {
  const out: { vowel: string; close?: string }[] = [], re = /([^aeiouy]*)([aeiouy]+)/g, w = t.toLowerCase();
  let m: RegExpExecArray | null;
  while ((m = re.exec(w))) {
    const c = m[1], v = m[2][0];
    out.push({ vowel: v === "a" ? "A" : v === "e" ? "E" : v === "i" || v === "y" ? "I" : v === "o" ? "O" : "U", close: /[mbp]/.test(c) ? "M" : /[fv]/.test(c) ? "F" : /[lntd]/.test(c) ? "L" : undefined });
  }
  return out.length ? out : [{ vowel: "E" }];
}
/** Pure function: mouth shape at frame f. Inside each word there is one shape per syllable that snaps in (1 f) on its first frame; the closing consonant (m/b/p, f/v, l/n/t/d) takes that first frame if the syllable lasts ≥ 2 f. Between words, closed. */
export function talk(f: number, words: Word[]): { shape: string; mouth: MouthShape; talking: boolean } {
  for (const p of words) {
    if (f < p.f0 || f >= p.f1) continue;
    const syl = syllables(p.t), n = syl.length, dur = (p.f1 - p.f0) / n, i = Math.min(n - 1, Math.floor((f - p.f0) / dur)), s = syl[i];
    const shape = s.close && dur >= 2 && f - (p.f0 + i * dur) < 1 ? s.close : s.vowel;
    return { shape, mouth: MOUTHS[shape], talking: true };
  }
  return { shape: "closed", mouth: MOUTHS.closed, talking: false };
}

// ---------- 12-Principles Organic Acting Primitives (v2) ----------

/** Snappy cubic ease-out with gentle elastic overshoot & settle. */
export const overshoot = (t: number, amp = 0.22): number => {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.pow(1 - x, 3) * (1 - amp * Math.sin(x * Math.PI * 2.2));
};

/** Hold `a` before `f0`, snap cleanly to `b` over `dur` frames with overshoot, then hold `b`. */
export const snapMix = (a: number, b: number, f: number, f0: number, dur = 5, amp = 0.24): number => {
  if (f <= f0) return a;
  if (f >= f0 + dur) return b;
  return mix(a, b, overshoot((f - f0) / Math.max(1, dur), amp));
};

/** 3D snapped transition with overshoot between two poses/positions. */
export const snapMix3 = (a: V3, b: V3, f: number, f0: number, dur = 5, amp = 0.24): V3 => {
  if (f <= f0) return a;
  if (f >= f0 + dur) return b;
  const k = overshoot((f - f0) / Math.max(1, dur), amp);
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
};

/** Multi-harmonic organic micro-motion / tremor (non-robotic). */
export const organicNoise = (f: number, seed = 1): number =>
  0.5 * Math.sin(f * 0.73 + seed * 1.1) +
  0.3 * Math.sin(f * 1.61 + seed * 2.3) +
  0.2 * Math.sin(f * 2.93 + seed * 4.1);

/** 1-frame snap eye-gaze lookup (matches crisp cartoon saccades). */
export function eyeDart(f: number, cues: { f: number; look: [number, number] }[]): [number, number] {
  let out: [number, number] = [0, 0];
  for (const c of cues) {
    if (f >= c.f) out = c.look;
  }
  return out;
}

/** Comedic double-take / shock reaction: holds -> snaps with stretch, jump, and 2-frame delayed hat pop. */
export function doubleTake(f: number, hitF: number): {
  startled: boolean;
  hatY: number;
  headTilt: number;
  squash: [number, number];
  jumpY: number;
} {
  const df = f - hitF;
  if (df < 0) return { startled: false, hatY: 0, headTilt: 0, squash: [1, 1], jumpY: 0 };
  if (df < 3) {
    const p = df / 3;
    return {
      startled: true,
      hatY: df >= 1 ? 0.16 * p : 0,
      headTilt: -0.14 * p,
      squash: [mix(1, 0.88, p), mix(1, 1.16, p)],
      jumpY: 0.18 * Math.sin(p * Math.PI * 0.6),
    };
  }
  if (df < 8) {
    const p = (df - 3) / 5;
    return {
      startled: true,
      hatY: mix(0.2, 0.0, smooth(clamp((df - 3) / 6))),
      headTilt: mix(-0.14, 0.04, p),
      squash: [mix(1.08, 1.0, p), mix(0.92, 1.0, p)],
      jumpY: mix(0.14, 0, smooth(p)),
    };
  }
  return { startled: true, hatY: 0, headTilt: 0.04, squash: [1, 1], jumpY: 0 };
}

/** Cartoon stealth tiptoe walk cycle with high knee lift and crouched sneak bounce. */
export function tiptoeWalk(pl: StepPlan, f: number) {
  const base = stepWalk({ ...pl, drop: pl.drop * 1.4 }, f);
  const tau = clamp(f - pl.f0, 0, pl.steps * STEP_F);
  const liftEnv = Math.abs(Math.sin((Math.PI * tau) / STEP_F));
  return {
    ...base,
    hips: [base.hips[0], base.hips[1] - 0.14 + liftEnv * 0.08, base.hips[2]] as V3,
    footR: { ...base.footR, p: [base.footR.p[0], base.footR.p[1] * 1.35, base.footR.p[2]] as V3, toe: (base.footR.toe ?? 0) + 0.35 },
    footL: { ...base.footL, p: [base.footL.p[0], base.footL.p[1] * 1.35, base.footL.p[2]] as V3, toe: (base.footL.toe ?? 0) + 0.35 },
  };
}

/** Build curved rubber-hose intermediate control points between `shoulder` and `target` for `pose.rubber`. */
export function rubberArc(shoulder: V3, target: V3, bendDir: V3, bendAmt = 0.25): V3[] {
  const mid1: V3 = [
    mix(shoulder[0], target[0], 0.38) + bendDir[0] * bendAmt,
    mix(shoulder[1], target[1], 0.38) + bendDir[1] * bendAmt,
    mix(shoulder[2], target[2], 0.38) + bendDir[2] * bendAmt,
  ];
  const mid2: V3 = [
    mix(shoulder[0], target[0], 0.72) + bendDir[0] * bendAmt * 0.65,
    mix(shoulder[1], target[1], 0.72) + bendDir[1] * bendAmt * 0.65,
    mix(shoulder[2], target[2], 0.72) + bendDir[2] * bendAmt * 0.65,
  ];
  return [mid1, mid2, target];
}

// ---------- Studio v3 Non-Stop Cartoon Vitality Primitives ----------

/** Continuous asymmetric cartoon breathing, hip bounce, head groove & hand sway so characters NEVER freeze stiffly. */
export function aliveBody(f: number, seed = 1, energy = 1): {
  hipDip: number;
  swayX: number;
  leanZ: number;
  headTurn: number;
  headTilt: number;
  handShiftR: V3;
  handShiftL: V3;
  squash: [number, number];
} {
  const p1 = f * 0.23 + seed * 1.7;
  const p2 = f * 0.39 + seed * 3.1;
  const p3 = f * 0.14 + seed * 0.9;
  const beat = Math.sin(p1) * 0.65 + Math.sin(p2) * 0.35;
  const sq = Math.sin(p1) * 0.032 * energy;
  return {
    hipDip: (0.5 - 0.5 * Math.cos(p1)) * 0.065 * energy,
    swayX: Math.sin(p3) * 0.075 * energy,
    leanZ: Math.sin(p1 + 0.4) * 0.055 * energy,
    headTurn: Math.sin(p3 + 0.8) * 0.095 * energy,
    headTilt: Math.sin(p2) * 0.068 * energy,
    handShiftR: [
      Math.sin(p3) * 0.055 * energy,
      beat * 0.085 * energy,
      Math.cos(p1) * 0.045 * energy,
    ],
    handShiftL: [
      -Math.sin(p3 + 0.5) * 0.055 * energy,
      -beat * 0.075 * energy,
      Math.sin(p2) * 0.045 * energy,
    ],
    squash: [1 + sq, 1 - sq],
  };
}

/** Bouncy cartoon hop with 2f anticipation squash, airborne stretch, and settle bounce at each trigger frame. */
export function cartoonHop(
  f: number,
  triggers: number[],
  height = 0.26,
  dur = 14
): { jumpY: number; squash: [number, number] } {
  for (const t0 of triggers) {
    const df = f - t0;
    if (df < -2 || df > dur) continue;
    if (df < 0) {
      const k = (df + 2) / 2;
      return { jumpY: 0, squash: [mix(1, 1.12, k), mix(1, 0.86, k)] };
    }
    const airDur = dur - 4;
    if (df <= airDur) {
      const p = df / Math.max(1, airDur);
      const j = Math.sin(p * Math.PI) * height;
      const st = Math.sin(p * Math.PI) * 0.14;
      return { jumpY: j, squash: [1 - st * 0.7, 1 + st] };
    }
    const q = (df - airDur) / 4;
    const s = Math.sin(q * Math.PI) * 0.1;
    return { jumpY: 0, squash: [1 + s, 1 - s] };
  }
  return { jumpY: 0, squash: [1, 1] };
}

/** Expressive cartoon gesticulation offset while speaking (or animated idle groove when silent). */
export function gestureTalk(
  f: number,
  talking: boolean,
  seed = 1,
  amp = 0.16
): { armR: V3; armL: V3; headTilt: number; leanDelta: number } {
  const w1 = Math.sin(f * 0.58 + seed * 1.3);
  const w2 = Math.cos(f * 0.43 + seed * 2.7);
  if (!talking) {
    return {
      armR: [0, Math.sin(f * 0.21 + seed) * amp * 0.22, 0],
      armL: [0, Math.cos(f * 0.19 + seed) * amp * 0.2, 0],
      headTilt: Math.sin(f * 0.18 + seed) * 0.04,
      leanDelta: Math.sin(f * 0.16 + seed) * 0.025,
    };
  }
  return {
    armR: [w2 * amp * 0.45, Math.abs(w1) * amp, w1 * amp * 0.55],
    armL: [-w1 * amp * 0.4, Math.abs(w2) * amp * 0.75, -w2 * amp * 0.4],
    headTilt: w1 * 0.09,
    leanDelta: Math.abs(w1) * 0.06,
  };
}

// ---------- Studio v4 Relaxed Social Choreography Primitives ----------

/** Non-metronomic loose organic weight shift, relaxed breathing & natural head nods (never stiff robot loops). */
export function relaxedPose(f: number, seed = 1, looseness = 1): {
  hipDip: number;
  swayX: number;
  leanZ: number;
  headTurn: number;
  headTilt: number;
  armR: V3;
  armL: V3;
  squash: [number, number];
} {
  const a = f * 0.093 + seed * 2.17;
  const b = f * 0.151 + seed * 4.03;
  const c = f * 0.227 + seed * 1.11;
  const sq = (Math.sin(a) * 0.6 + Math.sin(b) * 0.4) * 0.022 * looseness;
  return {
    hipDip: (0.5 - 0.5 * Math.cos(b)) * 0.045 * looseness,
    swayX: (Math.sin(a) * 0.7 + Math.sin(c) * 0.3) * 0.08 * looseness,
    leanZ: Math.sin(a + 0.7) * 0.05 * looseness,
    headTurn: (Math.sin(a * 0.8 + 0.5) * 0.12 + Math.sin(c * 0.7) * 0.05) * looseness,
    headTilt: (Math.sin(b + 1.2) * 0.07 + Math.sin(a) * 0.03) * looseness,
    armR: [
      Math.sin(a + 0.3) * 0.06 * looseness,
      Math.sin(b) * 0.07 * looseness,
      Math.cos(a) * 0.05 * looseness,
    ],
    armL: [
      -Math.sin(b + 0.9) * 0.055 * looseness,
      Math.cos(a + 0.4) * 0.06 * looseness,
      Math.sin(c * 0.6) * 0.04 * looseness,
    ],
    squash: [1 + sq, 1 - sq],
  };
}

/** Casual sidewalk pedestrian stroll cycle with smooth opposite-arm swing & natural cadence. */
export function strollWalk(
  opts: { f0: number; origin: XZ; heading: number; stride?: number; width?: number; steps?: number; height?: number },
  f: number
) {
  const sw = stepWalk(
    {
      f0: opts.f0,
      origin: opts.origin,
      heading: opts.heading,
      L: opts.stride ?? 0.52,
      width: opts.width ?? 0.21,
      steps: opts.steps ?? 8,
      height: opts.height ?? 1.21,
      drop: 0.14,
    },
    f
  );
  return {
    ...sw,
    armSwing: Math.sin(sw.phi) * 0.28 * sw.env,
    headLook: Math.sin((f - opts.f0) * 0.08) * 0.18,
  };
}

/** Lively two-person social conversation choreography (animated expressive speaker vs nodding listener). */
export function socialChat(
  f: number,
  seed: number,
  speaking: boolean
): { handR: V3; handL: V3; leanZ: number; headTurn: number; headTilt: number } {
  const r = relaxedPose(f, seed, speaking ? 1.25 : 0.95);
  if (speaking) {
    const emp = Math.sin(f * 0.34 + seed);
    return {
      handR: [0.46 + r.armR[0], 0.72 + Math.abs(emp) * 0.18, 0.32 + emp * 0.1],
      handL: [-0.46 + r.armL[0], 0.64 + Math.cos(f * 0.28 + seed) * 0.1, 0.26],
      leanZ: 0.08 + r.leanZ,
      headTurn: r.headTurn * 1.15,
      headTilt: r.headTilt + emp * 0.06,
    };
  }
  const nod = Math.sin(f * 0.28 + seed) * 0.07;
  return {
    handR: [0.44 + r.armR[0], 0.56 + r.armR[1], 0.22],
    handL: [-0.44 + r.armL[0], 0.44 + r.armL[1], 0.2],
    leanZ: -0.02 + r.leanZ,
    headTurn: r.headTurn * 0.9,
    headTilt: nod + r.headTilt * 0.6,
  };
}
