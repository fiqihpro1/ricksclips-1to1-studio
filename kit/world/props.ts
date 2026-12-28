import * as THREE from "three";
import { clearcoatPaint, getStudioMaterial, neonGlow } from "../assets/materials";
import { cloneGameModel } from "../sets/glb";
import { buildStylizedCar, buildTrafficSignal } from "../sets/street";
import { buildDroneTaxiStop, buildSmartKiosk, buildStylizedTree } from "./architecture";
import { bevelBox, buildCatenaryCable, buildStreetSign, buildUtilityPole } from "./clutter";
import { buildInstancedAvenueMicroDetails, buildInstancedHorizonSkyline } from "./instanced";
import { WORLD_TRAFFIC_POLES } from "./zones";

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

/** Staggered-Y 200m x 200m crossroads: earth (-0.14), asphalt (0.00), quadrant blocks (+0.12), lane studs/crosswalks (+0.015). */
export function buildDetailedCrossroads(
  halfSize = 100,
  roadHalfW = 6.5,
  night = false,
  lite = false
): THREE.Group {
  const g = new THREE.Group();
  g.name = "world_road_network";

  const earthM = getStudioMaterial("world_earth_v6", {
    texPrefix: "concrete_wall_001",
    color: "#475569",
    repeat: [24, 24],
    roughness: 0.95,
  });
  const earth = new THREE.Mesh(new THREE.BoxGeometry(halfSize * 2.5, 0.2, halfSize * 2.5), earthM);
  earth.position.set(0, -0.24, 0);
  earth.receiveShadow = true;
  g.add(earth);

  const roadM = getStudioMaterial(`world_asphalt_v6_${night ? "n" : "d"}`, {
    texPrefix: "asphalt_02",
    color: night ? "#7A8699" : "#B0BAC8",
    repeat: [56, 56],
    roughness: night ? 0.5 : 0.92,
    clearcoat: night ? 0.7 : 0.08,
    clearcoatRoughness: night ? 0.14 : 0.4,
    normalScale: 1.35,
  });
  const roadBase = new THREE.Mesh(new THREE.BoxGeometry(halfSize * 2, 0.14, halfSize * 2), roadM);
  roadBase.position.set(0, -0.07, 0);
  roadBase.receiveShadow = true;
  g.add(roadBase);

  // Four quadrant superblocks (|x|, |z| from 6.5 to 87.0 => width 80.5, center +-46.75; top = +0.12)
  const nwMat = getStudioMaterial("quad_nw_pave_v6", {
    texPrefix: "PavingStones153",
    color: "#E2E8F0",
    repeat: [32, 32],
    roughness: 0.95,
    normalScale: 1.15,
  });
  const neMat = getStudioMaterial("quad_ne_marble_v6", {
    texPrefix: "Marble012",
    color: "#F3EFE8",
    repeat: [24, 24],
    roughness: 0.65,
    normalScale: 0.85,
  });
  const swMat = getStudioMaterial("quad_sw_grass_v6", {
    texPrefix: "Grass005",
    color: "#BDD9AE",
    repeat: [36, 36],
    roughness: 1.0,
    normalScale: 1.35,
  });
  const seMat = getStudioMaterial("quad_se_tiles_v6", {
    texPrefix: "Tiles141",
    color: "#8EA4BC",
    repeat: [32, 32],
    roughness: 0.7,
    metalness: 0.35,
    normalScale: 1.15,
  });

  const curbMat = getStudioMaterial("world_curb_granite", {
    texPrefix: "concrete_wall_001",
    color: "#CBD5E1",
    repeat: [28, 1],
    roughness: 0.85,
    normalScale: 1.0,
  });
  const quadDefs: [string, number, number, THREE.Material][] = [
    ["quad_nw_downtown", -46.75, -46.75, nwMat],
    ["quad_ne_civic", 46.75, -46.75, neMat],
    ["quad_sw_park", -46.75, 46.75, swMat],
    ["quad_se_scifi", 46.75, 46.75, seMat],
  ];

  for (const [name, cx, cz, mat] of quadDefs) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(80.5, 0.24, 80.5), mat);
    slab.name = name;
    slab.position.set(cx, 0.0, cz);
    slab.receiveShadow = true;
    g.add(slab);

    // Beveled concrete/granite perimeter curb rim around each superblock
    const curb = new THREE.Mesh(bevelBox(80.7, 0.26, 80.7, 0.04, 2), curbMat);
    curb.position.set(cx, -0.02, cz);
    curb.receiveShadow = true;
    g.add(curb);
  }

  // Lane markings, dashed lines, stop bars, zebra crosswalks & glowing road studs
  const yellowM = getStudioMaterial("lane_yellow_v6", { color: "#F5B82E", roughness: 0.45 });
  const whiteM = getStudioMaterial("lane_white_v6", { color: "#F8FAFC", roughness: 0.5 });
  const studM = neonGlow("#38BDF8", night ? 2.4 : 0.4);

  for (let z = -85; z <= 85; z += 5.0) {
    if (Math.abs(z) < roadHalfW + 3.8) continue;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 2.5), yellowM);
    dash.position.set(0, 0.012, z);
    g.add(dash);
    if (!lite && Math.abs(z) % 10 === 0) {
      const studL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.22), studM);
      studL.position.set(-3.2, 0.015, z);
      const studR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.22), studM);
      studR.position.set(3.2, 0.015, z);
      g.add(studL, studR);
    }
  }
  for (let x = -85; x <= 85; x += 5.0) {
    if (Math.abs(x) < roadHalfW + 3.8) continue;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.02, 0.18), yellowM);
    dash.position.set(x, 0.012, 0);
    g.add(dash);
  }

  for (const sign of [-1, 1]) {
    const stopBarNS = new THREE.Mesh(new THREE.BoxGeometry(roadHalfW * 1.75, 0.02, 0.45), whiteM);
    stopBarNS.position.set(0, 0.014, sign * (roadHalfW + 3.5));
    const stopBarEW = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, roadHalfW * 1.75), whiteM);
    stopBarEW.position.set(sign * (roadHalfW + 3.5), 0.014, 0);
    g.add(stopBarNS, stopBarEW);

    for (let i = -4; i <= 4; i++) {
      const barNS = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 2.3), whiteM);
      barNS.position.set(i * 1.15, 0.014, sign * (roadHalfW + 1.85));
      const barEW = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.02, 0.56), whiteM);
      barEW.position.set(sign * (roadHalfW + 1.85), 0.014, i * 1.15);
      g.add(barNS, barEW);
    }
  }

  for (const pole of WORLD_TRAFFIC_POLES) {
    const tl = buildTrafficSignal(Boolean(pole.isRed), { side: pole.side, armLength: 2.35 });
    tl.position.set(pole.x, 0.12, pole.z);
    tl.rotation.y = pole.rotY;
    g.add(tl);
  }

  if (!lite) {
    tryAddModel(g, "water_manhole_cover", 0.04, [-2.4, 0.015, 13.5], 0, { maxDim: 0.9, castShadow: false });
    tryAddModel(g, "water_manhole_cover", 0.04, [13.5, 0.015, -2.4], 0.4, { maxDim: 0.9, castShadow: false });
  }

  return markShared(g);
}

/** Sidewalk micro-detail band (strictly |x|,|z| in 7.5..8.8 — clear of roads <=6.5 and buildings >=10). */
export function buildSidewalkFurnitureBand(night = false, lite = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "world_sidewalk_furniture";

  const bollardM = getStudioMaterial("bollard_steel", {
    texPrefix: "Metal049A",
    color: "#475569",
    metalness: 0.75,
    roughness: 0.3,
  });
  const bollardGlow = neonGlow("#00E5FF", night ? 2.5 : 0.8);

  for (const pos of [
    [-7.8, -14], [-7.8, -28], [-7.8, -42], [-7.8, 16], [-7.8, 32], [-7.8, 48],
    [7.8, -14], [7.8, -28], [7.8, -42], [7.8, 16], [7.8, 32], [7.8, 48],
    [-16, -7.8], [-32, -7.8], [16, -7.8], [32, -7.8],
    [-16, 7.8], [-32, 7.8], [16, 7.8], [32, 7.8],
  ] as [number, number][]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 10), bollardM);
    b.position.set(pos[0], 0.54, pos[1]);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), bollardGlow);
    cap.position.set(pos[0], 0.94, pos[1]);
    g.add(b, cap);
  }

  // Boulevard eco & cyber trees along main avenue sidewalks (non-blocking sightlines)
  for (const [x, z, variant, h, seed] of [
    [-8.6, -21, "cyber", 5.2, 1],
    [-8.6, -37, "blossom", 4.9, 2],
    [8.6, -21, "eco", 5.3, 3],
    [8.6, -37, "eco", 5.1, 4],
    [-8.6, 23, "eco", 5.4, 5],
    [-8.6, 40, "blossom", 5.0, 6],
    [8.6, 23, "cyber", 5.2, 7],
    [8.6, 40, "cyber", 5.4, 8],
  ] as [number, number, "eco" | "cyber" | "blossom", number, number][]) {
    const tr = buildStylizedTree(h, variant, seed);
    tr.position.set(x, 0.12, z);
    g.add(tr);
  }

  // Futuristic Drone-Taxi Stops & Smart Kiosks
  const stopNW = buildDroneTaxiStop("DOWNTOWN N1", night);
  stopNW.position.set(-8.6, 0.12, -31);
  stopNW.rotation.y = Math.PI * 0.5;
  g.add(stopNW);

  const stopSE = buildDroneTaxiStop("TECH CAMPUS S1", night);
  stopSE.position.set(8.6, 0.12, 31);
  stopSE.rotation.y = -Math.PI * 0.5;
  g.add(stopSE);

  const kioskNE = buildSmartKiosk("CIVIC PASS", "#F59E0B", night);
  kioskNE.position.set(8.2, 0.12, -16);
  kioskNE.rotation.y = -Math.PI * 0.5;
  g.add(kioskNE);

  const kioskSW = buildSmartKiosk("ECO MAP", "#10B981", night);
  kioskSW.position.set(-8.2, 0.12, 18);
  kioskSW.rotation.y = Math.PI * 0.5;
  g.add(kioskSW);

  if (!lite) {
    for (const [lx, lz, ry] of [
      [-8.0, -24, Math.PI * 0.5],
      [8.0, -24, -Math.PI * 0.5],
      [-8.0, 24, Math.PI * 0.5],
      [8.0, 24, -Math.PI * 0.5],
      [-24, -8.0, 0],
      [24, -8.0, 0],
      [-24, 8.0, Math.PI],
      [24, 8.0, Math.PI],
    ] as [number, number, number][]) {
      tryAddModel(g, "street_lamp_02", 4.7, [lx, 0.12, lz], ry, { castShadow: false });
    }

    tryAddModel(g, "fire_hydrant", 0.78, [-7.9, 0.12, -11.5], 0, { castShadow: false });
    tryAddModel(g, "fire_hydrant", 0.78, [7.9, 0.12, 11.5], Math.PI, { castShadow: false });
    tryAddModel(g, "metal_trash_can", 0.92, [-8.1, 0.12, -18.0], 0, { castShadow: false });
    tryAddModel(g, "trashbag", 0.55, [-8.2, 0.12, -17.3], 0.4, { maxDim: 0.55, castShadow: false });
    tryAddModel(g, "power_box_01", 1.25, [8.3, 0.12, -11.5], -Math.PI * 0.5, { castShadow: false });
    tryAddModel(g, "power_box_01", 1.25, [-8.3, 0.12, 11.5], Math.PI * 0.5, { castShadow: false });
    tryAddModel(g, "cardboard_box_01", 0.5, [8.3, 0.12, -12.4], 0.3, { maxDim: 0.52, castShadow: false });
    tryAddModel(g, "traffic_cone", 0.72, [-7.6, 0.12, -13.2], 0, { maxDim: 0.72, castShadow: false });
    tryAddModel(g, "traffic_cone", 0.72, [7.6, 0.12, 13.2], 0.5, { maxDim: 0.72, castShadow: false });
    tryAddModel(g, "planter_box_01", 0.75, [-8.3, 0.12, -46], 0, { castShadow: false });
    tryAddModel(g, "fern_02", 0.52, [-8.3, 0.72, -46], 0.3, { castShadow: false });
    tryAddModel(g, "planter_box_01", 0.75, [8.3, 0.12, -46], 0, { castShadow: false });
    tryAddModel(g, "fern_02", 0.52, [8.3, 0.72, -46], 1.1, { castShadow: false });

    // Utility poles + overhead power cables along North-South main avenue
    for (const [ux, uz, ry] of [
      [-8.4, -44, Math.PI * 0.5],
      [-8.4, -18, Math.PI * 0.5],
      [-8.4, 20, Math.PI * 0.5],
      [8.4, -44, -Math.PI * 0.5],
      [8.4, -18, -Math.PI * 0.5],
      [8.4, 20, -Math.PI * 0.5],
    ] as [number, number, number][]) {
      const pole = buildUtilityPole(6.2, night);
      pole.position.set(ux, 0.12, uz);
      pole.rotation.y = ry;
      g.add(pole);
    }
    for (const wx of [-8.4, 8.4]) {
      g.add(buildCatenaryCable([wx, 5.75, -44], [wx, 5.75, -18], 0.6, 0.02));
      g.add(buildCatenaryCable([wx, 5.75, -18], [wx, 5.75, 20], 0.68, 0.02));
    }
    tryAddModel(g, "security_camera_01", 0.38, [-8.35, 4.4, -18], 0.4, { maxDim: 0.4, castShadow: false });
    tryAddModel(g, "security_camera_01", 0.38, [8.35, 4.4, 20], -2.6, { maxDim: 0.4, castShadow: false });

    // Intersection street signs on sidewalk corners
    for (const [lbl, bg, fg, shape, sx, sz, ry] of [
      ["STOP", "#DC2626", "#FFFFFF", "oct", -8.2, -10.8, 0],
      ["40", "#FFFFFF", "#DC2626", "circle", 8.2, -10.8, Math.PI],
      ["ONE WAY", "#0F172A", "#FFFFFF", "rect", -8.2, 10.8, Math.PI],
      ["METRO", "#0284C7", "#FFFFFF", "rect", 8.2, 10.8, 0],
    ] as [string, string, string, "oct" | "circle" | "rect", number, number, number][]) {
      const sign = buildStreetSign(lbl, bg, fg, shape, 2.55);
      sign.position.set(sx, 0.12, sz);
      sign.rotation.y = ry;
      g.add(sign);
    }

    g.add(buildInstancedAvenueMicroDetails(night));

    // Roadside parked/cruising showcase vehicles on clear road lanes (|x|=3.6, clear of crosswalks |z|>=16)
    const f1 = tryAddModel(g, "ferrari", 1.28, [-3.4, 0.02, -24], 0);
    if (!f1) {
      const c = buildStylizedCar({ color: "#EF4444", trimColor: "#FACC15" });
      c.position.set(-3.4, 0.02, -24);
      g.add(c);
    }
    const c2 = tryAddModel(g, "car_concept", 1.38, [3.4, 0.02, 24], Math.PI, { maxDim: 4.5 });
    if (!c2) {
      const c = buildStylizedCar({ color: "#00E5FF", trimColor: "#1E293B" });
      c.position.set(3.4, 0.02, 24);
      c.rotation.y = Math.PI;
      g.add(c);
    }
    tryAddModel(g, "milk_truck", 2.1, [24, 0.02, -3.4], -Math.PI * 0.5, { maxDim: 4.6 });
    tryAddModel(g, "car_babylon", 1.35, [-26, 0.02, 3.4], Math.PI * 0.5, { maxDim: 4.2 });
  }

  return markShared(g);
}

/** 2 concentric rings (r = 114..188 m) of tiered futuristic megastructures and horizon beacons. */
export function buildMegaHorizonSkyline(night = false): THREE.Group {
  return buildInstancedHorizonSkyline(night);
}
