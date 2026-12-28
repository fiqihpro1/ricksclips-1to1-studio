// Step 3.1 (Upgraded): @RicksClips3000 Biome Terrain, Painted Sky Domes, Horizon Rings, Ocean & Cinematic Weather.
// Fixes: desert brick-patio bug, concrete snow bug, muddy brown city asphalt, rain snow-dots, polka-dot battle smoke.
import React, { useLayoutEffect } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sea, type SeaColors, type Wave } from "../../../kit/sea";
import { bevelBox } from "../../../kit/world/clutter";
import type { LocationType, WeatherKind } from "../../data/universalPresets";
import { createSimplex2D, fbm2D, seededRand } from "../noise";
import {
  buildPaintedSkyDome,
  paintedAsphaltMat,
  paintedCobbleMat,
  paintedGrassMat,
  paintedSandMat,
  paintedSciFiPanelMat,
  paintedSnowMat,
} from "../materials/paintedTextures";

export type OceanMode = "stormy" | "calm_tropical" | "night_sea";

export const OCEAN_PRESETS: Record<OceanMode, { waves: Wave[]; colors: SeaColors }> = {
  stormy: {
    waves: [
      { ang: 0.42, len: 22, amp: 0.56, phase: 0.0 },
      { ang: -0.68, len: 13.5, amp: 0.34, phase: 1.5 },
      { ang: 1.32, len: 7.4, amp: 0.2, phase: 3.8 },
      { ang: -1.45, len: 4.5, amp: 0.12, phase: 2.1 },
    ],
    colors: {
      near: "#13529c",
      far: "#195eb0",
      crest: "#4da3e6",
      sky: "#2c5ec4",
      horizon: "#5e90de",
      foam: "#e8f4ff",
      stroke: 0.92,
      sunGlint: 1.25,
      fog: "#335aa6",
      fogD: [140, 1400],
      warm: 0.22,
    },
  },
  calm_tropical: {
    waves: [
      { ang: 0.35, len: 24, amp: 0.18, phase: 0 },
      { ang: -0.5, len: 14, amp: 0.11, phase: 1.7 },
      { ang: 1.2, len: 8.0, amp: 0.06, phase: 4.1 },
      { ang: -1.4, len: 5.0, amp: 0.03, phase: 2.4 },
    ],
    colors: {
      near: "#0a9eb6",
      far: "#22bcc8",
      crest: "#66ece2",
      sky: "#3aa4e4",
      horizon: "#b8ebfa",
      foam: "#ffffff",
      stroke: 1.0,
      sunGlint: 0.85,
      fog: "#c4e7fa",
      fogD: [240, 1800],
      warm: 0.15,
    },
  },
  night_sea: {
    waves: [
      { ang: 0.25, len: 20, amp: 0.34, phase: 0.3 },
      { ang: -0.75, len: 12, amp: 0.22, phase: 2.1 },
      { ang: 1.1, len: 7.0, amp: 0.12, phase: 3.4 },
      { ang: -1.2, len: 4.2, amp: 0.07, phase: 1.1 },
    ],
    colors: {
      near: "#1450a8",
      far: "#1f5cb4",
      crest: "#3f8fe0",
      sky: "#3566c4",
      horizon: "#5c8ee0",
      foam: "#d6e6ff",
      stroke: 0.9,
      sunGlint: 1.3,
      fog: "#3a5eb0",
      fogD: [160, 1500],
      warm: 0.3,
    },
  },
};

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Deterministic ocean height matching Sea GLSL vertex displacement at world (x, z). */
export function sampleOceanHeight(
  x: number,
  z: number,
  frame: number,
  fps = 30,
  mode: OceanMode = "stormy"
): number {
  const t = frame / Math.max(1, fps);
  const waves = OCEAN_PRESETS[mode].waves;
  let h = 0;
  for (const w of waves) {
    const k = (Math.PI * 2) / w.len;
    h += w.amp * Math.sin(k * (Math.cos(w.ang) * x + Math.sin(w.ang) * z) - Math.sqrt(9.8 * k) * t + (w.phase ?? 0));
  }
  return h;
}

/** Compute vertical heave, pitch (rx), and roll (rz) for a floating vessel on ocean waves. */
export function sampleOceanBuoyancy(
  x: number,
  z: number,
  yaw: number,
  length: number,
  beam: number,
  frame: number,
  fps = 30,
  mode: OceanMode = "stormy"
): { y: number; rx: number; rz: number } {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hAt = (dx: number, dz: number) => sampleOceanHeight(x + c * dx + s * dz, z - s * dx + c * dz, frame, fps, mode);
  const bow = hAt(length * 0.45, 0);
  const stern = hAt(-length * 0.45, 0);
  const stb = hAt(0, beam * 0.45);
  const port = hAt(0, -beam * 0.45);
  return {
    y: (bow + stern + stb + port) * 0.25,
    rz: Math.atan2(bow - stern, Math.max(0.5, length)) * 0.85,
    rx: -Math.atan2(stb - port, Math.max(0.5, beam)) * 0.85,
  };
}

const _noiseCache = new Map<number, (x: number, y: number) => number>();
function getSimplex(seed: number) {
  let n = _noiseCache.get(seed);
  if (!n) {
    n = createSimplex2D(seed);
    _noiseCache.set(seed, n);
  }
  return n;
}

/** Deterministic procedural terrain elevation (metres) with level central staging pad (r <= 6.0m). */
export function sampleTerrainHeight(locationType: LocationType, x: number, z: number, seed = 42): number {
  if (locationType === "stormy_sea") return -3.5;
  if (locationType === "outer_space") return 0;

  const n = getSimplex(seed);
  const r = Math.hypot(x, z);
  const padBlend = smoothstep(6.0, 14.5, r);

  if (locationType === "metro_city" || locationType === "village_market") {
    return locationType === "village_market" ? Math.max(0, fbm2D(n, x * 0.03, z * 0.03, 3) * 1.1 * smoothstep(13, 28, r)) : 0;
  }
  if (locationType === "beach") {
    const shore = 2.5 - z * 0.22;
    const ripple = fbm2D(n, x * 0.045, z * 0.045, 3) * 0.45;
    return (shore + ripple * 0.6) * padBlend + 0.14 * (1 - padBlend);
  }
  if (locationType === "desert") {
    const dune = Math.abs(fbm2D(n, x * 0.032 + 4, z * 0.018, 4)) * 5.8;
    const ridge = Math.sin(x * 0.08 + n(x * 0.03, z * 0.03) * 2.0) * 0.7;
    return Math.max(0, (dune + ridge) * padBlend);
  }
  if (locationType === "snow_mountain") {
    const peak = Math.pow(Math.max(0, Math.abs(fbm2D(n, x * 0.028, z * 0.028, 4))), 1.2) * 14.0;
    const bowl = smoothstep(15, 48, r) * 3.6;
    return (peak + bowl) * padBlend;
  }
  if (locationType === "castle_fortress") {
    const hill = (fbm2D(n, x * 0.03, z * 0.03, 4) * 0.5 + 0.5) * 4.4;
    return Math.max(-0.15, hill * smoothstep(9.0, 22.0, r));
  }
  // rainforest
  const undulation = (fbm2D(n, x * 0.038, z * 0.038, 4) * 0.5 + 0.38) * 3.8;
  return undulation * padBlend;
}

function addSkyForBiome(group: THREE.Group, locationType: LocationType, oceanMode?: OceanMode): void {
  if (locationType === "outer_space") return;
  const cfg =
    locationType === "stormy_sea" && oceanMode === "calm_tropical"
      ? { topColor: "#1447b8", midColor: "#2f7ee0", horizonColor: "#dff0ff", cloudTint: "#fffcf5", cloudShadow: "#7da6e0", sunDir: [0.58, 0.56, -0.58] as [number, number, number], sunGlow: 0.55, cloudDensity: 0.52 }
      : locationType === "stormy_sea"
      ? { topColor: "#142966", midColor: "#264e9e", horizonColor: "#5a86d4", cloudTint: "#7fa4e0", cloudShadow: "#1b2e66", sunDir: [-0.55, 0.48, -0.65] as [number, number, number], sunGlow: 0.45, cloudDensity: 0.46 }
      : locationType === "metro_city"
      ? { topColor: "#1f3a8a", midColor: "#3558ad", horizonColor: "#7588c9", cloudTint: "#a8b8ea", cloudShadow: "#2b3b75", sunDir: [-0.45, 0.52, -0.65] as [number, number, number], sunGlow: 0.38, cloudDensity: 0.54 }
      : locationType === "castle_fortress"
      ? { topColor: "#385fa8", midColor: "#7c7ea8", horizonColor: "#f2c69e", cloudTint: "#ffe4c8", cloudShadow: "#6d5f8a", sunDir: [-0.62, 0.44, -0.55] as [number, number, number], sunGlow: 0.72, cloudDensity: 0.52 }
      : locationType === "desert"
      ? { topColor: "#1a64bd", midColor: "#53a4e6", horizonColor: "#d9ecfa", cloudTint: "#ffffff", cloudShadow: "#8fb8e6", sunDir: [-0.68, 0.42, -0.58] as [number, number, number], sunGlow: 0.72, cloudDensity: 0.56 }
      : locationType === "rainforest"
      ? { topColor: "#2c7ac4", midColor: "#6ec0df", horizonColor: "#e6f2c8", cloudTint: "#fffcf0", cloudShadow: "#8fb6b0", sunDir: [0.58, 0.58, -0.55] as [number, number, number], sunGlow: 0.65, cloudDensity: 0.5 }
      : locationType === "snow_mountain"
      ? { topColor: "#2c76cc", midColor: "#7cbbf0", horizonColor: "#e8f4ff", cloudTint: "#ffffff", cloudShadow: "#a8c6e8", sunDir: [0.55, 0.62, -0.52] as [number, number, number], sunGlow: 0.65, cloudDensity: 0.52 }
      : { topColor: "#3286dc", midColor: "#76c6f2", horizonColor: "#ffe8c6", cloudTint: "#fffaf2", cloudShadow: "#a6b8d8", sunDir: [0.6, 0.62, -0.5] as [number, number, number], sunGlow: 0.72, cloudDensity: 0.54 };
  group.add(buildPaintedSkyDome(cfg));
}

function addNebulaSkyDome(group: THREE.Group): void {
  // Smooth deep-indigo to slate-teal nebula gradient sky dome (never flat solid black/blue!)
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color("#0d1c44") },
      uMid: { value: new THREE.Color("#1a3570") },
      uHor: { value: new THREE.Color("#2a5496") },
      uNebA: { value: new THREE.Color("#3b4fd8") },
      uNebB: { value: new THREE.Color("#0ea5e9") },
    },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vD;
      uniform vec3 uTop, uMid, uHor, uNebA, uNebB;
      void main() {
        float h = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.32, 0.62, h));
        col = mix(col, uTop, smoothstep(0.62, 0.96, h));
        float n1 = pow(max(0.0, sin(vD.x * 3.1 + vD.z * 2.4) * cos(vD.y * 4.0 - 0.6)), 2.0);
        float n2 = pow(max(0.0, cos(vD.x * 2.3 - vD.z * 3.5 + 1.2) * sin(vD.y * 3.2 + 0.9)), 2.0);
        col += uNebA * n1 * 0.22 + uNebB * n2 * 0.16;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), mat);
  dome.userData.noAO = true;
  dome.userData.noInk = true;
  dome.renderOrder = -12;
  group.add(dome);
}

function addDistantRingPeaks(
  group: THREE.Group,
  opts: { count: number; minR: number; maxR: number; minW: number; maxW: number; minH: number; maxH: number; color: string; snowCap?: boolean; rounded?: boolean; seed?: number; baseY?: number }
): void {
  const rand = seededRand(opts.seed ?? 501);
  const geo = opts.rounded
    ? new THREE.SphereGeometry(1, 14, 10).scale(1, 0.65, 1)
    : new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: opts.color, roughness: 0.94, metalness: 0.0 });
  const im = new THREE.InstancedMesh(geo, mat, opts.count);
  im.userData.noAO = true;
  im.userData.noInk = true;
  const snowIm = opts.snowCap
    ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.46, 0.42, 7).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: "#e8f3ff", roughness: 0.85 }), opts.count)
    : null;
  if (snowIm) {
    snowIm.userData.noAO = true;
    snowIm.userData.noInk = true;
  }
  const d = new THREE.Object3D();
  for (let i = 0; i < opts.count; i++) {
    const a = (i / opts.count) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const dist = opts.minR + rand() * (opts.maxR - opts.minR);
    const w = opts.minW + rand() * (opts.maxW - opts.minW);
    const h = opts.minH + rand() * (opts.maxH - opts.minH);
    d.position.set(Math.sin(a) * dist, opts.baseY ?? -1.5, Math.cos(a) * dist);
    d.rotation.set(0, rand() * Math.PI * 2, 0);
    d.scale.set(w, h, w * (0.75 + rand() * 0.45));
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
    snowIm?.setMatrixAt(i, d.matrix);
  }
  im.frustumCulled = false;
  im.instanceMatrix.needsUpdate = true;
  group.add(im);
  if (snowIm) {
    snowIm.frustumCulled = false;
    snowIm.instanceMatrix.needsUpdate = true;
    group.add(snowIm);
  }
}

function addDistantTreelineRing(group: THREE.Group, count: number, minR: number, maxR: number, color: string, heightRange: [number, number], seed: number): void {
  const rand = seededRand(seed);
  const crown = new THREE.IcosahedronGeometry(1, 1).translate(0, 1.0, 0);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
  const im = new THREE.InstancedMesh(crown, mat, count);
  im.userData.noAO = true;
  im.userData.noInk = true;
  const d = new THREE.Object3D();
  const cTmp = new THREE.Color(color);
  const baseHSL = { h: 0, s: 0, l: 0 };
  cTmp.getHSL(baseHSL);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = minR + rand() * (maxR - minR);
    const r = 2.6 + rand() * 2.8;
    const h = heightRange[0] + rand() * (heightRange[1] - heightRange[0]);
    d.position.set(Math.sin(a) * dist, sampleTerrainHeight("rainforest", Math.sin(a) * dist, Math.cos(a) * dist, 42) - 0.4, Math.cos(a) * dist);
    d.rotation.set(0, rand() * 6.28, 0);
    d.scale.set(r, h, r * 0.9);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
    cTmp.setHSL(baseHSL.h + (rand() - 0.5) * 0.025, baseHSL.s, Math.min(0.85, Math.max(0.18, baseHSL.l + (rand() - 0.5) * 0.09)));
    im.setColorAt(i, cTmp);
  }
  im.frustumCulled = false;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  group.add(im);
}

/** Full 360-degree seamless horizon rings for EVERY biome so wide Short/Long shots NEVER look cut off! */
function addHorizonBackdrop(group: THREE.Group, locationType: LocationType): void {
  if (locationType === "metro_city") {
    const rand = seededRand(812);
    const towerGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const innerMat = new THREE.MeshStandardMaterial({ color: "#32457a", roughness: 0.78, metalness: 0.12 });
    const outerMat = new THREE.MeshStandardMaterial({ color: "#223260", roughness: 0.85, metalness: 0.08 });
    const innerN = 40;
    const outerN = 52;
    const imIn = new THREE.InstancedMesh(towerGeo, innerMat, innerN);
    const imOut = new THREE.InstancedMesh(towerGeo, outerMat, outerN);
    const winGeo = new THREE.PlaneGeometry(0.18, 0.09);
    const winMat = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });
    const cyanWinMat = new THREE.MeshBasicMaterial({ color: "#7dd3fc", toneMapped: false });
    const winsY = new THREE.InstancedMesh(winGeo, winMat, innerN * 6);
    const winsC = new THREE.InstancedMesh(winGeo, cyanWinMat, outerN * 4);
    const spireCount = Math.ceil(innerN / 2);
    const spireGeo = new THREE.CylinderGeometry(0.06, 0.18, 5.5, 6).translate(0, 2.75, 0);
    const spires = new THREE.InstancedMesh(spireGeo, new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.4 }), spireCount);
    const d = new THREE.Object3D();
    let wy = 0;
    let wc = 0;
    let sp = 0;

    for (let i = 0; i < innerN; i++) {
      // Leave narrow clear corridor along hero cafe street front (+Z/0) so towers flank & surround 360°!
      const a = (i / innerN) * Math.PI * 2;
      const dist = 30 + rand() * 16;
      const x = Math.sin(a) * dist;
      const z = Math.cos(a) * dist;
      const w = 5.2 + rand() * 5.2;
      const h = 14 + rand() * 22;
      const depth = 4.6 + rand() * 4.2;
      d.position.set(x, 0, z);
      d.rotation.set(0, a, 0);
      d.scale.set(w, h, depth);
      d.updateMatrix();
      imIn.setMatrixAt(i, d.matrix);
      if (i % 2 === 0 && sp < spireCount) {
        d.position.set(x, h, z);
        d.scale.set(1, 0.7 + rand() * 0.9, 1);
        d.updateMatrix();
        spires.setMatrixAt(sp++, d.matrix);
      }
      for (let k = 0; k < 6; k++) {
        d.position.set(x - Math.sin(a) * (depth * 0.52), 3 + rand() * (h - 5), z - Math.cos(a) * (depth * 0.52));
        d.rotation.set(0, a + Math.PI, 0);
        d.scale.set(w * 0.55, 2.1, 1);
        d.updateMatrix();
        winsY.setMatrixAt(wy++, d.matrix);
      }
    }
    for (let i = 0; i < outerN; i++) {
      const a = (i / outerN) * Math.PI * 2 + 0.08;
      const dist = 62 + rand() * 34;
      const x = Math.sin(a) * dist;
      const z = Math.cos(a) * dist;
      const w = 7.5 + rand() * 9.0;
      const h = 24 + rand() * 38;
      const depth = 7.0 + rand() * 6.5;
      d.position.set(x, 0, z);
      d.rotation.set(0, a, 0);
      d.scale.set(w, h, depth);
      d.updateMatrix();
      imOut.setMatrixAt(i, d.matrix);
      for (let k = 0; k < 4; k++) {
        d.position.set(x - Math.sin(a) * (depth * 0.52), 6 + rand() * (h - 9), z - Math.cos(a) * (depth * 0.52));
        d.rotation.set(0, a + Math.PI, 0);
        d.scale.set(w * 0.5, 2.8, 1);
        d.updateMatrix();
        winsC.setMatrixAt(wc++, d.matrix);
      }
    }
    for (const m of [imIn, imOut, winsY, winsC, spires]) {
      m.userData.noAO = true;
      m.userData.noInk = true;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      group.add(m);
    }
    return;
  }

  if (locationType === "castle_fortress") {
    addDistantTreelineRing(group, 64, 34, 62, "#356630", [3.2, 5.8], 102);
    addDistantRingPeaks(group, { count: 28, minR: 72, maxR: 112, minW: 22, maxW: 36, minH: 14, maxH: 26, color: "#52785d", rounded: true, seed: 103, baseY: -2.0 });
    addDistantRingPeaks(group, { count: 22, minR: 108, maxR: 152, minW: 28, maxW: 44, minH: 24, maxH: 48, color: "#68789e", snowCap: true, seed: 104, baseY: -2.5 });
    return;
  }

  if (locationType === "rainforest") {
    addDistantTreelineRing(group, 84, 28, 56, "#215c2d", [4.2, 8.2], 201);
    addDistantRingPeaks(group, { count: 26, minR: 62, maxR: 105, minW: 22, maxW: 36, minH: 16, maxH: 32, color: "#2d6d58", rounded: true, seed: 202, baseY: -2.0 });
    addDistantRingPeaks(group, { count: 20, minR: 98, maxR: 148, minW: 28, maxW: 48, minH: 26, maxH: 52, color: "#4d8294", seed: 203, baseY: -2.5 });
    return;
  }

  if (locationType === "desert") {
    // Stepped 2-tier sandstone canyon mesas + monumental far dunes + subtle pyramid silhouettes
    addDistantRingPeaks(group, { count: 30, minR: 52, maxR: 98, minW: 18, maxW: 32, minH: 6, maxH: 14, color: "#d6a063", rounded: true, seed: 301, baseY: -2.0 });
    const mesaBaseGeo = new THREE.CylinderGeometry(0.84, 1.18, 0.56, 8).translate(0, 0.28, 0);
    const mesaTopGeo = new THREE.CylinderGeometry(0.58, 0.78, 0.44, 7).translate(0, 0.76, 0);
    const mesaBaseMat = new THREE.MeshStandardMaterial({ color: "#b8764b", roughness: 0.94 });
    const mesaTopMat = new THREE.MeshStandardMaterial({ color: "#c98b5b", roughness: 0.9 });
    const mesasBase = new THREE.InstancedMesh(mesaBaseGeo, mesaBaseMat, 18);
    const mesasTop = new THREE.InstancedMesh(mesaTopGeo, mesaTopMat, 18);
    const rand = seededRand(302);
    const d = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const dist = 88 + rand() * 58;
      d.position.set(Math.sin(a) * dist, -1.5, Math.cos(a) * dist);
      d.rotation.set(0, rand() * 6.28, 0);
      d.scale.set(16 + rand() * 14, 14 + rand() * 20, 12 + rand() * 10);
      d.updateMatrix();
      mesasBase.setMatrixAt(i, d.matrix);
      mesasTop.setMatrixAt(i, d.matrix);
    }
    for (const m of [mesasBase, mesasTop]) {
      m.userData.noAO = true;
      m.userData.noInk = true;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      group.add(m);
    }
    // Distant iconic stepped pyramid on the left horizon
    const pyr = new THREE.Mesh(
      new THREE.ConeGeometry(16, 20, 4).translate(0, 10, 0),
      new THREE.MeshStandardMaterial({ color: "#cfa26c", roughness: 0.9 })
    );
    pyr.position.set(-46, -1.0, -96);
    pyr.rotation.y = Math.PI * 0.22;
    pyr.userData.noAO = true;
    group.add(pyr);
    return;
  }

  if (locationType === "snow_mountain") {
    addDistantRingPeaks(group, { count: 28, minR: 48, maxR: 86, minW: 16, maxW: 28, minH: 18, maxH: 36, color: "#7aa2c9", snowCap: true, seed: 401, baseY: -2.0 });
    addDistantRingPeaks(group, { count: 24, minR: 88, maxR: 145, minW: 28, maxW: 48, minH: 34, maxH: 68, color: "#5f85b5", snowCap: true, seed: 402, baseY: -2.5 });
    return;
  }

  if (locationType === "village_market") {
    // Cozy 360° village houses & terracotta roofs + rolling green hills beyond market square
    const rand = seededRand(509);
    const houseGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const roofGeo = new THREE.ConeGeometry(0.84, 0.55, 4).translate(0, 1.26, 0).rotateY(Math.PI / 4);
    const hMat = new THREE.MeshStandardMaterial({ color: "#e6dac6", roughness: 0.88 });
    const rMat = new THREE.MeshStandardMaterial({ color: "#b8503c", roughness: 0.82 });
    const n = 34;
    const hIm = new THREE.InstancedMesh(houseGeo, hMat, n);
    const rIm = new THREE.InstancedMesh(roofGeo, rMat, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const dist = 28 + rand() * 26;
      const w = 4.6 + rand() * 3.4;
      const h = 3.2 + rand() * 2.4;
      d.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
      d.rotation.set(0, a + (rand() - 0.5) * 0.4, 0);
      d.scale.set(w, h, 4.2 + rand() * 2.4);
      d.updateMatrix();
      hIm.setMatrixAt(i, d.matrix);
      rIm.setMatrixAt(i, d.matrix);
    }
    for (const m of [hIm, rIm]) {
      m.userData.noAO = true;
      m.userData.noInk = true;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      group.add(m);
    }
    addDistantTreelineRing(group, 52, 52, 78, "#3e7036", [3.0, 5.2], 510);
    addDistantRingPeaks(group, { count: 22, minR: 84, maxR: 138, minW: 26, maxW: 44, minH: 14, maxH: 30, color: "#608072", rounded: true, seed: 511, baseY: -2.0 });
    return;
  }

  if (locationType === "beach") {
    addDistantRingPeaks(group, { count: 14, minR: 72, maxR: 132, minW: 16, maxW: 32, minH: 8, maxH: 22, color: "#3b8068", rounded: true, seed: 601, baseY: -1.8 });
    return;
  }

  if (locationType === "stormy_sea") {
    // Distant misty volcanic sea stacks breaking the vast ocean horizon
    addDistantRingPeaks(group, { count: 16, minR: 92, maxR: 165, minW: 10, maxW: 26, minH: 8, maxH: 28, color: "#2d4c78", seed: 701, baseY: -2.2 });
  }
}

/** Build stylized @RicksClips3000 terrain + sky dome + horizon silhouettes matching every era biome. */
export function buildTerrainGroup(
  locationType: LocationType,
  opts: { size?: number; segs?: number; seed?: number; frame?: number; oceanMode?: OceanMode } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = `terrain_${locationType}`;
  const size = opts.size ?? 320;
  const segs = opts.segs ?? 92;
  const seed = opts.seed ?? 42;

  addSkyForBiome(g, locationType, opts.oceanMode);

  if (locationType === "outer_space") {
    // Vast multi-module orbital station network (NOT a lonely 42m floating slab!)
    const deckMat = paintedSciFiPanelMat("#526685", [16, 16]);
    const deck = new THREE.Mesh(bevelBox(84, 0.9, 84, 0.14), deckMat);
    deck.position.set(0, -0.45, 0);
    deck.receiveShadow = true;
    g.add(deck);

    const trimMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#0ea5e9",
      emissiveIntensity: 1.5,
      roughness: 0.25,
      toneMapped: false,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: "#7088ab", roughness: 0.4, metalness: 0.35 });
    for (const sx of [-40, 40]) {
      const bar = new THREE.Mesh(bevelBox(0.32, 0.16, 80, 0.04), trimMat);
      bar.position.set(sx, 0.06, 0);
      g.add(bar);
    }
    for (const sz of [-40, 40]) {
      const bar = new THREE.Mesh(bevelBox(80, 0.16, 0.32, 0.04), trimMat);
      bar.position.set(0, 0.06, sz);
      g.add(bar);
    }
    // Extended docking catwalks + giant solar array wings radiating outward
    for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      const wing = new THREE.Group();
      wing.rotation.y = ang;
      const truss = new THREE.Mesh(bevelBox(6.4, 0.45, 34, 0.08), railMat);
      truss.position.set(0, -0.25, -56);
      const pad = new THREE.Mesh(bevelBox(14, 0.65, 14, 0.12), deckMat);
      pad.position.set(0, -0.35, -76);
      const solarL = new THREE.Mesh(bevelBox(18, 0.12, 5.2, 0.03), new THREE.MeshStandardMaterial({ color: "#1d4ed8", emissive: "#0284c7", emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.65 }));
      solarL.position.set(-14, 0.2, -56);
      const solarR = solarL.clone();
      solarR.position.x = 14;
      wing.add(truss, pad, solarL, solarR);
      g.add(wing);
    }
    // Distant background orbital ring + module silhouettes
    const habRing = new THREE.Mesh(new THREE.TorusGeometry(96, 1.4, 8, 64), railMat);
    habRing.rotation.x = Math.PI * 0.42;
    habRing.position.set(0, -18, -18);
    g.add(habRing);
    for (let rx = -14; rx <= 14; rx += 4) {
      const post = new THREE.Mesh(bevelBox(0.16, 1.0, 0.16, 0.03), railMat);
      post.position.set(rx, 0.5, -16.5);
      g.add(post);
    }
    const topRail = new THREE.Mesh(bevelBox(28.4, 0.12, 0.16, 0.03), railMat);
    topRail.position.set(0, 1.0, -16.5);
    g.add(topRail);

    // Rich gradient nebula sky dome instead of flat solid fill!
    addNebulaSkyDome(g);

    // Rotating 360° asteroid belt silhouettes
    const astGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const astMat = new THREE.MeshStandardMaterial({ color: "#4e6185", roughness: 0.88 });
    const asts = new THREE.InstancedMesh(astGeo, astMat, 72);
    const ar = seededRand(919);
    const dAst = new THREE.Object3D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + ar() * 0.1;
      const dist = 68 + ar() * 72;
      dAst.position.set(Math.sin(a) * dist, -8 + ar() * 34, Math.cos(a) * dist);
      dAst.rotation.set(ar() * 3, ar() * 3, ar() * 3);
      dAst.scale.set(0.9 + ar() * 2.4, 0.7 + ar() * 1.9, 0.9 + ar() * 2.2);
      dAst.updateMatrix();
      asts.setMatrixAt(i, dAst.matrix);
    }
    asts.userData.noAO = true;
    asts.frustumCulled = false;
    asts.instanceMatrix.needsUpdate = true;
    g.add(asts);

    // Starfield
    const starCount = 1600;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const rand = seededRand(909);
    const cTmp = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const rad = 120 + rand() * 90;
      starPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = Math.max(-18, rad * Math.cos(ph));
      starPos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
      cTmp.setHSL(0.55 + rand() * 0.14, 0.42, 0.8 + rand() * 0.2);
      starCol[i * 3] = cTmp.r;
      starCol[i * 3 + 1] = cTmp.g;
      starCol[i * 3 + 2] = cTmp.b;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    sGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ size: 0.95, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false })
    );
    stars.userData.noAO = true;
    g.add(stars);

    // Vivid ringed Earth-like planet rising behind lab + second distant moon
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(28, 36, 28),
      new THREE.MeshStandardMaterial({ color: "#3b82f6", emissive: "#1d4ed8", emissiveIntensity: 0.52, roughness: 0.65 })
    );
    planet.position.set(28, 22, -108);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(40, 2.3, 8, 64),
      new THREE.MeshStandardMaterial({ color: "#7dd3fc", emissive: "#0284c7", emissiveIntensity: 0.42, roughness: 0.45 })
    );
    ring.position.copy(planet.position);
    ring.rotation.set(1.18, -0.32, 0.25);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 22, 18),
      new THREE.MeshStandardMaterial({ color: "#cbd5e1", emissive: "#475569", emissiveIntensity: 0.25, roughness: 0.88 })
    );
    moon.position.set(-48, 32, -124);
    g.add(planet, ring, moon);
    return g;
  }

  if (locationType === "stormy_sea") {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#0c2e54", roughness: 1.0 })
    );
    floor.position.y = -4.2;
    g.add(floor);
    addHorizonBackdrop(g, locationType);
    return g;
  }

  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, sampleTerrainHeight(locationType, pos.getX(i), pos.getZ(i), seed));
  }
  geo.computeVertexNormals();

  // Pick crisp painted biome material (ZERO mismatched cobblestone deserts or muddy clay cities!)
  let mat: THREE.Material;
  if (locationType === "desert") {
    mat = paintedSandMat([32, 32]);
  } else if (locationType === "snow_mountain") {
    mat = paintedSnowMat([24, 24]);
  } else if (locationType === "beach") {
    mat = paintedSandMat([26, 26]);
  } else if (locationType === "village_market") {
    mat = paintedCobbleMat([28, 28]);
  } else if (locationType === "metro_city") {
    mat = paintedAsphaltMat([24, 24]);
  } else if (locationType === "castle_fortress") {
    mat = paintedGrassMat("#467834", [32, 32]);
  } else {
    mat = paintedGrassMat("#327530", [32, 32]);
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  g.add(mesh);

  // Add subtle biome-native foreground staging details
  if (locationType === "castle_fortress") {
    // Clean cobblestone courtyard path leading straight to the castle gate
    const path = new THREE.Mesh(bevelBox(6.8, 0.08, 18.0, 0.03), paintedCobbleMat([3, 6]));
    path.position.set(0, 0.02, -4.5);
    path.receiveShadow = true;
    g.add(path);
  } else if (locationType === "metro_city") {
    // Crisp urban crosswalk stripes, road lane dashes & raised tiled sidewalk apron stretching far to horizon
    const sidewalk = new THREE.Mesh(bevelBox(120, 0.16, 8.2, 0.03), paintedCobbleMat([24, 2]));
    sidewalk.position.set(0, 0.04, -7.2);
    sidewalk.receiveShadow = true;
    const curb = new THREE.Mesh(bevelBox(120, 0.18, 0.3, 0.03), new THREE.MeshStandardMaterial({ color: "#9aa6b8", roughness: 0.72 }));
    curb.position.set(0, 0.05, -3.4);
    curb.receiveShadow = true;
    const stripeMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.65 });
    for (let cx = -42; cx <= 42; cx += 4.2) {
      const dash = new THREE.Mesh(bevelBox(2.2, 0.03, 0.22, 0.005), stripeMat);
      dash.position.set(cx, 0.015, 0.6);
      dash.receiveShadow = true;
      g.add(dash);
    }
    const yellowStripe = new THREE.Mesh(
      bevelBox(120, 0.03, 0.16, 0.005),
      new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.6 })
    );
    yellowStripe.position.set(0, 0.015, -2.9);
    g.add(sidewalk, curb, yellowStripe);
  } else if (locationType === "village_market") {
    // Woven earthy cobblestone rug/border trim around market square
    const rug = new THREE.Mesh(bevelBox(8.5, 0.05, 5.5, 0.02), paintedCobbleMat([3, 2]));
    rug.position.set(0, 0.02, -0.8);
    rug.receiveShadow = true;
    g.add(rug);
  }

  addHorizonBackdrop(g, locationType);
  return g;
}

let _softSmokeTex: THREE.CanvasTexture | null = null;
function getSoftPuffTexture(): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  if (_softSmokeTex) return _softSmokeTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,0.9)");
  gr.addColorStop(0.45, "rgba(255,255,255,0.48)");
  gr.addColorStop(0.78, "rgba(255,255,255,0.12)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _softSmokeTex = new THREE.CanvasTexture(c);
  _softSmokeTex.colorSpace = THREE.SRGBColorSpace;
  _softSmokeTex.userData.sharedAsset = true;
  return _softSmokeTex;
}

/** Cinematic weather group: slanted rain streaks, soft smoke clouds, drifting leaves, wispy dust, crisp snow. */
export function buildWeatherGroup(
  kind: WeatherKind,
  frame: number,
  fps = 30,
  opts: {
    center?: [number, number, number];
    camPos?: [number, number, number];
    intensity?: number;
    windSpeed?: number;
    seed?: number;
  } = {}
): THREE.Group | null {
  if (kind === "none") return null;
  const g = new THREE.Group();
  g.name = `weather_${kind}`;
  g.userData.noAO = true;
  g.userData.noInk = true;

  const intensity = Math.max(0.2, Math.min(1.5, opts.intensity ?? 1.0));
  const wind = opts.windSpeed ?? 1.0;
  const t = frame / Math.max(1, fps);
  const cx = opts.center?.[0] ?? 0;
  const cy = opts.center?.[1] ?? 2;
  const cz = opts.center?.[2] ?? 0;
  const camP = opts.camPos;
  const safeFromCam = (px: number, py: number, pz: number, minD = 2.6): boolean => {
    if (!camP) return true;
    return Math.hypot(px - camP[0], py - camP[1], pz - camP[2]) >= minD;
  };
  const rand = seededRand((opts.seed ?? 701) + kind.length * 31);
  const modWrap = (v: number, span: number) => (((v % span) + span) % span) - span * 0.5;

  if (kind === "rain") {
    // Sleek slanted rain streaks placed behind/around heroes (NEVER < 2.2m from camera lens => zero giant white bars!)
    const count = Math.round(360 * intensity);
    const geo = new THREE.CylinderGeometry(0.0048, 0.0026, 0.72, 4);
    const mat = new THREE.MeshBasicMaterial({
      color: "#d4ecff",
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.userData.noAO = true;
    const dummy = new THREE.Object3D();
    const slantZ = Math.atan2(wind * 0.35, 1.0);
    for (let i = 0; i < count; i++) {
      const x0 = (rand() - 0.5) * 20;
      const y0 = rand() * 13;
      const zBack = -0.85 - rand() * 15.5;
      const sp = 0.85 + rand() * 0.45;
      dummy.position.set(
        cx + modWrap(x0 - wind * t * 4.2, 20),
        Math.max(0.2, cy - 0.8 + (((y0 - t * 18.0 * sp) % 13) + 13) % 13),
        cz + zBack
      );
      dummy.rotation.set(0, 0, -slantZ);
      dummy.scale.set(1, 0.8 + rand() * 0.55, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
    return g;
  }

  if (kind === "leaves") {
    // Tumbling tropical diamond leaf instances
    const count = Math.round(110 * intensity);
    const geo = new THREE.PlaneGeometry(0.22, 0.11);
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.userData.noAO = true;
    const dummy = new THREE.Object3D();
    const cTmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const x0 = (rand() - 0.5) * 18;
      const y0 = rand() * 9.5;
      const z0 = (rand() - 0.5) * 16;
      const ph = rand() * 6.28;
      dummy.position.set(
        cx + modWrap(x0 + wind * t * 1.4 + Math.sin(t * 2.2 + ph) * 0.8, 18),
        Math.max(0.25, (((y0 - t * 1.4) % 9.5) + 9.5) % 9.5),
        cz + modWrap(z0 + Math.cos(t * 1.8 + ph) * 0.6, 16)
      );
      dummy.rotation.set(t * 2.8 + ph, t * 2.1 + ph, Math.sin(t * 3.1 + ph) * 1.2);
      dummy.scale.setScalar(0.85 + rand() * 0.55);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      cTmp.setHex([0x4ade80, 0x22c55e, 0xa3e635, 0xfacc15][i % 4]);
      im.setColorAt(i, cTmp);
    }
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im);
    return g;
  }

  if (kind === "battle_smoke" || kind === "dust") {
    // Soft translucent cloud puffs (smoke plumes or desert sand gusts) + tiny embers/motes
    const puffTex = getSoftPuffTexture();
    const puffCount = kind === "battle_smoke" ? 18 : 14;
    for (let i = 0; i < puffCount; i++) {
      const x0 = (rand() - 0.5) * 20;
      const y0 = kind === "battle_smoke" ? 0.8 + rand() * 5.2 : 0.4 + rand() * 2.4;
      const z0 = -3 - rand() * 14;
      const sm = new THREE.SpriteMaterial({
        map: puffTex,
        color: kind === "battle_smoke" ? "#6d6678" : "#f2cfa0",
        transparent: true,
        opacity: kind === "battle_smoke" ? 0.24 : 0.16,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(sm);
      sp.position.set(
        cx + modWrap(x0 + wind * t * (kind === "dust" ? 2.4 : 0.7), 20),
        y0 + (kind === "battle_smoke" ? Math.sin(t * 0.9 + i) * 0.4 : 0),
        cz + z0
      );
      const sz = kind === "battle_smoke" ? 2.8 + rand() * 2.2 : 3.2 + rand() * 2.8;
      sp.scale.set(sz * 1.4, sz * 0.85, 1);
      g.add(sp);
    }
    // Fine crisp ember sparks / sand grains (exclude particles < 2.6m from lens so no blocky squares hit corners!)
    const dotCount = Math.round((kind === "battle_smoke" ? 90 : 120) * intensity);
    const pos = new Float32Array(dotCount * 3);
    let kept = 0;
    for (let i = 0; i < dotCount; i++) {
      const x0 = (rand() - 0.5) * 18;
      const y0 = rand() * 7.5;
      const z0 = (rand() - 0.5) * 16;
      const px = cx + modWrap(x0 + wind * t * (kind === "dust" ? 3.2 : 0.9), 18);
      const py = Math.max(0.2, (y0 + (kind === "battle_smoke" ? t * 1.6 : 0)) % 7.5);
      const pz = cz + modWrap(z0, 16);
      if (!safeFromCam(px, py, pz, 2.8)) continue;
      pos[kept * 3] = px;
      pos[kept * 3 + 1] = py;
      pos[kept * 3 + 2] = pz;
      kept++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos.subarray(0, kept * 3), 3));
    g.add(
      new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          size: kind === "battle_smoke" ? 0.08 : 0.05,
          color: kind === "battle_smoke" ? "#ff9238" : "#ffe0a8",
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          toneMapped: false,
        })
      )
    );
    return g;
  }

  // snow or sparks (also keep out of 2.6m lens bubble!)
  const count = Math.round((kind === "snow" ? 360 : 130) * intensity);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const cTmp = new THREE.Color();
  let kept = 0;
  for (let i = 0; i < count; i++) {
    const x0 = (rand() - 0.5) * 20;
    const y0 = rand() * 12;
    const z0 = (rand() - 0.5) * 18;
    const ph = rand() * 6.28;
    let px: number;
    let py: number;
    let pz: number;
    if (kind === "snow") {
      px = cx + modWrap(x0 + wind * t * 0.9 + Math.sin(t * 1.8 + ph) * 0.5, 20);
      py = Math.max(0.15, (((y0 - t * 1.8) % 12) + 12) % 12);
      pz = cz + modWrap(z0 + Math.cos(t * 1.4 + ph) * 0.4, 18);
      cTmp.setHex(0xffffff);
    } else {
      px = cx + modWrap(x0 + Math.sin(t * 2.4 + ph) * 1.1, 20);
      py = Math.max(0.2, (y0 + t * 1.2) % 9.5);
      pz = cz + modWrap(z0 + Math.cos(t * 2.1 + ph) * 0.9, 18);
      cTmp.setHex(i % 2 === 0 ? 0x38bdf8 : 0xfde047);
    }
    if (!safeFromCam(px, py, pz, 2.6)) continue;
    pos[kept * 3] = px;
    pos[kept * 3 + 1] = py;
    pos[kept * 3 + 2] = pz;
    col[kept * 3] = cTmp.r;
    col[kept * 3 + 1] = cTmp.g;
    col[kept * 3 + 2] = cTmp.b;
    kept++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos.subarray(0, kept * 3), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col.subarray(0, kept * 3), 3));
  const mat = new THREE.PointsMaterial({
    size: kind === "snow" ? 0.11 : 0.08,
    map: getSoftPuffTexture(),
    vertexColors: true,
    transparent: true,
    opacity: kind === "snow" ? 0.85 : 0.8,
    blending: kind === "sparks" ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    toneMapped: kind !== "sparks",
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData.noAO = true;
  pts.frustumCulled = false;
  g.add(pts);
  return g;
}

/** Backward-compatible helper name for legacy callers. */
export function buildWeatherPoints(
  kind: WeatherKind,
  frame: number,
  fps = 30,
  opts: { center?: [number, number, number]; intensity?: number; windSpeed?: number; seed?: number } = {}
): THREE.Group | null {
  return buildWeatherGroup(kind, frame, fps, opts);
}

/** Deterministic lightning pulse [0..1] for stormy shots. */
export function getLightningFlash(frame: number, enabled = false): number {
  if (!enabled) return 0;
  const fMod = ((frame % 48) + 48) % 48;
  if (fMod === 11 || fMod === 25) return 0.95;
  if (fMod === 12 || fMod === 26) return 0.55;
  if (fMod === 13) return 0.25;
  return 0;
}

export interface TerrainAndWeatherProps {
  locationType: LocationType;
  weather?: WeatherKind;
  weatherIntensity?: number;
  windSpeed?: number;
  lightning?: boolean;
  oceanMode?: OceanMode;
  focusCenter?: [number, number, number];
  seed?: number;
  seaWakes?: { c: [number, number]; dir: [number, number]; L: number; B: number; vel: number }[];
}

export const TerrainAndWeather: React.FC<TerrainAndWeatherProps> = ({
  locationType,
  weather = "none",
  weatherIntensity = 0.85,
  windSpeed = 1.0,
  lightning = false,
  oceanMode,
  focusCenter = [0, 0, 0],
  seed = 42,
  seaWakes = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    const root = new THREE.Group();
    root.name = `env_biome_${locationType}_f${frame}`;

    root.add(buildTerrainGroup(locationType, { seed, frame, oceanMode }));

    const hasOcean = locationType === "stormy_sea" || locationType === "beach";
    if (hasOcean) {
      const mode: OceanMode = oceanMode ?? (locationType === "stormy_sea" ? "stormy" : "calm_tropical");
      const preset = OCEAN_PRESETS[mode];
      const seaObj = new Sea(root, preset.waves, { rings: 180, sides: 160, radius: 1400 });
      seaObj.mesh.userData.noAO = true;
      seaObj.mesh.userData.noInk = true;
      seaObj.wakes = seaWakes;
      seaObj.update(frame / Math.max(1, fps), camera, {
        ...preset.colors,
        sun: new THREE.Vector3(0.55, 0.72, 0.42).normalize(),
        sunCol: mode === "stormy" ? "#cbe4ff" : "#fff1cc",
      });
    }

    const wGroup = buildWeatherGroup(weather, frame, fps, {
      center: focusCenter,
      camPos: [camera.position.x, camera.position.y, camera.position.z],
      intensity: weatherIntensity,
      windSpeed,
      seed,
    });
    if (wGroup) root.add(wGroup);

    const flash = getLightningFlash(frame, lightning);
    if (flash > 0) {
      const boltLight = new THREE.DirectionalLight("#dbeafe", 3.6 * flash);
      boltLight.position.set(-18, 32, -16);
      root.add(boltLight);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      root.traverse((obj) => {
        if (obj.userData?.sharedAsset) return;
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, camera, locationType, weather, weatherIntensity, windSpeed, lightning, oceanMode, focusCenter, seed, seaWakes, frame, fps]);

  return null;
};
