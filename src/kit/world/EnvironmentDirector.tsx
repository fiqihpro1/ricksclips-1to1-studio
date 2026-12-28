// @RicksClips3000 5-Pillar Environment Integration Director (Studio v7.1):
// 1. Environmental Physics (wave buoyancy heave/pitch/roll for ships, wind lean, terrain slope, low-G float, sea spray)
// 2. Spatial Interaction (sliding barrels, rolling cannonball, mast wobble, swinging lantern pendulum, foreground framing)
// 3. Site-Specific Parody & Situational Irony Signs (A-frame "WET DECK", plaque "NO RUNNING", banner "SAFETY FIRST", etc.)
// 4. Visual Lighting Sync (practical lantern/window lights riding hands & dimming on power cuts, lightning surges)
// 5. Camera Horizon Coupling (subtle wave roll + action-direction tracking without exceeding ROLL <= 18°)
import * as THREE from "three";
import type { CamFrame } from "../../../checkers/camera_check";
import { INK, inkMat, type SiteLight } from "../../../kit/character/paint";
import { bevelBox } from "../../../kit/world/clutter";
import type { LocationType } from "../../data/universalPresets";
import { paintedSignMat, paintedWoodMat } from "../materials/paintedTextures";
import { sampleOceanBuoyancy } from "./TerrainAndWeather";

export interface EnvironmentPhysicsState {
  heaveY: number;
  pitchX: number;
  rollZ: number;
  windDir: [number, number];
  /** Instantaneous downhill slide offset (metres) driven by roll slope & gravity. */
  slideX: number;
  /** Subtle camera horizon roll coupling (degrees). */
  camRollDeg: number;
  /** 0..1 sea-spray / splash burst strength on big wave troughs. */
  sprayIntensity: number;
}

/** Compute deterministic environmental physics state across all 9 biomes. */
export function evalEnvironmentPhysics(
  locationType: LocationType,
  frame: number,
  fps = 30,
  opts: { intensity?: number; windSpeed?: number; ampScale?: number } = {}
): EnvironmentPhysicsState {
  const t = frame / Math.max(1, fps);
  const k = opts.ampScale ?? 1.0;
  const wind = opts.windSpeed ?? 1.0;

  if (locationType === "stormy_sea") {
    const b = sampleOceanBuoyancy(0, 1.0, 0, 18.0, 7.6, frame, fps, "stormy");
    const heaveY = b.y * 0.42 * k;
    const pitchX = b.rx * 0.48 * k;
    const rollZ = Math.max(-0.085, Math.min(0.085, b.rz * 0.55 * k + Math.sin(t * 1.45) * 0.022 * k));
    const slideX = Math.max(-0.55, Math.min(0.55, -Math.sin(rollZ) * 6.5));
    const sprayIntensity = Math.max(0, Math.sin(t * 2.1 - 0.6) - 0.35) / 0.65;
    return {
      heaveY,
      pitchX,
      rollZ,
      windDir: [-0.85 * wind, 0.25 * wind],
      slideX,
      camRollDeg: (-rollZ * 180) / Math.PI * 0.32,
      sprayIntensity: Math.min(1, sprayIntensity),
    };
  }
  if (locationType === "outer_space") {
    const floatY = Math.sin(t * 1.2) * 0.09 * k;
    return {
      heaveY: floatY,
      pitchX: Math.sin(t * 0.7) * 0.015 * k,
      rollZ: Math.cos(t * 0.9) * 0.018 * k,
      windDir: [0, 0],
      slideX: Math.sin(t * 0.55) * 0.14 * k,
      camRollDeg: Math.sin(t * 0.6) * 0.8,
      sprayIntensity: 0,
    };
  }
  if (locationType === "snow_mountain") {
    return {
      heaveY: 0,
      pitchX: 0,
      rollZ: 0,
      windDir: [-0.9 * wind, 0.18 * wind],
      slideX: Math.sin(t * 1.6) * 0.08 * k,
      camRollDeg: Math.sin(t * 0.8) * 0.3,
      sprayIntensity: 0,
    };
  }
  return {
    heaveY: 0,
    pitchX: 0,
    rollZ: 0,
    windDir: [-0.45 * wind, 0.1 * wind],
    slideX: 0,
    camRollDeg: 0,
    sprayIntensity: 0,
  };
}

/** Couple subtle camera horizon roll to the live environment roll without violating ROLL <= 18°. */
export function applyHorizonRoll(cam: CamFrame, extraRollDeg: number): CamFrame {
  return { ...cam, roll: Math.max(-16, Math.min(16, (cam.roll ?? 0) + extraRollDeg)) };
}

/** Build a crisp inked wooden barrel that slides/rolls physically across a tilted deck. */
export function buildRollingBarrel(opts: { radius?: number; height?: number; color?: string } = {}): THREE.Group {
  const r = opts.radius ?? 0.32;
  const h = opts.height ?? 0.78;
  const g = new THREE.Group();
  const woodM = paintedWoodMat(opts.color ?? "#8c5128", [2, 1]);
  const bandM = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.65 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 14), woodM);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, h + 0.02, 14), inkMat(INK, THREE.BackSide));
  body.add(hull);
  for (const by of [h * 0.18, h * 0.82]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, 0.025, 6, 16), bandM);
    band.rotation.x = Math.PI / 2;
    band.position.y = by;
    g.add(band);
  }
  g.add(body);
  return g;
}

/** Build a heavy inked iron cannonball rolling back and forth with ship tilt. */
export function buildRollingCannonball(radius = 0.14): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#2b3648", roughness: 0.36, metalness: 0.78 });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), mat);
  sphere.position.y = radius;
  sphere.castShadow = true;
  const hull = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.08, 14, 10), inkMat(INK, THREE.BackSide));
  sphere.add(hull);
  g.add(sphere);
  return g;
}

/** Build a swinging pendulum lantern suspended beneath a beam or cabin overhang. */
export function buildSwingingLantern(frame: number, shipRollZ: number, fps = 30, lit = true): THREE.Group {
  const t = frame / Math.max(1, fps);
  const pivot = new THREE.Group();
  const sway = -shipRollZ * 2.2 + Math.sin(t * 3.1) * 0.14;
  pivot.rotation.z = sway;
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), inkMat(INK));
  chain.position.y = -0.325;
  const body = new THREE.Mesh(
    bevelBox(0.24, 0.32, 0.24, 0.03),
    lit
      ? new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false })
      : new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.7 })
  );
  body.position.y = -0.78;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 4), inkMat(INK));
  cap.position.y = -0.56;
  cap.rotation.y = Math.PI / 4;
  pivot.add(chain, body, cap);
  if (lit) {
    const pt = new THREE.PointLight("#ffb347", 4.2 + Math.sin(t * 9.0) * 0.18, 7.5, 1.6);
    pt.position.set(0, -0.78, 0.05);
    pivot.add(pt);
  }
  return pivot;
}

/** Build a contextual irony / parody sign prop (A-frame caution, nailed plaque, or overhead banner). */
export function buildIronySignProp(opts: {
  kind: "aframe" | "plaque" | "banner";
  text: string;
  bgColor?: string;
  textColor?: string;
  width?: number;
  height?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? (opts.kind === "aframe" ? 0.68 : opts.kind === "plaque" ? 1.05 : 2.35);
  const h = opts.height ?? (opts.kind === "aframe" ? 0.86 : opts.kind === "plaque" ? 0.42 : 0.66);
  const bg = opts.bgColor ?? (opts.kind === "aframe" ? "#facc15" : "#1e293b");
  const fg = opts.textColor ?? (opts.kind === "aframe" ? "#111827" : "#fde047");
  const faceMat = paintedSignMat(opts.text, bg, fg, opts.kind !== "aframe");
  const frameMat = new THREE.MeshStandardMaterial({ color: opts.kind === "aframe" ? "#eab308" : "#5c3920", roughness: 0.65 });

  if (opts.kind === "aframe") {
    const fPanel = new THREE.Mesh(bevelBox(w, h, 0.04, 0.02), frameMat);
    fPanel.position.set(0, h * 0.47, 0.13);
    fPanel.rotation.x = -0.22;
    fPanel.castShadow = true;
    const fFace = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.72), faceMat);
    fFace.position.set(0, h * 0.5, 0.155);
    fFace.rotation.x = -0.22;
    const bPanel = new THREE.Mesh(bevelBox(w, h, 0.04, 0.02), frameMat);
    bPanel.position.set(0, h * 0.47, -0.13);
    bPanel.rotation.x = 0.22;
    g.add(fPanel, fFace, bPanel);
  } else if (opts.kind === "plaque") {
    const board = new THREE.Mesh(bevelBox(w, h, 0.08, 0.02), frameMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.82), faceMat);
    face.position.z = 0.045;
    g.add(board, face);
  } else {
    const board = new THREE.Mesh(bevelBox(w, h, 0.12, 0.03), frameMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.8), faceMat);
    face.position.z = 0.068;
    g.add(board, face);
  }
  return g;
}

/** White sea-spray foam bursts shooting up behind the ship rail on big wave crests. */
export function buildSeaSprayBurst(
  origin: [number, number, number],
  frame: number,
  sprayIntensity: number,
  count = 14
): THREE.Group | null {
  if (sprayIntensity <= 0.08) return null;
  const g = new THREE.Group();
  g.userData.noAO = true;
  g.userData.noInk = true;
  const mat = new THREE.MeshBasicMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.62 * sprayIntensity,
    depthWrite: false,
  });
  for (let i = 0; i < count; i++) {
    const ph = (frame * 0.18 + i * 0.9) % 1.0;
    const x = origin[0] + Math.sin(i * 2.3 + frame * 0.05) * 1.45;
    const y = origin[1] + (ph * 2.1 - ph * ph * 1.6) * sprayIntensity;
    const z = origin[2] + Math.cos(i * 1.7) * 0.35;
    const r = (0.1 + (1 - ph) * 0.16) * (0.6 + sprayIntensity * 0.6);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    drop.position.set(x, y, z);
    g.add(drop);
  }
  return g;
}

/** Synced dynamic scene lighting state reacting to power cuts, lightning & lanterns. */
export function evalSyncedLighting(opts: {
  isDarkOut: boolean;
  isLightning: boolean;
  frame: number;
  baseBg: string;
  baseFog: string;
  baseFogDensity: number;
  baseSkyIntensity: number;
  baseSunIntensity: number;
}): {
  bgColor: string;
  fogColor: string;
  fogDensity: number;
  skyIntensity: number;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  lanternFlicker: number;
} {
  const flicker = 1.0 + Math.sin(opts.frame * 0.85) * 0.04; // ±4% flame flicker (look_and_light.md §4!)
  if (opts.isLightning) {
    return {
      bgColor: "#4880d8",
      fogColor: "#3566bd",
      fogDensity: 0.009,
      skyIntensity: 3.4,
      sunIntensity: 4.4,
      fillColor: "#dbeafe",
      fillIntensity: 1.5,
      lanternFlicker: flicker,
    };
  }
  if (opts.isDarkOut) {
    return {
      bgColor: "#0a1a3a",
      fogColor: "#0e2248",
      fogDensity: 0.013,
      skyIntensity: 0.72,
      sunIntensity: 0.42,
      fillColor: "#6f9df5",
      fillIntensity: 0.68,
      lanternFlicker: flicker * 0.9,
    };
  }
  return {
    bgColor: opts.baseBg,
    fogColor: opts.baseFog,
    fogDensity: opts.baseFogDensity,
    skyIntensity: Math.max(opts.baseSkyIntensity, 1.85),
    sunIntensity: opts.baseSunIntensity,
    fillColor: "#cfe3ff",
    fillIntensity: 1.1,
    lanternFlicker: flicker,
  };
}

/** Build live per-frame character SiteLight so white bean faces & coats catch real lanterns, moonlight & lightning! */
export function evalCharacterSiteLight(opts: {
  isDarkOut: boolean;
  isLightning: boolean;
  frame: number;
  /** Up to 2 active world lamp positions in D-space (e.g. handheld lantern & hanging cabin lamp). */
  lampsD?: Array<{ pos: [number, number, number]; color?: string; strength?: number; reach?: number }>;
}): SiteLight {
  const flicker = 1.0 + Math.sin(opts.frame * 0.85) * 0.04;
  const lamps = (opts.lampsD ?? []).slice(0, 2).map((lp) => ({
    pos: lp.pos,
    color: lp.color ?? "#ffaa44",
    strength: (lp.strength ?? (opts.isDarkOut ? 0.42 : 0.92)) * flicker,
    reach: lp.reach ?? 8.5,
  }));
  if (opts.isLightning) {
    return { color: "#e6f2ff", ambient: "#9cbfff", lamps };
  }
  if (opts.isDarkOut) {
    return { color: "#c2d7ff", ambient: "#6a80b8", lamps };
  }
  return { color: "#fff4e6", ambient: "#9cb0de", lamps };
}
