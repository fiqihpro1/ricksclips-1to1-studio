// Studio v6.7 @RicksClips3000 Bridge Short #2 (9:16, 1080x1920 @ 30fps)
import { camOrbit, camPullOut, camPushIn, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const PIER_Y = 1.25;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 56) * FPS) + 6);

export type SceneKey = "tac_calm" | "tac_gertie" | "tac_cutaway_flutter" | "tac_cutaway_vented" | "tac_collapse" | "tac_fixed";
export interface ShortShot extends ShotSpec<SceneKey> { bloom?: boolean; }

export const SHOTS: ShortShot[] = [
  {
    id: "s01_hook",
    f0: 0,
    f1: Math.floor(FRAMES * 0.16),
    scene: "tac_gertie",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camPushIn([0.4, PIER_Y + 4.4, 9.8], [0, PIER_Y + 2.4, -10.5], lf, df, { pushFrac: 0.16, driftX: -1.4, fov: 86, fovEnd: 82 }),
      gf, { amp: 0.046, rollAmp: 0.78, seed: 21 }
    ),
  },
  {
    id: "s02_calm_mock",
    f0: Math.floor(FRAMES * 0.16),
    f1: Math.floor(FRAMES * 0.42),
    scene: "tac_calm",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camOrbit([0, PIER_Y + 2.2, -10.5], 17.8, 4.6, -0.68, 0.65, lf, df, { fov: 82 }),
      gf, { amp: 0.045, rollAmp: 0.72, seed: 22 }
    ),
  },
  {
    id: "s03_flutter_cut",
    f0: Math.floor(FRAMES * 0.42),
    f1: Math.floor(FRAMES * 0.72),
    scene: "tac_cutaway_flutter",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camOrbit([0, 2.55, 0], 10.6, 2.6, -0.62, 0.62, lf, df, { fov: 74 }),
      gf, { amp: 0.042, rollAmp: 0.68, seed: 23 }
    ),
  },
  {
    id: "s04_collapse",
    f0: Math.floor(FRAMES * 0.72),
    f1: Math.floor(FRAMES * 0.85),
    scene: "tac_collapse",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camPullOut([-0.8, PIER_Y + 4.2, 8.6], [1.6, PIER_Y + 4.9, 11.4], [0, PIER_Y + 2.2, -12.0], [0, PIER_Y + 2.0, -12.0], lf, df, { fovStart: 82, fovEnd: 88 }),
      gf, { amp: 0.048, rollAmp: 0.82, seed: 24 }
    ),
  },
  {
    id: "s05_vented_fixed",
    f0: Math.floor(FRAMES * 0.85),
    f1: FRAMES,
    scene: "tac_fixed",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camOrbit([0, PIER_Y + 2.4, -10.5], 16.5, 4.4, 0.55, -0.52, lf, df, { fov: 82 }),
      gf, { amp: 0.042, rollAmp: 0.68, seed: 25 }
    ),
  },
];
