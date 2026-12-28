// Step 3.5 (Upgraded): Organic Curved Palm Fronds, Multi-Tier Snow Pines, Cluster Leafy Trees,
// Delicate Multi-Blade Grass, Painted Inked Furniture & Era-Authentic Corner Foreground Silhouettes.
// Eliminates party-hat cone grass, pyramid palm hats, floating black sausage bars, and grey sea dice!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cloneGameModel } from "../../../kit/sets/glb";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import type { V3 } from "../../../kit/director";
import type { LocationType } from "../../data/universalPresets";
import {
  applyWorldInk,
  paintedDeckMat,
  paintedWindowMat,
  paintedWoodMat,
} from "../materials/paintedTextures";
import { seededRand } from "../noise";
import { sampleTerrainHeight } from "../world/TerrainAndWeather";

export interface ExclusionZone {
  x: number;
  z: number;
  radius: number;
}

export interface PlacedPoint {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  radius: number;
}

/** Deterministic non-overlapping 2D scatter respecting exclusionZones & pairwise minSpacing. */
export function placeCollisionFree(opts: {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  count: number;
  radius: number;
  minSpacing?: number;
  exclusionZones?: ExclusionZone[];
  seed?: number;
}): PlacedPoint[] {
  const rand = seededRand(opts.seed ?? 303);
  const out: PlacedPoint[] = [];
  const zones = opts.exclusionZones ?? [];
  const gap = opts.minSpacing ?? opts.radius * 2.1;
  const maxAttempts = opts.count * 24;

  for (let a = 0; a < maxAttempts && out.length < opts.count; a++) {
    const x = opts.minX + rand() * (opts.maxX - opts.minX);
    const z = opts.minZ + rand() * (opts.maxZ - opts.minZ);
    const scale = 0.8 + rand() * 0.45;
    const effR = opts.radius * scale;

    let blocked = false;
    for (const ez of zones) {
      if (Math.hypot(x - ez.x, z - ez.z) < ez.radius + effR) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const p of out) {
      if (Math.hypot(x - p.x, z - p.z) < Math.max(gap, effR + p.radius)) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    out.push({ x, z, yaw: rand() * Math.PI * 2, scale, radius: effR });
  }
  return out;
}

export type FloraArchetype = "grass" | "flowers" | "bushes" | "rocks" | "leafy_tree" | "palm_tree" | "snow_pine" | "cactus";

export interface FloraClusterSpec {
  archetype: FloraArchetype;
  count: number;
  bounds?: [number, number, number, number];
  minSpacing?: number;
  seed?: number;
}

function finalizeInstanced(mesh: THREE.InstancedMesh): THREE.InstancedMesh {
  mesh.frustumCulled = false;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

function prepNonIndexed(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  for (const k of Object.keys(g.attributes)) {
    if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function makeGrassTuftGeo(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const b = new THREE.PlaneGeometry(0.11, 0.42, 1, 2);
    b.translate(0, 0.21, 0);
    const p = b.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const vy = p.getY(k);
      const t = vy / 0.42;
      p.setX(k, p.getX(k) * (1 - t * 0.78)); // taper to sharp tip!
      p.setZ(k, t * t * 0.14); // natural gentle arch
    }
    b.rotateY(a);
    b.computeVertexNormals();
    blades.push(prepNonIndexed(b));
  }
  return mergeGeometries(blades, false)!;
}

function makePalmCrownGeo(): THREE.BufferGeometry {
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = new THREE.BoxGeometry(0.42, 0.045, 2.2, 1, 1, 5);
    f.translate(0, 0, 1.1);
    const p = f.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const vz = p.getZ(k);
      const u = vz / 2.2;
      p.setY(k, p.getY(k) + Math.sin(u * Math.PI * 0.8) * 0.45 - u * u * 0.95);
      p.setX(k, p.getX(k) * (0.4 + Math.sin(u * Math.PI) * 0.95));
    }
    f.rotateY(a);
    f.translate(0, 3.85, 0);
    f.computeVertexNormals();
    fronds.push(prepNonIndexed(f));
  }
  return mergeGeometries(fronds, false)!;
}

function makeClusterCrownGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    new THREE.IcosahedronGeometry(1.15, 2).translate(0, 3.45, 0),
    new THREE.IcosahedronGeometry(0.92, 2).translate(-0.78, 3.15, 0.35),
    new THREE.IcosahedronGeometry(0.9, 2).translate(0.75, 3.1, -0.25),
    new THREE.IcosahedronGeometry(0.82, 2).translate(0.1, 4.15, 0.15),
  ];
  return mergeGeometries(parts.map(prepNonIndexed), false)!;
}

function makeSnowPineGeo(): { green: THREE.BufferGeometry; snow: THREE.BufferGeometry } {
  const gParts = [
    new THREE.ConeGeometry(1.6, 2.0, 9).translate(0, 2.2, 0),
    new THREE.ConeGeometry(1.25, 1.9, 9).translate(0, 3.3, 0),
    new THREE.ConeGeometry(0.88, 1.7, 9).translate(0, 4.3, 0),
  ];
  const sParts = [
    new THREE.ConeGeometry(1.42, 0.72, 9).translate(0, 2.9, 0),
    new THREE.ConeGeometry(1.08, 0.68, 9).translate(0, 3.96, 0),
    new THREE.ConeGeometry(0.68, 0.72, 9).translate(0, 4.86, 0),
  ];
  return {
    green: mergeGeometries(gParts.map(prepNonIndexed), false)!,
    snow: mergeGeometries(sParts.map(prepNonIndexed), false)!,
  };
}

/** Build GPU InstancedMesh organic @RicksClips3000 flora grounded to sampleTerrainHeight. */
export function buildFloraInstances(
  locationType: LocationType,
  clusters: FloraClusterSpec[],
  exclusionZones: ExclusionZone[],
  frame = 0
): THREE.Group {
  const g = new THREE.Group();
  g.name = `flora_instanced_${locationType}`;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let idx = 0; idx < clusters.length; idx++) {
    const cl = clusters[idx];
    const [minX, maxX, minZ, maxZ] = cl.bounds ?? [-36, 36, -38, 22];
    const baseR =
      cl.archetype === "leafy_tree" || cl.archetype === "palm_tree" || cl.archetype === "snow_pine" ? 2.15 :
      cl.archetype === "cactus" || cl.archetype === "rocks" || cl.archetype === "bushes" ? 0.9 : 0.3;

    const pts = placeCollisionFree({
      minX,
      maxX,
      minZ,
      maxZ,
      count: cl.count,
      radius: baseR,
      minSpacing: cl.minSpacing ?? baseR * 1.45,
      exclusionZones,
      seed: (cl.seed ?? 500) + idx * 97,
    });
    if (pts.length === 0) continue;

    const windBase = Math.sin(frame * 0.14) * 0.06;

    if (cl.archetype === "grass" || cl.archetype === "flowers") {
      const geo = cl.archetype === "grass" ? makeGrassTuftGeo() : new THREE.DodecahedronGeometry(0.11, 1).translate(0, 0.24, 0);
      const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(geo, mat, pts.length);
      im.castShadow = false;
      im.receiveShadow = true;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        if (locationType === "beach" && y < 0.1) {
          dummy.scale.setScalar(0.0001);
        } else {
          dummy.position.set(p.x, y, p.z);
          const sway = windBase + Math.sin(frame * 0.18 + i * 0.7) * 0.07;
          dummy.rotation.set(sway, p.yaw, sway * 0.5);
          dummy.scale.set(p.scale, p.scale * (0.9 + (i % 3) * 0.18), p.scale);
        }
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (cl.archetype === "grass") {
          cTmp.setHSL(0.27 + ((i * 13) % 8) * 0.008, 0.62, 0.34 + ((i * 7) % 5) * 0.045);
        } else {
          cTmp.setHex([0xf43f5e, 0xfacc15, 0xfb923c, 0xa855f7, 0x38bdf8][i % 5]);
        }
        im.setColorAt(i, cTmp);
      }
      g.add(finalizeInstanced(im));
    } else if (cl.archetype === "rocks" || cl.archetype === "bushes") {
      // Skip awkward grey floating rock dice on open stormy_sea
      if (cl.archetype === "rocks" && locationType === "stormy_sea") continue;
      const geo = cl.archetype === "rocks"
        ? new THREE.DodecahedronGeometry(0.65, 1).translate(0, 0.3, 0)
        : new THREE.IcosahedronGeometry(0.75, 2).translate(0, 0.42, 0);
      const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88 });
      const im = new THREE.InstancedMesh(geo, mat, pts.length);
      im.castShadow = true;
      im.receiveShadow = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(((i % 5) - 2) * 0.08, p.yaw, ((i % 3) - 1) * 0.06);
        dummy.scale.set(p.scale, p.scale * 0.72, p.scale * 1.15);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (cl.archetype === "rocks") {
          cTmp.setHex(locationType === "desert" ? 0xc9965d : locationType === "snow_mountain" ? 0x8ea4be : 0x5c6878);
        } else {
          cTmp.setHSL(0.29 + (i % 4) * 0.02, 0.62, 0.3 + (i % 3) * 0.05);
        }
        im.setColorAt(i, cTmp);
      }
      g.add(finalizeInstanced(im));
    } else if (cl.archetype === "cactus") {
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.24, 2.5, 10).translate(0, 1.25, 0);
      const armGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.0, 8).translate(0.35, 1.55, 0);
      const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82 });
      const trunks = new THREE.InstancedMesh(trunkGeo, mat, pts.length);
      const arms = new THREE.InstancedMesh(armGeo, mat, pts.length);
      trunks.castShadow = true;
      arms.castShadow = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        arms.setMatrixAt(i, dummy.matrix);
        cTmp.setHSL(0.3, 0.62, 0.34 + (i % 4) * 0.04);
        trunks.setColorAt(i, cTmp);
        arms.setColorAt(i, cTmp);
      }
      g.add(finalizeInstanced(trunks), finalizeInstanced(arms));
    } else if (cl.archetype === "snow_pine") {
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.0, 8).translate(0, 1.0, 0);
      const { green, snow } = makeSnowPineGeo();
      const trunkM = new THREE.MeshStandardMaterial({ color: "#5e3c24", roughness: 0.9 });
      const pineM = new THREE.MeshStandardMaterial({ color: "#275d49", roughness: 0.85 });
      const snowM = new THREE.MeshStandardMaterial({ color: "#f0f7ff", roughness: 0.55 });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkM, pts.length);
      const pines = new THREE.InstancedMesh(green, pineM, pts.length);
      const caps = new THREE.InstancedMesh(snow, snowM, pts.length);
      trunks.castShadow = true;
      pines.castShadow = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(windBase * 0.25, p.yaw, 0);
        dummy.scale.setScalar(p.scale * 1.15);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        pines.setMatrixAt(i, dummy.matrix);
        caps.setMatrixAt(i, dummy.matrix);
      }
      g.add(finalizeInstanced(trunks), finalizeInstanced(pines), finalizeInstanced(caps));
    } else if (cl.archetype === "palm_tree") {
      const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.85, 8, 4).translate(0, 1.925, 0);
      const tp = trunkGeo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < tp.count; k++) {
        const hT = tp.getY(k) / 3.85;
        tp.setX(k, tp.getX(k) + hT * hT * 0.42);
      }
      trunkGeo.computeVertexNormals();
      const crownGeo = makePalmCrownGeo();
      const tMat = new THREE.MeshStandardMaterial({ color: "#8c5b32", roughness: 0.85 });
      const fMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 });
      const trunks = new THREE.InstancedMesh(trunkGeo, tMat, pts.length);
      const crowns = new THREE.InstancedMesh(crownGeo, fMat, pts.length);
      trunks.castShadow = true;
      crowns.castShadow = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(windBase * 0.35, p.yaw, 0);
        dummy.scale.setScalar(p.scale * 1.15);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        // Shift palm crown onto curved trunk tip (0.42, 0, 0)
        dummy.translateX(0.42 * p.scale * 1.15);
        dummy.updateMatrix();
        crowns.setMatrixAt(i, dummy.matrix);
        cTmp.setHSL(0.28 + (i % 3) * 0.02, 0.68, 0.38 + (i % 3) * 0.05);
        crowns.setColorAt(i, cTmp);
      }
      g.add(finalizeInstanced(trunks), finalizeInstanced(crowns));
    } else {
      // Lush multi-sphere cluster leafy_tree
      const trunkGeo = new THREE.CylinderGeometry(0.19, 0.3, 2.8, 9).translate(0, 1.4, 0);
      const crownGeo = makeClusterCrownGeo();
      const tMat = new THREE.MeshStandardMaterial({ color: "#734625", roughness: 0.88 });
      const cMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82 });
      const trunks = new THREE.InstancedMesh(trunkGeo, tMat, pts.length);
      const crowns = new THREE.InstancedMesh(crownGeo, cMat, pts.length);
      trunks.castShadow = true;
      crowns.castShadow = true;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const y = sampleTerrainHeight(locationType, p.x, p.z);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(windBase * 0.25, p.yaw, 0);
        dummy.scale.setScalar(p.scale * 1.1);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        crowns.setMatrixAt(i, dummy.matrix);
        cTmp.setHSL(0.29 + (i % 4) * 0.02, 0.62, 0.36 + (i % 3) * 0.05);
        crowns.setColorAt(i, cTmp);
      }
      g.add(finalizeInstanced(trunks), finalizeInstanced(crowns));
    }
  }
  return g;
}

export type FurnitureArchetype =
  | "antique_table"
  | "royal_throne"
  | "cafe_chair"
  | "modern_sofa"
  | "wardrobe"
  | "bed"
  | "bookshelf"
  | "scifi_console"
  | "crates"
  | "torch_stand"
  | "treasure_chest";

export interface FurniturePlacement {
  archetype: FurnitureArchetype;
  pos: V3;
  rotY?: number;
  catalogKey?: string;
  accentColor?: string;
}

/** Build detailed painted, ink-outlined @RicksClips3000 furniture & story props. */
export function buildFurnitureItem(item: FurniturePlacement): THREE.Group {
  const g = new THREE.Group();
  g.name = `furn_${item.archetype}`;

  if (item.catalogKey) {
    const targetH = item.archetype === "bookshelf" ? 1.8 : item.archetype === "crates" ? 0.72 : 0.85;
    const cat = cloneGameModel(item.catalogKey, targetH, {
      maxDim: item.archetype === "crates" ? 0.9 : 1.65,
    });
    if (cat) {
      g.add(cat);
      g.position.set(item.pos[0], item.pos[1], item.pos[2]);
      if (item.rotY) g.rotation.y = item.rotY;
      return g;
    }
  }

  const woodM = paintedWoodMat("#9e5a30", [1, 1]);
  const deckM = paintedDeckMat("#dba86a", [1, 1]);
  const metalM = new THREE.MeshStandardMaterial({ color: "#3d4a60", roughness: 0.4, metalness: 0.5 });
  const clothM = new THREE.MeshStandardMaterial({ color: item.accentColor ?? "#b91c1c", roughness: 0.8 });
  const goldM = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.28, metalness: 0.65 });

  const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(bevelBox(w, h, d, 0.03), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };

  if (item.archetype === "royal_throne") {
    addBox(1.0, 0.52, 0.88, goldM, 0, 0.26, 0);
    addBox(0.84, 0.14, 0.72, clothM, 0, 0.56, 0.04);
    addBox(0.92, 1.5, 0.22, goldM, 0, 1.08, -0.34);
    addBox(0.68, 1.15, 0.12, clothM, 0, 1.08, -0.22);
    for (const sx of [-0.46, 0.46]) {
      addBox(0.16, 0.36, 0.78, goldM, sx, 0.72, 0.02);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldM);
      finial.position.set(sx, 1.9, -0.34);
      g.add(finial);
    }
  } else if (item.archetype === "antique_table") {
    addBox(1.6, 0.12, 0.92, deckM, 0, 0.78, 0);
    for (const lx of [-0.66, 0.66]) for (const lz of [-0.36, 0.36]) addBox(0.11, 0.76, 0.11, woodM, lx, 0.38, lz);
    addBox(1.25, 0.07, 0.07, woodM, 0, 0.26, 0);
  } else if (item.archetype === "modern_sofa") {
    addBox(1.85, 0.44, 0.88, clothM, 0, 0.22, 0);
    addBox(1.85, 0.62, 0.22, clothM, 0, 0.62, -0.33);
    for (const sx of [-0.84, 0.84]) addBox(0.18, 0.58, 0.88, clothM, sx, 0.36, 0);
  } else if (item.archetype === "cafe_chair") {
    addBox(0.52, 0.08, 0.52, deckM, 0, 0.46, 0);
    addBox(0.5, 0.52, 0.08, woodM, 0, 0.74, -0.22);
    for (const lx of [-0.2, 0.2]) for (const lz of [-0.2, 0.2]) addBox(0.06, 0.45, 0.06, metalM, lx, 0.225, lz);
  } else if (item.archetype === "wardrobe") {
    addBox(1.15, 1.95, 0.58, woodM, 0, 0.975, 0);
    for (const hx of [-0.08, 0.08]) addBox(0.04, 0.18, 0.05, goldM, hx, 1.05, 0.3);
  } else if (item.archetype === "bed") {
    addBox(1.25, 0.38, 2.05, woodM, 0, 0.22, 0);
    addBox(1.15, 0.22, 1.85, clothM, 0, 0.48, 0.05);
    addBox(1.25, 0.78, 0.12, woodM, 0, 0.45, -0.96);
  } else if (item.archetype === "bookshelf") {
    addBox(1.2, 1.85, 0.42, woodM, 0, 0.925, 0);
    for (const sy of [0.5, 0.98, 1.45]) addBox(1.08, 0.24, 0.28, clothM, 0, sy, 0.06);
  } else if (item.archetype === "scifi_console") {
    addBox(1.45, 0.92, 0.68, metalM, 0, 0.46, 0);
    const panel = new THREE.Mesh(bevelBox(1.22, 0.68, 0.08, 0.02), paintedWindowMat("scifi_hud", "#00e5ff"));
    panel.position.set(0, 1.2, -0.1);
    panel.rotation.x = -0.32;
    const halo = makeHaloSprite("#00e5ff", 1.1, 0.38);
    halo.position.set(0, 1.2, 0.05);
    g.add(panel, halo);
  } else if (item.archetype === "treasure_chest") {
    addBox(0.84, 0.46, 0.56, woodM, 0, 0.23, 0);
    addBox(0.88, 0.12, 0.6, goldM, 0, 0.48, 0);
    for (const sx of [-0.32, 0.32]) addBox(0.08, 0.54, 0.6, goldM, sx, 0.27, 0);
    addBox(0.14, 0.16, 0.08, goldM, 0, 0.4, 0.31);
  } else if (item.archetype === "torch_stand") {
    addBox(0.42, 0.1, 0.42, metalM, 0, 0.05, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.22, 10), metalM);
    pole.position.set(0, 0.65, 0);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.22, 12), metalM);
    bowl.position.set(0, 1.32, 0);
    const halo = makeHaloSprite("#ff8a2b", 1.6, 0.72);
    halo.position.set(0, 1.6, 0);
    const core = makeHaloSprite("#fff5a8", 0.75, 0.92);
    core.position.set(0, 1.56, 0);
    g.add(pole, bowl, halo, core);
  } else {
    addBox(0.72, 0.72, 0.72, deckM, 0, 0.36, 0);
    addBox(0.76, 0.08, 0.76, woodM, 0, 0.68, 0);
    addBox(0.76, 0.08, 0.76, woodM, 0, 0.04, 0);
  }

  applyWorldInk(g, 0.01, 1.8);
  g.position.set(item.pos[0], item.pos[1], item.pos[2]);
  if (item.rotY) g.rotation.y = item.rotY;
  return g;
}

/** Delicate, era-authentic Layer-3 foreground framing silhouettes tucked cleanly into outer corners. */
export function buildForegroundFraming(
  locationType: LocationType,
  camPos: V3,
  camTarget: V3
): THREE.Group {
  const g = new THREE.Group();
  g.name = `fg_framing_${locationType}`;
  g.userData.noAO = true;
  g.userData.noInk = true;

  const pCam = new THREE.Vector3(...camPos);
  const pTgt = new THREE.Vector3(...camTarget);
  const fwd = pTgt.clone().sub(pCam).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, worldUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const baseCenter = pCam.clone().addScaledVector(fwd, 2.15);

  if (locationType === "rainforest" || locationType === "beach") {
    // Organic fanning jungle leaf silhouettes from top corners
    const leafMat = new THREE.MeshStandardMaterial({ color: "#153d22", roughness: 0.9 });
    for (const sx of [-1, 1]) {
      const origin = baseCenter.clone().addScaledVector(right, sx * 0.92).addScaledVector(up, 1.18);
      for (let i = 0; i < 3; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 5), leafMat);
        blade.scale.set(1.0, 1.0, 0.16);
        blade.position.copy(origin);
        blade.lookAt(pCam);
        blade.rotateZ(sx * (1.1 + i * 0.28));
        g.add(blade);
      }
    }
  } else if (locationType === "stormy_sea") {
    // Subtle diagonal nautical rope line on far-left corner only
    const ropeMat = new THREE.MeshStandardMaterial({ color: "#3d291a", roughness: 0.9 });
    const a = baseCenter.clone().addScaledVector(right, -0.78).addScaledVector(up, 1.38);
    const b = baseCenter.clone().addScaledVector(right, -1.08).addScaledVector(up, -0.35);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b]), 8, 0.025, 6, false), ropeMat);
    g.add(rope);
  } else if (locationType === "village_market") {
    // Soft corner edge of a glowing red paper lantern at top-left
    const lan = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#f59e0b", emissiveIntensity: 0.9, roughness: 0.5 })
    );
    lan.position.copy(baseCenter).addScaledVector(right, -0.96).addScaledVector(up, 1.16);
    g.add(lan);
  } else if (locationType === "outer_space") {
    // Sleek chamfered viewport corner with thin cyan LED trim
    const frameM = new THREE.MeshStandardMaterial({ color: "#1c2a42", roughness: 0.5 });
    const trimM = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
    for (const sx of [-1, 1]) {
      const p = baseCenter.clone().addScaledVector(right, sx * 1.05).addScaledVector(up, 1.25);
      const bar = new THREE.Mesh(bevelBox(0.18, 0.65, 0.08, 0.02), frameM);
      bar.position.copy(p);
      bar.lookAt(pCam);
      bar.rotateZ(sx * -0.55);
      const led = new THREE.Mesh(bevelBox(0.03, 0.58, 0.09, 0.01), trimM);
      led.position.copy(p).addScaledVector(right, -sx * 0.06);
      led.lookAt(pCam);
      led.rotateZ(sx * -0.55);
      g.add(bar, led);
    }
  }
  // Keep medieval/desert/snow/metro corners clean & unobstructed!
  return g;
}

export const FloraFurnitureScatter: React.FC<{
  locationType: LocationType;
  floraClusters?: FloraClusterSpec[];
  furniture?: FurniturePlacement[];
  exclusionZones?: ExclusionZone[];
  foregroundFraming?: { camPos: V3; camTarget: V3 } | null;
}> = ({ locationType, floraClusters = [], furniture = [], exclusionZones = [], foregroundFraming = null }) => {
  const frame = useCurrentFrame();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const g = new THREE.Group();
    g.name = `scatter_${locationType}_f${frame}`;
    if (floraClusters.length > 0) {
      g.add(buildFloraInstances(locationType, floraClusters, exclusionZones, frame));
    }
    for (const f of furniture) g.add(buildFurnitureItem(f));
    if (foregroundFraming) {
      g.add(buildForegroundFraming(locationType, foregroundFraming.camPos, foregroundFraming.camTarget));
    }
    scene.add(g);
    return () => {
      scene.remove(g);
      g.traverse((obj) => {
        if (obj.userData?.sharedAsset) return;
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, locationType, floraClusters, furniture, exclusionZones, foregroundFraming, frame]);

  return null;
};
