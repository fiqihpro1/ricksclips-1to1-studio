// Studio v6.7 @RicksClips3000 Gedung 4T Lelehkan Mobil (9:16, 1080x1920 @ 30fps)
import { camOrbit, camPullOut, camPushIn, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 56) * FPS) + 6);

function findWordFrame(token: string, fallbackF: number): number {
  const low = token.toLowerCase();
  const hit = WORDS.find((w) => w.w.toLowerCase().replace(/[^a-z0-9]/g, "") === low);
  return hit ? Math.max(0, Math.round(hit.a * FPS)) : fallbackF;
}

export const F_AWALNYA = findWordFrame("awalnya", 206);
export const F_LALU = findWordFrame("lalu", 487);
export const F_BEGITU = findWordFrame("begitu", 682);
export const F_BAHKAN = findWordFrame("bahkan", 859);
export const F_BEGINI = findWordFrame("begini", 1018);
export const F_PENGEMBANG = findWordFrame("pengembang", 1522);
export const F_SEMENTARA = findWordFrame("sementara", 1612);

export type SceneKey =
  | "lon_day"
  | "lon_smoke"
  | "lon_park"
  | "lon_melt"
  | "lon_egg"
  | "lon_cutaway"
  | "lon_cutaway_fins"
  | "lon_fins";

export interface ShortShot extends ShotSpec<SceneKey> {
  bloom?: boolean;
}

export const SHOTS: ShortShot[] = [
  {
    id: "s01_hook",
    f0: 0,
    f1: F_AWALNYA,
    scene: "lon_day",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([2.4, 3.8, 16.4], [-0.2, 4.8, -6.5], lf, df, {
          pushFrac: 0.22,
          driftX: -0.9,
          fov: 86,
          fovEnd: 80,
        }),
        gf,
        { amp: 0.045, rollAmp: 0.7, seed: 11 }
      ),
  },
  {
    id: "s02_smoke",
    f0: F_AWALNYA,
    f1: F_LALU,
    scene: "lon_smoke",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([-0.6, 1.55, -2.2], 10.6, 2.5, -0.32, 0.22, lf, df, { fov: 82 }),
        gf,
        { amp: 0.042, rollAmp: 0.7, seed: 22 }
      ),
  },
  {
    id: "s03_park",
    f0: F_LALU,
    f1: F_BEGITU,
    scene: "lon_park",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-5.6, 2.8, 9.6], [0.2, 1.5, -1.6], lf, df, {
          pushFrac: 0.24,
          driftX: 1.4,
          fov: 80,
          fovEnd: 76,
        }),
        gf,
        { amp: 0.04, rollAmp: 0.65, seed: 33 }
      ),
  },
  {
    id: "s04_melt",
    f0: F_BEGITU,
    f1: F_BAHKAN,
    scene: "lon_melt",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.45, 1.35, 0.2], 6.9, 1.9, 0.42, 0.95, lf, df, { fov: 74 }),
        gf,
        { amp: 0.046, rollAmp: 0.76, seed: 44 }
      ),
  },
  {
    id: "s05_egg",
    f0: F_BAHKAN,
    f1: F_BEGINI,
    scene: "lon_egg",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-3.8, 2.1, 7.6], [0.8, 0.9, 0.0], lf, df, {
          pushFrac: 0.28,
          driftX: 1.2,
          fov: 76,
          fovEnd: 72,
        }),
        gf,
        { amp: 0.044, rollAmp: 0.72, seed: 55 }
      ),
  },
  {
    id: "s06_cutaway_117",
    f0: F_BEGINI,
    f1: F_PENGEMBANG,
    scene: "lon_cutaway",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0.2, 2.2, 0.0], 14.4, 3.2, -0.4, 0.4, lf, df, { fov: 76 }),
        gf,
        { amp: 0.038, rollAmp: 0.6, seed: 66 }
      ),
  },
  {
    id: "s07_fins_cutaway",
    f0: F_PENGEMBANG,
    f1: F_SEMENTARA,
    scene: "lon_cutaway_fins",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([2.4, 2.8, 13.8], [0.4, 2.2, 0.0], lf, df, {
          pushFrac: 0.2,
          driftX: -1.4,
          fov: 76,
          fovEnd: 72,
        }),
        gf,
        { amp: 0.036, rollAmp: 0.58, seed: 77 }
      ),
  },
  {
    id: "s08_fins_loop",
    f0: F_SEMENTARA,
    f1: FRAMES,
    scene: "lon_fins",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-5.2, 5.4, 15.2], [2.4, 3.8, 16.4], [-0.2, 6.2, -7.2], [-0.2, 4.8, -6.5], lf, df, {
          fovStart: 90,
          fovEnd: 86,
        }),
        gf,
        { amp: 0.044, rollAmp: 0.68, seed: 88 }
      ),
  },
];
