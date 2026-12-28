// Studio v7.2 @RicksClips3000 Layout — Kenapa Warna Paspor Dunia Cuma Ada 4? (9:16, 1080x1920 @ 30fps)
import { camOrbit, camPullOut, camPushIn, formatFov, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 60.1) * FPS) + 6);

function findWordFrame(token: string, fallbackF: number): number {
  const low = token.toLowerCase();
  const hit = WORDS.find((w) => w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === low);
  return hit ? Math.max(0, Math.round(hit.a * FPS)) : fallbackF;
}

export const F_HOOK_CUT = 36; // < f40 retention cut rule
export const F_SOALNYA = findWordFrame("soalnya", 119);
export const F_BAHKAN = findWordFrame("bahkan", 256);
export const F_KOK = findWordFrame("kok", 386);
export const F_PADAHAL = findWordFrame("padahal", 445);
export const F_STANDAR = findWordFrame("standar", 575);
export const F_TERUS = findWordFrame("terus", 716);
export const F_RAHASIANYA = findWordFrame("rahasianya", 819);
export const F_WARNA_GELAP = (() => {
  const hit = WORDS.find((w, i) => i >= 95 && w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === "warna");
  return hit ? Math.round(hit.a * FPS) : 968;
})();
export const F_KEDUA = findWordFrame("kedua", 1096);
export const F_MERAH = findWordFrame("merah", 1221);
export const F_BIRU = findWordFrame("biru", 1341);
export const F_HIJAU = findWordFrame("hijau", 1471);
export const F_PASPOR_INDO = (() => {
  const hit = WORDS.find((w, i) => i >= 168 && w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === "paspor");
  return hit ? Math.round(hit.a * FPS) : 1600;
})();
export const F_ANEH = findWordFrame("aneh", 1662);

export type SceneKey =
  | "hall_hook"
  | "hall_neon"
  | "cutaway_rainbow"
  | "cutaway_icao"
  | "cutaway_durability"
  | "cutaway_red_blue"
  | "cutaway_green_black"
  | "hall_indo"
  | "hall_loop";

export interface StoryShot extends ShotSpec<SceneKey> {
  bloom?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01a_hook_wide",
    f0: 0,
    f1: F_HOOK_CUT,
    scene: "hall_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.2, 2.55, 6.4], [0, 1.95, -1.2], lf, df, {
          pushFrac: 0.24,
          driftX: 0.3,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.036, rollAmp: 0.65, seed: 11 }
      ),
  },
  {
    id: "s01b_hook_closeup",
    f0: F_HOOK_CUT,
    f1: F_SOALNYA,
    scene: "hall_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-1.4, 2.05, 2.4], [0, 1.88, -1.3], lf, df, {
          pushFrac: 0.22,
          driftX: 0.85,
          fov: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.6, seed: 15 }
      ),
  },
  {
    id: "s01c_soalnya",
    f0: F_SOALNYA,
    f1: F_BAHKAN,
    scene: "hall_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 1.9, -0.6], 6.4, 2.4, 0.42, -0.25, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.034, rollAmp: 0.62, seed: 18 }
      ),
  },
  {
    id: "s02a_bahkan",
    f0: F_BAHKAN,
    f1: F_KOK,
    scene: "hall_neon",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.35, 1.5, 0.2], 4.8, 1.2, 0.72, 0.22, lf, df, { fov: formatFov(78, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.032, rollAmp: 0.6, seed: 22 }
      ),
  },
  {
    id: "s02b_kok_neon",
    f0: F_KOK,
    f1: F_PADAHAL,
    scene: "hall_neon",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-2.0, 2.0, 4.9], [-0.85, 1.55, 0.25], lf, df, {
          pushFrac: 0.24,
          driftX: 0.65,
          fov: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.036, rollAmp: 0.66, seed: 26 }
      ),
  },
  {
    id: "s03_rainbow",
    f0: F_PADAHAL,
    f1: F_STANDAR,
    scene: "cutaway_rainbow",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-1.2, 2.1, 11.4], [0, 1.95, 0.0], lf, df, {
          pushFrac: 0.22,
          driftX: 1.4,
          fov: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 33 }
      ),
  },
  {
    id: "s04a_icao_front",
    f0: F_STANDAR,
    f1: F_TERUS,
    scene: "cutaway_icao",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.15, 0.1], 10.6, 2.35, -0.32, 0.18, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.028, rollAmp: 0.52, seed: 44 }
      ),
  },
  {
    id: "s04b_terus_why",
    f0: F_TERUS,
    f1: F_RAHASIANYA,
    scene: "cutaway_icao",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 1.45, 7.2], [0, 2.55, 0.15], lf, df, {
          pushFrac: 0.26,
          driftX: 1.8,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 48 }
      ),
  },
  {
    id: "s05a_durability_wide",
    f0: F_RAHASIANYA,
    f1: F_WARNA_GELAP,
    scene: "cutaway_durability",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-4.2, 2.5, 11.4], [0, 1.95, 0.0], lf, df, {
          pushFrac: 0.24,
          driftX: 2.0,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 55 }
      ),
  },
  {
    id: "s05b_gelap_close",
    f0: F_WARNA_GELAP,
    f1: F_KEDUA,
    scene: "cutaway_durability",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([1.4, 2.2, 0.0], 8.6, 2.45, 0.42, -0.05, lf, df, { fov: formatFov(76, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 59 }
      ),
  },
  {
    id: "s06a_intro_blocs",
    f0: F_KEDUA,
    f1: F_MERAH,
    scene: "cutaway_red_blue",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.05, 0.1], 11.8, 2.55, -0.35, 0.25, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 63 }
      ),
  },
  {
    id: "s06b_red_focus",
    f0: F_MERAH,
    f1: F_BIRU,
    scene: "cutaway_red_blue",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-2.6, 2.35, 7.6], [-2.05, 2.45, 0.1], lf, df, {
          pushFrac: 0.24,
          driftX: 0.9,
          fov: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 67 }
      ),
  },
  {
    id: "s06c_blue_focus",
    f0: F_BIRU,
    f1: F_HIJAU,
    scene: "cutaway_red_blue",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([2.6, 2.35, 7.6], [2.05, 2.45, 0.1], lf, df, {
          pushFrac: 0.24,
          driftX: -0.9,
          fov: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 71 }
      ),
  },
  {
    id: "s07_green_black",
    f0: F_HIJAU,
    f1: F_PASPOR_INDO,
    scene: "cutaway_green_black",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.15, 0.1], 11.4, 2.45, -0.34, 0.34, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 77 }
      ),
  },
  {
    id: "s08_indo_tosca",
    f0: F_PASPOR_INDO,
    f1: F_ANEH,
    scene: "hall_indo",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.9, 2.25, 7.2], [0.0, 1.85, 0.0], lf, df, {
          pushFrac: 0.2,
          driftX: -0.7,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.034, rollAmp: 0.62, seed: 88 }
      ),
  },
  {
    id: "s09_loop",
    f0: F_ANEH,
    f1: FRAMES,
    scene: "hall_loop",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-3.6, 3.2, 4.8], [0.2, 2.55, 6.4], [0, 2.05, -1.2], [0, 1.95, -1.2], lf, df, {
          fovStart: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(84, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.034, rollAmp: 0.62, seed: 99 }
      ),
  },
];
