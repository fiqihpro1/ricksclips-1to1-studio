import type { ShotSpec } from "../../kit/director";
import {
  camCraneRise,
  camDroneFly,
  camMove,
  camOrbit,
  camPullOut,
  camPushIn,
  withCartoonMotion,
} from "../../kit/director";
import type { SceneMood } from "../../kit/sets/lighting";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FRAMES = 360;

export type ShowcaseScene =
  | "world_day"
  | "world_golden"
  | "world_night"
  | "world_evening"
  | "world_scifi"
  | "interior_scifi"
  | "interior_cafe"
  | "interior_hq"
  | "studio_lineup";

export interface ShowcaseShotSpec extends ShotSpec<ShowcaseScene> {
  label: string;
  sublabel: string;
  mood: SceneMood;
  bloom?: boolean;
  night?: boolean;
}

export const SHOTS: ShowcaseShotSpec[] = [
  {
    id: "s01_aerial_city",
    f0: 0,
    f1: 30,
    scene: "world_day",
    transitionIn: "cut",
    mood: "modern_city",
    label: "WORLD OVERVIEW (160m x 160m)",
    sublabel: "4 Zoned Districts • Zero Road Overlap",
    cam: (l, d, g) =>
      withCartoonMotion(
        camDroneFly(
          [
            [-26, 22, 26],
            [-11, 18, 9],
            [2, 15, -5],
          ],
          [
            [0, 3, 0],
            [0, 3, -4],
            [-14, 4, -15],
          ],
          l / Math.max(1, d - 1),
          60,
          56,
          -2,
          2
        ),
        g
      ),
  },
  {
    id: "s02_downtown_cafe",
    f0: 30,
    f1: 60,
    scene: "world_day",
    transitionIn: "cut",
    mood: "modern_city",
    label: "NW: DOWNTOWN & CAFE CORNER",
    sublabel: "AmbientCG Facades • Clearcoat • Carbon Bike",
    cam: (l, d, g) =>
      withCartoonMotion(
        camCraneRise([-14.0, 2.0, -17.0], 9.0, 155, 2.0, 5.6, l / Math.max(1, d - 1), 54, -1),
        g
      ),
  },
  {
    id: "s03_littlest_tokyo",
    f0: 60,
    f1: 90,
    scene: "world_golden",
    transitionIn: "cut",
    mood: "golden_hour",
    label: "NW: LITTLEST TOKYO HUB",
    sublabel: "Animated Three.js GLB Diorama + Street Cast",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([-50, 3.6, -16], 11.5, 1.4, -0.35, 0.45, l, d, { fov: 56 }),
        g
      ),
  },
  {
    id: "s04_civic_plaza",
    f0: 90,
    f1: 120,
    scene: "world_golden",
    transitionIn: "cut",
    mood: "golden_hour",
    label: "NE: CIVIC PLAZA & CITY HALL",
    sublabel: "Marble Fountain • Horse Statue • Mayor & Chief",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([20, 4.0, -9], [28, 2.2, -26], l, d, { pushFrac: 0.28, fov: 54 }),
        g
      ),
  },
  {
    id: "s05_central_park",
    f0: 120,
    f1: 150,
    scene: "world_day",
    transitionIn: "cut",
    mood: "day_street",
    label: "SW: CENTRAL PARK & WATERFRONT",
    sublabel: "Poly Haven Trees • Water Pond • Fox & Birds",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([-31, 1.5, 32.5], 8.2, 1.6, 0.3, -0.4, l, d, { fov: 58 }),
        g
      ),
  },
  {
    id: "s06_scifi_campus",
    f0: 150,
    f1: 180,
    scene: "world_scifi",
    transitionIn: "cut",
    mood: "scifi_hangar",
    label: "SE: FUTURE TECH & ION PAD",
    sublabel: "SolarPanel003 • Ion Drive • CarConcept",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPullOut([39, 2.6, 28], [46, 5.4, 35], [35, 2.0, 22], [35, 2.4, 23], l, d, {
          fovStart: 56,
          fovEnd: 60,
        }),
        g
      ),
  },
  {
    id: "s07_night_neon",
    f0: 180,
    f1: 210,
    scene: "world_night",
    transitionIn: "cut",
    mood: "cyberpunk_neon",
    bloom: true,
    night: true,
    label: "DOWNTOWN NIGHT NEON CRUISE",
    sublabel: "ACESFilmic + Selective Bloom + Night HDRI",
    cam: (l, d, g) =>
      withCartoonMotion(
        camMove(
          { pos: [3.6, 1.6, -12], target: [0, 1.0, -16], fov: 54 },
          { pos: [4.2, 2.3, -2], target: [0, 1.1, -22], fov: 56 },
          l,
          d
        ),
        g
      ),
  },
  {
    id: "s08_scifi_corridor",
    f0: 210,
    f1: 240,
    scene: "interior_scifi",
    transitionIn: "cut",
    mood: "scifi_hangar",
    bloom: true,
    night: true,
    label: "INTERIOR: SPACESHIP HALLWAY",
    sublabel: "RobotExpressive + Soldier • AnimationMixer",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([0.4, 1.7, 4.8], [0, 1.25, -0.5], l, d, { pushFrac: 0.34, fov: 62 }),
        g
      ),
  },
  {
    id: "s09_cafe_interior",
    f0: 240,
    f1: 270,
    scene: "interior_cafe",
    transitionIn: "cut",
    mood: "day_interior",
    label: "INTERIOR: CAFE STAGE",
    sublabel: "Barista + Xbot • Espresso Machine + Chair",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([0, 1.1, -1.0], 4.6, 0.9, -0.75, -1.35, l, d, { fov: 56 }),
        g
      ),
  },
  {
    id: "s10_hq_office",
    f0: 270,
    f1: 300,
    scene: "interior_hq",
    transitionIn: "cut",
    mood: "day_interior",
    label: "INTERIOR: EXECUTIVE HQ OFFICE",
    sublabel: "GlamVelvetSofa • IridescenceLamp • Boss & CEO",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([1.8, 1.95, 3.8], [-0.2, 1.05, -1.2], l, d, { pushFrac: 0.28, fov: 60 }),
        g
      ),
  },
  {
    id: "s11_cast_lineup",
    f0: 300,
    f1: 330,
    scene: "studio_lineup",
    transitionIn: "cut",
    mood: "studio_clean",
    label: "16 ROLES + RIGGED GLB CAST",
    sublabel: "ANIM_CLIPS • SkeletonUtils • Neutral Studio HDRI",
    cam: (l, d, g) =>
      withCartoonMotion(
        camMove(
          { pos: [-1.8, 1.95, 10.6], target: [-0.4, 1.0, 0], fov: 58 },
          { pos: [1.8, 1.95, 10.6], target: [0.4, 1.0, 0], fov: 58 },
          l,
          d
        ),
        g
      ),
  },
  {
    id: "s12_sunset_panorama",
    f0: 330,
    f1: 360,
    scene: "world_evening",
    transitionIn: "cut",
    mood: "evening_street",
    label: "STUDIO v5 — READY FOR STORIES",
    sublabel: "160m Master World • 6-Pillar Open Asset Pipeline",
    cam: (l, d, g) =>
      withCartoonMotion(
        camCraneRise([0, 4, 0], 42, -40, 18, 32, l / Math.max(1, d - 1), 62, 0),
        g
      ),
  },
];
