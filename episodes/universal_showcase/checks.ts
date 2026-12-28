import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { MOODS } from "../../kit/sets/lighting";
import { UNIVERSAL_CATEGORIES, UNIVERSAL_PRESET_IDS, UNIVERSAL_PRESETS } from "../../src/data/universalPresets";
import { placeCollisionFree } from "../../src/kit/clutter/FloraFurnitureScatter";
import {
  buildUniversalPropMesh,
  computePrecisionGripTransform,
  GRIP_SPECS,
  type UniversalPropKind,
} from "../../src/kit/sockets/UniversalPrecisionGrip";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;

// 1. Validate Universal Cross-Era Presets (all 9 presets cover all 9 categories)
if (UNIVERSAL_PRESET_IDS.length < 9) {
  console.error(`PRESET_ERR: expected >= 9 presets, got ${UNIVERSAL_PRESET_IDS.length}`);
  ok = false;
}
for (const pid of UNIVERSAL_PRESET_IDS) {
  const p = UNIVERSAL_PRESETS[pid];
  if (!MOODS[p.atmosphere.mood]) {
    console.error(`PRESET_ERR(${pid}): unknown SceneMood '${p.atmosphere.mood}'`);
    ok = false;
  }
  for (const cat of UNIVERSAL_CATEGORIES) {
    const arr = p.assets[cat];
    if (!Array.isArray(arr) || arr.length === 0) {
      console.error(`PRESET_ERR(${pid}): empty category '${cat}'`);
      ok = false;
    }
  }
}
console.log(`PRESETS_CHECK: presets=${UNIVERSAL_PRESET_IDS.length}, categories=${UNIVERSAL_CATEGORIES.length}, ok=${ok}`);

// 2. Validate Camera Choreography (Simplex handheld + multi-era cuts, STILL < 8%)
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 10, maxStillPct: 8, maxFov: 90 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

// 3. Validate Box3 Precision Grip on representative tools & weapons
const testProps: UniversalPropKind[] = [
  "sword",
  "shield",
  "spear",
  "bow",
  "axe",
  "pistol",
  "rifle",
  "laser_sword",
  "oil_bottle",
  "torch",
];
let maxGripErr = 0;
for (const kind of testProps) {
  const mesh = buildUniversalPropMesh(kind);
  const res = computePrecisionGripTransform(mesh, GRIP_SPECS[kind]);
  maxGripErr = Math.max(maxGripErr, res.gripError);
  if (res.gripError > 0.005 || res.boxSizeM.length() < 0.05) {
    console.error(`GRIP_ERR(${kind}): gripError=${res.gripError.toFixed(5)}, size=${res.boxSizeM.toArray().join(",")}`);
    ok = false;
  }
}
console.log(`PRECISION_GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);

// 4. Validate Collision-Free Scatter Placement across 80 items + exclusion zones
const zones = [
  { x: 0, z: 0, radius: 5.5 },
  { x: 0, z: -9.0, radius: 7.5 },
];
const pts = placeCollisionFree({
  minX: -28,
  maxX: 28,
  minZ: -28,
  maxZ: 14,
  count: 80,
  radius: 0.75,
  minSpacing: 1.5,
  exclusionZones: zones,
  seed: 99,
});
let overlaps = 0;
for (let i = 0; i < pts.length; i++) {
  for (const ez of zones) {
    if (Math.hypot(pts[i].x - ez.x, pts[i].z - ez.z) < ez.radius + pts[i].radius - 1e-4) overlaps++;
  }
  for (let j = i + 1; j < pts.length; j++) {
    if (Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z) < Math.max(1.5, pts[i].radius + pts[j].radius) - 1e-4) {
      overlaps++;
    }
  }
}
console.log(`COLLISION_FREE_CHECK: placed=${pts.length}, overlaps=${overlaps}`);
if (pts.length < 40 || overlaps > 0) ok = false;

console.log(`RESULT: ${ok ? "PASS" : "FAIL"}`);
if (!ok) process.exit(1);
