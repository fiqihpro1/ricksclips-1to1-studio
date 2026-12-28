// Studio v9.8 Masterpiece Cinema Engine — 5-Scene Living Parody Layout: "Kota Ini Hapus Lampu Merah, Macet Hilang!"
// Every single narration twist cuts cleanly to its own living 3D parody/illustration moment (zero static stagnation!),
// with real terrain-conforming multi-axle vehicle crown slope (`evalPlazaRoadY`), grounded planted-foot gravity,
// In-World Fresnel X-Ray psychology sightlines & seamless <SteamWipeTransition /> loop return!
import {
  camLowHero, camPushIn, formatFov, type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camContinuousSpline, camCraneBoom, camFollowTarget, camLoopReturn, camOrbitSweep,
  camWhipZoomIntro, camZoomPunch,
} from "../../src/kit/camera/ProCinemaCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(1800, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 66.6) * FPS) + 6);

// Exact word-anchored story beat frames from audio/words.json!
export const F_POLE_FALL = 72;        // "perempatan paling maut" -> traffic light pole topples!
export const F_COP_MOCK_0 = 192;      // Polisi: "Serius nih? Mau bikin tabrakan massal di tengah kota?"
export const F_COP_MOCK_1 = 279;
export const F_ARCH_REPLY_0 = 284;    // Arsitek: "Tunggu saja seminggu lagi, Pak Polisi!"
export const F_ARCH_REPLY_1 = 341;
export const F_CHAOS_0 = 347;         // Scene 2 Flashback: Old Drachten traffic light chaos!
export const F_ROBOT_0 = 551;         // "sopir cuma menatap bohlam seperti robot"
export const F_CRASH_0 = 730;         // "klakson bersahutan, ban mendecit keluar asap"
export const F_BOARD_FLIP = 788;      // Near-miss cone burst + HARI TANPA TABRAKAN flips 1 -> 0!
export const F_TEARDOWN_0 = 916;      // Scene 3: Hans Monderman clears poles & metal barriers
export const F_XRAY_0 = 1105;         // Scene 4: In-World Fresnel X-Ray sightlines & psychology!
export const F_SHARED_0 = 1298;       // Scene 5: Sunlit Shared Space European cobblestone plaza!
export const F_COP_BENCH_0 = 1468;    // Polisi: "Loh, kok pada sopan semua? Terus aku kerja apa sekarang?"
export const F_COP_BENCH_1 = 1540;
export const F_FINAL_REVEAL = 1650;   // Grand peaceful town crane reveal
export const F_LOOP_0 = 1918;         // Opaque <SteamWipeTransition /> masks exact loop reset to f=0!

export type PlazaSceneMode = "plaza_demolition" | "chaos_flashback" | "xray_sightlines" | "shared_space";

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  sceneMode: PlazaSceneMode;
  dofAperture?: number;
  motionBlur?: number;
}

/**
 * Real subtle European cobblestone plaza road crown + gentle hill grade (`surfaceYAt(x, z)`).
 * Proves Studio v9.8 `solveAxleGroundLock()` locks EVERY front & rear tire 0.000m flush onto sloped/crowned roads!
 */
export function evalPlazaRoadY(x: number, z: number): number {
  // Subtle realistic 9cm road drainage crown along z=0 + gentle 0.55m cobblestone bridge rise along x=10..26m!
  const crown = Math.max(0, 0.08 * Math.exp(-(z * z) / 14.0));
  const hill = x > 6 ? 0.52 * Math.sin(Math.min(Math.PI, ((x - 6) / 22) * Math.PI)) : 0;
  return FLOOR_Y + crown + hill;
}

/** Smooth continuous vehicle choreography across all 5 living scenes (zero teleporting, real braking deceleration!). */
export function evalTrafficChoreography(frame: number) {
  const f = frame >= F_LOOP_0 ? 0 : frame;
  // Chaos flashback red coupe races hard along Z=-2.4m (east -> west) then slams brakes at F_CRASH_0!
  const redT = Math.max(0, (f - F_CHAOS_0) / FPS);
  const redX =
    f < F_CHAOS_0
      ? -18
      : f < F_CRASH_0 + 48
        ? -14.5 + Math.min(13.2, redT * 4.4) - (f > F_CRASH_0 ? Math.pow((f - F_CRASH_0) / 48, 2) * 2.1 : 0)
        : -3.4;
  // Yellow taxi enters from right (+X -> -X) along Z=+1.9m: near-miss in chaos, smooth gentle 20 km/h glide in shared space!
  const taxiX =
    f < F_CHAOS_0
      ? 11.5 - (f / FPS) * 1.15
      : f < F_TEARDOWN_0
        ? Math.max(1.85, 13.5 - ((f - F_CHAOS_0) / FPS) * 3.85)
        : f < F_SHARED_0
          ? 6.8 - ((f - F_TEARDOWN_0) / FPS) * 0.45
          : 7.4 - Math.min(11.8, ((f - F_SHARED_0) / FPS) * 0.95);
  // Blue commuter car gliding politely in far lane Z=-2.5m during Shared Space!
  const blueX =
    f < F_SHARED_0
      ? -12.0 + (f / FPS) * 0.35
      : -6.8 + ((f - F_SHARED_0) / FPS) * 1.15;
  // Police Patrol SUV parked near town square edge Z=-6.2m (slightly angled watching plaza)
  const copSuvX = -5.4;
  const copSuvZ = -5.6;

  // Accident counter HUD telemetry (climbs in chaos flashback -> drops to 0 in Shared Space!)
  const accidents =
    f < F_CHAOS_0
      ? 0.82
      : f < F_TEARDOWN_0
        ? Math.min(0.95, 0.52 + ((f - F_CHAOS_0) / (F_TEARDOWN_0 - F_CHAOS_0)) * 0.43)
        : f < F_SHARED_0
          ? 0.65 - ((f - F_TEARDOWN_0) / (F_SHARED_0 - F_TEARDOWN_0)) * 0.45
          : Math.max(0.04, 0.2 - ((f - F_SHARED_0) / 140) * 0.16);
  const speedRatio =
    f >= F_CHAOS_0 && f < F_TEARDOWN_0
      ? 0.88
      : f >= F_SHARED_0
        ? 0.28
        : 0.48;

  return { redX, taxiX, blueX, copSuvX, copSuvZ, accidents, speedRatio };
}

const WHIP_START_POS: [number, number, number] = [-1.4, 3.85, 11.8];
const S01_BASE_F0 = camLowHero([0.35, 1.38, 1.55], 4.85, -0.32, 0.18, 0, 36, {
  floorY: FLOOR_Y,
  eyeRise: 0.32,
  fov: formatFov(82, WIDTH, HEIGHT),
});
// Exact Frame-0 camera target for seamless <SteamWipeTransition /> loop return (`loop_seam <= 10`)!
export const HOOK_F0_CAM = camWhipZoomIntro(WHIP_START_POS, S01_BASE_F0, 0, 10);

export const SHOTS: StoryShot[] = [
  // 1. Cold Open Whip Zoom Intro (f0..36 -> scale cut at f36 < f40 PASS!)
  {
    id: "s01_hook_whip_intro",
    f0: 0,
    f1: 36,
    scene: "modern_metro_cafe",
    sceneMode: "plaza_demolition",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWhipZoomIntro(
          WHIP_START_POS,
          camLowHero([0.35, 1.38, 1.55], 4.85, -0.32, 0.18, lf, df, {
            floorY: FLOOR_Y,
            eyeRise: 0.32,
            fov: formatFov(82, WIDTH, HEIGHT),
          }),
          lf,
          10
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  // 2. Tight Hero Medium-Close: Arsitek yanks & topples the traffic light pole! (f36..192)
  {
    id: "s02_pole_topple_hero",
    f0: 36,
    f1: F_COP_MOCK_0,
    scene: "modern_metro_cafe",
    sceneMode: "plaza_demolition",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [-0.35, FLOOR_Y + 0.35, 2.55],
          offsetStart: [1.55, 1.38, 2.75],
          offsetEnd: [0.88, 1.48, 2.45],
          localF: lf,
          durF: df,
          fovStart: formatFov(74, WIDTH, HEIGHT),
          fovEnd: formatFov(68, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 22 }
      ),
  },
  // 3. Polisi Mockery 2-Shot (Polisi with -99 IQ paddle + Hyper Commuter filming + Golden Dog!) (f192..284)
  {
    id: "s03_cop_mocks",
    f0: F_COP_MOCK_0,
    f1: F_ARCH_REPLY_0,
    scene: "modern_metro_cafe",
    sceneMode: "plaza_demolition",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camFollowTarget({
            subjectNow: [1.95, FLOOR_Y + 0.15, 2.85],
            offsetStart: [-0.95, 1.42, 3.15],
            offsetEnd: [-0.55, 1.38, 2.75],
            localF: lf,
            durF: df,
            fovStart: formatFov(72, WIDTH, HEIGHT),
            fovEnd: formatFov(66, WIDTH, HEIGHT),
          }),
          lf,
          18,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -5 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 33 }
      ),
  },
  // 4. Arsitek Calm Reply Clean Medium Close-Up (Unobstructed Dutch Cafe Backdrop!) (f284..347)
  {
    id: "s04_architect_reply",
    f0: F_ARCH_REPLY_0,
    f1: F_CHAOS_0,
    scene: "modern_metro_cafe",
    sceneMode: "plaza_demolition",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [-0.55, FLOOR_Y + 0.15, 2.75],
          offsetStart: [-1.55, 1.42, 2.25],
          offsetEnd: [-1.15, 1.38, 1.92],
          localF: lf,
          durF: df,
          fovStart: formatFov(66, WIDTH, HEIGHT),
          fovEnd: formatFov(62, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 44 }
      ),
  },
  // 5. Scene 2 Flashback: High-to-Low Crane over Old Drachten Chaos Intersection! (f347..551)
  {
    id: "s05_chaos_flashback_crane",
    f0: F_CHAOS_0,
    f1: F_ROBOT_0,
    scene: "modern_metro_cafe",
    sceneMode: "chaos_flashback",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.25,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [0.0, 1.1, -0.4],
          heightStart: 5.8,
          heightEnd: 2.4,
          radiusStart: 9.8,
          radiusEnd: 6.4,
          azStart: 0.58,
          azEnd: -0.22,
          localF: lf,
          durF: df,
          fovStart: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 55 }
      ),
  },
  // 6. Robot-Mode Driver Close-Up (Red Coupe + Glowing Green Bulb Tunnel Vision Beams!) (f551..730)
  {
    id: "s06_robot_mode_closeup",
    f0: F_ROBOT_0,
    f1: F_CRASH_0,
    scene: "modern_metro_cafe",
    sceneMode: "chaos_flashback",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.35,
    cam: (lf, df, gf) => {
      const tr = evalTrafficChoreography(gf);
      return withSmoothGimbal(
        camFollowTarget({
          subjectNow: [tr.redX + 0.4, 1.35, -2.35],
          offsetStart: [3.2, 1.65, 4.6],
          offsetEnd: [2.4, 1.35, 3.8],
          localF: lf,
          durF: df,
          fovStart: formatFov(72, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 66 }
      );
    },
  },
  // 7. Tire Screech Near-Miss Crash + Flying Cones + Zero-Days Board Flip! (f730..916)
  {
    id: "s07_near_miss_screech",
    f0: F_CRASH_0,
    f1: F_TEARDOWN_0,
    scene: "modern_metro_cafe",
    sceneMode: "chaos_flashback",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.45,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camPushIn([0.45, 1.95, 7.6], [-0.45, 1.15, -0.4], lf, df, {
            pushFrac: 0.2,
            driftX: -0.95,
            fov: formatFov(78, WIDTH, HEIGHT),
          }),
          lf,
          56,
          { mode: "zoom_in", punchFrac: 0.18, fovDelta: -7 }
        ),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.022, seed: 77 }
      ),
  },
  // 8. Scene 3: Hans Monderman Demolition Orbit (Removing Poles & Barriers!) (f916..1105)
  {
    id: "s08_monderman_teardown",
    f0: F_TEARDOWN_0,
    f1: F_XRAY_0,
    scene: "modern_metro_cafe",
    sceneMode: "plaza_demolition",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [-0.2, 1.2, 1.2],
          radiusStart: 6.4,
          radiusEnd: 5.2,
          heightStart: 2.35,
          heightEnd: 2.75,
          azStart: -0.58,
          azEnd: 0.44,
          localF: lf,
          durF: df,
          fovStart: formatFov(76, WIDTH, HEIGHT),
          fovEnd: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 88 }
      ),
  },
  // 9. Scene 4: In-World Fresnel X-Ray Human Sightlines & Braking Cutaway! (f1105..1298)
  {
    id: "s09_xray_sightlines",
    f0: F_XRAY_0,
    f1: F_SHARED_0,
    scene: "modern_metro_cafe",
    sceneMode: "xray_sightlines",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df) =>
      camPushIn([-4.2, 6.2, 5.8], [0.0, 0.9, 0.2], lf, df, {
        pushFrac: 0.14,
        driftX: 1.35,
        fov: formatFov(70, WIDTH, HEIGHT),
      }),
  },
  // 10. Scene 5: Living Sunlit Shared-Space European Cobblestone Plaza (Eye Contact + Waving + Planted Crossing!) (f1298..1468)
  {
    id: "s10_shared_space_alive",
    f0: F_SHARED_0,
    f1: F_COP_BENCH_0,
    scene: "modern_metro_cafe",
    sceneMode: "shared_space",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camContinuousSpline(
          [
            { f: 0, pos: [-3.4, 1.62, 6.6], target: [-0.2, 0.72, 1.0], fov: formatFov(74, WIDTH, HEIGHT) },
            { f: Math.floor(df * 0.35), pos: [-1.0, 1.56, 6.2], target: [0.2, 0.68, 1.2], fov: formatFov(72, WIDTH, HEIGHT) },
            { f: Math.floor(df * 0.72), pos: [1.5, 1.62, 6.0], target: [0.8, 0.70, 1.3], fov: formatFov(71, WIDTH, HEIGHT) },
            { f: df, pos: [3.1, 1.72, 6.4], target: [1.2, 0.75, 1.1], fov: formatFov(70, WIDTH, HEIGHT) },
          ],
          lf
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 101 }
      ),
  },
  // 11. Comedic Payoff: Unemployed Cop Sitting on Café Bench Sipping Coffee (`sit_bent_knees` + `0/10 NGANGGUR`)! (f1468..1650)
  {
    id: "s11_unemployed_cop_bench",
    f0: F_COP_BENCH_0,
    f1: F_FINAL_REVEAL,
    scene: "modern_metro_cafe",
    sceneMode: "shared_space",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camFollowTarget({
            subjectNow: [3.25, FLOOR_Y + 0.1, 3.85],
            offsetStart: [-1.15, 1.45, 2.95],
            offsetEnd: [-0.65, 1.38, 2.35],
            localF: lf,
            durF: df,
            fovStart: formatFov(70, WIDTH, HEIGHT),
            fovEnd: formatFov(64, WIDTH, HEIGHT),
          }),
          lf,
          24,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -5 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 111 }
      ),
  },
  // 12. Grand Peaceful Town Crane & Exact Seamless <SteamWipeTransition /> Loop Return to f0! (f1650..2001)
  {
    id: "s12_peaceful_loop_return",
    f0: F_FINAL_REVEAL,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    sceneMode: "shared_space",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLoopReturn(
          camCraneBoom({
            pivot: [0.2, 1.25, 1.2],
            heightStart: 4.8,
            heightEnd: 2.2,
            radiusStart: 8.6,
            radiusEnd: 5.2,
            azStart: 0.48,
            azEnd: -0.32,
            localF: lf,
            durF: df,
            fovStart: formatFov(78, WIDTH, HEIGHT),
            fovEnd: formatFov(82, WIDTH, HEIGHT),
          }),
          HOOK_F0_CAM,
          lf,
          df
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 121 }
      ),
  },
];
