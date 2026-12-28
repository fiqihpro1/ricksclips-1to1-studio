import { staticFile } from "remotion";
import catalogJson from "../../public/game_assets/catalog.json";
import { getStudioGameAssets, type GameAssetManifest, type TextureAssetEntry } from "../sets/glb";

export type AssetPack =
  | "core"
  | "downtown"
  | "cafe"
  | "civic"
  | "park"
  | "park_heavy"
  | "scifi"
  | "space"
  | "tokyo"
  | "virtual_city"
  | "vehicles"
  | "rigged"
  | "interior_cafe"
  | "interior_hq"
  | "interior_scifi"
  | "interior_police"
  | "interior_hospital"
  | "interior_studio"
  | "interior_apt"
  | "interior"
  | "textures_v6_2k"
  | "hdris_day"
  | "hdris_night"
  | "hdris_scifi"
  | "hdris_interior"
  | "hdris_all"
  | "all";

interface CatalogShape {
  models: Record<
    string,
    { path: string; category: string; source: string; license: string; animations?: string[]; rigged?: boolean }
  >;
  textures: Record<string, { source: string; license: string; maps: Record<string, string> }>;
  hdris: Record<string, { path: string; source: string; license: string }>;
}

const CATALOG = catalogJson as unknown as CatalogShape;

const BASE_INTERIOR_MODELS = [
  "metal_office_desk",
  "GreenChair_01",
  "SchoolChair_01",
  "desk_lamp_arm_01",
  "book_encyclopedia_set_01",
  "potted_plant_02",
  "pachira_aquatica_01",
  "fern_02",
  "steel_frame_shelves_01",
  "wooden_bookshelf_worn",
  "korean_fire_extinguisher_01",
  "modern_ceiling_lamp_01",
  "coffee_mug",
  "alarm_clock_01",
  "clipboard",
  "binder_notebook",
  "cardboard_box_01",
  "modular_electric_cables",
  "modular_airduct_rectangular_01",
  "industrial_wall_lamp",
  "security_camera_01",
];

const BASE_INTERIOR_TEXTURES = [
  "concrete_wall_001",
  "oak_wood_planks",
  "Carpet012",
  "dirty_carpet",
  "Tiles141",
  "Metal049A",
];

const MODEL_PACKS: Record<
  Exclude<AssetPack, "all" | "hdris_day" | "hdris_night" | "hdris_scifi" | "hdris_interior" | "hdris_all">,
  string[]
> = {
  // Keep tree_small_02 (90.7 MB .bin) OUT of core for fast preloads; use park_heavy / all if needed
  core: [
    "street_lamp_01",
    "street_lamp_02",
    "fire_hydrant",
    "painted_wooden_bench",
    "concrete_road_barrier",
    "concrete_road_barrier_02",
    "power_box_01",
    "security_camera_01",
    "water_manhole_cover",
    "traffic_cone",
    "metal_trash_can",
    "trashbag",
    "cardboard_box_01",
    "modular_airduct_rectangular_01",
    "fern_02",
    "planter_box_01",
  ],
  downtown: [
    "street_lamp_02",
    "modular_street_seating",
    "modular_chainlink_fence",
    "planter_box_01",
    "water_manhole_cover",
    "traffic_cone",
    "carbon_bike",
    "trashbag",
    "cardboard_box_01",
    "security_camera_01",
  ],
  cafe: [
    "CoffeeCart_01",
    "outdoor_table_chair_set_01",
    "standing_chalkboard_01",
    "espresso_machine",
    "coffee_mug",
    "sheen_chair",
    "pachira_aquatica_01",
    "trashbag",
  ],
  civic: [
    "horse_statue_01",
    "marble_bust_01",
    "bronze_whale_statue",
    "modular_street_seating",
    "Megaphone_01",
    "potted_plant_02",
  ],
  park: [
    "pachira_aquatica_01",
    "shrub_01",
    "shrub_02",
    "fern_02",
    "wooden_picnic_table",
    "painted_wooden_bench",
    "planter_box_01",
  ],
  park_heavy: ["tree_small_02"],
  scifi: [
    "space_ship_hallway",
    "primary_ion_drive",
    "damaged_helmet",
    "exploding_barrel",
    "industrial_microscope",
    "hex_tile",
    "modular_airduct_rectangular_01",
  ],
  space: [
    "space_ship_hallway",
    "primary_ion_drive",
    "nasa_astronaut",
    "mars_ingenuity",
    "hubble",
    "jwst",
    "apollo_lander",
    "nasa_base_station",
    "hex_tile",
  ],
  tokyo: [
    "littlest_tokyo",
    "mod_bldg_straight",
    "mod_bldg_corner",
    "mod_bldg_window",
    "mod_bldg_window2",
    "lantern_khronos",
    "carbon_bike",
    "street_lamp_02",
    "ferrari",
    "traffic_cone",
    "trashbag",
    "metal_trash_can",
    "power_box_01",
  ],
  virtual_city: ["virtual_city", "traffic_cone", "metal_trash_can", "power_box_01", "street_lamp_02"],
  vehicles: ["ferrari", "car_concept", "car_babylon", "milk_truck", "carbon_bike", "aerobatic_plane"],
  rigged: [
    "robot_expressive",
    "xbot",
    "soldier",
    "michelle",
    "hv_girl",
    "cesium_man",
    "brainstem",
    "rpm_avatar",
    "kira",
    "nemetona",
    "nasa_astronaut",
    "alien",
    "yeti",
    "elf",
    "fox",
    "flamingo",
    "parrot",
    "stork",
    "horse",
  ],
  interior_cafe: ["espresso_machine", "coffee_mug", "mini_bar", "sheen_chair", "pachira_aquatica_01"],
  interior_hq: ["glam_velvet_sofa", "wood_leather_sofa", "iridescence_lamp", "glass_vase_flowers", "chess_luxury", "Chandelier_01"],
  interior_scifi: ["space_ship_hallway", "primary_ion_drive", "industrial_microscope", "classic_laptop", "damaged_helmet", "circuit_board"],
  interior_police: ["classic_laptop", "clipboard", "Megaphone_01", "security_camera_01", "steel_frame_shelves_01", "WetFloorSign_01"],
  interior_hospital: ["wheelchair_01", "chemistry_set", "potted_plant_02", "WetFloorSign_01"],
  interior_studio: ["Camera_01", "steampunk_camera", "gaming_console", "boombox_three"],
  interior_apt: ["sofa_02", "CoffeeTable_01", "Television_01", "gamepad", "gaming_console", "potted_plant_02"],
  textures_v6_2k: [
    "Barrel_01",
    "standing_chalkboard_01",
    "painted_wooden_bench",
    "shrub_01",
    "fern_02",
    "potted_plant_02",
  ],
  interior: [
    "space_ship_hallway",
    "espresso_machine",
    "sheen_chair",
    "iridescence_lamp",
    "coffee_mug",
    "glam_velvet_sofa",
    "wood_leather_sofa",
    "damask_chair",
    "stained_glass_lamp",
    "glass_vase_flowers",
    "mini_bar",
    "commercial_fridge",
    "chess_luxury",
    "Chandelier_01",
    "Sofa_01",
    "sofa_02",
    "ArmChair_01",
    "CoffeeTable_01",
    "coffee_table_round_01",
    "Television_01",
    "wooden_bookshelf_worn",
    "metal_office_desk",
    "GreenChair_01",
    "desk_lamp_arm_01",
    "book_encyclopedia_set_01",
    "potted_plant_01",
    "potted_plant_02",
    "steel_frame_shelves_01",
    "steel_frame_shelves_02",
    "korean_fire_extinguisher_01",
    "modern_ceiling_lamp_01",
    "pachira_aquatica_01",
    "calathea_orbifolia_01",
    "WetFloorSign_01",
    "classic_laptop",
    "clipboard",
    "Camera_01",
    "vintage_video_camera",
    "gaming_console",
    "boombox_three",
    "gamepad",
    "wheelchair_01",
    "chemistry_set",
    "bar_chair_round_01",
    "ceiling_fan",
  ],
};

const TEXTURE_PACKS: Record<
  Exclude<AssetPack, "all" | "hdris_day" | "hdris_night" | "hdris_scifi" | "hdris_interior" | "hdris_all">,
  string[]
> = {
  core: [
    "asphalt_02",
    "Asphalt031",
    "Asphalt033",
    "PavingStones153",
    "Grass005",
    "Marble012",
    "Marble016",
    "Onyx015",
    "Tiles140",
    "Tiles141",
    "Tiles143",
    "Fabric004",
    "concrete_wall_001",
    "oak_wood_planks",
    "Facade021A",
    "Facade022A",
    "Facade023A",
    "Facade024A",
    "Facade025A",
    "Metal049A",
    "Metal064",
    "SolarPanel003",
    "CorrugatedSteel009",
  ],
  downtown: ["Facade021A", "Facade022A", "Facade023A", "Facade024A", "Facade025A", "Asphalt031", "PavingStones153", "asphalt_02", "concrete_wall_001"],
  cafe: ["Fabric004", "PavingStones153", "oak_wood_planks"],
  civic: ["Marble012", "Marble016", "Onyx015", "PavingStones153", "concrete_wall_001"],
  park: ["Grass005", "PavingStones153", "Facade022A", "oak_wood_planks"],
  park_heavy: [],
  scifi: ["SolarPanel003", "Metal049A", "Metal064", "CorrugatedSteel009", "Tiles141", "Facade023A", "Onyx015"],
  space: ["Metal064", "Metal049A", "Tiles140"],
  tokyo: ["asphalt_02", "Asphalt031", "PavingStones153", "concrete_wall_001"],
  virtual_city: ["asphalt_02", "Asphalt033", "Facade024A"],
  vehicles: ["Metal049A"],
  rigged: [],
  interior_cafe: ["Tiles141", "Fabric004", "Marble012"],
  interior_hq: ["Marble016", "Marble012", "Onyx015", "Fabric004", "Carpet012"],
  interior_scifi: ["Tiles140", "Metal064", "Metal049A"],
  interior_police: ["Tiles141", "concrete_wall_001"],
  interior_hospital: ["Tiles143", "Tiles141"],
  interior_studio: ["Fabric004", "Onyx015", "concrete_wall_001"],
  interior_apt: ["Fabric004", "Marble012", "Carpet012", "concrete_wall_001"],
  textures_v6_2k: [
    "concrete_wall_008",
    "brushed_concrete",
    "red_brick_03",
    "asphalt_02",
    "aerial_grass_rock",
    "WoodFloor041",
    "weathered_brown_planks",
    "oak_wood_planks",
    "Tiles074",
    "Metal032",
    "CorrugatedSteel009",
    "rusty_metal_02",
    "blue_metal_plate",
    "PavingStones153",
    "Grass005",
  ],
  interior: ["Marble012", "Marble016", "Fabric004", "Tiles140", "Tiles141", "Tiles143", "Onyx015", "Carpet012", "dirty_carpet", "concrete_wall_001", "oak_wood_planks"],
};

/** Aliases matching HDRI_BY_MOOD in kit/sets/lighting.ts. */
const HDRI_ALIASES: Record<string, string> = {
  kloppenheim_06_puresky: "day",
  spruit_sunrise: "interior",
  rogland_moonlit_night: "night",
  events_hall_interior: "events_hall",
  canary_wharf: "canary_wharf",
  modern_evening_street: "modern_evening",
  shanghai_bund: "shanghai_bund",
  hangar_interior: "hangar",
  poly_haven_studio: "studio",
  neon_photostudio: "neon_photostudio",
  comfy_cafe: "comfy_cafe",
  cinema_lobby: "cinema_lobby",
  dresden_station_night: "dresden_station_night",
  hotel_rooftop_balcony: "hotel_rooftop_balcony",
  homecoming_center_rooftop: "homecoming_center_rooftop",
  industrial_sunset_02_puresky: "industrial_sunset_puresky",
  dikhololo_night: "dikhololo_night",
  concrete_tunnel_02: "concrete_tunnel_02",
  garage: "garage",
  colorful_studio: "colorful_studio",
};

const HDRI_PACK_GROUPS: Record<"hdris_day" | "hdris_night" | "hdris_scifi" | "hdris_interior", string[]> = {
  hdris_day: [
    "kloppenheim_06_puresky",
    "canary_wharf",
    "spruit_sunrise",
    "hotel_rooftop_balcony",
    "homecoming_center_rooftop",
    "industrial_sunset_02_puresky",
    "poly_haven_studio",
  ],
  hdris_night: ["rogland_moonlit_night", "modern_evening_street", "shanghai_bund", "dresden_station_night"],
  hdris_scifi: ["hangar_interior", "neon_photostudio", "dikhololo_night", "poly_haven_studio"],
  hdris_interior: ["spruit_sunrise", "events_hall_interior", "comfy_cafe", "cinema_lobby", "garage", "poly_haven_studio"],
};

function addTextureChannels(out: Record<string, TextureAssetEntry>, texId: string, repeat: [number, number] = [2, 2]) {
  const entry = CATALOG.textures?.[texId];
  if (!entry) return;
  for (const [ch, rel] of Object.entries(entry.maps)) {
    out[`${texId}_${ch}`] = {
      url: staticFile(rel),
      srgb: ch === "diff" || ch === "emissive",
      repeat,
    };
  }
}

export function getWorldCatalog() {
  return CATALOG;
}

/** Build a selective remotion-preload GameAssetManifest backed strictly by verified catalog.json files. */
export function getWorldAssetManifest(packs: AssetPack[], extraModels: string[] = []): GameAssetManifest {
  const legacy = getStudioGameAssets();
  const models: Record<string, string> = {};
  const textures: Record<string, TextureAssetEntry> = { ...(legacy.textures ?? {}) };
  const hdris: Record<string, string> = {};

  const set = new Set<AssetPack>(packs);
  const expandAll = set.has("all");
  const expandAllHdris = expandAll || set.has("hdris_all");

  // Always attach base fallback HDRIs so applySceneMood never misses
  for (const hdKey of ["kloppenheim_06_puresky", "spruit_sunrise", "rogland_moonlit_night"]) {
    const rec = CATALOG.hdris?.[hdKey];
    if (rec) hdris[HDRI_ALIASES[hdKey] ?? hdKey] = staticFile(rec.path);
  }

  for (const [hdrPack, list] of Object.entries(HDRI_PACK_GROUPS) as [
    "hdris_day" | "hdris_night" | "hdris_scifi" | "hdris_interior",
    string[]
  ][]) {
    if (expandAllHdris || set.has(hdrPack)) {
      for (const hid of list) {
        const rec = CATALOG.hdris?.[hid];
        if (rec) hdris[HDRI_ALIASES[hid] ?? hid] = staticFile(rec.path);
      }
    }
  }
  if (expandAllHdris) {
    for (const [hid, rec] of Object.entries(CATALOG.hdris ?? {})) {
      hdris[HDRI_ALIASES[hid] ?? hid] = staticFile(rec.path);
    }
  }

  const wantedModels = new Set<string>(extraModels);
  const wantedTex = new Set<string>();

  for (const [pKey, list] of Object.entries(MODEL_PACKS)) {
    if ((expandAll && pKey !== "park_heavy") || set.has(pKey as AssetPack)) {
      for (const m of list) wantedModels.add(m);
    }
  }
  if (set.has("park_heavy")) {
    for (const m of MODEL_PACKS.park_heavy) wantedModels.add(m);
  }

  for (const [pKey, list] of Object.entries(TEXTURE_PACKS)) {
    if (expandAll || set.has(pKey as AssetPack)) {
      for (const t of list) wantedTex.add(t);
    }
  }

  const hasInteriorPack = expandAll || packs.some((p) => p.startsWith("interior"));
  if (hasInteriorPack) {
    for (const m of BASE_INTERIOR_MODELS) wantedModels.add(m);
    for (const t of BASE_INTERIOR_TEXTURES) wantedTex.add(t);
  }
  if (set.has("core") || set.has("rigged")) {
    for (const t of ["concrete_wall_001", "oak_wood_planks", "Carpet012", "Marble012"]) {
      wantedTex.add(t);
    }
  }

  for (const mk of wantedModels) {
    const rec = CATALOG.models?.[mk];
    if (rec) {
      models[mk] = staticFile(rec.path);
    }
  }
  for (const tk of wantedTex) {
    addTextureChannels(textures, tk, [2, 2]);
  }

  return { models, textures, hdris };
}
