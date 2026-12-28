// Studio v9.5 Organic Nature, Branching Trees & Sculpted Animated Fauna Kit
// (@BackwardsBrillianceTV × @RicksClips3000 × @SegmentZero 1:1 Organic Craft!)
// Eliminates stacked smooth cones, plain sphere trees, and boxy stick-leg animals across ALL 14 worlds:
// - Flared root buttresses + crooked branching wooden trunks + visible angled limbs
// - Scalloped multi-lobed organic foliage crowns (shadow core + sunlit outer puffs + wind sway)
// - Curved tiered conifer pine boughs & arched feathered palm fronds
// - Anatomically sculpted stylized 3D animals (soaring canyon hawks, perched pigeons, friendly station dog,
//   horse, cat, pelican) with articulated wings/tails/legs, expressive eyes & deterministic animation!
import * as THREE from "three";
import { paintedPbrSurface } from "./WorldCraftKit";

function hash01(seed: number, i: number): number {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const _organicGeoCache = new Map<string, THREE.BufferGeometry>();
function cachedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const hit = _organicGeoCache.get(key);
  if (hit) return hit;
  const g = make();
  g.userData.sharedAsset = true;
  _organicGeoCache.set(key, g);
  return g;
}

/** Lumpy multi-lobed scalloped foliage puff (organic silhouette, NEVER a smooth billiard sphere!). */
function getScallopedPuffGeo(variant: number): THREE.BufferGeometry {
  return cachedGeo(`scalloped_puff_${variant}`, () => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const p1 = variant * 1.7 + 0.4;
    const p2 = variant * 2.9 + 1.1;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const lobe =
        1 +
        0.16 * Math.sin(vx * 3.4 + p1) * Math.cos(vz * 3.1 + p2) +
        0.11 * Math.cos(vy * 4.2 - p1) +
        0.07 * Math.sin((vx + vy + vz) * 5.3 + p2);
      // Slightly flattened lush canopy pillow profile
      pos.setXYZ(i, vx * lobe * 1.12, vy * lobe * 0.84, vz * lobe * 1.08);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Drooping scalloped conifer pine bough skirt (replaces smooth party-hat ConeGeometry!). */
function getPineBoughFrondGeo(): THREE.BufferGeometry {
  return cachedGeo("pine_bough_frond", () => {
    const g = new THREE.ConeGeometry(0.46, 1.35, 9, 4);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.58);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = Math.max(0, Math.min(1, z / 1.25));
      // Graceful outward droop + feathered edge serration
      const droop = -0.26 * t * t;
      const flat = y * (0.48 + 0.16 * Math.sin(z * 11));
      const flare = x * (1.15 + 0.22 * Math.sin(z * 14));
      pos.setXYZ(i, flare, flat + droop, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Curved arched serrated palm frond blade. */
function getPalmFrondGeo(): THREE.BufferGeometry {
  return cachedGeo("palm_frond_arch", () => {
    const g = new THREE.PlaneGeometry(0.68, 2.35, 4, 12);
    g.translate(0, 1.18, 0);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const t = Math.max(0, Math.min(1, z / 2.35));
      const widthEnv = Math.sin(Math.pow(t, 0.72) * Math.PI) * (0.85 + 0.22 * Math.sin(t * 28));
      const archY = Math.sin(t * Math.PI * 0.85) * 0.52 - t * t * 0.78 - Math.abs(x) * 0.28;
      pos.setXYZ(i, x * widthEnv, archY, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

export type OrganicTreeSpecies = "pine" | "autumn" | "oak" | "palm" | "eucalyptus";

export interface OrganicTreeOpts {
  species: OrganicTreeSpecies;
  height?: number;
  seed?: number;
  frame?: number;
  windStrength?: number;
  night?: boolean;
  /** Optional custom sunlit crown colors. */
  foliagePalette?: string[];
}

/**
 * Build a museum-grade stylized organic 3D tree with flared roots, crooked branching wooden trunk,
 * visible angled wooden limbs, multi-lobed scalloped foliage clusters (shadow core + sunlit tips) & subtle wind sway!
 */
export function buildOrganicBranchingTree(opts: OrganicTreeOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = `organic_tree_${opts.species}`;
  const seed = opts.seed ?? 17;
  const h = opts.height ?? (opts.species === "pine" ? 6.2 : opts.species === "palm" ? 6.6 : 5.2);
  const scale = h / 5.4;
  const frame = opts.frame ?? 0;
  const wind = (opts.windStrength ?? 0.35) * Math.sin(frame * 0.065 + seed * 1.9);
  const night = Boolean(opts.night);

  const barkBase = paintedPbrSurface("weathered_timber", [1, 2]);
  const barkMat =
    opts.species === "eucalyptus"
      ? new THREE.MeshStandardMaterial({ color: "#8f8578", roughness: 0.88 })
      : opts.species === "palm"
        ? new THREE.MeshStandardMaterial({ color: "#7a5c42", roughness: 0.9 })
        : barkBase;

  if (opts.species === "palm") {
    const leanX = (hash01(seed, 1) - 0.5) * 1.15 * scale;
    const leanZ = (hash01(seed, 2) - 0.5) * 0.85 * scale;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.35, h * 0.36, leanZ * 0.35),
      new THREE.Vector3(leanX * 0.82, h * 0.72, leanZ * 0.75),
      new THREE.Vector3(leanX, h * 0.98, leanZ),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.19 * scale, 8, false), barkMat);
    trunk.castShadow = true;
    g.add(trunk);
    // Segmented bark growth rings & coconut cluster
    const cocoMat = new THREE.MeshStandardMaterial({ color: "#593822", roughness: 0.82 });
    const topPt = curve.getPointAt(1);
    for (let r = 1; r <= 7; r++) {
      const pt = curve.getPointAt(r / 8);
      const ring = new THREE.Mesh(new THREE.TorusGeometry((0.23 - r * 0.012) * scale, 0.025 * scale, 5, 10).rotateX(Math.PI / 2), barkMat);
      ring.position.copy(pt);
      g.add(ring);
    }
    const crown = new THREE.Group();
    crown.position.copy(topPt);
    crown.rotation.z = wind * 0.06;
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + seed;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 8, 6), cocoMat);
      coco.position.set(Math.cos(a) * 0.18 * scale, -0.16 * scale, Math.sin(a) * 0.18 * scale);
      crown.add(coco);
    }
    const frondMat = new THREE.MeshStandardMaterial({
      color: night ? "#1f4731" : "#3a7d44",
      roughness: 0.76,
      side: THREE.DoubleSide,
    });
    const frondLight = new THREE.MeshStandardMaterial({
      color: night ? "#2b5e40" : "#569c4f",
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const frondGeo = getPalmFrondGeo();
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2 + hash01(seed, 20 + f) * 0.25;
      const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? frondMat : frondLight);
      frond.rotation.y = a;
      frond.rotation.x = -0.18 + (f % 3) * 0.14 + wind * 0.04;
      frond.scale.setScalar(scale * (0.9 + hash01(seed, 40 + f) * 0.28));
      frond.castShadow = true;
      crown.add(frond);
    }
    g.add(crown);
    return g;
  }

  // 1. Flared root buttresses gripping the earth cleanly at y = 0 (ZERO floating pole trunks!)
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + hash01(seed, 5 + r) * 0.55;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ra) * 0.1 * scale, 0.65 * scale, Math.sin(ra) * 0.1 * scale),
      new THREE.Vector3(Math.cos(ra) * 0.28 * scale, 0.22 * scale, Math.sin(ra) * 0.28 * scale),
      new THREE.Vector3(Math.cos(ra) * 0.52 * scale, -0.02, Math.sin(ra) * 0.52 * scale),
    ]);
    const rootM = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 6, 0.085 * scale, 6, false), barkMat);
    rootM.castShadow = true;
    g.add(rootM);
  }

  if (opts.species === "pine") {
    // 2A. Slightly curved tall alpine pine trunk + 5 tiers of drooping scalloped pine boughs!
    const swayX = (hash01(seed, 10) - 0.5) * 0.35 * scale;
    const swayZ = (hash01(seed, 11) - 0.5) * 0.35 * scale;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(swayX * 0.4, h * 0.38, swayZ * 0.4),
      new THREE.Vector3(swayX, h * 0.84, swayZ),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.16 * scale, 8, false), barkMat);
    trunk.castShadow = true;
    g.add(trunk);

    const pal = opts.foliagePalette ?? (night ? ["#1b382e", "#244a3a", "#172e26"] : ["#2e593d", "#3d6e47", "#4d7d4f", "#254733"]);
    const darkCoreMat = new THREE.MeshStandardMaterial({ color: pal[pal.length - 1], roughness: 0.92 });
    const boughMats = pal.slice(0, 3).map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.84 }));
    const frondGeo = getPineBoughFrondGeo();
    const crownGroup = new THREE.Group();
    crownGroup.rotation.z = wind * 0.025;

    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const yTier = h * (0.29 + frac * 0.58);
      const center = trunkCurve.getPointAt(Math.min(0.98, 0.25 + frac * 0.72));
      const tierRadius = (1.38 - frac * 0.86) * scale;
      // Inner shadow core cluster so canopy never looks hollow between boughs
      const core = new THREE.Mesh(getScallopedPuffGeo(t % 3), darkCoreMat);
      core.position.set(center.x, yTier + 0.12 * scale, center.z);
      core.scale.set(tierRadius * 0.62, 0.46 * scale, tierRadius * 0.62);
      core.castShadow = true;
      crownGroup.add(core);

      const frondCount = 7 - Math.floor(frac * 2);
      for (let f = 0; f < frondCount; f++) {
        const ang = (f / frondCount) * Math.PI * 2 + t * 0.58 + hash01(seed, t * 13 + f) * 0.3;
        const frond = new THREE.Mesh(frondGeo, boughMats[(t + f) % boughMats.length]);
        frond.position.set(center.x, yTier + (hash01(seed, 80 + t * 7 + f) - 0.5) * 0.14 * scale, center.z);
        frond.rotation.y = ang;
        frond.rotation.x = 0.24 + frac * 0.08;
        const fScale = tierRadius * (0.88 + hash01(seed, 120 + t * 9 + f) * 0.22);
        frond.scale.set(fScale * 0.82, fScale * 0.72, fScale);
        frond.castShadow = true;
        crownGroup.add(frond);
      }
    }
    // Pointed organic crown spire tip (tapered dual tuft, never boxy!)
    const tipPt = trunkCurve.getPointAt(1);
    const tipBase = new THREE.Mesh(getScallopedPuffGeo(2), boughMats[1]);
    tipBase.position.set(tipPt.x, h * 0.91, tipPt.z);
    tipBase.scale.set(0.46 * scale, 0.38 * scale, 0.46 * scale);
    tipBase.castShadow = true;
    const tipSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 0.72 * scale, 9), boughMats[0]);
    tipSpire.position.set(tipPt.x, h * 0.97, tipPt.z);
    tipSpire.castShadow = true;
    crownGroup.add(tipBase, tipSpire);
    g.add(crownGroup);
    return g;
  }

  // 2B. Broadleaf Deciduous Tree (Autumn Maple/Birch, Oak, Eucalyptus):
  // Crooked lower trunk splitting into 4 visible angled wooden limbs topped by 10–13 multi-lobed scalloped foliage puffs!
  const bendX = (hash01(seed, 21) - 0.5) * 0.38 * scale;
  const bendZ = (hash01(seed, 22) - 0.5) * 0.32 * scale;
  const forkY = h * 0.46;
  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bendX * 0.55, forkY * 0.52, bendZ * 0.55),
    new THREE.Vector3(bendX, forkY, bendZ),
  ]);
  const mainTrunk = new THREE.Mesh(new THREE.TubeGeometry(mainTrunkCurve, 9, 0.21 * scale, 8, false), barkMat);
  mainTrunk.castShadow = true;
  g.add(mainTrunk);

  const defaultPal =
    opts.species === "autumn"
      ? night
        ? ["#6b331d", "#874323", "#a15826", "#4f2315"]
        : ["#c45b28", "#d9822b", "#b04322", "#e3a23c", "#7c321b"]
      : opts.species === "eucalyptus"
        ? night
          ? ["#2a473f", "#36594f", "#1e3630"]
          : ["#587d69", "#6f947c", "#4b6e5d", "#3a5749"]
        : night
          ? ["#1e452b", "#2a5937", "#15331f"]
          : ["#38763d", "#4f8f47", "#62a352", "#26542c"];
  const pal = opts.foliagePalette ?? defaultPal;
  const shadowCoreMat = new THREE.MeshStandardMaterial({ color: pal[pal.length - 1], roughness: 0.92 });
  const outerMats = pal.slice(0, Math.max(1, pal.length - 1)).map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.84 }));

  const crown = new THREE.Group();
  crown.position.set(bendX, forkY, bendZ);
  crown.rotation.z = wind * 0.032;

  // Inner dark shadow core sitting cleanly above trunk fork
  const innerCore = new THREE.Mesh(getScallopedPuffGeo(0), shadowCoreMat);
  innerCore.position.set(0, h * 0.24, 0);
  innerCore.scale.set(1.08 * scale, 0.82 * scale, 1.02 * scale);
  innerCore.castShadow = true;
  crown.add(innerCore);

  // 4 visible angled wooden limbs branching outward + sub-canopy foliage clusters perched directly at branch ends!
  const limbCount = 4;
  for (let b = 0; b < limbCount; b++) {
    const ba = (b / limbCount) * Math.PI * 2 + hash01(seed, 30 + b) * 0.55;
    const reach = (0.95 + hash01(seed, 40 + b) * 0.55) * scale;
    const rise = (0.92 + hash01(seed, 50 + b) * 0.58) * scale;
    const tip = new THREE.Vector3(Math.cos(ba) * reach, rise, Math.sin(ba) * reach);
    const mid = new THREE.Vector3(tip.x * 0.52, rise * 0.42, tip.z * 0.52);
    const bCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.08 * scale, 0), mid, tip]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 7, 0.1 * scale, 6, false), barkMat);
    limb.castShadow = true;
    crown.add(limb);

    // Primary + secondary scalloped foliage lobes hugging each branch tip
    for (let k = 0; k < 2; k++) {
      const puff = new THREE.Mesh(getScallopedPuffGeo((b + k) % 3), outerMats[(b + k) % outerMats.length]);
      const pRad = (k === 0 ? 0.88 : 0.64) * scale * (0.88 + hash01(seed, 70 + b * 4 + k) * 0.25);
      puff.position.set(
        tip.x + (k === 1 ? Math.cos(ba + 0.8) * 0.45 * scale : 0),
        tip.y + (k === 1 ? 0.34 * scale : 0.12 * scale),
        tip.z + (k === 1 ? Math.sin(ba + 0.8) * 0.45 * scale : 0)
      );
      puff.rotation.set(hash01(seed, 90 + b + k) * 1.4, ba, 0);
      puff.scale.set(pRad * 1.05, pRad * 0.82, pRad);
      puff.castShadow = true;
      crown.add(puff);
    }
  }
  // Top sunlit crown dome puffs completing asymmetric hand-painted silhouette
  for (let top = 0; top < 3; top++) {
    const ta = (top / 3) * Math.PI * 2 + seed * 0.7;
    const tp = new THREE.Mesh(getScallopedPuffGeo((top + 1) % 3), outerMats[top % outerMats.length]);
    const rTop = (0.78 + hash01(seed, 150 + top) * 0.22) * scale;
    tp.position.set(Math.cos(ta) * 0.42 * scale, h * 0.38 + (top === 0 ? 0.24 : 0.08) * scale, Math.sin(ta) * 0.42 * scale);
    tp.scale.set(rTop * 1.08, rTop * 0.82, rTop);
    tp.castShadow = true;
    crown.add(tp);
  }
  g.add(crown);
  return g;
}

/** Layered botanical shrub & fern rosette cluster for foreground/midground depth. */
export function buildOrganicShrubCluster(opts: {
  seed?: number;
  scale?: number;
  color?: string;
  berryColor?: string;
}): THREE.Group {
  const g = new THREE.Group();
  const seed = opts.seed ?? 9;
  const sc = opts.scale ?? 1.0;
  const matA = new THREE.MeshStandardMaterial({ color: opts.color ?? "#3d6b3b", roughness: 0.86 });
  const matB = new THREE.MeshStandardMaterial({ color: "#558547", roughness: 0.84 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed;
    const rad = (i === 0 ? 0.42 : 0.3 + hash01(seed, i) * 0.14) * sc;
    const p = new THREE.Mesh(getScallopedPuffGeo(i % 3), i % 2 === 0 ? matA : matB);
    p.position.set(i === 0 ? 0 : Math.cos(a) * 0.28 * sc, rad * 0.65, i === 0 ? 0 : Math.sin(a) * 0.28 * sc);
    p.scale.set(rad * 1.1, rad * 0.78, rad);
    p.castShadow = true;
    g.add(p);
  }
  if (opts.berryColor) {
    const bMat = new THREE.MeshStandardMaterial({ color: opts.berryColor, roughness: 0.55 });
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2 + seed * 1.3;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.042 * sc, 6, 5), bMat);
      bud.position.set(Math.cos(ba) * 0.36 * sc, (0.34 + (b % 2) * 0.12) * sc, Math.sin(ba) * 0.36 * sc);
      g.add(bud);
    }
  }
  return g;
}

export type SculptedAnimalKind = "soaring_bird" | "perched_bird" | "dog" | "horse" | "cat" | "pelican";

export interface SculptedAnimalOpts {
  kind: SculptedAnimalKind;
  frame?: number;
  fps?: number;
  seed?: number;
  scale?: number;
  coatColor?: string;
  accentColor?: string;
  /** Optional flight center/radius/height for `soaring_bird` & `pelican`. */
  orbitCenter?: [number, number, number];
  orbitRadius?: number;
  flightHeight?: number;
  /** Optional seated pose for `dog` / `cat`. */
  seated?: boolean;
}

/** Add expressive stylized cartoon eyes (sclera + dark pupil + tiny highlight) to any sculpted animal head. */
function addCartoonEyes(head: THREE.Object3D, xOff: number, yOff: number, zOff: number, radius: number, blink = false): void {
  const scleraMat = new THREE.MeshStandardMaterial({ color: "#fdfaf5", roughness: 0.3 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: "#1c141d" });
  const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  for (const sx of [-1, 1]) {
    if (blink) {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.9, radius * 0.35, radius * 0.4), pupilMat);
      lid.position.set(sx * xOff, yOff, zOff);
      head.add(lid);
      continue;
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), scleraMat);
    eye.position.set(sx * xOff, yOff, zOff);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 8, 6), pupilMat);
    pupil.position.set(sx * xOff * 1.02, yOff, zOff + radius * 0.62);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.2, 6, 5), glintMat);
    glint.position.set(sx * xOff * 1.02 + radius * 0.18, yOff + radius * 0.24, zOff + radius * 0.92);
    head.add(eye, pupil, glint);
  }
}

/**
 * Studio v9.5 Anatomically Sculpted Stylized 3D Animals (@BackwardsBrillianceTV & @RicksClips3000 1:1 Craft!):
 * Articulated multi-segment wings, tapered necks, curved beaks/muzzles, expressive blinking cartoon eyes,
 * collar bandanas, jointed paws/hooves & smooth deterministic motion!
 */
export function buildSculptedAnimal(opts: SculptedAnimalOpts): THREE.Group {
  const root = new THREE.Group();
  root.name = `sculpted_animal_${opts.kind}`;
  const frame = opts.frame ?? 0;
  const fps = opts.fps ?? 30;
  const t = frame / Math.max(1, fps);
  const seed = opts.seed ?? 11;
  const sc = opts.scale ?? 1.0;
  const isBlink = ((frame + seed * 37) % 135) >= 131;

  if (opts.kind === "soaring_bird" || opts.kind === "pelican") {
    const isPelican = opts.kind === "pelican";
    const bodyCol = opts.coatColor ?? (isPelican ? "#f5f1e6" : "#5e4332");
    const wingTipCol = opts.accentColor ?? (isPelican ? "#2b2f38" : "#3a281e");
    const beakCol = isPelican ? "#f59e0b" : "#eab308";

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.72 });
    const tipMat = new THREE.MeshStandardMaterial({ color: wingTipCol, roughness: 0.78 });
    const beakMat = new THREE.MeshStandardMaterial({ color: beakCol, roughness: 0.45 });

    const bird = new THREE.Group();
    // Aerodynamic tapered bird torso + warm chest contour
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), bodyMat);
    torso.scale.set(0.86, 0.76, 1.95);
    torso.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, isPelican ? 0.34 : 0.18, 10), bodyMat);
    neck.position.set(0, 0.08, 0.34);
    neck.rotation.x = 0.72;
    const head = new THREE.Group();
    head.position.set(0, isPelican ? 0.2 : 0.14, isPelican ? 0.48 : 0.42);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bodyMat);
    skull.scale.set(0.95, 0.92, 1.18);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.048, isPelican ? 0.36 : 0.16, 8).rotateX(Math.PI / 2), beakMat);
    beak.position.set(0, -0.01, isPelican ? 0.24 : 0.14);
    head.add(skull, beak);
    if (isPelican) {
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), beakMat);
      pouch.scale.set(0.7, 0.85, 1.85);
      pouch.position.set(0, -0.06, 0.18);
      head.add(pouch);
    }
    addCartoonEyes(head, 0.075, 0.03, 0.05, 0.028, isBlink);

    // Fanned layered tail feathers
    for (let tf = -2; tf <= 2; tf++) {
      const feath = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.34), tf % 2 === 0 ? tipMat : bodyMat);
      feath.position.set(tf * 0.045, 0.01, -0.44);
      feath.rotation.y = tf * 0.14;
      bird.add(feath);
    }

    // 2-Jointed Articulated Wings (inner arm + swept outer primary feathers!)
    // Alternates graceful soaring glide & crisp wing beats!
    const cycle = (t * 0.55 + seed * 0.27) % 1;
    const flapEnv = cycle < 0.45 ? Math.sin((cycle / 0.45) * Math.PI) : 0.14;
    const flapMain = Math.sin(t * 7.8 + seed) * 0.52 * flapEnv + 0.06;
    const flapTip = Math.sin(t * 7.8 + seed - 0.65) * 0.46 * flapEnv;

    for (const sx of [-1, 1]) {
      const innerPivot = new THREE.Group();
      innerPivot.position.set(sx * 0.12, 0.05, 0.04);
      innerPivot.rotation.z = sx * flapMain;
      const innerWing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.28), bodyMat);
      innerWing.position.set(sx * 0.28, 0, -0.02);
      innerWing.castShadow = true;
      innerPivot.add(innerWing);

      const outerPivot = new THREE.Group();
      outerPivot.position.set(sx * 0.54, 0, -0.02);
      outerPivot.rotation.z = sx * flapTip;
      outerPivot.rotation.y = -sx * 0.18;
      const outerWing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.032, 0.22), tipMat);
      outerWing.position.set(sx * 0.22, 0, -0.02);
      outerWing.castShadow = true;
      outerPivot.add(outerWing);
      // 4 Splayed Primary Wingtip Feathers!
      for (let pf = 0; pf < 4; pf++) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.042), tipMat);
        finger.position.set(sx * (0.48 + pf * 0.02), 0, 0.05 - pf * 0.048);
        finger.rotation.y = -sx * (0.1 + pf * 0.14);
        outerPivot.add(finger);
      }
      innerPivot.add(outerPivot);
      bird.add(innerPivot);
    }

    bird.add(torso, neck, head);
    bird.scale.setScalar(sc);

    if (opts.orbitCenter) {
      const [cx, cy, cz] = opts.orbitCenter;
      const rad = opts.orbitRadius ?? 9.5;
      const fh = opts.flightHeight ?? 6.5;
      const ang = t * 0.34 + seed * 1.4;
      const bx = cx + Math.cos(ang) * rad;
      const bz = cz + Math.sin(ang) * rad * 0.72;
      const by = cy + fh + Math.sin(t * 1.2 + seed) * 0.55;
      bird.position.set(bx, by, bz);
      // Tangent heading + realistic inward wing bank!
      const vx = -Math.sin(ang) * rad;
      const vz = Math.cos(ang) * rad * 0.72;
      bird.rotation.y = Math.atan2(vx, vz);
      bird.rotation.z = -0.24;
    }
    root.add(bird);
    return root;
  }

  if (opts.kind === "perched_bird") {
    const bodyCol = opts.coatColor ?? "#64748b";
    const neckCol = opts.accentColor ?? "#3f6258";
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.74 });
    const wingMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.78 });
    const neckMat = new THREE.MeshStandardMaterial({ color: neckCol, roughness: 0.55, metalness: 0.2 });
    const beakMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.45 });
    const legMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), bodyMat);
    body.scale.set(0.86, 0.94, 1.38);
    body.position.set(0, 0.21, 0);
    body.rotation.x = -0.26;
    body.castShadow = true;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.12, 10), neckMat);
    neck.position.set(0, 0.33, 0.09);

    // Lively pigeon head-bob & curious side-glance!
    const head = new THREE.Group();
    const bob = Math.sin(t * 4.2 + seed) * 0.018;
    const glance = Math.sin(t * 1.35 + seed * 2.1) > 0.55 ? 0.48 : Math.sin(t * 1.35 + seed * 2.1) < -0.55 ? -0.42 : 0;
    head.position.set(0, 0.41 + bob, 0.11 + bob * 0.8);
    head.rotation.y = glance;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), bodyMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 7).rotateX(Math.PI / 2), beakMat);
    beak.position.set(0, -0.01, 0.095);
    head.add(skull, beak);
    addCartoonEyes(head, 0.056, 0.02, 0.04, 0.024, isBlink);

    // Folded sculpted wings + tail wedge + delicate perched legs
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), wingMat);
      wing.scale.set(0.45, 0.72, 1.55);
      wing.position.set(sx * 0.105, 0.21, -0.02);
      wing.rotation.x = -0.22;
      root.add(wing);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 6), legMat);
      leg.position.set(sx * 0.048, 0.06, 0.02);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.08), legMat);
      foot.position.set(sx * 0.048, 0.008, 0.04);
      root.add(leg, foot);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.22), wingMat);
    tail.position.set(0, 0.14, -0.22);
    tail.rotation.x = -0.35;
    root.add(body, neck, head, tail);
    root.scale.setScalar(sc);
    return root;
  }

  // Quadrupeds: Friendly Station Dog, Cat, or Horse — sculpted barrel chest, snout, ears, expressive eyes, wagging tail!
  const isHorse = opts.kind === "horse";
  const isCat = opts.kind === "cat";
  const coatCol = opts.coatColor ?? (isHorse ? "#8a4d2b" : isCat ? "#3f4654" : "#c78642");
  const bellyCol = opts.accentColor ?? (isHorse ? "#5e331b" : isCat ? "#e2e8f0" : "#f2dec0");
  const coatMat = new THREE.MeshStandardMaterial({ color: coatCol, roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyCol, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e1a21", roughness: 0.35 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.65 });
  const breath = 1 + Math.sin(t * 3.1 + seed) * 0.028;

  const baseSz = isHorse ? 1.45 : isCat ? 0.62 : 0.88;
  const seated = Boolean(opts.seated && !isHorse);

  // Sculpted torso (rounded chest + tapered rear — ZERO rectangle boxes!)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.22 * baseSz, 14, 12), coatMat);
  chest.scale.set(0.92, 1.02 * breath, 1.25);
  chest.position.set(0, (seated ? 0.44 : 0.56) * baseSz, (seated ? 0.08 : 0.18) * baseSz);
  chest.castShadow = true;

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.2 * baseSz, 14, 12), coatMat);
  rump.scale.set(0.88, 0.96, 1.2);
  rump.position.set(0, (seated ? 0.24 : 0.54) * baseSz, (seated ? -0.14 : -0.22) * baseSz);
  rump.castShadow = true;

  const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.16 * baseSz, 12, 10), bellyMat);
  bellyPatch.scale.set(0.76, 0.88, 1.1);
  bellyPatch.position.set(0, (seated ? 0.42 : 0.49) * baseSz, (seated ? 0.16 : 0.22) * baseSz);

  // Arched neck + station bandana collar (for dog!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * baseSz, 0.15 * baseSz, (isHorse ? 0.48 : 0.24) * baseSz, 12), coatMat);
  neck.position.set(0, (seated ? 0.64 : isHorse ? 0.88 : 0.72) * baseSz, (seated ? 0.18 : 0.36) * baseSz);
  neck.rotation.x = isHorse ? 0.42 : 0.28;
  neck.castShadow = true;

  if (opts.kind === "dog") {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14 * baseSz, 0.032 * baseSz, 8, 16).rotateX(Math.PI / 2), scarfMat);
    collar.position.set(0, (seated ? 0.58 : 0.66) * baseSz, (seated ? 0.16 : 0.33) * baseSz);
    collar.rotation.x = Math.PI / 2 + 0.3;
    const bib = new THREE.Mesh(new THREE.ConeGeometry(0.095 * baseSz, 0.16 * baseSz, 4), scarfMat);
    bib.position.set(0, (seated ? 0.49 : 0.57) * baseSz, (seated ? 0.27 : 0.44) * baseSz);
    bib.rotation.x = Math.PI;
    bib.scale.set(1, 1, 0.38);
    root.add(collar, bib);
  }

  // Expressive sculpted head with curious head-tilt, snout, button nose & animated ears!
  const head = new THREE.Group();
  head.position.set(0, (seated ? 0.78 : isHorse ? 1.12 : 0.86) * baseSz, (seated ? 0.24 : 0.46) * baseSz);
  head.rotation.z = Math.sin(t * 1.4 + seed) * 0.11;
  head.rotation.y = Math.sin(t * 0.9 + seed * 1.7) * 0.22;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175 * baseSz, 14, 12), coatMat);
  skull.scale.set(0.96, 0.92, 1.08);
  skull.castShadow = true;

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.105 * baseSz, 12, 10), isCat ? coatMat : bellyMat);
  muzzle.scale.set(0.92, 0.76, isHorse ? 1.85 : isCat ? 0.75 : 1.25);
  muzzle.position.set(0, -0.04 * baseSz, (isHorse ? 0.24 : 0.16) * baseSz);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042 * baseSz, 10, 8), darkMat);
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, -0.015 * baseSz, (isHorse ? 0.41 : isCat ? 0.22 : 0.28) * baseSz);

  // Ears: floppy rounded ears for dog, perked triangular ears for cat/horse!
  for (const sx of [-1, 1]) {
    if (opts.kind === "dog") {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075 * baseSz, 10, 8), bellyMat);
      ear.scale.set(0.55, 1.45, 0.78);
      ear.position.set(sx * 0.155 * baseSz, 0.02 * baseSz, -0.02 * baseSz);
      ear.rotation.z = sx * (0.28 + Math.sin(t * 2.2 + seed) * 0.06);
      head.add(ear);
    } else {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055 * baseSz, 0.14 * baseSz, 6), coatMat);
      ear.position.set(sx * 0.1 * baseSz, 0.17 * baseSz, -0.02 * baseSz);
      ear.rotation.z = -sx * 0.2;
      head.add(ear);
    }
  }
  addCartoonEyes(head, 0.078 * baseSz, 0.045 * baseSz, 0.125 * baseSz, 0.036 * baseSz, isBlink);
  head.add(skull, muzzle, nose);

  // Jointed legs + rounded paws/hooves cleanly touching y = 0!
  const pawMat = isHorse ? darkMat : bellyMat;
  if (seated) {
    for (const sx of [-1, 1]) {
      const fLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * baseSz, 0.042 * baseSz, 0.42 * baseSz, 8), coatMat);
      fLeg.position.set(sx * 0.11 * baseSz, 0.21 * baseSz, 0.17 * baseSz);
      fLeg.castShadow = true;
      const fPaw = new THREE.Mesh(new THREE.SphereGeometry(0.055 * baseSz, 8, 6), pawMat);
      fPaw.scale.set(1.0, 0.65, 1.35);
      fPaw.position.set(sx * 0.11 * baseSz, 0.035 * baseSz, 0.21 * baseSz);
      const hPaw = new THREE.Mesh(new THREE.SphereGeometry(0.062 * baseSz, 8, 6), pawMat);
      hPaw.scale.set(1.05, 0.68, 1.55);
      hPaw.position.set(sx * 0.16 * baseSz, 0.04 * baseSz, -0.06 * baseSz);
      root.add(fLeg, fPaw, hPaw);
    }
  } else {
    for (const sx of [-1, 1]) {
      for (const [lz, ph] of [[0.22, 0], [-0.24, Math.PI * 0.5]] as const) {
        const stride = Math.sin(t * 2.8 + seed + ph + (sx > 0 ? 0 : Math.PI)) * 0.08;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * baseSz, 0.042 * baseSz, 0.48 * baseSz, 8), coatMat);
        leg.position.set(sx * 0.13 * baseSz, 0.26 * baseSz, lz * baseSz);
        leg.rotation.x = stride;
        leg.castShadow = true;
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.056 * baseSz, 8, 6), pawMat);
        paw.scale.set(1, 0.62, 1.25);
        paw.position.set(sx * 0.13 * baseSz, 0.035 * baseSz, (lz + 0.02) * baseSz);
        root.add(leg, paw);
      }
    }
  }

  // Happy Wagging Curved Tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, (seated ? 0.22 : 0.58) * baseSz, (seated ? -0.3 : -0.4) * baseSz);
  tailPivot.rotation.y = Math.sin(t * (opts.kind === "dog" ? 11.5 : 3.2) + seed) * (opts.kind === "dog" ? 0.58 : 0.28);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14 * baseSz, -0.14 * baseSz),
    new THREE.Vector3(0, 0.28 * baseSz, -0.22 * baseSz),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.036 * baseSz, 6, false), isHorse ? bellyMat : coatMat);
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  root.add(chest, rump, bellyPatch, neck, head, tailPivot);
  root.scale.setScalar(sc);
  return root;
}
