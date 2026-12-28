import type { OBB2D } from "../../checkers/contacts";
import type { AssetPack } from "../assets/packs";
import type { SceneMood } from "../sets/lighting";

/** Master Neo-Metro open-world city dimensions: 200m x 200m (-100 .. +100 in X and Z). */
export const WORLD_HALF_SIZE = 100;
export const ROAD_HALF_WIDTH = 6.5;
export const WORLD_MONORAIL_Y = 12.0;

export interface WorldBuildingDef {
  id: string;
  district: "downtown" | "cafe" | "civic" | "park" | "scifi";
  cx: number;
  cz: number;
  w: number;
  d: number;
  h: number;
  yaw?: number;
  style:
    | "tower_glass"
    | "tower_solar"
    | "tower_onyx"
    | "brutalist"
    | "cafe"
    | "city_hall"
    | "pavilion"
    | "conservatory"
    | "scifi_lab"
    | "tokyo";
  facadeTex?: string;
  tint: string;
  accent?: string;
  rooftop?: "dome" | "spires" | "helipad";
  billboard?: { title: string; subtitle: string; face: "n" | "s" | "e" | "w" };
}

export interface WorldPoleDef {
  id: string;
  x: number;
  z: number;
  side: -1 | 1;
  rotY: number;
  isRed?: boolean;
}

export interface WorldSkybridgeDef {
  id: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  width?: number;
}

export interface WorldSpotDef {
  id: string;
  world: "neo_metro" | "space_station" | "neo_tokyo" | "virtual_city" | "interiors_hub";
  district: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  defaultMood: SceneMood;
  recommendedPacks: AssetPack[];
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  actorSlots: { x: number; y: number; z: number; yaw: number }[];
}

/** Primary 200m cross-avenues + outer perimeter boulevard loop (|x|,|z| in 87..96). */
export const WORLD_ROAD_OBBS: Record<string, OBB2D> = {
  main_ave_ns: { cx: 0, cz: 0, hx: ROAD_HALF_WIDTH, hz: 96, y0: -0.05, y1: 12 },
  cross_ave_ew: { cx: 0, cz: 0, hx: 96, hz: ROAD_HALF_WIDTH, y0: -0.05, y1: 12 },
  north_blvd: { cx: 0, cz: -91.5, hx: 96, hz: 4.5, y0: -0.05, y1: 12 },
  south_blvd: { cx: 0, cz: 91.5, hx: 96, hz: 4.5, y0: -0.05, y1: 12 },
  west_blvd: { cx: -91.5, cz: 0, hx: 4.5, hz: 96, y0: -0.05, y1: 12 },
  east_blvd: { cx: 91.5, cz: 0, hx: 4.5, hz: 96, y0: -0.05, y1: 12 },
};

/**
 * All Neo-Metro architectural structures strictly zoned inside the 4 superblocks (10..84 in |x|,|z|):
 *   NW (x: -84..-10, z: -84..-10) -> Downtown Futuristic + Cafe Corner + Littlest Tokyo
 *   NE (x: +10..+84, z: -84..-10) -> Civic Plaza & Grand City Hall
 *   SW (x: -84..-10, z: +10..+84) -> Central Eco-Park, Conservatory & Wellness Clinic
 *   SE (x: +10..+84, z: +10..+84) -> Future Tech / Spaceport Campus
 */
export const WORLD_BUILDINGS: WorldBuildingDef[] = [
  // --- NW: Downtown Financial & Cafe Alley ---
  {
    id: "corner_cafe",
    district: "cafe",
    cx: -15.5,
    cz: -12.5,
    w: 7.5,
    d: 6.5,
    h: 7.4,
    style: "cafe",
    facadeTex: "brick",
    tint: "#C96E4B",
    accent: "#FDE047",
    rooftop: "dome",
  },
  {
    id: "tower_alpha",
    district: "downtown",
    cx: -26,
    cz: -27,
    w: 12,
    d: 12,
    h: 40,
    style: "tower_glass",
    facadeTex: "Facade021A",
    tint: "#B8D8F0",
    accent: "#00E5FF",
    rooftop: "spires",
    billboard: { title: "AERO CORP", subtitle: "NEXT-GEN TRANSIT", face: "e" },
  },
  {
    id: "tower_beta",
    district: "downtown",
    cx: -44,
    cz: -36,
    w: 11,
    d: 11,
    h: 30,
    style: "tower_onyx",
    facadeTex: "Facade024A",
    tint: "#9AAFC4",
    accent: "#EC4899",
    rooftop: "helipad",
  },
  {
    id: "tower_gamma",
    district: "downtown",
    cx: -23,
    cz: -48,
    w: 12,
    d: 10,
    h: 35,
    style: "tower_solar",
    facadeTex: "Facade023A",
    tint: "#CBE0EE",
    accent: "#38BDF8",
    rooftop: "dome",
    billboard: { title: "NEON WAVE", subtitle: "24H STREAM HUB", face: "e" },
  },
  {
    id: "tower_delta",
    district: "downtown",
    cx: -60,
    cz: -48,
    w: 11,
    d: 12,
    h: 26,
    style: "brutalist",
    facadeTex: "Facade022A",
    tint: "#D5CFC4",
    accent: "#F59E0B",
    rooftop: "spires",
  },
  {
    id: "tower_epsilon",
    district: "downtown",
    cx: -42,
    cz: -60,
    w: 12,
    d: 10,
    h: 25,
    style: "tower_glass",
    facadeTex: "Facade025A",
    tint: "#A5C4DF",
    accent: "#22D3EE",
    rooftop: "helipad",
  },
  {
    id: "cyber_arcade_north",
    district: "downtown",
    cx: -72,
    cz: -36,
    w: 10,
    d: 12,
    h: 22,
    style: "tower_onyx",
    facadeTex: "Facade025B",
    tint: "#C4B5FD",
    accent: "#A855F7",
    rooftop: "spires",
  },
  {
    id: "littlest_tokyo_hub",
    district: "cafe",
    cx: -50,
    cz: -18,
    w: 9.5,
    d: 9.5,
    h: 9.5,
    style: "tokyo",
    tint: "#EEDCC5",
  },

  // --- NE: Civic Plaza & Grand City Hall ---
  {
    id: "city_hall",
    district: "civic",
    cx: 36,
    cz: -42,
    w: 12,
    d: 10,
    h: 9.0,
    style: "city_hall",
    tint: "#EAE2D3",
  },
  {
    id: "civic_west_wing",
    district: "civic",
    cx: 18,
    cz: -48,
    w: 9,
    d: 8,
    h: 12,
    style: "brutalist",
    facadeTex: "Marble012",
    tint: "#E2DCD2",
    accent: "#F59E0B",
    rooftop: "dome",
  },
  {
    id: "civic_east_wing",
    district: "civic",
    cx: 54,
    cz: -48,
    w: 9,
    d: 8,
    h: 12,
    style: "brutalist",
    facadeTex: "Marble012",
    tint: "#E2DCD2",
    accent: "#F59E0B",
    rooftop: "dome",
  },
  {
    id: "civic_museum",
    district: "civic",
    cx: 56,
    cz: -20,
    w: 10,
    d: 8,
    h: 10,
    style: "tower_onyx",
    facadeTex: "Onyx015",
    tint: "#D6CFC3",
    accent: "#38BDF8",
    rooftop: "dome",
  },
  {
    id: "civic_gallery",
    district: "civic",
    cx: 72,
    cz: -36,
    w: 10,
    d: 10,
    h: 16,
    style: "tower_glass",
    facadeTex: "Travertine009",
    tint: "#EDE7DC",
    accent: "#F59E0B",
    rooftop: "helipad",
  },
  {
    id: "civic_spire_n",
    district: "civic",
    cx: 36,
    cz: -70,
    w: 14,
    d: 10,
    h: 32,
    style: "tower_glass",
    facadeTex: "Marble016",
    tint: "#E2E8F0",
    accent: "#38BDF8",
    rooftop: "spires",
    billboard: { title: "CIVIC GRID", subtitle: "SOLAR SMART CITY", face: "s" },
  },
  {
    id: "civic_tower_ne",
    district: "civic",
    cx: 70,
    cz: -66,
    w: 11,
    d: 11,
    h: 28,
    style: "tower_solar",
    facadeTex: "Facade021B",
    tint: "#CBD5E1",
    accent: "#F59E0B",
    rooftop: "spires",
  },

  // --- SW: Central Eco-Park & Wellness Pavilion ---
  {
    id: "park_pavilion",
    district: "park",
    cx: -50,
    cz: 52,
    w: 9,
    d: 7,
    h: 5.5,
    style: "pavilion",
    tint: "#DFCFB8",
  },
  {
    id: "park_conservatory",
    district: "park",
    cx: -58,
    cz: 26,
    w: 12,
    d: 12,
    h: 7.5,
    style: "conservatory",
    tint: "#A7F3D0",
    accent: "#10B981",
  },
  {
    id: "eco_clinic",
    district: "park",
    cx: -24,
    cz: 70,
    w: 12,
    d: 9,
    h: 14,
    style: "tower_glass",
    facadeTex: "Facade024B",
    tint: "#E0F2FE",
    accent: "#10B981",
    rooftop: "helipad",
    billboard: { title: "BIO CLINIC", subtitle: "GREEN MEDLAB", face: "n" },
  },
  {
    id: "eco_tower_sw",
    district: "park",
    cx: -72,
    cz: 68,
    w: 11,
    d: 11,
    h: 24,
    style: "tower_solar",
    facadeTex: "Facade022A",
    tint: "#D1FAE5",
    accent: "#34D399",
    rooftop: "dome",
  },

  // --- SE: Futuristic Tech / Spaceport Campus ---
  {
    id: "scifi_hq",
    district: "scifi",
    cx: 38,
    cz: 42,
    w: 14,
    d: 14,
    h: 24,
    style: "scifi_lab",
    facadeTex: "SolarPanel003",
    tint: "#7EC8E8",
    accent: "#00E5FF",
    rooftop: "helipad",
    billboard: { title: "ORBIT LABS", subtitle: "QUANTUM DRIVE", face: "w" },
  },
  {
    id: "scifi_dome_north",
    district: "scifi",
    cx: 20,
    cz: 21,
    w: 9.5,
    d: 9.5,
    h: 13,
    style: "tower_solar",
    facadeTex: "Metal049A",
    tint: "#A5C4D4",
    accent: "#00E5FF",
    rooftop: "dome",
  },
  {
    id: "scifi_tower_east",
    district: "scifi",
    cx: 58,
    cz: 22,
    w: 10,
    d: 10,
    h: 32,
    style: "tower_onyx",
    facadeTex: "Metal064",
    tint: "#93B7D6",
    accent: "#EC4899",
    rooftop: "spires",
  },
  {
    id: "scifi_hangar",
    district: "scifi",
    cx: 56,
    cz: 60,
    w: 12,
    d: 9,
    h: 10,
    style: "scifi_lab",
    facadeTex: "CorrugatedSteel009",
    tint: "#B8C4CF",
    accent: "#F59E0B",
    rooftop: "dome",
  },
  {
    id: "scifi_reactor",
    district: "scifi",
    cx: 20,
    cz: 64,
    w: 11,
    d: 11,
    h: 18,
    style: "tower_onyx",
    facadeTex: "Onyx013",
    tint: "#7DD3FC",
    accent: "#22D3EE",
    rooftop: "dome",
  },
  {
    id: "scifi_spire_se",
    district: "scifi",
    cx: 74,
    cz: 42,
    w: 10,
    d: 10,
    h: 36,
    style: "tower_glass",
    facadeTex: "Facade023A",
    tint: "#93C5FD",
    accent: "#00E5FF",
    rooftop: "spires",
  },
  {
    id: "scifi_data_center",
    district: "scifi",
    cx: 74,
    cz: 70,
    w: 11,
    d: 11,
    h: 22,
    style: "scifi_lab",
    facadeTex: "SolarPanel003",
    tint: "#67E8F9",
    accent: "#A855F7",
    rooftop: "helipad",
  },
];

export function buildingToOBB(b: WorldBuildingDef): OBB2D {
  return {
    cx: b.cx,
    cz: b.cz,
    hx: b.w * 0.5,
    hz: b.d * 0.5,
    yaw: b.yaw ?? 0,
    y0: 0,
    y1: b.h,
  };
}

/** High-altitude titanium-glass skybridges linking key Neo-Metro towers cleanly overhead. */
export const WORLD_SKYBRIDGES: WorldSkybridgeDef[] = [
  { id: "sb_alpha_gamma", x0: -26, z0: -27, x1: -23, z1: -48, y: 18, width: 2.8 },
  { id: "sb_beta_delta", x0: -44, z0: -36, x1: -60, z1: -48, y: 15, width: 2.6 },
  { id: "sb_scifi_east", x0: 38, z0: 42, x1: 58, z1: 22, y: 16, width: 2.8 },
  { id: "sb_civic_wings", x0: 18, z0: -48, x1: 36, z1: -70, y: 10.5, width: 2.4 },
];

/** Monorail pylons strictly on outer-perimeter sidewalk strip (|x|,|z| in 82..84, clear of roads 87..96 and buildings <= 80). */
export const WORLD_MONORAIL_PYLONS: { id: string; x: number; z: number }[] = [
  { id: "mr_nw", x: -83, z: -83 },
  { id: "mr_n1", x: -30, z: -83 },
  { id: "mr_n2", x: 30, z: -83 },
  { id: "mr_ne", x: 83, z: -83 },
  { id: "mr_e1", x: 83, z: -30 },
  { id: "mr_e2", x: 83, z: 30 },
  { id: "mr_se", x: 83, z: 83 },
  { id: "mr_s1", x: 30, z: 83 },
  { id: "mr_s2", x: -30, z: 83 },
  { id: "mr_sw", x: -83, z: 83 },
  { id: "mr_w1", x: -83, z: 30 },
  { id: "mr_w2", x: -83, z: -30 },
];

/** Sidewalk-mounted cantilever traffic signals at central crossroads. */
export const WORLD_TRAFFIC_POLES: WorldPoleDef[] = [
  { id: "tl_nw", x: -7.8, z: -7.8, side: -1, rotY: 0, isRed: true },
  { id: "tl_ne", x: 7.8, z: -7.8, side: 1, rotY: 0, isRed: true },
  { id: "tl_se", x: 7.8, z: 7.8, side: -1, rotY: Math.PI, isRed: false },
  { id: "tl_sw", x: -7.8, z: 7.8, side: 1, rotY: Math.PI, isRed: false },
];

/**
 * 24+ pre-validated hero stage anchors across Neo-Metro, Orbital Space Station, Neo Tokyo, Virtual City,
 * and all 9 interior sets — so stories drop actors right in with zero re-layout needed.
 */
export const WORLD_SPOTS: Record<string, WorldSpotDef> = {
  // --- NEO METRO EXTERIORS ---
  intersection_center: {
    id: "intersection_center",
    world: "neo_metro",
    district: "roads",
    x: 0,
    y: 0,
    z: 0,
    radius: 4.5,
    defaultMood: "modern_city",
    recommendedPacks: ["core", "downtown", "vehicles", "hdris_day"],
    camPos: [-12, 5.5, 16],
    camTarget: [0, 1.5, -2],
    fov: 56,
    actorSlots: [
      { x: -8.2, y: 0.12, z: 9.2, yaw: 0.5 },
      { x: 8.2, y: 0.12, z: 9.2, yaw: -0.5 },
    ],
  },
  crosswalk_south: {
    id: "crosswalk_south",
    world: "neo_metro",
    district: "roads",
    x: 0,
    y: 0,
    z: 9.5,
    radius: 2.5,
    defaultMood: "modern_city",
    recommendedPacks: ["core", "vehicles", "hdris_day"],
    camPos: [5.5, 2.2, 17],
    camTarget: [0, 1.1, 8.5],
    fov: 54,
    actorSlots: [
      { x: -1.6, y: 0, z: 9.5, yaw: 0.2 },
      { x: 1.6, y: 0, z: 9.5, yaw: -0.2 },
    ],
  },
  downtown_blvd: {
    id: "downtown_blvd",
    world: "neo_metro",
    district: "downtown",
    x: -11.5,
    y: 0.12,
    z: -30,
    radius: 2.4,
    defaultMood: "station_night",
    recommendedPacks: ["core", "downtown", "vehicles", "hdris_night"],
    camPos: [-3.5, 2.4, -22],
    camTarget: [-14, 3.0, -32],
    fov: 56,
    actorSlots: [
      { x: -10.2, y: 0.12, z: -29.2, yaw: 0.9 },
      { x: -11.8, y: 0.12, z: -31.5, yaw: 0.4 },
    ],
  },
  downtown_plaza: {
    id: "downtown_plaza",
    world: "neo_metro",
    district: "downtown",
    x: -13.5,
    y: 0.12,
    z: -24,
    radius: 2.2,
    defaultMood: "modern_city",
    recommendedPacks: ["core", "downtown", "vehicles", "hdris_day"],
    camPos: [-6.5, 2.4, -18],
    camTarget: [-16, 2.5, -26],
    fov: 56,
    actorSlots: [
      { x: -12.8, y: 0.12, z: -23.5, yaw: 0.6 },
      { x: -14.2, y: 0.12, z: -24.8, yaw: -0.5 },
    ],
  },
  cafe_terrace: {
    id: "cafe_terrace",
    world: "neo_metro",
    district: "cafe",
    x: -13.5,
    y: 0.12,
    z: -18.5,
    radius: 2.2,
    defaultMood: "modern_city",
    recommendedPacks: ["core", "downtown", "cafe", "hdris_day"],
    camPos: [-8.2, 2.4, -24.5],
    camTarget: [-15.2, 2.0, -14.5],
    fov: 54,
    actorSlots: [
      { x: -13.8, y: 0.12, z: -17.2, yaw: 2.6 },
      { x: -12.0, y: 0.12, z: -17.0, yaw: -2.4 },
      { x: -15.6, y: 0.12, z: -18.8, yaw: 0.2 },
    ],
  },
  tokyo_corner: {
    id: "tokyo_corner",
    world: "neo_metro",
    district: "cafe",
    x: -50,
    y: 0.12,
    z: -11.5,
    radius: 2.2,
    defaultMood: "golden_hour",
    recommendedPacks: ["core", "downtown", "tokyo", "hdris_day"],
    camPos: [-45, 3.2, -3.5],
    camTarget: [-50, 3.6, -17],
    fov: 56,
    actorSlots: [
      { x: -49.0, y: 0.12, z: -11.5, yaw: 0.25 },
      { x: -51.2, y: 0.12, z: -11.8, yaw: -0.35 },
    ],
  },
  civic_steps: {
    id: "civic_steps",
    world: "neo_metro",
    district: "civic",
    x: 36,
    y: 0.12,
    z: -30,
    radius: 3.0,
    defaultMood: "rooftop_day",
    recommendedPacks: ["core", "civic", "hdris_day"],
    camPos: [28, 3.4, -18],
    camTarget: [36, 3.2, -40],
    fov: 54,
    actorSlots: [
      { x: 34.5, y: 0.12, z: -29.5, yaw: 0.2 },
      { x: 37.5, y: 0.12, z: -29.5, yaw: -0.3 },
    ],
  },
  civic_fountain: {
    id: "civic_fountain",
    world: "neo_metro",
    district: "civic",
    x: 24,
    y: 0.12,
    z: -14.5,
    radius: 2.6,
    defaultMood: "golden_hour",
    recommendedPacks: ["core", "civic", "hdris_day"],
    camPos: [16.5, 3.8, -8.5],
    camTarget: [27.5, 2.2, -25],
    fov: 54,
    actorSlots: [
      { x: 21.0, y: 0.12, z: -15.5, yaw: 0.8 },
      { x: 29.0, y: 0.12, z: -24.0, yaw: -0.4 },
      { x: 30.8, y: 0.12, z: -24.5, yaw: 1.1 },
    ],
  },
  park_lawn: {
    id: "park_lawn",
    world: "neo_metro",
    district: "park",
    x: -24,
    y: 0.12,
    z: 24,
    radius: 3.0,
    defaultMood: "day_street",
    recommendedPacks: ["core", "park", "rigged", "hdris_day"],
    camPos: [-19, 3.0, 17],
    camTarget: [-31, 1.5, 32],
    fov: 58,
    actorSlots: [
      { x: -27.5, y: 0.12, z: 31.5, yaw: 0.9 },
      { x: -29.2, y: 0.12, z: 32.8, yaw: -0.4 },
    ],
  },
  park_conservatory: {
    id: "park_conservatory",
    world: "neo_metro",
    district: "park",
    x: -44,
    y: 0.12,
    z: 26,
    radius: 2.8,
    defaultMood: "rooftop_day",
    recommendedPacks: ["core", "park", "rigged", "hdris_day"],
    camPos: [-39, 3.2, 16],
    camTarget: [-54, 2.8, 26],
    fov: 56,
    actorSlots: [
      { x: -44.5, y: 0.12, z: 24.5, yaw: 0.5 },
      { x: -46.2, y: 0.12, z: 27.0, yaw: -0.6 },
    ],
  },
  park_pond_bank: {
    id: "park_pond_bank",
    world: "neo_metro",
    district: "park",
    x: -34,
    y: 0.12,
    z: 31.5,
    radius: 2.4,
    defaultMood: "day_street",
    recommendedPacks: ["core", "park", "rigged", "hdris_day"],
    camPos: [-25.5, 3.0, 26.5],
    camTarget: [-34, 1.4, 37],
    fov: 58,
    actorSlots: [
      { x: -31.0, y: 0.12, z: 31.2, yaw: -0.3 },
      { x: -35.5, y: 0.12, z: 31.0, yaw: 0.4 },
    ],
  },
  scifi_pad: {
    id: "scifi_pad",
    world: "neo_metro",
    district: "scifi",
    x: 38,
    y: 0.12,
    z: 22,
    radius: 2.8,
    defaultMood: "scifi_hangar",
    recommendedPacks: ["core", "scifi", "space", "vehicles", "hdris_scifi"],
    camPos: [26, 3.6, 12],
    camTarget: [38, 2.2, 23],
    fov: 58,
    actorSlots: [
      { x: 31.5, y: 0.12, z: 18.5, yaw: 0.6 },
      { x: 33.4, y: 0.12, z: 19.2, yaw: -0.8 },
    ],
  },
  scifi_apron: {
    id: "scifi_apron",
    world: "neo_metro",
    district: "scifi",
    x: 24,
    y: 0.12,
    z: 42,
    radius: 2.8,
    defaultMood: "scifi_hangar",
    recommendedPacks: ["core", "scifi", "vehicles", "hdris_scifi"],
    camPos: [14, 3.2, 34],
    camTarget: [32, 3.0, 42],
    fov: 56,
    actorSlots: [
      { x: 23.0, y: 0.12, z: 40.5, yaw: 0.7 },
      { x: 25.0, y: 0.12, z: 42.5, yaw: -0.5 },
    ],
  },
  rooftop_skyline: {
    id: "rooftop_skyline",
    world: "neo_metro",
    district: "downtown",
    x: -44,
    y: 31.3,
    z: -36,
    radius: 3.0,
    defaultMood: "rooftop_sunset",
    recommendedPacks: ["core", "downtown", "hdris_day"],
    camPos: [-38, 33.5, -28],
    camTarget: [-44, 32.0, -37],
    fov: 56,
    actorSlots: [
      { x: -45.0, y: 31.3, z: -36.0, yaw: 0.4 },
      { x: -43.0, y: 31.3, z: -36.5, yaw: -0.5 },
    ],
  },

  // --- DEDICATED WORLDS ---
  orbital_deck: {
    id: "orbital_deck",
    world: "space_station",
    district: "orbital",
    x: 0,
    y: 0,
    z: 0,
    radius: 5.0,
    defaultMood: "space_orbit",
    recommendedPacks: ["space", "scifi", "rigged", "hdris_scifi"],
    camPos: [4.5, 2.6, 8.2],
    camTarget: [0, 1.4, -2.5],
    fov: 60,
    actorSlots: [
      { x: -1.4, y: 0, z: 1.5, yaw: 0.4 },
      { x: 1.4, y: 0, z: 1.2, yaw: -0.4 },
    ],
  },
  neo_tokyo_alley: {
    id: "neo_tokyo_alley",
    world: "neo_tokyo",
    district: "tokyo",
    x: 0,
    y: 0,
    z: 6.5,
    radius: 3.5,
    defaultMood: "cyberpunk_neon",
    recommendedPacks: ["tokyo", "vehicles", "rigged", "hdris_night"],
    camPos: [4.2, 2.5, 13.5],
    camTarget: [0, 2.8, 0],
    fov: 58,
    actorSlots: [
      { x: -1.5, y: 0, z: 6.5, yaw: 0.3 },
      { x: 1.4, y: 0, z: 6.8, yaw: -0.4 },
    ],
  },
  virtual_city_center: {
    id: "virtual_city_center",
    world: "virtual_city",
    district: "metaverse",
    x: 0,
    y: 0,
    z: 14,
    radius: 4.5,
    defaultMood: "modern_city",
    recommendedPacks: ["virtual_city", "vehicles", "rigged", "hdris_day"],
    camPos: [-12, 9.5, 26],
    camTarget: [0, 3.0, 0],
    fov: 58,
    actorSlots: [
      { x: -2.0, y: 0, z: 14.0, yaw: 0.3 },
      { x: 2.0, y: 0, z: 14.0, yaw: -0.3 },
    ],
  },

  // --- 9 PRE-DRESSED INTERIORS ---
  int_scifi_corridor: {
    id: "int_scifi_corridor",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 2.5,
    defaultMood: "scifi_hangar",
    recommendedPacks: ["interior_scifi", "rigged", "hdris_scifi"],
    camPos: [0.4, 1.7, 4.8],
    camTarget: [0, 1.25, -0.5],
    fov: 62,
    actorSlots: [
      { x: -0.8, y: 0, z: -1.2, yaw: 0.25 },
      { x: 0.8, y: 0, z: 0.4, yaw: -0.3 },
    ],
  },
  int_scifi_command_lab: {
    id: "int_scifi_command_lab",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 3.0,
    defaultMood: "scifi_hangar",
    recommendedPacks: ["interior_scifi", "space", "rigged", "hdris_scifi"],
    camPos: [-3.2, 2.0, 4.2],
    camTarget: [0, 1.2, -1.4],
    fov: 58,
    actorSlots: [
      { x: -1.2, y: 0, z: -0.5, yaw: 0.45 },
      { x: 1.2, y: 0, z: -0.7, yaw: -0.45 },
    ],
  },
  int_cafe: {
    id: "int_cafe",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 2.5,
    defaultMood: "cafe_cozy",
    recommendedPacks: ["interior_cafe", "rigged", "hdris_interior"],
    camPos: [-3.1, 1.85, 2.6],
    camTarget: [0, 1.1, -1.2],
    fov: 56,
    actorSlots: [
      { x: -1.1, y: 0, z: -0.4, yaw: 0.35 },
      { x: 1.0, y: 0, z: -0.7, yaw: -0.4 },
    ],
  },
  int_hq_office: {
    id: "int_hq_office",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 3.0,
    defaultMood: "luxury_lobby",
    recommendedPacks: ["interior_hq", "hdris_interior"],
    camPos: [2.2, 2.0, 3.8],
    camTarget: [-0.2, 1.1, -1.2],
    fov: 58,
    actorSlots: [
      { x: -1.0, y: 0, z: -0.4, yaw: 0.45 },
      { x: 1.0, y: 0, z: -0.6, yaw: -0.55 },
    ],
  },
  int_police_station: {
    id: "int_police_station",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 3.0,
    defaultMood: "day_interior",
    recommendedPacks: ["interior_police", "hdris_interior"],
    camPos: [-2.4, 1.95, 3.8],
    camTarget: [0.2, 1.15, -1.4],
    fov: 58,
    actorSlots: [
      { x: -1.2, y: 0, z: -0.4, yaw: 0.4 },
      { x: 1.1, y: 0, z: -0.5, yaw: -0.5 },
    ],
  },
  int_hospital_clinic: {
    id: "int_hospital_clinic",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 3.0,
    defaultMood: "day_interior",
    recommendedPacks: ["interior_hospital", "hdris_interior"],
    camPos: [2.4, 1.95, 3.9],
    camTarget: [-0.2, 1.15, -1.3],
    fov: 58,
    actorSlots: [
      { x: -1.1, y: 0, z: -0.3, yaw: 0.45 },
      { x: 1.0, y: 0, z: -0.6, yaw: -0.4 },
    ],
  },
  int_podcast_studio: {
    id: "int_podcast_studio",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 2.8,
    defaultMood: "cyberpunk_neon",
    recommendedPacks: ["interior_studio", "hdris_scifi"],
    camPos: [-2.2, 1.8, 3.7],
    camTarget: [0.1, 1.1, -1.2],
    fov: 56,
    actorSlots: [
      { x: -1.1, y: 0, z: -0.5, yaw: 0.5 },
      { x: 1.1, y: 0, z: -0.5, yaw: -0.5 },
    ],
  },
  int_cyber_apartment: {
    id: "int_cyber_apartment",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 2.8,
    defaultMood: "evening_street",
    recommendedPacks: ["interior_apt", "hdris_night"],
    camPos: [2.3, 1.9, 3.6],
    camTarget: [-0.2, 1.1, -1.2],
    fov: 58,
    actorSlots: [
      { x: -0.9, y: 0, z: -0.3, yaw: 0.4 },
      { x: 1.1, y: 0, z: -0.6, yaw: -0.5 },
    ],
  },
  int_studio_void: {
    id: "int_studio_void",
    world: "interiors_hub",
    district: "interior",
    x: 0,
    y: 0,
    z: 0,
    radius: 5.0,
    defaultMood: "studio_clean",
    recommendedPacks: ["rigged", "hdris_scifi"],
    camPos: [0, 2.0, 11.2],
    camTarget: [0, 1.0, 0],
    fov: 58,
    actorSlots: [
      { x: -1.2, y: 0, z: 0, yaw: 0 },
      { x: 1.2, y: 0, z: 0, yaw: 0 },
    ],
  },
};
