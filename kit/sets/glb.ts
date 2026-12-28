// Deterministic 3D game asset (.gltf) & 1K PBR texture preloader with zero-network local caching.
import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

export interface TextureAssetEntry {
  url: string;
  srgb?: boolean;
  flipY?: boolean;
  repeat?: [number, number];
}

export interface GameAssetManifest {
  models?: Record<string, string>;
  textures?: Record<string, TextureAssetEntry>;
  hdris?: Record<string, string>;
}

const _modelCache = new Map<string, THREE.Group>();
const _animCache = new Map<string, THREE.AnimationClip[]>();
const _modelPending = new Map<string, Promise<THREE.Group>>();
const _texCache = new Map<string, THREE.Texture>();
const _texPending = new Map<string, Promise<THREE.Texture>>();
const _texRepeatCache = new Map<string, THREE.Texture>();
const _hdrCache = new Map<string, { tex: THREE.DataTexture; sunAz: number }>();
const _hdrPending = new Map<string, Promise<{ tex: THREE.DataTexture; sunAz: number }>>();
const _glbCache = new Map<string, Promise<THREE.Group>>();
let _draco: DRACOLoader | null = null;
let _ktx2: KTX2Loader | null = null;
let _maxAnisotropy = 16;

/** Sync cached texture anisotropy cap & KTX2 hardware support with the active WebGL renderer. */
export function syncMaxAnisotropy(gl: THREE.WebGLRenderer): number {
  _maxAnisotropy = Math.max(1, Math.min(16, gl.capabilities.getMaxAnisotropy()));
  if (_ktx2) {
    try {
      _ktx2.detectSupport(gl);
    } catch {
      // Ignore if KTX2 probe already bound or unavailable
    }
  }
  return _maxAnisotropy;
}

/** Force-upload all preloaded 2K PBR textures, HDRI maps, and model material maps into RTX VRAM before frame capture. */
export function warmUpGpuAssets(gl: THREE.WebGLRenderer, spec: GameAssetManifest): void {
  const aniso = syncMaxAnisotropy(gl);
  const touched = new Set<THREE.Texture>();
  const uploadTex = (tex?: THREE.Texture | null) => {
    if (!tex || touched.has(tex)) return;
    touched.add(tex);
    tex.anisotropy = Math.max(tex.anisotropy || 1, aniso);
    tex.needsUpdate = true;
    try {
      gl.initTexture(tex);
    } catch {
      // Ignore synthetic/headless dummy renderers without initTexture
    }
  };

  for (const k of Object.keys(spec.textures ?? {})) {
    uploadTex(_texCache.get(k));
  }
  for (const k of Object.keys(spec.hdris ?? {})) {
    uploadTex(_hdrCache.get(k)?.tex);
  }
  for (const k of Object.keys(spec.models ?? {})) {
    const model = _modelCache.get(k);
    if (!model) continue;
    model.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.material) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const prop of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[prop];
          if (val && (val as THREE.Texture).isTexture) {
            uploadTex(val as THREE.Texture);
          }
        }
      }
    });
  }
}

/** Resolve either a workspace-relative public path (via Remotion staticFile) or external/data URL. */
export function toStudioAssetUrl(path: string): string {
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return staticFile(path.replace(/^\/+/, ""));
}

function createGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  if (!_draco) {
    _draco = new DRACOLoader();
    _draco.setDecoderPath(staticFile("draco/"));
  }
  if (!_ktx2) {
    _ktx2 = new KTX2Loader();
    _ktx2.setTranscoderPath(staticFile("basis/"));
    try {
      const probe = new THREE.WebGLRenderer({ antialias: false, alpha: true });
      _ktx2.detectSupport(probe);
      probe.dispose();
    } catch {
      // Headless fallback without live WebGL probe
    }
  }
  loader.setDRACOLoader(_draco);
  loader.setKTX2Loader(_ktx2);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

function markSharedAsset(root: THREE.Object3D, castShadow = true) {
  root.userData.sharedAsset = true;
  root.traverse((obj) => {
    obj.userData.sharedAsset = true;
    const sm = obj as THREE.SkinnedMesh;
    if (sm.isSkinnedMesh) {
      sm.frustumCulled = false;
    }
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = castShadow;
      m.receiveShadow = true;
      if (m.geometry) m.geometry.userData.sharedAsset = true;
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (!mat) continue;
        mat.userData.sharedAsset = true;
        for (const k of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[k];
          if (val && (val as THREE.Texture).isTexture) {
            const tex = val as THREE.Texture;
            tex.anisotropy = _maxAnisotropy;
            tex.userData.sharedAsset = true;
          }
        }
      }
    }
  });
}

function normalizeModelUnitHeight(raw: THREE.Object3D): THREE.Group {
  const root = new THREE.Group();
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  box.getSize(size);
  const sc = 1.0 / Math.max(size.y, 1e-4);
  raw.scale.setScalar(sc);
  const scaledBox = new THREE.Box3().setFromObject(raw);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  raw.position.set(-center.x, -scaledBox.min.y, -center.z);
  markSharedAsset(raw);
  root.add(raw);
  root.userData.sharedAsset = true;
  return root;
}

function loadOneModel(key: string, url: string): Promise<THREE.Group> {
  const cached = _modelCache.get(key);
  if (cached) return Promise.resolve(cached);
  let p = _modelPending.get(key);
  if (!p) {
    const loader = createGltfLoader();
    p = loader.loadAsync(url).then((gltf) => {
      if (gltf.animations && gltf.animations.length > 0) {
        _animCache.set(key, gltf.animations);
      }
      const norm = normalizeModelUnitHeight(gltf.scene);
      _modelCache.set(key, norm);
      return norm;
    });
    _modelPending.set(key, p);
  }
  return p;
}

function loadOneTexture(key: string, entry: TextureAssetEntry): Promise<THREE.Texture> {
  const cached = _texCache.get(key);
  if (cached) return Promise.resolve(cached);
  let p = _texPending.get(key);
  if (!p) {
    const loader = new THREE.TextureLoader();
    p = loader.loadAsync(entry.url).then((tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      const [rx, ry] = entry.repeat ?? [1, 1];
      tex.repeat.set(rx, ry);
      tex.anisotropy = _maxAnisotropy;
      if (entry.flipY !== undefined) tex.flipY = entry.flipY;
      tex.colorSpace = entry.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.userData.sharedAsset = true;
      tex.needsUpdate = true;
      _texCache.set(key, tex);
      return tex;
    });
    _texPending.set(key, p);
  }
  return p;
}

function loadOneHdri(key: string, url: string, envCap = 3.5): Promise<{ tex: THREE.DataTexture; sunAz: number }> {
  const cached = _hdrCache.get(key);
  if (cached) return Promise.resolve(cached);
  let p = _hdrPending.get(key);
  if (!p) {
    p = new RGBELoader()
      .setDataType(THREE.FloatType)
      .loadAsync(url)
      .then((raw) => {
        const img = raw.image as unknown as { data: Float32Array; width: number; height: number };
        let best = -1;
        let bi = 0;
        const total = img.width * img.height;
        for (let i = 0; i < total; i++) {
          const l = img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2];
          if (l > best) {
            best = l;
            bi = i;
          }
        }
        const u = ((bi % img.width) + 0.5) / img.width;
        const sunAz = (u - 0.5) * 2 * Math.PI;
        const d2 = new Float32Array(img.data.length);
        for (let i = 0; i < d2.length; i++) d2[i] = Math.min(img.data[i], envCap);
        const noSun = new THREE.DataTexture(d2, img.width, img.height, THREE.RGBAFormat, THREE.FloatType);
        noSun.mapping = THREE.EquirectangularReflectionMapping;
        noSun.colorSpace = THREE.LinearSRGBColorSpace;
        noSun.minFilter = THREE.LinearFilter;
        noSun.magFilter = THREE.LinearFilter;
        noSun.flipY = raw.flipY;
        noSun.userData.sharedAsset = true;
        noSun.needsUpdate = true;
        raw.dispose();
        const entry = { tex: noSun, sunAz };
        _hdrCache.set(key, entry);
        return entry;
      });
    _hdrPending.set(key, p);
  }
  return p;
}

/** Check whether all requested models, textures, and HDRIs are already cached in memory. */
export function areGameAssetsCached(spec: GameAssetManifest): boolean {
  for (const k of Object.keys(spec.models ?? {})) {
    if (!_modelCache.has(k)) return false;
  }
  for (const k of Object.keys(spec.textures ?? {})) {
    if (!_texCache.has(k)) return false;
  }
  for (const k of Object.keys(spec.hdris ?? {})) {
    if (!_hdrCache.has(k)) return false;
  }
  return true;
}

/** Preload all requested .gltf models, PBR textures, and .hdr skies in parallel. */
export async function preloadGameAssets(spec: GameAssetManifest): Promise<void> {
  const tasks: Promise<unknown>[] = [];
  for (const [k, url] of Object.entries(spec.models ?? {})) {
    tasks.push(loadOneModel(k, url));
  }
  for (const [k, entry] of Object.entries(spec.textures ?? {})) {
    tasks.push(loadOneTexture(k, entry));
  }
  for (const [k, url] of Object.entries(spec.hdris ?? {})) {
    tasks.push(loadOneHdri(k, url));
  }
  const res = await Promise.allSettled(tasks);
  for (const r of res) {
    if (r.status === "rejected") {
      console.warn("Game asset item skipped:", r.reason);
    }
  }
}

const _suspenseTasks = new Map<string, Promise<void>>();
const _suspenseErrors = new Map<string, unknown>();

/** Build a stable cache key for any GameAssetManifest. */
export function manifestCacheKey(spec: GameAssetManifest): string {
  const mk = Object.keys(spec.models ?? {}).sort().join(",");
  const tk = Object.keys(spec.textures ?? {}).sort().join(",");
  const hk = Object.keys(spec.hdris ?? {}).sort().join(",");
  return `m[${mk}]|t[${tk}]|h[${hk}]`;
}

/**
 * Suspense-compatible Remotion resource reader backed by delayRender()/continueRender().
 * Ensures external .gltf/.glb (Draco+KTX2+Meshopt) and PBR textures finish loading before frame 0 renders.
 */
export function readSuspenseGameAssets(spec: GameAssetManifest, cacheKey?: string): true {
  if (areGameAssetsCached(spec)) return true;
  const key = cacheKey ?? manifestCacheKey(spec);
  if (_suspenseErrors.has(key)) {
    throw _suspenseErrors.get(key);
  }
  let task = _suspenseTasks.get(key);
  if (!task) {
    const handle = delayRender(`Suspense preload 3D game assets (${key.slice(0, 64)})`);
    task = preloadGameAssets(spec)
      .then(() => {
        continueRender(handle);
      })
      .catch((err) => {
        console.warn("Suspense asset preload warning:", err);
        _suspenseErrors.set(key, err);
        continueRender(handle);
      });
    _suspenseTasks.set(key, task);
  }
  throw task;
}

/** React Suspense hook wrapping readSuspenseGameAssets with delayRender/continueRender. */
export function useSuspenseGameAssets(spec: GameAssetManifest, cacheKey?: string): true {
  return readSuspenseGameAssets(spec, cacheKey);
}

/** Remotion delayRender-backed hook for single ad-hoc .glb/.gltf URLs (Draco + KTX2 + Meshopt). */
export function useRemotionGLB(url: string | null, targetSize = 1.5): THREE.Group | null {
  const [group, setGroup] = useState<THREE.Group | null>(null);

  useEffect(() => {
    if (!url) {
      setGroup(null);
      return;
    }
    const handle = delayRender(`Loading external GLB ${url}`);
    let alive = true;
    loadGLBProp(url, targetSize)
      .then((cloned) => {
        if (alive) setGroup(cloned);
      })
      .catch((err) => {
        console.warn(`useRemotionGLB failed for ${url}:`, err);
      })
      .finally(() => {
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [url, targetSize]);

  return group;
}

/** Remotion delayRender-backed hook that blocks frame capture until all 3D models & PBR maps are ready. */
export function useGameAssets(spec: GameAssetManifest): boolean {
  const [ready, setReady] = useState<boolean>(() => areGameAssetsCached(spec));

  useEffect(() => {
    if (areGameAssetsCached(spec)) {
      setReady(true);
      return;
    }
    const handle = delayRender("Preloading 3D game models and PBR textures");
    let settled = false;
    preloadGameAssets(spec)
      .then(() => {
        if (!settled) {
          settled = true;
          setReady(true);
          continueRender(handle);
        }
      })
      .catch((err) => {
        console.warn("Game asset preload warning:", err);
        if (!settled) {
          settled = true;
          setReady(true);
          continueRender(handle);
        }
      });
    return () => {
      if (!settled) {
        settled = true;
        continueRender(handle);
      }
    };
  }, [spec]);

  return ready;
}

/** Synchronously clone a preloaded normalized model (`targetHeight` in metres, or `opts.maxDim` to constrain largest axis). */
export function cloneGameModel(
  key: string,
  targetHeight = 1.0,
  opts: { pos?: [number, number, number]; rotY?: number; rot?: [number, number, number]; scaleMul?: number; maxDim?: number; castShadow?: boolean } = {}
): THREE.Group | null {
  const base = _modelCache.get(key);
  if (!base) return null;
  const g = base.clone();
  let s = targetHeight * (opts.scaleMul ?? 1);
  if (opts.maxDim !== undefined) {
    const box = new THREE.Box3().setFromObject(base);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const curMax = Math.max(sz.x, sz.y, sz.z, 1e-4);
    s = (opts.maxDim / curMax) * (opts.scaleMul ?? 1);
  }
  g.scale.setScalar(s);
  if (opts.pos) g.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rotY !== undefined) g.rotation.y = opts.rotY;
  if (opts.rot) g.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  markSharedAsset(g, opts.castShadow ?? true);
  return g;
}

/** Return cached GLTF AnimationClips for a loaded model key. */
export function getModelAnimations(key: string): THREE.AnimationClip[] {
  return _animCache.get(key) ?? [];
}

/** Clone a rigged SkinnedMesh GLTF model cleanly using SkeletonUtils so multiple instances animate independently. */
export function cloneRiggedModel(
  key: string,
  targetHeight = 1.0,
  opts: { pos?: [number, number, number]; rotY?: number; scaleMul?: number; maxDim?: number; castShadow?: boolean } = {}
): THREE.Group | null {
  const base = _modelCache.get(key);
  if (!base) return null;
  const g = cloneSkeleton(base) as THREE.Group;
  let s = targetHeight * (opts.scaleMul ?? 1);
  if (opts.maxDim !== undefined) {
    const box = new THREE.Box3().setFromObject(base);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const curMax = Math.max(sz.x, sz.y, sz.z, 1e-4);
    s = (opts.maxDim / curMax) * (opts.scaleMul ?? 1);
  }
  g.scale.setScalar(s);
  if (opts.pos) g.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rotY !== undefined) g.rotation.y = opts.rotY;
  markSharedAsset(g, opts.castShadow ?? true);
  return g;
}

/** Return a cached PBR texture, optionally tuned to a custom UV repeat without cloning GPU image data. */
export function getGameTexture(key: string, repeat?: [number, number]): THREE.Texture | null {
  const base = _texCache.get(key);
  if (!base) return null;
  if (!repeat) return base;
  const ck = `${key}:${repeat[0]}x${repeat[1]}`;
  const hit = _texRepeatCache.get(ck);
  if (hit) return hit;
  const cloned = base.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(repeat[0], repeat[1]);
  cloned.anisotropy = _maxAnisotropy;
  cloned.flipY = base.flipY;
  cloned.colorSpace = base.colorSpace;
  cloned.userData.sharedAsset = true;
  cloned.needsUpdate = true;
  _texRepeatCache.set(ck, cloned);
  return cloned;
}

/** Build a game-grade MeshStandardMaterial (or MeshPhysicalMaterial with clearcoat) using cached `${texPrefix}_{diff,nor,rough,metal,ao,emissive}` maps. */
export function makePbrMaterial(
  texPrefix: string,
  opts: {
    color?: string;
    repeat?: [number, number];
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    normalScale?: number;
    aoMapIntensity?: number;
    emissive?: string;
    emissiveIntensity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  const diff = getGameTexture(`${texPrefix}_diff`, opts.repeat);
  const nor = getGameTexture(`${texPrefix}_nor`, opts.repeat);
  const rough = getGameTexture(`${texPrefix}_rough`, opts.repeat);
  const metal = getGameTexture(`${texPrefix}_metal`, opts.repeat);
  const ao = getGameTexture(`${texPrefix}_ao`, opts.repeat);
  const emissiveMap = getGameTexture(`${texPrefix}_emissive`, opts.repeat);
  const ns = opts.normalScale ?? 0.95;

  const baseParams: THREE.MeshStandardMaterialParameters = {
    color: opts.color ?? "#ffffff",
    roughness: opts.roughness ?? (rough ? 1.0 : 0.78),
    metalness: opts.metalness ?? (metal ? 1.0 : 0.05),
    aoMapIntensity: opts.aoMapIntensity ?? 1.0,
    emissiveIntensity: opts.emissiveIntensity ?? 1.0,
  };
  if (diff) baseParams.map = diff;
  if (nor) {
    baseParams.normalMap = nor;
    baseParams.normalScale = new THREE.Vector2(ns, ns);
  }
  if (rough) baseParams.roughnessMap = rough;
  if (metal) baseParams.metalnessMap = metal;
  if (ao) baseParams.aoMap = ao;
  if (emissiveMap) baseParams.emissiveMap = emissiveMap;
  if (emissiveMap || opts.emissive) {
    baseParams.emissive = new THREE.Color(opts.emissive ?? "#ffffff");
  }

  if ((opts.clearcoat ?? 0) > 0) {
    return new THREE.MeshPhysicalMaterial({
      ...baseParams,
      clearcoat: opts.clearcoat,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.08,
    });
  }

  return new THREE.MeshStandardMaterial(baseParams);
}

/** Return a preloaded sun-capped Poly Haven HDRI equirectangular DataTexture + sun azimuth. */
export function getGameHdri(key: string): { tex: THREE.DataTexture; sunAz: number } | null {
  return _hdrCache.get(key) ?? null;
}

/** Build the curated manifest of staged Poly Haven models, 1K PBR textures, and 2K HDRI skies. */
export function getStudioGameAssets(): GameAssetManifest {
  return {
    hdris: {
      day: staticFile("sky/kloppenheim_06_puresky_2k.hdr"),
      interior: staticFile("sky/spruit_sunrise_2k.hdr"),
      night: staticFile("sky/rogland_moonlit_night_2k.hdr"),
    },
    models: {
      street_lamp_01: staticFile("game_assets/models/street_lamp_01/street_lamp_01_1k.gltf"),
      fire_hydrant: staticFile("game_assets/models/fire_hydrant/fire_hydrant.gltf"),
      painted_wooden_bench: staticFile("game_assets/models/painted_wooden_bench/painted_wooden_bench.gltf"),
      concrete_road_barrier: staticFile("game_assets/models/concrete_road_barrier/concrete_road_barrier.gltf"),
      CoffeeCart_01: staticFile("game_assets/models/CoffeeCart_01/CoffeeCart_01.gltf"),
      power_box_01: staticFile("game_assets/models/power_box_01/power_box_01.gltf"),
      security_camera_01: staticFile("game_assets/models/security_camera_01/security_camera_01_1k.gltf"),
      WetFloorSign_01: staticFile("game_assets/models/WetFloorSign_01/WetFloorSign_01.gltf"),
      Barrel_01: staticFile("game_assets/models/Barrel_01/Barrel_01.gltf"),
      metal_office_desk: staticFile("game_assets/models/metal_office_desk/metal_office_desk.gltf"),
      GreenChair_01: staticFile("game_assets/models/GreenChair_01/GreenChair_01.gltf"),
      desk_lamp_arm_01: staticFile("game_assets/models/desk_lamp_arm_01/desk_lamp_arm_01.gltf"),
      book_encyclopedia_set_01: staticFile("game_assets/models/book_encyclopedia_set_01/book_encyclopedia_set_01.gltf"),
      potted_plant_02: staticFile("game_assets/models/potted_plant_02/potted_plant_02_1k.gltf"),
      steel_frame_shelves_01: staticFile("game_assets/models/steel_frame_shelves_01/steel_frame_shelves_01.gltf"),
      korean_fire_extinguisher_01: staticFile("game_assets/models/korean_fire_extinguisher_01/korean_fire_extinguisher_01.gltf"),
      modern_ceiling_lamp_01: staticFile("game_assets/models/modern_ceiling_lamp_01/modern_ceiling_lamp_01.gltf"),
      // Studio v4 high-detail urban, foliage, debris & photoreal vehicle additions
      tree_small_02: staticFile("game_assets/models/tree_small_02/tree_small_02_1k.gltf"),
      planter_box_01: staticFile("game_assets/models/planter_box_01/planter_box_01_1k.gltf"),
      metal_trash_can: staticFile("game_assets/models/metal_trash_can/metal_trash_can_1k.gltf"),
      water_manhole_cover: staticFile("game_assets/models/water_manhole_cover/water_manhole_cover_1k.gltf"),
      modular_street_seating: staticFile("game_assets/models/modular_street_seating/modular_street_seating_1k.gltf"),
      outdoor_table_chair_set_01: staticFile("game_assets/models/outdoor_table_chair_set_01/outdoor_table_chair_set_01_1k.gltf"),
      standing_chalkboard_01: staticFile("game_assets/models/standing_chalkboard_01/standing_chalkboard_01_1k.gltf"),
      old_tyre: staticFile("game_assets/models/old_tyre/old_tyre_1k.gltf"),
      rusted_wheel_rim_01: staticFile("game_assets/models/rusted_wheel_rim_01/rusted_wheel_rim_01_1k.gltf"),
      concrete_road_barrier_02: staticFile("game_assets/models/concrete_road_barrier_02/concrete_road_barrier_02_1k.gltf"),
      ferrari: staticFile("game_assets/models/ferrari/ferrari.glb"),
    },
    textures: {
      asphalt_diff: { url: staticFile("game_assets/textures/asphalt_02/diff.jpg"), srgb: true, repeat: [3, 14] },
      asphalt_nor: { url: staticFile("game_assets/textures/asphalt_02/nor.jpg"), srgb: false, repeat: [3, 14] },
      asphalt_rough: { url: staticFile("game_assets/textures/asphalt_02/rough.jpg"), srgb: false, repeat: [3, 14] },

      sidewalk_diff: { url: staticFile("game_assets/textures/brick_pavement_02/diff.jpg"), srgb: true, repeat: [2, 16] },
      sidewalk_nor: { url: staticFile("game_assets/textures/brick_pavement_02/nor.jpg"), srgb: false, repeat: [2, 16] },
      sidewalk_rough: { url: staticFile("game_assets/textures/brick_pavement_02/rough.jpg"), srgb: false, repeat: [2, 16] },

      concrete_diff: { url: staticFile("game_assets/textures/brushed_concrete/diff.jpg"), srgb: true, repeat: [1, 16] },
      concrete_nor: { url: staticFile("game_assets/textures/brushed_concrete/nor.jpg"), srgb: false, repeat: [1, 16] },
      concrete_rough: { url: staticFile("game_assets/textures/brushed_concrete/rough.jpg"), srgb: false, repeat: [1, 16] },

      brick_diff: { url: staticFile("game_assets/textures/castle_brick_02_red/diff.jpg"), srgb: true, repeat: [2, 2] },
      brick_nor: { url: staticFile("game_assets/textures/castle_brick_02_red/nor.jpg"), srgb: false, repeat: [2, 2] },
      brick_rough: { url: staticFile("game_assets/textures/castle_brick_02_red/rough.jpg"), srgb: false, repeat: [2, 2] },

      plaster_diff: { url: staticFile("game_assets/textures/grey_plaster_02/diff.jpg"), srgb: true, repeat: [2, 2] },
      plaster_nor: { url: staticFile("game_assets/textures/grey_plaster_02/nor.jpg"), srgb: false, repeat: [2, 2] },
      plaster_rough: { url: staticFile("game_assets/textures/grey_plaster_02/rough.jpg"), srgb: false, repeat: [2, 2] },

      wood_diff: { url: staticFile("game_assets/textures/weathered_brown_planks/diff.jpg"), srgb: true, repeat: [3, 3] },
      wood_nor: { url: staticFile("game_assets/textures/weathered_brown_planks/nor.jpg"), srgb: false, repeat: [3, 3] },
      wood_rough: { url: staticFile("game_assets/textures/weathered_brown_planks/rough.jpg"), srgb: false, repeat: [3, 3] },
    },
  };
}

/** Backward-compatible async loader for ad-hoc external .gltf/.glb assets. */
export async function loadGLBProp(url: string, targetSize = 1.5): Promise<THREE.Group> {
  let pending = _glbCache.get(url);
  if (!pending) {
    pending = createGltfLoader().loadAsync(url).then((gltf) => {
      const root = new THREE.Group();
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
      model.scale.setScalar(targetSize / maxDim);
      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      model.position.set(-center.x, -scaledBox.min.y, -center.z);
      markSharedAsset(model);
      root.add(model);
      return root;
    });
    _glbCache.set(url, pending);
  }
  return (await pending).clone();
}
