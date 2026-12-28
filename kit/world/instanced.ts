import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { getStudioMaterial, neonGlow } from "../assets/materials";
import { WORLD_BUILDINGS, type WorldBuildingDef } from "./zones";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
    const m = c as THREE.Mesh;
    if (m.isMesh) {
      if (m.geometry) m.geometry.userData.sharedAsset = true;
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (mat) mat.userData.sharedAsset = true;
      }
    }
  });
  return obj;
}

function finalizeInstanced<T extends THREE.InstancedMesh>(
  mesh: T,
  usedCount: number,
  hasInstanceColor = false
): T | null {
  if (usedCount <= 0) {
    mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m.userData?.sharedAsset) m.dispose();
    }
    return null;
  }
  mesh.count = usedCount;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.needsUpdate = true;
  if (hasInstanceColor && mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

/**
 * High-performance InstancedMesh architectural relief for Neo-Metro skyscrapers:
 * - Reflective dark window panes + subset of glowing office windows (excluding billboard zones)
 * - Protruding horizontal floor/mullion ledges around tier1 & tier2
 * - Rooftop mechanical penthouses, tanks, radio antennas, crossbars & aviation beacons
 */
export function buildInstancedBuildingDetails(buildings: WorldBuildingDef[], night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "instanced_building_details";

  const towers = buildings.filter(
    (b) =>
      b.style === "tower_glass" ||
      b.style === "tower_solar" ||
      b.style === "tower_onyx" ||
      b.style === "brutalist" ||
      b.style === "scifi_lab"
  );
  if (towers.length === 0) return markShared(g);

  interface MtxRec {
    pos: [number, number, number];
    rotY: number;
    scale: [number, number, number];
    col?: THREE.Color;
  }

  const darkPanes: MtxRec[] = [];
  const litPanes: MtxRec[] = [];
  const ledges: MtxRec[] = [];
  const mechBoxes: MtxRec[] = [];
  const mechTanks: MtxRec[] = [];
  const antennas: MtxRec[] = [];
  const crossbars: MtxRec[] = [];
  const beacons: MtxRec[] = [];

  const litPalette = [
    new THREE.Color("#FFE094"),
    new THREE.Color("#88E8FF"),
    new THREE.Color("#DCEEFF"),
    new THREE.Color("#B8F2E6"),
  ];
  const rand = mulberry32(4109);

  for (let bi = 0; bi < towers.length; bi++) {
    const b = towers[bi];
    const yaw = b.yaw ?? 0;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
      b.cx + lx * cosY + lz * sinY,
      0.12 + ly,
      b.cz - lx * sinY + lz * cosY,
    ];

    const podH = Math.min(4.8, b.h * 0.24);
    const remH = Math.max(3, b.h - podH - 2.2);
    const t1H = remH * 0.62;
    const t2H = remH * 0.38;
    const roofY = podH + t1H + t2H;

    const billMountY = b.billboard
      ? Math.min(roofY - 1.5, Math.max(podH + 3.5, b.h * 0.42))
      : -999;

    const addTierWindows = (w: number, d: number, yStart: number, tierH: number, isTier1: boolean) => {
      const floorStep = 2.95;
      const rows = Math.max(1, Math.floor((tierH - 1.1) / floorStep));
      const yFirst = yStart + (tierH - (rows - 1) * floorStep) * 0.5;

      for (let r = 0; r < rows; r++) {
        const y = yFirst + r * floorStep;
        if (r > 0) {
          ledges.push({
            pos: toWorld(0, y - floorStep * 0.5, 0),
            rotY: yaw,
            scale: [w * 1.03, 1, d * 1.03],
          });
        }

        const faces: {
          faceKey: "s" | "n" | "e" | "w";
          span: number;
          depth: number;
          faceRot: number;
        }[] = [
          { faceKey: "s", span: w, depth: d, faceRot: 0 },
          { faceKey: "n", span: w, depth: d, faceRot: Math.PI },
          { faceKey: "e", span: d, depth: w, faceRot: Math.PI * 0.5 },
          { faceKey: "w", span: d, depth: w, faceRot: -Math.PI * 0.5 },
        ];

        for (const f of faces) {
          if (isTier1 && b.billboard && b.billboard.face === f.faceKey && Math.abs(y - billMountY) < 2.3) {
            continue;
          }
          const cols = Math.max(2, Math.floor((f.span - 1.6) / 2.25));
          const pitch = Math.min(2.35, (f.span - 1.6) / Math.max(1, cols));
          const xStart = -((cols - 1) * pitch) * 0.5;

          for (let c = 0; c < cols; c++) {
            const u = xStart + c * pitch;
            const outDist = f.depth * 0.5 + 0.04;
            let lx = 0;
            let lz = 0;
            if (f.faceKey === "s") {
              lx = u;
              lz = outDist;
            } else if (f.faceKey === "n") {
              lx = -u;
              lz = -outDist;
            } else if (f.faceKey === "e") {
              lx = outDist;
              lz = -u;
            } else {
              lx = -outDist;
              lz = u;
            }

            const isLit = rand() < (night ? 0.34 : 0.22);
            const rec: MtxRec = {
              pos: toWorld(lx, y, lz),
              rotY: yaw + f.faceRot,
              scale: [1, 1, 1],
            };
            if (isLit) {
              rec.col = litPalette[Math.floor(rand() * litPalette.length)];
              litPanes.push(rec);
            } else {
              darkPanes.push(rec);
            }
          }
        }
      }
    };

    addTierWindows(b.w * 0.92, b.d * 0.92, podH, t1H, true);
    addTierWindows(b.w * 0.78, b.d * 0.78, podH + t1H, t2H, false);

    // Rooftop mechanical penthouse & cooling tanks at corners clear of dome/helipad center
    const deckY = roofY + 1.1;
    const mw = Math.min(2.8, b.w * 0.22);
    const md = Math.min(2.4, b.d * 0.22);
    const mh = 1.15 + (bi % 3) * 0.35;
    mechBoxes.push({
      pos: toWorld(b.w * 0.2, deckY + mh * 0.5, -b.d * 0.2),
      rotY: yaw,
      scale: [mw, mh, md],
    });
    mechTanks.push({
      pos: toWorld(-b.w * 0.22, deckY + 0.55, -b.d * 0.2),
      rotY: yaw,
      scale: [0.95, 1.1, 0.95],
    });

    // Rooftop radio antennas + dipole crossbars + glowing beacons (on all non-dome or outer corners)
    const antCount = b.rooftop === "helipad" ? 2 : b.rooftop === "dome" ? 1 : 2;
    for (let ai = 0; ai < antCount; ai++) {
      const ax = ai === 0 ? -b.w * 0.24 : b.w * 0.24;
      const az = b.rooftop === "dome" ? -b.d * 0.26 : ai === 0 ? b.d * 0.22 : -b.d * 0.24;
      const antH = 3.6 + ((bi + ai) % 4) * 1.1;
      antennas.push({
        pos: toWorld(ax, deckY + antH * 0.5, az),
        rotY: yaw,
        scale: [1, antH, 1],
      });
      crossbars.push({
        pos: toWorld(ax, deckY + antH * 0.72, az),
        rotY: yaw + (ai % 2) * 0.7,
        scale: [1.15, 1, 1],
      });
      beacons.push({
        pos: toWorld(ax, deckY + antH + 0.1, az),
        rotY: 0,
        scale: [1, 1, 1],
      });
    }
  }

  const dummy = new THREE.Object3D();
  const buildBatch = (
    name: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    recs: MtxRec[],
    castShadow = false
  ) => {
    if (recs.length === 0) {
      geo.dispose();
      return;
    }
    const inst = new THREE.InstancedMesh(geo, mat, recs.length);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    let hasCol = false;
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i];
      dummy.position.set(r.pos[0], r.pos[1], r.pos[2]);
      dummy.rotation.set(0, r.rotY, 0);
      dummy.scale.set(r.scale[0], r.scale[1], r.scale[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      if (r.col) {
        inst.setColorAt(i, r.col);
        hasCol = true;
      }
    }
    const ok = finalizeInstanced(inst, recs.length, hasCol);
    if (ok) g.add(ok);
  };

  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: night ? "#0B172A" : "#15324E",
    roughness: 0.08,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const litPaneMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: night ? 2.1 : 0.28,
    roughness: 0.18,
    metalness: 0.25,
  });
  const ledgeMat = getStudioMaterial("inst_bldg_ledge", {
    texPrefix: "Metal049A",
    color: "#334155",
    roughness: 0.36,
    metalness: 0.78,
  });
  const mechMat = getStudioMaterial("inst_bldg_mech", {
    texPrefix: "Metal064",
    color: "#64748B",
    roughness: 0.5,
    metalness: 0.55,
  });
  const antMat = getStudioMaterial("inst_bldg_ant", {
    texPrefix: "Metal049A",
    color: "#475569",
    roughness: 0.3,
    metalness: 0.85,
  });
  const beaconMat = neonGlow("#FF3B5C", night ? 2.8 : 1.4);

  buildBatch("inst_dark_windows", new THREE.BoxGeometry(1.15, 1.55, 0.08), darkGlassMat, darkPanes);
  buildBatch("inst_lit_windows", new THREE.BoxGeometry(1.15, 1.55, 0.09), litPaneMat, litPanes);
  buildBatch("inst_floor_ledges", new THREE.BoxGeometry(1, 0.16, 1), ledgeMat, ledges);
  buildBatch("inst_roof_penthouses", new THREE.BoxGeometry(1, 1, 1), mechMat, mechBoxes, true);
  buildBatch("inst_roof_tanks", new THREE.CylinderGeometry(0.46, 0.48, 1, 10), mechMat, mechTanks);
  buildBatch("inst_roof_antennas", new THREE.CylinderGeometry(0.035, 0.09, 1, 8), antMat, antennas);
  buildBatch("inst_roof_crossbars", new THREE.BoxGeometry(1, 0.055, 0.055), antMat, crossbars);
  buildBatch("inst_roof_beacons", new THREE.SphereGeometry(0.14, 8, 8), beaconMat, beacons);

  return markShared(g);
}

/**
 * Rich multi-tiered InstancedMesh distant skyline (48 varied towers across 2 horizon rings:
 * lower & setback upper shafts, window bands, accent fins, antennas & glowing aviation beacons).
 */
export function buildInstancedHorizonSkyline(night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "world_mega_horizon_instanced";

  const count = 48;
  const rand = mulberry32(9901);

  const shaftMat = getStudioMaterial(`mega_shaft_${night ? "n" : "d"}`, {
    texPrefix: "Facade024A",
    color: "#ffffff",
    repeat: [3, 8],
    roughness: 0.72,
    metalness: 0.35,
    emissive: night ? "#1E3A5F" : undefined,
    emissiveIntensity: night ? 0.45 : 0,
  });
  const winBandMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: night ? 1.9 : 0.22,
    roughness: 0.22,
    metalness: 0.5,
  });
  const finMat = getStudioMaterial("mega_horizon_fin", {
    texPrefix: "Metal049A",
    color: "#334155",
    roughness: 0.38,
    metalness: 0.78,
  });
  const beaconMat = neonGlow("#FF4066", night ? 2.8 : 1.35);

  const shaftsGeo = new THREE.BoxGeometry(1, 1, 1);
  const bandsGeo = new THREE.BoxGeometry(1, 0.48, 1);
  const finsGeo = new THREE.BoxGeometry(0.32, 1, 1);
  const antGeo = new THREE.CylinderGeometry(0.08, 0.28, 1, 7);
  const crossGeo = new THREE.BoxGeometry(1, 0.14, 0.14);
  const beaconGeo = new THREE.SphereGeometry(0.28, 8, 8);

  const maxShafts = count * 2; // lower + setback upper
  const maxBands = count * 6;
  const maxFins = count * 2;
  const maxAnts = count * 2;

  const shaftInst = new THREE.InstancedMesh(shaftsGeo, shaftMat, maxShafts);
  const bandInst = new THREE.InstancedMesh(bandsGeo, winBandMat, maxBands);
  const finInst = new THREE.InstancedMesh(finsGeo, finMat, maxFins);
  const antInst = new THREE.InstancedMesh(antGeo, finMat, maxAnts);
  const crossInst = new THREE.InstancedMesh(crossGeo, finMat, maxAnts);
  const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconMat, maxAnts);

  const shaftColors = [
    new THREE.Color("#4C5F7A"),
    new THREE.Color("#5E708A"),
    new THREE.Color("#3D4F68"),
    new THREE.Color("#697A92"),
    new THREE.Color("#4A637D"),
  ];
  const bandColors = [
    new THREE.Color("#38BDF8"),
    new THREE.Color("#FCD34D"),
    new THREE.Color("#93C5FD"),
    new THREE.Color("#67E8F9"),
  ];

  const dummy = new THREE.Object3D();
  let sIdx = 0;
  let bIdx = 0;
  let fIdx = 0;
  let aIdx = 0;

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.04;
    const rad = i % 2 === 0 ? 116 + rand() * 22 : 152 + rand() * 34;
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const w = 9.5 + rand() * 11;
    const d = 9.0 + rand() * 10;
    const h = 28 + rand() * 54;
    const yaw = -a + (rand() - 0.5) * 0.3;
    const cY = Math.cos(yaw);
    const sY = Math.sin(yaw);
    const col = shaftColors[i % shaftColors.length];

    // Lower main shaft
    dummy.position.set(cx, h * 0.5 - 0.15, cz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    shaftInst.setMatrixAt(sIdx, dummy.matrix);
    shaftInst.setColorAt(sIdx, col);
    sIdx++;

    // Setback upper tier on 75% of towers for varied city silhouette
    let topH = h;
    if (i % 4 !== 1) {
      const uh = 8 + rand() * 18;
      const uw = w * 0.64;
      const ud = d * 0.64;
      dummy.position.set(cx, h + uh * 0.5 - 0.15, cz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(uw, uh, ud);
      dummy.updateMatrix();
      shaftInst.setMatrixAt(sIdx, dummy.matrix);
      shaftInst.setColorAt(sIdx, col.clone().offsetHSL(0, 0, 0.06));
      sIdx++;
      topH = h + uh;
    }

    // Multiple glowing / reflective horizontal window bands up the tower
    const numBands = 3 + (i % 3);
    const bandCol = bandColors[i % bandColors.length];
    for (let k = 0; k < numBands && bIdx < maxBands; k++) {
      const by = h * (0.28 + (k / numBands) * 0.64);
      dummy.position.set(cx, by, cz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(w * 1.025, 1, d * 1.025);
      dummy.updateMatrix();
      bandInst.setMatrixAt(bIdx, dummy.matrix);
      bandInst.setColorAt(bIdx, bandCol);
      bIdx++;
    }

    // Vertical structural ribs on hero towers
    for (const sign of [-1, 1]) {
      if (fIdx >= maxFins) break;
      const ox = sign * w * 0.34;
      dummy.position.set(cx + ox * cY, h * 0.5 - 0.15, cz - ox * sY);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, h * 0.98, d * 1.03);
      dummy.updateMatrix();
      finInst.setMatrixAt(fIdx, dummy.matrix);
      fIdx++;
    }

    // 1-2 rooftop antennas + crossbars + aviation beacons
    const masts = i % 2 === 0 ? 2 : 1;
    for (let m = 0; m < masts && aIdx < maxAnts; m++) {
      const antH = 7 + rand() * 14;
      const ox = masts === 1 ? 0 : (m === 0 ? -w * 0.18 : w * 0.18);
      const ax = cx + ox * cY;
      const az = cz - ox * sY;

      dummy.position.set(ax, topH + antH * 0.5 - 0.1, az);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, antH, 1);
      dummy.updateMatrix();
      antInst.setMatrixAt(aIdx, dummy.matrix);

      dummy.position.set(ax, topH + antH * 0.72, az);
      dummy.rotation.set(0, yaw + 0.4, 0);
      dummy.scale.set(2.4, 1, 1);
      dummy.updateMatrix();
      crossInst.setMatrixAt(aIdx, dummy.matrix);

      dummy.position.set(ax, topH + antH + 0.1, az);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      beaconInst.setMatrixAt(aIdx, dummy.matrix);
      aIdx++;
    }
  }

  for (const inst of [
    finalizeInstanced(shaftInst, sIdx, true),
    finalizeInstanced(bandInst, bIdx, true),
    finalizeInstanced(finInst, fIdx, false),
    finalizeInstanced(antInst, aIdx, false),
    finalizeInstanced(crossInst, aIdx, false),
    finalizeInstanced(beaconInst, aIdx, false),
  ]) {
    if (inst) g.add(inst);
  }

  return markShared(g);
}

function makeGrassClumpGeometry(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.ConeGeometry(0.055, 0.36, 4);
    g.translate(0, 0.18, 0);
    g.rotateZ((i - 1) * 0.22);
    g.rotateY((i * Math.PI) / 3);
    blades.push(g);
  }
  const merged = mergeGeometries(blades, false);
  for (const b of blades) b.dispose();
  return merged;
}

/**
 * Dense lightweight InstancedMesh foliage for SW Eco-Park (Shot 06):
 * ~950 multi-blade grass tufts, ~220 rocks/boulders, ~185 park shrubs, ~280 wildflowers,
 * and ~32 path bollards — respecting paths, pond, conservatory, and actor staging pocket.
 */
export function buildInstancedParkFlora(night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "instanced_park_flora";

  const parkBuildings = WORLD_BUILDINGS.filter((b) => b.district === "park");
  const isClearSpot = (x: number, z: number, pad = 1.6): boolean => {
    if (x < -82 || x > -10.5 || z < 10.5 || z > 82) return false;
    // Exclude east-west path & north-south path
    if (Math.abs(z - 26) < 2.6 + pad * 0.45 && x > -70 && x < -10) return false;
    if (Math.abs(x + 34) < 2.6 + pad * 0.45 && z > 13 && z < 67) return false;
    // Exclude pond bank (-34, 39)
    if (Math.hypot(x + 34, z - 39) < 8.0 + pad * 0.5) return false;
    // Exclude Shot 06 actor staging corridor
    if (x > -47.0 && x < -37.5 && z > 23.5 && z < 30.2) return false;
    // Exclude SW buildings
    for (const b of parkBuildings) {
      if (Math.abs(x - b.cx) < b.w * 0.5 + pad && Math.abs(z - b.cz) < b.d * 0.5 + pad) {
        return false;
      }
    }
    return true;
  };

  const rand = mulberry32(202606);
  const dummy = new THREE.Object3D();

  // 1. Multi-blade 3D Grass Tufts (950 instances)
  const grassCount = 950;
  const grassGeo = makeGrassClumpGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.85,
    metalness: 0.0,
  });
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const grassPalette = [
    new THREE.Color("#3D8B40"),
    new THREE.Color("#4DA44B"),
    new THREE.Color("#2F7035"),
    new THREE.Color("#63B652"),
    new THREE.Color("#4C933E"),
  ];
  let gIdx = 0;
  for (let attempt = 0; attempt < 2600 && gIdx < grassCount; attempt++) {
    // 65% denser inside Shot 06 camera/conservatory neighborhood
    const nearHero = attempt % 3 !== 0;
    const x = nearHero ? -58 + rand() * 38 : -80 + rand() * 68;
    const z = nearHero ? 12 + rand() * 36 : 11 + rand() * 68;
    if (!isClearSpot(x, z, 0.8)) continue;
    dummy.position.set(x, 0.12, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.75 + rand() * 1.15;
    dummy.scale.set(sc * (0.85 + rand() * 0.4), sc * (0.75 + rand() * 0.65), sc * (0.85 + rand() * 0.4));
    dummy.updateMatrix();
    grassInst.setMatrixAt(gIdx, dummy.matrix);
    grassInst.setColorAt(gIdx, grassPalette[Math.floor(rand() * grassPalette.length)]);
    gIdx++;
  }

  // 2. Garden Rocks & Boulders clustered near pond, paths, conservatory & lawn edges
  const rockCount = 220;
  const rockGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const rockMat = getStudioMaterial("inst_park_rock", {
    texPrefix: "concrete_wall_001",
    color: "#ffffff",
    roughness: 0.9,
    metalness: 0.05,
  });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  const rockPalette = [
    new THREE.Color("#7B8490"),
    new THREE.Color("#6B747E"),
    new THREE.Color("#8B8E82"),
    new THREE.Color("#647267"),
  ];
  let rIdx = 0;
  for (let attempt = 0; attempt < 900 && rIdx < rockCount; attempt++) {
    let x: number;
    let z: number;
    if (attempt < 75) {
      // Pond shoreline rock ring
      const a = (attempt / 75) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const rad = 7.2 + rand() * 1.2;
      x = -34 + Math.cos(a) * rad;
      z = 39 + Math.sin(a) * rad;
    } else {
      x = -76 + rand() * 64;
      z = 12 + rand() * 66;
    }
    if (!isClearSpot(x, z, 0.7)) continue;
    const sy = 0.35 + rand() * 0.75;
    dummy.position.set(x, 0.12 + 0.12 * sy, z);
    dummy.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
    dummy.scale.set(0.65 + rand() * 1.5, sy, 0.65 + rand() * 1.5);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rIdx, dummy.matrix);
    rockInst.setColorAt(rIdx, rockPalette[Math.floor(rand() * rockPalette.length)]);
    rIdx++;
  }

  // 3. Clustered Organic Park Shrubs / Bushes
  const shrubCount = 190;
  const shrubGeo = new THREE.IcosahedronGeometry(0.45, 1);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.78,
    metalness: 0.0,
  });
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
  shrubInst.castShadow = true;
  shrubInst.receiveShadow = true;
  const shrubPalette = [
    new THREE.Color("#2D7A43"),
    new THREE.Color("#3A9652"),
    new THREE.Color("#1E6337"),
    new THREE.Color("#52AA5E"),
  ];
  let bIdx = 0;
  for (let cluster = 0; cluster < 95 && bIdx < shrubCount; cluster++) {
    const cx = -72 + rand() * 58;
    const cz = 13 + rand() * 62;
    const blobs = 2 + (cluster % 2);
    for (let k = 0; k < blobs && bIdx < shrubCount; k++) {
      const x = cx + (rand() - 0.5) * 1.3;
      const z = cz + (rand() - 0.5) * 1.3;
      if (!isClearSpot(x, z, 1.35)) continue;
      const s = 0.6 + rand() * 0.9;
      dummy.position.set(x, 0.12 + 0.28 * s, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(s * (0.95 + rand() * 0.35), s * 0.76, s * (0.95 + rand() * 0.35));
      dummy.updateMatrix();
      shrubInst.setMatrixAt(bIdx, dummy.matrix);
      shrubInst.setColorAt(bIdx, shrubPalette[Math.floor(rand() * shrubPalette.length)]);
      bIdx++;
    }
  }

  // 4. Wildflower Blossoms hovering cleanly over grass patches
  const flowerCount = 280;
  const flowerGeo = new THREE.OctahedronGeometry(0.11, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.55,
    emissive: "#ffffff",
    emissiveIntensity: night ? 0.25 : 0.08,
  });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerPalette = [
    new THREE.Color("#FACC15"),
    new THREE.Color("#F472B6"),
    new THREE.Color("#C084FC"),
    new THREE.Color("#FFFFFF"),
    new THREE.Color("#FB923C"),
  ];
  let fIdx = 0;
  for (let attempt = 0; attempt < 900 && fIdx < flowerCount; attempt++) {
    const x = -60 + rand() * 44;
    const z = 12 + rand() * 42;
    if (!isClearSpot(x, z, 0.9)) continue;
    dummy.position.set(x, 0.28 + rand() * 0.14, z);
    dummy.rotation.set(rand(), rand() * Math.PI, rand());
    dummy.scale.setScalar(0.8 + rand() * 0.65);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(fIdx, dummy.matrix);
    flowerInst.setColorAt(fIdx, flowerPalette[Math.floor(rand() * flowerPalette.length)]);
    fIdx++;
  }

  // 5. Park Pathway Solar Bollards + Warm LED Caps lining walkCross & walkNS
  const bollardCoords: [number, number][] = [];
  for (let x = -66; x <= -12; x += 6) {
    if (Math.abs(x + 34) < 3.4 || (x > -47 && x < -37.5)) continue;
    bollardCoords.push([x, 23.6], [x, 28.4]);
  }
  for (let z = 15; z <= 63; z += 6) {
    if (Math.abs(z - 26) < 3.4 || Math.abs(z - 39) < 8.4) continue;
    bollardCoords.push([-36.4, z], [-31.6, z]);
  }
  const bolMat = getStudioMaterial("inst_park_bollard", {
    texPrefix: "Metal049A",
    color: "#334155",
    metalness: 0.75,
    roughness: 0.35,
  });
  const bolCapMat = neonGlow("#FFE082", night ? 2.4 : 0.7);
  const bolInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.09, 0.58, 10), bolMat, bollardCoords.length);
  const bolCapInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.09, 10), bolCapMat, bollardCoords.length);
  for (let i = 0; i < bollardCoords.length; i++) {
    const [bx, bz] = bollardCoords[i];
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(bx, 0.41, bz);
    dummy.updateMatrix();
    bolInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(bx, 0.72, bz);
    dummy.updateMatrix();
    bolCapInst.setMatrixAt(i, dummy.matrix);
  }

  for (const inst of [
    finalizeInstanced(grassInst, gIdx, true),
    finalizeInstanced(rockInst, rIdx, true),
    finalizeInstanced(shrubInst, bIdx, true),
    finalizeInstanced(flowerInst, fIdx, true),
    finalizeInstanced(bolInst, bollardCoords.length, false),
    finalizeInstanced(bolCapInst, bollardCoords.length, false),
  ]) {
    if (inst) g.add(inst);
  }

  return markShared(g);
}

/**
 * Instanced district micro-details for NE Civic Plaza (Shot 05) and SE Spaceport Campus (Shot 07).
 */
export function buildInstancedCivicAndSpaceportDetails(
  district: "civic" | "scifi",
  night = false
): THREE.Group {
  const g = new THREE.Group();
  g.name = `instanced_${district}_details`;
  const dummy = new THREE.Object3D();

  if (district === "civic") {
    // Ornamental hedges & warm plaza globe lamps framing fountain [24,-20] and City Hall [36,-42]
    const hedgePos: [number, number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const hx = 24 + Math.cos(a) * 5.6;
      const hz = -20 + Math.sin(a) * 5.6;
      // Leave actor approaches at [21,-15.5] and [29,-24] clear
      if (Math.hypot(hx - 21, hz + 15.5) < 2.4 || Math.hypot(hx - 29.5, hz + 24.2) < 2.4) continue;
      hedgePos.push([hx, hz, -a]);
    }
    for (const hx of [26, 29, 32, 40, 43, 46]) {
      hedgePos.push([hx, -33.2, 0]);
    }
    const hedgeMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 });
    const hedgeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.55, 0.68), hedgeMat, hedgePos.length);
    const hedgeColors = [new THREE.Color("#2D7A43"), new THREE.Color("#36894D"), new THREE.Color("#26673A")];
    for (let i = 0; i < hedgePos.length; i++) {
      dummy.position.set(hedgePos[i][0], 0.39, hedgePos[i][1]);
      dummy.rotation.set(0, hedgePos[i][2], 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hedgeInst.setMatrixAt(i, dummy.matrix);
      hedgeInst.setColorAt(i, hedgeColors[i % hedgeColors.length]);
    }

    const lampCoords: [number, number][] = [
      [15, -13],
      [33, -13],
      [15, -26],
      [48, -26],
      [25, -34],
      [47, -34],
    ];
    const postMat = getStudioMaterial("inst_civic_post", { texPrefix: "Metal049A", color: "#334155", metalness: 0.8, roughness: 0.3 });
    const globeMat = neonGlow("#FFE6A3", night ? 2.4 : 0.9);
    const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 3.1, 10), postMat, lampCoords.length);
    const globeInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 12, 10), globeMat, lampCoords.length);
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(lx, 1.67, lz);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.3, lz);
      dummy.updateMatrix();
      globeInst.setMatrixAt(i, dummy.matrix);
    }

    for (const inst of [
      finalizeInstanced(hedgeInst, hedgePos.length, true),
      finalizeInstanced(postInst, lampCoords.length, false),
      finalizeInstanced(globeInst, lampCoords.length, false),
    ]) {
      if (inst) g.add(inst);
    }
    return markShared(g);
  }

  // Sci-Fi Spaceport runway marker lights & tactical campus bollards around pad [38, 22]
  const markers: [number, number, THREE.Color][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const mx = 38 + Math.cos(a) * 8.4;
    const mz = 22 + Math.sin(a) * 8.4;
    if (Math.hypot(mx - 31.5, mz - 18.5) < 2.2) continue;
    markers.push([mx, mz, new THREE.Color(i % 2 === 0 ? "#00E5FF" : "#F59E0B")]);
  }
  for (let z = 14; z <= 36; z += 4.5) {
    markers.push([25.5, z, new THREE.Color("#00E5FF")]);
    markers.push([49.5, z, new THREE.Color("#38BDF8")]);
  }

  const baseMat = getStudioMaterial("inst_scifi_bol", { texPrefix: "Metal064", color: "#334155", metalness: 0.78, roughness: 0.3 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: night ? 2.6 : 1.2,
    roughness: 0.2,
  });
  const baseInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 8), baseMat, markers.length);
  const topInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat, markers.length);
  for (let i = 0; i < markers.length; i++) {
    const [mx, mz, col] = markers[i];
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(mx, 0.3, mz);
    dummy.updateMatrix();
    baseInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(mx, 0.54, mz);
    dummy.updateMatrix();
    topInst.setMatrixAt(i, dummy.matrix);
    topInst.setColorAt(i, col);
  }

  for (const inst of [finalizeInstanced(baseInst, markers.length, false), finalizeInstanced(topInst, markers.length, true)]) {
    if (inst) g.add(inst);
  }
  return markShared(g);
}

/**
 * Instanced sidewalk shrubbery & glowing streetlamp heads along Neo-Metro main avenues (Shot 01+).
 */
export function buildInstancedAvenueMicroDetails(night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "instanced_avenue_micro";
  const dummy = new THREE.Object3D();

  const hedgeSpots: [number, number][] = [
    [-8.3, -15.5], [-8.3, -25.5], [-8.3, -34.5], [-8.3, -48],
    [8.3, -15.5], [8.3, -25.5], [8.3, -34.5], [8.3, -48],
    [-8.3, 15.5], [-8.3, 27.5], [-8.3, 36.5], [-8.3, 48],
    [8.3, 15.5], [8.3, 27.5], [8.3, 36.5], [8.3, 48],
    [-16, -8.3], [-28, -8.3], [16, -8.3], [28, -8.3],
    [-16, 8.3], [-28, 8.3], [16, 8.3], [28, 8.3],
  ];

  const boxMat = getStudioMaterial("inst_ave_planter", { texPrefix: "concrete_wall_001", color: "#94A3B8", roughness: 0.85 });
  const bushMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 });
  const boxInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.34, 0.55), boxMat, hedgeSpots.length);
  const bushInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.32, 1), bushMat, hedgeSpots.length);
  const bushCols = [new THREE.Color("#2D7A43"), new THREE.Color("#3D9654"), new THREE.Color("#14B8A6")];

  for (let i = 0; i < hedgeSpots.length; i++) {
    const [x, z] = hedgeSpots[i];
    const alongX = Math.abs(z) < 10;
    dummy.rotation.set(0, alongX ? 0 : Math.PI * 0.5, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(x, 0.29, z);
    dummy.updateMatrix();
    boxInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1.2, 0.82, 0.85);
    dummy.position.set(x, 0.62, z);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    bushInst.setColorAt(i, bushCols[i % bushCols.length]);
  }

  // Glowing LED accents at street lamp heads along crossroads
  const lampHeads: [number, number][] = [
    [-8.0, -24], [8.0, -24], [-8.0, 24], [8.0, 24],
    [-24, -8.0], [24, -8.0], [-24, 8.0], [24, 8.0],
  ];
  const headInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    neonGlow("#FFF0B8", night ? 2.6 : 0.65),
    lampHeads.length
  );
  for (let i = 0; i < lampHeads.length; i++) {
    dummy.position.set(lampHeads[i][0], 4.65, lampHeads[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 0.7, 1);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
  }

  for (const inst of [
    finalizeInstanced(boxInst, hedgeSpots.length, false),
    finalizeInstanced(bushInst, hedgeSpots.length, true),
    finalizeInstanced(headInst, lampHeads.length, false),
  ]) {
    if (inst) g.add(inst);
  }
  return markShared(g);
}
