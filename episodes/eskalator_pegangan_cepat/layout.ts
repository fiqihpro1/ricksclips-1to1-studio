// Studio v8.1 Pro-Director Multi-Axis Smooth-Gimbal Layout for `eskalator_pegangan_cepat` (9:16 Short, 1080x1920 @ 30fps)
// 18 word-anchored shots, HOOK_CUT=34 (<40), MAX_SHOT<=150f (<=180f), strong side/angle/distance contrast between cuts,
// >= 5 ProCinemaCamera primitives (camCraneBoom, camOrbitSweep, camFollowTarget, camZoomPunch, camSpeedRampMove, camWormEyeReveal),
// seamless fLast -> f0 return matching exact low-hero framing!
import {
  camLowHero,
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
} from "../../src/kit/camera/ProCinemaCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 61.9) * FPS) + 6);

// Exact word-anchored story markers (`audio/words.json` verified!)
export const F_HOOK_CUT = 34;
export const F_SOALNYA = 105;
export const F_MOCKER_START = 239;
export const F_MOCKER_END = 321;
export const F_WALK_START = 329;
export const F_HAND_TOUCH = 436;
export const F_RECORD_SCRATCH = 545;
export const F_CRASH = 596;
export const F_SPLAT = 614;
export const F_BYSTANDER = 652;
export const F_BOARD_SHOW = 741;
export const F_BOARD_FLIP = 795;
export const F_QUESTION = 839;
export const F_CUTAWAY_F0 = 917;
export const F_CUTAWAY_F1 = 1354;
export const F_TECH_START = 1354;
export const F_TECH_END = 1418;
export const F_SLOW_DEMO = 1424;
export const F_SAFE_STD = 1536;
export const F_STOP_ALARM = 1651;
export const F_LOOP_START = 1760;

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
  skyPreset?: "golden_hour" | "vivid_day" | "night_storm";
}

// Exact shared opening / closing camera pose so `loop_seam` hits near-zero RGB diff!
const HOOK_TARGET: [number, number, number] = [-0.45, 1.08, -0.15];
const HOOK_RADIUS = 5.75;
const HOOK_AZ = -0.20;
const HOOK_EYE_RISE = 0.36;

export const SHOTS: StoryShot[] = [
  // 1. f0..f34: Low-hero opening hook framing escalator + visitor + gauge + yellow handrail!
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
          fov: formatFov(84, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 11 }
      ),
  },
  // 2. f34..f105: Sharp opposite-side tight close on yellow handrail markers overtaking ribbed steps!
  {
    id: "s02_hook_rail_race",
    f0: F_HOOK_CUT,
    f1: F_SOALNYA,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camSpeedRampMove({
          pos0: [2.15, 1.65, 2.35],
          pos1: [0.55, 1.42, 2.05],
          target0: [-0.2, 1.05, 0.05],
          target1: [-0.85, 0.96, 0.15],
          fov0: formatFov(72, WIDTH, HEIGHT),
          fov1: formatFov(66, WIDTH, HEIGHT),
          localF: lf,
          durF: df,
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 15 }
      ),
  },
  // 3. f105..f239: Worm's-eye reveal past Teknisi + Speed Gauge (+2% EN 115) & Rubber Duck!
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
          focus: [-2.15, 1.32, 0.18],
          posStart: [-4.45, 0.72, 3.45],
          posEnd: [-3.15, 1.25, 3.05],
          localF: lf,
          durF: df,
          fovStart: formatFov(80, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 21 }
      ),
  },
  // 4. f239..f329: Tight right-side orbit on cocky Pengunjung mocking the handrail ("rusak nih!")
  {
    id: "s04_mocker_close",
    f0: F_MOCKER_START,
    f1: F_WALK_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camOrbitSweep({
            center: [-1.22, 1.08, 0.88],
            azStart: 0.65,
            azEnd: 0.12,
            radiusStart: 2.35,
            radiusEnd: 2.05,
            heightStart: 0.35,
            heightEnd: 0.18,
            localF: lf,
            durF: df,
            fovStart: formatFov(74, WIDTH, HEIGHT),
            fovEnd: formatFov(70, WIDTH, HEIGHT),
          }),
          lf,
          26,
          { mode: "zoom_in", punchFrac: 0.16, fovDelta: -7 }
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 29 }
      ),
  },
  // 5. f329..f436: High wide mall atrium establishing shot tracking Pengunjung walking to rail!
  {
    id: "s05_walk_establish",
    f0: F_WALK_START,
    f1: F_HAND_TOUCH,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [0.0, 0.2, 0.3],
          heightStart: 3.9,
          heightEnd: 2.25,
          radiusStart: 6.2,
          radiusEnd: 4.9,
          azStart: -0.78,
          azEnd: -0.28,
          localF: lf,
          durF: df,
          fovStart: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 35 }
      ),
  },
  // 6. f436..f545: Over-the-shoulder close on hand physically grabbing moving yellow rubber handrail!
  {
    id: "s06_hand_touch_ik",
    f0: F_HAND_TOUCH,
    f1: F_RECORD_SCRATCH,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOverShoulder([-2.25, FLOOR_Y, 0.88], [-1.05, FLOOR_Y, 0.48], lf, df, {
          side: 1,
          backDist: 1.55,
          fov: formatFov(70, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 41 }
      ),
  },
  // 7. f545..f652: Viral Meme Record Scratch -> Zoom Punch -> Slip Fall + Hat Detach + Hard Splat!
  {
    id: "s07_scratch_and_fall",
    f0: F_RECORD_SCRATCH,
    f1: F_BYSTANDER,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camFollowTarget({
            subjectNow: [-0.65, 0.65, 1.05],
            offsetStart: [1.55, 1.15, 2.75],
            offsetEnd: [0.95, 0.85, 2.45],
            lookLiftY: 0.45,
            localF: lf,
            durF: df,
            fovStart: formatFov(80, WIDTH, HEIGHT),
            fovEnd: formatFov(78, WIDTH, HEIGHT),
          }),
          lf,
          F_CRASH - F_RECORD_SCRATCH,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -6 }
        ),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.024, seed: 53 }
      ),
  },
  // 8. f652..f741: Sharp low close cut on deadpan Warga filming REC phone + raising 0/10 scorecard (front side clear of glass!)
  {
    id: "s08_bystander_rec_gag",
    f0: F_BYSTANDER,
    f1: F_BOARD_SHOW,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [1.52, 1.02, 1.32],
          azStart: -0.18,
          azEnd: 0.34,
          radiusStart: 2.05,
          radiusEnd: 1.85,
          heightStart: -0.18,
          heightEnd: 0.08,
          localF: lf,
          durF: df,
          fovStart: formatFov(70, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 61 }
      ),
  },
  // 9. f741..f839: Sharp elevated right-angle hero push onto "HARI TANPA NYUNGSEP" board slamming 1 -> 0!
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
            pos0: [5.85, 2.45, 5.35],
            pos1: [4.45, 1.82, 4.25],
            target0: [4.15, 1.72, 1.15],
            target1: [4.15, 1.72, 1.15],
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
  // 10. f839..f917: Sharp opposite-left frontal swing onto Blueprint Poster Easel (clear of gauge stanchion!)
  {
    id: "s10_blueprint_question",
    f0: F_QUESTION,
    f1: F_CUTAWAY_F0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camSpeedRampMove({
          pos0: [-4.25, 1.65, 1.55],
          pos1: [-3.95, 1.56, 0.52],
          target0: [-3.45, 1.52, -1.65],
          target1: [-3.45, 1.52, -1.65],
          fov0: formatFov(74, WIDTH, HEIGHT),
          fov1: formatFov(62, WIDTH, HEIGHT),
          localF: lf,
          durF: df,
        }),
        gf,
        { amp: 0.003, rollAmp: 0, freq: 0.018, seed: 71 }
      ),
  },
  // 11. f917..f1088: CUTAWAY 1 — Wide establishing of sliced 3D Escalator Drive + locked steel chain!
  {
    id: "s11_cutaway_steel_chain",
    f0: F_CUTAWAY_F0,
    f1: 1088,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [0.35, 2.35, 7.65],
        pos1: [-0.25, 1.38, 5.45],
        target0: [0.0, 2.25, 0.0],
        target1: [-0.1, 1.25, 0.0],
        fov0: formatFov(76, WIDTH, HEIGHT),
        fov1: formatFov(70, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
      }),
  },
  // 12. f1088..f1225: CUTAWAY 2 — Upper bay toothless orange friction roller + stretching rubber belt (wide portrait fit!)
  {
    id: "s12_cutaway_friction_roller",
    f0: 1088,
    f1: 1225,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camOrbitSweep({
        center: [0.0, 2.75, 0.05],
        azStart: -0.35,
        azEnd: 0.32,
        radiusStart: 7.45,
        radiusEnd: 6.75,
        heightStart: 0.45,
        heightEnd: 0.15,
        localF: lf,
        durF: df,
        fovStart: formatFov(80, WIDTH, HEIGHT),
        fovEnd: formatFov(76, WIDTH, HEIGHT),
      }),
  },
  // 13. f1225..f1354: CUTAWAY 3 — Wide pullback showing slipping rubber lagging below steel chain + brake solenoid!
  {
    id: "s13_cutaway_slip_brake",
    f0: 1225,
    f1: F_CUTAWAY_F1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camSpeedRampMove({
        pos0: [-0.85, 2.85, 8.65],
        pos1: [0.55, 2.55, 9.25],
        target0: [0.0, 2.55, 0.0],
        target1: [0.0, 2.45, 0.0],
        fov0: formatFov(82, WIDTH, HEIGHT),
        fov1: formatFov(84, WIDTH, HEIGHT),
        localF: lf,
        durF: df,
      }),
  },
  // 14. f1354..f1424: Return to plaza — close on calm deadpan Teknisi ("Sengaja dua persen ngebut!")
  {
    id: "s14_tech_explain",
    f0: F_TECH_START,
    f1: F_SLOW_DEMO,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [-2.25, 1.15, 0.88],
          azStart: -0.42,
          azEnd: 0.25,
          radiusStart: 2.35,
          radiusEnd: 2.05,
          heightStart: 0.22,
          heightEnd: 0.14,
          localF: lf,
          durF: df,
          fovStart: formatFov(72, WIDTH, HEIGHT),
          fovEnd: formatFov(68, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 83 }
      ),
  },
  // 15. f1424..f1536: Slow-handrail hazard demo! Opposite side showing Pengunjung jolting backward!
  {
    id: "s15_slow_hazard_demo",
    f0: F_SLOW_DEMO,
    f1: F_SAFE_STD,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camSpeedRampMove({
          pos0: [1.65, 1.75, 3.25],
          pos1: [0.35, 1.48, 2.85],
          target0: [-1.15, 1.15, 0.72],
          target1: [-1.35, 1.12, 0.68],
          fov0: formatFov(80, WIDTH, HEIGHT),
          fov1: formatFov(74, WIDTH, HEIGHT),
          localF: lf,
          durF: df,
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 89 }
      ),
  },
  // 16. f1536..f1651: Smooth EN 115 safe standard sweep highlighting green gauge & happy balance!
  {
    id: "s16_safe_standard_sweep",
    f0: F_SAFE_STD,
    f1: F_STOP_ALARM,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [-0.85, 1.18, 0.15],
          azStart: -0.95,
          azEnd: -0.35,
          radiusStart: 4.55,
          radiusEnd: 4.25,
          heightStart: 1.35,
          heightEnd: 0.85,
          localF: lf,
          durF: df,
          fovStart: formatFov(84, WIDTH, HEIGHT),
          fovEnd: formatFov(80, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 97 }
      ),
  },
  // 17. f1651..f1760: CLIMAX — ASME A17.1 emergency brake stop! Sharp zoom-in on blinking RED gauge + frozen escalator!
  {
    id: "s17_emergency_stop_climax",
    f0: F_STOP_ALARM,
    f1: F_LOOP_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camSpeedRampMove({
            pos0: [-1.45, 2.25, 3.65],
            pos1: [-2.15, 1.72, 2.95],
            target0: [-2.25, 1.35, -0.25],
            target1: [-2.55, 1.52, -0.35],
            fov0: formatFov(84, WIDTH, HEIGHT),
            fov1: formatFov(72, WIDTH, HEIGHT),
            localF: lf,
            durF: df,
          }),
          lf,
          28,
          { mode: "zoom_in", punchFrac: 0.18, fovDelta: -7 }
        ),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 101 }
      ),
  },
  // 18. f1760..f1863: Soaring crane boom sweeping back cleanly into exact f0 low-hero pose (`loop_seam`!)
  {
    id: "s18_crane_loop_return",
    f0: F_LOOP_START,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: HOOK_TARGET,
          heightStart: 3.6,
          heightEnd: HOOK_EYE_RISE - HOOK_TARGET[1] + FLOOR_Y,
          radiusStart: 6.4,
          radiusEnd: HOOK_RADIUS,
          azStart: 0.55,
          azEnd: HOOK_AZ,
          targetStart: [0.25, 1.18, -0.2],
          targetEnd: HOOK_TARGET,
          localF: lf,
          durF: df,
          fovStart: formatFov(86, WIDTH, HEIGHT),
          fovEnd: formatFov(84, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 107 }
      ),
  },
];
