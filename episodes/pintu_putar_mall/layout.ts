// Studio v7.8 @RicksClips3000 Living-Physics Smooth-Gimbal Layout
// Episode: pintu_putar_mall ("Kenapa Pintu Mall Dibikin Muter Bukan Geser?")
// All 7 cuts & impact shakes word-anchored strictly to Gemini 2.5 TTS audio/words.json!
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
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 22.9) * FPS) + 6);

// Exact word-anchored timing anchors from audio/words.json:
export const F_POSTER_0 = 36;        // HOOK_CUT < f40 ("bikin pintu muter...")
export const F_OTS_0 = 122;          // 4.08s "cowok berkacamata ini..."
export const F_MOCKER_SPEAK_0 = 197; // 6.58s "Pintu muter bikin pusing..." (Fenrir!)
export const F_MOCKER_SPEAK_1 = 271; // 9.00s "...lebar aja!"
export const F_CRASH_SHOT_0 = 278;   // 9.28s "Tapi kenapa gak pakai pintu geser biasa?..."
export const F_SPRINT_0 = 342;       // 11.42s "dia nekat lari nerobos..."
export const F_GLASS_SLAM = 402;     // 13.42s "braak!" -> HARD GLASS SLAM + FALL!
export const F_CUTAWAY_0 = 416;      // 13.86s "Di pintu biasa..."
export const F_THERMO_SURGE = 506;   // 16.86s "kabur bikin mesin boros listrik!"
export const F_POV_0 = 553;          // 18.44s "Sementara pintu putar..."
export const F_PAYOFF_0 = 632;       // 21.08s "si pengejek malah nyungsep pusing..."
export const F_GET_UP = 668;         // 22.26s groggy recovery wobble

// Shared loop anchor pose so f0 and final frame match smoothly!
const LOOP_POS: [number, number, number] = [-0.55, 1.44, 4.35];
const LOOP_TGT: [number, number, number] = [0.15, 1.18, -1.6];
const LOOP_FOV = formatFov(80, WIDTH, HEIGHT);

/** Physical impact camera shake ONLY on real collisions/impacts (ZERO constant jitter!). */
function withImpactShake(cam: CamFrame, gf: number, hitF: number, durF = 12, amp = 0.11): CamFrame {
  const dt = gf - hitF;
  if (dt < 0 || dt > durF) return cam;
  const env = Math.pow(1 - dt / durF, 1.65) * amp;
  return {
    ...cam,
    pos: [
      cam.pos[0] + Math.sin(dt * 3.1) * env,
      cam.pos[1] + Math.cos(dt * 3.9) * env * 0.78,
      cam.pos[2],
    ],
    target: [
      cam.target[0] + Math.cos(dt * 3.4) * env * 0.45,
      cam.target[1] + Math.sin(dt * 2.7) * env * 0.45,
      cam.target[2],
    ],
  };
}

export type MallShotMode =
  | "plaza_passing"
  | "macro_poster"
  | "ots_mocker"
  | "sprint_glass_crash"
  | "airlock_cutaway"
  | "rotor_pov"
  | "splat_recovery_loop";

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  mode: MallShotMode;
  bloom?: boolean;
  cutaway?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_plaza_passing",
    mode: "plaza_passing",
    f0: 0,
    f1: F_POSTER_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut(
          LOOP_POS,
          [0.05, 1.32, 3.55],
          LOOP_TGT,
          [0.05, 1.12, -1.35],
          lf,
          df,
          { fovStart: LOOP_FOV, fovEnd: formatFov(76, WIDTH, HEIGHT) }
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
          [-0.12, 1.34, -0.24],
          [1.28, 0.18, 2.52],
          [0.42, 0.04, 2.36],
          lf,
          df,
          formatFov(74, WIDTH, HEIGHT)
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }
      ),
  },
  {
    id: "s03_ots_mocker",
    mode: "ots_mocker",
    f0: F_OTS_0,
    f1: F_CRASH_SHOT_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // TRUE back-view OTS behind hvac_engineer (yaw 2.75, ZERO ghost face!) facing loud Fenrir mocker!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [-1.42 + t * 0.36, 1.46 - t * 0.06, 2.72 - t * 0.48],
        target: [-0.04, 1.24, -0.82],
        fov: formatFov(76, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 33 });
    },
  },
  {
    id: "s04_sprint_glass_crash",
    mode: "sprint_glass_crash",
    f0: F_CRASH_SHOT_0,
    f1: F_CUTAWAY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Tracks full-speed planted-foot sprint from dynamic 3/4 angle straight into the right double glass door -> HARD SLAM!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [5.35 - t * 1.15, 2.25 - t * 0.62, 1.55 - t * 1.42],
        target: [2.15 + t * 1.25, 1.02, -0.95 - t * 1.35],
        fov: formatFov(74, WIDTH, HEIGHT),
        roll: 0,
      };
      return withImpactShake(
        withImpactShake(
          withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.022, seed: 44 }),
          gf,
          F_GLASS_SLAM,
          10,
          0.12
        ),
        gf,
        F_GLASS_SLAM + 8,
        8,
        0.09
      );
    },
  },
  {
    id: "s05_airlock_cutaway",
    mode: "airlock_cutaway",
    f0: F_CUTAWAY_0,
    f1: F_POV_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    // Locked-rail glide across real 3D thermal-airlock cutaway + tiny punch shake on thermostat surge!
    cam: (lf, df, gf) =>
      withImpactShake(
        camPushIn([-0.18, 2.25, 7.65], [0.0, 1.3, 0.05], lf, df, {
          pushFrac: 0.14,
          driftX: 0.36,
          fov: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        F_THERMO_SURGE,
        10,
        0.06
      ),
  },
  {
    id: "s06a_rotor_pov",
    mode: "rotor_pov",
    f0: F_POV_0,
    f1: F_PAYOFF_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Low dramatic 1st-person POV gliding right up to the spinning 4-wing brass & glass revolving door airlock!
    cam: (lf, df, gf) => {
      const t = Math.min(1, lf / Math.max(1, df - 1));
      const base: CamFrame = {
        pos: [-0.95 + t * 1.65, 1.15 + Math.sin(t * Math.PI) * 0.12, 1.55 - t * 1.75],
        target: [0.0, 1.25, -3.2],
        fov: formatFov(82, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.022, seed: 66 });
    },
  },
  {
    id: "s06b_splat_recovery_loop",
    mode: "splat_recovery_loop",
    f0: F_PAYOFF_0,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    // Sprawled dirt-scuffed mocker recovery + passing engineer gliding smoothly back to exact f0 loop pose!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut(
          [2.45, 1.48, 2.15],
          LOOP_POS,
          [0.55, 0.88, -0.95],
          LOOP_TGT,
          lf,
          df,
          { fovStart: formatFov(72, WIDTH, HEIGHT), fovEnd: LOOP_FOV }
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 77 }
      ),
  },
];
