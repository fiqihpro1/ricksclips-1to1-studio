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
export const PIER_Y = 1.25;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 36.0) * FPS) + 12);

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
export const F_MILIAR = findExactWordFrame("miliar", 0);                               // ~23
export const F_MELENGKUNG = findExactWordFrame("melengkung", 0);                       // ~86
export const F_AMBRUK = findExactWordFrame("ambruk", 0);                               // ~100
export const F_WOI = Math.max(45, findExactWordFrame("woi", 0));                       // ~152
export const F_JOGET = findExactWordFrame("joget", 0);                                 // ~172
export const F_TERBANG = findExactWordFrame("terbang", 0);                             // ~217
export const F_LUCUNYA = Math.max(F_WOI + 45, findExactWordFrame("lucunya", 0));      // ~236
export const F_TOPAN = findExactWordFrame("topan", 0);                                 // ~266
export const F_PUBLIK = Math.max(F_LUCUNYA + 45, findExactWordFrame("publik", 0));     // ~383
export const F_KORUPSI = findExactWordFrame("korupsi", 0);                             // ~417
export const F_INSINYUR = findExactWordFrame("insinyur", 0);                           // ~446
export const F_RESONANSI = findExactWordFrame("resonansi", 0);                         // ~500
export const F_PELAT = Math.max(F_PUBLIK + 45, findExactWordFrame("pelat", 0));        // ~523
export const F_TIPIS = findExactWordFrame("tipis", 0);                                 // ~552
export const F_PUSARAN = findExactWordFrame("pusaran", 0);                             // ~598
export const F_RITME = Math.max(F_PELAT + 45, findExactWordFrame("ritme", 0));         // ~651
export const F_PUNTIRAN = findExactWordFrame("puntiran", 0);                           // ~709
export const F_FLUTTER = findExactWordFrame("flutter", 0);                             // ~755
export const F_TIAP = Math.max(F_RITME + 45, findExactWordFrame("tiap", 0));           // ~791
export const F_BRUTAL = findExactWordFrame("brutal", 0);                               // ~828
export const F_PUTUS = findExactWordFrame("putus", 0);                                 // ~862
export const F_RETAK = findExactWordFrame("retak", 0);                                 // ~895
export const F_LAUT = findExactWordFrame("laut", 0);                                   // ~922
export const F_ANEHNYA = Math.max(F_TIAP + 45, findExactWordFrame("anehnya", 0));      // ~931
export const F_CELAH = findExactWordFrame("celah", 0);                                 // ~980
export const F_KEBAL = findExactWordFrame("kebal", 0);                                 // ~1030
export const F_SALAH = Math.max(F_ANEHNYA + 40, findExactWordFrame("salah", 0));       // ~1049

export type SceneKey =
  | "bay_dusk"
  | "bridge_closeup"
  | "bay_day"
  | "lab_debate"
  | "void_vortex"
  | "void_flutter"
  | "bay_collapse"
  | "bay_rebuilt"
  | "bay_punchline";

export const SHOTS: ShotSpec<SceneKey>[] = [
  {
    id: "s01_hook_miliar",
    f0: 0,
    f1: F_WOI,
    scene: "bay_dusk",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camDroneFly(
          [
            [-1.75, 1.98 + PIER_Y, 4.75],
            [0.15, 1.85 + PIER_Y, 4.1],
            [1.35, 1.72 + PIER_Y, 3.65],
          ],
          [
            [0.0, 1.42 + PIER_Y, -7.2],
            [0.0, 1.38 + PIER_Y, -7.8],
            [0.0, 1.35 + PIER_Y, -8.4],
          ],
          dur > 1 ? lf / (dur - 1) : 1,
          78,
          74,
          -1.5,
          1.6
        ),
        gf,
        { amp: 0.024, rollAmp: 0.7, seed: 21 }
      ),
  },
  {
    id: "s02_joget_gag",
    f0: F_WOI,
    f1: F_LUCUNYA,
    scene: "bridge_closeup",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [-2.05, 1.56 + PIER_Y, 2.65], target: [0.35, 1.44 + PIER_Y, -8.5], fov: 78, roll: -1.6 },
          { pos: [-1.75, 1.6 + PIER_Y, 1.95], target: [0.45, 1.52 + PIER_Y, -8.8], fov: 72, roll: 2.2 },
          lf,
          dur,
          14,
          9
        ),
        gf,
        { amp: 0.03, rollAmp: 0.95, seed: 22 }
      ),
  },
  {
    id: "s03_angin_biasa",
    f0: F_LUCUNYA,
    f1: F_PUBLIK,
    scene: "bay_day",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([1.55, 1.66 + PIER_Y, 3.25], [1.85, 1.85 + PIER_Y, 4.55], [-0.4, 1.25 + PIER_Y, -4.5], [-0.45, 1.4 + PIER_Y, -8.2], lf, dur, {
          fovStart: 76,
          fovEnd: 82,
          rollStart: 1.5,
          rollEnd: -1.5,
        }),
        gf,
        { amp: 0.024, rollAmp: 0.75, seed: 23 }
      ),
  },
  {
    id: "s04_blame_korupsi",
    f0: F_PUBLIK,
    f1: F_PELAT,
    scene: "lab_debate",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0.0, 1.12, -0.2], 3.85, 1.64, -0.28, 0.28, lf, dur, {
          fov: 80,
          fovEnd: 74,
          rollStart: -1.6,
          rollEnd: 1.6,
        }),
        gf,
        { amp: 0.025, rollAmp: 0.8, seed: 24 }
      ),
  },
  {
    id: "s05_thin_deck_vortex",
    f0: F_PELAT,
    f1: F_RITME,
    scene: "void_vortex",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-1.05, 1.42, 4.45], [-0.1, 1.16, -0.25], lf, dur, {
          pushFrac: 0.2,
          driftX: 0.3,
          fov: 80,
          fovEnd: 74,
          rollStart: -1.5,
          rollEnd: 1.4,
        }),
        gf,
        { amp: 0.024, rollAmp: 0.75, seed: 25 }
      ),
  },
  {
    id: "s06_flutter_lock",
    f0: F_RITME,
    f1: F_TIAP,
    scene: "void_flutter",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([-0.08, 1.24, -0.2], 4.25, 1.42, 0.3, -0.3, lf, dur, {
          fov: 80,
          fovEnd: 74,
          rollStart: 1.8,
          rollEnd: -1.8,
        }),
        gf,
        { amp: 0.026, rollAmp: 0.9, seed: 26 }
      ),
  },
  {
    id: "s07_collapse_ocean",
    f0: F_TIAP,
    f1: F_ANEHNYA,
    scene: "bay_collapse",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camDroneFly(
          [
            [2.15, 1.96 + PIER_Y, 4.15],
            [0.5, 2.08 + PIER_Y, 3.25],
            [-1.35, 1.88 + PIER_Y, 2.75],
          ],
          [
            [0.0, 1.45 + PIER_Y, -8.2],
            [0.15, 1.32 + PIER_Y, -9.2],
            [0.25, 0.92 + PIER_Y, -9.8],
          ],
          dur > 1 ? lf / (dur - 1) : 1,
          80,
          72,
          -2.0,
          2.2
        ),
        gf,
        { amp: 0.032, rollAmp: 1.05, seed: 27 }
      ),
  },
  {
    id: "s08_celah_fix",
    f0: F_ANEHNYA,
    f1: F_SALAH,
    scene: "bay_rebuilt",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([1.45, 1.76 + PIER_Y, 4.25], [-0.55, 1.38 + PIER_Y, -7.2], lf, dur, {
          pushFrac: 0.2,
          driftX: 0.28,
          fov: 80,
          fovEnd: 74,
          rollStart: 1.4,
          rollEnd: -1.0,
        }),
        gf,
        { amp: 0.022, rollAmp: 0.7, seed: 28 }
      ),
  },
  {
    id: "s09_verdict_punchline",
    f0: F_SALAH,
    f1: FRAMES,
    scene: "bay_punchline",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [-0.85, 1.56 + PIER_Y, 4.1], target: [0.0, 1.18 + PIER_Y, -3.5], fov: 78, roll: 0 },
          { pos: [-0.22, 1.46 + PIER_Y, 3.35], target: [0.0, 1.16 + PIER_Y, -2.5], fov: 72, roll: -1.3 },
          lf,
          dur,
          12,
          8
        ),
        gf,
        { amp: 0.022, rollAmp: 0.7, seed: 29 }
      ),
  },
];
