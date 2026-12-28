// Studio v7.5 @RicksClips3000 (e9NoHjAXYIY + uvpU0esVoKc 1:1 Craft):
// Adds Captain 1st-Person Dark-Vision POV (f350-388) -> Reverse Smug Payoff Smash (f388-450), matching e9NoHjAXYIY's dashcam POV!
import {
  applyHorizonRoll,
  camHighOverview,
  camLowHero,
  camMacroInsert,
  camZoomHit,
  evalEnvironmentPhysics,
  formatFov,
  withSmoothGimbal,
} from "../../src/kit";
import { camPullOut, camPushIn, withImpactShake, type ShotSpec } from "../../kit/director";
import type { UniversalPresetId } from "../../src/data/universalPresets";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FLOOR_Y = 1.55;
export const FRAMES = 450;

export interface StoryShot extends ShotSpec<UniversalPresetId> { bloom?: boolean; pov?: boolean; }

const withSeaCam = (base: ReturnType<StoryShot["cam"]>, gf: number, scale = 0.22) => {
  const phys = evalEnvironmentPhysics("stormy_sea", gf, FPS, { ampScale: gf >= 223 ? 1.25 : 0.4 });
  return applyHorizonRoll(base, phys.camRollDeg * scale);
};

export const SHOTS: StoryShot[] = [
  {
    id: "s01_hook_low_hero",
    f0: 0,
    f1: 36,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        withSmoothGimbal(
          camLowHero([0, FLOOR_Y + 0.9, 0.0], 3.85, -0.35, 0.22, lf, df, {
            floorY: FLOOR_Y,
            eyeRise: 0.28,
            fov: formatFov(86, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.006, rollAmp: 0, freq: 0.02, seed: 11 }
        ),
        gf,
        0.16
      ),
  },
  {
    id: "s02_macro_patch",
    f0: 36,
    f1: 80,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        withSmoothGimbal(
          camMacroInsert([-0.78, FLOOR_Y + 1.24, 0.18], [0.58, 0.08, 0.88], [0.28, 0.05, 0.66], lf, df, formatFov(96, WIDTH, HEIGHT)),
          gf,
          { amp: 0.004, rollAmp: 0, freq: 0.018, seed: 22 }
        ),
        gf,
        0.12
      ),
  },
  {
    id: "s03_crew_mock",
    f0: 80,
    f1: 160,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        withSmoothGimbal(
          camPushIn([2.15, FLOOR_Y + 0.82, 2.25], [1.28, FLOOR_Y + 1.15, -0.45], lf, df, {
            pushFrac: 0.22,
            driftX: -0.16,
            fov: formatFov(78, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.006, rollAmp: 0, freq: 0.02, seed: 33 }
        ),
        gf,
        0.15
      ),
  },
  {
    id: "s04_crew_line_anger",
    f0: 160,
    f1: 223,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        camZoomHit(
          withSmoothGimbal(
            camPushIn([-0.95, FLOOR_Y + 0.85, 3.92], [-0.08, FLOOR_Y + 1.18, 0.05], lf, df, {
              pushFrac: 0.16,
              driftX: 0.12,
              fov: formatFov(86, WIDTH, HEIGHT),
            }),
            gf,
            { amp: 0.006, rollAmp: 0, freq: 0.02, seed: 44 }
          ),
          lf,
          34, // f194 "sakit" crisp punch-zoom framing Captain + hand-held dropper bottle!
          { punchFrac: 0.13, inFrames: 3, outFrames: 8 }
        ),
        gf,
        0.16
      ),
  },
  {
    id: "s05_storm_overview",
    f0: 223,
    f1: 292,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        withSmoothGimbal(
          camHighOverview([0, FLOOR_Y, -0.2], 6.4, 2.7, 3.6, 0.45, -0.25, lf, df, {
            fovStart: formatFov(80, WIDTH, HEIGHT),
            fovEnd: formatFov(86, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.006, rollAmp: 0, freq: 0.02, seed: 55 }
        ),
        gf,
        0.26
      ),
  },
  {
    id: "s05b_hull_cutaway",
    f0: 292,
    f1: 350,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    // Locked-rail architectural glide across REAL 3D sliced ship hull cross-section (with dark keel!)
    cam: (lf, df) =>
      camPushIn([1.35, 3.92, 7.35], [0, 3.45, 0], lf, df, {
        pushFrac: 0.14,
        driftX: -0.35,
        fov: formatFov(74, WIDTH, HEIGHT),
      }),
  },
  {
    id: "s06a_captain_pov",
    f0: 350,
    f1: 388,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    pov: true,
    // e9NoHjAXYIY-style 1st-person POV! Captain spots the sizzling powder keg & panicked Kelasi in the dark!
    cam: (lf, df, gf) =>
      withSeaCam(
        camPushIn([-0.42, FLOOR_Y + 1.32, 0.52], [1.06, FLOOR_Y + 0.72, 0.72], lf, df, {
          pushFrac: 0.24,
          driftX: 0.08,
          fov: formatFov(88, WIDTH, HEIGHT),
        }),
        gf,
        0.18
      ),
  },
  {
    id: "s06b_payoff_reverse",
    f0: 388,
    f1: FRAMES,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSeaCam(
        withImpactShake(
          camZoomHit(
            withSmoothGimbal(
              camPullOut(
                [0.62, FLOOR_Y + 0.96, 3.68],
                [-1.32, FLOOR_Y + 0.48, 3.62],
                [0.12, FLOOR_Y + 1.12, -0.05],
                [0, FLOOR_Y + 1.18, 0.0],
                lf,
                df,
                { fovStart: formatFov(84, WIDTH, HEIGHT), fovEnd: formatFov(86, WIDTH, HEIGHT) }
              ),
              gf,
              { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 66 }
            ),
            lf,
            36, // f424 "nabrak" snappy punch-zoom on collision!
            { punchFrac: 0.16, inFrames: 3, outFrames: 7 }
          ),
          lf,
          36, // single-axis physical impact thud ONLY on collision
          0.068,
          6
        ),
        gf,
        0.2
      ),
  },
];
