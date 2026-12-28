// Studio v6.7 @RicksClips3000 YouTube Long Layout (16:9, 1920x1080 @ 30fps, 8m 40s = 15,616f)
import { camOrbit, camPullOut, camPushIn, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";
import chaptersMeta from "./audio/chapters_meta.json";

export const WORDS = rawWords as TimedWord[];
export const CHAPTERS = chaptersMeta.chapters;
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const PIER_Y = 1.25;
export const FRAMES = chaptersMeta.final_frames;

export type SceneKey =
  | "lon_day"
  | "lon_melt"
  | "lon_cutaway"
  | "lon_barricade"
  | "lon_fins"
  | "tac_calm"
  | "tac_gertie"
  | "tac_cutaway"
  | "tac_collapse"
  | "tac_fixed"
  | "nld_day"
  | "nld_cutaway"
  | "nld_night"
  | "nld_scrape"
  | "mil_sway"
  | "mil_sync"
  | "mil_dampers"
  | "void_trio";

export interface LongShot extends ShotSpec<SceneKey> {
  bloom?: boolean;
  banner?: string;
}

/** Word-anchored speaking ranges [startF, endF] verified against audio/words.json */
export const MARTIN_SPEAKING: Array<[number, number]> = [
  [330, 388],   // "Woi! Gue parkir dua jam, bukan manggang mobil di oven!"
  [1972, 2032], // "Bentar... kenapa spion mobil gue meleleh kayak keju?"
];
export const WARGA_SPEAKING: Array<[number, number]> = [
  [6054, 6120],   // "Gila! Mobil depan ilang timbul kayak naik wahana!"
  [10762, 10845], // "Bro, jam dua pagi! Siapa muter lagu pakai knalpot depan rumah?"
  [13088, 13154], // "Eh, ini gue yang pusing atau jembatannya beneran joget?"
];

export const SHOTS: LongShot[] = [
  // ── CHAPTER 0: HOOK (0..929) ──
  {
    id: "s01_hook_tower",
    f0: 0,
    f1: 325,
    scene: "lon_day",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([5.8, 3.4, 11.2], [0.2, 4.8, -6.5], lf, df, { pushFrac: 0.34, driftX: -2.4, fov: 74, fovEnd: 66 }),
        gf, { amp: 0.05, rollAmp: 0.85, seed: 101 }
      ),
  },
  {
    id: "s02_hook_martin",
    f0: 325,
    f1: 650,
    scene: "lon_melt",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.4, 1.05, -0.5], 5.1, 1.55, -0.35, 0.22, lf, df, { fov: 68, rollStart: -0.7, rollEnd: 0.7 }),
        gf, { amp: 0.028, rollAmp: 0.55, seed: 102 }
      ),
  },
  {
    id: "s03_hook_tease",
    f0: 650,
    f1: 929,
    scene: "void_trio",
    transitionIn: "cut",
    bloom: true,
    banner: "3 PROYEK MILIARAN",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-2.8, 2.8, 7.6], [2.4, 2.5, 9.2], [-0.4, 1.85, -1.2], [-0.4, 1.75, -1.2], lf, df, { fovStart: 62, fovEnd: 68 }),
        gf, { amp: 0.045, rollAmp: 0.72, seed: 103 }
      ),
  },

  // ── CHAPTER 1: 20 FENCHURCH STREET / WALKIE-TALKIE (929..4855) ──
  {
    id: "s04_lon_intro",
    f0: 929,
    f1: 1965,
    scene: "lon_day",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 1 · LONDON 2013",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.0, 5.2, -5.5], 17.5, 4.8, -0.78, 0.72, lf, df, { fov: 72 }),
        gf, { amp: 0.048, rollAmp: 0.7, seed: 104 }
      ),
  },
  {
    id: "s05_lon_melt",
    f0: 1965,
    f1: 2545,
    scene: "lon_melt",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([3.6, 1.45, 3.8], [0.5, 0.95, -1.2], lf, df, { pushFrac: 0.3, driftX: -0.9, fov: 66 }),
        gf, { amp: 0.026, rollAmp: 0.55, seed: 105 }
      ),
  },
  {
    id: "s06_lon_ray_cutaway",
    f0: 2545,
    f1: 3580,
    scene: "lon_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "CERMIN CEKUNG PARABOLA · 117°C",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.4, 2.2, 0.0], 11.4, 2.9, -0.45, 0.48, lf, df, { fov: 60 }),
        gf, { amp: 0.042, rollAmp: 0.65, seed: 106 }
      ),
  },
  {
    id: "s07_lon_barricade",
    f0: 3580,
    f1: 4435,
    scene: "lon_barricade",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.2, 2.3, -1.5], 8.6, 2.35, -0.35, 0.28, lf, df, { fov: 72 }),
        gf, { amp: 0.032, rollAmp: 0.5, seed: 107 }
      ),
  },
  {
    id: "s08_lon_fins",
    f0: 4435,
    f1: 4855,
    scene: "lon_fins",
    transitionIn: "cut",
    bloom: true,
    banner: "SOLUSI: BRISE-SOLEIL",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 2.8, 10.6], [0.4, 2.3, 0.0], lf, df, { pushFrac: 0.32, driftX: 2.8, fov: 64 }),
        gf, { amp: 0.045, rollAmp: 0.7, seed: 108 }
      ),
  },

  // ── CHAPTER 2: TACOMA NARROWS BRIDGE 1940 (4855..8827) ──
  {
    id: "s09_tac_calm",
    f0: 4855,
    f1: 5990,
    scene: "tac_calm",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 2 · TACOMA 1940",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, PIER_Y + 2.2, -10.0], 17.8, 4.6, -0.72, 0.68, lf, df, { fov: 66 }),
        gf, { amp: 0.046, rollAmp: 0.7, seed: 201 }
      ),
  },
  {
    id: "s10_tac_gertie",
    f0: 5990,
    f1: 6845,
    scene: "tac_gertie",
    transitionIn: "cut",
    bloom: true,
    banner: "GALLOPING GERTIE · 42 MPH",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([3.6, PIER_Y + 2.35, 4.4], [0, PIER_Y + 1.9, -9.5], lf, df, { pushFrac: 0.28, driftX: -2.8, fov: 70, rollStart: -0.8, rollEnd: 0.8 }),
        gf, { amp: 0.048, rollAmp: 0.85, seed: 202 }
      ),
  },
  {
    id: "s11_tac_flutter_cut",
    f0: 6845,
    f1: 7995,
    scene: "tac_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "FLUTTER AEROELASTIS (BUKAN RESONANSI!)",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.55, 0], 8.2, 2.35, -0.78, 0.72, lf, df, { fov: 62 }),
        gf, { amp: 0.038, rollAmp: 0.62, seed: 203 }
      ),
  },
  {
    id: "s12_tac_collapse",
    f0: 7995,
    f1: 8405,
    scene: "tac_collapse",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-2.2, PIER_Y + 2.1, 2.5], [4.4, PIER_Y + 3.2, 5.2], [0, PIER_Y + 1.6, -13.5], [0, PIER_Y + 1.1, -13.5], lf, df, { fovStart: 70, fovEnd: 76, rollStart: 1.1, rollEnd: -0.6 }),
        gf, { amp: 0.045, rollAmp: 0.95, seed: 204 }
      ),
  },
  {
    id: "s13_tac_fixed",
    f0: 8405,
    f1: 8827,
    scene: "tac_fixed",
    transitionIn: "cut",
    bloom: true,
    banner: "SOLUSI: RANGKA KISI TERBUKA",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, PIER_Y + 2.4, -10.5], 16.5, 4.4, 0.4, -0.38, lf, df, { fov: 66 }),
        gf, { amp: 0.026, rollAmp: 0.45, seed: 205 }
      ),
  },

  // ── CHAPTER 3: N357 JELSUM SINGING ROAD (8827..12282) ──
  {
    id: "s14_nld_day",
    f0: 8827,
    f1: 9775,
    scene: "nld_day",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 3 · BELANDA 2018 (€80.000)",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 1.5, -1.5], 14.5, 4.8, -0.55, 0.55, lf, df, { fov: 66 }),
        gf, { amp: 0.028, rollAmp: 0.45, seed: 301 }
      ),
  },
  {
    id: "s15_nld_cutaway",
    f0: 9775,
    f1: 10370,
    scene: "nld_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "PRINSIP RUMBLE STRIP",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.0, 0], 11.2, 2.7, -0.3, 0.3, lf, df, { fov: 58 }),
        gf, { amp: 0.022, rollAmp: 0.4, seed: 302 }
      ),
  },
  {
    id: "s16_nld_night_remix",
    f0: 10370,
    f1: 11895,
    scene: "nld_night",
    transitionIn: "cut",
    bloom: true,
    banner: "JAM 2 PAGI · NON-STOP!",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 2.6, 8.8], [0.0, 1.5, -2.5], lf, df, { pushFrac: 0.28, driftX: 4.4, fov: 68 }),
        gf, { amp: 0.045, rollAmp: 0.8, seed: 303 }
      ),
  },
  {
    id: "s17_nld_scrape",
    f0: 11895,
    f1: 12282,
    scene: "nld_scrape",
    transitionIn: "cut",
    bloom: true,
    banner: "DIBONGKAR TOTAL",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([1.5, 1.6, 0.5], 11.5, 3.6, 0.42, -0.42, lf, df, { fov: 66 }),
        gf, { amp: 0.026, rollAmp: 0.5, seed: 304 }
      ),
  },

  // ── CHAPTER 4: MILLENNIUM BRIDGE LONDON 2000 (12282..14702) ──
  {
    id: "s18_mil_sway",
    f0: 12282,
    f1: 13295,
    scene: "mil_sway",
    transitionIn: "cut",
    bloom: true,
    banner: "BONUS · MILLENNIUM BRIDGE 2000",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.8, 0], 14.2, 4.6, -0.5, 0.48, lf, df, { fov: 66 }),
        gf, { amp: 0.03, rollAmp: 0.55, seed: 401 }
      ),
  },
  {
    id: "s19_mil_sync",
    f0: 13295,
    f1: 14400,
    scene: "mil_sync",
    transitionIn: "cut",
    bloom: true,
    banner: "SYNCHRONOUS LATERAL EXCITATION",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([8.2, 4.3, 4.8], [0, 2.9, 0], lf, df, { pushFrac: 0.28, driftX: -3.2, fov: 64, rollStart: -0.9, rollEnd: 0.9 }),
        gf, { amp: 0.034, rollAmp: 0.72, seed: 402 }
      ),
  },
  {
    id: "s20_mil_dampers",
    f0: 14400,
    f1: 14702,
    scene: "mil_dampers",
    transitionIn: "cut",
    bloom: true,
    banner: "91 PEREDAM · £5 JUTA",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.1, 0], 10.2, -0.55, 0.35, -0.35, lf, df, { fov: 62 }),
        gf, { amp: 0.028, rollAmp: 0.45, seed: 403 }
      ),
  },

  // ── CHAPTER 5: RECAP & DIVIDING QUESTION (14702..15616) ──
  {
    id: "s21_recap_trio",
    f0: 14702,
    f1: 15400,
    scene: "void_trio",
    transitionIn: "cut",
    bloom: true,
    banner: "EFEK UMPAN BALIK",
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.0, -1.0], 8.6, 2.35, -0.35, 0.35, lf, df, { fov: 62 }),
        gf, { amp: 0.024, rollAmp: 0.45, seed: 501 }
      ),
  },
  {
    id: "s22_loop_close",
    f0: 15400,
    f1: FRAMES,
    scene: "lon_day",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([3.8, 2.6, 8.8], [5.8, 3.4, 11.2], [0.2, 4.3, -6.5], [0.2, 4.8, -6.5], lf, df, { fovStart: 67, fovEnd: 74 }),
        gf, { amp: 0.048, rollAmp: 0.72, seed: 502 }
      ),
  },
];
