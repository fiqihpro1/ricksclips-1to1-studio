// Studio v8.7 Universal High-Poly Cinema GLB Asset Mounter (124+ Poly Haven & Sketchfab CC Models!).
// Automatically mounts real sculpted high-poly .glb/.gltf models (with real bevels, normal maps, roughness maps & cast shadows)
// whenever cached in RTX VRAM by <RemotionAssetGate>, falling back gracefully to beveled procedural geometry in headless Node checks!
import * as THREE from "three";
import { cloneGameModel } from "../../../kit/sets/glb";

export interface CinemaAssetOpts {
  pos?: [number, number, number];
  rotY?: number;
  rot?: [number, number, number];
  scaleMul?: number;
  maxDim?: number;
  castShadow?: boolean;
}

/**
 * Mount a real high-poly Poly Haven / Sketchfab .glb model from public/game_assets/catalog.json (124+ models!)
 * with automatic fallbackBuilder when running headless Node collision audits or if not yet fetched.
 */
export function mountCinemaAsset(
  catalogKey: string,
  targetHeight: number,
  opts: CinemaAssetOpts = {},
  fallbackBuilder?: () => THREE.Object3D
): THREE.Object3D {
  const realGlb = cloneGameModel(catalogKey, targetHeight, opts);
  if (realGlb) {
    realGlb.name = `cinema_glb_${catalogKey}`;
    return realGlb;
  }
  if (fallbackBuilder) {
    const fb = fallbackBuilder();
    if (opts.pos) fb.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    if (opts.rotY !== undefined) fb.rotation.y = opts.rotY;
    if (opts.rot) fb.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    return fb;
  }
  const empty = new THREE.Group();
  empty.name = `cinema_placeholder_${catalogKey}`;
  if (opts.pos) empty.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  return empty;
}
