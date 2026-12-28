// Studio v9.0 Granular Sand/Dust Particle Stream, Dynamic Destruction Debris & Planar Glossy Reflections!
// Closes the micro-physics gap vs @SegmentZero (volumetric sand + dust puffs + planar reflections) & @BackwardsBrillianceTV (splintering wood/rubble/rubber debris)!
import * as THREE from "three";

const _dustTexCache: { tex?: THREE.CanvasTexture } = {};

function getSoftDustTexture(): THREE.CanvasTexture | null {
  if (_dustTexCache.tex) return _dustTexCache.tex;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const rad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  rad.addColorStop(0, "rgba(255,244,214,0.88)");
  rad.addColorStop(0.45, "rgba(235,214,170,0.48)");
  rad.addColorStop(1, "rgba(218,192,145,0.0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  _dustTexCache.tex = tex;
  return tex;
}

export interface GranularSandStreamOpts {
  /** World or local origin where sand starts pouring / spraying. */
  origin: [number, number, number];
  /** Target impact point where sand strikes (rail nip, brass sand hopper, ground). */
  target: [number, number, number];
  frame: number;
  /** Number of discrete instanced 3D sand grains (default 360; 1 draw call!). */
  grainCount?: number;
  /** Stream core thickness (default 0.048m for bucket pour, 0.032m for nozzle jet). */
  streamRadius?: number;
  /** Render translucent dust puff cloud blooming right at impact point (default true). */
  impactDust?: boolean;
  /** Render small resting mound of accumulated sand grains right around impact point. */
  impactMound?: boolean;
  /** Palette of natural quartz/silica sand grains. */
  palette?: string[];
  /** Bounce spread velocity along X/Z after impact (e.g. backward along rail!). */
  bounceDir?: [number, number, number];
  seed?: number;
}

/**
 * Volumetric Granular Sand Stream + 360-600 Instanced Bouncing 3D Sand Grains + Impact Dust Puffs!
 * Replaces crude floating spheres with genuine tactile sand flow matching @SegmentZero's 5.1M train Short!
 */
export function buildGranularSandStream(opts: GranularSandStreamOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_granular_sand_stream";
  const frame = opts.frame;
  const seed = opts.seed ?? 73;
  const o = new THREE.Vector3(...opts.origin);
  const t = new THREE.Vector3(...opts.target);
  const dir = t.clone().sub(o);
  const dist = Math.max(0.08, dir.length());
  const rStream = opts.streamRadius ?? 0.044;

  // 1. Sculpted Organic Tapered Volumetric Sand Core Stream (wobbles slightly with flow!)
  const mid = o.clone().lerp(t, 0.5);
  mid.x += Math.sin(frame * 0.35 + seed) * 0.015;
  mid.z += Math.cos(frame * 0.28 + seed) * 0.012;
  const curve = new THREE.CatmullRomCurve3([o, mid, t]);
  const streamGeo = new THREE.TubeGeometry(curve, 14, rStream, 10, false);
  const streamMat = new THREE.MeshStandardMaterial({
    color: "#e8c474",
    roughness: 0.94,
    metalness: 0.02,
    transparent: true,
    opacity: 0.84,
  });
  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  g.add(streamMesh);

  // 2. 360-600 Discrete Instanced 3D Quartz Sand Grains (falling along stream + bouncing radially on impact!)
  const count = Math.max(60, Math.min(800, opts.grainCount ?? 360));
  const grainGeo = new THREE.DodecahedronGeometry(Math.max(0.011, rStream * 0.36), 0);
  const grainMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88, metalness: 0.05 });
  const palette = (
    opts.palette ?? ["#f4d58d", "#e3b963", "#cfa04d", "#f9e4ad", "#b8893c", "#ebd088"]
  ).map((hex) => new THREE.Color(hex));

  const inst = new THREE.InstancedMesh(grainGeo, grainMat, count);
  const dummy = new THREE.Object3D();
  const bounce = new THREE.Vector3(...(opts.bounceDir ?? [0, 0.25, 0]));

  for (let i = 0; i < count; i++) {
    const hash1 = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    const hash2 = Math.abs(Math.sin(i * 39.346 + seed * 11.135) * 24634.6345) % 1;
    const hash3 = Math.abs(Math.sin(i * 73.156 + seed * 52.235) * 19283.1234) % 1;
    // Cycle u in [0..1): 0..0.68 falling down stream, 0.68..1.0 bouncing & scattering off impact surface!
    const u = ((frame * (0.075 + hash1 * 0.05) + hash2) % 1 + 1) % 1;
    if (u < 0.68) {
      const f = u / 0.68;
      const spread = rStream * (0.65 + f * 1.45);
      const ang = hash3 * Math.PI * 2 + f * 4.0;
      const pt = curve.getPointAt(f);
      dummy.position.set(
        pt.x + Math.cos(ang) * spread * hash1,
        pt.y + (hash2 - 0.5) * 0.025,
        pt.z + Math.sin(ang) * spread * hash1
      );
      dummy.scale.setScalar(0.65 + hash3 * 0.75);
    } else {
      const b = (u - 0.68) / 0.32;
      const ang = hash3 * Math.PI * 2;
      const rad = (0.04 + b * (0.28 + dist * 0.16)) * (0.55 + hash1 * 0.75);
      const arcY = Math.sin(b * Math.PI) * (0.12 + hash2 * 0.18);
      dummy.position.set(
        t.x + Math.cos(ang) * rad + bounce.x * b,
        t.y + arcY + bounce.y * b * (1 - b),
        t.z + Math.sin(ang) * rad + bounce.z * b
      );
      dummy.scale.setScalar((1 - b * 0.45) * (0.6 + hash2 * 0.7));
    }
    dummy.rotation.set(frame * 0.2 + i, i * 1.3, frame * 0.15 + i * 0.7);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, palette[i % palette.length]);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);

  // 3. Feathered Volumetric Silica Dust Puffs right at the impact point!
  if (opts.impactDust !== false) {
    const dustTex = getSoftDustTexture();
    const dustGeo = new THREE.PlaneGeometry(1, 1);
    for (let p = 0; p < 7; p++) {
      const u = ((frame * 0.045 + p / 7) % 1 + 1) % 1;
      const puffMat = new THREE.MeshBasicMaterial({
        map: dustTex ?? undefined,
        color: "#f4dfb3",
        transparent: true,
        opacity: Math.sin(u * Math.PI) * 0.56,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const puff = new THREE.Mesh(dustGeo, puffMat);
      const ang = p * 2.1 + u * 0.8;
      puff.position.set(
        t.x + Math.cos(ang) * u * 0.24 + bounce.x * u * 0.55,
        t.y + 0.05 + u * 0.28,
        t.z + Math.sin(ang) * u * 0.18 + bounce.z * u * 0.35
      );
      puff.scale.setScalar(0.18 + u * 0.42);
      g.add(puff);
    }
  }

  // 4. Optional Tactile Resting Sand Mound around impact point
  if (opts.impactMound) {
    const mound = new THREE.Mesh(
      new THREE.ConeGeometry(rStream * 3.8, rStream * 2.1, 14),
      new THREE.MeshStandardMaterial({ color: "#dcb360", roughness: 0.96 })
    );
    mound.position.set(t.x, t.y + rStream * 0.9, t.z);
    g.add(mound);
  }
  return g;
}

export type DebrisKind = "wood_splinters" | "brick_rubble" | "rubber_shreds" | "snow_spray" | "metal_shards";

export interface DestructionDebrisOpts {
  kind: DebrisKind;
  origin: [number, number, number];
  /** Frame when impact / explosion begins. */
  fStart: number;
  frame: number;
  floorY?: number;
  count?: number;
  /** Primary burst velocity direction `[vx, vy, vz]` in m/s. */
  burstVel?: [number, number, number];
  spread?: number;
  seed?: number;
}

/**
 * Deterministic 3D Destruction & Debris Burst FX (`@BackwardsBrillianceTV` splintering buffer stop / wall rubble / tire shreds!):
 * Frame-pure parabolic physics + spin + ground resting piles in 1 GPU InstancedMesh draw call!
 */
export function buildDestructionDebrisFX(opts: DestructionDebrisOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = `v90_debris_${opts.kind}`;
  const df = opts.frame - opts.fStart;
  if (df < 0) return g;
  const tSec = df / 30;
  const count = Math.max(12, Math.min(240, opts.count ?? 64));
  const seed = opts.seed ?? 9044;
  const floorY = opts.floorY ?? 0;
  const [ox, oy, oz] = opts.origin;
  const [bvx, bvy, bvz] = opts.burstVel ?? [2.8, 3.2, 0.8];
  const spread = opts.spread ?? 2.2;

  let geo: THREE.BufferGeometry;
  let palette: THREE.Color[];
  let roughness = 0.86;
  let metalness = 0.05;

  if (opts.kind === "wood_splinters") {
    geo = new THREE.BoxGeometry(0.32, 0.045, 0.055);
    palette = ["#9c6638", "#b87f47", "#7c4c26", "#c4382c", "#d6a468"].map((c) => new THREE.Color(c));
  } else if (opts.kind === "brick_rubble") {
    geo = new THREE.DodecahedronGeometry(0.11, 0);
    palette = ["#a65441", "#8c4234", "#c9baa6", "#7a7067", "#b6684f"].map((c) => new THREE.Color(c));
  } else if (opts.kind === "rubber_shreds") {
    geo = new THREE.DodecahedronGeometry(0.055, 0);
    palette = ["#23262d", "#323740", "#191c22", "#474c56"].map((c) => new THREE.Color(c));
    roughness = 0.92;
  } else if (opts.kind === "snow_spray") {
    geo = new THREE.IcosahedronGeometry(0.075, 0);
    palette = ["#ffffff", "#edf5ff", "#dce9f8"].map((c) => new THREE.Color(c));
    roughness = 0.94;
  } else {
    geo = new THREE.TetrahedronGeometry(0.075, 0);
    palette = ["#94a3b8", "#f59e0b", "#64748b", "#fde047"].map((c) => new THREE.Color(c));
    roughness = 0.38;
    metalness = 0.72;
  }

  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness, metalness });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const grav = 9.8;

  for (let i = 0; i < count; i++) {
    const h1 = (Math.abs(Math.sin(i * 17.13 + seed * 3.1) * 43758.5) % 1) - 0.5;
    const h2 = Math.abs(Math.sin(i * 31.71 + seed * 7.3) * 23421.6) % 1;
    const h3 = (Math.abs(Math.sin(i * 53.37 + seed * 11.9) * 19384.2) % 1) - 0.5;
    const vx = bvx + h1 * spread * 2.0;
    const vy = bvy * (0.45 + h2 * 1.15);
    const vz = bvz + h3 * spread * 1.8;

    // Exact flight time until first floor contact; settle cleanly on ground afterwards!
    const disc = Math.max(0, vy * vy + 2 * grav * Math.max(0.02, oy - floorY));
    const tLand = (vy + Math.sqrt(disc)) / grav;
    const tAir = Math.min(tSec, tLand);
    const slideT = Math.max(0, Math.min(0.45, tSec - tLand));
    const px = ox + vx * tAir + vx * 0.25 * slideT;
    const py = Math.max(floorY + 0.035, oy + vy * tAir - 0.5 * grav * tAir * tAir);
    const pz = oz + vz * tAir + vz * 0.25 * slideT;

    dummy.position.set(px, py, pz);
    const spinStop = tSec < tLand ? tSec : tLand;
    dummy.rotation.set(h1 * 6 + spinStop * 8 * (h2 + 0.3), h3 * 6 + spinStop * 6, spinStop * 7 * h1);
    const sc = 0.55 + h2 * 0.9;
    dummy.scale.set(sc * (opts.kind === "wood_splinters" ? 1.3 : 1), sc * (opts.kind === "rubber_shreds" ? 0.55 : 1), sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, palette[i % palette.length]);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  return g;
}

/**
 * Calibrated Glossy / Wet Reflective Floor Plane + Interior Bounce Probe (`@SegmentZero` kitchen-tile & wet-rail sheen!):
 * High-clearcoat low-roughness PBR slab with crisp HDRI specular reflection + optional warm/cool fill bounce light!
 */
export function buildPlanarGlossyFloor(opts: {
  width: number;
  depth: number;
  pos?: [number, number, number];
  color?: string;
  roughness?: number;
  clearcoat?: number;
  bounceColor?: string;
  bounceIntensity?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_planar_glossy_floor";
  const [px, py, pz] = opts.pos ?? [0, 0, 0];
  g.position.set(px, py, pz);
  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.color ?? "#c8d2dc",
    roughness: opts.roughness ?? 0.12,
    metalness: 0.12,
    clearcoat: opts.clearcoat ?? 0.95,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    envMapIntensity: 1.55,
  });
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(opts.width, opts.depth), mat);
  slab.rotation.x = -Math.PI / 2;
  slab.receiveShadow = true;
  g.add(slab);

  if ((opts.bounceIntensity ?? 0) > 0) {
    const bounce = new THREE.PointLight(opts.bounceColor ?? "#ffedd5", opts.bounceIntensity ?? 4.5, 14, 1.6);
    bounce.position.set(0, 1.4, 0);
    g.add(bounce);
  }
  return g;
}
