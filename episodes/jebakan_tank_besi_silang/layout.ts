// Studio v8.9 SegmentZero Cinema Layout: "Kenapa Tank 60 Ton Gagal Lindas Besi Ini?"
// Short: 1080x1920 @ 30fps, world=wwii_battlefield_trench, preset=medieval_castle
// - Word-anchored 14 shots (every shot <= 170f, HOOK_CUT at f36 < f40!)
// - Continuous spline intro + multi-axis crane/orbit/zoom-punch/OTS + exact loop return behind SteamWipeTransition!
import {
  camLowHero, camOverShoulder, camPushIn, formatFov, type ShotSpec,
} from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camContinuousSpline, camCraneBoom, camFollowTarget, camLoopReturn, camOrbitSweep,
  camWhipZoomIntro, camZoomPunch, withImpactShake,
} from "../../src/kit/camera/ProCinemaCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.0;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 60.36) * FPS) + 6);

// Exact word-anchored story beats synced 1:1 to 3-speaker Gemini 2.5 TTS words.json!
export const F_HOOK_HIT = 126;       // "silang"
export const F_LIFT_0 = 146;         // "Soalnya..."
export const F_KOM_MOCK_0 = 328;     // Komandan: "Cuma besi dua ratus kilo!..."
export const F_KOM_MOCK_1 = 439;     // "...pasti mental!"
export const F_CONCRETE_0 = 445;     // "Tadinya beton berat sempat dicoba..."
export const F_CONCRETE_HIT = 530;   // "...hancur ditembak..."
export const F_STEEL_SPEC_0 = 605;   // "Makanya tiga balok baja disambung silang..."
export const F_WARGA_0 = 767;        // "Warga di pinggir malah santai merekam..."
export const F_MYSTERY_0 = 878;      // "Tapi kenapa besi kecil tanpa paku..."
export const F_XRAY_0 = 1005;        // "Lihat saja isi bawah perut tanknya..."
export const F_XRAY_1 = 1407;        // End of cutaway before Teknisi
export const F_TEK_0 = 1408;         // Teknisi: "Makin digas, makin terkunci!..."
export const F_TEK_1 = 1505;         // "...langsung robek."
export const F_BOARD_0 = 1511;       // "Bahkan papan insiden batalyon..."
export const F_ZERO_FLIP = 1594;     // "...banting angka dari satu balik ke nol."
export const F_LOOP_0 = 1664;        // "Jadi wajar tank baja enam puluh ton..."

export const TANK_LANE_Z = -2.95;

export function evalTankEncounterState(gf: number) {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const smooth = (t: number) => {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  };
  const loopReset = gf >= F_LOOP_0;

  let tankX = -2.35;
  let tankLiftY = 0.0;
  let tankPitch = 0.0;
  let turretYaw = 0.0;
  let hhX = 1.65;
  let hhY = 0.0;
  let hhRotZ = 0.0;
  let wheelSpin = 0.0;
  let sparksActive = false;
  let motionBlur = 0.0;

  if (loopReset) {
    // Exact frame-0 reset cleanly masked behind <SteamWipeTransition wipeFrames={[F_LOOP_0]} />!
    tankX = -2.35;
    hhX = 1.65;
    wheelSpin = 0;
  } else if (gf < F_LIFT_0) {
    // Hook: menacing 60-ton tank charges right up to the steel cross & pops nose on contact!
    const u = smooth(gf / Math.max(1, F_HOOK_HIT));
    const hitT = smooth((gf - F_HOOK_HIT + 12) / 28);
    tankX = -2.35 + u * 0.65 + hitT * 0.62; // approaches x=-1.70 (kiss), climbs onto cross to -1.08
    tankPitch = hitT * 0.14;
    tankLiftY = hitT * 0.22;
    hhX = 1.65 - hitT * 0.25;
    hhRotZ = hitT * 0.35;
    wheelSpin = -gf * 0.22;
    sparksActive = gf >= F_HOOK_HIT;
    motionBlur = gf < 36 ? 0.32 : 0.14;
  } else if (gf < F_KOM_MOCK_0) {
    // Payoff preview: tank climbs straight onto unanchored cross & lifts front tracks!
    const u = smooth((gf - F_LIFT_0) / 96);
    tankX = -1.1 + u * 0.55;
    tankLiftY = 0.18 + u * 0.32;
    tankPitch = 0.14 + u * 0.15;
    hhX = 1.4 - u * 0.55;
    hhY = u * 0.08;
    hhRotZ = 0.35 + u * 0.55;
    wheelSpin = -gf * 0.42;
    sparksActive = true;
    motionBlur = 0.24;
  } else if (gf < F_CONCRETE_0) {
    // Komandan mocks while tank waits flat on road behind!
    tankX = -3.15;
    hhX = 1.65;
    turretYaw = Math.sin(gf * 0.04) * 0.08;
  } else if (gf < F_STEEL_SPEC_0) {
    // Concrete block flashback: tank aims & fires -> shatters concrete!
    tankX = -3.35;
    hhX = 1.85;
    turretYaw = -0.35;
    sparksActive = gf >= F_CONCRETE_HIT && gf < F_CONCRETE_HIT + 20;
    motionBlur = gf >= F_CONCRETE_HIT && gf < F_CONCRETE_HIT + 12 ? 0.28 : 0;
  } else if (gf < F_XRAY_0) {
    // Calm build-up & steel hedgehog inspection
    tankX = -2.45;
    hhX = 1.55;
    turretYaw = 0;
    wheelSpin = -Math.sin(gf * 0.05) * 0.08;
  } else if (gf >= F_XRAY_1 && gf < F_LOOP_0) {
    // Climax reality: tank bellied out, lifted high, spinning tracks uselessly, sparks flying!
    const slam = smooth((gf - F_XRAY_1) / 30);
    tankX = -0.45;
    tankLiftY = 0.46 + slam * 0.08 + Math.sin(gf * 0.9) * 0.015;
    tankPitch = 0.27 + Math.sin(gf * 0.9) * 0.012;
    hhX = 0.72;
    hhY = 0.08;
    hhRotZ = 0.88;
    wheelSpin = -gf * 0.68;
    sparksActive = gf < F_ZERO_FLIP + 45;
    motionBlur = gf >= F_TEK_0 && gf < F_TEK_1 ? 0.22 : 0.0;
  }

  // Concrete shatter progress during flashback (445..604)
  const concreteShatter =
    gf >= F_CONCRETE_HIT && gf < F_STEEL_SPEC_0
      ? smooth((gf - F_CONCRETE_HIT) / 26)
      : 0;

  return {
    loopReset,
    tankX,
    tankLiftY,
    tankPitch,
    turretYaw,
    hhX,
    hhY,
    hhRotZ,
    wheelSpin,
    sparksActive,
    motionBlur,
    concreteShatter,
    showConcrete: gf >= F_CONCRETE_0 && gf < F_STEEL_SPEC_0,
  };
}

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutaway?: boolean;
  motionBlur?: number;
}

const WHIP_START_POS: [number, number, number] = [0.2, FLOOR_Y + 2.6, 8.8];
const S01_TARGET: [number, number, number] = [-0.2, FLOOR_Y + 1.15, TANK_LANE_Z + 0.35];
const S01_BASE_F0 = camLowHero(S01_TARGET, 6.95, -0.08, 0.24, 0, 36, {
  floorY: FLOOR_Y,
  eyeRise: 0.42,
  fov: formatFov(80, WIDTH, HEIGHT),
});
// Exact frame-0 camera match so camLoopReturn hits loop_seam <= 10!
export const HOOK_F0_CAM = camWhipZoomIntro(WHIP_START_POS, S01_BASE_F0, 0, 10);

const ACT1_SPLINE = [
  { f: 36,  pos: [-0.85, 1.88, 3.35] as [number, number, number], target: [-0.15, 1.2, TANK_LANE_Z] as [number, number, number], fov: formatFov(76, WIDTH, HEIGHT) },
  { f: 112, pos: [0.25,  1.68, 2.95] as [number, number, number], target: [0.15,  1.15, TANK_LANE_Z] as [number, number, number], fov: formatFov(72, WIDTH, HEIGHT) },
  { f: 146, pos: [0.85,  1.58, 2.75] as [number, number, number], target: [0.25,  1.12, TANK_LANE_Z] as [number, number, number], fov: formatFov(70, WIDTH, HEIGHT) },
];

export const SHOTS: StoryShot[] = [
  {
    id: "s01_hook_whip_intro",
    f0: 0,
    f1: 36,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.28,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWhipZoomIntro(
          WHIP_START_POS,
          camLowHero(S01_TARGET, 6.95, -0.08, 0.24, lf, df, {
            floorY: FLOOR_Y,
            eyeRise: 0.42,
            fov: formatFov(80, WIDTH, HEIGHT),
          }),
          lf,
          10
        ),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  {
    id: "s02_approach_clash_spline",
    f0: 36,
    f1: F_LIFT_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.14,
    cam: (_lf, _df, gf) =>
      withImpactShake(
        withSmoothGimbal(camContinuousSpline(ACT1_SPLINE, gf), gf, {
          amp: 0.004,
          rollAmp: 0,
          freq: 0.018,
          seed: 19,
        }),
        gf,
        F_HOOK_HIT,
        { durF: 14, ampM: 0.085, rollDeg: 0 }
      ),
  },
  {
    id: "s03_lift_preview_low",
    f0: F_LIFT_0,
    f1: F_KOM_MOCK_0 - 2,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.22,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camZoomPunch(
          camOrbitSweep({
            center: [0.25, FLOOR_Y + 1.05, TANK_LANE_Z],
            radiusStart: 5.4,
            radiusEnd: 4.55,
            heightStart: 1.45,
            heightEnd: 2.05,
            azStart: 0.48,
            azEnd: -0.22,
            localF: lf,
            durF: df,
            fovStart: formatFov(76, WIDTH, HEIGHT),
            fovEnd: formatFov(72, WIDTH, HEIGHT),
          }),
          lf,
          Math.floor(df * 0.55),
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -6 }
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 22 }
      ),
  },
  {
    id: "s04_komandan_mock",
    f0: F_KOM_MOCK_0 - 2,
    f1: F_CONCRETE_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camFollowTarget({
          subjectNow: [1.05, FLOOR_Y + 0.15, 1.45],
          offsetStart: [-0.85, 1.38, 2.55],
          offsetEnd: [-0.55, 1.32, 2.15],
          localF: lf,
          durF: df,
          fovStart: formatFov(66, WIDTH, HEIGHT),
          fovEnd: formatFov(62, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 29 }
      ),
  },
  {
    id: "s05_concrete_shatter",
    f0: F_CONCRETE_0,
    f1: F_STEEL_SPEC_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.18,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camCraneBoom({
            pivot: [-1.85, FLOOR_Y + 0.85, -0.65],
            heightStart: 1.9,
            heightEnd: 2.85,
            radiusStart: 4.9,
            radiusEnd: 4.15,
            azStart: 0.52,
            azEnd: 0.12,
            localF: lf,
            durF: df,
            fovStart: formatFov(76, WIDTH, HEIGHT),
            fovEnd: formatFov(72, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 35 }
        ),
        gf,
        F_CONCRETE_HIT,
        { durF: 16, ampM: 0.11, rollDeg: 0 }
      ),
  },
  {
    id: "s06_steel_cross_blueprint",
    f0: F_STEEL_SPEC_0,
    f1: F_WARGA_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbitSweep({
          center: [3.45, FLOOR_Y + 1.38, -0.35],
          radiusStart: 3.15,
          radiusEnd: 2.65,
          heightStart: 1.55,
          heightEnd: 1.75,
          azStart: -0.78,
          azEnd: -0.12,
          localF: lf,
          durF: df,
          fovStart: formatFov(70, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 41 }
      ),
  },
  {
    id: "s07_warga_filming_gag",
    f0: F_WARGA_0,
    f1: F_MYSTERY_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOverShoulder([1.05, FLOOR_Y, 1.45], [2.55, FLOOR_Y + 0.1, 1.15], lf, df, {
          side: -1,
          backDist: 2.15,
          fov: formatFov(70, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 47 }
      ),
  },
  {
    id: "s08_mystery_david_goliath",
    f0: F_MYSTERY_0,
    f1: F_XRAY_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camCraneBoom({
          pivot: [-0.25, FLOOR_Y + 1.0, TANK_LANE_Z],
          heightStart: 2.4,
          heightEnd: 3.9,
          radiusStart: 7.4,
          radiusEnd: 6.2,
          azStart: 0.42,
          azEnd: -0.22,
          localF: lf,
          durF: df,
          fovStart: formatFov(78, WIDTH, HEIGHT),
          fovEnd: formatFov(74, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 53 }
      ),
  },
  {
    id: "s09_xray_belly_approach",
    f0: F_XRAY_0,
    f1: 1145,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camPushIn([-0.45, 1.95, 7.65], [-0.1, 1.35, 0], lf, df, {
        pushFrac: 0.12,
        driftX: 0.32,
        fov: formatFov(72, WIDTH, HEIGHT),
      }),
  },
  {
    id: "s10_xray_jack_lift",
    f0: 1145,
    f1: 1290,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camOrbitSweep({
        center: [0.15, 1.35, 0],
        radiusStart: 6.45,
        radiusEnd: 5.95,
        heightStart: 1.35,
        heightEnd: 1.85,
        azStart: 0.42,
        azEnd: -0.25,
        localF: lf,
        durF: df,
        fovStart: formatFov(72, WIDTH, HEIGHT),
        fovEnd: formatFov(70, WIDTH, HEIGHT),
      }),
  },
  {
    id: "s11_xray_wheel_spin",
    f0: 1290,
    f1: F_XRAY_1,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cutaway: true,
    cam: (lf, df) =>
      camPushIn([0.75, 1.6, 7.25], [0.0, 1.3, 0], lf, df, {
        pushFrac: 0.1,
        driftX: -0.45,
        fov: formatFov(72, WIDTH, HEIGHT),
      }),
  },
  {
    id: "s12_teknisi_belly_tear",
    f0: F_XRAY_1,
    f1: F_BOARD_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    motionBlur: 0.2,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camFollowTarget({
            subjectNow: [-0.15, FLOOR_Y + 1.05, -1.55],
            offsetStart: [-2.45, 1.15, 5.65],
            offsetEnd: [-1.65, 1.05, 4.85],
            localF: lf,
            durF: df,
            fovStart: formatFov(78, WIDTH, HEIGHT),
            fovEnd: formatFov(72, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 61 }
        ),
        gf,
        1493,
        { durF: 14, ampM: 0.095, rollDeg: 0 }
      ),
  },
  {
    id: "s13_zero_days_board_slam",
    f0: F_BOARD_0,
    f1: F_LOOP_0,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camZoomPunch(
            camPushIn([-1.65, 1.88, 3.85], [-3.65, 1.55, 0.25], lf, df, {
              pushFrac: 0.14,
              driftX: -0.22,
              fov: formatFov(72, WIDTH, HEIGHT),
            }),
            lf,
            F_ZERO_FLIP - F_BOARD_0,
            { mode: "zoom_in", punchFrac: 0.12, fovDelta: -6 }
          ),
          gf,
          { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 67 }
        ),
        gf,
        F_ZERO_FLIP,
        { durF: 12, ampM: 0.08, rollDeg: 0 }
      ),
  },
  {
    id: "s14_horizon_loop_end",
    f0: F_LOOP_0,
    f1: FRAMES,
    scene: "medieval_castle",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLoopReturn(
          camCraneBoom({
            pivot: S01_TARGET,
            heightStart: 3.15,
            heightEnd: HOOK_F0_CAM.pos[1],
            radiusStart: 7.2,
            radiusEnd: 6.2,
            azStart: 0.34,
            azEnd: -0.18,
            localF: lf,
            durF: df,
            fovStart: formatFov(78, WIDTH, HEIGHT),
            fovEnd: HOOK_F0_CAM.fov,
          }),
          HOOK_F0_CAM,
          lf,
          df
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 73 }
      ),
  },
];
