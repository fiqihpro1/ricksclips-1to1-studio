// Studio v7.9 Unbroken 360° Infinite World Builder (@RicksClips3000 Seamless Wide-Angle Sets!)
// Eliminates cut-off empty ground slabs forever, EVEN on soaring aerial crane booms (y = 0.2m .. 15m) & 360° orbits!
// - Continuous 440x440 m PBR ground + receding multi-lane asphalt road, granite curbs, crosswalks & tactile sidewalks
// - Multi-tier beveled urban buildings with lit/reflective window grids, striped awnings, rooftop water tanks/AC/antennas
//   & crisp painted diegetic shop signs ("KOPI 24H", "MARTABAK 99", "TOKO BESI", "BENGKEL")
// - Overhead utility poles + sagging catenary power cables (CatmullRomCurve3)
// - InstancedMesh dense urban trees, bushes & foliage + dappled shadow canopy for rich sunlit contrast
// - Animated background vehicles gliding continuously along distant lanes!
import * as THREE from "three";
import { buildStylizedCar as buildShowroomCar } from "../../../kit/sets/street";
import { bevelBox } from "../../../kit/world/clutter";
import { paintedPbrSurface } from "./WorldCraftKit";

const _cache = new Map<string, THREE.Texture | THREE.Material>();

function seeded(seed: number): () => number {
  let s = (Math.abs(seed) * 7919) % 2147483646 || 2027;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeWindowFacadeMat(key: string, baseHex: string, night: boolean, seed: number): THREE.MeshStandardMaterial {
  const cKey = `v79_fac_${key}_${baseHex}_${night ? "n" : "d"}`;
  const hit = _cache.get(cKey) as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;

  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.8 });
    fb.userData.sharedAsset = true;
    _cache.set(cKey, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const rand = seeded(seed);

  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);
  // Subtle stucco/concrete horizontal floor bands
  for (let y = 0; y < 512; y += 64) {
    g.fillStyle = "rgba(22,26,38,0.22)";
    g.fillRect(0, y, 512, 5);
    g.fillStyle = "rgba(255,248,236,0.12)";
    g.fillRect(0, y + 5, 512, 3);
  }
  // Crisp recessed window grid with mullions, blinds & warm/sky reflections
  const cols = 6;
  const rows = 8;
  const cw = 512 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw + 12;
      const y = r * rh + 12;
      const w = cw - 24;
      const h = rh - 22;
      // Frame recess shadow
      g.fillStyle = "#1c2230";
      g.fillRect(x - 3, y - 3, w + 6, h + 6);
      const lit = night ? rand() > 0.36 : rand() > 0.72;
      if (lit) {
        const wg = g.createLinearGradient(x, y, x, y + h);
        wg.addColorStop(0, "#ffe4a8");
        wg.addColorStop(1, "#f2a65a");
        g.fillStyle = wg;
      } else {
        const sg = g.createLinearGradient(x, y, x, y + h);
        sg.addColorStop(0, night ? "#182746" : "#3a5c88");
        sg.addColorStop(0.5, night ? "#121d36" : "#628bb8");
        sg.addColorStop(1, night ? "#0e162b" : "#2b4264");
        g.fillStyle = sg;
      }
      g.fillRect(x, y, w, h);
      // Diagonal glass specular reflection bar
      g.fillStyle = "rgba(255,255,255,0.16)";
      g.beginPath();
      g.moveTo(x + 4, y + h);
      g.lineTo(x + w * 0.45, y);
      g.lineTo(x + w * 0.65, y);
      g.lineTo(x + w * 0.2, y + h);
      g.closePath();
      g.fill();
      // Mullion + concrete sill
      g.fillStyle = "#262d3d";
      g.fillRect(x + w * 0.5 - 1.5, y, 3, h);
      g.fillStyle = "#9aa0ab";
      g.fillRect(x - 4, y + h + 1, w + 8, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.userData.sharedAsset = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    metalness: 0.08,
  });
  mat.userData.sharedAsset = true;
  _cache.set(cKey, mat);
  return mat;
}

function makeDiegeticShopSign(label: string, bgHex: string, fgHex: string): THREE.MeshBasicMaterial {
  const cKey = `v79_sign_${label}_${bgHex}`;
  const hit = _cache.get(cKey) as THREE.MeshBasicMaterial | undefined;
  if (hit) return hit;

  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: bgHex });
    fb.userData.sharedAsset = true;
    _cache.set(cKey, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fgHex;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 108);
  g.fillStyle = fgHex;
  g.font = "900 62px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  mat.userData.sharedAsset = true;
  _cache.set(cKey, mat);
  return mat;
}

function buildDetailedTrafficCar(
  spec: { id: string; color: string; livery?: "civilian" | "police_suv" | "taxi"; plate: string },
  night: boolean,
  wheelSpin: number,
  frame: number
): THREE.Group {
  // Studio v8.2 Upgrade: replaces cheap 2-box placeholder car with TRUE curved hollow-cockpit showroom vehicle!
  // Includes sculpted wheel arches, 5-spoke spinning LatheGeometry rims + brake calipers, side mirrors, chrome grille,
  // wipers, exhausts, license plate, dashboard + steering wheel, and taxi/police roof attachments!
  const car = buildShowroomCar({
    color: spec.color,
    trimColor: spec.livery === "police_suv" ? "#f8fafc" : "#eef2f7",
    livery: spec.livery ?? "civilian",
    isTaxi: spec.livery === "taxi",
    lightbar: spec.livery === "police_suv",
    bullbar: spec.livery === "police_suv",
    headlights: night,
    airFreshener: true,
    plateText: spec.plate,
    wheelSpin,
    frame,
  });
  // Orient vehicle lengthwise along +X road axis (buildShowroomCar faces +Z natively -> rotate +PI/2!)
  car.rotation.y = Math.PI / 2;
  car.scale.setScalar(0.88);
  return car;
}

export interface InfiniteWorldOptions {
  theme?: "city_avenue" | "suburban_town";
  night?: boolean;
  /** Current Remotion frame so background traffic & wind-swaying elements animate smoothly. */
  frame?: number;
  fps?: number;
  /** Optional street half-width (default 4.6 m -> 9.2 m wide 2-lane avenue). */
  roadHalfWidth?: number;
  /** Optional exclusion radius around [0, 0] for open hero work zone (manhole/plaza). */
  heroClearRadius?: number;
}

export const INFINITE_TRAFFIC_SPECS: {
  id: string;
  color: string;
  livery?: "civilian" | "police_suv" | "taxi";
  plate: string;
  z: number;
  speed: number;
  startX: number;
  dir: 1 | -1;
}[] = [
  { id: "traffic_car_red", color: "#d93829", livery: "civilian", plate: "B 3000 RC", z: -2.75, speed: 6.4, startX: -36, dir: 1 },
  { id: "traffic_car_amber", color: "#f5b82e", livery: "taxi", plate: "B 1945 TX", z: -2.75, speed: 6.4, startX: 12, dir: 1 },
  { id: "traffic_car_blue", color: "#1d4ed8", livery: "police_suv", plate: "POL 802", z: -2.75, speed: 6.4, startX: -82, dir: 1 },
];

/** Pure deterministic traffic coordinates so checks.ts can audit 3D AABB vehicle clearance across all frames! */
export function evalInfiniteTrafficPositions(frame: number, fps = 30) {
  const tSec = frame / Math.max(1, fps);
  const span = 140;
  return INFINITE_TRAFFIC_SPECS.map((cSpec) => {
    const rawX = (((cSpec.startX + cSpec.dir * tSec * cSpec.speed + span * 0.5) % span) + span) % span - span * 0.5;
    return { ...cSpec, x: rawX, y: 0.78, w: 3.7, h: 1.56, d: 1.62 };
  });
}

/**
 * Builds a complete, unbroken 360° infinite urban avenue stage (`440x440 m` terrain + receding road,
 * beveled shophouses, mid/far skyline towers, 360° outer hills, catenary power poles & wires,
 * InstancedMesh shade trees, dappled sun shadow caster, and moving background traffic).
 */
export function buildInfiniteWorldStage(opts: InfiniteWorldOptions = {}): THREE.Group {
  const root = new THREE.Group();
  root.name = "v79_infinite_world_360";
  const night = opts.night ?? false;
  const frame = opts.frame ?? 0;
  const fps = opts.fps ?? 30;
  const roadHalf = opts.roadHalfWidth ?? 4.6;
  const rand = seeded(409);

  // 1. Massive Continuous 440x440 m Ground Skirt (ZERO floating edge from ANY crane height!)
  const baseTerrain = new THREE.Mesh(
    new THREE.PlaneGeometry(440, 440),
    new THREE.MeshStandardMaterial({ color: night ? "#1b2638" : "#445a3d", roughness: 0.96 })
  );
  baseTerrain.rotation.x = -Math.PI / 2;
  baseTerrain.position.y = -0.06;
  baseTerrain.receiveShadow = true;
  root.add(baseTerrain);

  // 2. Infinite Multi-Lane Asphalt Avenue (320 m long along X axis + perpendicular cross avenue at x = ±36m!)
  const asphaltMat = paintedPbrSurface("asphalt_road", [32, 3]);
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(320, roadHalf * 2), asphaltMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.y = 0.0;
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  // Perpendicular cross avenues in distance so aerial cranes see a true city grid!
  for (const cx of [-42, 42]) {
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 220), paintedPbrSurface("asphalt_road", [2, 24]));
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(cx, -0.008, 0);
    crossRoad.receiveShadow = true;
    root.add(crossRoad);
  }

  // Crisp double yellow center divider + dashed lane lines + zebra crosswalks
  const yellowPaint = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.72 });
  const whitePaint = new THREE.MeshStandardMaterial({ color: "#e8ecf2", roughness: 0.76 });
  for (const dz of [-0.14, 0.14]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.11), yellowPaint);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, 0.005, dz);
    strip.receiveShadow = true;
    root.add(strip);
  }
  for (const zEdge of [-(roadHalf - 0.35), roadHalf - 0.35]) {
    const edgeLine = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.12), whitePaint);
    edgeLine.rotation.x = -Math.PI / 2;
    edgeLine.position.set(0, 0.005, zEdge);
    edgeLine.receiveShadow = true;
    root.add(edgeLine);
  }
  // Crosswalk stripes flanking hero zone (x = -12.5 & x = +12.5)
  for (const cwX of [-12.5, 12.5]) {
    for (let z = -(roadHalf - 0.7); z <= roadHalf - 0.7; z += 0.92) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.44), whitePaint);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cwX, 0.006, z);
      bar.receiveShadow = true;
      root.add(bar);
    }
  }

  // 3. Raised Textured Sidewalks + Beveled Granite Curbs + Yellow Tactile Guide Strips (Both Sides!)
  const paverMat = paintedPbrSurface("sidewalk_paver", [44, 2]);
  const curbMat = paintedPbrSurface("platform_concrete", [28, 1]);
  const tactileMat = new THREE.MeshStandardMaterial({ color: "#d49b1a", roughness: 0.78 });
  const swWidth = 4.4;
  for (const side of [-1, 1]) {
    const swZ = side * (roadHalf + swWidth * 0.5);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(260, 0.18, swWidth), paverMat);
    sw.position.set(0, 0.09, swZ);
    sw.receiveShadow = true;
    const curb = new THREE.Mesh(bevelBox(260, 0.2, 0.24, 0.03), curbMat);
    curb.position.set(0, 0.1, side * (roadHalf + 0.1));
    curb.receiveShadow = true;
    curb.castShadow = true;
    const tactile = new THREE.Mesh(new THREE.PlaneGeometry(180, 0.28), tactileMat);
    tactile.rotation.x = -Math.PI / 2;
    tactile.position.set(0, 0.185, side * (roadHalf + 1.15));
    tactile.receiveShadow = true;
    root.add(sw, curb, tactile);
  }

  // 4. Near Hero Shophouses & Urban Mid-Rise Row (Both Sides of Street — Detailed Facades, Awnings, Signs, Rooftops!)
  const facadeTones = ["#9c6e58", "#6d7d8e", "#a28d6e", "#7c584e", "#5b6d7c", "#8f7a68", "#6a796e"];
  const signCatalog: [string, string, string][] = [
    ["KOPI 24 JAM", "#1b365d", "#ffe082"],
    ["MARTABAK 99", "#8c1d18", "#fff3c4"],
    ["TOKO BESI", "#1d4d4f", "#f8fafc"],
    ["BENGKEL JAYA", "#2b2d42", "#ffb703"],
    ["WARUNG POJOK", "#5f370e", "#fef3c7"],
    ["APOTEK SEHAT", "#14532d", "#ecfdf5"],
  ];
  const awningPairs: [string, string][] = [
    ["#b91c1c", "#f5ebd6"],
    ["#0f766e", "#f5ebd6"],
    ["#b45309", "#fef3c7"],
    ["#1d4ed8", "#e2e8f0"],
  ];
  const darkTrim = new THREE.MeshStandardMaterial({ color: "#2b3242", roughness: 0.65, metalness: 0.35 });
  const roofMat = paintedPbrSurface("platform_concrete", [2, 2]);
  const waterTankMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.45, metalness: 0.2 });

  let bIdx = 0;
  for (const side of [-1, 1]) {
    const faceSign = -side; // +1 faces +Z, -1 faces -Z
    for (let x = -72; x <= 72; x += 9.8) {
      if (Math.abs(x - 42) < 5.5 || Math.abs(x + 42) < 5.5) continue; // Keep cross avenues open!
      const bw = 8.4 + (bIdx % 3) * 0.45;
      const bd = 7.4 + (bIdx % 2) * 1.4;
      const bh = 7.5 + ((bIdx * 3) % 5) * 2.8;
      const bz = side * (roadHalf + swWidth + bd * 0.5 + 0.15);
      const tone = facadeTones[bIdx % facadeTones.length];
      const facMat = makeWindowFacadeMat(`hero_${bIdx % 7}`, tone, night, 100 + bIdx * 17);

      const mainBox = new THREE.Mesh(bevelBox(bw, bh, bd, 0.1), facMat);
      mainBox.position.set(x, bh * 0.5, bz);
      mainBox.castShadow = true;
      mainBox.receiveShadow = true;
      root.add(mainBox);

      // Cornice parapet cap
      const cornice = new THREE.Mesh(bevelBox(bw + 0.35, 0.36, bd + 0.35, 0.05), roofMat);
      cornice.position.set(x, bh + 0.16, bz);
      cornice.castShadow = true;
      root.add(cornice);

      // Rooftop mechanical details (penthouse box + Indonesian orange rooftop water tank or vent)
      const pent = new THREE.Mesh(bevelBox(bw * 0.36, 1.8, bd * 0.34, 0.06), darkTrim);
      pent.position.set(x - bw * 0.18, bh + 1.0, bz);
      pent.castShadow = true;
      root.add(pent);
      if (bIdx % 2 === 0) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 1.35, 14), waterTankMat);
        tank.position.set(x + bw * 0.22, bh + 1.0, bz);
        tank.castShadow = true;
        root.add(tank);
      }

      // Ground-floor shop awning & crisp diegetic shop signboard facing the road!
      if (Math.abs(x) <= 44) {
        const [aCol1, aCol2] = awningPairs[bIdx % awningPairs.length];
        const frontZ = bz + faceSign * (bd * 0.5 + 0.55);
        const awn = new THREE.Mesh(
          bevelBox(bw * 0.82, 0.16, 1.25, 0.04),
          new THREE.MeshStandardMaterial({ color: aCol1, roughness: 0.78 })
        );
        awn.position.set(x, 3.05, frontZ);
        awn.rotation.x = faceSign * 0.24;
        awn.castShadow = true;
        const valance = new THREE.Mesh(
          bevelBox(bw * 0.82, 0.26, 0.08, 0.02),
          new THREE.MeshStandardMaterial({ color: aCol2, roughness: 0.8 })
        );
        valance.position.set(x, 2.82, frontZ + faceSign * 0.58);
        root.add(awn, valance);

        const [sTxt, sBg, sFg] = signCatalog[bIdx % signCatalog.length];
        const signBoard = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 0.62, 0.82, 0.12),
          [darkTrim, darkTrim, darkTrim, darkTrim, makeDiegeticShopSign(sTxt, sBg, sFg), makeDiegeticShopSign(sTxt, sBg, sFg)]
        );
        signBoard.position.set(x, 3.85, bz + faceSign * (bd * 0.5 + 0.08));
        root.add(signBoard);
      }
      bIdx++;
    }
  }

  // 5. Mid-Distance 360° City Skyline Towers (r = 38 .. 108 m — continuous skyline in EVERY direction!)
  const towerTones = ["#526074", "#445266", "#646d7a", "#5c5666", "#4b5e6e"];
  const beaconMat = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2 + (rand() - 0.5) * 0.06;
    const dist = 42 + (i % 4) * 18 + rand() * 12;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    if (Math.abs(tz) < 15.5) continue; // Keep road corridor completely clear to the horizon!
    const tw = 8 + rand() * 10;
    const td = 8 + rand() * 10;
    const th = 16 + (i % 5) * 9 + rand() * 12;
    const tMat = makeWindowFacadeMat(`sky_${i % 5}`, towerTones[i % towerTones.length], night, 500 + i * 13);
    const tower = new THREE.Mesh(bevelBox(tw, th, td, 0.16), tMat);
    tower.position.set(tx, th * 0.5, tz);
    tower.rotation.y = (i % 4) * (Math.PI * 0.5);
    root.add(tower);
    if (th > 30) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 5.2, 6), darkTrim);
      mast.position.set(tx, th + 2.6, tz);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), beaconMat);
      led.position.set(tx, th + 5.25, tz);
      root.add(mast, led);
    }
  }

  // 6. Far 360° Mountain & Hill Horizon Ring (r = 155 .. 210 m — low atmospheric silhouettes blending softly into FogExp2!)
  const hillMat = new THREE.MeshStandardMaterial({ color: night ? "#14203b" : "#6b859e", roughness: 0.96 });
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const dist = 160 + (i % 3) * 20;
    const h = 14 + (i % 4) * 8;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(30 + (i % 3) * 10, 14, 10), hillMat);
    hill.scale.set(2.5, h / 46, 1.35);
    hill.position.set(Math.cos(ang) * dist, h * 0.08, Math.sin(ang) * dist);
    root.add(hill);
  }

  // 7. Overhead Utility Poles & Sagging Catenary Power Lines receding along the entire avenue!
  const poleMat = paintedPbrSurface("cast_iron", [1, 3]);
  const wireMat = new THREE.MeshStandardMaterial({ color: "#1c2028", roughness: 0.85 });
  const poleXs = [-48, -32, -16, 0, 16, 32, 48];
  const poleZ = -(roadHalf + 0.55);
  for (const px of poleXs) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 7.6, 10), poleMat);
    pole.position.set(px, 3.8, poleZ);
    pole.castShadow = true;
    const crossArm = new THREE.Mesh(bevelBox(0.14, 0.14, 1.5, 0.02), poleMat);
    crossArm.position.set(px, 6.85, poleZ);
    // Streetlamp boom facing road
    const arm = new THREE.Mesh(bevelBox(0.09, 0.09, 1.75, 0.02), poleMat);
    arm.position.set(px, 5.75, poleZ + 0.85);
    const lampHead = new THREE.Mesh(bevelBox(0.32, 0.14, 0.48, 0.04), darkTrim);
    lampHead.position.set(px, 5.68, poleZ + 1.65);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.34),
      new THREE.MeshBasicMaterial({ color: night ? "#ffe4a0" : "#f8fafc", toneMapped: false })
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.set(px, 5.6, poleZ + 1.65);
    root.add(pole, crossArm, arm, lampHead, glow);
  }
  for (let i = 0; i < poleXs.length - 1; i++) {
    const x0 = poleXs[i];
    const x1 = poleXs[i + 1];
    for (const wzOff of [-0.58, 0.58]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, 6.82, poleZ + wzOff),
        new THREE.Vector3((x0 + x1) * 0.5, 6.18, poleZ + wzOff),
        new THREE.Vector3(x1, 6.82, poleZ + wzOff),
      ]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.018, 5, false), wireMat);
      root.add(wire);
    }
  }

  // 8. Dense Multi-Lobe Organic Urban Shade Trees with Forked Branches & Tree-Pit Grates (NO lollipop spheres!)
  const treeCoords: [number, number, number][] = [];
  for (const side of [-1, 1]) {
    for (let x = -54; x <= 54; x += 11.5) {
      if (Math.abs(x) < 4.5 && side > 0) continue; // Keep camera-side hero sightline crisp!
      if (Math.abs(x - 42) < 5 || Math.abs(x + 42) < 5) continue;
      treeCoords.push([x + (side > 0 ? 3.2 : -1.5), 0.18, side * (roadHalf + 0.95)]);
    }
  }
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.27, 2.75, 10);
  const branchGeo = new THREE.CylinderGeometry(0.06, 0.11, 1.35, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#4e3627", roughness: 0.92 });
  const leafGeo = new THREE.IcosahedronGeometry(1.18, 1);
  const leafMatA = new THREE.MeshStandardMaterial({ color: night ? "#1b3a2e" : "#2a693b", roughness: 0.88 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: night ? "#224636" : "#3b8347", roughness: 0.86 });
  const leafMatC = new THREE.MeshStandardMaterial({ color: night ? "#28503e" : "#4f9a53", roughness: 0.84 });
  const grateGeo = new THREE.BoxGeometry(1.28, 0.06, 1.28);
  const grateMat = paintedPbrSurface("cast_iron", [1, 1]);

  const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const instBranchL = new THREE.InstancedMesh(branchGeo, trunkMat, treeCoords.length);
  const instBranchR = new THREE.InstancedMesh(branchGeo, trunkMat, treeCoords.length);
  const instLeafA = new THREE.InstancedMesh(leafGeo, leafMatA, treeCoords.length);
  const instLeafB = new THREE.InstancedMesh(leafGeo, leafMatB, treeCoords.length);
  const instLeafC = new THREE.InstancedMesh(leafGeo, leafMatC, treeCoords.length);
  const instLeafD = new THREE.InstancedMesh(leafGeo, leafMatA, treeCoords.length);
  const instGrates = new THREE.InstancedMesh(grateGeo, grateMat, treeCoords.length);
  for (const m of [instTrunks, instBranchL, instBranchR, instLeafA, instLeafB, instLeafC, instLeafD]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, ty, tz], idx) => {
    const s = 0.88 + (idx % 3) * 0.16;
    const ry = idx * 1.15;
    dummy.position.set(tx, ty + 1.35 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    instTrunks.setMatrixAt(idx, dummy.matrix);

    // Forked organic Y-branches supporting asymmetric foliage clusters
    dummy.position.set(tx - 0.34 * s, ty + 2.45 * s, tz + 0.12 * s);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0.22, ry, 0.52);
    dummy.updateMatrix();
    instBranchL.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx + 0.36 * s, ty + 2.52 * s, tz - 0.16 * s);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(-0.2, ry, -0.48);
    dummy.updateMatrix();
    instBranchR.setMatrixAt(idx, dummy.matrix);

    // 4-cluster layered organic canopy (replaces single lollipop ball!)
    dummy.position.set(tx, ty + 3.25 * s, tz);
    dummy.scale.set(s * 1.18, s * 0.88, s * 1.08);
    dummy.rotation.set(0.2, ry, 0.1);
    dummy.updateMatrix();
    instLeafA.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx + 0.72 * s, ty + 3.55 * s, tz - 0.32 * s);
    dummy.scale.set(s * 0.86, s * 0.78, s * 0.88);
    dummy.rotation.set(-0.15, ry + 0.9, 0.25);
    dummy.updateMatrix();
    instLeafB.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx - 0.68 * s, ty + 3.45 * s, tz + 0.34 * s);
    dummy.scale.set(s * 0.82, s * 0.74, s * 0.82);
    dummy.rotation.set(0.18, ry + 2.1, -0.2);
    dummy.updateMatrix();
    instLeafC.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx + 0.12 * s, ty + 4.18 * s, tz + 0.1 * s);
    dummy.scale.set(s * 0.72, s * 0.64, s * 0.72);
    dummy.rotation.set(0.1, ry + 1.4, 0.15);
    dummy.updateMatrix();
    instLeafD.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, ty + 0.01, tz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    instGrates.setMatrixAt(idx, dummy.matrix);
  });
  root.add(instTrunks, instBranchL, instBranchR, instLeafA, instLeafB, instLeafC, instLeafD, instGrates);

  // 9. Animated Showroom-Detail Background Traffic cruising smoothly with spinning 5-spoke wheels!
  const tSec = frame / Math.max(1, fps);
  for (const cSpec of evalInfiniteTrafficPositions(frame, fps)) {
    const wheelSpin = (cSpec.dir * tSec * cSpec.speed) / 0.35;
    const car = buildDetailedTrafficCar(cSpec, night, wheelSpin, frame);
    car.position.set(cSpec.x, 0, cSpec.z);
    if (cSpec.dir < 0) car.rotation.y = -Math.PI / 2;
    root.add(car);
  }

  return root;
}
