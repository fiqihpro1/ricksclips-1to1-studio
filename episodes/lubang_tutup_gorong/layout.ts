// Studio v8.0 Pro-Director Multi-Axis Cinema Layout — lubang_tutup_gorong (1080x1920 @ 30fps, 794f = 26.47s)
// Locked 1:1 to expressive Google AI Studio Gemini 2.5 Multi-Speaker TTS (`Puck` + `Fenrir`) audio/words.json!
// Showcases ALL 6 Studio v7.9/v8.0 Pro-Director moves: camFollowTarget, camZoomPunch, camWormEyeReveal,
// camOrbitSweep, camSpeedRampMove, camCraneBoom + physical collision withImpactShake!
import {
  camOverShoulder,
  formatFov,
  type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camCraneBoom,
  camFollowTarget,
  camOrbitSweep,
  camSpeedRampMove,
  camWormEyeReveal,
  camZoomPunch,
  withImpactShake,
} from "../../src/kit/camera/ProCinemaCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0;
export const FRAMES = 794;

// Exact word-anchored event frames (verified from Google AI Studio Gemini 2.5 TTS audio/words.json):
export const F_HOOK_CUT = 36;      // 1.20s ("tutup gorong-gorong" -> scale jump < f40!)
export const F_SOALNYA = 114;      // 3.80s ("Soalnya,")
export const F_MOCKER_START = 227; // 7.56s ("Tutup kotak kan..." — Fenrir!)
export const F_MOCKER_END = 320;   // 10.64s ("...bulat?")
export const F_TEST_START = 323;   // 10.76s ("Begitu dia memutar...")
export const F_CRASH = 378;        // 12.60s ("brak!") -> Square cover plunges & biker trips!
export const F_SPLAT = 388;        // 12.93s -> Hard ground splat + hat detach + cone kick!
export const F_CUTAWAY_F0 = 477;   // 15.90s ("Diagonal lubang kotak...")
export const F_CUTAWAY_MID = 595;  // 19.84s ("Sedangkan lingkaran...")
export const F_CUTAWAY_F1 = 692;   // 23.08s ("Makanya sampai hari ini...")
export const F_LOOP_DIVE = 744;    // 24.80s ("selalu menggelindingkan...")

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
  skyPreset?: "vivid_day" | "golden_hour" | "night_storm" | "dusk_dramatic";
}

// Shared exact f0 hero framing so s07b_loop_dive lands pixel-tight on f0!
const HERO_F0_POS: [number, number, number] = [-0.55, 1.48, 4.25];
const HERO_F0_TGT: [number, number, number] = [-1.42, 1.06, 0.35];
const HERO_F0_FOV = formatFov(82, WIDTH, HEIGHT);

export const SHOTS: StoryShot[] = [
  {
    id: "s01_hook_follow",
    f0: 0,
    f1: F_HOOK_CUT,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "golden_hour",
    cam: (lf, df, gf) => {
      const p = lf / Math.max(1, df - 1);
      const engX = -1.78 + p * 0.42;
      const base = camFollowTarget({
        subjectNow: [engX, 0, 0.35],
        offsetStart: [1.23, 1.48, 3.9],
        offsetEnd: [0.85, 1.38, 3.05],
        lookLiftY: 1.06,
        lookBias: [0.36, 0, 0],
        localF: lf,
        durF: df,
        fovStart: HERO_F0_FOV,
        fovEnd: formatFov(78, WIDTH, HEIGHT),
        curve: "snappy_glide",
      });
      return withSmoothGimbal(
        camZoomPunch(base, lf, 16, { mode: "zoom_in", punchFrac: 0.14, fovDelta: -6, inFrames: 4, holdFrames: 3, outFrames: 8 }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 11 }
      );
    },
  },
  {
    id: "s02_worm_eye_cover",
    f0: F_HOOK_CUT,
    f1: F_SOALNYA,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "golden_hour",
    // Ultra-low worm's-eye angle showcasing BOTH ball-hands genuinely gripping the rolling embossed cast-iron rim!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWormEyeReveal({
          focus: [-0.68, 0.68, 0.58],
          posStart: [-2.18, 0.38, 2.28],
          posEnd: [0.62, 0.94, 2.48],
          localF: lf,
          durF: df,
          fovStart: formatFov(88, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 22 }
      ),
  },
  {
    id: "s03_poster_orbit",
    f0: F_SOALNYA,
    f1: F_MOCKER_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "vivid_day",
    // Fast-yet-silky wide parallax orbit from the 1912 Nano Banana Poster easel to the open square test shaft!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camOrbitSweep({
            center: [-0.45, 1.38, -0.55],
            azStart: -0.42,
            azEnd: 0.38,
            radiusStart: 2.38,
            radiusEnd: 4.25,
            heightStart: 0.25,
            heightEnd: 0.95,
            localF: lf,
            durF: df,
            fovStart: formatFov(76, WIDTH, HEIGHT),
            fovEnd: formatFov(84, WIDTH, HEIGHT),
            curve: "speed_ramp",
          }),
          lf,
          54,
          { mode: "zoom_out", punchFrac: 0.12, fovDelta: 5, inFrames: 6, holdFrames: 4, outFrames: 12 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 33 }
      ),
  },
  {
    id: "s04_mocker_ots",
    f0: F_MOCKER_START,
    f1: F_TEST_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "vivid_day",
    // Back-view Over-the-Shoulder past road engineer onto cocky biker holding square cover with TWO hands cleanly in front of chest!
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camOverShoulder([-1.15, 0, 0.35], [1.62, 0, 0.55], lf, df, {
            side: 1,
            backDist: 1.58,
            fov: formatFov(78, WIDTH, HEIGHT),
          }),
          lf,
          46, // Punch-zoom right on "loyang martabak"!
          { mode: "zoom_in", punchFrac: 0.19, fovDelta: -8, inFrames: 4, holdFrames: 5, outFrames: 10 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 44 }
      ),
  },
  {
    id: "s05_crash_follow",
    f0: F_TEST_START,
    f1: F_CUTAWAY_F0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "golden_hour",
    // Dynamic follow-cam tracking biker tipping square cover into pit -> BRAK plunge -> tumble, hat-detach & cone kick!
    cam: (lf, df, gf) => {
      const crashProgress = Math.max(0, Math.min(1, (gf - F_CRASH) / 28));
      const trackX = 1.45 + crashProgress * 1.1;
      const trackY = crashProgress > 0 && crashProgress < 0.45 ? 0.52 : 0.24;
      const base = camFollowTarget({
        subjectNow: [trackX, trackY, 0.62],
        offsetStart: [-0.82, 1.55, 3.25],
        offsetEnd: [-2.18, 1.92, 4.35],
        lookLiftY: 0.72,
        localF: lf,
        durF: df,
        fovStart: formatFov(80, WIDTH, HEIGHT),
        fovEnd: formatFov(88, WIDTH, HEIGHT),
        curve: "snappy_glide",
      });
      const punched = camZoomPunch(base, gf, F_CRASH, {
        mode: "zoom_in",
        punchFrac: 0.22,
        fovDelta: -9,
        inFrames: 3,
        holdFrames: 4,
        outFrames: 12,
      });
      const shaken = withImpactShake(punched, gf, F_CRASH, { durF: 14, ampM: 0.085, rollDeg: 0.75 });
      return withSmoothGimbal(shaken, gf, { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 55 });
    },
  },
  {
    id: "s06a_cutaway_square",
    f0: F_CUTAWAY_F0,
    f1: F_CUTAWAY_MID,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    skyPreset: "night_storm",
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [-2.65, 3.05, 4.45],
        pos1: [-1.15, 1.72, 3.95],
        target0: [-1.15, 1.85, 0],
        target1: [-1.25, 1.38, 0],
        fov0: formatFov(76, WIDTH, HEIGHT),
        fov1: formatFov(72, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "snappy_glide",
      }),
  },
  {
    id: "s06b_cutaway_round",
    f0: F_CUTAWAY_MID,
    f1: F_CUTAWAY_F1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    skyPreset: "night_storm",
    cam: (lf, df) =>
      camOrbitSweep({
        center: [1.32, 2.02, 0],
        azStart: 0.44,
        azEnd: -0.18,
        radiusStart: 3.45,
        radiusEnd: 4.85,
        heightStart: 0.18,
        heightEnd: 0.78,
        localF: lf,
        durF: df,
        fovStart: formatFov(74, WIDTH, HEIGHT),
        fovEnd: formatFov(80, WIDTH, HEIGHT),
        curve: "snappy_glide",
      }),
  },
  {
    id: "s07a_crane_aerial",
    f0: F_CUTAWAY_F1,
    f1: F_LOOP_DIVE,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "golden_hour",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [0, 0, 0],
          heightStart: 1.55,
          heightEnd: 6.95,
          radiusStart: 4.2,
          radiusEnd: 9.2,
          azStart: -0.45,
          azEnd: 0.32,
          targetStart: [0.35, 1.05, 0.2],
          targetEnd: [0.0, 1.45, -1.5],
          localF: lf,
          durF: df,
          fovStart: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(86, WIDTH, HEIGHT),
          curve: "speed_ramp",
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 77 }
      ),
  },
  {
    id: "s07b_loop_dive",
    f0: F_LOOP_DIVE,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    skyPreset: "golden_hour",
    cam: (lf, df, gf) => {
      const tailFade = Math.max(0, 1 - Math.max(0, lf - (df - 8)) / 7);
      return withSmoothGimbal(
        camSpeedRampMove({
          pos0: [-3.95, 3.25, 6.25],
          pos1: HERO_F0_POS,
          target0: [0.65, 1.15, 0.2],
          target1: HERO_F0_TGT,
          fov0: formatFov(86, WIDTH, HEIGHT),
          fov1: HERO_F0_FOV,
          localF: lf,
          durF: df,
          curve: "snappy_glide",
        }),
        gf,
        { amp: 0.004 * tailFade, rollAmp: 0, freq: 0.02, seed: 88 }
      );
    },
  },
];
