import * as THREE from "three";
import { clearcoatPaint, getStudioMaterial, waterPond } from "../assets/materials";
import { cloneGameModel, makePbrMaterial } from "../sets/glb";
import { buildClassicalCityHall } from "../sets/plaza";
import { buildSign3D } from "../sets/diegetic";
import {
  buildElevatedMonorail,
  buildFuturisticSkyscraper,
  buildGlassConservatory,
  buildSkybridge,
  buildSpaceportPad,
  buildStylizedTree,
} from "./architecture";
import { bevelBox, buildBeveledPedestal, buildStreetSign, buildUtilityPole } from "./clutter";
import {
  buildInstancedBuildingDetails,
  buildInstancedCivicAndSpaceportDetails,
  buildInstancedParkFlora,
} from "./instanced";
import {
  buildDetailedCrossroads,
  buildMegaHorizonSkyline,
  buildSidewalkFurnitureBand,
} from "./props";
import {
  ROAD_HALF_WIDTH,
  WORLD_BUILDINGS,
  WORLD_HALF_SIZE,
  WORLD_MONORAIL_PYLONS,
  WORLD_MONORAIL_Y,
  WORLD_SKYBRIDGES,
} from "./zones";
export { buildWorldInterior, type InteriorKind } from "./interiors";

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
  });
  return obj;
}

function tryAddModel(
  parent: THREE.Group,
  key: string,
  targetHeight: number,
  pos: [number, number, number],
  rotY = 0,
  opts: { maxDim?: number; castShadow?: boolean } = {}
): THREE.Group | null {
  const m = cloneGameModel(key, targetHeight, {
    pos,
    rotY,
    maxDim: opts.maxDim,
    castShadow: opts.castShadow ?? true,
  });
  if (!m) return null;
  parent.add(m);
  return m;
}

/** 200m x 200m Crossroads + Elevated Sidewalk Furniture + Skybridges + Monorail Track. */
export function buildRoadNetwork(night = false, lite = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "world_road_and_transit";
  g.add(buildDetailedCrossroads(WORLD_HALF_SIZE, ROAD_HALF_WIDTH, night, lite));
  g.add(buildSidewalkFurnitureBand(night, lite));

  if (!lite) {
    for (const sb of WORLD_SKYBRIDGES) {
      g.add(buildSkybridge(sb.x0, sb.z0, sb.x1, sb.z1, sb.y, sb.width ?? 2.6, night));
    }
    g.add(buildElevatedMonorail(WORLD_MONORAIL_PYLONS, WORLD_MONORAIL_Y, night));
  }
  return markShared(g);
}

/** NW District: Futuristic Skyscrapers, KOPI & CLIPS Terrace, Littlest Tokyo Hub. */
export function buildDowntownDistrict(night = false, lite = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "district_downtown";

  for (const b of WORLD_BUILDINGS) {
    if (b.district !== "downtown" && b.district !== "cafe") continue;
    if (b.style === "tokyo") {
      const tokyo = tryAddModel(g, "littlest_tokyo", 9.6, [b.cx, 0.12, b.cz], 0, { maxDim: 9.8 });
      if (tokyo) {
        tokyo.name = "littlest_tokyo";
      } else {
        g.add(buildFuturisticSkyscraper(b, night));
      }
      continue;
    }
    g.add(buildFuturisticSkyscraper(b, night));
  }

  // Cafe awning + rooftop glowing KOPI & CLIPS sign aligned with corner_cafe (-15.5, -12.5)
  const awning = new THREE.Mesh(bevelBox(5.6, 0.22, 2.2, 0.04), clearcoatPaint("#C9322B"));
  awning.position.set(-15.5, 3.1, -16.8);
  awning.rotation.x = -0.22;
  g.add(awning);

  const cafeSign = buildSign3D({ width: 2.6, height: 0.72, lines: ["KOPI & CLIPS"], bg: "#1E1B2E", fg: "#FDE047" });
  cafeSign.position.set(-15.5, 4.4, -15.85);
  cafeSign.rotation.y = Math.PI;
  g.add(cafeSign);

  if (!lite) {
    tryAddModel(g, "outdoor_table_chair_set_01", 0.88, [-13.0, 0.12, -16.5], 0.3);
    tryAddModel(g, "outdoor_table_chair_set_01", 0.88, [-13.0, 0.12, -20.5], -0.4);
    tryAddModel(g, "coffee_mug", 0.13, [-13.0, 0.88, -16.5], 0.2, { maxDim: 0.13, castShadow: false });
    tryAddModel(g, "modular_street_seating", 0.82, [-9.5, 0.12, -26.5], Math.PI * 0.5);
    tryAddModel(g, "planter_box_01", 0.78, [-9.5, 0.12, -14.0], 0);
    tryAddModel(g, "carbon_bike", 1.05, [-11.5, 0.12, -14.0], 0.8);
    tryAddModel(g, "traffic_cone", 0.75, [-10.0, 0.12, -10.5], 0, { maxDim: 0.75 });
    tryAddModel(g, "CoffeeCart_01", 1.8, [-19.2, 0.12, -17.0], 0.2);
    tryAddModel(g, "standing_chalkboard_01", 1.15, [-17.5, 0.12, -15.6], -0.35);
    tryAddModel(g, "metal_trash_can", 0.88, [-10.2, 0.12, -17.5], 0, { castShadow: false });
    tryAddModel(g, "trashbag", 0.55, [-19.8, 0.12, -16.4], 0.4, { maxDim: 0.55, castShadow: false });
    tryAddModel(g, "cardboard_box_01", 0.48, [-19.5, 0.12, -17.8], 0.25, { maxDim: 0.52, castShadow: false });
    const cafeStSign = buildStreetSign("CAFE", "#1E1B2E", "#FDE047", "rect", 2.4);
    cafeStSign.position.set(-10.4, 0.12, -15.2);
    cafeStSign.rotation.y = Math.PI * 0.35;
    g.add(cafeStSign);

    const nwBuildings = WORLD_BUILDINGS.filter((b) => b.district === "downtown" || b.district === "cafe");
    g.add(buildInstancedBuildingDetails(nwBuildings, night));
  }

  return markShared(g);
}

/** NE District: Classical City Hall, Tiered Marble Fountain, Bronze Statues & Civic Towers. */
export function buildCivicPlazaDistrict(night = false, lite = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "district_civic";

  for (const b of WORLD_BUILDINGS) {
    if (b.district !== "civic") continue;
    if (b.style === "city_hall") {
      const hall = buildClassicalCityHall();
      hall.scale.setScalar(1.45);
      hall.position.set(b.cx, 0.12, b.cz);
      g.add(hall);
    } else {
      g.add(buildFuturisticSkyscraper(b, night));
    }
  }

  const marbleMat = getStudioMaterial("fountain_marble_v6", { texPrefix: "Marble012", color: "#EFEAE1", repeat: [3, 3] });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.52, 28), marbleMat);
  rim.position.set(24, 0.38, -20);
  rim.receiveShadow = true;
  rim.castShadow = true;
  g.add(rim);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.12, 28), waterPond("#2892B5"));
  water.position.set(24, 0.58, -20);
  g.add(water);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.35, 16), marbleMat);
  plinth.position.set(24, 1.05, -20);
  plinth.castShadow = true;
  g.add(plinth);

  if (!lite) {
    tryAddModel(g, "horse_statue_01", 2.2, [24, 1.72, -20], -Math.PI * 0.25);
    tryAddModel(g, "marble_bust_01", 1.15, [29, 0.12, -32], 0);
    tryAddModel(g, "marble_bust_01", 1.15, [43, 0.12, -32], 0);
    tryAddModel(g, "bronze_whale_statue", 1.8, [44, 0.12, -20], -0.4);
    const pedCivic = buildBeveledPedestal(0.85, 0.85, 0.85, "#F59E0B");
    pedCivic.position.set(14.5, 0.12, -28);
    g.add(pedCivic);
    tryAddModel(g, "marble_bust_01", 0.85, [14.5, 0.97, -28], 0.5);
    tryAddModel(g, "potted_plant_02", 1.2, [19.5, 0.12, -21.5], 0.2, { castShadow: false });
    tryAddModel(g, "metal_trash_can", 0.88, [17.2, 0.12, -18.5], 0, { castShadow: false });
    tryAddModel(g, "modular_street_seating", 0.85, [18, 0.12, -20], Math.PI * 0.5);
    for (const [tx, tz, varKind, h, seed] of [
      [14, -14, "eco", 5.6, 11],
      [62, -28, "blossom", 5.2, 12],
      [64, -14, "eco", 5.8, 13],
    ] as [number, number, "eco" | "blossom", number, number][]) {
      const t = buildStylizedTree(h, varKind, seed);
      t.position.set(tx, 0.12, tz);
      g.add(t);
    }

    const civicBuildings = WORLD_BUILDINGS.filter((b) => b.district === "civic");
    g.add(buildInstancedBuildingDetails(civicBuildings, night));
    g.add(buildInstancedCivicAndSpaceportDetails("civic", night));
  }

  return markShared(g);
}

/** SW District: Central Eco-Park, Glass Botanical Conservatory, Pond & Lightweight Trees. */
export function buildCentralParkDistrict(lite = false, night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "district_park";

  const pathMatEw = getStudioMaterial("park_path_ew_v6", {
    texPrefix: "PavingStones153",
    color: "#E2DBD0",
    repeat: [22, 2],
    roughness: 0.9,
    normalScale: 1.15,
  });
  const pathMatNs = getStudioMaterial("park_path_ns_v6", {
    texPrefix: "PavingStones153",
    color: "#E2DBD0",
    repeat: [2, 20],
    roughness: 0.9,
    normalScale: 1.15,
  });
  const pathMat = getStudioMaterial("park_path_stone_v6", {
    texPrefix: "PavingStones153",
    color: "#E2DBD0",
    repeat: [8, 8],
    roughness: 0.9,
    normalScale: 1.15,
  });
  const walkCross = new THREE.Mesh(new THREE.BoxGeometry(58, 0.04, 4.0), pathMatEw);
  walkCross.position.set(-40, 0.14, 26);
  walkCross.receiveShadow = true;
  g.add(walkCross);

  const walkNS = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.04, 52), pathMatNs);
  walkNS.position.set(-34, 0.14, 40);
  walkNS.receiveShadow = true;
  g.add(walkNS);

  // Reflective Pond at (-34, 39)
  const pondBank = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.1, 0.14, 32), pathMat);
  pondBank.position.set(-34, 0.13, 39);
  g.add(pondBank);

  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.16, 32), waterPond("#1C8199"));
  pondWater.position.set(-34, 0.145, 39);
  g.add(pondWater);

  for (const b of WORLD_BUILDINGS) {
    if (b.district !== "park") continue;
    if (b.style === "conservatory") {
      const cons = buildGlassConservatory(5.4, 6.2, night);
      cons.position.set(b.cx, 0.12, b.cz);
      g.add(cons);
    } else if (b.style === "pavilion") {
      const woodMat = getStudioMaterial("park_pavilion_wood", {
        texPrefix: "oak_wood_planks",
        color: "#8E6342",
        repeat: [2, 2],
        roughness: 0.8,
      });
      const floor = new THREE.Mesh(bevelBox(b.w, 0.35, b.d, 0.05), pathMat);
      floor.position.set(b.cx, 0.28, b.cz);
      g.add(floor);
      for (const [px, pz] of [
        [-b.w * 0.42, -b.d * 0.4],
        [b.w * 0.42, -b.d * 0.4],
        [-b.w * 0.42, b.d * 0.4],
        [b.w * 0.42, b.d * 0.4],
      ]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, b.h - 1.2, 12), woodMat);
        col.position.set(b.cx + px, 0.45 + (b.h - 1.2) * 0.5, b.cz + pz);
        col.castShadow = true;
        g.add(col);
      }
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, 2.2, 4),
        clearcoatPaint("#2F5A45", 0.55)
      );
      roof.position.set(b.cx, b.h - 0.1, b.cz);
      roof.rotation.y = Math.PI * 0.25;
      roof.castShadow = true;
      g.add(roof);
    } else {
      g.add(buildFuturisticSkyscraper(b, night));
    }
  }

  // Fast stylized trees (no 90MB tree_small_02.bin!) + lightweight Poly Haven shrubs/ferns
  for (const [tx, tz, varKind, h, seed] of [
    [-16, 16, "eco", 6.0, 21],
    [-20, 52, "cypress", 6.8, 22],
    [-46, 16, "blossom", 5.4, 23],
    [-68, 38, "eco", 6.2, 24],
    [-16, 44, "cypress", 5.8, 25],
    [-42, 66, "blossom", 5.5, 26],
    [-30, 14, "eco", 5.8, 27],
    [-52, 40, "cypress", 6.4, 28],
    [-64, 18, "eco", 6.0, 29],
    [-26, 58, "blossom", 5.6, 30],
  ] as [number, number, "eco" | "cypress" | "blossom", number, number][]) {
    const tr = buildStylizedTree(h, varKind, seed);
    tr.position.set(tx, 0.12, tz);
    g.add(tr);
  }

  if (!lite) {
    for (const [key, h, x, z, ry] of [
      ["pachira_aquatica_01", 3.8, -22, 19, 0.2],
      ["pachira_aquatica_01", 2.2, -39, 52, 0.6],
      ["shrub_01", 1.1, -28, 30, 0.2],
      ["shrub_02", 1.2, -39, 30, 1.4],
      ["fern_02", 0.75, -29, 43, 0.9],
      ["wooden_picnic_table", 0.85, -24, 29, 0.25],
      ["fern_02", 0.8, -46, 29, 0.4],
    ] as [string, number, number, number, number][]) {
      tryAddModel(g, key, h, [x, 0.12, z], ry, { castShadow: false });
    }
    const parkBuildings = WORLD_BUILDINGS.filter((b) => b.district === "park");
    g.add(buildInstancedBuildingDetails(parkBuildings, night));
    g.add(buildInstancedParkFlora(night));
  }

  return markShared(g);
}

/** SE District: Futuristic Sci-Fi Campus, Tiered Spaceport Pad & NASA/Ion Showcase. */
export function buildSciFiCampusDistrict(night = false, lite = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "district_scifi";

  for (const b of WORLD_BUILDINGS) {
    if (b.district !== "scifi") continue;
    g.add(buildFuturisticSkyscraper(b, night));
  }

  const pad = buildSpaceportPad(7.0, night);
  pad.position.set(38, 0.12, 22);
  g.add(pad);

  if (!lite) {
    tryAddModel(g, "primary_ion_drive", 3.6, [38, 0.48, 22], 0.4, { maxDim: 5.5 });
    tryAddModel(g, "mars_ingenuity", 1.2, [31.5, 0.48, 25], 0.6);
    tryAddModel(g, "apollo_lander", 2.4, [45, 0.48, 25], -0.4, { maxDim: 3.4 });
    tryAddModel(g, "car_concept", 1.35, [22, 0.12, 34], Math.PI * 0.25, { maxDim: 4.5 });
    const pedHelmet = buildBeveledPedestal(0.85, 1.15, 0.85, "#00E5FF");
    pedHelmet.position.set(27, 0.12, 38);
    g.add(pedHelmet);
    tryAddModel(g, "damaged_helmet", 0.75, [27, 1.27, 38], -0.4);
    tryAddModel(g, "exploding_barrel", 1.1, [46, 0.12, 34], 0.2);
    const scifiPole = buildUtilityPole(5.2, night);
    scifiPole.position.set(30, 0.12, 16);
    g.add(scifiPole);
    tryAddModel(g, "modular_airduct_rectangular_01", 1.2, [38, 0.12, 35.5], 0.2, { maxDim: 2.2 });
    tryAddModel(g, "aerobatic_plane", 2.2, [48, 2.2, 48], -0.6, { maxDim: 6.5 });

    const scifiBuildings = WORLD_BUILDINGS.filter((b) => b.district === "scifi");
    g.add(buildInstancedBuildingDetails(scifiBuildings, night));
    g.add(buildInstancedCivicAndSpaceportDetails("scifi", night));
  }

  return markShared(g);
}

export function buildOuterHorizonRing(night = false): THREE.Group {
  return buildMegaHorizonSkyline(night);
}
