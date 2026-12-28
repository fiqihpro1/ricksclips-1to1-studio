// Studio v7.7 @RicksClips3000 360° Dynamic Camera & Smooth-Gimbal Layout
// Episode: kapal_1_derajat ("Kesalahan 1 Derajat Tenggelamkan Kapal!")
// All 18 cuts word-anchored directly to Gemini 2.5 TTS audio/words.json!
import {
  camMacroInsert, camOrbit, camPullOut, camPushIn, formatFov,
  type ShotSpec,
} from "../../kit/director";
import type { CamFrame } from "../../checkers/camera_check";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 62.0) * FPS) + 6);

function findF(token: string, fallback: number, minIdx = 0): number {
  const low = token.toLowerCase();
  const hit = WORDS.find((w, i) => i >= minIdx && w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === low);
  return hit ? Math.max(0, Math.round(hit.a * FPS)) : fallback;
}

// Word-anchored frames from verified Gemini 2.5 TTS words.json:
export const F_KAPAL_CUT = findF("saja", 26, 0);          // HOOK_CUT f26 (< f40!)
export const F_SOALNYA = findF("soalnya", 116);           // 3.86s
export const F_TIAP = findF("tiap", 223);                 // 7.42s
export const F_BAYANGKAN = findF("bayangkan", 354);       // 11.80s
export const F_LAKSAMANA = findF("ah", 477, 45);          // 15.90s (Fenrir line 1!)
export const F_LAKSAMANA_END = findF("padahal", 566);     // 18.86s
export const F_DUAPULUH = findF("puluh", 666, 70);        // ~22.2s
export const F_PELAUT = findF("tunggu", 790, 85);         // 26.34s (Fenrir line 2!)
export const F_PERINGATAN = findF("peringatan", 857);     // 28.58s
export const F_CRASH_HIT = findF("remuk", 948, 105);      // reef collision impact!
export const F_LEBIH = findF("lebih", 982, 110);          // 32.72s
export const F_TAPI = findF("tapi", 1067, 120);           // 35.58s
export const F_CUTAWAY_0 = findF("di", 1159, 134);        // 38.64s (3D cutaway start!)
export const F_RIBUAN = findF("setelah", 1261, 145);      // 42.04s
export const F_FLOOD = findF("lambung", 1361, 155);       // 45.36s (flood water rises!)
export const F_CHRONO_0 = findF("garagara", 1462, 170);   // 48.72s (John Harrison H4!)
export const F_HARRISON = findF("tukang", 1591, 185);     // 53.04s
export const F_GAG = findF("kini", 1690, 198);            // 56.34s (slapstick gag!)
export const F_SLIP = findF("memeluk", 1749, 205);        // comic bump!
export const F_LOOP = findF("semua", 1784, 212);          // 59.46s loop back to f0!

// Shared exact loop anchor so last frame matches f0 (mean_rgb_diff <= 25!)
const LOOP_POS: [number, number, number] = [-1.8, 2.35, 7.6];
const LOOP_TGT: [number, number, number] = [0.0, 1.45, -1.5];
const LOOP_FOV = formatFov(82, WIDTH, HEIGHT);

function withImpactShake(cam: CamFrame, gf: number, hitF: number, durF = 14, amp = 0.085): CamFrame {
  const dt = gf - hitF;
  if (dt < 0 || dt > durF) return cam;
  const env = Math.pow(1 - dt / durF, 1.6) * amp;
  return {
    ...cam,
    pos: [
      cam.pos[0] + Math.sin(dt * 2.9) * env,
      cam.pos[1] + Math.cos(dt * 3.7) * env * 0.72,
      cam.pos[2],
    ],
    target: [
      cam.target[0] + Math.cos(dt * 3.3) * env * 0.42,
      cam.target[1] + Math.sin(dt * 2.5) * env * 0.42,
      cam.target[2],
    ],
  };
}

export type MaritimeSceneMode =
  | "ocean_day_hook"
  | "ocean_storm_impact"
  | "compass_macro"
  | "cabin_chart"
  | "deck_ots_admiral"
  | "storm_fleet_wide"
  | "deck_lookout_panic"
  | "reef_crash"
  | "cutaway_1deg"
  | "chronometer_stage"
  | "deck_gag_payoff"
  | "ocean_day_loop";

export interface StoryShot extends ShotSpec<MaritimeSceneMode> {
  bloom?: boolean;
  cutaway?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01a_hook_deck",
    f0: 0,
    f1: F_KAPAL_CUT,
    scene: "ocean_day_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut(LOOP_POS, [-1.0, 1.9, 6.2], LOOP_TGT, [0.0, 1.4, -1.6], lf, df, {
          fovStart: LOOP_FOV,
          fovEnd: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  {
    id: "s01b_hook_storm",
    f0: F_KAPAL_CUT,
    f1: F_SOALNYA,
    scene: "ocean_storm_impact",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camOrbit([0, 2.2, 0], 16.5, 4.8, -0.45, 0.35, lf, df, { fov: formatFov(84, WIDTH, HEIGHT) }),
          gf,
          { amp: 0.006, rollAmp: 0, freq: 0.024, seed: 15 }
        ),
        gf,
        F_KAPAL_CUT + 52,
        14,
        0.09
      ),
  },
  {
    id: "s02a_compass_macro",
    f0: F_SOALNYA,
    f1: F_TIAP,
    scene: "compass_macro",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camMacroInsert([0.0, 1.15, -0.25], [1.15, 2.45, 2.15], [-0.45, 1.95, 1.55], lf, df, formatFov(76, WIDTH, HEIGHT)),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 21 }
      ),
  },
  {
    id: "s02b_cabin_chart",
    f0: F_TIAP,
    f1: F_BAYANGKAN,
    scene: "cabin_chart",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([0.45, 2.05, 6.25], [0.18, 1.52, -0.65], lf, df, {
          pushFrac: 0.16,
          driftX: -0.65,
          fov: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 26 }
      ),
  },
  {
    id: "s03a_analogy_deck",
    f0: F_BAYANGKAN,
    f1: F_LAKSAMANA,
    scene: "ocean_day_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.5, -1.0], 7.8, 2.55, 0.55, -0.28, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 31 }
      ),
  },
  {
    id: "s03b_ots_admiral",
    f0: F_LAKSAMANA,
    f1: F_LAKSAMANA_END,
    scene: "deck_ots_admiral",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [-1.45 + t * 0.42, 1.55 - t * 0.08, 3.15 - t * 0.45],
        target: [0.22, 1.38, -0.85],
        fov: formatFov(76, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 36 });
    },
  },
  {
    id: "s04a_storm_fleet",
    f0: F_LAKSAMANA_END,
    f1: F_DUAPULUH,
    scene: "storm_fleet_wide",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-8.5, 6.2, 22.0], [0.0, 2.5, -2.5], lf, df, {
          pushFrac: 0.24,
          driftX: 4.5,
          fov: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 41 }
      ),
  },
  {
    id: "s04b_storm_topdown",
    f0: F_DUAPULUH,
    f1: F_PELAUT,
    scene: "storm_fleet_wide",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 2.0, -2.0], 19.5, 9.2, 0.42, -0.35, lf, df, { fov: formatFov(76, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 46 }
      ),
  },
  {
    id: "s05a_lookout_panic",
    f0: F_PELAUT,
    f1: F_PERINGATAN,
    scene: "deck_lookout_panic",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([2.1, 1.85, 4.9], [0.15, 1.45, -1.2], lf, df, {
          pushFrac: 0.22,
          driftX: -0.75,
          fov: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.024, seed: 51 }
      ),
  },
  {
    id: "s05b_reef_crash",
    f0: F_PERINGATAN,
    f1: F_LEBIH,
    scene: "reef_crash",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPullOut([4.8, 4.2, 14.5], [-2.5, 5.8, 19.5], [0, 2.1, -2.0], [0, 2.0, -2.0], lf, df, {
            fovStart: formatFov(82, WIDTH, HEIGHT),
            fovEnd: formatFov(88, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.006, rollAmp: 0, freq: 0.024, seed: 56 }
        ),
        gf,
        F_CRASH_HIT,
        16,
        0.11
      ),
  },
  {
    id: "s06a_aftermath",
    f0: F_LEBIH,
    f1: F_TAPI,
    scene: "ocean_storm_impact",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 2.2, 0], 17.5, 6.2, 0.35, -0.35, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 61 }
      ),
  },
  {
    id: "s06b_compass_question",
    f0: F_TAPI,
    f1: F_CUTAWAY_0,
    scene: "compass_macro",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camMacroInsert([0.0, 1.15, -0.25], [-1.3, 2.35, 1.9], [0.55, 1.85, 1.55], lf, df, formatFov(74, WIDTH, HEIGHT)),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 66 }
      ),
  },
  {
    id: "s07a_cutaway_tri",
    f0: F_CUTAWAY_0,
    f1: F_RIBUAN,
    scene: "cutaway_1deg",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camPushIn([-0.45, 4.45, 9.2], [0.0, 3.85, 0.0], lf, df, {
        pushFrac: 0.14,
        driftX: 0.85,
        fov: formatFov(78, WIDTH, HEIGHT),
      }),
  },
  {
    id: "s07b_cutaway_wide",
    f0: F_RIBUAN,
    f1: F_FLOOD,
    scene: "cutaway_1deg",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camOrbit([0, 3.65, 0.0], 11.4, 3.65, -0.28, 0.24, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
  },
  {
    id: "s07c_cutaway_flood",
    f0: F_FLOOD,
    f1: F_CHRONO_0,
    scene: "cutaway_1deg",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        camPushIn([0.55, 3.85, 10.6], [0.0, 2.85, 0.0], lf, df, {
          pushFrac: 0.14,
          driftX: -0.55,
          fov: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        F_FLOOD + 6,
        12,
        0.08
      ),
  },
  {
    id: "s08a_chrono_reward",
    f0: F_CHRONO_0,
    f1: F_HARRISON,
    scene: "chronometer_stage",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.35, -0.4], 5.6, 2.25, -0.48, 0.32, lf, df, { fov: formatFov(78, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 81 }
      ),
  },
  {
    id: "s08b_chrono_close",
    f0: F_HARRISON,
    f1: F_GAG,
    scene: "chronometer_stage",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-1.55, 2.0, 4.95], [0.15, 1.55, -0.45], lf, df, {
          pushFrac: 0.16,
          driftX: 0.45,
          fov: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 86 }
      ),
  },
  {
    id: "s09a_deck_gag",
    f0: F_GAG,
    f1: F_LOOP,
    scene: "deck_gag_payoff",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPushIn([2.95, 1.8, 5.45], [0.05, 1.38, -0.95], lf, df, {
            pushFrac: 0.18,
            driftX: -0.7,
            fov: formatFov(78, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 91 }
        ),
        gf,
        F_SLIP,
        10,
        0.075
      ),
  },
  {
    id: "s09b_loop",
    f0: F_LOOP,
    f1: FRAMES,
    scene: "ocean_day_loop",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut([-0.9, 1.9, 6.0], LOOP_POS, [0.1, 1.35, -1.3], LOOP_TGT, lf, df, {
          fovStart: formatFov(78, WIDTH, HEIGHT),
          fovEnd: LOOP_FOV,
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 96 }
      ),
  },
];
