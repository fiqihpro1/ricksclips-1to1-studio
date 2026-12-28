// Studio v8.2 Pro-Director Multi-Axis Smooth-Gimbal Layout for `bentuk_penyelamat_roller_coaster` (9:16 Short, 1080x1920 @ 30fps)
// 17 word-anchored shots, HOOK_CUT=34 (<40), MAX_SHOT<=160f (<=180f), strong side/angle contrast between cuts,
// >= 7 ProCinemaCamera primitives (camCraneBoom, camOrbitSweep, camFollowTarget, camZoomPunch, camSpeedRampMove, camWormEyeReveal, camFirstPersonPOV, camDutchTilt),
// seamless fLast -> f0 return!
import {
  camLowHero,
  formatFov,
  type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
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
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 60.44) * FPS) + 6);

// Exact word-anchored markers (`audio/words.json`)
export const F_HOOK_CUT = 34;
export const F_SOALNYA = 101;
export const F_MOCKER_START = 224;
export const F_MOCKER_END = 274;
export const F_OLD_PARK = 277;
export const F_WALK_FRONT = 401;
export const F_RECORD_SCRATCH = 499;
export const F_CRASH = 548;
export const F_SPLAT = 562;
export const F_BYSTANDER = 613;
export const F_BOARD_SHOW = 703;
export const F_BOARD_FLIP = 756;
export const F_QUESTION = 808;
export const F_CUTAWAY_F0 = 887;
export const F_CUTAWAY_F1 = 1376;
export const F_TECH_START = 1376;
export const F_TECH_END = 1442;
export const F_SAFE_STD = 1442;
export const F_HIGH_FIVE = 1580;
export const F_LOOP_START = 1702;

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
  skyPreset?: "golden_hour" | "vivid_day" | "night_storm";
}

// Exact shared opening / closing pose for tight loop seam!
const HOOK_TARGET: [number, number, number] = [0.05, 1.48, -1.65];
const HOOK_RADIUS = 8.45;
const HOOK_AZ = -0.10;
const HOOK_EYE_RISE = 0.56;

export const SHOTS: StoryShot[] = [
  // 1. f0..f34: Hero wide framing BOTH giant red circular & green clothoid loops + cast + gauge!
  {
    id: "s01_hook_low_hero",
    f0: 0,
    f1: F_HOOK_CUT,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLowHero(HOOK_TARGET, HOOK_RADIUS, HOOK_AZ, 0.14, lf, df, {
          floorY: FLOOR_Y,
          eyeRise: HOOK_EYE_RISE,
          fov: formatFov(86, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 11 }
      ),
  },
  // 2. f34..f101: Sharp right-angle push comparing red circular vs green teardrop loop!
  {
    id: "s02_hook_loop_compare",
    f0: F_HOOK_CUT,
    f1: F_SOALNYA,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camSpeedRampMove({
          pos0: [3.25, 2.35, 3.85],
          pos1: [1.55, 2.15, 2.95],
          target0: [-0.35, 1.85, -2.35],
          target1: [1.45, 2.05, -2.35],
          fov0: formatFov(84, WIDTH, HEIGHT),
          fov1: formatFov(78, WIDTH, HEIGHT),
          localF: lf,
          durF: df,
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 15 }
      ),
  },
  // 3. f101..f224: Worm's-eye reveal past Teknisi & G-Force Gauge (12G vs 4G)!
  {
    id: "s03_soalnya_gauge",
    f0: F_SOALNYA,
    f1: F_MOCKER_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWormEyeReveal({
          focus: [-3.15, 1.65, 0.25],
          posStart: [-5.15, 0.72, 3.65],
          posEnd: [-3.95, 1.32, 3.25],
          localF: lf,
          durF: df,
          fovStart: formatFov(82, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 21 }
      ),
  },
  // 4. f224..f277: Tight close orbit on cocky Penumpang mocking the teardrop loop!
  {
    id: "s04_mocker_close",
    f0: F_MOCKER_START,
    f1: F_OLD_PARK,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camOrbitSweep({
            center: [-0.95, 1.12, 1.15],
            azStart: 0.65,
            azEnd: 0.08,
            radiusStart: 2.35,
            radiusEnd: 2.05,
            heightStart: 0.34,
            heightEnd: 0.16,
            localF: lf,
            durF: df,
            fovStart: formatFov(72, WIDTH, HEIGHT),
            fovEnd: formatFov(66, WIDTH, HEIGHT),
          }),
          lf,
          18,
          { mode: "zoom_in", punchFrac: 0.15, fovDelta: -6 }
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 29 }
      ),
  },
  // 5. f277..f401: High crane sweep framing the red circular loop & vintage amusement-park plaza!
  {
    id: "s05_old_park_crane",
    f0: F_OLD_PARK,
    f1: F_WALK_FRONT,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [-1.85, 1.25, -2.0],
          heightStart: 4.15,
          heightEnd: 1.75,
          radiusStart: 6.45,
          radiusEnd: 4.85,
          azStart: -0.75,
          azEnd: -0.18,
          localF: lf,
          durF: df,
          fovStart: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 35 }
      ),
  },
  // 6. f401..f499: Front-side tracking shot as Penumpang strides confidently toward test cart barrier!
  {
    id: "s06_walk_to_cart",
    f0: F_WALK_FRONT,
    f1: F_RECORD_SCRATCH,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [-0.65, 0.5, 1.1],
          offsetStart: [1.85, 1.22, 2.75],
          offsetEnd: [0.95, 1.05, 2.45],
          lookLiftY: 0.65,
          localF: lf,
          durF: df,
          fovStart: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 41 }
      ),
  },
  // 7. f499..f613: Record Scratch + Dutch Tilt + Impact Shake -> test bumper cart slam, cap detach, cone kick, fall & soul_exit!
  {
    id: "s07_crash_and_fall",
    f0: F_RECORD_SCRATCH,
    f1: F_BYSTANDER,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        camDutchTilt(
          withSmoothGimbal(
            camZoomPunch(
              camSpeedRampMove({
                pos0: [-1.45, 1.68, 4.15],
                pos1: [0.55, 1.35, 3.65],
                target0: [-0.45, 0.85, 0.65],
                target1: [0.15, 0.72, 1.15],
                fov0: formatFov(82, WIDTH, HEIGHT),
                fov1: formatFov(78, WIDTH, HEIGHT),
                localF: lf,
                durF: df,
              }),
              lf,
              F_CRASH - F_RECORD_SCRATCH,
              { mode: "zoom_in", punchFrac: 0.14, fovDelta: -6 }
            ),
            gf,
            { amp: 0.005, rollAmp: 0, freq: 0.022, seed: 53 }
          ),
          -3.5,
          3.5,
          lf,
          df
        ),
        gf,
        F_SPLAT,
        { durF: 10, ampM: 0.08, rollDeg: 1.5 }
      ),
  },
  // 8. f613..f703: Authentic First-Person POV (`camFirstPersonPOV`) past Warga's REC phone & 0/10 scorecard!
  {
    id: "s08_bystander_pov",
    f0: F_BYSTANDER,
    f1: F_BOARD_SHOW,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFirstPersonPOV({
          eyePos: [1.15, 1.18, 3.15],
          focusStart: [1.85, 1.18, 1.48],
          focusEnd: [1.72, 1.24, 1.42],
          localF: lf,
          durF: df,
          fovStart: formatFov(74, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 61 }
      ),
  },
  // 9. f703..f808: Unobstructed right-side frontal push onto "HARI TANPA PATAH" board slamming 1 -> 0!
  {
    id: "s09_zero_days_slam",
    f0: F_BOARD_SHOW,
    f1: F_QUESTION,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camSpeedRampMove({
            pos0: [5.95, 2.35, 5.25],
            pos1: [4.65, 1.82, 4.15],
            target0: [4.35, 1.72, 0.85],
            target1: [4.35, 1.72, 0.85],
            fov0: formatFov(84, WIDTH, HEIGHT),
            fov1: formatFov(72, WIDTH, HEIGHT),
            localF: lf,
            durF: df,
          }),
          lf,
          F_BOARD_FLIP - F_BOARD_SHOW,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -6 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 67 }
      ),
  },
  // 10. f808..f887: Sharp left frontal shot onto Blueprint Poster Easel (clear of gauge stanchion!)
  {
    id: "s10_blueprint_easel",
    f0: F_QUESTION,
    f1: F_CUTAWAY_F0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camSpeedRampMove({
          pos0: [-5.25, 1.68, 2.15],
          pos1: [-4.85, 1.56, 1.25],
          target0: [-4.35, 1.54, -1.05],
          target1: [-4.35, 1.54, -1.05],
          fov0: formatFov(74, WIDTH, HEIGHT),
          fov1: formatFov(62, WIDTH, HEIGHT),
          localF: lf,
          durF: df,
        }),
        gf,
        { amp: 0.003, rollAmp: 0, freq: 0.018, seed: 71 }
      ),
  },
  // 11. f887..f1043: CUTAWAY 1 — Wide establishing showing BOTH stacked 3D loops inside engineering bay!
  {
    id: "s11_cutaway_wide",
    f0: F_CUTAWAY_F0,
    f1: 1043,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [0.65, 3.65, 9.15],
        pos1: [-0.45, 3.35, 7.65],
        target0: [0.0, 3.35, 0.25],
        target1: [0.0, 3.45, 0.25],
        fov0: formatFov(82, WIDTH, HEIGHT),
        fov1: formatFov(76, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
      }),
  },
  // 12. f1043..f1205: CUTAWAY 2 — Sharp opposite-side tight close on TOP red circular loop & pulsing 12G spike!
  {
    id: "s12_cutaway_circle_12g",
    f0: 1043,
    f1: 1205,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camOrbitSweep({
        center: [0.0, 4.75, 0.25],
        azStart: 0.52,
        azEnd: -0.28,
        radiusStart: 6.25,
        radiusEnd: 5.65,
        heightStart: 0.55,
        heightEnd: 0.15,
        localF: lf,
        durF: df,
        fovStart: formatFov(76, WIDTH, HEIGHT),
        fovEnd: formatFov(72, WIDTH, HEIGHT),
      }),
  },
  // 13. f1205..f1376: CUTAWAY 3 — Wide pullback comparing RED 12G spike vs GREEN 4G clothoid below!
  {
    id: "s13_cutaway_clothoid_4g",
    f0: 1205,
    f1: F_CUTAWAY_F1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [-0.85, 2.55, 7.85],
        pos1: [0.65, 3.35, 8.95],
        target0: [0.0, 2.35, 0.25],
        target1: [0.0, 3.25, 0.25],
        fov0: formatFov(80, WIDTH, HEIGHT),
        fov1: formatFov(84, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
      }),
  },
  // 14. f1376..f1442: Close on calm deadpan Teknisi explaining the teardrop design!
  {
    id: "s14_tech_explain",
    f0: F_TECH_START,
    f1: F_SAFE_STD,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [-2.35, 1.18, 1.25],
          azStart: -0.45,
          azEnd: 0.28,
          radiusStart: 2.35,
          radiusEnd: 2.05,
          heightStart: 0.24,
          heightEnd: 0.14,
          localF: lf,
          durF: df,
          fovStart: formatFov(72, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 83 }
      ),
  },
  // 15. f1442..f1580: Smooth sweep highlighting the GREEN clothoid loop & speeding cart smoothly around apex!
  {
    id: "s15_clothoid_hero_sweep",
    f0: F_SAFE_STD,
    f1: F_HIGH_FIVE,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [2.05, 1.85, -2.15],
          azStart: -0.68,
          azEnd: 0.35,
          radiusStart: 5.55,
          radiusEnd: 5.15,
          heightStart: 0.95,
          heightEnd: 0.55,
          localF: lf,
          durF: df,
          fovStart: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 89 }
      ),
  },
  // 16. f1580..f1702: Celebration high-five (`Char<->Char` contact!) between Teknisi & recovered Penumpang!
  {
    id: "s16_celebrate_high_five",
    f0: F_HIGH_FIVE,
    f1: F_LOOP_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camSpeedRampMove({
            pos0: [-1.85, 1.55, 3.85],
            pos1: [-1.35, 1.38, 3.25],
            target0: [-1.55, 1.15, 1.15],
            target1: [-1.55, 1.15, 1.15],
            fov0: formatFov(78, WIDTH, HEIGHT),
            fov1: formatFov(72, WIDTH, HEIGHT),
            localF: lf,
            durF: df,
          }),
          lf,
          16,
          { mode: "zoom_in", punchFrac: 0.12, fovDelta: -5 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 97 }
      ),
  },
  // 17. f1702..f1819: Soaring crane boom sweeping back seamlessly to exact f0 framing!
  {
    id: "s17_crane_loop_return",
    f0: F_LOOP_START,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: HOOK_TARGET,
          heightStart: 3.4,
          heightEnd: HOOK_EYE_RISE - HOOK_TARGET[1] + FLOOR_Y,
          radiusStart: 8.6,
          radiusEnd: HOOK_RADIUS,
          azStart: 0.58,
          azEnd: HOOK_AZ,
          targetStart: [0.15, 1.58, -1.75],
          targetEnd: HOOK_TARGET,
          localF: lf,
          durF: df,
          fovStart: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(86, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 107 }
      ),
  },
];
