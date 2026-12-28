// Typed accessors for src/data/universal_presets.json (Step 2: Universe & Era 9-Category Presets).
import presetsJson from "./universal_presets.json";
import { getWorldAssetManifest, type AssetPack } from "../../kit/assets/packs";
import type { GameAssetManifest } from "../../kit/sets/glb";
import type { SceneMood } from "../../kit/sets/lighting";

export type UniversalCategory =
  | "biome"
  | "buildings"
  | "vehicles"
  | "animals"
  | "outfits"
  | "flora"
  | "furniture"
  | "props"
  | "weapons";

export type EraId =
  | "prehistoric"
  | "medieval"
  | "pirate"
  | "traditional"
  | "ancient_desert"
  | "alpine"
  | "coastal"
  | "modern"
  | "scifi";

export type LocationType =
  | "rainforest"
  | "castle_fortress"
  | "stormy_sea"
  | "village_market"
  | "desert"
  | "snow_mountain"
  | "beach"
  | "metro_city"
  | "outer_space";

export type WeatherKind =
  | "none"
  | "rain"
  | "snow"
  | "dust"
  | "leaves"
  | "battle_smoke"
  | "sparks";

export interface CategoryAssetRequirement {
  archetype: string;
  catalogKey?: string;
  texture?: string;
  count?: number;
  searchTerms?: string[];
}

export interface UniversalPreset {
  era: EraId;
  location_type: LocationType;
  title: string;
  description: string;
  atmosphere: {
    mood: SceneMood;
    hdri: string;
    bgColor: string;
    fogColor: string;
    fogDensity: number;
    keyLight: { dir: [number, number, number]; color: string; intensity: number };
    rimLight: { dir: [number, number, number]; color: string; intensity: number };
    weather: { type: WeatherKind; intensity: number; windSpeed: number; lightning?: boolean };
  };
  assetPacks: AssetPack[];
  extraModels: string[];
  assets: {
    biome: CategoryAssetRequirement[];
    buildings: CategoryAssetRequirement[];
    vehicles: CategoryAssetRequirement[];
    animals: CategoryAssetRequirement[];
    outfits: string[];
    flora: CategoryAssetRequirement[];
    furniture: CategoryAssetRequirement[];
    props: CategoryAssetRequirement[];
    weapons: CategoryAssetRequirement[];
  };
}

export type UniversalPresetId =
  | "prehistoric_jungle"
  | "medieval_castle"
  | "pirate_stormy_sea"
  | "traditional_market"
  | "desert_caravan"
  | "snow_mountain"
  | "tropical_beach"
  | "modern_metro_cafe"
  | "scifi_space_station";

export interface UniversalPresetCatalog {
  version: string;
  categories: UniversalCategory[];
  presets: Record<UniversalPresetId, UniversalPreset>;
}

const DATA = presetsJson as unknown as UniversalPresetCatalog;

export const UNIVERSAL_CATEGORIES = DATA.categories;
export const UNIVERSAL_PRESETS = DATA.presets;
export const UNIVERSAL_PRESET_IDS = Object.keys(DATA.presets) as UniversalPresetId[];

export function getUniversalPreset(id: UniversalPresetId): UniversalPreset {
  return DATA.presets[id];
}

/** Build selective Remotion GameAssetManifest for any era preset (never includes park_heavy by default). */
export function getPresetAssetManifest(id: UniversalPresetId, extraModels: string[] = []): GameAssetManifest {
  const p = DATA.presets[id];
  const packs: AssetPack[] = Array.from(new Set([...p.assetPacks, "textures_v6_2k"]));
  const models = Array.from(new Set([...p.extraModels, ...extraModels]));
  return getWorldAssetManifest(packs, models);
}
