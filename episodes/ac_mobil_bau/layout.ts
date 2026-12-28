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
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 44.8) * FPS) + 12);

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
export const F_DISERANG = findExactWordFrame("diserang", 0);                 // 95
export const F_HOEEEK = Math.max(F_DISERANG + 20, findExactWordFrame("hoeeek", 0) - 4); // 137
export const F_PANIK = Math.max(F_HOEEEK + 36, findExactWordFrame("panik", 0) - 4);     // 196
export const F_HASILNYA = findExactWordFrame("hasilnya", 0);                 // 338
export const F_PADAHAL = Math.max(F_HASILNYA + 40, findExactWordFrame("padahal", 0) - 4); // 403
export const F_EVAPORATOR = findExactWordFrame("evaporator", 0);             // 497
export const F_WAKTU = Math.max(F_PADAHAL + 45, findExactWordFrame("waktu", 0) - 4);    // 518
export const F_GELAS = findExactWordFrame("gelas", 0);                       // 641
export const F_MASALAHNYA = Math.max(F_WAKTU + 45, findExactWordFrame("masalahnya", 0) - 4); // 676
export const F_JAMUR = Math.max(F_MASALAHNYA + 45, findExactWordFrame("jamur", 0) - 6); // 792
export const F_HOTEL = findExactWordFrame("hotel", 0);                       // 866
export const F_BESOK = Math.max(F_JAMUR + 45, findExactWordFrame("besok", 0) - 4);      // 905
export const F_MUKA = findExactWordFrame("muka", 0);                         // 1017
export const F_SOLUSINYA = Math.max(F_BESOK + 45, findExactWordFrame("solusinya", 0) - 4); // 1029
export const F_MATIIN = findExactWordFrame("matiin", 1);                     // 1103 (sentence 9)
export const F_KIPASNYA = findExactWordFrame("kipasnya", 0);                 // 1143
export const F_TAPI = Math.max(F_SOLUSINYA + 45, findExactWordFrame("tapi", 1) - 4);    // 1188 (sentence 10)
export const F_KOLONG = findExactWordFrame("kolong", 0);                     // 1259

// Clear eastbound road lane in Neo-Metro (zero static cars/trees/poles overlap)
export const HERO_CAR_POS: [number, number, number] = [3.2, 0, -30.0];

export type SceneKey =
  | "neo_metro_day"
  | "neo_metro_golden"
  | "lab_interior"
  | "cutaway_void"
  | "dark_trap";

export const SHOTS: ShotSpec<SceneKey>[] = [
  {
    id: "s01_hook_blast",
    f0: 0,
    f1: F_HOEEEK,
    scene: "neo_metro_day",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [1.35, 1.52, -27.45], target: [2.95, 1.0, -30.0], fov: 78, roll: 0 },
          { pos: [1.88, 1.38, -28.15], target: [2.92, 0.98, -30.05], fov: 72, roll: 3.0 },
          lf,
          dur,
          Math.max(10, F_DISERANG - 6),
          10
        ),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 1 }
      ),
  },
  {
    id: "s02_driver_gag",
    f0: F_HOEEEK,
    f1: F_PANIK,
    scene: "neo_metro_day",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([4.45, 1.34, -28.2], [2.88, 1.0, -30.05], lf, dur, {
          pushFrac: 0.22,
          driftX: -0.18,
          fov: 74,
          fovEnd: 68,
          rollStart: -3.5,
          rollEnd: -5.2,
        }),
        gf,
        { amp: 0.032, rollAmp: 1.05, seed: 2 }
      ),
  },
  {
    id: "s03_parfum_overkill",
    f0: F_PANIK,
    f1: F_PADAHAL,
    scene: "neo_metro_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([5.4, 1.56, -26.0], [6.75, 1.98, -23.3], [6.8, 1.15, -30.5], [7.0, 1.22, -30.8], lf, dur, {
          fovStart: 78,
          fovEnd: 84,
          rollStart: 1.8,
          rollEnd: -1.6,
        }),
        gf,
        { amp: 0.024, rollAmp: 0.8, seed: 3 }
      ),
  },
  {
    id: "s04_dash_lab_reveal",
    f0: F_PADAHAL,
    f1: F_WAKTU,
    scene: "lab_interior",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camDroneFly(
          [
            [-1.55, 1.72, 4.5],
            [0.0, 1.52, 3.95],
            [1.35, 1.46, 3.65],
          ],
          [
            [0.0, 1.08, 0.15],
            [0.0, 1.12, 0.15],
            [0.0, 1.12, 0.15],
          ],
          dur > 1 ? lf / (dur - 1) : 1,
          76,
          72,
          -1.5,
          2.0
        ),
        gf,
        { amp: 0.02, rollAmp: 0.7, seed: 4 }
      ),
  },
  {
    id: "s05_evaporator_condense",
    f0: F_WAKTU,
    f1: F_MASALAHNYA,
    scene: "cutaway_void",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0.25, 0.9, 0.05], 3.4, 0.62, -0.5, 0.35, lf, dur, {
          radiusEnd: 3.25,
          heightEnd: 0.48,
          fov: 80,
          fovEnd: 76,
          rollStart: -2.0,
          rollEnd: 1.8,
        }),
        gf,
        { amp: 0.022, rollAmp: 0.75, seed: 5 }
      ),
  },
  {
    id: "s06_dark_trap",
    f0: F_MASALAHNYA,
    f1: F_JAMUR,
    scene: "dark_trap",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-0.55, 1.38, 3.45], [0.05, 1.02, 0.0], lf, dur, {
          pushFrac: 0.24,
          driftX: 0.25,
          fov: 80,
          fovEnd: 74,
          rollStart: 2.2,
          rollEnd: -2.2,
        }),
        gf,
        { amp: 0.02, rollAmp: 0.75, seed: 6 }
      ),
  },
  {
    id: "s07_bacteria_hotel",
    f0: F_JAMUR,
    f1: F_BESOK,
    scene: "cutaway_void",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0.0, 1.06, 0.0], 3.25, 0.56, 0.42, -0.4, lf, dur, {
          radiusEnd: 3.05,
          heightEnd: 0.64,
          fov: 82,
          fovEnd: 76,
          rollStart: -2.2,
          rollEnd: 2.4,
        }),
        gf,
        { amp: 0.026, rollAmp: 0.9, seed: 7 }
      ),
  },
  {
    id: "s08_morning_stink",
    f0: F_BESOK,
    f1: F_SOLUSINYA,
    scene: "neo_metro_golden",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [4.45, 1.56, -26.8], target: [3.2, 1.05, -30.0], fov: 80, roll: -1.5 },
          { pos: [3.85, 1.38, -27.55], target: [3.2, 1.04, -30.0], fov: 74, roll: 3.5 },
          lf,
          dur,
          16,
          10
        ),
        gf,
        { amp: 0.028, rollAmp: 0.95, seed: 8 }
      ),
  },
  {
    id: "s09_mechanic_trick",
    f0: F_SOLUSINYA,
    f1: F_TAPI,
    scene: "neo_metro_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([5.25, 1.54, -26.1], [6.65, 1.96, -23.4], [6.4, 1.12, -30.2], [6.8, 1.18, -30.6], lf, dur, {
          fovStart: 78,
          fovEnd: 84,
          rollStart: -1.8,
          rollEnd: 1.5,
        }),
        gf,
        { amp: 0.023, rollAmp: 0.8, seed: 9 }
      ),
  },
  {
    id: "s10_sock_twist",
    f0: F_TAPI,
    f1: FRAMES,
    scene: "neo_metro_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [5.45, 1.48, -27.2], target: [3.4, 1.0, -30.0], fov: 78, roll: 0 },
          { pos: [5.85, 1.02, -27.85], target: [4.35, 0.45, -29.85], fov: 74, roll: -3.2 },
          lf,
          dur,
          Math.max(10, F_KOLONG - F_TAPI - 4),
          10
        ),
        gf,
        { amp: 0.024, rollAmp: 0.85, seed: 10 }
      ),
  },
];
