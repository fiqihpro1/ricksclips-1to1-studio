// Studio v7.4 @RicksClips3000 Layout — 1 Salah Ketik, Roket 5 Triliun Meledak! (Ariane 5 Flight 501, 9:16)
import { camOrbit, camPullOut, camPushIn, formatFov, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 56.8) * FPS) + 6);

function findWordFrame(token: string, fallbackF: number, minIdx = 0): number {
  const low = token.toLowerCase();
  const hit = WORDS.find((w, i) => i >= minIdx && w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === low);
  return hit ? Math.max(0, Math.round(hit.a * FPS)) : fallbackF;
}

export const F_HOOK_LIFTOFF = findWordFrame("roket", 38, 0); // 38 < 40 hook cut!
export const F_HOOK_BOOM = findWordFrame("meledak", 101, 5);
export const F_SOALNYA = findWordFrame("soalnya", 133);
export const F_BANYAK = findWordFrame("banyak", 258);
export const F_SIAPA_CMD = findWordFrame("siapa", 370, 35);
export const F_AWALNYA = findWordFrame("awalnya", 421);
export const F_PADAHAL = findWordFrame("padahal", 521);
export const F_ANEHNYA = findWordFrame("anehnya", 638);
export const F_LALU = findWordFrame("lalu", 749, 80);
export const F_JAWABANNYA = findWordFrame("jawabannya", 842);
export const F_TERNYATA = findWordFrame("ternyata", 932);
export const F_INSINYURNYA = findWordFrame("insinyurnya", 1042);
export const F_DI_KODE = findWordFrame("di", 1151, 130);
export const F_PAS_NGEBUT = findWordFrame("pas", 1249, 145);
export const F_KOMPUTER = findWordFrame("komputer", 1346);
export const F_SEMBURAN = findWordFrame("semburan", 1454);
export const F_LAH = findWordFrame("lah", 1562);
export const F_LOOP = findWordFrame("satu", 1604, 195);

export type SceneKey =
  | "pad_countdown"
  | "pad_liftoff"
  | "pad_explode_hook"
  | "pad_veer"
  | "ctrl_normal"
  | "ctrl_alarm"
  | "ctrl_satellites"
  | "cutaway_compare"
  | "cutaway_bucket"
  | "cutaway_crash"
  | "pad_explode_climax"
  | "ctrl_gag"
  | "pad_loop";

export interface StoryShot extends ShotSpec<SceneKey> {
  bloom?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01a_countdown",
    f0: 0,
    f1: F_HOOK_LIFTOFF,
    scene: "pad_countdown",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([5.0, 3.3, 15.6], [1.0, 4.1, -2.5], lf, df, {
          pushFrac: 0.2,
          driftX: -0.6,
          fov: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(82, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.04, rollAmp: 0.65, seed: 11 }
      ),
  },
  {
    id: "s01b_liftoff",
    f0: F_HOOK_LIFTOFF,
    f1: F_HOOK_BOOM,
    scene: "pad_liftoff",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 1.8, 9.2], [0.0, 5.2, -2.5], lf, df, {
          pushFrac: 0.24,
          driftX: 1.0,
          fov: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.065, rollAmp: 0.9, seed: 14 }
      ),
  },
  {
    id: "s01c_boom_hook",
    f0: F_HOOK_BOOM,
    f1: F_SOALNYA,
    scene: "pad_explode_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([1.5, 4.8, 12.2], [3.6, 6.2, 16.5], [0, 7.6, -2.5], [0, 7.8, -2.5], lf, df, {
          fovStart: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(90, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.11, rollAmp: 1.25, seed: 19 }
      ),
  },
  {
    id: "s02a_veer",
    f0: F_SOALNYA,
    f1: F_BANYAK,
    scene: "pad_veer",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 6.4, -2.5], 12.8, 4.2, -0.42, 0.35, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.055, rollAmp: 0.85, seed: 23 }
      ),
  },
  {
    id: "s02b_ctrl_normal",
    f0: F_BANYAK,
    f1: F_SIAPA_CMD,
    scene: "ctrl_normal",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-1.0, 2.25, 7.8], [0, 1.25, -2.0], lf, df, {
          pushFrac: 0.22,
          driftX: 1.0,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 27 }
      ),
  },
  {
    id: "s03a_komandan",
    f0: F_SIAPA_CMD,
    f1: F_AWALNYA,
    scene: "ctrl_alarm",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([3.6, 2.55, 7.6], [-0.1, 1.5, -1.2], lf, df, {
          pushFrac: 0.22,
          driftX: -0.9,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.045, rollAmp: 0.72, seed: 31 }
      ),
  },
  {
    id: "s03b_ctrl_alarm",
    f0: F_AWALNYA,
    f1: F_PADAHAL,
    scene: "ctrl_alarm",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.25, -1.6], 7.2, 2.6, -0.55, 0.35, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.04, rollAmp: 0.68, seed: 35 }
      ),
  },
  {
    id: "s04a_satellites",
    f0: F_PADAHAL,
    f1: F_ANEHNYA,
    scene: "ctrl_satellites",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-2.4, 2.35, 8.2], [0, 1.45, -2.0], lf, df, {
          pushFrac: 0.22,
          driftX: 1.5,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.56, seed: 39 }
      ),
  },
  {
    id: "s04b_engine_ok",
    f0: F_ANEHNYA,
    f1: F_LALU,
    scene: "pad_liftoff",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 4.4, -2.5], 10.6, 2.5, 0.52, -0.18, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.042, rollAmp: 0.68, seed: 44 }
      ),
  },
  {
    id: "s05a_veer_close",
    f0: F_LALU,
    f1: F_JAWABANNYA,
    scene: "pad_veer",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([5.8, 5.2, 8.6], [0, 6.6, -2.5], lf, df, {
          pushFrac: 0.26,
          driftX: -1.9,
          fov: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.055, rollAmp: 0.88, seed: 48 }
      ),
  },
  {
    id: "s05b_tension",
    f0: F_JAWABANNYA,
    f1: F_TERNYATA,
    scene: "ctrl_alarm",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.2, 1.85, 5.2], [0, 2.75, -2.8], lf, df, {
          pushFrac: 0.24,
          driftX: -0.9,
          fov: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.036, rollAmp: 0.62, seed: 52 }
      ),
  },
  {
    id: "s06a_compare",
    f0: F_TERNYATA,
    f1: F_INSINYURNYA,
    scene: "cutaway_compare",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.8, 0.1], 11.4, 2.85, -0.32, 0.24, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.028, rollAmp: 0.52, seed: 56 }
      ),
  },
  {
    id: "s06b_copy",
    f0: F_INSINYURNYA,
    f1: F_DI_KODE,
    scene: "cutaway_compare",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 2.15, 10.6], [0, 2.75, 0.1], lf, df, {
          pushFrac: 0.22,
          driftX: 1.4,
          fov: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 60 }
      ),
  },
  {
    id: "s07a_bucket_intro",
    f0: F_DI_KODE,
    f1: F_PAS_NGEBUT,
    scene: "cutaway_bucket",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.8, 0.1], 12.2, 3.1, -0.38, 0.22, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.03, rollAmp: 0.56, seed: 65 }
      ),
  },
  {
    id: "s07b_overflow",
    f0: F_PAS_NGEBUT,
    f1: F_KOMPUTER,
    scene: "cutaway_bucket",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-3.2, 3.0, 10.6], [0.3, 2.35, 0.1], lf, df, {
          pushFrac: 0.24,
          driftX: 1.0,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.045, rollAmp: 0.72, seed: 70 }
      ),
  },
  {
    id: "s08a_dual_crash",
    f0: F_KOMPUTER,
    f1: F_SEMBURAN,
    scene: "cutaway_crash",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.8, 0.1], 11.4, 2.8, 0.36, -0.28, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.04, rollAmp: 0.68, seed: 75 }
      ),
  },
  {
    id: "s08b_explode_climax",
    f0: F_SEMBURAN,
    f1: F_LAH,
    scene: "pad_explode_climax",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-2.2, 5.2, 11.8], [4.2, 6.8, 16.8], [0, 8.2, -2.5], [0, 8.5, -2.5], lf, df, {
          fovStart: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(90, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.11, rollAmp: 1.25, seed: 80 }
      ),
  },
  {
    id: "s09a_insinyur_gag",
    f0: F_LAH,
    f1: F_LOOP,
    scene: "ctrl_gag",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-1.8, 2.1, 7.6], [0.3, 1.45, -1.0], lf, df, {
          pushFrac: 0.2,
          driftX: 0.6,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.036, rollAmp: 0.62, seed: 85 }
      ),
  },
  {
    id: "s09b_loop",
    f0: F_LOOP,
    f1: FRAMES,
    scene: "pad_loop",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-1.8, 3.8, 11.4], [5.0, 3.3, 15.6], [0, 4.6, -2.5], [1.0, 4.1, -2.5], lf, df, {
          fovStart: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(86, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.04, rollAmp: 0.65, seed: 90 }
      ),
  },
];
