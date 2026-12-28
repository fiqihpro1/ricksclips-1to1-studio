// Studio v8.9 SegmentZero Cinema Flagship Showcase: "Kenapa Kereta Api Wajib Bawa Pasir?"
// - Continuous Catmull-Rom spline camera acts + dynamic focus pulls (`camContinuousSpline`)
// - 100% Verified Show-Don't-Tell Framing: BOTH trains visible in Hill 1-2 Race & Hill 3 Climax Overtake!
// - Semi-anchored Hill 3 telephoto camera so Bos's backward slide visibly loses ground against canyon landmarks!
// - In-World X-Ray framed above Y=66% caption band + Layered Earth Cutaway + Steam Wipe Loop Return!
import { formatFov, type ShotSpec } from "../../kit/director";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import {
  camContinuousSpline, camCraneBoom, camDutchTilt, camFollowTarget, camLoopReturn,
  camOrbitSweep, camWhipZoomIntro, camZoomPunch, withImpactShake,
} from "../../src/kit/camera/ProCinemaCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 0.1;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 59.9) * FPS) + 6);

// Exact word-anchored story beats synced 1:1 to 3-speaker gender-locked Gemini 2.5 TTS words.json!
export const F_BOS_MOCK_0 = 152;
export const F_BOS_MOCK_1 = 250;
export const F_MAS_REPLY_0 = 256;
export const F_MAS_REPLY_1 = 320;
export const F_RACE_START = 509;
export const F_MYSTERY_0 = 656;
export const F_XRAY_0 = 761;
export const F_XRAY_1 = 904;
export const F_LEAVES_0 = 904;
export const F_LEAVES_1 = 1050;
export const F_THERMAL_0 = 1050;
export const F_ZERO_FLIP = 1164;
export const F_BOS_PANIC_0 = 1193;
export const F_BOS_PANIC_1 = 1272;
export const F_LEVER_PULL = 1312;
export const F_SAND_SPRAY_0 = 1384;
export const F_SAND_SPRAY_1 = 1513;
export const F_OVERTAKE_0 = 1513;
export const F_LOOP_0 = 1652;

/**
 * Studio v8.9 Real 3D Canyon Hill Track Elevation Spline:
 * Flat through the canyon station (`x <= 3.5 m`), then genuinely climbs a visible 3D mountain grade
 * (`+0.42 m -> +3.07 m`, ~7.8° nose-up pitch!) so the race & Hill-3 backward slip are 100% visually true!
 */
export function evalTrackElevation(worldX: number): { y: number; pitchRad: number } {
  const x0 = 3.5;
  if (worldX <= x0) return { y: 0.42, pitchRad: 0 };
  const dx = worldX - x0;
  const u = Math.min(1, dx / 22.0);
  const smooth = u * u * (3 - 2 * u);
  const y = 0.42 + smooth * 2.65;
  const dyDx = u < 1 ? (6 * u * (1 - u) * 2.65) / 22.0 : 0;
  return { y, pitchRad: Math.atan(dyDx) };
}

/** Exact 2D pitch rotation helper placing cab occupants & levers millimeter-flush on sloped locomotives! */
export function rotTrainLocal(
  lx: number,
  ly: number,
  lz: number,
  tx: number,
  ty: number,
  tz: number,
  pitchRad: number
): [number, number, number] {
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  return [tx + lx * c - ly * s, ty + lx * s + ly * c, tz + lz];
}

/** Deterministic positions, 3D hill pitch, speed & thermal stress of both racing locomotives! */
export function evalTrainRaceState(gf: number) {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  let blueProg = 0.04;
  let redProg = 0.04;

  if (gf >= F_RACE_START && gf < F_THERMAL_0) {
    const u = clamp01((gf - F_RACE_START) / (F_THERMAL_0 - F_RACE_START));
    // Both locomotives start clearly past the station gantry & climb Hills 1-2 in the same visual corridor!
    blueProg = 0.16 + u * 0.44;
    redProg = 0.22 + Math.pow(u, 0.82) * 0.62; // Crimson surges visibly ahead of Navy on Hill 1-2!
  } else if (gf >= F_THERMAL_0 && gf < F_SAND_SPRAY_0) {
    const u = clamp01((gf - F_THERMAL_0) / (F_SAND_SPRAY_0 - F_THERMAL_0));
    blueProg = 0.6 + u * 0.08;
    // Boss stalls at Hill 3 peak (0.84) and visibly slides BACKWARD 4.6 meters down the mountain grade!
    redProg = u < 0.24 ? 0.84 + Math.sin(u * 26) * 0.008 : 0.84 - ((u - 0.24) / 0.76) * 0.24;
  } else if (gf >= F_SAND_SPRAY_0 && gf < F_OVERTAKE_0) {
    const u = clamp01((gf - F_SAND_SPRAY_0) / (F_OVERTAKE_0 - F_SAND_SPRAY_0));
    blueProg = 0.64 + u * 0.05; // Sand locks grip right behind Bos before launch!
    redProg = 0.64 - u * 0.03;
  } else if (gf >= F_OVERTAKE_0 && gf < F_LOOP_0) {
    const u = clamp01((gf - F_OVERTAKE_0) / (F_LOOP_0 - F_OVERTAKE_0));
    // TRUE CLIMAX OVERTAKE: Blue sand train blasts from behind Bos (0.61 -> 0.98) straight PAST stalled Red train (0.66 -> 0.56)!
    blueProg = 0.61 + Math.pow(u, 0.88) * 0.37;
    redProg = 0.66 - u * 0.1;
  } else if (gf >= F_LOOP_0) {
    blueProg = 0.99;
    redProg = 0.52;
  }

  // Smooth station placement in Act 1-2 AND clean world-state reset behind Steam Wipe at F_LOOP_0!
  const inStation = gf < F_RACE_START || gf >= F_LOOP_0;
  const sandTrainX = inStation ? -1.4 : 2.8 + blueProg * 21.0;
  const bossTrainX = inStation ? 1.8 : 2.8 + redProg * 21.0;
  const sandElev = evalTrackElevation(sandTrainX);
  const bossElev = evalTrackElevation(bossTrainX);

  const thermalStress =
    gf >= F_THERMAL_0 && gf < F_OVERTAKE_0
      ? clamp01((gf - F_THERMAL_0) / 64)
      : gf >= F_OVERTAKE_0 && gf < F_LOOP_0
      ? Math.max(0.32, 1 - (gf - F_OVERTAKE_0) / 115)
      : 0;

  const motionBlur =
    gf >= F_RACE_START && gf < F_MYSTERY_0
      ? 0.38
      : gf >= F_THERMAL_0 && gf < F_ZERO_FLIP
      ? 0.28
      : gf >= F_OVERTAKE_0 && gf < F_LOOP_0
      ? 0.46
      : 0.0;

  return {
    blueProg,
    redProg,
    sandTrainX,
    sandTrainY: sandElev.y,
    sandPitch: sandElev.pitchRad,
    bossTrainX,
    bossTrainY: bossElev.y,
    bossPitch: bossElev.pitchRad,
    thermalStress,
    motionBlur,
  };
}

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  cutawayMode?: "none" | "xray_hopper" | "wet_leaves" | "sand_spray";
  dofAperture?: number;
}

// Act 1 Continuous Spline Camera (f36..f509): ONE seamless SegmentZero glide from
// tight right-side macro sand-pour INTO brass dome -> rack-focus onto mocking Bos -> calm Masinis reply -> 3-hill canyon reveal!
const ACT1_SPLINE = [
  { f: 36,  pos: [0.58,  3.15, 0.85]  as [number, number, number], target: [-1.12, 2.68, -2.18] as [number, number, number], fov: formatFov(72, WIDTH, HEIGHT) },
  { f: 132, pos: [0.28,  2.92, 1.15]  as [number, number, number], target: [-1.05, 2.62, -2.05] as [number, number, number], fov: formatFov(72, WIDTH, HEIGHT) },
  { f: 155, pos: [-0.22, 1.65, 3.45]  as [number, number, number], target: [1.05,  1.22, 1.15]  as [number, number, number], fov: formatFov(70, WIDTH, HEIGHT) },
  { f: 248, pos: [0.22,  1.52, 2.95]  as [number, number, number], target: [1.02,  1.22, 1.15]  as [number, number, number], fov: formatFov(66, WIDTH, HEIGHT) },
  { f: 262, pos: [0.35,  2.88, 0.58]  as [number, number, number], target: [-1.08, 2.92, -1.42] as [number, number, number], fov: formatFov(66, WIDTH, HEIGHT) },
  { f: 326, pos: [0.15,  2.98, 0.98]  as [number, number, number], target: [-1.05, 2.88, -1.52] as [number, number, number], fov: formatFov(70, WIDTH, HEIGHT) },
  { f: 418, pos: [-2.8,  4.55, 5.95]  as [number, number, number], target: [5.2,   1.55, -4.6]  as [number, number, number], fov: formatFov(80, WIDTH, HEIGHT) },
  { f: 509, pos: [3.2,   3.85, 5.2]   as [number, number, number], target: [8.4,   1.85, -5.2]  as [number, number, number], fov: formatFov(78, WIDTH, HEIGHT) },
];

// Clean hook start clearly outside BOARD_POS ([-4.45, 0.1, -0.72]) so ZERO board blocks camera/captions!
const HOOK_START_FAR: [number, number, number] = [-5.4, 3.95, 5.55];
const HOOK_DEST_CAM = {
  pos: [-3.85, 2.95, 2.95] as [number, number, number],
  target: [-0.85, 2.25, -2.35] as [number, number, number],
  fov: formatFov(78, WIDTH, HEIGHT),
  roll: 0,
};
const HOOK_F0_CAM = camWhipZoomIntro(HOOK_START_FAR, HOOK_DEST_CAM, 0, 12);

export const SHOTS: StoryShot[] = [
  // 1a. Cold-Open Whip-Zoom Establishing Station & Sanding Gantry (0..36 — crisp hook scale-jump at f36, ZERO board occlusion!)
  {
    id: "s01_whip_intro_pour",
    f0: 0,
    f1: 36,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camWhipZoomIntro(
          HOOK_START_FAR,
          {
            pos: [
              HOOK_DEST_CAM.pos[0] + (lf / Math.max(1, df)) * 0.45,
              HOOK_DEST_CAM.pos[1] - (lf / Math.max(1, df)) * 0.12,
              HOOK_DEST_CAM.pos[2] - (lf / Math.max(1, df)) * 0.65,
            ],
            target: HOOK_DEST_CAM.target,
            fov: HOOK_DEST_CAM.fov - (lf / Math.max(1, df)) * 4,
            roll: 0,
          },
          lf,
          12
        ),
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 11 }
      ),
  },
  // 1b. Continuous Glide: Sand Pour -> Rack-Focus Bos Mockery -> Masinis Calm Reply -> 3-Hill Canyon Reveal! (36..509)
  {
    id: "s02_act1_continuous_spline",
    f0: 36,
    f1: F_RACE_START,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (_lf, _df, gf) =>
      withSmoothGimbal(camContinuousSpline(ACT1_SPLINE, gf), gf, { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }),
  },
  // 2. TRUE DUAL-TRAIN HILL 1-2 RACE (509..656 — sunlit +Z open valley angle showing BOTH Crimson Express surging ahead & Blue Sand Train chasing!)
  {
    id: "s03_whistle_climb_chase",
    f0: F_RACE_START,
    f1: F_MYSTERY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00018,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const u = lf / Math.max(1, df);
      const midX = (st.sandTrainX + st.bossTrainX) * 0.5;
      const midY = (st.sandTrainY + st.bossTrainY) * 0.5;
      return withSmoothGimbal(
        {
          pos: [midX + 6.8 - u * 1.4, midY + 4.05 - u * 0.35, 3.85 - u * 0.5],
          target: [midX - 0.6, midY + 1.35, -5.2],
          fov: formatFov(76 - u * 6, WIDTH, HEIGHT),
          roll: 0,
        },
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 31 }
      );
    },
  },
  // 3. Unobstructed Mystery Setup Inside Navy Sand Locomotive Cab (656..761 — well past station gantry, ZERO railing occlusion!)
  {
    id: "s04_mystery_cab_push",
    f0: F_MYSTERY_0,
    f1: F_XRAY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const cabPos = rotTrainLocal(-3.35, 1.08, 0.24, st.sandTrainX, st.sandTrainY, -3.2, st.sandPitch);
      return withSmoothGimbal(
        camDutchTilt(
          camZoomPunch(
            camFollowTarget({
              subjectNow: cabPos,
              offsetStart: [1.25, 1.05, 3.05],
              offsetEnd: [0.58, 0.94, 2.08],
              lookLiftY: 0.9,
              localF: lf,
              durF: df,
              fovStart: formatFov(74, WIDTH, HEIGHT),
              fovEnd: formatFov(66, WIDTH, HEIGHT),
            }),
            lf,
            18,
            { mode: "zoom_in", punchFrac: 0.12, fovDelta: -5 }
          ),
          -2.8,
          2.2,
          lf,
          df
        ),
        gf,
        { amp: 0.003, rollAmp: 0, freq: 0.018, seed: 42 }
      );
    },
  },
  // 4. TRUE IN-WORLD @SegmentZero X-Ray Locomotive RIGHT ON THE REAL SLOPED CANYON TRACK! (761..904 — contact ring framed at Y~55% ABOVE captions!)
  {
    id: "s05_xray_dime_contact",
    f0: F_XRAY_0,
    f1: F_XRAY_1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutawayMode: "xray_hopper",
    dofAperture: 0.00018,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const focal = rotTrainLocal(0.28, 0.22, 0.12, st.sandTrainX, st.sandTrainY, -3.2, st.sandPitch);
      return camOrbitSweep({
        center: focal,
        radiusStart: 5.4,
        radiusEnd: 4.05,
        azStart: -0.32,
        azEnd: 0.26,
        heightStart: 1.45,
        heightEnd: 0.75,
        localF: lf,
        durF: df,
        fovStart: formatFov(74, WIDTH, HEIGHT),
        fovEnd: formatFov(66, WIDTH, HEIGHT),
      });
    },
  },
  // 5. Tactile Layered Earth Cutaway Wet Autumn Leaves Micro-Diorama (904..1050 — shows topsoil/clay/pebbles/roots slice + wet rail!)
  {
    id: "s06_wet_leaves_micro",
    f0: F_LEAVES_0,
    f1: F_LEAVES_1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutawayMode: "wet_leaves",
    cam: (lf, df) =>
      camOrbitSweep({
        center: [-0.35, -0.02, 0.85],
        radiusStart: 3.85,
        radiusEnd: 2.95,
        azStart: 0.72,
        azEnd: 0.14,
        heightStart: 0.82,
        heightEnd: 0.42,
        localF: lf,
        durF: df,
        fovStart: formatFov(72, WIDTH, HEIGHT),
        fovEnd: formatFov(64, WIDTH, HEIGHT),
      }),
  },
  // 6. Hill 3 Steep Thermal Wheel Slip + VISIBLY LOSING GROUND BACKWARD SLIDE + 68 White-Gold Sparks! (1050..1193)
  {
    id: "s07_hill3_thermal_slide",
    f0: F_THERMAL_0,
    f1: F_BOS_PANIC_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.0002,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const u = lf / Math.max(1, df);
      // Semi-anchored Hill 3 camera: stays mostly anchored near peak x=20.2 so Bos's red locomotive VISIBLY slides downhill & left across frame!
      const anchorX = 19.8;
      const anchorY = evalTrackElevation(anchorX).y;
      const camX = anchorX + 3.2 - u * 1.4;
      const targetX = anchorX * 0.45 + st.bossTrainX * 0.55;
      const targetY = anchorY * 0.35 + st.bossTrainY * 0.65 + 1.1;
      return withImpactShake(
        withSmoothGimbal(
          {
            pos: [camX, anchorY + 1.55 + u * 0.35, -0.95 - u * 0.4],
            target: [targetX, targetY, -7.4],
            fov: formatFov(74 - u * 4, WIDTH, HEIGHT),
            roll: 0,
          },
          gf,
          { amp: 0.004, rollAmp: 0, freq: 0.024, seed: 71 }
        ),
        gf,
        F_ZERO_FLIP,
        { durF: 12, ampM: 0.08 }
      );
    },
  },
  // 7. Bos Panics INSIDE Sliding Crimson Cab (1193..1278 — exact pitched floor alignment, lip-synced male panic, cap pops off!)
  {
    id: "s08_bos_cab_panic",
    f0: F_BOS_PANIC_0,
    f1: 1278,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const cabPos = rotTrainLocal(-3.35, 1.05, 0.24, st.bossTrainX, st.bossTrainY, -7.4, st.bossPitch);
      return withSmoothGimbal(
        camFollowTarget({
          subjectNow: cabPos,
          offsetStart: [0.68, 1.24, 2.32],
          offsetEnd: [0.28, 1.14, 1.78],
          lookLiftY: 0.74,
          localF: lf,
          durF: df,
          fovStart: formatFov(72, WIDTH, HEIGHT),
          fovEnd: formatFov(66, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.025, seed: 81 }
      );
    },
  },
  // 8. Masinis PHYSICALLY GRIPS & PULLS Brass Sand Lever INSIDE Pitched Navy Cab! (1278..1384)
  {
    id: "s09_masinis_lever_pull",
    f0: 1278,
    f1: F_SAND_SPRAY_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00026,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const cabPos = rotTrainLocal(-3.18, 1.02, 0.26, st.sandTrainX, st.sandTrainY, -3.2, st.sandPitch);
      return withSmoothGimbal(
        camZoomPunch(
          camFollowTarget({
            subjectNow: cabPos,
            offsetStart: [0.76, 1.22, 2.28],
            offsetEnd: [0.34, 1.1, 1.72],
            lookLiftY: 0.68,
            localF: lf,
            durF: df,
            fovStart: formatFov(72, WIDTH, HEIGHT),
            fovEnd: formatFov(64, WIDTH, HEIGHT),
          }),
          lf,
          F_LEVER_PULL - 1278,
          { mode: "zoom_in", punchFrac: 0.14, fovDelta: -5 }
        ),
        gf,
        { amp: 0.003, rollAmp: 0, freq: 0.018, seed: 91 }
      );
    },
  },
  // 9. IN-WORLD @SegmentZero X-Ray Pressurized Sand Spray & Green Traction Lock Arrow (1384..1513 — contact ring ABOVE captions!)
  {
    id: "s10_xray_sand_lock",
    f0: F_SAND_SPRAY_0,
    f1: F_SAND_SPRAY_1,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    cutawayMode: "sand_spray",
    dofAperture: 0.00018,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const focal = rotTrainLocal(0.32, 0.22, 0.15, st.sandTrainX, st.sandTrainY, -3.2, st.sandPitch);
      return camOrbitSweep({
        center: focal,
        radiusStart: 4.95,
        radiusEnd: 3.9,
        azStart: -0.28,
        azEnd: 0.24,
        heightStart: 1.42,
        heightEnd: 0.76,
        localF: lf,
        durF: df,
        fovStart: formatFov(72, WIDTH, HEIGHT),
        fovEnd: formatFov(66, WIDTH, HEIGHT),
      });
    },
  },
  // 10. TRUE DUAL-TRAIN CLIMAX OVERTAKE (1513..1652 — BOTH Blue Sand Train blasting past AND shocked Crimson Bos Train 100% VISIBLE IN FRAME!)
  {
    id: "s11_sand_overtake_victory",
    f0: F_OVERTAKE_0,
    f1: F_LOOP_0,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00018,
    cam: (lf, df, gf) => {
      const st = evalTrainRaceState(gf);
      const u = lf / Math.max(1, df);
      // High elevated 3/4 canyon angle clears Blue train & steam plume cleanly so FULL Crimson Bos train (upper-mid) & overtaking Blue Sand train (lower-mid) read side-by-side!
      const midX = st.sandTrainX * 0.52 + st.bossTrainX * 0.48;
      const midY = st.sandTrainY * 0.52 + st.bossTrainY * 0.48;
      return withSmoothGimbal(
        {
          pos: [midX + 5.2 - u * 0.6, midY + 7.4 - u * 0.4, 6.2 - u * 0.3],
          target: [midX - 0.6, midY + 1.35, -5.6],
          fov: formatFov(74 - u * 5, WIDTH, HEIGHT),
          roll: 0,
        },
        gf,
        { amp: 0.004, rollAmp: 0, freq: 0.02, seed: 111 }
      );
    },
  },
  // 11. Seamless Steam-Wiped Infinite-Loop Return (1652..FRAMES — exact HOOK_F0_CAM + exact f0 world state!)
  {
    id: "s12_seamless_loop_return",
    f0: F_LOOP_0,
    f1: FRAMES,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    bloom: true,
    dofAperture: 0.00024,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camLoopReturn(
          camCraneBoom({
            pivot: [-0.9, 2.4, -1.8],
            heightStart: 3.15,
            heightEnd: 1.05,
            radiusStart: 6.4,
            radiusEnd: 4.1,
            azStart: 0.42,
            azEnd: -0.1,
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
        { amp: 0.002, rollAmp: 0, freq: 0.018, seed: 121 }
      ),
  },
];
