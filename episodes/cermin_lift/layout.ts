import type { ShotSpec } from "../../kit/director";
import { camPushIn, camPullOut } from "../../kit/director";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const D_SCALE = 0.45;
export const m2D = (m: number) => m / D_SCALE;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 6) * FPS) + 6);

export type SceneKey = "street_day" | "office";

export const SHOTS: ShotSpec<SceneKey>[] = [
  {
    id: "s01_hook",
    f0: 0,
    f1: Math.floor(FRAMES * 0.5),
    scene: "street_day",
    transitionIn: "cut",
    cam: (lf, dur) => camPushIn([0.4, 1.35, 3.8], [0, 1.15, 0], lf, dur, { pushFrac: 0.18, fov: 86 }),
  },
  {
    id: "s02_payoff",
    f0: Math.floor(FRAMES * 0.5),
    f1: FRAMES,
    scene: "office",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur) => camPullOut([0.2, 1.3, 2.2], [-0.4, 1.5, 4.1], [0, 1.1, 0], [0, 1.0, -0.4], lf, dur),
  },
];
