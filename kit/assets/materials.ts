import * as THREE from "three";
import { getGameTexture, makePbrMaterial } from "../sets/glb";

const _matCache = new Map<string, THREE.Material>();

function markShared<T extends THREE.Material>(m: T): T {
  m.userData.sharedAsset = true;
  return m;
}

function toHex(c?: string | number): string | undefined {
  if (c === undefined) return undefined;
  return typeof c === "number" ? `#${c.toString(16).padStart(6, "0")}` : c;
}

export interface StudioMaterialOpts {
  color?: string | number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  emissive?: string | number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  transmission?: number;
  ior?: number;
  texPrefix?: string;
  repeat?: [number, number];
  normalScale?: number;
}

const TEX_FALLBACK: Record<string, string> = {
  Facade021B: "Facade021A",
  Facade022A: "Facade021A",
  Facade024B: "Facade024A",
  Facade025A: "Facade023A",
  Facade025B: "Facade023A",
  Asphalt031: "asphalt_02",
  Asphalt033: "asphalt_02",
  asphalt_02: "asphalt",
  Onyx013: "Onyx015",
  Marble016: "Marble012",
  Travertine009: "Marble012",
  Tiles140: "Tiles141",
  Tiles143: "Tiles141",
  Concrete042A: "concrete_wall_001",
  concrete_wall_008: "concrete_wall_001",
  concrete_wall_001: "concrete",
  red_brick_03: "brick",
  aerial_grass_rock: "Grass005",
  WoodFloor041: "oak_wood_planks",
  Tiles074: "Tiles141",
  Metal032: "Metal049A",
  oak_wood_planks: "wood",
  Carpet012: "dirty_carpet",
  dirty_carpet: "Fabric004",
};

function resolveTexPrefix(texPrefix: string): string {
  let cur = texPrefix;
  for (let i = 0; i < 4; i++) {
    if (getGameTexture(`${cur}_diff`)) return cur;
    const fb = TEX_FALLBACK[cur];
    if (!fb || fb === cur) break;
    cur = fb;
  }
  if (getGameTexture(`${cur}_diff`)) return cur;
  if (getGameTexture("concrete_diff")) return "concrete";
  if (getGameTexture("plaster_diff")) return "plaster";
  return texPrefix;
}

/** Cached shared GPU material (automatically flagged userData.sharedAsset = true). */
export function getStudioMaterial(id: string, opts: StudioMaterialOpts = {}): THREE.Material {
  const resolved = opts.texPrefix ? resolveTexPrefix(opts.texPrefix) : undefined;
  const cacheKey = resolved ? `${id}::${resolved}` : id;
  const cached = _matCache.get(cacheKey);
  if (cached) return cached;

  let mat: THREE.Material;
  if (resolved) {
    mat = makePbrMaterial(resolved, {
      color: toHex(opts.color),
      repeat: opts.repeat ?? [1, 1],
      roughness: opts.roughness,
      metalness: opts.metalness,
      clearcoat: opts.clearcoat,
      clearcoatRoughness: opts.clearcoatRoughness,
      normalScale: opts.normalScale ?? 1.05,
      emissive: toHex(opts.emissive),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
  } else if ((opts.clearcoat ?? 0) > 0 || (opts.transmission ?? 0) > 0) {
    mat = new THREE.MeshPhysicalMaterial({
      color: opts.color ?? "#ffffff",
      roughness: opts.roughness ?? 0.35,
      metalness: opts.metalness ?? 0.1,
      clearcoat: opts.clearcoat ?? 0,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.08,
      transmission: opts.transmission ?? 0,
      ior: opts.ior ?? 1.5,
      transparent: opts.transparent ?? (opts.opacity !== undefined && opts.opacity < 1),
      opacity: opts.opacity ?? 1,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      color: opts.color ?? "#ffffff",
      roughness: opts.roughness ?? 0.65,
      metalness: opts.metalness ?? 0.05,
      transparent: opts.transparent ?? (opts.opacity !== undefined && opts.opacity < 1),
      opacity: opts.opacity ?? 1,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
  }

  markShared(mat);
  if (opts.texPrefix && !(mat as THREE.MeshStandardMaterial).map) {
    // Avoid permanently poisoning _matCache before requested textures finish preloading
    return mat;
  }
  _matCache.set(cacheKey, mat);
  return mat;
}

/** Glossy automotive / hero clearcoat lacquer. */
export function clearcoatPaint(hex: string | number, roughness = 0.22): THREE.MeshPhysicalMaterial {
  const key = `cc_${String(hex)}_${roughness}`;
  return getStudioMaterial(key, {
    color: hex,
    roughness,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }) as THREE.MeshPhysicalMaterial;
}

/** Clean architectural stucco / plaster material backed by PBR plaster normal & roughness maps. */
export function stucco(hex: string | number, roughness = 0.95): THREE.MeshStandardMaterial {
  const key = `stucco_${String(hex)}_${roughness}`;
  return getStudioMaterial(key, {
    texPrefix: "plaster",
    repeat: [4, 4],
    color: hex,
    roughness,
    metalness: 0.02,
    normalScale: 0.9,
  }) as THREE.MeshStandardMaterial;
}

/** HDR emissive neon accent (triggers soft bloom when UnrealBloomPass is enabled). */
export function neonGlow(hex: string | number, intensity = 2.6): THREE.MeshStandardMaterial {
  const key = `neon_${String(hex)}_${intensity}`;
  return getStudioMaterial(key, {
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.1,
  }) as THREE.MeshStandardMaterial;
}

/** Tiled PBR architectural facade (windows, metal cladding, futuristic solar/onyx). */
export function architecturalFacade(
  texKey: string,
  tint: string | number = "#ffffff",
  repeat: [number, number] = [2, 4],
  night = false
): THREE.MeshStandardMaterial {
  const id = `facade_${texKey}_${String(tint)}_${repeat[0]}x${repeat[1]}_${night ? "n" : "d"}`;
  return getStudioMaterial(id, {
    texPrefix: texKey,
    color: tint,
    repeat,
    roughness: 0.88,
    normalScale: 1.25,
    emissive: night ? tint : undefined,
    emissiveIntensity: night ? 1.75 : 0,
  }) as THREE.MeshStandardMaterial;
}

/** Reflective fountain/pond water surface. */
export function waterPond(hex: string | number = "#1E7898"): THREE.MeshPhysicalMaterial {
  return getStudioMaterial(`water_${String(hex)}`, {
    color: hex,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.84,
  }) as THREE.MeshPhysicalMaterial;
}

/** Reflective glass pane. */
export function architecturalGlass(hex: string | number = "#8EC8E8", opacity = 0.42): THREE.MeshPhysicalMaterial {
  return getStudioMaterial(`glass_${String(hex)}_${opacity}`, {
    color: hex,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity,
  }) as THREE.MeshPhysicalMaterial;
}
