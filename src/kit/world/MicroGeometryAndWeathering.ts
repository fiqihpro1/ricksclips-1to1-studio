// Studio v9.0 Ultra-Tactile Micro-Geometry & Lived-In Weathering Kit (@RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV 1:1!)
// Eliminates flat-plane surfaces by giving EVERY world & hero object genuine 3D micro-detail in 1 GPU draw call per layer:
// 1. `buildMicroPebbleScatter`: 600-3,000 discrete 3D angular gravel pebbles / ballast stones / sand chunks via InstancedMesh!
// 2. `buildBeveledCobblestoneStrip`: real individual beveled 3D cobblestone pavers with recessed mortar crevices!
// 3. `buildMicroGrassAndFlowers`: hundreds of 3D grass tufts & tiny wildflower blossoms along curbs, hillsides & rails!
// 4. `buildHexBoltFlangeRow`: real 3D hexagonal bolts + circular washers + subtle downward rust/oil drip decals!
// 5. `buildIndustrialStencilDecal`: razor-sharp lived-in industrial stencils ("PASIR-01", "8 BAR", "NT 7786-02", "2/1", "DRAIN")!
// 6. `buildChainLinkFence`: procedural diamond wire-mesh steel fence + barbed wire top (@BackwardsBrillianceTV Berlin airlift)!
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";

const _v9TexCache = new Map<string, THREE.Material>();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0 || 1337;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PebbleScatterOpts {
  /** World bounds `[minX, maxX]` and `[minZ, maxZ]` where pebbles scatter. */
  xRange: [number, number];
  zRange: [number, number];
  /** Optional elevation function `y(x, z)` so pebbles hug hills, sloped railbeds, or dunes flush (`0.000m`!). */
  yAt?: (x: number, z: number) => number;
  /** Number of 3D pebbles (default 1200; single InstancedMesh draw call -> ultra fast on RTX 4050!). */
  count?: number;
  /** Base pebble radius in metres (default 0.045 -> realistic ballast/gravel stones!). */
  radiusM?: number;
  /** Color palette for natural mineral variety (stone, granite, ochre, slate, sandstone). */
  palette?: string[];
  /** Optional exclusion test returning true to skip placing a pebble (e.g. directly on steel rail heads). */
  exclude?: (x: number, z: number) => boolean;
  seed?: number;
  castShadow?: boolean;
}

/**
 * Real Discrete 3D Gravel / Ballast / Rock Pebble Scatter (`THREE.InstancedMesh` — 1 draw call!):
 * Gives railbeds, dirt roads, snowbanks, and desert trails genuine tactile micro-relief under raking sunlight!
 */
export function buildMicroPebbleScatter(opts: PebbleScatterOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_micro_pebble_scatter";
  const targetCount = Math.max(20, Math.min(3500, opts.count ?? 1200));
  const rand = mulberry32(opts.seed ?? 9011);
  const rBase = opts.radiusM ?? 0.048;
  const palette = (
    opts.palette ?? ["#8f8375", "#72685d", "#a6957e", "#5b554f", "#b69e82", "#695d52"]
  ).map((hex) => new THREE.Color(hex));

  // Faceted irregular pebble geometry (dodecahedron deformed slightly so every stone looks hand-chipped, not spherical!)
  const geo = new THREE.DodecahedronGeometry(rBase, 0);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const n = 0.84 + 0.32 * Math.abs(Math.sin(vx * 37 + vy * 53 + vz * 29));
    p.setXYZ(i, vx * 1.18 * n, vy * 0.62 * n, vz * 0.96 * n);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.92,
    metalness: 0.03,
  });

  const coords: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; col: THREE.Color }> = [];
  const [x0, x1] = opts.xRange;
  const [z0, z1] = opts.zRange;
  let tries = 0;
  while (coords.length < targetCount && tries < targetCount * 3) {
    tries++;
    const x = x0 + rand() * (x1 - x0);
    const z = z0 + rand() * (z1 - z0);
    if (opts.exclude && opts.exclude(x, z)) continue;
    const baseY = opts.yAt ? opts.yAt(x, z) : 0;
    const s = 0.55 + Math.pow(rand(), 1.45) * 1.35;
    const sy = s * (0.45 + rand() * 0.55);
    coords.push({
      x,
      y: baseY + rBase * sy * 0.32,
      z,
      sx: s * (0.85 + rand() * 0.45),
      sy,
      sz: s * (0.82 + rand() * 0.42),
      rx: (rand() - 0.5) * 0.65,
      ry: rand() * Math.PI * 2,
      rz: (rand() - 0.5) * 0.65,
      col: palette[Math.floor(rand() * palette.length)],
    });
  }

  if (!coords.length) return g;
  const inst = new THREE.InstancedMesh(geo, mat, coords.length);
  inst.castShadow = opts.castShadow ?? false;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  coords.forEach((c, idx) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(c.rx, c.ry, c.rz);
    dummy.scale.set(c.sx, c.sy, c.sz);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    inst.setColorAt(idx, c.col);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  return g;
}

export interface CobblestoneStripOpts {
  center: [number, number, number];
  width: number;
  depth: number;
  stoneSize?: [number, number, number];
  gap?: number;
  palette?: string[];
  mortarColor?: string;
  seed?: number;
}

/**
 * Individual Beveled 3D Cobblestone / Paver Block Strip (`@BackwardsBrillianceTV` street & station craft!):
 * Real beveled stones seated over dark mortar so directional sunlight carves crisp shadow lines between every paver!
 */
export function buildBeveledCobblestoneStrip(opts: CobblestoneStripOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_beveled_cobblestones";
  const [cx, cy, cz] = opts.center;
  const [sw, sh, sd] = opts.stoneSize ?? [0.28, 0.075, 0.18];
  const gap = opts.gap ?? 0.022;
  const rand = mulberry32(opts.seed ?? 9022);
  const cols = Math.max(1, Math.floor(opts.width / (sw + gap)));
  const rows = Math.max(1, Math.floor(opts.depth / (sd + gap)));
  const total = Math.min(2600, cols * rows);

  // Dark recessed mortar bed underneath stones
  const mortar = new THREE.Mesh(
    new THREE.BoxGeometry(opts.width, sh * 0.65, opts.depth),
    new THREE.MeshStandardMaterial({ color: opts.mortarColor ?? "#322e2b", roughness: 0.98 })
  );
  mortar.position.set(cx, cy + sh * 0.25, cz);
  mortar.receiveShadow = true;
  g.add(mortar);

  const stoneGeo = bevelBox(sw, sh, sd, Math.min(0.022, sh * 0.3));
  const stoneMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.86, metalness: 0.04 });
  const palette = (
    opts.palette ?? ["#8f887f", "#7e776f", "#a39a8e", "#6d6760", "#958a7c", "#837c75"]
  ).map((h) => new THREE.Color(h));

  const inst = new THREE.InstancedMesh(stoneGeo, stoneMat, total);
  inst.receiveShadow = true;
  inst.castShadow = false;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows && idx < total; r++) {
    const rowOff = (r % 2) * (sw * 0.5);
    for (let c = 0; c < cols && idx < total; c++) {
      const px = cx - opts.width * 0.5 + (c + 0.5) * (sw + gap) + rowOff - (r % 2 ? (sw + gap) * 0.25 : 0);
      const pz = cz - opts.depth * 0.5 + (r + 0.5) * (sd + gap);
      const py = cy + sh * 0.5 + (rand() - 0.5) * 0.012;
      dummy.position.set(px, py, pz);
      dummy.rotation.set((rand() - 0.5) * 0.055, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.055);
      dummy.scale.set(0.94 + rand() * 0.1, 0.92 + rand() * 0.16, 0.94 + rand() * 0.1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      inst.setColorAt(idx, palette[Math.floor(rand() * palette.length)]);
      idx++;
    }
  }
  inst.count = idx;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  return g;
}

export interface MicroGrassOpts {
  xRange: [number, number];
  zRange: [number, number];
  yAt?: (x: number, z: number) => number;
  count?: number;
  bladeHeight?: number;
  grassColors?: string[];
  flowerColors?: string[];
  flowerRatio?: number;
  exclude?: (x: number, z: number) => boolean;
  seed?: number;
}

/**
 * Instanced 3D Grass Tufts & Tiny Wildflower Clusters (`@BackwardsBrillianceTV` lush hillsides & track verges!):
 */
export function buildMicroGrassAndFlowers(opts: MicroGrassOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_micro_grass_flowers";
  const target = Math.max(20, Math.min(1800, opts.count ?? 420));
  const rand = mulberry32(opts.seed ?? 9033);
  const hBase = opts.bladeHeight ?? 0.24;
  const gCols = (opts.grassColors ?? ["#4d7c3f", "#608c47", "#7c8d3f", "#8a7a3a", "#3f6a34"]).map((c) => new THREE.Color(c));
  const fCols = (opts.flowerColors ?? ["#f8fafc", "#fde047", "#c084fc", "#fb923c"]).map((c) => new THREE.Color(c));
  const flowerRatio = opts.flowerRatio ?? 0.14;

  const bladeGeo = new THREE.ConeGeometry(0.032, hBase, 4);
  bladeGeo.translate(0, hBase * 0.5, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88 });
  const flGeo = new THREE.DodecahedronGeometry(0.038, 0);
  const flMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 });

  const pts: Array<{ x: number; y: number; z: number; s: number; rotY: number; col: THREE.Color; flower?: THREE.Color }> = [];
  const [x0, x1] = opts.xRange;
  const [z0, z1] = opts.zRange;
  let tries = 0;
  while (pts.length < target && tries < target * 3) {
    tries++;
    const x = x0 + rand() * (x1 - x0);
    const z = z0 + rand() * (z1 - z0);
    if (opts.exclude && opts.exclude(x, z)) continue;
    const y = opts.yAt ? opts.yAt(x, z) : 0;
    pts.push({
      x,
      y,
      z,
      s: 0.65 + rand() * 0.9,
      rotY: rand() * Math.PI * 2,
      col: gCols[Math.floor(rand() * gCols.length)],
      flower: rand() < flowerRatio ? fCols[Math.floor(rand() * fCols.length)] : undefined,
    });
  }
  if (!pts.length) return g;

  // 3 angled blades per tuft -> lush silhouette in 1 draw call!
  const instB = new THREE.InstancedMesh(bladeGeo, bladeMat, pts.length * 3);
  const flList = pts.filter((p) => p.flower);
  const instF = flList.length ? new THREE.InstancedMesh(flGeo, flMat, flList.length) : null;
  const d = new THREE.Object3D();
  let bi = 0;
  for (const pt of pts) {
    for (let k = 0; k < 3; k++) {
      const ang = pt.rotY + (k * Math.PI * 2) / 3;
      d.position.set(pt.x + Math.cos(ang) * 0.035, pt.y, pt.z + Math.sin(ang) * 0.035);
      d.rotation.set(0.24 * Math.sin(ang), ang, 0.24 * Math.cos(ang));
      d.scale.set(pt.s, pt.s * (0.8 + k * 0.14), pt.s);
      d.updateMatrix();
      instB.setMatrixAt(bi, d.matrix);
      instB.setColorAt(bi, pt.col);
      bi++;
    }
  }
  instB.instanceMatrix.needsUpdate = true;
  if (instB.instanceColor) instB.instanceColor.needsUpdate = true;
  g.add(instB);

  if (instF) {
    flList.forEach((pt, idx) => {
      d.position.set(pt.x, pt.y + hBase * pt.s * 0.95, pt.z);
      d.rotation.set(0, pt.rotY, 0);
      d.scale.setScalar(pt.s * 0.85);
      d.updateMatrix();
      instF.setMatrixAt(idx, d.matrix);
      instF.setColorAt(idx, pt.flower!);
    });
    instF.instanceMatrix.needsUpdate = true;
    if (instF.instanceColor) instF.instanceColor.needsUpdate = true;
    g.add(instF);
  }
  return g;
}

export interface HexBoltSpec {
  pos: [number, number, number];
  /** Outward surface normal direction (bolt head points along this vector!). */
  normal: [number, number, number];
  /** Add subtle weathered downward rust/oil drip streak under this bolt! */
  rustDrip?: boolean;
}

/**
 * Tactile 3D Hexagonal Bolts + Circular Washers + Subtle Rust/Oil Drip Weathering (`@RicksClips3000` hatch & locomotive detail!):
 */
export function buildHexBoltFlangeRow(opts: {
  bolts: HexBoltSpec[];
  radius?: number;
  boltColor?: string;
  washerColor?: string;
  dripLength?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_hex_bolts_weathering";
  if (!opts.bolts.length) return g;
  const r = opts.radius ?? 0.032;
  const hexGeo = new THREE.CylinderGeometry(r, r, r * 0.85, 6);
  const washGeo = new THREE.CylinderGeometry(r * 1.48, r * 1.48, r * 0.24, 14);
  const boltMat = new THREE.MeshStandardMaterial({ color: opts.boltColor ?? "#949eaa", roughness: 0.44, metalness: 0.68 });
  const washMat = new THREE.MeshStandardMaterial({ color: opts.washerColor ?? "#64707d", roughness: 0.56, metalness: 0.55 });

  const instHex = new THREE.InstancedMesh(hexGeo, boltMat, opts.bolts.length);
  const instWash = new THREE.InstancedMesh(washGeo, washMat, opts.bolts.length);
  const yUp = new THREE.Vector3(0, 1, 0);
  const dummy = new THREE.Object3D();
  const q = new THREE.Quaternion();
  const nVec = new THREE.Vector3();

  // Cached procedural rust/oil drip streak material
  const dripMat = getRustDripMat();
  const dripH = opts.dripLength ?? r * 7.5;
  const dripGeo = new THREE.PlaneGeometry(r * 2.1, dripH);

  opts.bolts.forEach((b, idx) => {
    nVec.set(b.normal[0], b.normal[1], b.normal[2]).normalize();
    q.setFromUnitVectors(yUp, nVec);
    // Washer flush on surface
    dummy.position.set(b.pos[0], b.pos[1], b.pos[2]).addScaledVector(nVec, r * 0.12);
    dummy.quaternion.copy(q);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    instWash.setMatrixAt(idx, dummy.matrix);
    // Hex nut seated cleanly on washer
    dummy.position.set(b.pos[0], b.pos[1], b.pos[2]).addScaledVector(nVec, r * 0.52);
    dummy.updateMatrix();
    instHex.setMatrixAt(idx, dummy.matrix);

    if (b.rustDrip) {
      const drip = new THREE.Mesh(dripGeo, dripMat);
      drip.position.set(b.pos[0], b.pos[1] - dripH * 0.45, b.pos[2]).addScaledVector(nVec, 0.006);
      drip.lookAt(drip.position.clone().add(nVec));
      g.add(drip);
    }
  });
  instHex.instanceMatrix.needsUpdate = true;
  instWash.instanceMatrix.needsUpdate = true;
  g.add(instWash, instHex);
  return g;
}

function getRustDripMat(): THREE.MeshBasicMaterial {
  const key = "v90_rust_drip_decal";
  const hit = _v9TexCache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: "#7c3a1d", transparent: true, opacity: 0.42, depthWrite: false });
    fb.userData.sharedAsset = true;
    _v9TexCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 192;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 6, 0, 184);
  grad.addColorStop(0, "rgba(92, 42, 18, 0.72)");
  grad.addColorStop(0.35, "rgba(138, 62, 24, 0.44)");
  grad.addColorStop(0.75, "rgba(120, 56, 22, 0.16)");
  grad.addColorStop(1, "rgba(120, 56, 22, 0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(18, 6);
  ctx.quadraticCurveTo(32, 0, 46, 6);
  ctx.quadraticCurveTo(40, 96, 35, 182);
  ctx.quadraticCurveTo(32, 188, 29, 182);
  ctx.quadraticCurveTo(24, 96, 18, 6);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  mat.userData.sharedAsset = true;
  _v9TexCache.set(key, mat);
  return mat;
}

/**
 * Razor-Sharp Industrial Stencil / Serial Plaque Decal (`@RicksClips3000` "NT 7786-02", "2/1", "UNDER PRESSURE", "8 BAR"):
 */
export function buildIndustrialStencilDecal(opts: {
  line1: string;
  line2?: string;
  pos: [number, number, number];
  rot?: [number, number, number];
  width?: number;
  height?: number;
  fg?: string;
  bg?: string;
  border?: string;
}): THREE.Mesh {
  const key = `v90_stencil_${opts.line1}_${opts.line2 ?? ""}_${opts.fg ?? ""}_${opts.bg ?? ""}_${opts.border ?? ""}`;
  let mat = _v9TexCache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!mat) {
    if (typeof document === "undefined") {
      mat = new THREE.MeshBasicMaterial({ color: opts.bg && opts.bg !== "transparent" ? opts.bg : opts.fg ?? "#f8fafc", transparent: !opts.bg || opts.bg === "transparent" });
    } else {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 192;
      const g = c.getContext("2d")!;
      const hasBg = Boolean(opts.bg && opts.bg !== "transparent");
      if (hasBg) {
        g.fillStyle = opts.bg!;
        g.fillRect(0, 0, 512, 192);
      }
      if (opts.border) {
        g.strokeStyle = opts.border;
        g.lineWidth = 10;
        g.strokeRect(8, 8, 496, 176);
      }
      // Subtle industrial wear speckles
      g.fillStyle = opts.fg ?? "#f1f5f9";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = opts.line2 ? "900 58px 'Arial Black', Arial, sans-serif" : "900 76px 'Arial Black', Arial, sans-serif";
      g.fillText(opts.line1, 256, opts.line2 ? 68 : 98, 464);
      if (opts.line2) {
        g.font = "800 38px Arial, sans-serif";
        g.fillText(opts.line2, 256, 134, 464);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.userData.sharedAsset = true;
      mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: !hasBg,
        depthWrite: hasBg,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
    }
    mat.userData.sharedAsset = true;
    _v9TexCache.set(key, mat);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(opts.width ?? 0.65, opts.height ?? 0.24), mat);
  mesh.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  mesh.name = `stencil_${opts.line1}`;
  return mesh;
}

/**
 * Procedural Diamond Wire-Mesh Chain-Link Fence + Galvanized Posts + Barbed Wire (`@BackwardsBrillianceTV` airfield depth!):
 */
export function buildChainLinkFence(opts: {
  length: number;
  height?: number;
  pos?: [number, number, number];
  rotY?: number;
  barbedTop?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_chain_link_fence";
  const [px, py, pz] = opts.pos ?? [0, 0, 0];
  g.position.set(px, py, pz);
  g.rotation.y = opts.rotY ?? 0;
  const h = opts.height ?? 2.35;
  const len = opts.length;

  const postMat = new THREE.MeshStandardMaterial({ color: "#8c96a4", roughness: 0.48, metalness: 0.65 });
  const postStep = 2.8;
  const nPosts = Math.max(2, Math.round(len / postStep) + 1);
  for (let i = 0; i < nPosts; i++) {
    const x = -len * 0.5 + (i / (nPosts - 1)) * len;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, h, 8), postMat);
    post.position.set(x, h * 0.5, 0);
    post.castShadow = true;
    g.add(post);
    if (opts.barbedTop) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.52, 6), postMat);
      arm.position.set(x, h + 0.22, 0.14);
      arm.rotation.x = 0.58;
      g.add(arm);
    }
  }
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 8).rotateZ(Math.PI / 2), postMat);
  topRail.position.set(0, h - 0.04, 0);
  g.add(topRail);

  const wireMat = getChainLinkWireMat(len, h);
  const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.08), wireMat);
  meshPanel.position.set(0, h * 0.5, 0);
  g.add(meshPanel);

  if (opts.barbedTop) {
    for (let s = 0; s < 3; s++) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, len, 6).rotateZ(Math.PI / 2), postMat);
      wire.position.set(0, h + 0.14 + s * 0.14, 0.08 + s * 0.09);
      g.add(wire);
    }
  }
  return g;
}

function getChainLinkWireMat(len: number, h: number): THREE.MeshStandardMaterial {
  const key = `v90_chainlink_${Math.round(len)}x${Math.round(h * 10)}`;
  const hit = _v9TexCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: "#475569", transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    fb.userData.sharedAsset = true;
    _v9TexCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(128, 128);
  ctx.moveTo(128, 0); ctx.lineTo(0, 128);
  ctx.moveTo(-64, 64); ctx.lineTo(64, 192);
  ctx.moveTo(64, -64); ctx.lineTo(192, 64);
  ctx.stroke();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(4, Math.round(len * 4.5)), Math.max(4, Math.round(h * 4.5)));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.45,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  mat.userData.sharedAsset = true;
  _v9TexCache.set(key, mat);
  return mat;
}
