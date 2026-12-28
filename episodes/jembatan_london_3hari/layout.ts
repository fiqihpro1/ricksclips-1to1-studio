// Studio v6.7 @RicksClips3000 Bridge Short #3 (9:16, 1080x1920 @ 30fps)
import { camOrbit, camPullOut, camPushIn, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 56) * FPS) + 6);

export type SceneKey = "mil_sway" | "mil_sync" | "mil_dampers";
export interface ShortShot extends ShotSpec<SceneKey> { bloom?: boolean; }

export const SHOTS: ShortShot[] = [
  {
    id: "s01_hook",
    f0: 0,
    f1: Math.floor(FRAMES * 0.22),
    scene: "mil_sway",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camPushIn([6.5, 4.2, 12.6], [0, 3.0, 0], lf, df, { pushFrac: 0.26, driftX: -2.4, fov: 84 }),
      gf, { amp: 0.048, rollAmp: 0.8, seed: 31 }
    ),
  },
  {
    id: "s02_joget",
    f0: Math.floor(FRAMES * 0.22),
    f1: Math.floor(FRAMES * 0.50),
    scene: "mil_sway",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camOrbit([0, 3.0, 0], 14.5, 4.2, -0.58, 0.55, lf, df, { fov: 82 }),
      gf, { amp: 0.045, rollAmp: 0.72, seed: 32 }
    ),
  },
  {
    id: "s03_sync",
    f0: Math.floor(FRAMES * 0.50),
    f1: Math.floor(FRAMES * 0.78),
    scene: "mil_sync",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camPushIn([8.4, 4.8, 7.6], [0, 3.0, 0], lf, df, { pushFrac: 0.28, driftX: -3.2, fov: 80 }),
      gf, { amp: 0.046, rollAmp: 0.78, seed: 33 }
    ),
  },
  {
    id: "s04_dampers",
    f0: Math.floor(FRAMES * 0.78),
    f1: Math.floor(FRAMES * 0.91),
    scene: "mil_dampers",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camOrbit([0, 2.0, 0], 11.4, -0.65, 0.42, -0.42, lf, df, { fov: 80 }),
      gf, { amp: 0.042, rollAmp: 0.68, seed: 34 }
    ),
  },
  {
    id: "s05_loop",
    f0: Math.floor(FRAMES * 0.91),
    f1: FRAMES,
    scene: "mil_sway",
    bloom: true,
    cam: (lf, df, gf) => withSimplexHandheld(
      camPullOut([5.2, 3.6, 10.6], [6.5, 4.2, 12.6], [0, 3.0, 0], [0, 3.0, 0], lf, df, { fovStart: 78, fovEnd: 84 }),
      gf, { amp: 0.045, rollAmp: 0.72, seed: 35 }
    ),
  },
];
