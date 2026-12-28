// Studio v7.5 @RicksClips3000 Smooth-Gimbal Layout (medieval_castle: 1080x1920 @ 30fps, 567f).
// Multi-location & mood progression (e9NoHjAXYIY rule):
//   golden_hour courtyard -> blueprint macro -> mocking knight -> night_street siege
//   -> REAL 3D spiral-stair stone tower cutaway -> 1st-person attacker POV -> reverse smash payoff + loop!
import {
  camLowHero, camMacroInsert, camPullOut, camPushIn,
  formatFov, type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { CamFrame } from "../../checkers/camera_check";

function withImpactShake(cam: CamFrame, gf: number, hitF: number, amp = 0.14): CamFrame {
  const df = gf - hitF;
  if (df < 0 || df > 9) return cam;
  const decay = Math.exp(-df * 0.42);
  const dx = Math.sin(df * 2.9) * amp * decay;
  const dy = Math.cos(df * 3.7) * amp * 0.72 * decay;
  return { ...cam, pos: [cam.pos[0] + dx, cam.pos[1] + dy, cam.pos[2]], target: [cam.target[0] + dx * 0.35, cam.target[1] + dy * 0.35, cam.target[2]] };
}
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 18.7) * FPS) + 6); // 567f

// Exact word-anchored story beat frames (verified against audio/words.json from Gemini 2.5 TTS):
export const F_HOOK_JUMP = 36;          // < f40 mandatory scale jump!
export const F_SOALNYA = 98;            // "Soalnya,"
export const F_MOCK_START = 118;        // "tukangnya"
export const F_KNIGHT_SPEAK_0 = 169;    // "Ini mau perang atau main perosotan, Yang Mulia?"
export const F_KNIGHT_SPEAK_1 = 227;
export const F_NIGHT_SIEGE = 231;       // "Nah, kenapa?" -> night_street torchlit siege!
export const F_CUTAWAY_0 = 332;         // "Tangga sempit..." -> SpiralStairCutaway3D!
export const F_BONK_PILLAR = 425;       // "mentok tiang batu tengah!"
export const F_POV_START = 455;         // "Sementara penjaga..." -> 1st-person attacker POV!
export const F_DEFENDER_SLASH = 494;    // "mengayunkan pedang,"
export const F_PAYOFF_START = 530;      // "malah terpental..." -> reverse smash payoff + courtyard loop!
export const F_TERPENTAL = 536;         // "terpental"

export type CastleMoodMode = "courtyard_gold" | "night_siege" | "tower_cutaway";

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
  moodMode: CastleMoodMode;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_courtyard_hook",
    f0: 0,
    f1: F_HOOK_JUMP,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    moodMode: "courtyard_gold",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLowHero([0, FLOOR_Y + 1.05, 0.0], 4.15, -0.26, 0.16, lf, df, {
          floorY: FLOOR_Y, eyeRise: 0.24, fov: formatFov(84, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  {
    id: "s02_macro_blueprint",
    f0: F_HOOK_JUMP,
    f1: F_MOCK_START,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    moodMode: "courtyard_gold",
    // Sweeps directly across the unrolled clockwise spiral-stair parchment blueprint behind the characters!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camMacroInsert([0.0, FLOOR_Y + 1.04, -0.58], [0.58, FLOOR_Y + 2.25, 0.88], [-0.48, FLOOR_Y + 2.15, 0.86], lf, df, formatFov(82, WIDTH, HEIGHT)),
        gf, { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }
      ),
  },
  {
    id: "s03_mock_knight",
    f0: F_MOCK_START,
    f1: F_NIGHT_SIEGE,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    moodMode: "courtyard_gold",
    // Crisp low-hero right-side angle onto mocking knight laughing & questioning King — distinct scale vs s04!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLowHero([-0.55, FLOOR_Y + 1.15, 0.25], 2.95, 0.52, 0.18, lf, df, {
          floorY: FLOOR_Y, eyeRise: 0.36, fov: formatFov(72, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 33 }
      ),
  },
  {
    id: "s04_night_siege",
    f0: F_NIGHT_SIEGE,
    f1: F_CUTAWAY_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    moodMode: "night_siege",
    // Dramatic wide higher night assault angle (clean cut jump from s03 low-hero!)
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-1.65, FLOOR_Y + 2.35, 5.45], [0.15, FLOOR_Y + 1.25, -1.35], lf, df, {
          pushFrac: 0.2, driftX: 0.55, fov: formatFov(86, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 44 }
      ),
  },
  {
    id: "s05_stair_cutaway",
    f0: F_CUTAWAY_0,
    f1: F_POV_START,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    moodMode: "tower_cutaway",
    // Locked-rail glide across the real 3D sliced stone tower cutaway — shows BOTH attacker (left) AND defender (right)!
    cam: (lf, df, gf) =>
      withImpactShake(
        camPushIn([0.28, 3.25, 8.95], [0.0, 2.95, -0.3], lf, df, {
          pushFrac: 0.18, driftX: -0.38, fov: formatFov(80, WIDTH, HEIGHT),
        }),
        gf, F_BONK_PILLAR, 0.14
      ),
  },
  {
    id: "s06a_attacker_pov",
    f0: F_POV_START,
    f1: F_PAYOFF_START,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    moodMode: "tower_cutaway",
    // Clean elevated stairway reverse shot right over the upper step — full grinning defender + free sword swing!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([0.62, 4.55, 3.45], [1.45, 4.1, -0.45], lf, df, {
          pushFrac: 0.22, driftX: 0.24, fov: formatFov(82, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.005, rollAmp: 0, freq: 0.022, seed: 55 }
      ),
  },
  {
    id: "s06b_payoff_reverse",
    f0: F_PAYOFF_START,
    f1: FRAMES,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    moodMode: "courtyard_gold",
    // Reverse smash payoff centered between bonked Knight (left) & smug King sipping chalice (right), returns to f0 framing!
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPullOut([-0.22, FLOOR_Y + 1.08, 4.15], [-1.06, FLOOR_Y + 0.92, 4.0], [-0.15, FLOOR_Y + 1.15, -0.15], [0, FLOOR_Y + 1.05, 0.0], lf, df, {
            fovStart: formatFov(82, WIDTH, HEIGHT), fovEnd: formatFov(84, WIDTH, HEIGHT),
          }),
          gf, { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 66 }
        ),
        gf, F_TERPENTAL, 0.14
      ),
  },
];
