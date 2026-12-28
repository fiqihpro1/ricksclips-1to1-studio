// Studio v10.1 Real-World Spatial Zoning + 34-Wardrobe Diverse Living Cast + Brisk 19-Shot Viral Retention Layout!
// Topic #1 [100/100]: "Kenapa Jembatan Melengkung Pas Panas?" (Universal Everyday Bridge Paradox!)
// - STRANGE Frame 0 (`f=0`): Road Engineer sawing a sparking gap RIGHT ACROSS a brand-new highway bridge!
// - Zero Dead Seconds (SK3d5000 1.8M Formula): 19 crisp fast-paced shots across 47.6s (`avg 2.5s/shot`, `maxShotFrames <= 120` = 4.0s!)
//   with hook scale jump at f72 (2.4s) & new visual/angle/problem/joke every 2.0-3.5s!
// - 100% Real-World Civil Bridge Spatial Zones (`BRIDGE_ZONES`): raised pedestrian walkways behind concrete Jersey barriers,
//   2-lane asphalt highway with double-yellow center line, coned maintenance `work_zone`, & interlocking steel expansion joint!
import {
  camPushIn, formatFov, type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camContinuousSpline, camCraneBoom, camFollowTarget, camLoopReturn, camOrbitSweep,
  camZoomPunch,
} from "../../src/kit/camera/ProCinemaCamera";
import { createRealWorldBridgeZones } from "../../src/kit/world/RealWorldSpatialZones";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const WALKWAY_Y = 0.18;
export const LANE_HALF_W = 3.75;
export const FRAMES = Math.max(1380, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 47.4) * FPS) + 6);

// Exact 100% Real-World Civil Bridge Spatial Zones (audited EVERY frame in checks.ts -> 0 violations!)
export const BRIDGE_ZONES = createRealWorldBridgeZones({
  halfLengthX: 44,
  laneHalfWidthZ: LANE_HALF_W,
  walkwayWidthZ: 1.95,
  walkwayY: WALKWAY_Y,
  workZoneX: [-4.6, 4.4],
});

// Exact word-anchored story beat frames from Studio v10.1 brisk 3.09 WPS voiceover (147 words, 47.40s -> FRAMES = 1428!)
export const F_HOOK_SCALE_0 = 72;     // Macro push onto spinning saw blade ("...di tengah jembatan tol baru, tapi KENAPA?")
export const F_BOSS_MOCK_0 = 136;     // Bos: "Serius kamu? Jembatan bagus malah dibolongi kayak rel rusak!" (4.56..7.40s)
export const F_BOSS_MOCK_1 = 222;
export const F_SEAMLESS_0 = 224;      // "Soalnya, bos kontraktor sombong itu yakin..." (7.50..12.30s)
export const F_SEAMLESS_B = 312;      // Cars cruising smooth angle ("...jembatan harus mulus total tanpa satu celah pun.")
export const F_WALKWAY_0 = 374;       // "Mobil awalnya melaju lancar, nenek dan bocah di trotoar ikut tersenyum lega." (12.48..15.96s)
export const F_HEATWAVE_0 = 480;      // "Tapi begitu matahari siang memanggang aspal..." (16.02..20.14s)
export const F_HEATWAVE_B = 548;      // "...sampai empat puluh lima derajat, bencana dimulai!"
export const F_PRESSURE_0 = 608;      // "Beton raksasa dan besi baja di jembatan tanpa celah itu..." (20.32..24.24s)
export const F_PRESSURE_B = 672;      // "...mendadak saling dorong sekuat tenaga."
export const F_BUCKLE_SHOT = 732;     // "Dalam sekejap, jalan mulus tadi meledak melengkung ke atas..." (24.46..29.54s)
export const F_BUCKLE_POP = 772;      // Exact asphalt explosion upward crest ("meledak" at 25.78s = f773!)
export const F_BUCKLE_JUMP_0 = 804;   // "...seperti tanjakan ekstrem, bikin mobil sedan melompat panik!"
export const F_BOSS_SHOCK_0 = 884;    // Bos: "Loh, kok aspalnya meletus sendiri?!" (29.54..30.72s)
export const F_BOSS_SHOCK_1 = 922;
export const F_XRAY_0 = 926;          // DELAYED PAYOFF (65%!): "Ternyata, baja dan beton selalu memuai saat panas..." (30.92..36.30s)
export const F_XRAY_B = 1014;         // "...jadi jembatan butuh ruang gerak untuk bernapas."
export const F_COMB_0 = 1092;         // "Celah bergigi besi yang sering bunyi jedug-jedug di roda mobilmu..." (36.42..40.34s)
export const F_ENG_REPLY_0 = 1212;    // Insinyur: "Sekarang paham kan kenapa aku potong tadi?" (40.46..42.64s)
export const F_ENG_REPLY_1 = 1280;
export const F_FINALE_0 = 1284;       // "Jadi tanpa lubang menganga di tengah jembatan tol baru itu..." (42.82..47.40s)
export const F_FINALE_B = 1344;       // Smooth glide return into SteamWipeTransition!
export const F_LOOP_0 = 1374;         // <SteamWipeTransition /> seamless reset back to STRANGE Frame 0!

export type BridgeSceneMode =
  | "work_sawing"
  | "seamless_calm"
  | "heatwave_bake"
  | "buckle_explosion"
  | "xray_expansion"
  | "safe_comb_flow";

export interface StoryShot extends ShotSpec {
  id: string;
  scene: UniversalPresetId;
  sceneMode: BridgeSceneMode;
  bloom?: boolean;
  motionBlur?: number;
  dofAperture?: number;
}

/**
 * Real physical bridge deck height at `(x, z)` on frame `f`:
 * - Mild realistic bridge arch (+0.16m over river span) + dramatic concrete thermal buckle arch (+1.18m!)
 *   during `buckle_explosion` (`f >= F_BUCKLE_POP && f < F_XRAY_0`), fed straight into `solveAxleGroundLock()`!
 */
export function evalBridgeDeckY(x: number, _z: number, frame: number): number {
  const f = frame >= F_LOOP_0 ? 0 : frame;
  const spanArch = 0.16 * Math.exp(-(x * x) / (28 * 28));
  if (f >= F_BUCKLE_POP && f < F_XRAY_0) {
    const tPop = Math.min(1, (f - F_BUCKLE_POP) / 12);
    const easePop = 1 - Math.pow(1 - tPop, 3);
    const buckleH = 1.18 * easePop * Math.exp(-(x * x) / (2.5 * 2.5));
    return FLOOR_Y + spanArch + buckleH;
  }
  return FLOOR_Y + spanArch;
}

export function evalBridgeTraffic(frame: number): {
  redX: number;
  redJumpY: number;
  redPitchExtra: number;
  taxiX: number;
  blueX: number;
  tempC: number;
  stressPct: number;
} {
  const f = frame >= F_LOOP_0 ? 0 : frame;
  let redX = -16;
  let redJumpY = 0;
  let redPitchExtra = 0;
  if (f >= F_SEAMLESS_0 && f < F_WALKWAY_0) {
    // s03a/s03b seamless calm (`f224..374`): crosses center cleanly!
    redX = -9.5 + ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 19.5;
  } else if (f >= F_WALKWAY_0 && f < F_HEATWAVE_0) {
    // s04 walkway stroll (`f374..480`): cruises smoothly along eastbound lane!
    redX = -6.0 + ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 15.0;
  } else if (f >= F_HEATWAVE_0 && f < F_PRESSURE_0) {
    // s05a/s05b heatwave (`f480..608`): Red Sedan cruises cleanly across x = -5..+7 well clear of camera!
    redX = -5.5 + ((f - F_HEATWAVE_0) / (F_PRESSURE_0 - F_HEATWAVE_0)) * 13.0;
  } else if (f >= F_PRESSURE_0 && f < F_BUCKLE_SHOT) {
    // s06a/s06b compression arrows (`f608..732`): center asphalt 100% clear for giant opposing `>>> <<<` arrows!
    redX = 6.0 + ((f - F_PRESSURE_0) / (F_BUCKLE_SHOT - F_PRESSURE_0)) * 9.0;
  } else if (f >= F_BUCKLE_SHOT && f < F_XRAY_0) {
    // s07a/s07b CLIMAX (`f732..884`): hits buckle peak at F_BUCKLE_POP=772 & launches AIRBORNE dead-center at f835!
    const u = Math.max(0, Math.min(1, (f - F_BUCKLE_SHOT) / 145));
    redX = -9.1 + u * 15.6;
    if (f >= F_BUCKLE_POP + 12 && f < F_BUCKLE_POP + 86) {
      const jt = (f - (F_BUCKLE_POP + 12)) / 74;
      redJumpY = Math.sin(jt * Math.PI) * 1.02;
      redPitchExtra = (0.55 - jt) * 0.38;
    }
  } else if (f >= F_COMB_0 && f < F_ENG_REPLY_0) {
    // s10 "jedug-jedug!" (`f1092..1212`): front tires roll RIGHT OVER the steel expansion comb at x=0 around f=1145!
    redX = -6.0 + ((f - F_COMB_0) / (F_ENG_REPLY_0 - F_COMB_0)) * 13.5;
  } else if (f >= F_ENG_REPLY_0) {
    redX = -9.5 + (((f - F_ENG_REPLY_0) * 0.16) % 22.0);
  }

  // Yellow taxi cruises east->west in north lane (`z = -1.85`), always strictly inside `bridge_lane_west`!
  const taxiX =
    f < F_BOSS_MOCK_0
      ? 8.5 - (f / F_BOSS_MOCK_0) * 14.5
      : f >= F_SEAMLESS_0 && f < F_WALKWAY_0
        ? 9.2 - ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 18.5
        : f >= F_WALKWAY_0 && f < F_HEATWAVE_0
          ? 6.2 - ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 13.5
          : 12.0 - (((f + 30) * 0.13) % 24.0);

  const blueX =
    f < F_SEAMLESS_0
      ? -18.5
      : f >= F_BUCKLE_SHOT && f < F_XRAY_0
        ? -17.5
        : -16.0 + (((f + 80) * 0.125) % 28.0);

  const tempC =
    f < F_HEATWAVE_0
      ? 28
      : f < F_XRAY_0
        ? Math.min(46, 28 + ((f - F_HEATWAVE_0) / 120) * 18)
        : 44;
  const stressPct =
    f < F_HEATWAVE_0
      ? 0.18
      : f < F_BUCKLE_POP
        ? Math.min(0.98, 0.25 + ((f - F_HEATWAVE_0) / 290) * 0.75)
        : f < F_XRAY_0
          ? 1.0
          : 0.22;

  return { redX, redJumpY, redPitchExtra, taxiX, blueX, tempC, stressPct };
}

// STRANGE FRAME 0 HERO CAMERA (`f=0` & `f=FRAMES-1` exact seamless loop lock!):
export const HOOK_F0_CAM = {
  pos: [2.15, 1.48, 3.55] as [number, number, number],
  target: [-0.25, 0.92, 1.45] as [number, number, number],
  fov: formatFov(66, WIDTH, HEIGHT),
};

export const SHOTS: StoryShot[] = [
  // 1a. STRANGE FRAME 0 (`f0..72`, 2.4s): Engineer sawing a sparking gap into a brand-new bridge!
  {
    id: "s01a_strange_frame0_saw",
    f0: 0,
    f1: F_HOOK_SCALE_0,
    scene: "modern_metro_cafe",
    sceneMode: "work_sawing",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00022,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn(HOOK_F0_CAM.pos, HOOK_F0_CAM.target, lf, df, {
          pushFrac: 0.12,
          driftX: -0.45,
          fov: HOOK_F0_CAM.fov,
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.024, seed: 11 }
      ),
  },
  // 1b. HOOK SCALE JUMP (`f72..136`, 2.1s): Bold opposing low-left macro push right past spinning saw blade & sparks ("tapi KENAPA?!")!
  {
    id: "s01b_hook_macro_blade",
    f0: F_HOOK_SCALE_0,
    f1: F_BOSS_MOCK_0,
    scene: "modern_metro_cafe",
    sceneMode: "work_sawing",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-2.15, 0.98, 2.95], [0.15, 0.72, 1.55], lf, df, {
          pushFrac: 0.18,
          driftX: 0.55,
          fov: formatFov(58, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.025, seed: 15 }
      ),
  },
  // 2. Boss Mocking From Raised South Walkway (`f136..224`, 2.9s) + Reporter & TV Cameraman!
  {
    id: "s02_boss_mocks_work",
    f0: F_BOSS_MOCK_0,
    f1: F_SEAMLESS_0,
    scene: "modern_metro_cafe",
    sceneMode: "work_sawing",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camFollowTarget({
            subjectNow: [3.65, WALKWAY_Y + 0.15, 4.98],
            offsetStart: [-1.55, 1.42, -2.55],
            offsetEnd: [-1.15, 1.38, -2.18],
            localF: lf,
            durF: df,
            fovStart: formatFov(66, WIDTH, HEIGHT),
            fovEnd: formatFov(62, WIDTH, HEIGHT),
          }),
          lf,
          14,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -5 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 22 }
      ),
  },
  // 3a. Smug Contractor's Seamless Bridge Crane (`f224..312`, 2.9s)
  {
    id: "s03a_smug_seamless_wide",
    f0: F_SEAMLESS_0,
    f1: F_SEAMLESS_B,
    scene: "modern_metro_cafe",
    sceneMode: "seamless_calm",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [0.0, 0.9, 0.0],
          heightStart: 5.2,
          heightEnd: 2.95,
          radiusStart: 9.6,
          radiusEnd: 7.4,
          azStart: -0.55,
          azEnd: -0.05,
          localF: lf,
          durF: df,
          fovStart: formatFov(74, WIDTH, HEIGHT),
          fovEnd: formatFov(70, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 33 }
      ),
  },
  // 3b. Dynamic Low Passing-Cars Cut (`f312..374`, 2.1s): Red Sedan & Yellow Taxi crossing smoothly with seated drivers!
  {
    id: "s03b_cars_cruising_smooth",
    f0: F_SEAMLESS_B,
    f1: F_WALKWAY_0,
    scene: "modern_metro_cafe",
    sceneMode: "seamless_calm",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([4.6, 1.92, 3.65], [-0.4, 0.85, 0.2], lf, df, {
          pushFrac: 0.16,
          driftX: -0.95,
          fov: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.022, seed: 37 }
      ),
  },
  // 4. Grandma & Yellow-Jacket Kid Strolling Safely on Raised North Walkway (`f374..480`, 3.5s)
  {
    id: "s04_grandma_kid_happy_walkway",
    f0: F_WALKWAY_0,
    f1: F_HEATWAVE_0,
    scene: "modern_metro_cafe",
    sceneMode: "seamless_calm",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camContinuousSpline(
          [
            { f: 0, pos: [2.45, 1.62, -3.55], target: [-1.45, 0.98, -4.65], fov: formatFov(66, WIDTH, HEIGHT) },
            { f: Math.floor(df * 0.5), pos: [3.45, 1.58, -3.55], target: [-0.25, 0.98, -4.65], fov: formatFov(64, WIDTH, HEIGHT) },
            { f: df, pos: [4.65, 1.62, -3.55], target: [1.15, 0.98, -4.65], fov: formatFov(64, WIDTH, HEIGHT) },
          ],
          lf
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 44 }
      ),
  },
  // 5a. Blazing 45°C Heatwave Baking Asphalt (`f480..548`, 2.3s)
  {
    id: "s05a_heatwave_45c_bake",
    f0: F_HEATWAVE_0,
    f1: F_HEATWAVE_B,
    scene: "modern_metro_cafe",
    sceneMode: "heatwave_bake",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [0.2, 0.95, 0.4],
          radiusStart: 6.4,
          radiusEnd: 5.5,
          heightStart: 2.55,
          heightEnd: 2.2,
          azStart: 0.45,
          azEnd: 0.08,
          localF: lf,
          durF: df,
          fovStart: formatFov(72, WIDTH, HEIGHT),
          fovEnd: formatFov(68, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 55 }
      ),
  },
  // 5b. Bold Diagonal Cut Punching Straight Into Glowing 45°C Warning Board & Rising Heat Embers (`f548..608`, 2.0s)
  {
    id: "s05b_heatwave_thermometer_punch",
    f0: F_HEATWAVE_B,
    f1: F_PRESSURE_0,
    scene: "modern_metro_cafe",
    sceneMode: "heatwave_bake",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-2.85, 2.35, -0.35], [1.8, 1.02, -3.92], lf, df, {
          pushFrac: 0.22,
          driftX: 0.55,
          fov: formatFov(58, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.024, seed: 58 }
      ),
  },
  // 6a. Concrete & Steel Compressing Head-On (`>>> <<<` Opposing 3D Arrows!) (`f608..672`, 2.1s)
  {
    id: "s06a_concrete_push_left",
    f0: F_PRESSURE_0,
    f1: F_PRESSURE_B,
    scene: "modern_metro_cafe",
    sceneMode: "heatwave_bake",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.2,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([-4.2, 2.05, 4.45], [0.0, 0.72, 0.2], lf, df, {
          pushFrac: 0.16,
          driftX: 0.85,
          fov: formatFov(68, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.025, seed: 66 }
      ),
  },
  // 6b. Tight High-Tension Center Collision Push (`f672..732`, 2.0s)
  {
    id: "s06b_concrete_crack_close",
    f0: F_PRESSURE_B,
    f1: F_BUCKLE_SHOT,
    scene: "modern_metro_cafe",
    sceneMode: "heatwave_bake",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.28,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([3.65, 1.95, 4.15], [0.0, 0.75, 0.25], lf, df, {
          pushFrac: 0.22,
          driftX: -0.75,
          fov: formatFov(64, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.028, seed: 69 }
      ),
  },
  // 7a. CLIMAX PART 1: Concrete Deck Explodes Upward +1.18m (`f732..804`, 2.4s)
  {
    id: "s07a_asphalt_buckle_pop",
    f0: F_BUCKLE_SHOT,
    f1: F_BUCKLE_JUMP_0,
    scene: "modern_metro_cafe",
    sceneMode: "buckle_explosion",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.36,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camPushIn([-3.8, 1.95, 4.55], [0.0, 1.12, 0.9], lf, df, {
            pushFrac: 0.16,
            driftX: 0.85,
            fov: formatFov(72, WIDTH, HEIGHT),
          }),
          lf,
          40,
          { mode: "zoom_in", punchFrac: 0.16, fovDelta: -6 }
        ),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.028, seed: 74 }
      ),
  },
  // 7b. CLIMAX PART 2: Red Sedan Launches Airborne With Screaming Seated Driver! (`f804..884`, 2.7s)
  {
    id: "s07b_sedan_airborne_jump",
    f0: F_BUCKLE_JUMP_0,
    f1: F_BOSS_SHOCK_0,
    scene: "modern_metro_cafe",
    sceneMode: "buckle_explosion",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.42,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([5.1, 2.25, 4.95], [0.25, 1.55, 1.4], lf, df, {
          pushFrac: 0.14,
          driftX: -1.15,
          fov: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.006, rollAmp: 0, freq: 0.026, seed: 77 }
      ),
  },
  // 8. Snappy Comedic Boss Shock Close-Up (`f884..926`, 1.4s)
  {
    id: "s08_boss_shocked_reaction",
    f0: F_BOSS_SHOCK_0,
    f1: F_XRAY_0,
    scene: "modern_metro_cafe",
    sceneMode: "buckle_explosion",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [3.2, WALKWAY_Y + 0.15, 4.95],
          offsetStart: [-0.85, 1.38, -2.35],
          offsetEnd: [-0.55, 1.35, -1.95],
          localF: lf,
          durF: df,
          fovStart: formatFov(62, WIDTH, HEIGHT),
          fovEnd: formatFov(58, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 88 }
      ),
  },
  // 9a. DELAYED PAYOFF PART 1: In-World Fresnel X-Ray Thermal Girders Expanding (`f926..1014`, 2.9s)
  {
    id: "s09a_xray_thermal_wide",
    f0: F_XRAY_0,
    f1: F_XRAY_B,
    scene: "modern_metro_cafe",
    sceneMode: "xray_expansion",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df) =>
      camPushIn([-4.4, 5.4, 5.8], [0.0, 0.72, 0.0], lf, df, {
        pushFrac: 0.14,
        driftX: 0.95,
        fov: formatFov(70, WIDTH, HEIGHT),
      }),
  },
  // 9b. DELAYED PAYOFF PART 2: Tight X-Ray Dive Into Interlocking Steel Comb Teeth (`f1014..1092`, 2.6s)
  {
    id: "s09b_xray_comb_teeth_close",
    f0: F_XRAY_B,
    f1: F_COMB_0,
    scene: "modern_metro_cafe",
    sceneMode: "xray_expansion",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df) =>
      camPushIn([3.4, 4.2, 4.4], [0.0, 0.48, 0.0], lf, df, {
        pushFrac: 0.18,
        driftX: -0.85,
        fov: formatFov(64, WIDTH, HEIGHT),
      }),
  },
  // 10. Tire-Level Close-Up Over Steel Expansion Comb Teeth ("Jedug-Jedug!" Red Sedan + visible driver!) (`f1092..1212`, 4.0s)
  {
    id: "s10_jedug_expansion_comb",
    f0: F_COMB_0,
    f1: F_ENG_REPLY_0,
    scene: "modern_metro_cafe",
    sceneMode: "safe_comb_flow",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.25,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camContinuousSpline(
          [
            { f: 0, pos: [3.25, 1.25, 3.55], target: [-0.35, 0.72, 1.35], fov: formatFov(66, WIDTH, HEIGHT) },
            { f: Math.floor(df * 0.5), pos: [2.35, 1.18, 3.45], target: [-0.05, 0.7, 1.4], fov: formatFov(64, WIDTH, HEIGHT) },
            { f: df, pos: [0.35, 1.25, 3.55], target: [0.65, 0.72, 1.35], fov: formatFov(64, WIDTH, HEIGHT) },
          ],
          lf
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 101 }
      ),
  },
  // 11. Smug Engineer Thumbs-Up Payoff (`f1212..1284`, 2.4s)
  {
    id: "s11_engineer_smug_payoff",
    f0: F_ENG_REPLY_0,
    f1: F_FINALE_0,
    scene: "modern_metro_cafe",
    sceneMode: "safe_comb_flow",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [-0.85, WALKWAY_Y + 0.15, 4.95],
          offsetStart: [-0.95, 1.38, -2.42],
          offsetEnd: [-0.65, 1.35, -2.08],
          localF: lf,
          durF: df,
          fovStart: formatFov(66, WIDTH, HEIGHT),
          fovEnd: formatFov(62, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 111 }
      ),
  },
  // 12a. Bustling Safe Bridge Establishing Sweep (`f1284..1344`, 2.0s)
  {
    id: "s12a_safe_bridge_bustle",
    f0: F_FINALE_0,
    f1: F_FINALE_B,
    scene: "modern_metro_cafe",
    sceneMode: "safe_comb_flow",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPushIn([5.4, 3.6, 6.4], [0.0, 0.95, 0.2], lf, df, {
          pushFrac: 0.16,
          driftX: -0.9,
          fov: formatFov(72, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 119 }
      ),
  },
  // 12b. Bold Western Cut + <SteamWipeTransition /> Seamless Loop Return to STRANGE Frame 0! (`f1344..1428`, 2.8s)
  {
    id: "s12b_loop_return_saw",
    f0: F_FINALE_B,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    sceneMode: "safe_comb_flow",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      if (gf >= F_LOOP_0) return HOOK_F0_CAM;
      const moveDur = Math.max(1, F_LOOP_0 - F_FINALE_B);
      return camLoopReturn(
        {
          pos: [-5.6, 3.4, 5.4],
          target: [0.0, 0.95, 0.8],
          fov: formatFov(70, WIDTH, HEIGHT),
        },
        HOOK_F0_CAM,
        Math.min(lf, moveDur),
        moveDur
      );
    },
  },
];
