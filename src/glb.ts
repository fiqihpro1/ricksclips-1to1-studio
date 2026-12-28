// Step 1: Synchronized Remotion WebGL Asset Gate, GPU Texture Warmup, and Universal GLB/PBR Loaders.
// Guarantees DRACOLoader + KTX2Loader + MeshoptDecoder models and 2K PBR textures finish uploading
// to RTX VRAM via delayRender() / continueRender() and <Suspense> before Remotion captures frame 0.
import React, { Suspense, useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import {
  areGameAssetsCached,
  cloneGameModel,
  cloneRiggedModel,
  getGameHdri,
  getGameTexture,
  getModelAnimations,
  getStudioGameAssets,
  loadGLBProp,
  makePbrMaterial,
  manifestCacheKey,
  preloadGameAssets,
  readSuspenseGameAssets,
  syncMaxAnisotropy,
  toStudioAssetUrl,
  useGameAssets,
  useRemotionGLB,
  useSuspenseGameAssets,
  warmUpGpuAssets,
  type GameAssetManifest,
  type TextureAssetEntry,
} from "../kit/sets/glb";

export {
  areGameAssetsCached,
  cloneGameModel,
  cloneRiggedModel,
  getGameHdri,
  getGameTexture,
  getModelAnimations,
  getStudioGameAssets,
  loadGLBProp,
  makePbrMaterial,
  manifestCacheKey,
  preloadGameAssets,
  readSuspenseGameAssets,
  syncMaxAnisotropy,
  toStudioAssetUrl,
  useGameAssets,
  useRemotionGLB,
  useSuspenseGameAssets,
  warmUpGpuAssets,
};
export type { GameAssetManifest, TextureAssetEntry };

const SuspenseAssetTrigger: React.FC<{ manifest: GameAssetManifest; cacheKey?: string; children: React.ReactNode }> = ({
  manifest,
  cacheKey,
  children,
}) => {
  useSuspenseGameAssets(manifest, cacheKey);
  return React.createElement(React.Fragment, null, children);
};

/**
 * Wraps ThreeCanvas or scene children in React <Suspense> + Remotion delayRender()
 * so external .glb/.gltf (Draco/KTX2/Meshopt) and 2K PBR textures never miss frame 0.
 */
export const RemotionAssetGate: React.FC<{
  manifest: GameAssetManifest;
  cacheKey?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}> = ({ manifest, cacheKey, fallback = null, children }) => {
  return React.createElement(
    Suspense,
    { fallback },
    React.createElement(SuspenseAssetTrigger, { manifest, cacheKey, children })
  );
};

/**
 * Mounts inside <ThreeCanvas> to synchronously upload all preloaded textures and GLB materials
 * into GPU VRAM via gl.initTexture() prior to first rendered frame.
 */
export const GpuTextureWarmup: React.FC<{ manifest: GameAssetManifest }> = ({ manifest }) => {
  const { gl } = useThree();
  useLayoutEffect(() => {
    warmUpGpuAssets(gl, manifest);
  }, [gl, manifest]);
  return null;
};
