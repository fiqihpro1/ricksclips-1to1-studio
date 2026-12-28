// Reusable RicksClips3000 lighting presets calibrated to look_and_light.md & P068/P073/P074/P136.
// - Strong warm key vs cool blue/lilac fill (never grey dead shadows)
// - Built-in SiteLight output so 2D characters match set lighting dynamically
// - Includes at least 1 dark saturated shot regime per video (P068, P136)
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mountLight, paintedSky, fogExp2, palette, type Light, type Palette } from "../light";
import type { SiteLight } from "../character/paint";
import { getGameHdri } from "./glb";

const _pmremCache = new WeakMap<THREE.WebGLRenderer, Map<string, { env: THREE.Texture; sunAz: number }>>();

const HDRI_BY_MOOD: Record<SceneMood, { key: string; intensity: number }> = {
  day_street: { key: "day", intensity: 0.68 },
  day_interior: { key: "events_hall", intensity: 0.66 },
  night_street: { key: "night", intensity: 0.48 },
  night_interior: { key: "night", intensity: 0.52 },
  dramatic_dark: { key: "interior", intensity: 0.55 },
  modern_city: { key: "canary_wharf", intensity: 0.68 },
  golden_hour: { key: "interior", intensity: 0.72 },
  evening_street: { key: "modern_evening", intensity: 0.64 },
  cyberpunk_neon: { key: "shanghai_bund", intensity: 0.74 },
  scifi_hangar: { key: "hangar", intensity: 0.7 },
  studio_clean: { key: "studio", intensity: 0.72 },
  cafe_cozy: { key: "comfy_cafe", intensity: 0.68 },
  luxury_lobby: { key: "cinema_lobby", intensity: 0.7 },
  station_night: { key: "shanghai_bund", intensity: 0.68 },
  rooftop_day: { key: "hotel_rooftop_balcony", intensity: 0.68 },
  rooftop_sunset: { key: "interior", intensity: 0.74 },
  industrial_dusk: { key: "industrial_sunset_puresky", intensity: 0.68 },
  garage_moody: { key: "garage", intensity: 0.62 },
  space_orbit: { key: "dikhololo_night", intensity: 0.66 },
};

function getBakedPmrem(gl: THREE.WebGLRenderer, hdrKey: string): { env: THREE.Texture; sunAz: number } {
  let map = _pmremCache.get(gl);
  if (!map) {
    map = new Map();
    _pmremCache.set(gl, map);
  }
  const hit = map.get(hdrKey);
  if (hit) return hit;

  const gen = new THREE.PMREMGenerator(gl);
  const hdr = getGameHdri(hdrKey) ?? getGameHdri("day") ?? getGameHdri("interior");
  if (hdr) {
    gen.compileEquirectangularShader();
    const rt = gen.fromEquirectangular(hdr.tex);
    rt.texture.userData.sharedAsset = true;
    gen.dispose();
    const entry = { env: rt.texture, sunAz: hdr.sunAz };
    map.set(hdrKey, entry);
    return entry;
  }

  // Fallback only if HDRIs were not preloaded
  const room = new RoomEnvironment();
  const rt = gen.fromScene(room, 0.04);
  rt.texture.userData.sharedAsset = true;
  room.dispose();
  gen.dispose();
  const entry = { env: rt.texture, sunAz: 0 };
  map.set(hdrKey, entry);
  return entry;
}

/** Bind preloaded Poly Haven HDRI PMREM environment & ACESFilmicToneMapping onto a scene/renderer. */
export function bindSceneEnvironment(
  scene: THREE.Scene,
  gl: THREE.WebGLRenderer,
  mood: SceneMood,
  intensityOverride?: number
): void {
  const cfg = MOODS[mood];
  const spec = HDRI_BY_MOOD[mood];
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = gl.toneMappingExposure || 1.0;

  try {
    const baked = getBakedPmrem(gl, spec.key);
    scene.environment = baked.env;
    scene.environmentIntensity = intensityOverride ?? spec.intensity;
    scene.environmentRotation.set(0, baked.sunAz - Math.atan2(cfg.keyDir[2], cfg.keyDir[0]), 0);
  } catch {
    scene.environment = null;
  }
}

export type SceneMood =
  | "day_street"
  | "night_street"
  | "day_interior"
  | "night_interior"
  | "dramatic_dark"
  | "modern_city"
  | "golden_hour"
  | "evening_street"
  | "cyberpunk_neon"
  | "scifi_hangar"
  | "studio_clean"
  | "cafe_cozy"
  | "luxury_lobby"
  | "station_night"
  | "rooftop_day"
  | "rooftop_sunset"
  | "industrial_dusk"
  | "garage_moody"
  | "space_orbit";

export interface MoodConfig {
  bg: string;
  keyDir: [number, number, number];
  keyColor: string;
  keyStrength: number;
  skyCol: string;
  groundCol: string;
  fill: number;
  skyTop: string;
  horizon: string;
  fogNear: number;
  fogFar: number;
  fogDensity?: number;
  hasSky: boolean;
  character: {
    shadow: string;
    shadowStrength: number;
    shadowLength: number;
    site: SiteLight;
  };
}

export const MOODS: Record<SceneMood, MoodConfig> = {
  day_street: {
    bg: "#88c2f0",
    keyDir: [0.58, 0.72, 0.45],
    keyColor: "#ffe8c6",
    keyStrength: 3.1,
    skyCol: "#99c4ff",
    groundCol: "#cfd8e8",
    fill: 0.88,
    skyTop: "#2f73c9",
    horizon: "#c9e2f6",
    fogNear: 28,
    fogFar: 180,
    fogDensity: 0.0026,
    hasSky: true,
    character: {
      shadow: "#36467e",
      shadowStrength: 0.48,
      shadowLength: 1.2,
      site: { color: "#fff4e6", ambient: "#b6c5e8" },
    },
  },
  night_street: {
    bg: "#16244f",
    keyDir: [-0.55, 0.58, 0.6],
    keyColor: "#9ab6ff",
    keyStrength: 1.55,
    skyCol: "#3d62cc",
    groundCol: "#25346b",
    fill: 1.15,
    skyTop: "#0e1842",
    horizon: "#2b478f",
    fogNear: 24,
    fogFar: 150,
    fogDensity: 0.0036,
    hasSky: true,
    character: {
      shadow: "#10183a",
      shadowStrength: 0.55,
      shadowLength: 1.1,
      site: { color: "#c8d8ff", ambient: "#7e92d8" },
    },
  },
  day_interior: {
    bg: "#d8dee8",
    keyDir: [0.72, 0.56, 0.42],
    keyColor: "#fff0d8",
    keyStrength: 2.65,
    skyCol: "#b8d0f2",
    groundCol: "#9e8b82",
    fill: 0.82,
    skyTop: "#6498d8",
    horizon: "#dbe8f6",
    fogNear: 35,
    fogFar: 120,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#4a3346",
      shadowStrength: 0.46,
      shadowLength: 1.0,
      site: { color: "#fff5e8", ambient: "#bfc6de" },
    },
  },
  night_interior: {
    bg: "#182040",
    keyDir: [0.25, 0.85, 0.45],
    keyColor: "#ffb86c",
    keyStrength: 1.9,
    skyCol: "#2e417d",
    groundCol: "#1b1d36",
    fill: 0.55,
    skyTop: "#131b3b",
    horizon: "#233266",
    fogNear: 18,
    fogFar: 90,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#161934",
      shadowStrength: 0.58,
      shadowLength: 1.1,
      site: { color: "#ffd29e", ambient: "#6d7ab2" },
    },
  },
  dramatic_dark: {
    bg: "#10162d",
    keyDir: [0.15, 0.92, 0.4],
    keyColor: "#ffdca0",
    keyStrength: 2.2,
    skyCol: "#263a74",
    groundCol: "#12152a",
    fill: 0.4,
    skyTop: "#0a1026",
    horizon: "#1a2852",
    fogNear: 15,
    fogFar: 80,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#0d1228",
      shadowStrength: 0.6,
      shadowLength: 1.0,
      site: { color: "#ffe4b8", ambient: "#5f6ea8" },
    },
  },
  modern_city: {
    bg: "#9ac7f0",
    keyDir: [0.62, 0.76, 0.42],
    keyColor: "#fff4df",
    keyStrength: 3.2,
    skyCol: "#a9d0ff",
    groundCol: "#cfd8e8",
    fill: 0.92,
    skyTop: "#2768c2",
    horizon: "#d2e8fa",
    fogNear: 55,
    fogFar: 260,
    fogDensity: 0.0024,
    hasSky: true,
    character: {
      shadow: "#36467e",
      shadowStrength: 0.46,
      shadowLength: 1.15,
      site: { color: "#fff7ec", ambient: "#bccbe8" },
    },
  },
  golden_hour: {
    bg: "#eab37e",
    keyDir: [-0.72, 0.36, 0.58],
    keyColor: "#ffc484",
    keyStrength: 3.1,
    skyCol: "#ffcca0",
    groundCol: "#8a686e",
    fill: 0.95,
    skyTop: "#3d5fa8",
    horizon: "#ffd8ad",
    fogNear: 48,
    fogFar: 240,
    fogDensity: 0.003,
    hasSky: true,
    character: {
      shadow: "#4d355e",
      shadowStrength: 0.52,
      shadowLength: 1.6,
      site: { color: "#ffe0b6", ambient: "#c8a8c6" },
    },
  },
  evening_street: {
    bg: "#2b3868",
    keyDir: [-0.52, 0.44, 0.72],
    keyColor: "#ffbe7a",
    keyStrength: 1.85,
    skyCol: "#5a74bd",
    groundCol: "#393458",
    fill: 0.95,
    skyTop: "#1a2556",
    horizon: "#6a5c8d",
    fogNear: 40,
    fogFar: 210,
    fogDensity: 0.0032,
    hasSky: true,
    character: {
      shadow: "#181d40",
      shadowStrength: 0.52,
      shadowLength: 1.35,
      site: { color: "#ffd8ac", ambient: "#8c92c9" },
    },
  },
  cyberpunk_neon: {
    bg: "#101736",
    keyDir: [-0.45, 0.62, 0.64],
    keyColor: "#80e5ff",
    keyStrength: 1.65,
    skyCol: "#4f64c8",
    groundCol: "#2d1f46",
    fill: 1.05,
    skyTop: "#090f29",
    horizon: "#2b3672",
    fogNear: 38,
    fogFar: 200,
    fogDensity: 0.0034,
    hasSky: true,
    character: {
      shadow: "#101233",
      shadowStrength: 0.56,
      shadowLength: 1.15,
      site: { color: "#b6f0ff", ambient: "#8278c4" },
    },
  },
  scifi_hangar: {
    bg: "#162033",
    keyDir: [0.35, 0.88, 0.32],
    keyColor: "#e4f4ff",
    keyStrength: 2.35,
    skyCol: "#70a8d8",
    groundCol: "#2b3446",
    fill: 0.9,
    skyTop: "#0d1628",
    horizon: "#233654",
    fogNear: 24,
    fogFar: 130,
    fogDensity: 0.002,
    hasSky: false,
    character: {
      shadow: "#121a30",
      shadowStrength: 0.52,
      shadowLength: 1.0,
      site: { color: "#eef8ff", ambient: "#8ca4cc" },
    },
  },
  studio_clean: {
    bg: "#1d263b",
    keyDir: [0.48, 0.72, 0.5],
    keyColor: "#fff6ea",
    keyStrength: 2.65,
    skyCol: "#b4ccf0",
    groundCol: "#434c63",
    fill: 1.05,
    skyTop: "#17213a",
    horizon: "#2c3a5e",
    fogNear: 32,
    fogFar: 160,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#161d36",
      shadowStrength: 0.45,
      shadowLength: 1.0,
      site: { color: "#fffaf2", ambient: "#b6c2dc" },
    },
  },
  cafe_cozy: {
    bg: "#261b16",
    keyDir: [0.45, 0.74, 0.48],
    keyColor: "#ffd19c",
    keyStrength: 2.35,
    skyCol: "#ffdfb4",
    groundCol: "#4a3326",
    fill: 0.85,
    skyTop: "#201612",
    horizon: "#3b2920",
    fogNear: 18,
    fogFar: 95,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#2b1c15",
      shadowStrength: 0.48,
      shadowLength: 1.05,
      site: { color: "#ffe7c8", ambient: "#b08f78" },
    },
  },
  luxury_lobby: {
    bg: "#1f1d24",
    keyDir: [0.42, 0.82, 0.38],
    keyColor: "#fff1d9",
    keyStrength: 2.55,
    skyCol: "#f5e6cc",
    groundCol: "#3f3833",
    fill: 0.95,
    skyTop: "#1a1820",
    horizon: "#35303a",
    fogNear: 24,
    fogFar: 120,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#201a28",
      shadowStrength: 0.46,
      shadowLength: 1.0,
      site: { color: "#fff5e4", ambient: "#c4b6a4" },
    },
  },
  station_night: {
    bg: "#0e192e",
    keyDir: [-0.42, 0.68, 0.58],
    keyColor: "#9ee8ff",
    keyStrength: 1.75,
    skyCol: "#5276b8",
    groundCol: "#22293e",
    fill: 0.88,
    skyTop: "#081022",
    horizon: "#1c2d52",
    fogNear: 42,
    fogFar: 220,
    fogDensity: 0.0032,
    hasSky: true,
    character: {
      shadow: "#0c142c",
      shadowStrength: 0.54,
      shadowLength: 1.2,
      site: { color: "#ccf2ff", ambient: "#6a82bd" },
    },
  },
  rooftop_day: {
    bg: "#8bc5f5",
    keyDir: [0.55, 0.78, 0.38],
    keyColor: "#fff6e5",
    keyStrength: 3.2,
    skyCol: "#a6d2ff",
    groundCol: "#cfd8e8",
    fill: 1.12,
    skyTop: "#2466bf",
    horizon: "#d4ebff",
    fogNear: 60,
    fogFar: 280,
    fogDensity: 0.0022,
    hasSky: true,
    character: {
      shadow: "#34467d",
      shadowStrength: 0.45,
      shadowLength: 1.1,
      site: { color: "#fff8ee", ambient: "#c2d0eb" },
    },
  },
  rooftop_sunset: {
    bg: "#e69a73",
    keyDir: [-0.74, 0.32, 0.58],
    keyColor: "#ffb878",
    keyStrength: 2.95,
    skyCol: "#ffbfa0",
    groundCol: "#7d5565",
    fill: 0.92,
    skyTop: "#2f478f",
    horizon: "#ffcfa6",
    fogNear: 52,
    fogFar: 260,
    fogDensity: 0.003,
    hasSky: true,
    character: {
      shadow: "#472c54",
      shadowStrength: 0.52,
      shadowLength: 1.65,
      site: { color: "#ffd8b0", ambient: "#c496b8" },
    },
  },
  industrial_dusk: {
    bg: "#4a4361",
    keyDir: [-0.62, 0.42, 0.66],
    keyColor: "#ffa866",
    keyStrength: 2.4,
    skyCol: "#7b89c4",
    groundCol: "#3a3545",
    fill: 0.86,
    skyTop: "#1f2a59",
    horizon: "#9c6d6b",
    fogNear: 46,
    fogFar: 230,
    fogDensity: 0.0032,
    hasSky: true,
    character: {
      shadow: "#231f3b",
      shadowStrength: 0.52,
      shadowLength: 1.45,
      site: { color: "#ffd2a6", ambient: "#8c8eb8" },
    },
  },
  garage_moody: {
    bg: "#171c24",
    keyDir: [0.22, 0.9, 0.36],
    keyColor: "#d6ecff",
    keyStrength: 2.15,
    skyCol: "#4f688a",
    groundCol: "#252932",
    fill: 0.58,
    skyTop: "#10151d",
    horizon: "#232a36",
    fogNear: 18,
    fogFar: 90,
    fogDensity: 0.0018,
    hasSky: false,
    character: {
      shadow: "#10141f",
      shadowStrength: 0.58,
      shadowLength: 1.0,
      site: { color: "#e4f2ff", ambient: "#6a7b94" },
    },
  },
  space_orbit: {
    bg: "#030612",
    keyDir: [0.68, 0.52, 0.52],
    keyColor: "#ffffff",
    keyStrength: 3.4,
    skyCol: "#38528a",
    groundCol: "#091022",
    fill: 0.35,
    skyTop: "#02040d",
    horizon: "#0a1736",
    fogNear: 140,
    fogFar: 520,
    fogDensity: 0.0004,
    hasSky: false,
    character: {
      shadow: "#060b1d",
      shadowStrength: 0.62,
      shadowLength: 1.0,
      site: { color: "#ffffff", ambient: "#526a9c" },
    },
  },
};

export interface MountedMood {
  light: Light;
  palette: Palette;
  config: MoodConfig;
}

/** Configure scene lighting, Poly Haven HDRI PMREM reflections, ACESFilmicToneMapping, sky, shadows, and fog. */
export function applySceneMood(
  scene: THREE.Scene,
  gl: THREE.WebGLRenderer,
  mood: SceneMood,
  lamps: SiteLight["lamps"] = []
): MountedMood {
  const cfg = MOODS[mood];
  bindSceneEnvironment(scene, gl, mood);

  scene.background = new THREE.Color(cfg.bg);
  const pal = palette("#f4f6fa", "#56657a", "#e54826");
  pal.skyTop = new THREE.Color(cfg.skyTop);
  pal.horizon = new THREE.Color(cfg.horizon);

  const light = mountLight(scene, gl, pal, {
    sun: cfg.keyDir,
    strength: cfg.keyStrength,
    fill: cfg.fill,
    warm: cfg.keyColor,
    soft: 2.8,
    skyCol: cfg.skyCol,
    groundCol: cfg.groundCol,
    map: 4096,
  });

  // Dedicated game-style rim light from opposite/rear-high angle for crisp character & vehicle separation
  const rimCol = mood === "day_street" || mood === "day_interior" ? "#c2dcff" : "#ffbe73";
  const rimLight = new THREE.DirectionalLight(rimCol, mood === "dramatic_dark" ? 0.95 : 0.72);
  rimLight.position.set(-cfg.keyDir[0] * 45, 22, -cfg.keyDir[2] * 45 - 12);
  rimLight.castShadow = false;
  scene.add(rimLight);

  if (cfg.hasSky) {
    paintedSky(scene, pal, light.sunDir, { halo: mood === "night_street" ? 0.15 : 0.85 });
  }
  const density =
    cfg.fogDensity ?? (mood === "space_orbit" ? 0.0004 : cfg.hasSky ? 0.65 / Math.max(120, cfg.fogFar) : 0.002);
  fogExp2(scene, pal, density);

  const outCfg: MoodConfig = {
    ...cfg,
    character: {
      ...cfg.character,
      site: {
        ...cfg.character.site,
        lamps,
      },
    },
  };

  return { light, palette: pal, config: outCfg };
}
