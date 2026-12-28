// Studio v9.5 Unified Micro + Macro Atmospheric Particle & VFX Kit
// (@BackwardsBrillianceTV × @SegmentZero × @RicksClips3000 1:1 Visual Scale Density!)
// Covers BOTH extremes of world craft:
// - MICRO-PARTICLES: Sunlit drifting dust motes/pollen, tumbling windblown autumn leaf flecks,
//   rising glowing chimney/locomotive embers & concentric wet-ground rain splash ripples.
// - MACRO-PARTICLES: Multi-layer turbulent billowing smoke/steam plumes (sunlit cumulus core + coal-soot curls),
//   massive racing-train/vehicle ground dust wakes & volumetric blast/crash shockwave cloud rings!
import * as THREE from "three";

function hash01(seed: number, i: number): number {
  const x = Math.sin(seed * 91.7 + i * 269.5) * 43758.5453;
  return x - Math.floor(x);
}

let _cumulusLightTex: THREE.CanvasTexture | null = null;
let _cumulusDarkTex: THREE.CanvasTexture | null = null;
let _dustTex: THREE.CanvasTexture | null = null;

function makeCloudSpriteTex(inner: string, mid: string, outer: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const lobes = [
    [128, 126, 94, 0.78],
    [88, 120, 68, 0.62],
    [168, 122, 66, 0.6],
    [128, 86, 68, 0.72],
    [104, 156, 62, 0.45],
    [154, 152, 58, 0.42],
  ];
  for (const [x, y, r, a] of lobes) {
    const gr = g.createRadialGradient(x, y - r * 0.16, r * 0.08, x, y, r);
    gr.addColorStop(0, inner.replace("ALPHA", a.toFixed(2)));
    gr.addColorStop(0.52, mid.replace("ALPHA", (a * 0.65).toFixed(2)));
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  return tex;
}

function getCumulusLightTex(): THREE.CanvasTexture | null {
  if (!_cumulusLightTex) {
    _cumulusLightTex = makeCloudSpriteTex(
      "rgba(255,253,248,ALPHA)",
      "rgba(232,238,247,ALPHA)",
      "rgba(195,208,226,0)"
    );
  }
  return _cumulusLightTex;
}

function getCumulusDarkTex(): THREE.CanvasTexture | null {
  if (!_cumulusDarkTex) {
    _cumulusDarkTex = makeCloudSpriteTex(
      "rgba(116,120,130,ALPHA)",
      "rgba(78,84,96,ALPHA)",
      "rgba(52,58,70,0)"
    );
  }
  return _cumulusDarkTex;
}

function getDustWakeTex(): THREE.CanvasTexture | null {
  if (!_dustTex) {
    _dustTex = makeCloudSpriteTex(
      "rgba(235,204,162,ALPHA)",
      "rgba(198,158,114,ALPHA)",
      "rgba(165,126,88,0)"
    );
  }
  return _dustTex;
}

/**
 * MICRO-PARTICLE #1: Sunlit drifting golden canyon dust motes / indoor light-beam floaters.
 * Uses a single InstancedMesh for near-zero GPU cost on RTX 4050!
 */
export function buildAmbientDustMotes(opts: {
  center: [number, number, number];
  span: [number, number, number];
  frame: number;
  count?: number;
  color?: string;
  size?: number;
  seed?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "micro_ambient_dust_motes";
  const count = opts.count ?? 90;
  const seed = opts.seed ?? 401;
  const sz = opts.size ?? 0.011;
  const [cx, cy, cz] = opts.center;
  const [sx, sy, szSpan] = opts.span;

  const geo = new THREE.SphereGeometry(sz, 6, 5);
  const mat = new THREE.MeshBasicMaterial({
    color: opts.color ?? "#fef3c7",
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    toneMapped: false,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const t = opts.frame * 0.022;

  for (let i = 0; i < count; i++) {
    const rx = (hash01(seed, i * 3 + 1) - 0.5) * sx;
    const ry = (hash01(seed, i * 3 + 2) - 0.5) * sy;
    const rz = (hash01(seed, i * 3 + 3) - 0.5) * szSpan;
    const ph = hash01(seed, i * 5 + 7) * Math.PI * 2;
    const dx = Math.sin(t * 0.8 + ph) * 0.45 + ((t * 0.35 + hash01(seed, i) * sx) % sx) - sx * 0.5;
    const xWrap = ((rx + dx + sx * 1.5) % sx) - sx * 0.5;
    const yDrift = ry + Math.sin(t * 1.15 + ph * 1.3) * 0.24;
    const zDrift = rz + Math.cos(t * 0.75 + ph) * 0.28;
    const pulse = 0.55 + 0.65 * Math.abs(Math.sin(t * 1.8 + ph));
    dummy.position.set(cx + xWrap, cy + yDrift, cz + zDrift);
    dummy.rotation.set(t + ph, t * 0.7 + ph, 0);
    dummy.scale.setScalar(pulse);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  g.add(inst);
  return g;
}

/**
 * MICRO-PARTICLE #2: Windblown tumbling autumn leaf flecks gliding gently across canyon/park breeze currents!
 */
export function buildWindLeafFlecks(opts: {
  center: [number, number, number];
  span: [number, number, number];
  frame: number;
  count?: number;
  palette?: string[];
  seed?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "micro_wind_leaf_flecks";
  const count = opts.count ?? 36;
  const seed = opts.seed ?? 509;
  const [cx, cy, cz] = opts.center;
  const [sx, sy, szSpan] = opts.span;
  const palette = opts.palette ?? ["#d97724", "#c44d25", "#e3a23c", "#9c3b1e", "#6b823c"];

  const shape = new THREE.Shape();
  shape.moveTo(0, -0.055);
  shape.quadraticCurveTo(0.042, 0, 0, 0.068);
  shape.quadraticCurveTo(-0.042, 0, 0, -0.055);
  const geo = new THREE.ShapeGeometry(shape, 4);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const t = opts.frame * 0.033;

  for (let i = 0; i < count; i++) {
    const u = (t * (0.14 + hash01(seed, i + 10) * 0.1) + hash01(seed, i)) % 1;
    const ph = hash01(seed, i * 7 + 3) * Math.PI * 2;
    const x = cx + sx * (0.5 - u);
    const y = cy + (hash01(seed, i * 3 + 2) - 0.5) * sy + Math.sin(t * 2.4 + ph) * 0.42 - u * 0.85;
    const z = cz + (hash01(seed, i * 3 + 4) - 0.5) * szSpan + Math.cos(t * 1.9 + ph) * 0.35;
    dummy.position.set(x, Math.max(0.18, y), z);
    dummy.rotation.set(t * 2.6 + ph, t * 3.1 + ph, Math.sin(t * 2.2 + ph) * 1.1);
    const sc = 0.75 + hash01(seed, i + 90) * 0.65;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.set(palette[i % palette.length]);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);
  return g;
}

/**
 * MICRO-PARTICLE #3: Rising glowing orange-gold embers swirling out of locomotive smokestacks & chimneys!
 */
export function buildRisingEmbers(opts: {
  origin: [number, number, number];
  frame: number;
  count?: number;
  driftX?: number;
  riseY?: number;
  seed?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "micro_rising_embers";
  const count = opts.count ?? 22;
  const seed = opts.seed ?? 613;
  const [ox, oy, oz] = opts.origin;
  const driftX = opts.driftX ?? -3.2;
  const riseY = opts.riseY ?? 2.6;

  const geo = new THREE.OctahedronGeometry(0.026, 0);
  const matHot = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.8, 0.35), toneMapped: false });
  const inst = new THREE.InstancedMesh(geo, matHot, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const u = (opts.frame * 0.048 + hash01(seed, i)) % 1;
    const swirl = u * 6.5 + hash01(seed, i + 40) * Math.PI * 2;
    const spread = 0.08 + u * 0.52;
    dummy.position.set(
      ox + u * driftX + Math.cos(swirl) * spread,
      oy + u * riseY + Math.sin(swirl * 0.7) * 0.14,
      oz + Math.sin(swirl) * spread
    );
    const life = Math.sin(u * Math.PI) * (1 - u * 0.45);
    dummy.scale.setScalar(Math.max(0.01, life * (0.7 + hash01(seed, i + 80) * 0.7)));
    dummy.rotation.set(swirl, swirl * 0.6, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  g.add(inst);
  return g;
}

/**
 * MICRO-PARTICLE #4: Concentric expanding water-impact rain splash rings & micro droplet crowns!
 */
export function buildRainSplashRings(opts: {
  xRange: [number, number];
  zRange: [number, number];
  y: number;
  frame: number;
  count?: number;
  seed?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "micro_rain_splash_rings";
  const count = opts.count ?? 22;
  const seed = opts.seed ?? 719;
  const ringGeo = new THREE.RingGeometry(0.045, 0.064, 16);
  ringGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < count; i++) {
    const period = 14 + (i % 7) * 2;
    const cycle = Math.floor((opts.frame + i * 5) / period);
    const u = ((opts.frame + i * 5) % period) / period;
    const rx = opts.xRange[0] + hash01(seed + cycle * 3, i * 2 + 1) * (opts.xRange[1] - opts.xRange[0]);
    const rz = opts.zRange[0] + hash01(seed + cycle * 3, i * 2 + 2) * (opts.zRange[1] - opts.zRange[0]);
    const opacity = (1 - u) * 0.58;
    if (opacity < 0.05) continue;
    const mat = new THREE.MeshBasicMaterial({
      color: "#bae6fd",
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(ringGeo, mat);
    ring.position.set(rx, opts.y + 0.008, rz);
    ring.scale.setScalar(0.45 + u * 2.1);
    g.add(ring);
  }
  return g;
}

/**
 * MACRO-PARTICLE #1: Massive Multi-Layer Turbulent Billowing Smoke/Steam Plume!
 * Combines sunlit cumulus core + swirling dark coal-soot underside + buoyant upward curl
 * matching @SegmentZero & @BackwardsBrillianceTV flagship locomotive/chimney/ship smoke!
 */
export function buildMacroBillowingPlume(opts: {
  origin: [number, number, number];
  frame: number;
  count?: number;
  driftX?: number;
  riseY?: number;
  scale?: number;
  sootRatio?: number;
  tintLight?: string;
  tintDark?: string;
  withEmbers?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "macro_billowing_plume";
  const count = opts.count ?? 20;
  const driftX = opts.driftX ?? -6.4;
  const riseY = opts.riseY ?? 2.85;
  const sc = opts.scale ?? 1.15;
  const soot = opts.sootRatio ?? 0.34;
  const [ox, oy, oz] = opts.origin;
  const lightTex = getCumulusLightTex();
  const darkTex = getCumulusDarkTex();

  for (let i = 0; i < count; i++) {
    const u = (opts.frame * 0.032 + i / count) % 1;
    const env = Math.pow(Math.sin(u * Math.PI), 0.78);
    if (env < 0.05) continue;
    const isSoot = (i % 3 === 0) && soot > 0.05;
    // Accelerating buoyant rise near chimney exit, then sweeping wind-sheared expansion!
    const x = ox + Math.pow(u, 1.18) * driftX + Math.sin(u * 5.2 + i * 1.1) * 0.24 * sc;
    const y = oy + Math.pow(u, 0.76) * riseY + (isSoot ? -0.14 * sc : 0.1 * sc) + Math.cos(u * 4.4 + i) * 0.16 * sc;
    const z = oz + Math.sin(u * 3.9 + i * 2.3) * (0.2 + u * 0.45) * sc;
    const r = (0.48 + Math.pow(u, 0.85) * 2.35) * sc * (isSoot ? 0.88 : 1.06);

    const tex = isSoot ? darkTex : lightTex;
    const opacity = env * (isSoot ? 0.46 * Math.min(1, soot * 2.2) : 0.62);
    if (tex) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: isSoot ? (opts.tintDark ?? "#7c8496") : (opts.tintLight ?? "#fffdf7"),
        transparent: true,
        opacity,
        depthWrite: false,
        rotation: i * 1.15 + u * (isSoot ? -1.4 : 1.15),
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      sp.scale.set(r * 1.32, r * 0.96, 1);
      g.add(sp);
    }
  }
  if (opts.withEmbers) {
    g.add(
      buildRisingEmbers({
        origin: [ox, oy + 0.08, oz],
        frame: opts.frame,
        count: 18,
        driftX: driftX * 0.55,
        riseY: riseY * 0.85,
      })
    );
  }
  return g;
}

/**
 * MACRO-PARTICLE #2: Ground Dust Wake Billows churning low behind speeding/sliding trains & vehicles!
 */
export function buildGroundDustWake(opts: {
  origin: [number, number, number];
  frame: number;
  intensity?: number;
  driftX?: number;
  count?: number;
  scale?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "macro_ground_dust_wake";
  const intensity = Math.max(0, Math.min(1, opts.intensity ?? 0.8));
  if (intensity < 0.05) return g;
  const count = opts.count ?? 14;
  const driftX = opts.driftX ?? -4.8;
  const sc = opts.scale ?? 1.0;
  const [ox, oy, oz] = opts.origin;
  const tex = getDustWakeTex();
  if (!tex) return g;

  for (let i = 0; i < count; i++) {
    const u = (opts.frame * 0.052 + i / count) % 1;
    const env = Math.sin(u * Math.PI) * (1 - u * 0.35);
    if (env < 0.05) continue;
    const x = ox + u * driftX;
    const y = oy + 0.22 + Math.pow(u, 0.7) * 1.15 * sc;
    const z = oz + ((i % 2 === 0 ? 1 : -1) * (0.45 + u * 0.72) + Math.sin(i * 2.1 + u * 4) * 0.2) * sc;
    const r = (0.65 + u * 1.85) * sc;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: "#e6c396",
        transparent: true,
        opacity: env * 0.44 * intensity,
        depthWrite: false,
        rotation: i * 0.9 - u * 1.8,
      })
    );
    sp.position.set(x, y, z);
    sp.scale.set(r * 1.4, r * 0.85, 1);
    g.add(sp);
  }
  return g;
}

/**
 * MACRO-PARTICLE #3: Dramatic Volumetric Shockwave & Expanding Blast Plume Ring for crashes, explosions & slams!
 */
export function buildShockwaveBlastPlume(opts: {
  origin: [number, number, number];
  fStart: number;
  frame: number;
  durationF?: number;
  maxRadius?: number;
  color?: string;
  /** Pitch slope (radians around Z) or set false to skip flat ring on sloped hills! */
  ringEnabled?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "macro_shockwave_blast";
  const df = opts.frame - opts.fStart;
  const dur = Math.max(8, opts.durationF ?? 26);
  if (df < 0 || df > dur) return g;
  const u = df / dur;
  const easeOut = 1 - Math.pow(1 - u, 3);
  const maxR = opts.maxRadius ?? 3.2;
  const [ox, oy, oz] = opts.origin;
  const tex = getCumulusLightTex();

  // Optional ground expanding pressure ring (disabled on sloped terrain so ring never clips embankment!)
  if (opts.ringEnabled !== false) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.08, easeOut * maxR * 0.72), Math.max(0.16, easeOut * maxR), 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: opts.color ?? "#fde68a",
        transparent: true,
        opacity: (1 - u) * 0.65,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    ring.position.set(ox, oy + 0.05, oz);
    g.add(ring);
  }

  // Volumetric radial dust/smoke cloud petals
  if (tex) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const rad = easeOut * maxR * 0.85;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color: opts.color ?? "#f5e3cc",
          transparent: true,
          opacity: (1 - u) * 0.58,
          depthWrite: false,
          rotation: a + u * 1.4,
        })
      );
      sp.position.set(ox + Math.cos(a) * rad, oy + 0.35 + easeOut * 1.45, oz + Math.sin(a) * rad);
      const sz = (0.75 + easeOut * 1.65);
      sp.scale.set(sz, sz * 0.86, 1);
      g.add(sp);
    }
  }
  return g;
}
