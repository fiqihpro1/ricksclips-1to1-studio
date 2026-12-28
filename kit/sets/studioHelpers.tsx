import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { architecturalGlass, getStudioMaterial } from "../assets/materials";
import { getWorldAssetManifest, getWorldCatalog } from "../assets/packs";
import {
  cloneGameModel,
  getGameHdri,
  getGameTexture,
  syncMaxAnisotropy,
  toStudioAssetUrl,
  useGameAssets,
  type GameAssetManifest,
  type TextureAssetEntry,
} from "./glb";
import type { SceneMood } from "./lighting";
import { StudioEnvironment, StudioPostFX } from "./postfx";

export type PbrTexturePaths = Partial<
  Record<"map" | "normalMap" | "roughnessMap" | "metalnessMap" | "aoMap" | "emissiveMap", string>
>;

/**
 * Deterministic Remotion-safe PBR texture loader (blocks frame render via delayRender,
 * auto-sets sRGB/linear colorSpace, repeat, flipY, and max anisotropy without disposing shared cache).
 */
export function usePBRTexture(
  paths: PbrTexturePaths,
  repeat: [number, number] = [1, 1],
  isGLTF = false
): Partial<Record<"map" | "normalMap" | "roughnessMap" | "metalnessMap" | "aoMap" | "emissiveMap", THREE.Texture>> {
  const pathSig = JSON.stringify(paths);

  const { manifest, keyMap } = useMemo(() => {
    const entries: Record<string, TextureAssetEntry> = {};
    const km: Record<string, string> = {};
    for (const [slot, rel] of Object.entries(paths)) {
      if (!rel) continue;
      const cacheKey = `pbr_${slot}_${rel}_${isGLTF ? "g" : "s"}`;
      km[slot] = cacheKey;
      entries[cacheKey] = {
        url: toStudioAssetUrl(rel),
        srgb: slot === "map" || slot === "emissiveMap",
        flipY: !isGLTF,
        repeat,
      };
    }
    const m: GameAssetManifest = { textures: entries };
    return { manifest: m, keyMap: km };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathSig, repeat[0], repeat[1], isGLTF]);

  const ready = useGameAssets(manifest);

  return useMemo(() => {
    if (!ready) return {};
    const out: Partial<
      Record<"map" | "normalMap" | "roughnessMap" | "metalnessMap" | "aoMap" | "emissiveMap", THREE.Texture>
    > = {};
    for (const [slot, cacheKey] of Object.entries(keyMap)) {
      const tex = getGameTexture(cacheKey, repeat);
      if (tex) {
        out[slot as keyof typeof out] = tex;
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, keyMap, repeat[0], repeat[1]]);
}

/** Triplanar Box-UV generator (writes `uv` and `uv1` for Three.js r169 `aoMap` without mutating shared buffers when cloned first). */
export function applyBoxUV(geometry: THREE.BufferGeometry, scale = 0.25): void {
  geometry.computeBoundingBox();
  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos || !norm) return;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (nx >= ny && nx >= nz) {
      uvs[i * 2] = z * scale;
      uvs[i * 2 + 1] = y * scale;
    } else if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = z * scale;
    } else {
      uvs[i * 2] = x * scale;
      uvs[i * 2 + 1] = y * scale;
    }
  }

  const uvAttr = new THREE.BufferAttribute(uvs, 2);
  geometry.setAttribute("uv", uvAttr);
  geometry.setAttribute("uv1", uvAttr.clone());
}

export interface ApplyPbrToPlainModelOpts {
  uvScale?: number;
  forceBoxUV?: boolean;
  concretePrefix?: string;
  brickPrefix?: string;
  asphaltPrefix?: string;
  grassPrefix?: string;
  woodPrefix?: string;
  tilesPrefix?: string;
  metalPrefix?: string;
  envMapIntensity?: number;
}

const KW_GLASS = ["glass", "window", "kaca"] as const;
const KW_WOOD = ["wood", "kayu", "desk", "table", "meja", "plank"] as const;
const KW_TILES = ["tile", "ubin", "floor", "lantai", "marble", "keramik"] as const;
const KW_GRASS = ["grass", "rumput", "park", "taman", "lawn", "ground"] as const;
const KW_ASPHALT = ["road", "jalan", "asphalt", "aspal", "street"] as const;
const KW_METAL = ["metal", "frame", "steel", "pipe", "iron", "besi"] as const;
const KW_BRICK = ["brick", "bata"] as const;

const hasKeyword = (text: string, words: readonly string[]): boolean => words.some((w) => text.includes(w));

/**
 * Upgrade plain/untextured architectural GLB meshes with Studio 2K 8-category PBR materials
 * (`glass`, `wood`, `tiles`, `grass`, `asphalt`, `metal`, `brick`, tinted `concrete`)
 * and non-destructive cloned Box-UVs (`uv` + `uv1`).
 */
export function applyPbrToPlainModel(root: THREE.Object3D, opts: ApplyPbrToPlainModelOpts = {}): THREE.Group {
  const clone = root.clone(true) as THREE.Group;
  const uvScale = opts.uvScale ?? 0.25;
  const forceBoxUV = opts.forceBoxUV ?? false;
  const envMapIntensity = opts.envMapIntensity;

  const concretePrefix = opts.concretePrefix ?? "concrete_wall_008";
  const brickPrefix = opts.brickPrefix ?? "red_brick_03";
  const asphaltPrefix = opts.asphaltPrefix ?? "asphalt_02";
  const grassPrefix = opts.grassPrefix ?? "aerial_grass_rock";
  const woodPrefix = opts.woodPrefix ?? "WoodFloor041";
  const tilesPrefix = opts.tilesPrefix ?? "Tiles074";
  const metalPrefix = opts.metalPrefix ?? "Metal032";

  const makeMat = (
    slot: string,
    texPrefix: string,
    roughness: number,
    metalness: number,
    env: number
  ): THREE.MeshStandardMaterial => {
    const m = getStudioMaterial(`pbr_bldg_${slot}_${texPrefix}`, {
      texPrefix,
      roughness,
      metalness,
      normalScale: 1.0,
    }) as THREE.MeshStandardMaterial;
    m.envMapIntensity = envMapIntensity ?? env;
    return m;
  };

  const concreteBase = makeMat("conc", concretePrefix, 0.9, 0.05, 0.85);
  const brickMat = makeMat("brick", brickPrefix, 0.85, 0.0, 0.85);
  const asphaltMat = makeMat("asphalt", asphaltPrefix, 0.88, 0.05, 0.9);
  const grassMat = makeMat("grass", grassPrefix, 0.95, 0.0, 0.75);
  const woodMat = makeMat("wood", woodPrefix, 0.65, 0.05, 1.0);
  const tilesMat = makeMat("tiles", tilesPrefix, 0.35, 0.1, 1.15);
  const metalMat = makeMat("metal", metalPrefix, 0.4, 0.85, 1.3);
  const glassMat = architecturalGlass("#0f172a", 0.45);
  glassMat.envMapIntensity = envMapIntensity ?? 1.5;

  clone.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;

    const needsNewUv = forceBoxUV || !m.geometry.attributes.uv || !m.geometry.attributes.uv1;
    if (needsNewUv) {
      const geo = m.geometry.clone();
      geo.userData.sharedAsset = false;
      if (forceBoxUV || !geo.attributes.uv) {
        applyBoxUV(geo, uvScale);
      } else if (!geo.attributes.uv1) {
        geo.setAttribute("uv1", geo.attributes.uv);
      }
      m.geometry = geo;
    }

    const origMat = Array.isArray(m.material) ? m.material[0] : m.material;
    const matName = origMat?.name ?? "";
    const tag = `${m.name} ${matName}`.toLowerCase();

    if (hasKeyword(tag, KW_GLASS)) {
      m.material = glassMat;
    } else if (hasKeyword(tag, KW_WOOD)) {
      m.material = woodMat;
    } else if (hasKeyword(tag, KW_TILES)) {
      m.material = tilesMat;
    } else if (hasKeyword(tag, KW_GRASS)) {
      m.material = grassMat;
    } else if (hasKeyword(tag, KW_ASPHALT)) {
      m.material = asphaltMat;
    } else if (hasKeyword(tag, KW_METAL)) {
      m.material = metalMat;
    } else if (hasKeyword(tag, KW_BRICK)) {
      m.material = brickMat;
    } else {
      const origCol =
        origMat && (origMat as THREE.MeshStandardMaterial).color
          ? (origMat as THREE.MeshStandardMaterial).color.clone()
          : new THREE.Color("#ffffff");
      const customConcrete = concreteBase.clone();
      customConcrete.userData.sharedAsset = false;
      customConcrete.color.lerp(origCol, 0.55);
      customConcrete.envMapIntensity = envMapIntensity ?? 0.85;
      m.material = customConcrete;
    }
  });

  return clone;
}

export interface PBRBuildingModelProps {
  url?: string;
  modelKey?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  targetHeight?: number;
  uvScale?: number;
  forceBoxUV?: boolean;
  concretePrefix?: string;
  brickPrefix?: string;
  asphaltPrefix?: string;
  grassPrefix?: string;
  woodPrefix?: string;
  tilesPrefix?: string;
  metalPrefix?: string;
}

/**
 * Drop-in R3F component that preloads a plain `.glb`/`.gltf` model (by `url` or catalog `modelKey`)
 * and upgrades its surfaces with 8-category 2K PBR materials (`glass`, `wood`, `tiles`, `grass`, `asphalt`, `metal`, `brick`, `concrete`) cleanly inside Remotion.
 */
export const PBRBuildingModel: React.FC<PBRBuildingModelProps> = ({
  url,
  modelKey,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  targetHeight = 1,
  uvScale = 0.25,
  forceBoxUV = false,
  concretePrefix = "concrete_wall_008",
  brickPrefix = "red_brick_03",
  asphaltPrefix = "asphalt_02",
  grassPrefix = "aerial_grass_rock",
  woodPrefix = "WoodFloor041",
  tilesPrefix = "Tiles074",
  metalPrefix = "Metal032",
}) => {
  const resolvedKey = useMemo(() => modelKey ?? (url ? `pbr_bldg_${url}` : ""), [modelKey, url]);

  const manifest = useMemo<GameAssetManifest>(() => {
    const base = getWorldAssetManifest(["core", "textures_v6_2k"]);
    const catalog = getWorldCatalog();
    const textures = { ...(base.textures ?? {}) };
    for (const prefix of [
      concretePrefix,
      brickPrefix,
      asphaltPrefix,
      grassPrefix,
      woodPrefix,
      tilesPrefix,
      metalPrefix,
    ]) {
      const entry = catalog.textures?.[prefix];
      if (!entry) continue;
      for (const [ch, rel] of Object.entries(entry.maps)) {
        textures[`${prefix}_${ch}`] = {
          url: toStudioAssetUrl(rel),
          srgb: ch === "diff" || ch === "emissive",
          repeat: [2, 2],
        };
      }
    }
    const models: Record<string, string> = {};
    if (url && resolvedKey) {
      models[resolvedKey] = toStudioAssetUrl(url);
    } else if (modelKey) {
      const catRec = catalog.models?.[modelKey];
      if (catRec?.path) models[modelKey] = toStudioAssetUrl(catRec.path);
    }
    return {
      models,
      textures,
    };
  }, [url, modelKey, resolvedKey, concretePrefix, brickPrefix, asphaltPrefix, grassPrefix, woodPrefix, tilesPrefix, metalPrefix]);

  const ready = useGameAssets(manifest);

  const object = useMemo(() => {
    if (!ready || !resolvedKey) return null;
    const raw = cloneGameModel(resolvedKey, targetHeight);
    if (!raw) return null;
    return applyPbrToPlainModel(raw, {
      uvScale,
      forceBoxUV,
      concretePrefix,
      brickPrefix,
      asphaltPrefix,
      grassPrefix,
      woodPrefix,
      tilesPrefix,
      metalPrefix,
    });
  }, [ready, resolvedKey, targetHeight, uvScale, forceBoxUV, concretePrefix, brickPrefix, asphaltPrefix, grassPrefix, woodPrefix, tilesPrefix, metalPrefix]);

  useEffect(() => {
    return () => {
      if (!object) return;
      object.traverse((child) => {
        const m = child as THREE.Mesh;
        if (m.geometry && m.geometry.userData?.sharedAsset === false) {
          m.geometry.dispose();
        }
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && mat.userData?.sharedAsset === false) {
            mat.dispose();
          }
        }
      });
    };
  }, [object]);

  if (!object) return null;
  const R3FPrimitive = "primitive" as unknown as React.ComponentType<{
    object: THREE.Object3D;
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number | [number, number, number];
  }>;
  return <R3FPrimitive object={object} position={position} rotation={rotation} scale={scale} />;
};

export interface RemotionPostEffectsProps {
  aoRadius?: number;
  aoIntensity?: number;
  bloom?: boolean;
  bloomThreshold?: number;
  bloomIntensity?: number;
  vignette?: boolean;
  vignetteOffset?: number;
  vignetteDarkness?: number;
  exposure?: number;
  useOutputPass?: boolean;
}

/** Thin alias wrapper over StudioPostFX (GTAO + UnrealBloom + Vignette + single OutputPass). */
export const RemotionPostEffects: React.FC<RemotionPostEffectsProps> = ({
  aoRadius = 0.55,
  aoIntensity = 0.78,
  bloom = true,
  bloomThreshold = 1.15,
  bloomIntensity = 0.3,
  vignette = true,
  vignetteOffset = 0.36,
  vignetteDarkness = 0.3,
  exposure = 1.0,
  useOutputPass = true,
}) => (
  <StudioPostFX
    aoRadius={aoRadius}
    aoIntensity={aoIntensity}
    bloom={bloom}
    bloomThreshold={bloomThreshold}
    bloomStrength={bloomIntensity}
    vignette={vignette}
    vignetteOffset={vignetteOffset}
    vignetteDarkness={vignetteDarkness}
    exposure={exposure}
    useOutputPass={useOutputPass}
  />
);

const CustomHdriEnvironment: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { scene, gl } = useThree();
  useLayoutEffect(() => {
    syncMaxAnisotropy(gl);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = gl.toneMappingExposure || 1.0;
    const hdr = getGameHdri("custom_studio_hdri");
    if (!hdr) return;
    const gen = new THREE.PMREMGenerator(gl);
    gen.compileEquirectangularShader();
    const rt = gen.fromEquirectangular(hdr.tex);
    rt.texture.userData.sharedAsset = true;
    gen.dispose();
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      rt.dispose();
    };
  }, [scene, gl, intensity]);
  return null;
};

function makeSoftGroundShadowTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, "rgba(0,0,0,0.42)");
  grad.addColorStop(0.65, "rgba(0,0,0,0.16)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.userData.sharedAsset = true;
  return t;
}

export interface RemotionStudioCanvasProps {
  children?: React.ReactNode;
  mood?: SceneMood;
  hdriPath?: string;
  bgColor?: string;
  fogDensity?: number;
  dpr?: number;
  contactShadows?: boolean;
  postEffects?: boolean;
  environmentIntensity?: number;
}

const StudioRig: React.FC<{
  bgColor: string;
  fogDensity: number;
  shadowTex: THREE.CanvasTexture | null;
}> = ({ bgColor, fogDensity, shadowTex }) => {
  const { scene } = useThree();

  useLayoutEffect(() => {
    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, fogDensity);

    const dir = new THREE.DirectionalLight("#ffffff", 2.2);
    dir.position.set(12, 20, 10);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 60;
    dir.shadow.camera.left = -20;
    dir.shadow.camera.right = 20;
    dir.shadow.camera.top = 20;
    dir.shadow.camera.bottom = -20;
    dir.shadow.bias = -0.0004;
    scene.add(dir);

    let shadowMesh: THREE.Mesh | null = null;
    let shadowGeo: THREE.PlaneGeometry | null = null;
    let shadowMat: THREE.MeshBasicMaterial | null = null;
    if (shadowTex) {
      shadowGeo = new THREE.PlaneGeometry(28, 28);
      shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
      });
      shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(0, 0.006, 0);
      shadowMesh.receiveShadow = true;
      scene.add(shadowMesh);
    }

    return () => {
      scene.remove(dir);
      dir.dispose();
      if (shadowMesh) scene.remove(shadowMesh);
      shadowGeo?.dispose();
      shadowMat?.dispose();
      scene.background = prevBg;
      scene.fog = prevFog;
    };
  }, [scene, bgColor, fogDensity, shadowTex]);

  return null;
};

/**
 * Convenience Remotion + R3F studio canvas with ACESFilmicToneMapping, FogExp2, 2048px directional shadows,
 * preloaded 2K HDRI PMREM reflections, optional floor contact shadow, and StudioPostFX (GTAO + Bloom + Vignette).
 */
export const RemotionStudioCanvas: React.FC<RemotionStudioCanvasProps> = ({
  children,
  mood,
  hdriPath = "sky/shanghai_bund_2k.hdr",
  bgColor = "#141824",
  fogDensity = 0.0035,
  dpr = 1,
  contactShadows = true,
  postEffects = true,
  environmentIntensity = 0.75,
}) => {
  const { width, height } = useVideoConfig();

  const manifest = useMemo<GameAssetManifest>(() => {
    if (mood) {
      const worldManifest = getWorldAssetManifest(["hdris_all"]);
      return { hdris: worldManifest.hdris };
    }
    return {
      hdris: {
        custom_studio_hdri: toStudioAssetUrl(hdriPath),
      },
    };
  }, [mood, hdriPath]);

  const ready = useGameAssets(manifest);
  const shadowTex = useMemo(() => (contactShadows ? makeSoftGroundShadowTex() : null), [contactShadows]);

  useEffect(() => {
    return () => {
      shadowTex?.dispose();
    };
  }, [shadowTex]);

  if (!ready) {
    return <AbsoluteFill style={{ backgroundColor: bgColor }} />;
  }

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      dpr={dpr}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <StudioRig bgColor={bgColor} fogDensity={fogDensity} shadowTex={shadowTex} />
      {mood ? <StudioEnvironment mood={mood} /> : <CustomHdriEnvironment intensity={environmentIntensity} />}
      {children}
      {postEffects && <RemotionPostEffects bloom exposure={1.0} />}
    </ThreeCanvas>
  );
};
