// Studio v7.7 layout: 1080x1920 @ 30fps, cuts anchored on audio/words.json
import { camPullOut, camPushIn, formatFov, type ShotSpec } from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 58) * FPS) + 6);

export type Mode = "cabin" | "flight" | "cutaway";
export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean; mode: Mode; stage?: 0 | 1 | 2 | 3; solo?: boolean;
}

type V = [number, number, number];
const fov = (d: number) => formatFov(d, WIDTH, HEIGHT);
const orbit = (t: V, yaw: number, pitch: number, d: number): [V, V] => {
  const y = (yaw * Math.PI) / 180, e = (pitch * Math.PI) / 180;
  return [[t[0] + d * Math.sin(y) * Math.cos(e), t[1] + d * Math.sin(e), t[2] + d * Math.cos(y) * Math.cos(e)], t];
};
const W: V = [0, 1.25, -0.9], H: V = [0, 0.98, -1.2], P: V = [-0.88, 1.25, -0.45], B: V = [0.9, 1.22, -0.45];
const WIDE = orbit(W, 0, 5, 3.2);
const PLANE: [V, V] = [[6, 6.5, 26], [0, 1.6, 0]];
const C: V = [-0.05, 1.6, 0];
const LOOP_START = orbit(H, -20, 4, 1.6);

const push = (p: [V, V], f: number, seed: number, frac = 0.14, drift = 0.08) =>
  (lf: number, df: number, gf: number) =>
    withSmoothGimbal(camPushIn(p[0], p[1], lf, df, { pushFrac: frac, driftX: drift, fov: fov(80) }),
      gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed });

type Def = [string, number, Mode, [V, V], Partial<StoryShot>?, number?, number?];
// [id, start frame, mode, camera, extra, pushFrac, driftX]
const DEFS: Def[] = [
  ["hook_wide", 0, "cabin", WIDE, {}, 0.12, 0],
  ["macro_hole", 34, "cabin", orbit(H, 28, 3, 1.45), { solo: true }, 0.2, 0.04],
  ["outside_flight", 115, "flight", PLANE, {}, 0.18, -0.8],
  ["pax_pale", 230, "cabin", orbit(P, 12, 5, 2.0)],
  ["pax_scream", 322, "cabin", orbit(W, -14, 14, 3.9), {}, 0.3, 0.2],
  ["bapak_laugh", 403, "cabin", orbit(B, 16, 2, 2.0)],
  ["plaster", 497, "cabin", orbit([0, 1.2, -1.1], -34, 16, 3.4)],
  ["gum_sticker", 578, "cabin", orbit([0, 1.35, -1.2], 0, 0, 2.3), { solo: true }, 0.22],
  ["climb", 667, "flight", PLANE, {}, 0.3, 1.2],
  ["pax_pray", 725, "cabin", orbit(P, 20, 4, 1.9), {}, 0.2, -0.08],
  ["nothing", 797, "cabin", orbit(W, -6, 6, 3.8), {}, 0.06],
  ["bapak_amused", 854, "cabin", orbit(B, -28, 6, 2.1), {}, 0.18, -0.1],
  ["behind_plaster", 951, "cabin", orbit([0, 1.1, -1.2], 46, 6, 1.9), { solo: true }],
  ["why", 1029, "cabin", orbit(P, 5, 5, 1.8), {}, 0.22],
  ["cut_layers", 1069, "cutaway", orbit(C, -20, 5, 4.3), { stage: 0 }, 0.12],
  ["cut_flow", 1175, "cutaway", orbit(C, 14, 4, 4.1), { stage: 1 }, 0.2, -0.15],
  ["cut_force", 1292, "cutaway", orbit(C, -16, 14, 4.2), { stage: 2 }, 0.14, 0.2],
  ["cut_fog", 1409, "cutaway", orbit(C, 12, 2, 3.9), { stage: 3 }, 0.22],
  ["pull_off", 1507, "cabin", orbit([0, 1.2, -1.1], -34, 14, 3.4), {}, 0.12, -0.1],
  ["coffee_spill", 1603, "cabin", orbit(B, 16, 2, 2.3), {}, 0.1],
  ["loop_back", 1684, "cabin", WIDE],
];

export const SHOTS: StoryShot[] = DEFS.map(([id, f0, mode, p, extra, frac, drift], i) => ({
  id, f0,
  f1: i + 1 < DEFS.length ? DEFS[i + 1][1] : FRAMES,
  scene: "modern_metro_cafe",
  transitionIn: "cut",
  bloom: true,
  mode,
  ...extra,
  cam: id === "loop_back"
    ? (lf: number, df: number, gf: number) =>
        withSmoothGimbal(camPullOut(LOOP_START[0], p[0], LOOP_START[1], p[1], lf, df, { fovStart: fov(80), fovEnd: fov(80) }),
          gf, { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 9 })
    : push(p, f0, 11 + i * 3, frac, drift),
}));
