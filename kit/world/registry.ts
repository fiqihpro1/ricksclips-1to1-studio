import type { GameAssetManifest } from "../sets/glb";
import { getWorldAssetManifest, type AssetPack } from "../assets/packs";
import { buildMasterWorld, type BuildMasterWorldOpts } from "./buildWorld";
import { buildWorldInterior, type InteriorKind } from "./interiors";
import {
  buildNeoTokyoWorld,
  buildSpaceStationWorld,
  buildVirtualCityWorld,
  type BuiltWorld,
} from "./worlds";
import { WORLD_SPOTS, type WorldSpotDef } from "./zones";

export type WorldId = "neo_metro" | "space_station" | "neo_tokyo" | "virtual_city" | "interiors_hub";

export interface WorldRegistryEntry {
  id: WorldId;
  title: string;
  description: string;
  recommendedPacks: AssetPack[];
}

export const WORLD_REGISTRY: Record<WorldId, WorldRegistryEntry> = {
  neo_metro: {
    id: "neo_metro",
    title: "Neo-Metro (200m x 200m Open City)",
    description: "4 zoned districts: Downtown Skyscrapers + Cafe, Civic City Hall, Eco-Park + Conservatory, Sci-Fi Spaceport.",
    recommendedPacks: ["core", "downtown", "cafe", "civic", "park", "scifi", "vehicles", "hdris_day"],
  },
  space_station: {
    id: "space_station",
    title: "Orbital Space Station Deck",
    description: "Titanium spaceport observation deck overlooking Earth, stars, Hubble, JWST, and NASA modules.",
    recommendedPacks: ["space", "scifi", "rigged", "hdris_scifi"],
  },
  neo_tokyo: {
    id: "neo_tokyo",
    title: "Neo-Tokyo Rain Street",
    description: "Animated LittlestTokyo diorama surrounded by wet reflective asphalt, lanterns, kiosks, and neon signs.",
    recommendedPacks: ["tokyo", "vehicles", "rigged", "hdris_night"],
  },
  virtual_city: {
    id: "virtual_city",
    title: "Khronos Virtual City Metaverse",
    description: "Large animated VirtualCity GLB block with road network and horizon skyline.",
    recommendedPacks: ["virtual_city", "vehicles", "rigged", "hdris_day"],
  },
  interiors_hub: {
    id: "interiors_hub",
    title: "9 Pre-Dressed Modular Interiors",
    description: "Sci-Fi Corridor, Command Lab, Cafe, Executive HQ, Police Station, Hospital, Podcast Studio, Cyber Loft, Studio Void.",
    recommendedPacks: ["interior", "rigged", "hdris_interior"],
  },
};

export interface BuildWorldOpts extends BuildMasterWorldOpts {
  interior?: InteriorKind;
}

/** Unified world factory across all 5 Studio v6 environments. */
export function buildWorld(id: WorldId, opts: BuildWorldOpts = {}): BuiltWorld {
  if (id === "neo_metro") return buildMasterWorld(opts);
  if (id === "space_station") return buildSpaceStationWorld({ lite: opts.lite });
  if (id === "neo_tokyo") return buildNeoTokyoWorld({ lite: opts.lite });
  if (id === "virtual_city") return buildVirtualCityWorld({ night: opts.night });
  return { group: buildWorldInterior(opts.interior ?? "studio_void"), lamps: [] };
}

/** Lookup any pre-validated staging spot across all 5 worlds and 9 interiors. */
export function getSpot(id: keyof typeof WORLD_SPOTS | string): WorldSpotDef {
  const spot = WORLD_SPOTS[id];
  if (!spot) {
    throw new Error(`Unknown WORLD_SPOT '${id}'. Available: ${Object.keys(WORLD_SPOTS).join(", ")}`);
  }
  return spot;
}

/** Build minimal Remotion preload manifest scoped to a single pre-validated WORLD_SPOT. */
export function getSpotManifest(id: string): GameAssetManifest {
  const spot = getSpot(id);
  return getWorldAssetManifest(spot.recommendedPacks);
}
