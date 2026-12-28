// Studio v6.8 @RicksClips3000 Layout — Kenapa Lift Jepang Nggak Punya Lantai 4? (9:16, 1080x1920 @ 30fps)
import { camOrbit, camPullOut, camPushIn, formatFov, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 61.4) * FPS) + 6);

function findWordFrame(token: string, fallbackF: number): number {
  const low = token.toLowerCase();
  const hit = WORDS.find((w) => w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === low);
  return hit ? Math.max(0, Math.round(hit.a * FPS)) : fallbackF;
}

export const F_AWALNYA = findWordFrame("awalnya", 271);
export const F_BAHKAN = findWordFrame("bahkan", 431);
export const F_PAS = findWordFrame("pas", 656);
export const F_RAHASIANYA = findWordFrame("rahasianya", 863);
export const F_DEMI = findWordFrame("demi", 1133);
export const F_KEDUA = findWordFrame("kedua", 1404);
export const F_KETIGA = findWordFrame("ketiga", 1539);
export const F_GEDUNG_MOD = (() => {
  const hit = WORDS.find((w, i) => i >= 185 && w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === "gedung");
  return hit ? Math.round(hit.a * FPS) : 1670;
})();
export const F_ANEH = findWordFrame("aneh", 1727);

export type SceneKey =
  | "lobby_hook"
  | "lobby_satpam"
  | "macro_skip49"
  | "lobby_ride"
  | "cutaway_homophone"
  | "cutaway_shaft"
  | "macro_3af"
  | "cutaway_fire"
  | "macro_modern"
  | "lobby_loop";

export interface StoryShot extends ShotSpec<SceneKey> {
  bloom?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_hook",
    f0: 0,
    f1: F_AWALNYA,
    scene: "lobby_hook",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.35, 2.25, 6.2], [0.65, 1.95, -2.0], lf, df, {
          pushFrac: 0.24,
          driftX: 0.55,
          fov: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.036, rollAmp: 0.65, seed: 11 }
      ),
  },
  {
    id: "s02_satpam",
    f0: F_AWALNYA,
    f1: F_BAHKAN,
    scene: "lobby_satpam",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.05, 1.55, 0.2], 5.6, 1.85, -0.45, 0.28, lf, df, { fov: formatFov(80, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.032, rollAmp: 0.6, seed: 22 }
      ),
  },
  {
    id: "s03_macro_49",
    f0: F_BAHKAN,
    f1: F_PAS,
    scene: "macro_skip49",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-1.2, 2.2, 11.4], [0, 2.0, 0.0], lf, df, {
          pushFrac: 0.24,
          driftX: 1.5,
          fov: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 33 }
      ),
  },
  {
    id: "s04_ride",
    f0: F_PAS,
    f1: F_RAHASIANYA,
    scene: "lobby_ride",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-2.6, 2.1, 5.8], [0.45, 2.15, -2.2], lf, df, {
          pushFrac: 0.22,
          driftX: 1.1,
          fov: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.034, rollAmp: 0.62, seed: 44 }
      ),
  },
  {
    id: "s05_homophone",
    f0: F_RAHASIANYA,
    f1: F_DEMI,
    scene: "cutaway_homophone",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.75, 0.1], 11.4, 2.9, -0.25, 0.26, lf, df, { fov: formatFov(78, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.028, rollAmp: 0.52, seed: 55 }
      ),
  },
  {
    id: "s06_trick1_shaft",
    f0: F_DEMI,
    f1: F_KEDUA,
    scene: "cutaway_shaft",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 3.85, 0.0], 13.8, 4.1, -0.35, 0.35, lf, df, { fov: formatFov(82, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 66 }
      ),
  },
  {
    id: "s07_trick2_3af",
    f0: F_KEDUA,
    f1: F_KETIGA,
    scene: "macro_3af",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([1.8, 2.3, 11.0], [0, 2.0, 0.0], lf, df, {
          pushFrac: 0.22,
          driftX: -1.3,
          fov: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 77 }
      ),
  },
  {
    id: "s08_trick3_fire",
    f0: F_KETIGA,
    f1: F_GEDUNG_MOD,
    scene: "cutaway_fire",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-3.2, 4.8, 12.8], [0, 4.2, 0.0], lf, df, {
          pushFrac: 0.22,
          driftX: 2.2,
          fov: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.03, rollAmp: 0.55, seed: 88 }
      ),
  },
  {
    id: "s09_modern",
    f0: F_GEDUNG_MOD,
    f1: F_ANEH,
    scene: "macro_modern",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([3.6, 1.5, 9.2], [0, 1.85, 0.0], lf, df, {
          pushFrac: 0.25,
          driftX: -1.1,
          fov: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.032, rollAmp: 0.58, seed: 99 }
      ),
  },
  {
    id: "s10_loop",
    f0: F_ANEH,
    f1: FRAMES,
    scene: "lobby_loop",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-2.2, 2.9, 5.2], [0.35, 2.25, 6.2], [0.4, 2.15, -2.0], [0.65, 1.95, -2.0], lf, df, {
          fovStart: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(84, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.034, rollAmp: 0.62, seed: 110 }
      ),
  },
];
