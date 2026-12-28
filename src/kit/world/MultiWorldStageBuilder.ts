// Studio v8.4 Multi-World Vast 3D Stage & Full Set-Dressing Library (@RicksClips3000 + @SegmentZero 14-World Parity!)
// Eliminates reusing one single city street across unrelated stories by providing 14 vast, richly furnished,
// unbroken 360° 3D worlds inspired directly by @RicksClips3000 (12M–37M) AND @SegmentZero (2.5M–6.4M Shorts & 425K Long!) —
// EVERY world returns `{ group, colliders, trafficBoxes, floorY, recommendedLighting, safeAnchors }`
// so characters, props & vehicles ALWAYS pass full 3-way 3D collision audits (`0.000000 m` overlap)!
//
// 14 Complete Vast Worlds:
//   1. `city_avenue`              — Sunlit/night 440x440m metropolitan avenue, showroom traffic, 4-cluster trees, cafes & micro-props
//   2. `highway_countryside`      — 440x440m mountain/forest scenic highway, concrete guardrails, gantry signs, pines & patrol traffic
//   3. `ancient_palace_courtyard` — Imperial throne dais, ornate bronze dragon seismoscope jar, gold canopy, braziers & misty valley
//   4. `canyon_railroad_gorge`    — Striated red-rock canyon cliffs, twin gleaming rails, gravel ballast, tunnel & Vandergold steam train
//   5. `amusement_park_coaster`   — Vast sunlit park hills, clothoid 3D steel loop, rotating Ferris wheel, carousel & loading station
//   6. `prison_cell_atrium`       — Two-story "POD C" cinderblock atrium, Baker-Miller Pink cell, mezzanine catwalk & cafeteria benches
//   7. `corporate_office_floor`   — Full office floor: beveled desks, monitors, swivel chairs, glass partitions, labeled breaker box & clock
//   8. `suburban_house_interior`  — Warm hardwood living room: fabric sofa, coffee table + mugs, packed bookshelf, TV console & window yard
//   9. `stormy_ocean_galleon`     — Vast animated ocean horizon, grooved wooden sailing galleon deck, masts, striped sails, helm & lanterns
//  10. `airport_runway_cabin`     — 440x440m airport tarmac, striped runway, control tower, parked airliner fuselage & yellow service truck
//  11. `wwii_battlefield_trench`  — SegmentZero WWII engineering battlefield: Czech Hedgehog steel tank traps, anti-tank ditch, armored tank & winter pines
//  12. `chemistry_science_lab`    — SegmentZero Copenhagen university lab: tiled floor, benches, glowing AQUA REGIA 3:1 flasks, fume hood & periodic chalkboard
//  13. `ai_server_bunker`         — SegmentZero AI Takeover data center: glowing cyan/red server racks, floating holographic AI orb, blast door & red OFF-switch
//  14. `frozen_snow_town`         — SegmentZero frozen European town: snow plaza, colorful snow-capped brick cottages, warm lamps, bare winter trees & rail siding
import * as THREE from "three";
import { buildStylizedCar } from "../../../kit/sets/street";
import { bevelBox } from "../../../kit/world/clutter";
import { buildStreetMicroProps } from "../clutter/MicroSetDressingKit";
import { makeAABB3D, type AABB3D } from "../physics/ContactAndMeshCollision";
import { makeBoxCollider, makeCylinderCollider, type SpatialCollider } from "../physics/LocomotionAndCollision";
import { buildInfiniteWorldStage, evalInfiniteTrafficPositions } from "./InfiniteWorldBuilder";
import { buildMasterRailwayDepot } from "./MasterCraftModels";
import { buildBeveledCobblestoneStrip, buildChainLinkFence, buildMicroGrassAndFlowers, buildMicroPebbleScatter } from "./MicroGeometryAndWeathering";
import { paintedPbrSurface, type RicksSkyPreset } from "./WorldCraftKit";

export type MultiWorldTheme =
  | "city_avenue"
  | "highway_countryside"
  | "ancient_palace_courtyard"
  | "canyon_railroad_gorge"
  | "amusement_park_coaster"
  | "prison_cell_atrium"
  | "corporate_office_floor"
  | "suburban_house_interior"
  | "stormy_ocean_galleon"
  | "airport_runway_cabin"
  | "wwii_battlefield_trench"
  | "chemistry_science_lab"
  | "ai_server_bunker"
  | "frozen_snow_town";

export const MULTI_WORLD_THEMES: readonly MultiWorldTheme[] = [
  "city_avenue",
  "highway_countryside",
  "ancient_palace_courtyard",
  "canyon_railroad_gorge",
  "amusement_park_coaster",
  "prison_cell_atrium",
  "corporate_office_floor",
  "suburban_house_interior",
  "stormy_ocean_galleon",
  "airport_runway_cabin",
  "wwii_battlefield_trench",
  "chemistry_science_lab",
  "ai_server_bunker",
  "frozen_snow_town",
] as const;

export interface MultiWorldBuildOpts {
  theme: MultiWorldTheme;
  frame?: number;
  fps?: number;
  night?: boolean;
  /** Optional custom tint hex (e.g. "#f472b6" Baker-Miller pink for `prison_cell_atrium`!). */
  accentColor?: string;
  /** Set true when an episode mounts its own scripted hero vehicles/trains directly onto the world's rails/road. */
  disableAmbientTraffic?: boolean;
}

export interface MultiWorldSafeAnchors {
  leadStart: [number, number];
  leadEnd: [number, number];
  sidePos: [number, number];
  boardPos: [number, number, number];
  barrelPos: [number, number];
}

export interface MultiWorldStageResult {
  group: THREE.Group;
  colliders: SpatialCollider[];
  trafficBoxes: AABB3D[];
  floorY: number;
  recommendedLighting: RicksSkyPreset;
  safeAnchors: MultiWorldSafeAnchors;
}

/** Deterministic collision-free hero/prop anchors for EVERY one of the 10 vast 3D worlds! */
export function getMultiWorldSafeAnchors(theme: MultiWorldTheme): MultiWorldSafeAnchors {
  switch (theme) {
    case "highway_countryside":
      return { leadStart: [-1.15, 0.65], leadEnd: [-0.72, 0.55], sidePos: [0.92, 0.35], boardPos: [-2.6, 0.0, -4.55], barrelPos: [2.45, 2.05] };
    case "ancient_palace_courtyard":
      return { leadStart: [-1.15, 0.55], leadEnd: [-0.72, 0.45], sidePos: [0.92, 0.25], boardPos: [-2.85, 0.0, -1.65], barrelPos: [2.45, 1.85] };
    case "canyon_railroad_gorge":
      return { leadStart: [-1.15, 1.35], leadEnd: [-0.72, 1.25], sidePos: [0.92, 1.05], boardPos: [-2.85, 0.1, 0.35], barrelPos: [2.45, 2.35] };
    case "amusement_park_coaster":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [2.45, 0.05, -3.45], barrelPos: [2.65, 1.85] };
    case "prison_cell_atrium":
      return { leadStart: [-1.15, 0.35], leadEnd: [-0.72, 0.25], sidePos: [0.92, 0.05], boardPos: [0.65, 0.0, -4.25], barrelPos: [2.45, 1.85] };
    case "corporate_office_floor":
      return { leadStart: [-1.15, 0.35], leadEnd: [-0.72, 0.25], sidePos: [0.92, 0.05], boardPos: [-2.45, 0.0, -5.25], barrelPos: [2.45, 1.85] };
    case "suburban_house_interior":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [-3.15, 0.0, -2.85], barrelPos: [2.45, 1.85] };
    case "stormy_ocean_galleon":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [2.25, 0.0, -2.45], barrelPos: [2.45, 1.85] };
    case "airport_runway_cabin":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [-2.45, 0.0, -2.15], barrelPos: [2.45, 1.85] };
    case "wwii_battlefield_trench":
      return { leadStart: [-1.15, 0.55], leadEnd: [-0.72, 0.45], sidePos: [0.92, 0.25], boardPos: [-2.75, 0.0, -1.65], barrelPos: [2.45, 1.95] };
    case "chemistry_science_lab":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [-2.85, 0.0, -4.95], barrelPos: [2.45, 1.85] };
    case "ai_server_bunker":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [-2.45, 0.0, -4.95], barrelPos: [2.45, 1.85] };
    case "frozen_snow_town":
      return { leadStart: [-1.15, 0.45], leadEnd: [-0.72, 0.35], sidePos: [0.92, 0.15], boardPos: [-2.65, 0.0, -2.65], barrelPos: [2.45, 1.85] };
    case "city_avenue":
    default:
      return { leadStart: [-1.15, 0.25], leadEnd: [-0.72, 0.15], sidePos: [0.92, -0.15], boardPos: [-1.45, 0.18, -5.35], barrelPos: [2.45, 1.85] };
  }
}

/** Pure zero-allocation moving vehicle/train AABB evaluator for fast 1,800-frame `checks.ts` audits across ALL 10 worlds! */
export function evalMultiWorldTraffic(theme: MultiWorldTheme, frame: number, fps = 30): AABB3D[] {
  const tSec = frame / Math.max(1, fps);
  if (theme === "city_avenue" || theme === "highway_countryside") {
    return evalInfiniteTrafficPositions(frame, fps).map((c) => makeAABB3D(c.id, c.x, c.y, c.z, c.w, c.h, c.d, "vehicle"));
  }
  if (theme === "canyon_railroad_gorge") {
    const trainSpan = 160;
    const trainX = (((-34 + tSec * 7.2 + trainSpan * 0.5) % trainSpan) + trainSpan) % trainSpan - trainSpan * 0.5;
    return [makeAABB3D("vandergold_train", trainX - 3.6, 1.7, -3.2, 16.4, 2.8, 2.4, "vehicle")];
  }
  if (theme === "airport_runway_cabin") {
    const truckX = (((-25 + tSec * 5.2 + 70) % 140) + 140) % 140 - 70;
    return [makeAABB3D("apron_service_car", truckX, 0.78, -4.2, 3.65, 1.58, 1.62, "vehicle")];
  }
  return [];
}

const _mwTexCache = new Map<string, THREE.MeshBasicMaterial>();

function makeSignPlateMat(key: string, lines: string[], bg: string, fg: string, border = "#1e293b"): THREE.MeshBasicMaterial {
  const hit = _mwTexCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: bg });
    fb.userData.sharedAsset = true;
    _mwTexCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 176);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const fontSz = lines.length > 1 ? 44 : 58;
  g.font = `900 ${fontSz}px Arial, sans-serif`;
  lines.forEach((ln, idx) => {
    const y = lines.length === 1 ? 96 : 64 + idx * 66;
    g.fillText(ln, 256, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mat.userData.sharedAsset = true;
  _mwTexCache.set(key, mat);
  return mat;
}

/** Shared far 360° rolling mountain/hill silhouette skirt so NO outdoor crane boom ever sees an empty edge! */
function addHorizonRing(root: THREE.Group, colorHex: string, distBase = 155, heightBase = 16): void {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.94 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const d = distBase + (i % 3) * 20;
    const h = heightBase + (i % 4) * 9;
    const m = new THREE.Mesh(new THREE.SphereGeometry(28 + (i % 3) * 10, 14, 10), mat);
    m.scale.set(2.4, h / 40, 1.35);
    m.position.set(Math.cos(a) * d, h * 0.12, Math.sin(a) * d);
    root.add(m);
  }
}

/** Studio v9.5 Organic Multi-Lobe Scalloped Forest Helper using InstancedMesh across ALL 14 worlds at 30fps! */
function addInstancedForest(
  root: THREE.Group,
  coords: [number, number, number][],
  style: "pine" | "broadleaf",
  night: boolean
): void {
  if (!coords.length) return;
  const trunkM = new THREE.MeshStandardMaterial({ color: "#523829", roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: night ? "#153027" : style === "pine" ? "#204a31" : "#275e33", roughness: 0.9 });
  const leafMid = new THREE.MeshStandardMaterial({ color: night ? "#1b3a30" : style === "pine" ? "#2f6440" : "#387e45", roughness: 0.85 });
  const leafTop = new THREE.MeshStandardMaterial({ color: night ? "#254e3e" : style === "pine" ? "#417c4c" : "#519952", roughness: 0.82 });

  const makeLumpenPuff = (rad: number) => {
    const g = new THREE.IcosahedronGeometry(rad, 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const n = 1 + 0.16 * Math.sin(vx * 3.8) * Math.cos(vz * 3.4) + 0.1 * Math.cos(vy * 4.5);
      pos.setXYZ(k, vx * n * 1.12, vy * n * 0.84, vz * n * 1.08);
    }
    g.computeVertexNormals();
    return g;
  };
  const makeScallopedTier = (rad: number, h: number) => {
    const g = new THREE.ConeGeometry(rad, h, 14, 3);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const ang = Math.atan2(vz, vx);
      const flare = 1 + 0.18 * Math.sin(ang * 7);
      pos.setXYZ(k, vx * flare, vy - (vy < 0 ? 0.14 * Math.abs(Math.sin(ang * 7)) : 0), vz * flare);
    }
    g.computeVertexNormals();
    return g;
  };

  const instT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.3, 3.0, 8), trunkM, coords.length);
  const geoA = style === "pine" ? makeScallopedTier(1.62, 2.3) : makeLumpenPuff(1.28);
  const geoB = style === "pine" ? makeScallopedTier(1.24, 2.0) : makeLumpenPuff(0.98);
  const geoC = style === "pine" ? makeScallopedTier(0.84, 1.75) : makeLumpenPuff(0.84);
  const instA = new THREE.InstancedMesh(geoA, leafDark, coords.length);
  const instB = new THREE.InstancedMesh(geoB, leafMid, coords.length);
  const instC = new THREE.InstancedMesh(geoC, leafTop, coords.length);
  instT.castShadow = true;
  instA.castShadow = true;
  instB.castShadow = true;
  instC.castShadow = true;
  const d = new THREE.Object3D();
  coords.forEach(([x, y, z], i) => {
    const s = 0.85 + (i % 4) * 0.18;
    const tilt = ((i % 5) - 2) * 0.035;
    d.position.set(x, y + 1.45 * s, z);
    d.scale.set(s, s, s);
    d.rotation.set(tilt * 0.5, i * 0.9, tilt);
    d.updateMatrix();
    instT.setMatrixAt(i, d.matrix);

    d.position.set(x, y + (style === "pine" ? 2.65 : 3.05) * s, z);
    d.rotation.set(0, i * 0.9, tilt);
    d.updateMatrix();
    instA.setMatrixAt(i, d.matrix);

    d.position.set(x + (style === "pine" ? 0 : 0.68 * s), y + (style === "pine" ? 4.05 : 3.65) * s, z - (style === "pine" ? 0 : 0.25 * s));
    d.rotation.set(0, i * 1.4 + 0.5, tilt);
    d.updateMatrix();
    instB.setMatrixAt(i, d.matrix);

    d.position.set(x + (style === "pine" ? 0 : -0.45 * s), y + (style === "pine" ? 5.3 : 4.25) * s, z + (style === "pine" ? 0 : 0.3 * s));
    d.rotation.set(0, i * 2.1 + 1.1, tilt);
    d.updateMatrix();
    instC.setMatrixAt(i, d.matrix);
  });
  root.add(instT, instA, instB, instC);
}

/**
 * Studio v8.3 Unified 10-World Vast Stage Builder:
 * Returns `{ group, colliders, trafficBoxes, floorY, recommendedLighting }` for ANY story theme!
 */
export function buildMultiWorldStage(opts: MultiWorldBuildOpts): MultiWorldStageResult {
  const frame = opts.frame ?? 0;
  const fps = opts.fps ?? 30;
  const night = Boolean(opts.night);
  const tSec = frame / Math.max(1, fps);
  const safeAnchors = getMultiWorldSafeAnchors(opts.theme);
  const root = new THREE.Group();
  root.name = `multi_world_${opts.theme}`;
  const colliders: SpatialCollider[] = [];
  const trafficBoxes: AABB3D[] = [];

  // 1. CITY AVENUE (existing upgraded showroom infinite avenue + micro-props!)
  if (opts.theme === "city_avenue") {
    root.add(buildInfiniteWorldStage({ theme: "city_avenue", night, frame, fps }));
    const micro = buildStreetMicroProps({ roadHalfWidth: 4.6, frame, includeCafe: true });
    root.add(micro.group);
    colliders.push(...micro.colliders);
    for (const c of evalInfiniteTrafficPositions(frame, fps)) {
      trafficBoxes.push(makeAABB3D(c.id, c.x, c.y, c.z, c.w, c.h, c.d, "vehicle"));
    }
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "golden_hour", safeAnchors };
  }

  // 2. HIGHWAY COUNTRYSIDE (440x440m rolling emerald hills, guardrail highway, gantry signs, pines & showroom traffic!)
  if (opts.theme === "highway_countryside") {
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ color: night ? "#233630" : "#567d46", roughness: 0.94 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.y = -0.05;
    meadow.receiveShadow = true;
    root.add(meadow);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(360, 10.4), paintedPbrSurface("asphalt_road", [36, 3]));
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    root.add(road);

    // Yellow dashed centerline + crisp white shoulders + white concrete guardrails along z = ±5.45m!
    const yel = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.68 });
    const wht = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.72 });
    const railM = paintedPbrSurface("platform_concrete", [18, 1]);
    for (let x = -120; x <= 120; x += 5.0) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.16), yel);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.008, 0);
      root.add(dash);
    }
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(320, 0.14), wht);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(0, 0.007, side * 4.8);
      const rail = new THREE.Mesh(bevelBox(300, 0.76, 0.34, 0.05), railM);
      rail.position.set(0, 0.38, side * 5.55);
      rail.castShadow = true;
      rail.receiveShadow = true;
      root.add(edge, rail);
      colliders.push(makeBoxCollider(`hw_guardrail_${side > 0 ? "s" : "n"}`, 0, side * 5.55, 300, 0.45, 0, 0, 1.0));
    }

    // Overhead green highway gantry sign at x = -14m
    const steel = paintedPbrSurface("brushed_steel", [1, 3]);
    for (const gz of [-5.8, 5.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.4, 12), steel);
      post.position.set(-14, 3.2, gz);
      post.castShadow = true;
      root.add(post);
    }
    const truss = new THREE.Mesh(bevelBox(0.32, 0.36, 12.2, 0.04), steel);
    truss.position.set(-14, 6.2, 0);
    const hwSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.45, 5.2),
      [makeSignPlateMat("hw_sign", ["JALUR TOL UTARA", "EXIT 42  •  80 KM/J"], "#15803d", "#ffffff", "#f8fafc"), steel, steel, steel, steel, steel]
    );
    hwSign.position.set(-13.85, 5.65, 0);
    root.add(truss, hwSign);

    // Dense pine forest rows flanking both highway shoulders + distant mountains!
    const pines: [number, number, number][] = [];
    for (const side of [-1, 1]) {
      for (let x = -76; x <= 76; x += 6.5) {
        pines.push([x, 0, side * (8.5 + (Math.abs(x) % 5))]);
        pines.push([x + 3.2, 0, side * (16.5 + (Math.abs(x * 3) % 7))]);
      }
    }
    addInstancedForest(root, pines, "pine", night);
    addHorizonRing(root, night ? "#1c2c44" : "#64829c", 150, 22);

    // Animated showroom background traffic on north lane z = -2.65m
    for (const c of evalInfiniteTrafficPositions(frame, fps)) {
      const car = buildStylizedCar({
        color: c.color,
        livery: c.livery ?? "civilian",
        lightbar: c.livery === "police_suv",
        bullbar: c.livery === "police_suv",
        plateText: c.plate,
        wheelSpin: (c.dir * tSec * c.speed) / 0.35,
        frame,
        headlights: night,
      });
      car.rotation.y = Math.PI / 2;
      car.scale.setScalar(0.88);
      car.position.set(c.x, 0, c.z);
      root.add(car);
      trafficBoxes.push(makeAABB3D(c.id, c.x, c.y, c.z, c.w, c.h, c.d, "vehicle"));
    }
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "vivid_day", safeAnchors };
  }

  // 3. ANCIENT PALACE COURTYARD (VS1Z_Q-Klt8 37M style: stepped crimson dais, ornate dragon bronze jar, pillars, braziers & misty valley!)
  if (opts.theme === "ancient_palace_courtyard") {
    const stone = paintedPbrSurface("platform_concrete", [10, 10]);
    const brick = paintedPbrSurface("brick_urban", [6, 4]);
    const wood = paintedPbrSurface("weathered_timber", [4, 2]);
    const goldM = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.28, metalness: 0.78 });
    const crimsonM = new THREE.MeshStandardMaterial({ color: "#991b1b", roughness: 0.78 });
    const bronzeM = new THREE.MeshStandardMaterial({ color: "#4f6475", roughness: 0.36, metalness: 0.65 });

    // Vast valley floor + raised grand stone courtyard terrace!
    const valley = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ color: "#466348", roughness: 0.94 })
    );
    valley.rotation.x = -Math.PI / 2;
    valley.position.y = -0.45;
    valley.receiveShadow = true;
    const court = new THREE.Mesh(bevelBox(36, 0.5, 30, 0.08), stone);
    court.position.set(0, -0.25, 0);
    court.receiveShadow = true;
    root.add(valley, court);

    // Royal crimson-and-gold central carpet leading to stepped imperial dais!
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 14.5), crimsonM);
    carpet.position.set(0, 0.015, -1.5);
    const goldTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 14.5), goldM);
    goldTrimL.position.set(-1.55, 0.018, -1.5);
    const goldTrimR = goldTrimL.clone();
    goldTrimR.position.x = 1.55;
    root.add(carpet, goldTrimL, goldTrimR);

    // Stepped throne dais + tufted crimson throne with gold canopy at z = -7.8m!
    const step1 = new THREE.Mesh(bevelBox(7.2, 0.32, 4.6, 0.04), stone);
    step1.position.set(0, 0.16, -7.8);
    const step2 = new THREE.Mesh(bevelBox(5.6, 0.32, 3.4, 0.04), stone);
    step2.position.set(0, 0.48, -8.1);
    const throneBase = new THREE.Mesh(bevelBox(1.85, 0.92, 1.35, 0.08), crimsonM);
    throneBase.position.set(0, 1.08, -8.4);
    const throneBack = new THREE.Mesh(bevelBox(1.85, 2.2, 0.24, 0.08), crimsonM);
    throneBack.position.set(0, 2.15, -8.98);
    const canopy = new THREE.Mesh(bevelBox(2.4, 0.22, 1.75, 0.06), goldM);
    canopy.position.set(0, 3.45, -8.4);
    root.add(step1, step2, throneBase, throneBack, canopy);
    colliders.push(makeBoxCollider("imperial_dais", 0, -7.8, 7.2, 4.6, 0, 0, 3.6));

    // Imperial Palace rear wall + arched leaded windows + colonnade pillars + glowing fire braziers!
    const backWall = new THREE.Mesh(bevelBox(30, 8.8, 0.8, 0.06), brick);
    backWall.position.set(0, 4.4, -10.8);
    backWall.receiveShadow = true;
    const roofEave = new THREE.Mesh(bevelBox(32, 0.65, 3.6, 0.12), new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.55 }));
    roofEave.position.set(0, 8.8, -9.8);
    root.add(backWall, roofEave);
    colliders.push(makeBoxCollider("palace_back_wall", 0, -10.8, 30, 0.9, 0, 0, 8.8));

    const fireGlow = new THREE.MeshBasicMaterial({ color: "#ff9f1c", toneMapped: false });
    for (const sx of [-1, 1]) {
      for (const pz of [-6.8, -2.2, 2.8]) {
        const px = sx * 5.2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.8, 16), crimsonM);
        col.position.set(px, 3.4, pz);
        col.castShadow = true;
        const cap = new THREE.Mesh(bevelBox(1.05, 0.34, 1.05, 0.04), goldM);
        cap.position.set(px, 6.85, pz);
        root.add(col, cap);
        colliders.push(makeCylinderCollider(`palace_pillar_${sx}_${pz}`, px, pz, 0.48, 0, 6.8));
      }
      // Bronze tripod fire brazier flanking the carpet!
      const bx = sx * 3.1;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.36, 12), bronzeM);
      bowl.position.set(bx, 1.05, -4.6);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.95, 10), wood);
      stand.position.set(bx, 0.48, -4.6);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48 + Math.sin(frame * 0.45 + sx) * 0.08, 10), fireGlow);
      flame.position.set(bx, 1.42, -4.6);
      root.add(bowl, stand, flame);
      colliders.push(makeCylinderCollider(`brazier_${sx}`, bx, -4.6, 0.48, 0, 1.6));
    }

    // Hero Centerpiece Pedestal: Ornate Bronze Seismoscope Jar with 8 sculpted gold dragon heads & stone frogs!
    const jarPed = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.46, 16), stone);
    jarPed.position.set(0, 0.23, -3.2);
    const jarBody = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), bronzeM);
    jarBody.scale.set(1, 1.25, 1);
    jarBody.position.set(0, 1.18, -3.2);
    jarBody.castShadow = true;
    const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.24, 16), goldM);
    jarLid.position.set(0, 1.98, -3.2);
    root.add(jarPed, jarBody, jarLid);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const head = new THREE.Mesh(bevelBox(0.16, 0.16, 0.34, 0.04), goldM);
      head.position.set(Math.cos(a) * 0.68, 1.38, -3.2 + Math.sin(a) * 0.68);
      head.rotation.y = -a + Math.PI / 2;
      const frog = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), stone);
      frog.position.set(Math.cos(a) * 0.82, 0.56, -3.2 + Math.sin(a) * 0.82);
      root.add(head, frog);
    }
    colliders.push(makeCylinderCollider("imperial_bronze_jar", 0, -3.2, 1.08, 0, 2.2));
    addHorizonRing(root, "#5f708f", 145, 24);
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "golden_hour", safeAnchors };
  }

  // 4. CANYON RAILROAD GORGE (Studio v8.8 SegmentZero Canyon Valley: undulating sandstone terrain, sculpted layered buttes & zero N64 cones!)
  if (opts.theme === "canyon_railroad_gorge") {
    // Undulating noise-displaced sandstone canyon floor (flat along track corridor z=-10..+6, rising organically into valley walls beyond!)
    const terrGeo = new THREE.PlaneGeometry(420, 420, 72, 72);
    terrGeo.rotateX(-Math.PI / 2);
    const tp = terrGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const vx = tp.getX(i);
      const vz = tp.getZ(i);
      const corridorDist = Math.max(0, Math.abs(vz + 1.5) - 10.5);
      const valleyLift = Math.pow(Math.min(1, corridorDist / 52), 1.65) * 9.5;
      const undul =
        Math.sin(vx * 0.045 + vz * 0.032) * 1.45 +
        Math.cos(vx * 0.11 - vz * 0.08) * 0.55 +
        Math.sin(vx * 0.22 + vz * 0.19) * 0.22;
      const corridorMask = Math.min(1, corridorDist / 8.0);
      tp.setY(i, -0.14 + (valleyLift + undul) * corridorMask);
    }
    terrGeo.computeVertexNormals();
    const canyonSand = new THREE.Mesh(terrGeo, paintedPbrSurface("sandstone_cliff", [24, 24]));
    canyonSand.receiveShadow = true;
    root.add(canyonSand);

    // Raised mosaic gravel ballast bed + weathered timber ties + twin gleaming steel rails along X axis!
    const ballast = new THREE.Mesh(bevelBox(280, 0.32, 4.4, 0.08), paintedPbrSurface("gravel_bed", [36, 2]));
    ballast.position.set(0, 0.02, -3.2);
    ballast.receiveShadow = true;
    root.add(ballast);

    const tieGeo = bevelBox(0.24, 0.14, 2.75, 0.02);
    const tieMat = paintedPbrSurface("weathered_timber", [1, 1]);
    const tieCount = 80;
    const instTies = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
    instTies.castShadow = true;
    instTies.receiveShadow = true;
    const td = new THREE.Object3D();
    for (let i = 0; i < tieCount; i++) {
      td.position.set(-48 + i * 1.2, 0.2, -3.2);
      td.updateMatrix();
      instTies.setMatrixAt(i, td.matrix);
    }
    const railMat = paintedPbrSurface("brushed_steel", [28, 1]);
    for (const rz of [-4.05, -2.35]) {
      const rail = new THREE.Mesh(bevelBox(240, 0.16, 0.1, 0.02), railMat);
      rail.position.set(0, 0.34, rz);
      rail.castShadow = true;
      root.add(rail);
    }
    root.add(instTies);

    // Wooden-plank station inspection platform along z = +0.8..+5.2m (heroes walk safely here!)
    const deck = new THREE.Mesh(bevelBox(34, 0.24, 5.2, 0.05), paintedPbrSurface("weathered_timber", [8, 2]));
    deck.position.set(0, -0.02, 2.2);
    deck.receiveShadow = true;
    root.add(deck);

    // Animated Vintage Steam Locomotive + "VANDERGOLD" Mahogany Dining Car gliding along z = -3.2m!
    if (!opts.disableAmbientTraffic) {
      const trainSpan = 160;
      const trainX = (((-34 + tSec * 7.2 + trainSpan * 0.5) % trainSpan) + trainSpan) % trainSpan - trainSpan * 0.5;
      const trainG = new THREE.Group();
      trainG.name = "vandergold_train";
      trainG.position.set(trainX, 0.42, -3.2);
      const ironM = paintedPbrSurface("cast_iron", [2, 1]);
      const mahogM = new THREE.MeshStandardMaterial({ color: "#6b2620", roughness: 0.42, metalness: 0.15 });
      const goldM = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.3, metalness: 0.78 });
      const glowWin = new THREE.MeshBasicMaterial({ color: "#ffe599", toneMapped: false });
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 5.4, 18).rotateZ(Math.PI / 2), ironM);
      boiler.position.set(0, 1.55, 0);
      boiler.castShadow = true;
      const cab = new THREE.Mesh(bevelBox(2.4, 2.55, 2.25, 0.08), mahogM);
      cab.position.set(-3.4, 1.82, 0);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.25, 12), ironM);
      stack.position.set(1.85, 2.65, 0);
      const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 14).rotateZ(Math.PI / 2), glowWin);
      headLamp.position.set(2.8, 1.85, 0);
      const cow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.2, 4).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.5 }));
      cow.position.set(3.2, 0.65, 0);
      const diningCar = new THREE.Mesh(bevelBox(8.6, 2.45, 2.25, 0.1), mahogM);
      diningCar.position.set(-9.4, 1.78, 0);
      diningCar.castShadow = true;
      const winStrip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 2.3), glowWin);
      winStrip.position.set(-9.4, 1.98, 0);
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(8.66, 0.16, 2.28), goldM);
      goldBand.position.set(-9.4, 1.18, 0);
      trainG.add(boiler, cab, stack, headLamp, cow, diningCar, winStrip, goldBand);
      root.add(trainG);
      trafficBoxes.push(makeAABB3D("vandergold_train", trainX - 3.6, 1.7, -3.2, 16.4, 2.8, 2.4, "vehicle"));
    }

    // Studio v8.9 Stratified Eroded Red-Rock Canyon Buttes (sedimentary color bands + cool shadow depth + stylized puffy clouds!)
    const rockMatStrata = (paintedPbrSurface("sandstone_cliff", [4, 2]) as THREE.MeshStandardMaterial).clone();
    rockMatStrata.vertexColors = true;
    rockMatStrata.color = new THREE.Color("#ffffff");
    const makeErodedButte = (rBase: number, rTop: number, height: number, seed: number) => {
      const geo = new THREE.CylinderGeometry(rTop, rBase, height, 28, 14);
      const p = geo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(p.count * 3);
      const bandPalette = [
        new THREE.Color("#9e4a34"), // deep iron terracotta
        new THREE.Color("#c86d44"), // warm red sandstone
        new THREE.Color("#de9b63"), // sun-baked ochre ledge
        new THREE.Color("#8a4b3f"), // cool violet-umber shadow band
        new THREE.Color("#bd603c"), // mid canyon cliff
      ];
      const tmpC = new THREE.Color();
      for (let k = 0; k < p.count; k++) {
        const vx = p.getX(k);
        const vy = p.getY(k);
        const vz = p.getZ(k);
        const ang = Math.atan2(vz, vx);
        const hNorm = Math.max(0, Math.min(1, (vy + height * 0.5) / Math.max(1, height)));
        const strataStep = Math.sin(hNorm * 22.0 + seed) * 0.085 + Math.sin(hNorm * 46.0) * 0.03;
        const strata = 1.0 + strataStep + 0.16 * Math.sin(ang * 3.0 + seed * 1.7) + 0.09 * Math.cos(ang * 5.0 - seed * 2.3);
        const flare = hNorm < 0.3 ? 1.0 + (0.3 - hNorm) * 1.35 : hNorm > 0.85 ? 1.05 : 0.96;
        p.setX(k, vx * strata * flare);
        p.setZ(k, vz * strata * flare);
        const bPos = (hNorm * 7.5 + seed * 0.3) % bandPalette.length;
        const b0 = Math.floor(bPos);
        const b1 = (b0 + 1) % bandPalette.length;
        tmpC.copy(bandPalette[b0]).lerp(bandPalette[b1], bPos - b0);
        // Darken lower canyon crevices subtly for dramatic vertical depth
        tmpC.multiplyScalar(0.76 + hNorm * 0.32);
        cols[k * 3] = tmpC.r;
        cols[k * 3 + 1] = tmpC.g;
        cols[k * 3 + 2] = tmpC.b;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      geo.computeVertexNormals();
      return geo;
    };
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.12;
      const dist = 54 + (i % 3) * 26;
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      if (Math.abs(rz + 4.5) < 14) continue; // Keep track corridor open to horizon!
      const h = 15 + (i % 4) * 5.5;
      const rTop = 5.4 + (i % 3) * 2.6;
      const butte = new THREE.Mesh(makeErodedButte(rTop * 1.65, rTop * 0.88, h, i * 1.9), rockMatStrata);
      butte.position.set(rx, h * 0.45, rz);
      butte.rotation.y = i * 0.7;
      butte.scale.set(1.25 + (i % 2) * 0.3, 1.0, 0.85 + (i % 3) * 0.15);
      root.add(butte);
    }

    // Studio v8.9 Stylized Sculpted Matte Puffy 3D Clouds (@SegmentZero crisp sky volume!)
    const cloudMat = new THREE.MeshStandardMaterial({ color: "#fdfaf4", roughness: 0.96, metalness: 0.0 });
    const cloudShadeMat = new THREE.MeshStandardMaterial({ color: "#d7e2f2", roughness: 0.98, metalness: 0.0 });
    const cloudCoords: [number, number, number, number][] = [
      [-48, 30, -68, 1.35], [-16, 34, -82, 1.5], [22, 31, -74, 1.4], [58, 36, -64, 1.25],
      [78, 28, -24, 1.3], [64, 33, 38, 1.2], [-64, 32, -22, 1.3], [-42, 35, 44, 1.15],
      [8, 38, -96, 1.7], [42, 37, -92, 1.55],
    ];
    for (const [cx, cy, cz, cs] of cloudCoords) {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      cg.scale.setScalar(cs);
      const puffs: [number, number, number, number, number, number, boolean][] = [
        [0, 0.5, 0, 5.2, 2.4, 3.2, false],
        [-3.4, -0.1, 0.3, 3.6, 1.9, 2.6, false],
        [3.6, -0.05, -0.2, 3.8, 2.0, 2.7, false],
        [1.1, 1.45, 0.1, 3.1, 1.85, 2.4, false],
        [0, -0.85, 0, 5.6, 1.2, 3.1, true],
      ];
      for (const [px, py, pz, sx, sy, sz, isUnder] of puffs) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), isUnder ? cloudShadeMat : cloudMat);
        m.position.set(px, py, pz);
        m.scale.set(sx, sy, sz);
        cg.add(m);
      }
      root.add(cg);
    }
    // Mount full @SegmentZero × @RicksClips3000 Trackside Railway Station Depot, Wooden Water Tower, Semaphore, Telegraph Lines & Layered Trees!
    const depot = buildMasterRailwayDepot({ frame, signalClear: frame >= 450 });
    // Studio v9.0 Ultra-Tactile 3D Micro-Detail: 1,600 discrete 3D ballast pebbles + beveled 3D cobblestone walkway + wild canyon grass!
    const railPebbles = buildMicroPebbleScatter({
      xRange: [-18, 12],
      zRange: [-9.5, -1.1],
      yAt: () => 0.14,
      count: 1600,
      radiusM: 0.044,
      palette: ["#85796c", "#6f645b", "#9d8d7c", "#59524c", "#ad977d"],
      exclude: (_x, z) => Math.abs(z + 4.05) < 0.16 || Math.abs(z + 2.35) < 0.16 || Math.abs(z + 8.25) < 0.16 || Math.abs(z + 6.55) < 0.16,
      seed: 9051,
    });
    const stationCobbles = buildBeveledCobblestoneStrip({
      center: [-1.5, 0.08, 4.95],
      width: 14.5,
      depth: 1.5,
      stoneSize: [0.3, 0.07, 0.2],
      seed: 9052,
    });
    const canyonGrass = buildMicroGrassAndFlowers({
      xRange: [-16, 26],
      zRange: [-12.5, 7.5],
      yAt: () => 0.02,
      count: 320,
      bladeHeight: 0.24,
      grassColors: ["#687d3f", "#7f8442", "#8e7c44", "#556d38", "#9c8549"],
      flowerColors: ["#fde68a", "#fb923c", "#f8fafc"],
      exclude: (_x, z) => z > -9.2 && z < 4.9,
      seed: 9053,
    });
    root.add(depot.group, railPebbles, stationCobbles, canyonGrass);
    colliders.push(...depot.colliders);
    return { group: root, colliders, trafficBoxes, floorY: 0.1, recommendedLighting: "golden_hour", safeAnchors };
  }

  // 5. AMUSEMENT PARK & ROLLER COASTER (QlDPMzGmYac 16M style: clothoid 3D steel loop, Ferris wheel, carousel & timber loading station!)
  if (opts.theme === "amusement_park_coaster") {
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ color: "#4d8c46", roughness: 0.92 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = -0.06;
    turf.receiveShadow = true;
    root.add(turf);

    // Warm terracotta brick park concourse plaza!
    const plaza = new THREE.Mesh(bevelBox(34, 0.14, 26, 0.04), paintedPbrSurface("brick_urban", [10, 8]));
    plaza.position.set(0, -0.02, 0);
    plaza.receiveShadow = true;
    root.add(plaza);

    // Towering 3D Teardrop Clothoid Coaster Loop behind plaza (z = -12m) with moving red coaster car!
    const railM = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.38, metalness: 0.72 });
    const trussM = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.45, metalness: 0.45 });
    const loopPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      // Teardrop clothoid shape (wider bottom, tighter top radius — visually unmistakable!)
      const rX = 6.4 * (1 - 0.32 * Math.pow(Math.sin(th * 0.5), 1.4));
      const rY = 8.4;
      loopPts.push(new THREE.Vector3(Math.sin(th) * rX, 1.4 + (1 - Math.cos(th)) * rY, -12.5 + (i - 24) * 0.06));
    }
    const loopCurve = new THREE.CatmullRomCurve3(loopPts);
    const loopTrack = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 64, 0.24, 10, false), railM);
    loopTrack.castShadow = true;
    root.add(loopTrack);
    for (const sx of [-6.8, -3.4, 3.4, 6.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 12.5, 8), trussM);
      col.position.set(sx, 6.25, -12.5);
      col.castShadow = true;
      root.add(col);
    }
    // Animated red coaster car racing continuously around the clothoid loop!
    const carU = (tSec * 0.22) % 1;
    const carPt = loopCurve.getPointAt(carU);
    const carTan = loopCurve.getTangentAt(carU);
    const coasterCar = new THREE.Mesh(bevelBox(1.2, 0.75, 2.2, 0.14), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.3 }));
    coasterCar.position.copy(carPt);
    coasterCar.lookAt(carPt.clone().add(carTan));
    root.add(coasterCar);

    // Rotating Giant Spoked Ferris Wheel in right midground!
    const fwG = new THREE.Group();
    fwG.position.set(17.5, 11.5, -24);
    const fwWheel = new THREE.Group();
    fwWheel.rotation.z = tSec * 0.35;
    fwWheel.add(new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.24, 10, 32), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 })));
    const gondCols = ["#ef4444", "#facc15", "#38bdf8", "#4ade80", "#f472b6", "#fb923c"];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 17, 0.14), trussM);
      sp.rotation.z = a;
      const gond = new THREE.Mesh(bevelBox(0.95, 0.95, 0.95, 0.12), new THREE.MeshStandardMaterial({ color: gondCols[i % gondCols.length], roughness: 0.4 }));
      gond.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0);
      fwWheel.add(sp, gond);
    }
    fwG.add(fwWheel);
    root.add(fwG);

    // Timber Coaster Loading Station + Corrugated Roof + Banner at [-6.5, 0, -4.5]!
    const wood = paintedPbrSurface("weathered_timber", [2, 2]);
    const stRoof = new THREE.Mesh(bevelBox(6.8, 0.28, 4.2, 0.05), paintedPbrSurface("corrugated_metal", [3, 2]));
    stRoof.position.set(-6.5, 3.6, -4.8);
    stRoof.castShadow = true;
    root.add(stRoof);
    for (const [px, pz] of [[-9.5, -6.5], [-3.5, -6.5], [-9.5, -3.1], [-3.5, -3.1]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), wood);
      p.position.set(px, 1.8, pz);
      p.castShadow = true;
      root.add(p);
    }
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.95, 0.12),
      [wood, wood, wood, wood, makeSignPlateMat("park_open", ["OPENING SOON!", "MEGA LOOP 3D"], "#facc15", "#18181b", "#b91c1c"), wood]
    );
    banner.position.set(-6.5, 2.95, -2.72);
    root.add(banner);
    colliders.push(makeBoxCollider("coaster_station", -6.5, -4.8, 6.8, 4.2, 0, 0, 3.8));

    // Park Perimeter Trees & Hills
    const trees: [number, number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      trees.push([Math.cos(a) * 26, 0, Math.sin(a) * 24]);
    }
    addInstancedForest(root, trees, "broadleaf", night);
    addHorizonRing(root, "#5c8c58", 140, 18);
    return { group: root, colliders, trafficBoxes, floorY: 0.05, recommendedLighting: "vivid_day", safeAnchors };
  }

  // 6. PRISON CELL & POD C ATRIUM (HxqtHI62otM 12M style: two-story mezzanine, Baker-Miller pink hero cell, steel bars, cafeteria bench!)
  if (opts.theme === "prison_cell_atrium") {
    const pinkHex = opts.accentColor ?? "#f48fb1";
    const floorMat = paintedPbrSurface("platform_concrete", [8, 8]);
    const wallMat = paintedPbrSurface("stucco_facade", [6, 3]);
    const steel = paintedPbrSurface("brushed_steel", [2, 2]);
    const pinkWall = new THREE.MeshStandardMaterial({ color: pinkHex, roughness: 0.72 });
    const blueTable = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.45, metalness: 0.25 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 20), floorMat);
    floor.position.set(0, -0.1, -2);
    floor.receiveShadow = true;
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 20), wallMat);
    ceil.position.set(0, 7.2, -2);
    root.add(floor, ceil);

    // Yellow safety corridor lines on floor
    const yel = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.65 });
    for (const lz of [-2.8, 2.2]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.14), yel);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.01, lz);
      root.add(strip);
    }

    // Two-story rear wall + upper mezzanine catwalk + "POD C" signage + barred hero cell painted Baker-Miller Pink!
    const backW = new THREE.Mesh(new THREE.BoxGeometry(24, 7.2, 0.4), wallMat);
    backW.position.set(0, 3.6, -9.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 20), wallMat);
    sideL.position.set(-11.8, 3.6, -2);
    const sideR = sideL.clone();
    sideR.position.x = 11.8;
    const mezz = new THREE.Mesh(bevelBox(22, 0.22, 2.2, 0.03), steel);
    mezz.position.set(0, 3.65, -7.8);
    const podSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.0, 0.12),
      [steel, steel, steel, steel, makeSignPlateMat("pod_c", ["POD C • CELL 04", "EXPERIMENT WING"], "#1e293b", "#f8fafc", "#f472b6"), steel]
    );
    podSign.position.set(0, 5.2, -8.9);
    root.add(backW, sideL, sideR, mezz, podSign);

    // Hero Open Baker-Miller Pink Cell Alcove on left-back [-3.8, 0, -5.8] with steel bars & bunk!
    const cellBack = new THREE.Mesh(bevelBox(4.8, 3.4, 0.22, 0.02), pinkWall);
    cellBack.position.set(-3.8, 1.7, -8.6);
    const cellSideL = new THREE.Mesh(bevelBox(0.22, 3.4, 3.8, 0.02), pinkWall);
    cellSideL.position.set(-6.1, 1.7, -6.8);
    const cellSideR = cellSideL.clone();
    cellSideR.position.x = -1.5;
    const cellFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), pinkWall);
    cellFloor.rotation.x = -Math.PI / 2;
    cellFloor.position.set(-3.8, 0.015, -6.8);
    const bunk = new THREE.Mesh(bevelBox(2.0, 0.56, 0.92, 0.04), steel);
    bunk.position.set(-4.8, 0.28, -7.8);
    root.add(cellBack, cellSideL, cellSideR, cellFloor, bunk);
    for (let bx = -5.8; bx <= -2.9; bx += 0.34) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.3, 8), steel);
      bar.position.set(bx, 1.65, -4.95);
      bar.castShadow = true;
      root.add(bar);
    }
    colliders.push(makeBoxCollider("pink_cell_wall_l", -6.1, -6.8, 0.35, 3.9, 0, 0, 3.4));
    colliders.push(makeBoxCollider("pink_cell_wall_r", -1.5, -6.8, 0.35, 3.9, 0, 0, 3.4));
    colliders.push(makeBoxCollider("pink_cell_bunk", -4.8, -7.8, 2.0, 0.95, 0, 0, 0.7));

    // Blue steel cafeteria table + trays at [4.2, 0, -4.5]
    const tbl = new THREE.Mesh(bevelBox(2.4, 0.78, 1.15, 0.05), blueTable);
    tbl.position.set(4.2, 0.39, -4.5);
    tbl.castShadow = true;
    const tray = new THREE.Mesh(bevelBox(0.55, 0.04, 0.38, 0.01), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 }));
    tray.position.set(3.8, 0.8, -4.5);
    root.add(tbl, tray);
    colliders.push(makeBoxCollider("prison_cafeteria_table", 4.2, -4.5, 2.45, 1.2, 0, 0, 0.85));

    // Caged overhead fluorescent troffers + soft pink bounce light!
    const fluor = new THREE.MeshBasicMaterial({ color: "#f0f9ff", toneMapped: false });
    for (const fx of [-4, 0, 4]) {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.45), fluor);
      tube.position.set(fx, 7.0, -2.5);
      root.add(tube);
    }
    const pinkLight = new THREE.PointLight(pinkHex, 14, 14, 1.5);
    pinkLight.position.set(-3.8, 2.4, -5.8);
    root.add(pinkLight);
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "vivid_day", safeAnchors };
  }

  // 7. CORPORATE OFFICE FLOOR (0m6G8pDtzNs 19M style: beveled desks, monitors, swivel chairs, labeled breaker box, wall clock!)
  if (opts.theme === "corporate_office_floor") {
    const floorM = paintedPbrSurface("sidewalk_paver", [8, 8]);
    const wallM = new THREE.MeshStandardMaterial({ color: "#cbd5c0", roughness: 0.86 });
    const woodDesk = paintedPbrSurface("weathered_timber", [2, 1]);
    const steel = paintedPbrSurface("brushed_steel", [1, 1]);
    const darkM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 18), floorM);
    floor.position.set(0, -0.1, -2);
    floor.receiveShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(22, 4.8, 0.35), wallM);
    backW.position.set(0, 2.4, -7.5);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.8, 18), wallM);
    sideL.position.set(-9.5, 2.4, -2);
    const sideR = sideL.clone();
    sideR.position.x = 9.5;
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 18), new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.9 }));
    ceil.position.set(0, 4.8, -2);
    root.add(floor, backW, sideL, sideR, ceil);

    // 3 Furnished Office Workstations (desk + blotter + monitor + keyboard + mug + red "FIRE" button on hero desk!)
    const screenMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
    const redBtnMat = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });
    const deskCoords: [number, number][] = [[0, -3.2], [-4.8, -3.2], [4.8, -3.2]];
    deskCoords.forEach(([dx, dz], i) => {
      const top = new THREE.Mesh(bevelBox(2.2, 0.08, 1.05, 0.02), woodDesk);
      top.position.set(dx, 0.78, dz);
      top.castShadow = true;
      top.receiveShadow = true;
      const pedL = new THREE.Mesh(bevelBox(0.55, 0.76, 0.92, 0.02), steel);
      pedL.position.set(dx - 0.75, 0.38, dz);
      const pedR = pedL.clone();
      pedR.position.x = dx + 0.75;
      const mon = new THREE.Mesh(bevelBox(0.76, 0.46, 0.05, 0.015), darkM);
      mon.position.set(dx, 1.16, dz - 0.22);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.38), screenMat);
      scr.position.set(dx, 1.16, dz - 0.19);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.22, 8), darkM);
      stand.position.set(dx, 0.9, dz - 0.22);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 10), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.3 }));
      mug.position.set(dx + 0.62, 0.88, dz + 0.18);
      root.add(top, pedL, pedR, mon, scr, stand, mug);
      if (i === 0) {
        // Iconic glowing red desk button!
        const housing = new THREE.Mesh(bevelBox(0.24, 0.08, 0.24, 0.02), darkM);
        housing.position.set(dx - 0.55, 0.86, dz + 0.22);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.06, 16), redBtnMat);
        btn.position.set(dx - 0.55, 0.92, dz + 0.22);
        root.add(housing, btn);
      }
      colliders.push(makeBoxCollider(`office_desk_${i}`, dx, dz, 2.25, 1.1, 0, 0, 1.4));
    });

    // Red-rimmed analog wall clock + Open Steel Circuit Breaker Box (`HOPE / WI-FI / GAJI`) on back wall!
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 24), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.4 }));
    clockRim.position.set(-2.4, 3.15, -7.28);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: "#f8fafc" }));
    clockFace.position.set(-2.4, 3.15, -7.29);
    const breaker = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.45, 0.22),
      [steel, steel, steel, steel, makeSignPlateMat("breaker_box", ["HOPE  •  WI-FI", "A/C   •  GAJI"], "#334155", "#fde047", "#94a3b8"), steel]
    );
    breaker.position.set(3.2, 2.15, -7.22);
    root.add(clockRim, clockFace, breaker);
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "vivid_day", safeAnchors };
  }

  // 8. SUBURBAN HOUSE INTERIOR (nzbkkEZFM8g 12M style: warm hardwood floor, sofa, coffee table, packed bookshelf, TV console!)
  if (opts.theme === "suburban_house_interior") {
    const floorM = paintedPbrSurface("weathered_timber", [6, 6]);
    const wallM = new THREE.MeshStandardMaterial({ color: "#e8dec8", roughness: 0.88 });
    const sofaM = new THREE.MeshStandardMaterial({ color: "#2d5a7b", roughness: 0.82 });
    const woodM = new THREE.MeshStandardMaterial({ color: "#8c552e", roughness: 0.65 });
    const darkM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.2, 16), floorM);
    floor.position.set(0, -0.1, -1);
    floor.receiveShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(18, 4.4, 0.3), wallM);
    backW.position.set(0, 2.2, -6.5);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 16), wallM);
    sideL.position.set(-7.5, 2.2, -1);
    const sideR = sideL.clone();
    sideR.position.x = 7.5;
    const rug = new THREE.Mesh(bevelBox(5.6, 0.03, 3.8, 0.01), new THREE.MeshStandardMaterial({ color: "#c26d48", roughness: 0.92 }));
    rug.position.set(0, 0.015, -2.0);
    root.add(floor, backW, sideL, sideR, rug);

    // Fabric sofa + wooden coffee table with mugs + packed colored bookshelf + TV console!
    const sofaSeat = new THREE.Mesh(bevelBox(3.1, 0.48, 1.05, 0.09), sofaM);
    sofaSeat.position.set(0, 0.26, -4.6);
    sofaSeat.castShadow = true;
    const sofaBack = new THREE.Mesh(bevelBox(3.1, 0.92, 0.28, 0.08), sofaM);
    sofaBack.position.set(0, 0.68, -5.02);
    const table = new THREE.Mesh(bevelBox(1.85, 0.46, 0.92, 0.04), woodM);
    table.position.set(0, 0.23, -2.55);
    table.castShadow = true;
    const shelf = new THREE.Mesh(bevelBox(1.8, 2.4, 0.48, 0.03), woodM);
    shelf.position.set(-4.6, 1.2, -5.85);
    shelf.castShadow = true;
    const bookCols = ["#dc2626", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed"];
    for (let r = 0; r < 4; r++) {
      for (let b = 0; b < 6; b++) {
        const bk = new THREE.Mesh(bevelBox(0.22, 0.34, 0.32, 0.01), new THREE.MeshStandardMaterial({ color: bookCols[(r + b) % bookCols.length], roughness: 0.7 }));
        bk.position.set(-5.25 + b * 0.26, 0.46 + r * 0.54, -5.78);
        root.add(bk);
      }
    }
    const tvCab = new THREE.Mesh(bevelBox(2.4, 0.68, 0.56, 0.04), woodM);
    tvCab.position.set(4.5, 0.34, -5.75);
    const tvScr = new THREE.Mesh(bevelBox(1.75, 1.02, 0.07, 0.02), darkM);
    tvScr.position.set(4.5, 1.32, -5.75);
    root.add(sofaSeat, sofaBack, table, shelf, tvCab, tvScr);
    colliders.push(makeBoxCollider("living_sofa", 0, -4.6, 3.15, 1.15, 0, 0, 1.2));
    colliders.push(makeBoxCollider("coffee_table", 0, -2.55, 1.9, 0.95, 0, 0, 0.55));
    colliders.push(makeBoxCollider("bookshelf", -4.6, -5.85, 1.85, 0.55, 0, 0, 2.45));
    colliders.push(makeBoxCollider("tv_cabinet", 4.5, -5.75, 2.45, 0.65, 0, 0, 1.9));
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "golden_hour", safeAnchors };
  }

  // 9. STORMY OCEAN GALLEON (Mz72MuPgnGY 18M style: animated wave ocean, wooden planked galleon deck, dual masts, helm & lanterns!)
  if (opts.theme === "stormy_ocean_galleon") {
    const seaMat = new THREE.MeshStandardMaterial({ color: night ? "#17375e" : "#256396", roughness: 0.28, metalness: 0.18 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.35 + Math.sin(tSec * 2.1) * 0.18;
    sea.receiveShadow = true;
    root.add(sea);

    const deckM = paintedPbrSurface("weathered_timber", [6, 3]);
    const hullM = new THREE.MeshStandardMaterial({ color: "#7c2d12", roughness: 0.72 });
    const goldM = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.35, metalness: 0.7 });
    const sailM = new THREE.MeshStandardMaterial({ color: "#f8ecd6", roughness: 0.85, side: THREE.DoubleSide });

    // Planked galleon main deck (`floorY = 0`), curved bulwark railings, mast, striped billowing sail, spoked helm wheel!
    const deck = new THREE.Mesh(bevelBox(16, 0.36, 7.6, 0.1), deckM);
    deck.position.set(0, -0.18, 0);
    deck.receiveShadow = true;
    root.add(deck);
    for (const sz of [-3.75, 3.75]) {
      const wall = new THREE.Mesh(bevelBox(16, 1.15, 0.34, 0.06), hullM);
      wall.position.set(0, 0.55, sz);
      wall.castShadow = true;
      root.add(wall);
      colliders.push(makeBoxCollider(`ship_rail_${sz > 0 ? "s" : "n"}`, 0, sz, 16, 0.42, 0, 0, 1.25));
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 11.5, 14), deckM);
    mast.position.set(-2.6, 5.75, -1.8);
    mast.castShadow = true;
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.2, 10).rotateZ(Math.PI / 2), deckM);
    yard.position.set(-2.6, 8.2, -1.8);
    const sail = new THREE.Mesh(bevelBox(6.8, 4.8, 0.14, 0.04), sailM);
    sail.position.set(-2.6, 5.8, -1.4);
    const helmPost = new THREE.Mesh(bevelBox(0.32, 1.15, 0.36, 0.04), deckM);
    helmPost.position.set(-5.6, 0.58, 0);
    const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 22), goldM);
    helmWheel.position.set(-5.38, 1.08, 0);
    helmWheel.rotation.y = Math.PI / 2;
    helmWheel.rotation.x = Math.sin(tSec * 1.6) * 0.45;
    root.add(mast, yard, sail, helmPost, helmWheel);
    colliders.push(makeCylinderCollider("ship_main_mast", -2.6, -1.8, 0.45, 0, 11.5));
    colliders.push(makeBoxCollider("ship_helm", -5.5, 0, 0.75, 1.15, 0, 0, 1.6));
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "dusk_dramatic", safeAnchors };
  }

  // 11. WWII BATTLEFIELD & ANTI-TANK ENGINEERING RIDGE (SegmentZero 4.8M Czech Trap / 4.6M Tank Ditch / 3.1M Tiger vs Tractor!)
  if (opts.theme === "wwii_battlefield_trench") {
    const fieldM = new THREE.MeshStandardMaterial({ color: "#696150", roughness: 0.94 });
    const mud = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), fieldM);
    mud.rotation.x = -Math.PI / 2;
    mud.position.y = -0.05;
    mud.receiveShadow = true;
    root.add(mud);

    // Compact dirt road + anti-tank defense line along z = -4.8m!
    const dirtRoad = new THREE.Mesh(new THREE.PlaneGeometry(240, 8.8), paintedPbrSurface("gravel_bed", [24, 2]));
    dirtRoad.rotation.x = -Math.PI / 2;
    dirtRoad.receiveShadow = true;
    root.add(dirtRoad);

    // 3 Giant Steel Czech Hedgehog Anti-Tank Traps (3 crossed riveted I-beams!) along z = -4.6m!
    const rustSteel = paintedPbrSurface("cast_iron", [2, 1]);
    for (const hx of [-4.2, 0.0, 4.2]) {
      const hedge = new THREE.Group();
      hedge.position.set(hx, 0.82, -4.6);
      const beamA = new THREE.Mesh(bevelBox(0.18, 2.1, 0.18, 0.02), rustSteel);
      beamA.rotation.set(0.72, 0.2, 0.62);
      const beamB = new THREE.Mesh(bevelBox(0.18, 2.1, 0.18, 0.02), rustSteel);
      beamB.rotation.set(-0.72, 0.3, -0.62);
      const beamC = new THREE.Mesh(bevelBox(0.18, 2.1, 0.18, 0.02), rustSteel);
      beamC.rotation.set(0.15, 0.78, 1.45);
      beamA.castShadow = beamB.castShadow = beamC.castShadow = true;
      hedge.add(beamA, beamB, beamC);
      root.add(hedge);
      colliders.push(makeCylinderCollider(`czech_hedgehog_${hx}`, hx, -4.6, 0.92, 0, 1.7));
    }

    // Heavy Sculpted Armored WWII Tank Hull + Rotating Turret + Steel Barrel positioned behind defense line!
    const tankG = new THREE.Group();
    tankG.position.set(5.4, 0, -9.2);
    tankG.rotation.y = -0.35;
    const oliveM = new THREE.MeshStandardMaterial({ color: "#4d5d42", roughness: 0.72, metalness: 0.25 });
    const treadM = new THREE.MeshStandardMaterial({ color: "#272b33", roughness: 0.88 });
    const hull = new THREE.Mesh(bevelBox(3.4, 1.05, 5.2, 0.08), oliveM);
    hull.position.set(0, 0.95, 0);
    hull.castShadow = true;
    const trL = new THREE.Mesh(bevelBox(0.65, 0.85, 5.5, 0.12), treadM);
    trL.position.set(-1.62, 0.45, 0);
    const trR = trL.clone();
    trR.position.x = 1.62;
    const turret = new THREE.Mesh(bevelBox(2.2, 0.85, 2.4, 0.12), oliveM);
    turret.position.set(0, 1.85, -0.2);
    turret.rotation.y = Math.sin(tSec * 0.6) * 0.22;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.8, 12).rotateX(Math.PI / 2), rustSteel);
    barrel.position.set(0, 0.05, 2.4);
    turret.add(barrel);
    tankG.add(hull, trL, trR, turret);
    root.add(tankG);
    colliders.push(makeBoxCollider("wwii_tank", 5.4, -9.2, 4.2, 6.0, -0.35, 0, 2.6));

    // Sandbag bunker parapet at left flank [-5.6, 0, -2.4]
    const bagM = new THREE.MeshStandardMaterial({ color: "#a89773", roughness: 0.92 });
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 5; b++) {
        const bag = new THREE.Mesh(bevelBox(0.55, 0.24, 0.34, 0.08), bagM);
        bag.position.set(-5.6 + b * 0.56 - (r % 2) * 0.25, 0.12 + r * 0.22, -2.4);
        bag.castShadow = true;
        root.add(bag);
      }
    }
    colliders.push(makeBoxCollider("sandbag_wall", -4.5, -2.4, 3.0, 0.55, 0, 0, 0.9));

    const pines: [number, number, number][] = [];
    for (let x = -60; x <= 60; x += 8) {
      pines.push([x, 0, -18 - (Math.abs(x) % 7)]);
      pines.push([x + 3, 0, 16 + (Math.abs(x * 2) % 8)]);
    }
    addInstancedForest(root, pines, "pine", night);
    root.add(
      buildMicroPebbleScatter({ xRange: [-16, 16], zRange: [-10, 8], count: 950, radiusM: 0.052, palette: ["#6b6358", "#575046", "#7e7568", "#48423a"], seed: 9110 }),
      buildMicroGrassAndFlowers({ xRange: [-16, 16], zRange: [-10, 8], count: 280, bladeHeight: 0.22, grassColors: ["#536339", "#697442", "#786e43"], flowerRatio: 0.05, seed: 9111 })
    );
    addHorizonRing(root, "#566370", 150, 20);
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "dusk_dramatic", safeAnchors };
  }

  // 12. CHEMISTRY & SCIENCE UNIVERSITY LAB (SegmentZero 6.4M "The Jar That Hid Two Nobel Prizes" Copenhagen Lab!)
  if (opts.theme === "chemistry_science_lab") {
    const tileM = paintedPbrSurface("sidewalk_paver", [8, 8]);
    const wallM = new THREE.MeshStandardMaterial({ color: "#e6e1d3", roughness: 0.85 });
    const benchWood = paintedPbrSurface("weathered_timber", [3, 1]);
    const slateTop = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.48, metalness: 0.15 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: "#f59e0b", toneMapped: false });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
    const glassM = new THREE.MeshStandardMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.42, roughness: 0.12 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 18), tileM);
    floor.position.set(0, -0.1, -2);
    floor.receiveShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(22, 5.4, 0.35), wallM);
    backW.position.set(0, 2.7, -7.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 18), wallM);
    sideL.position.set(-9.5, 2.7, -2);
    const sideR = sideL.clone();
    sideR.position.x = 9.5;
    root.add(floor, backW, sideL, sideR);

    // Central hero chemistry workbench + glowing AQUA REGIA 3:1 jar + reagent flasks at [0, 0, -2.9]!
    const benchBase = new THREE.Mesh(bevelBox(4.8, 0.88, 1.35, 0.03), benchWood);
    benchBase.position.set(0, 0.44, -2.9);
    benchBase.castShadow = true;
    const benchTop = new THREE.Mesh(bevelBox(5.0, 0.09, 1.48, 0.02), slateTop);
    benchTop.position.set(0, 0.92, -2.9);
    benchTop.receiveShadow = true;
    const heroJar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.52, 18), glassM);
    heroJar.position.set(0, 1.24, -2.9);
    const heroAcid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.36, 16), amberGlow);
    heroAcid.position.set(0, 1.18, -2.9);
    const jarLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.16),
      makeSignPlateMat("aqua_regia", ["AQUA REGIA", "HCl : HNO3 3:1"], "#fef3c7", "#18181b", "#b45309")
    );
    jarLabel.position.set(0, 1.24, -2.65);
    const flaskL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 16), glassM);
    flaskL.position.set(-1.35, 1.16, -2.85);
    const liqL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 16), cyanGlow);
    liqL.position.set(-1.35, 1.09, -2.85);
    const flaskR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.44, 14), glassM);
    flaskR.position.set(1.35, 1.19, -2.85);
    root.add(benchBase, benchTop, heroJar, heroAcid, jarLabel, flaskL, liqL, flaskR);
    colliders.push(makeBoxCollider("lab_hero_bench", 0, -2.9, 5.05, 1.55, 0, 0, 1.55));

    // Green university chalkboard + periodic wall cabinet along back wall
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.2, 0.1),
      [benchWood, benchWood, benchWood, benchWood, makeSignPlateMat("lab_chalk", ["Au + 3HNO3 + 4HCl", "NOBEL EXPERIMENT • 1940"], "#14532d", "#f8fafc", "#a16207"), benchWood]
    );
    board.position.set(0, 2.85, -6.95);
    const shelfCab = new THREE.Mesh(bevelBox(3.0, 2.4, 0.62, 0.04), benchWood);
    shelfCab.position.set(5.2, 1.2, -6.65);
    root.add(board, shelfCab);
    colliders.push(makeBoxCollider("lab_cabinet", 5.2, -6.65, 3.05, 0.7, 0, 0, 2.45));
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "vivid_day", safeAnchors };
  }

  // 13. AI SERVER BUNKER & CONTROL CORE (SegmentZero 3.5M "AI Refuses to Shut Down" + 425K Long "AI Takeover Survival"!)
  if (opts.theme === "ai_server_bunker") {
    const floorM = paintedPbrSurface("platform_concrete", [8, 8]);
    const steelM = paintedPbrSurface("brushed_steel", [2, 2]);
    const rackM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.42, metalness: 0.68 });
    const cyanLed = new THREE.MeshBasicMaterial({ color: "#22d3ee", toneMapped: false });
    const redLed = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });
    const holoMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", wireframe: true, transparent: true, opacity: 0.85, toneMapped: false });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 22), floorM);
    floor.position.set(0, -0.1, -2);
    floor.receiveShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(24, 6.2, 0.4), rackM);
    backW.position.set(0, 3.1, -9.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.2, 22), rackM);
    sideL.position.set(-10.5, 3.1, -2);
    const sideR = sideL.clone();
    sideR.position.x = 10.5;
    root.add(floor, backW, sideL, sideR);

    // Glowing cyan floor conduit strips guiding the eye toward the central AI core!
    for (const lx of [-2.2, 2.2]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 14), cyanLed);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, 0.012, -2.5);
      root.add(strip);
    }

    // Twin Rows of Towering Glowing Server Racks at x = ±4.8m!
    for (const sx of [-1, 1]) {
      for (const rz of [-6.5, -3.5, -0.5]) {
        const rack = new THREE.Mesh(bevelBox(1.4, 3.4, 1.9, 0.04), rackM);
        rack.position.set(sx * 4.8, 1.7, rz);
        rack.castShadow = true;
        root.add(rack);
        for (let b = 0; b < 5; b++) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.35), (b + Math.floor(frame / 10)) % 3 === 0 ? redLed : cyanLed);
          led.position.set(sx * 4.06, 0.65 + b * 0.56, rz);
          root.add(led);
        }
        colliders.push(makeBoxCollider(`server_rack_${sx}_${rz}`, sx * 4.8, rz, 1.5, 2.0, 0, 0, 3.45));
      }
    }

    // Central Floating Holographic AI Core Orb + Red Kill-Switch Pedestal at [0, 0, -4.4]!
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.95, 16), steelM);
    ped.position.set(0, 0.48, -4.4);
    const aiOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 2), holoMat);
    aiOrb.position.set(0, 2.35 + Math.sin(tSec * 2.2) * 0.14, -4.4);
    aiOrb.rotation.set(tSec * 0.7, tSec * 1.1, 0);
    const coreInner = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), cyanLed);
    coreInner.position.copy(aiOrb.position);
    const killBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 16), redLed);
    killBtn.position.set(0, 1.02, -3.72);
    const statusSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.95, 0.12),
      [steelM, steelM, steelM, steelM, makeSignPlateMat("ai_core_sign", ["CORE-09 • AUTONOMOUS", "SHUTDOWN: DENIED"], "#0f172a", "#38bdf8", "#ef4444"), steelM]
    );
    statusSign.position.set(0, 4.45, -8.85);
    const coreLight = new THREE.PointLight("#38bdf8", 18, 16, 1.4);
    coreLight.position.set(0, 2.6, -4.4);
    root.add(ped, aiOrb, coreInner, killBtn, statusSign, coreLight);
    colliders.push(makeCylinderCollider("ai_core_pedestal", 0, -4.4, 1.15, 0, 3.6));
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: "night_storm", safeAnchors };
  }

  // 14. FROZEN SNOW TOWN SQUARE (SegmentZero 3M Snow Trains / 2.6M Sniper / Blackout 30 Days Frozen City!)
  if (opts.theme === "frozen_snow_town") {
    const snowM = new THREE.MeshStandardMaterial({ color: night ? "#b8cce0" : "#eef4fa", roughness: 0.88 });
    const snowField = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), snowM);
    snowField.rotation.x = -Math.PI / 2;
    snowField.position.y = -0.05;
    snowField.receiveShadow = true;
    root.add(snowField);

    // Cleared cobblestone street flanked by snowbanks & colorful Copenhagen/Nordic cottages!
    const road = new THREE.Mesh(new THREE.PlaneGeometry(220, 8.2), paintedPbrSurface("sidewalk_paver", [22, 2]));
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    root.add(road);

    const cottageCols = ["#c2410c", "#b45309", "#1d4ed8", "#15803d", "#9f1239"];
    const winWarm = new THREE.MeshBasicMaterial({ color: "#fde68a", toneMapped: false });
    const darkRoof = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const cx = -15 + i * 6.2;
      const h = 4.6 + (i % 3) * 1.1;
      const body = new THREE.Mesh(bevelBox(5.2, h, 4.8, 0.06), new THREE.MeshStandardMaterial({ color: cottageCols[i % cottageCols.length], roughness: 0.82 }));
      body.position.set(cx, h * 0.5, -8.4);
      body.castShadow = true;
      const roof = new THREE.Mesh(bevelBox(5.6, 0.45, 5.2, 0.08), darkRoof);
      roof.position.set(cx, h + 0.22, -8.4);
      const snowCap = new THREE.Mesh(bevelBox(5.4, 0.28, 5.0, 0.1), snowM);
      snowCap.position.set(cx, h + 0.52, -8.4);
      const winA = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), winWarm);
      winA.position.set(cx - 1.15, 2.2, -5.98);
      const winB = winA.clone();
      winB.position.x = cx + 1.15;
      root.add(body, roof, snowCap, winA, winB);
    }
    colliders.push(makeBoxCollider("snow_town_facades", 0, -8.4, 38, 5.2, 0, 0, 7.2));

    // Warm streetlamp posts + snowdrifts along sidewalk z = -4.8m
    const lampPostM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5, metalness: 0.6 });
    for (const lx of [-6.5, 0.5, 7.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 10), lampPostM);
      pole.position.set(lx, 2.1, -4.8);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), winWarm);
      lantern.position.set(lx, 4.3, -4.8);
      root.add(pole, lantern);
      colliders.push(makeCylinderCollider(`snow_lamp_${lx}`, lx, -4.8, 0.22, 0, 4.4));
    }

    const pines: [number, number, number][] = [];
    for (let x = -54; x <= 54; x += 7) {
      pines.push([x, 0, -16 - (Math.abs(x) % 5)]);
      pines.push([x + 3, 0, 12 + (Math.abs(x * 3) % 6)]);
    }
    addInstancedForest(root, pines, "pine", night);
    root.add(
      buildBeveledCobblestoneStrip({ center: [0, 0.01, -0.5], width: 18, depth: 5.4, stoneSize: [0.34, 0.07, 0.22], palette: ["#7f8996", "#6c7684", "#929ca8", "#5f6875"], seed: 9140 }),
      buildMicroPebbleScatter({ xRange: [-14, 14], zRange: [-5.5, 6.5], count: 420, radiusM: 0.05, palette: ["#525964", "#6b7380", "#cbd5e1"], seed: 9141 })
    );
    addHorizonRing(root, "#9fb6cc", 150, 22);
    return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "vivid_day", safeAnchors };
  }

  // 10. AIRPORT RUNWAY & TERMINAL TARMAC (440x440m striped runway, control tower, parked airliner fuselage & service truck!)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(440, 440),
    new THREE.MeshStandardMaterial({ color: "#4d7448", roughness: 0.94 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.06;
  grass.receiveShadow = true;
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(320, 26), paintedPbrSurface("asphalt_road", [32, 6]));
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.receiveShadow = true;
  root.add(grass, tarmac);

  const wht = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.7 });
  for (let x = -110; x <= 110; x += 8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.45), wht);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.008, -4.2);
    root.add(dash);
  }
  // Control Tower + Tinted Glass Cab + Parked Airliner Fuselage on far tarmac!
  const conc = paintedPbrSurface("platform_concrete", [2, 4]);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#2c5d8f", roughness: 0.1, metalness: 0.35, clearcoat: 0.9 });
  const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 16, 12), conc);
  towerShaft.position.set(-16, 8, -18);
  const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 2.2, 2.8, 12), glass);
  towerCab.position.set(-16, 17.2, -18);
  const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.2, 0.5, 12), conc);
  towerRoof.position.set(-16, 18.8, -18);
  root.add(towerShaft, towerCab, towerRoof);

  // Sculpted commercial airliner fuselage + wings + tail parked cleanly at z = -8.5m!
  const jetBody = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 20, 22).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.32, metalness: 0.2 }));
  jetBody.position.set(4, 2.6, -9.2);
  jetBody.castShadow = true;
  const jetWing = new THREE.Mesh(bevelBox(4.2, 0.28, 18, 0.08), new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.4, metalness: 0.35 }));
  jetWing.position.set(3.2, 2.0, -9.2);
  const jetTail = new THREE.Mesh(bevelBox(3.4, 4.4, 0.32, 0.08), new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.38 }));
  jetTail.position.set(-4.8, 5.2, -9.2);
  root.add(jetBody, jetWing, jetTail);
  colliders.push(makeBoxCollider("parked_airliner", 4, -9.2, 20.5, 4.2, 0, 0, 7.2));

  // Showroom Airport Patrol Truck cruising on far apron lane
  const truckX = (((-25 + tSec * 5.2 + 70) % 140) + 140) % 140 - 70;
  const truck = buildStylizedCar({
    color: "#f5b82e",
    trimColor: "#1e293b",
    lightbar: true,
    plateText: "APRON 01",
    wheelSpin: (tSec * 5.2) / 0.35,
    frame,
  });
  truck.rotation.y = Math.PI / 2;
  truck.scale.setScalar(0.88);
  truck.position.set(truckX, 0, -4.2);
  root.add(truck, buildChainLinkFence({ length: 24, height: 2.2, pos: [0, 0, -1.6], barbedTop: true }));
  trafficBoxes.push(makeAABB3D("apron_service_car", truckX, 0.78, -4.2, 3.65, 1.58, 1.62, "vehicle"));
  addHorizonRing(root, "#6c84a0", 160, 16);
  return { group: root, colliders, trafficBoxes, floorY: 0, recommendedLighting: night ? "night_storm" : "vivid_day", safeAnchors };
}
