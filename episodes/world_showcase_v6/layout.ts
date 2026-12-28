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
export const FRAMES = 480;

export type ShowcaseV6Scene =
  | "neo_metro_day"
  | "neo_metro_night"
  | "neo_metro_golden"
  | "neo_metro_scifi"
  | "neo_tokyo"
  | "space_station"
  | "virtual_city"
  | "interior_scifi_lab"
  | "interior_podcast"
  | "interior_hq"
  | "interior_police"
  | "interior_hospital"
  | "interior_apt"
  | "studio_lineup";

export interface ShowcaseV6Shot extends ShotSpec<ShowcaseV6Scene> {
  label: string;
  sublabel: string;
  mood: SceneMood;
  bloom?: boolean;
  night?: boolean;
}

export const SHOTS: ShowcaseV6Shot[] = [
  {
    id: "s01_neo_metro_aerial",
    f0: 0,
    f1: 30,
    scene: "neo_metro_day",
    transitionIn: "cut",
    mood: "rooftop_day",
    label: "WORLD 1: NEO-METRO (200m x 200m)",
    sublabel: "26 Towers • Skybridges • Monorail • Mega Horizon",
    cam: (l, d, g) =>
      withCartoonMotion(
        camDroneFly(
          [
            [-30, 26, 30],
            [-14, 20, 12],
            [4, 16, -8],
          ],
          [
            [0, 5, 0],
            [-8, 6, -10],
            [-18, 6, -20],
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
    id: "s02_downtown_blvd",
    f0: 30,
    f1: 60,
    scene: "neo_metro_night",
    transitionIn: "cut",
    mood: "station_night",
    bloom: true,
    night: true,
    label: "NW: FUTURISTIC BOULEVARD",
    sublabel: "Holo Billboards • Drone-Taxi Stop • Supercar Night",
    cam: (l, d, g) =>
      withCartoonMotion(
        camMove(
          { pos: [-2.8, 2.2, -16], target: [-12, 3.6, -28], fov: 56 },
          { pos: [-3.2, 2.8, -36], target: [-15, 4.2, -32], fov: 54 },
          l,
          d
        ),
        g
      ),
  },
  {
    id: "s03_cafe_terrace",
    f0: 60,
    f1: 90,
    scene: "neo_metro_day",
    transitionIn: "cut",
    mood: "modern_city",
    label: "NW: KOPI & CLIPS TERRACE",
    sublabel: "Barista • Chef • Student • Streamer DJ + Props",
    cam: (l, d, g) =>
      withCartoonMotion(
        camCraneRise([-14.0, 2.0, -17.0], 8.8, 155, 1.9, 5.2, l / Math.max(1, d - 1), 54, -1),
        g
      ),
  },
  {
    id: "s04_neo_tokyo_world",
    f0: 90,
    f1: 120,
    scene: "neo_tokyo",
    transitionIn: "cut",
    mood: "cyberpunk_neon",
    bloom: true,
    night: true,
    label: "WORLD 2: NEO-TOKYO RAIN STREET",
    sublabel: "Animated LittlestTokyo • Rain Asphalt • HVGirl & Kira",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([0, 2.6, -1.5], 11.2, 1.4, -0.32, 0.42, l, d, { fov: 58 }),
        g
      ),
  },
  {
    id: "s05_civic_plaza",
    f0: 120,
    f1: 150,
    scene: "neo_metro_golden",
    transitionIn: "cut",
    mood: "golden_hour",
    label: "NE: CIVIC PLAZA & CITY HALL",
    sublabel: "Mayor • Judge • Lawyer • Bronze Whale & Horse",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([18.5, 3.8, -8.5], [28, 2.3, -25], l, d, { pushFrac: 0.28, fov: 54 }),
        g
      ),
  },
  {
    id: "s06_ecopark_conservatory",
    f0: 150,
    f1: 180,
    scene: "neo_metro_day",
    transitionIn: "cut",
    mood: "day_street",
    label: "SW: ECO-PARK & CONSERVATORY",
    sublabel: "Glass Botanical Dome • Fox • Birds • Artist & Athlete",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([-46, 2.0, 27], 16.0, 3.2, 0.85, 0.22, l, d, { fov: 60 }),
        g
      ),
  },
  {
    id: "s07_scifi_spaceport",
    f0: 180,
    f1: 210,
    scene: "neo_metro_scifi",
    transitionIn: "cut",
    mood: "scifi_hangar",
    bloom: true,
    night: true,
    label: "SE: SPACEPORT & NASA PAD",
    sublabel: "Ion Drive • Mars Helicopter • Apollo • Commander",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPullOut([28, 2.6, 15], [22, 5.2, 8], [38, 2.1, 22], [38, 2.4, 22], l, d, {
          fovStart: 56,
          fovEnd: 60,
        }),
        g
      ),
  },
  {
    id: "s08_space_station_world",
    f0: 210,
    f1: 240,
    scene: "space_station",
    transitionIn: "cut",
    mood: "space_orbit",
    bloom: true,
    night: true,
    label: "WORLD 3: ORBITAL SPACE STATION",
    sublabel: "Earth Orbit • Hubble • JWST • BrainStem & NASA EVA",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([0, 1.4, -2.5], 9.2, 1.3, 0.45, -0.25, l, d, { fov: 60 }),
        g
      ),
  },
  {
    id: "s09_virtual_city_world",
    f0: 240,
    f1: 270,
    scene: "virtual_city",
    transitionIn: "cut",
    mood: "modern_city",
    label: "WORLD 4: VIRTUAL CITY METAVERSE",
    sublabel: "Animated Khronos VirtualCity + CarConcept + Michelle",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([-3.8, 2.8, 19.5], [0, 2.2, 4], l, d, { pushFrac: 0.25, fov: 58 }),
        g
      ),
  },
  {
    id: "s10_scifi_command_lab",
    f0: 270,
    f1: 300,
    scene: "interior_scifi_lab",
    transitionIn: "cut",
    mood: "scifi_hangar",
    bloom: true,
    night: true,
    label: "INTERIOR: SCI-FI COMMAND LAB",
    sublabel: "Telemetry Holo • Ion Core • AI Engineer & Hacker",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([-3.2, 2.0, 4.2], [0, 1.2, -1.4], l, d, { pushFrac: 0.28, fov: 58 }),
        g
      ),
  },
  {
    id: "s11_podcast_studio",
    f0: 300,
    f1: 330,
    scene: "interior_podcast",
    transitionIn: "cut",
    mood: "cyberpunk_neon",
    bloom: true,
    night: true,
    label: "INTERIOR: ON-AIR PODCAST STUDIO",
    sublabel: "News Anchor • Streamer DJ • Cameras & BoomBox",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([0, 1.15, -1.2], 4.4, 0.75, 0.72, 1.25, l, d, { fov: 56 }),
        g
      ),
  },
  {
    id: "s12_hq_penthouse",
    f0: 330,
    f1: 360,
    scene: "interior_hq",
    transitionIn: "cut",
    mood: "luxury_lobby",
    bloom: true,
    label: "INTERIOR: EXECUTIVE HQ PENTHOUSE",
    sublabel: "Marble016 • Velvet Sofa • Royalty VIP & CEO",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([-2.4, 1.95, 3.8], [0, 1.1, -1.2], l, d, { pushFrac: 0.28, fov: 58 }),
        g
      ),
  },
  {
    id: "s13_police_station",
    f0: 360,
    f1: 390,
    scene: "interior_police",
    transitionIn: "cut",
    mood: "day_interior",
    label: "INTERIOR: METRO POLICE BRIEFING",
    sublabel: "Chief • Detective • Security • Firefighter",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([0.2, 1.15, -1.4], 4.6, 0.8, 0.65, 0.15, l, d, { fov: 58 }),
        g
      ),
  },
  {
    id: "s14_hospital_clinic",
    f0: 390,
    f1: 420,
    scene: "interior_hospital",
    transitionIn: "cut",
    mood: "day_interior",
    label: "INTERIOR: FUTURISTIC BIO CLINIC",
    sublabel: "Doctor • Nurse • Surgeon • Medical Props",
    cam: (l, d, g) =>
      withCartoonMotion(
        camPushIn([-2.5, 1.95, 3.9], [0.1, 1.15, -1.3], l, d, { pushFrac: 0.28, fov: 58 }),
        g
      ),
  },
  {
    id: "s15_cyber_apartment",
    f0: 420,
    f1: 450,
    scene: "interior_apt",
    transitionIn: "cut",
    mood: "evening_street",
    bloom: true,
    label: "INTERIOR: CYBER LOFT APARTMENT",
    sublabel: "Sofa • TV • Gamepad • Student & Courier Pizza",
    cam: (l, d, g) =>
      withCartoonMotion(
        camOrbit([-0.2, 1.15, -1.2], 4.4, 0.85, 0.2, 0.62, l, d, { fov: 58 }),
        g
      ),
  },
  {
    id: "s16_cast_36_lineup",
    f0: 450,
    f1: 480,
    scene: "studio_lineup",
    transitionIn: "cut",
    mood: "studio_clean",
    label: "STUDIO v6: 36 ROLES + RIGGED GLBs",
    sublabel: "All Professions • New Hats/Visors/Props • External Cast",
    cam: (l, d, g) =>
      withCartoonMotion(
        camMove(
          { pos: [-1.8, 2.5, 14.5], target: [-0.3, 1.1, 0], fov: 60 },
          { pos: [1.8, 2.5, 14.5], target: [0.3, 1.1, 0], fov: 60 },
          l,
          d
        ),
        g
      ),
  },
];
