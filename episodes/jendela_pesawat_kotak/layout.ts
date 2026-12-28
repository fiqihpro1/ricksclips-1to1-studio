// Studio v7.6 @RicksClips3000 Smooth-Gimbal Layout (1080x1920 @ 30fps, 699f)
// Multi-location, high-activity, Indonesian-relatable aviation mystery ("Kenapa Jendela Pesawat Gak Pernah Kotak"):
//   s01 tarmac GATE 04 -> s02 macro square window & Nano Banana blueprint poster -> s03 lively airplane cabin
//   -> s04 high-altitude twilight flight -> s05 trembling window POV -> s06 REAL 3D FuselageStressCutaway3D
//   -> s07 reverse tarmac/cabin suitcase & coffee chaos payoff + loop return!
import {
  camLowHero, camMacroInsert, camPullOut, camPushIn,
  formatFov, type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { CamFrame } from "../../checkers/camera_check";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

function withImpactShake(cam: CamFrame, gf: number, hitF: number, amp = 0.14): CamFrame {
  const df = gf - hitF;
  if (df < 0 || df > 9) return cam;
  const decay = Math.exp(-df * 0.42);
  return {
    ...cam,
    pos: [cam.pos[0] + Math.sin(df * 2.9) * amp * decay, cam.pos[1] + Math.cos(df * 3.7) * amp * 0.72 * decay, cam.pos[2]],
    target: [cam.target[0] + Math.sin(df * 2.9) * amp * 0.35 * decay, cam.target[1], cam.target[2]],
  };
}

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 23.1) * FPS) + 6); // 699f

// Verified exact word anchors from Gemini 2.5 TTS audio/words.json:
export const F_HOOK_JUMP = 36;        // < f40 mandatory hook scale jump!
export const F_CABIN_0 = 118;         // "penumpang malah girang..."
export const F_PAX_SPEAK_0 = 187;     // "Mantap, sudutnya lega banget buat bikin status WA, Kapten!"
export const F_PAX_SPEAK_1 = 260;
export const F_FLIGHT_0 = 271;        // "Nah, masalahnya mulai pas pesawat ngebut..."
export const F_WIN_POV_0 = 359;       // "Tekanan udara dari dalam..."
export const F_CUTAWAY_0 = 445;       // "Di jendela kotak..." -> FuselageStressCutaway3D!
export const F_CRACK_SNAP = 544;      // "retak!"
export const F_PAYOFF_0 = 610;        // "sementara si penumpang malah panik..."
export const F_SUITCASE_POP = 656;    // "koper sama kopinya..."

export type AviationSceneMode = "tarmac_day" | "cabin_day" | "sky_flight" | "cabin_pov" | "cutaway" | "payoff_chaos";

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  mode: AviationSceneMode;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_tarmac_hook",
    f0: 0,
    f1: F_HOOK_JUMP,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "tarmac_day",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLowHero([0, 1.35, -0.5], 4.85, -0.22, 0.14, lf, df, {
          floorY: 0, eyeRise: 0.35, fov: formatFov(84, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  {
    id: "s02_macro_poster",
    f0: F_HOOK_JUMP,
    f1: F_CABIN_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "tarmac_day",
    // Real framed macro sweep dead-front across the Nano Banana "STRESS TEST • 1954" blueprint poster!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camMacroInsert([-0.08, 1.55, -1.05], [0.14, 0.05, 1.98], [-0.14, 0.02, 1.88], lf, df, formatFov(82, WIDTH, HEIGHT)),
        gf, { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }
      ),
  },
  {
    id: "s03_cabin_selfie",
    f0: F_CABIN_0,
    f1: F_FLIGHT_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "cabin_day",
    // Active airplane cabin aisle with rolling drink cart & selfie-taking passenger speaking Fenrir!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([0.42, 1.52, 4.15], [-0.15, 1.38, -0.8], lf, df, {
          pushFrac: 0.18, driftX: -0.35, fov: formatFov(80, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 33 }
      ),
  },
  {
    id: "s04_high_altitude",
    f0: F_FLIGHT_0,
    f1: F_WIN_POV_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "sky_flight",
    // Majestic wide 3/4 airborne chase framing the ENTIRE retro silver-cobalt jetliner soaring over clouds!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLowHero([0, 2.2, 0], 13.8, 0.42, -0.28, lf, df, {
          floorY: 0.5, eyeRise: 2.8, fov: formatFov(70, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 44 }
      ),
  },
  {
    id: "s05_window_pov",
    f0: F_WIN_POV_0,
    f1: F_CUTAWAY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "cabin_pov",
    // 1st-person close POV staring straight through the rattling square airplane window at rushing twilight clouds!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-0.45, 1.48, 2.85], [0.05, 1.45, -1.6], lf, df, {
          pushFrac: 0.24, driftX: 0.26, fov: formatFov(86, WIDTH, HEIGHT),
        }),
        gf, { amp: 0.008, rollAmp: 0, freq: 0.032, seed: 55 }
      ),
  },
  {
    id: "s06_fuselage_cutaway",
    f0: F_CUTAWAY_0,
    f1: F_PAYOFF_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "cutaway",
    // Locked-rail glide across side-by-side SQUARE vs ROUNDED aluminum fuselage cutaway (impact shake ONLY at f544 "retak!")
    cam: (lf, df, gf) =>
      withImpactShake(
        camPushIn([0.36, 2.38, 7.85], [0.0, 2.08, 0.0], lf, df, {
          pushFrac: 0.26, driftX: -0.56, fov: formatFov(78, WIDTH, HEIGHT),
        }),
        gf, F_CRACK_SNAP, 0.16
      ),
  },
  {
    id: "s07_chaos_payoff",
    f0: F_PAYOFF_0,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    mode: "payoff_chaos",
    // Reverse comedic payoff back on sunny tarmac — distinct angle/scale jump at f610!
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPullOut([0.72, 0.98, 3.15], [-0.95, 1.32, 4.75], [-0.15, 1.32, -0.15], [0, 1.35, -0.5], lf, df, {
            fovStart: formatFov(72, WIDTH, HEIGHT), fovEnd: formatFov(84, WIDTH, HEIGHT),
          }),
          gf, { amp: 0.005, rollAmp: 0, freq: 0.022, seed: 66 }
        ),
        gf, F_SUITCASE_POP, 0.14
      ),
  },
];
