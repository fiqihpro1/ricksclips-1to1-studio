// Studio v8.2 Pro-Director Multi-Axis Camera Choreography: `insting_bikin_nabrak` (1080x1920 @ 30fps, 36.04s)
// Uses camChaseFollow, camZoomPunch, camDutchTilt, withImpactShake, camOrbitSweep, camFirstPersonPOV,
// camSpeedRampMove, camFollowTarget, camWormEyeReveal & camCraneBoom — ALL <= 167f/shot, HOOK_CUT = f36 < f40!
import { camOverShoulder, formatFov, type ShotSpec } from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camChaseFollow,
  camCraneBoom,
  camDutchTilt,
  camFirstPersonPOV,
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
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 36) * FPS) + 6);

// Key story & physics frame anchors locked directly to Gemini 2.5 TTS words.json!
export const F_CRASH = 102;         // "nabrak satu-satunya tiang kosong!"
export const F_AFTERMATH = 143;     // "Soalnya, bukan remnya yang blong..."
export const F_TAP = 205;           // Character-to-Character shoulder_tap!
export const F_BYSTANDER = 249;     // Warga quote: "Mas, tiangnya lagi diem..."
export const F_DARK_JOKE = 333;     // "Warga di trotoar bukannya nolong..."
export const F_SOUL_EXIT = 440;     // "...arwah bempernya langsung pindah alam!"
export const F_POSTER_Q = 500;      // "Tapi kenapa manusia bisa nabrak..."
export const CUT_MECHANISM_F0 = 592;// "Ini jebakan otak bernama target fixation..."
export const CUT_MECHANISM_MID = 706;
export const CUT_MECHANISM_F1 = 808;// "Solusinya konyol tapi ampuh..."
export const F_HIGH_FIVE = 910;     // Character-to-Character high_five!
export const F_LOOP_END = 948;      // "Makanya di jalanan kosong sekalipun..."

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
}

export const SHOTS: StoryShot[] = [
  {
    // Shot 1 (0..36f): HOOK — low rear chase tracking showroom Police SUV down wide empty avenue!
    id: "s01_hook_chase",
    f0: 0,
    f1: 36,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const u = lf / Math.max(1, df - 1);
      const suvX = -11.5 + u * 7.3;
      return withSmoothGimbal(
        camChaseFollow({
          vehiclePos: [suvX, 0, 2.15],
          vehicleYaw: Math.PI / 2,
          backStart: 5.4,
          backEnd: 4.3,
          heightStart: 1.55,
          heightEnd: 1.75,
          sideOffset: -0.65,
          localF: lf,
          durF: df,
          fovStart: formatFov(88, WIDTH, HEIGHT),
          fovEnd: formatFov(82, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.02, seed: 11 }
      );
    },
  },
  {
    // Shot 2 (36..143f): CRASH SLAM — SUV veers dead-flush into lone steel pole at f102 with zoom punch, Dutch tilt & impact shake!
    id: "s02_crash_slam",
    f0: 36,
    f1: F_AFTERMATH,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const base = camSpeedRampMove({
        pos0: [1.2, 1.55, 5.8],
        pos1: [5.95, 1.85, 5.15],
        target0: [0.6, 0.95, 2.15],
        target1: [3.2, 1.0, 2.15],
        fov0: formatFov(86, WIDTH, HEIGHT),
        fov1: formatFov(78, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "speed_ramp",
      });
      const punched = camZoomPunch(base, lf, F_CRASH - 36, { mode: "zoom_in", punchFrac: 0.22, fovDelta: -9, inFrames: 3, holdFrames: 6, outFrames: 12 });
      const tilted = camDutchTilt(punched, 0, 4.5, lf, df);
      const shaken = withImpactShake(tilted, gf, F_CRASH, { durF: 14, ampM: 0.11, rollDeg: 0.65 });
      return withSmoothGimbal(shaken, gf, { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 });
    },
  },
  {
    // Shot 3 (143..249f): AFTERMATH — smooth orbit on CLEAR north side looking straight at partner shoulder-tapping crouched officer + steaming SUV!
    id: "s03_driver_aftermath",
    f0: F_AFTERMATH,
    f1: F_BYSTANDER,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [2.05, 0.92, 0.55],
          azStart: 2.55,
          azEnd: 3.18,
          radiusStart: 3.65,
          radiusEnd: 3.1,
          heightStart: 1.5,
          heightEnd: 1.18,
          localF: lf,
          durF: df,
          fovStart: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(76, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 33 }
      ),
  },
  {
    // Shot 4a (249..273f): BYSTANDER 1st-PERSON POV — glancing down at steaming bumper through phone view!
    id: "s04a_bystander_pov",
    f0: F_BYSTANDER,
    f1: F_BYSTANDER + 24,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFirstPersonPOV({
          eyePos: [1.65, 1.48, 4.45],
          focusStart: [2.55, 0.92, 2.15],
          focusEnd: [3.2, 1.05, 2.15],
          localF: lf,
          durF: df,
          fovStart: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(68, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 44 }
      ),
  },
  {
    // Shot 4b (273..333f): REVERSE REACTION — clear sidewalk hero close-up of cheeky bystander filming with REC phone & "0/10" paddle!
    id: "s04b_bystander_ots",
    f0: F_BYSTANDER + 24,
    f1: F_DARK_JOKE,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const base = camSpeedRampMove({
        pos0: [0.32, 1.45, 3.25],
        pos1: [0.95, 1.32, 3.55],
        target0: [1.65, 1.15, 4.95],
        target1: [1.65, 1.22, 4.95],
        fov0: formatFov(78, WIDTH, HEIGHT),
        fov1: formatFov(72, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "snappy_glide",
      });
      const punched = camZoomPunch(base, lf, 31, { mode: "zoom_in", punchFrac: 0.16, fovDelta: -7 });
      return withSmoothGimbal(punched, gf, { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 45 });
    },
  },
  {
    // Shot 5 (333..500f): DARK JOKE + SOUL EXIT — wide speed-ramp reveal catching filming bystander, "0" board, rubber duck & mini ghost rising!
    id: "s05_dark_joke_soul",
    f0: F_DARK_JOKE,
    f1: F_POSTER_Q,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const base = camSpeedRampMove({
        pos0: [0.4, 1.65, 6.9],
        pos1: [5.4, 2.35, 6.2],
        target0: [2.1, 1.15, 3.2],
        target1: [2.75, 1.55, 2.0],
        fov0: formatFov(82, WIDTH, HEIGHT),
        fov1: formatFov(84, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "speed_ramp",
      });
      const punched = camZoomPunch(base, lf, F_SOUL_EXIT - F_DARK_JOKE, { mode: "zoom_in", punchFrac: 0.15, fovDelta: -6 });
      return withSmoothGimbal(punched, gf, { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 55 });
    },
  },
  {
    // Shot 6 (500..592f): QUESTION — follow camera tracking officer up to the unobstructed UJI TARGET FIXATION 1978 blueprint poster!
    id: "s06_poster_question",
    f0: F_POSTER_Q,
    f1: CUT_MECHANISM_F0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const u = Math.min(1, lf / 48);
      const offX = 1.6 - u * 4.55;
      const offZ = -0.35 - u * 4.15;
      return withSmoothGimbal(
        camFollowTarget({
          subjectNow: [offX, 0.18, offZ],
          offsetStart: [-0.95, 1.75, 3.65],
          offsetEnd: [-0.65, 1.58, 3.1],
          lookLiftY: 1.55,
          lookBias: [-0.35, 0.25, -1.65],
          localF: lf,
          durF: df,
          fovStart: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(78, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 66 }
      );
    },
  },
  {
    // Shot 7a (592..706f): REAL 3D CUTAWAY PART A — locked-rail wider frame showing FULL red banner, laser beam, pole & 3D steering wheel!
    id: "s07a_cutaway_fail",
    f0: CUT_MECHANISM_F0,
    f1: CUT_MECHANISM_MID,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [-2.8, 5.2, 7.6],
        pos1: [-2.6, 3.9, 5.2],
        target0: [-2.7, 1.25, -2.2],
        target1: [-2.7, 1.35, -3.0],
        fov0: formatFov(82, WIDTH, HEIGHT),
        fov1: formatFov(78, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "snappy_glide",
      }),
  },
  {
    // Shot 7b (706..808f): REAL 3D CUTAWAY PART B — crisp opposite-angle jump showing FULL green banner & smooth safe lane dodge!
    id: "s07b_cutaway_safe",
    f0: CUT_MECHANISM_MID,
    f1: CUT_MECHANISM_F1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [5.9, 5.2, 3.4],
        pos1: [3.2, 3.8, 5.6],
        target0: [3.1, 1.3, -2.8],
        target1: [3.0, 1.3, -3.2],
        fov0: formatFov(82, WIDTH, HEIGHT),
        fov1: formatFov(78, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
        curve: "snappy_glide",
      }),
  },
  {
    // Shot 8 (808..948f): PAYOFF DEMO — low worm's-eye road angle catching emerald showroom car sweeping past pole + 3D high-five behind!
    id: "s08_safe_dodge_demo",
    f0: CUT_MECHANISM_F1,
    f1: F_LOOP_END,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWormEyeReveal({
          focus: [0.35, 1.05, -2.2],
          posStart: [4.8, 0.72, 3.95],
          posEnd: [1.1, 1.48, 3.35],
          localF: lf,
          durF: df,
          fovStart: formatFov(88, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 88 }
      ),
  },
  {
    // Shot 9 (948..FRAMES): LOOP END — soaring 360° infinite-world crane boom descending into f0 chase framing!
    id: "s09_crane_loop_end",
    f0: F_LOOP_END,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [1.2, 0.6, 0.8],
          heightStart: 7.4,
          heightEnd: 1.85,
          radiusStart: 10.5,
          radiusEnd: 5.8,
          azStart: 0.62,
          azEnd: -0.35,
          targetStart: [1.5, 0.9, 0.6],
          targetEnd: [2.6, 1.0, 2.15],
          localF: lf,
          durF: df,
          fovStart: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(84, WIDTH, HEIGHT),
          curve: "speed_ramp",
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 99 }
      ),
  },
];
