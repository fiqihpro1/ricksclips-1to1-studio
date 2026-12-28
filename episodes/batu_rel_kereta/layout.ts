// Studio v7.7 @RicksClips3000 360° Dynamic Camera & Smooth-Gimbal Layout
// Episode: batu_rel_kereta ("Kenapa Rel Kereta Selalu Dikasih Batu Kerikil?")
// All 7 cuts word-anchored directly to Gemini 2.5 TTS audio/words.json!
import {
  camMacroInsert, camPullOut, camPushIn, formatFov,
  type ShotSpec,
} from "../../kit/director";
import type { CamFrame } from "../../checkers/camera_check";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 23.44) * FPS) + 6);

// Exact word-anchored timing anchors from audio/words.json:
export const F_POSTER_0 = 36;        // "sengaja menimbun..." (HOOK_CUT < 40f!)
export const F_OTS_0 = 129;          // 4.32s "penumpang di peron..."
export const F_MOCKER_SPEAK_0 = 194; // 6.46s "Rel kok penuh kerikil..." (Fenrir!)
export const F_MOCKER_SPEAK_1 = 275; // 9.16s "...Aspal aja!"
export const F_STORM_0 = 281;        // 9.36s "Tapi kenapa gak pakai beton mulus?..."
export const F_CUTAWAY_0 = 425;      // 14.16s "Di atas beton polos..."
export const F_CRACK_SNAP = 520;     // 17.34s "retak melengkung!"
export const F_POV_0 = 543;          // 18.10s "Sementara batu kerikil..."
export const F_PAYOFF_0 = 634;       // 21.12s "si pengejek malah..."
export const F_SLIP_HIT = 656;       // 21.88s "terpeleset di peron..."

// Shared loop anchor pose so f0 and final frame match smoothly (mean_rgb_diff <= 25!)
const LOOP_POS: [number, number, number] = [-0.85, 1.38, 4.15];
const LOOP_TGT: [number, number, number] = [-0.25, 1.18, -1.15];
const LOOP_FOV = formatFov(82, WIDTH, HEIGHT);

/** Physical impact shake ONLY on real collisions/cracks (zero constant jitter!). */
function withImpactShake(cam: CamFrame, gf: number, hitF: number, durF = 14, amp = 0.09): CamFrame {
  const dt = gf - hitF;
  if (dt < 0 || dt > durF) return cam;
  const env = Math.pow(1 - dt / durF, 1.6) * amp;
  return {
    ...cam,
    pos: [
      cam.pos[0] + Math.sin(dt * 2.9) * env,
      cam.pos[1] + Math.cos(dt * 3.7) * env * 0.75,
      cam.pos[2],
    ],
    target: [
      cam.target[0] + Math.cos(dt * 3.3) * env * 0.45,
      cam.target[1] + Math.sin(dt * 2.5) * env * 0.45,
      cam.target[2],
    ],
  };
}

export type RailwayShotMode =
  | "station_hook"
  | "macro_poster"
  | "ots_mocker"
  | "topdown_storm"
  | "ballast_cutaway"
  | "track_pov"
  | "payoff_loop";

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  mode: RailwayShotMode;
  bloom?: boolean;
  cutaway?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_station_hook",
    mode: "station_hook",
    f0: 0,
    f1: F_POSTER_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut(
          LOOP_POS,
          [-0.42, 1.24, 3.35],
          LOOP_TGT,
          [-0.12, 1.15, -0.95],
          lf,
          df,
          { fovStart: LOOP_FOV, fovEnd: formatFov(78, WIDTH, HEIGHT) }
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  {
    id: "s02_macro_poster",
    mode: "macro_poster",
    f0: F_POSTER_0,
    f1: F_OTS_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camMacroInsert(
          [-0.08, 1.34, -0.22],
          [0.92, 0.22, 2.86],
          [0.36, 0.08, 2.46],
          lf,
          df,
          formatFov(76, WIDTH, HEIGHT)
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }
      ),
  },
  {
    id: "s03_ots_mocker",
    mode: "ots_mocker",
    f0: F_OTS_0,
    f1: F_STORM_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // True back-view OTS behind rail_engineer (yaw ~2.72 rad, zero ghost face!) facing mocking commuter!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [-1.45 + t * 0.38, 1.46 - t * 0.06, 2.75 - t * 0.48],
        target: [-0.04, 1.24, -0.82],
        fov: formatFov(76, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 33 });
    },
  },
  {
    id: "s04_topdown_storm",
    mode: "topdown_storm",
    f0: F_STORM_0,
    f1: F_CUTAWAY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Dramatic HIGH-ANGLE TOP-DOWN overlooking rain-slicked crossing, lowering gate, speeding night train & upward-looking cast!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [0.65 - t * 1.15, 4.9 - t * 0.72, 4.15 - t * 0.52],
        target: [0.02, 0.78, 0.1],
        fov: formatFov(72, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 44 });
    },
  },
  {
    id: "s05_ballast_cutaway",
    mode: "ballast_cutaway",
    f0: F_CUTAWAY_0,
    f1: F_POV_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    // Locked-rail glide across real 3D underground geological cutaway + impact shake ONLY on concrete snap!
    cam: (lf, df, gf) =>
      withImpactShake(
        camPushIn([-0.18, 1.65, 8.25], [0.0, 1.22, 0.1], lf, df, {
          pushFrac: 0.14,
          driftX: 0.36,
          fov: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        F_CRACK_SNAP,
        14,
        0.095
      ),
  },
  {
    id: "s06a_track_pov",
    mode: "track_pov",
    f0: F_POV_0,
    f1: F_PAYOFF_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Low-angle 1st-person POV skimming right over twin brushed steel rails & 3D jagged ballast rocks!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [-5.4 + t * 7.2, 0.92 + Math.sin(t * Math.PI) * 0.08, 0.08 - t * 0.14],
        target: [12.0, 0.95, 0.0],
        fov: formatFov(86, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.025, seed: 66 });
    },
  },
  {
    id: "s06b_payoff_loop",
    mode: "payoff_loop",
    f0: F_PAYOFF_0,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Slapstick slip payoff gliding smoothly back into exact LOOP_POS / LOOP_TGT for seamless loop!
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPullOut(
            [0.65, 1.24, 2.75],
            LOOP_POS,
            [0.35, 1.05, -0.55],
            LOOP_TGT,
            lf,
            df,
            { fovStart: formatFov(76, WIDTH, HEIGHT), fovEnd: LOOP_FOV }
          ),
          gf,
          { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 77 }
        ),
        gf,
        F_SLIP_HIT,
        10,
        0.075
      ),
  },
];
