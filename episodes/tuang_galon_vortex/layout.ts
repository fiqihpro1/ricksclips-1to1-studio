import type { ShotSpec } from "../../kit/director";
import {
  camDroneFly,
  camOrbit,
  camPullOut,
  camPushIn,
  camSnapZoom,
  withCartoonMotion,
} from "../../kit/director";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const D_SCALE = 0.45;
export const m2D = (m: number) => m / D_SCALE;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 37.6) * FPS) + 12);

/** Match exact whole word (stripped of punctuation/quotes) at 0-based occurrence. */
export function findExactWordFrame(word: string, occurrence = 0): number {
  const target = word.toLowerCase().trim();
  let seen = 0;
  for (const w of WORDS) {
    const clean = w.w.replace(/^["'“”‘’(]+|[.,!?;:"'“”‘’—)]+$/g, "").toLowerCase();
    if (clean === target) {
      if (seen === occurrence) return Math.round(w.a * FPS);
      seen++;
    }
  }
  return 0;
}

// Verified unique content-word anchors from Gemini 2.5 Multi-Speaker words.json
export const F_GLUK = findExactWordFrame("gluk-gluk-gluk", 0);                       // 69
export const F_NYIPRAT = findExactWordFrame("nyiprat", 0);                           // 88
export const F_HADEEH = Math.max(F_GLUK + 36, findExactWordFrame("hadeeh", 0));      // 131
export const F_KOLAM = findExactWordFrame("kolam", 0);                               // 181
export const F_MAKIN = Math.max(F_HADEEH + 45, findExactWordFrame("makin", 0));      // 239
export const F_NYEMBUR = findExactWordFrame("nyembur", 0);                           // 293
export const F_BIANG = Math.max(F_MAKIN + 45, findExactWordFrame("biang", 0));       // 360
export const F_REBUTAN = findExactWordFrame("rebutan", 0);                           // 425
export const F_WAKTU = Math.max(F_BIANG + 45, findExactWordFrame("waktu", 0));       // 459
export const F_TEKANAN = findExactWordFrame("tekanan", 0);                           // 542
export const F_KARENA = Math.max(F_WAKTU + 45, findExactWordFrame("karena", 0));     // 559
export const F_TABRAKAN = findExactWordFrame("atas—tabrakan", 0) || findExactWordFrame("gluk-gluk", 0); // ~639
export const F_BRUTAL = findExactWordFrame("brutal", 0);                             // 722
export const F_TRIKNYA = Math.max(F_KARENA + 45, findExactWordFrame("triknya", 0));  // 736
export const F_TORNADO = findExactWordFrame("tornado", 0);                           // 848
export const F_PUSARAN2 = Math.max(F_TRIKNYA + 45, findExactWordFrame("pusaran", 1)); // 869
export const F_LORONG = findExactWordFrame("lorong", 0);                             // 896
export const F_DERAS = findExactWordFrame("deras", 0);                               // 970
export const F_WIH = Math.max(F_PUSARAN2 + 45, findExactWordFrame("wih", 0));        // 1027
export const F_NGEPEL = findExactWordFrame("ngepel", 0);                             // 1118

export type SceneKey =
  | "cafe_kitchen"
  | "lab_interior"
  | "void_dark"
  | "void_bright"
  | "cafe_bright";

export const SHOTS: ShotSpec<SceneKey>[] = [
  {
    id: "s01_hook_glug",
    f0: 0,
    f1: F_HADEEH,
    scene: "cafe_kitchen",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [1.55, 1.56, 2.95], target: [0.0, 1.12, 0.25], fov: 80, roll: 0 },
          { pos: [0.95, 1.44, 2.45], target: [0.0, 1.08, 0.25], fov: 74, roll: 2.6 },
          lf,
          dur,
          Math.max(12, F_GLUK - 6),
          10
        ),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 11 }
      ),
  },
  {
    id: "s02_flood_gag",
    f0: F_HADEEH,
    f1: F_MAKIN,
    scene: "cafe_kitchen",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-1.45, 1.56, 3.25], [0.05, 1.02, 0.25], lf, dur, {
          pushFrac: 0.16,
          driftX: 0.14,
          fov: 80,
          fovEnd: 74,
          rollStart: -2.2,
          rollEnd: -3.8,
        }),
        gf,
        { amp: 0.03, rollAmp: 0.95, seed: 12 }
      ),
  },
  {
    id: "s03_shake_spray",
    f0: F_MAKIN,
    f1: F_BIANG,
    scene: "cafe_kitchen",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([0.2, 1.42, 2.35], [0.28, 1.58, 3.35], [0.0, 1.08, 0.25], [0.05, 1.08, 0.2], lf, dur, {
          fovStart: 76,
          fovEnd: 84,
          rollStart: 1.8,
          rollEnd: -1.8,
        }),
        gf,
        { amp: 0.032, rollAmp: 1.0, seed: 13 }
      ),
  },
  {
    id: "s04_lab_blame",
    f0: F_BIANG,
    f1: F_WAKTU,
    scene: "lab_interior",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camDroneFly(
          [
            [-2.3, 1.95, 3.05],
            [-0.3, 2.28, 3.15],
            [1.65, 1.65, 2.75],
          ],
          [
            [0.0, 1.12, 0.1],
            [0.0, 1.16, 0.12],
            [0.0, 1.2, 0.15],
          ],
          dur > 1 ? lf / (dur - 1) : 1,
          78,
          72,
          -3.2,
          3.2
        ),
        gf,
        { amp: 0.028, rollAmp: 0.9, seed: 14 }
      ),
  },
  {
    id: "s05_pressure_void",
    f0: F_WAKTU,
    f1: F_KARENA,
    scene: "void_dark",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0.0, 1.18, 0.0], 2.75, 1.58, 0.5, -0.35, lf, dur, {
          fov: 72,
          fovEnd: 68,
          rollStart: -2.0,
          rollEnd: 2.2,
        }),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 15 }
      ),
  },
  {
    id: "s06_choked_collision",
    f0: F_KARENA,
    f1: F_TRIKNYA,
    scene: "void_dark",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [-1.85, 1.46, 2.85], target: [0.0, 1.12, -0.15], fov: 76, roll: 0 },
          { pos: [-1.15, 1.26, 2.15], target: [0.0, 1.08, -0.15], fov: 68, roll: -3.0 },
          lf,
          dur,
          16,
          10
        ),
        gf,
        { amp: 0.03, rollAmp: 1.05, seed: 16 }
      ),
  },
  {
    id: "s07_vortex_spin",
    f0: F_TRIKNYA,
    f1: F_PUSARAN2,
    scene: "void_bright",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0.0, 1.18, 0.0], 3.35, 1.62, -0.42, 0.42, lf, dur, {
          fov: 78,
          fovEnd: 74,
          rollStart: 2.0,
          rollEnd: -2.0,
        }),
        gf,
        { amp: 0.026, rollAmp: 0.9, seed: 17 }
      ),
  },
  {
    id: "s08_air_tunnel",
    f0: F_PUSARAN2,
    f1: F_WIH,
    scene: "void_bright",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-1.65, 1.48, 3.15], [0.0, 1.14, 0.0], lf, dur, {
          pushFrac: 0.2,
          driftX: 0.22,
          fov: 78,
          fovEnd: 72,
          rollStart: -2.2,
          rollEnd: 1.8,
        }),
        gf,
        { amp: 0.026, rollAmp: 0.9, seed: 18 }
      ),
  },
  {
    id: "s09_fast_pour_punchline",
    f0: F_WIH,
    f1: FRAMES,
    scene: "cafe_bright",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([1.15, 1.46, 2.48], [1.45, 1.62, 3.42], [0.05, 1.08, 0.2], [0.05, 1.08, 0.15], lf, dur, {
          fovStart: 76,
          fovEnd: 84,
          rollStart: -2.0,
          rollEnd: 1.6,
        }),
        gf,
        { amp: 0.028, rollAmp: 0.95, seed: 19 }
      ),
  },
];
