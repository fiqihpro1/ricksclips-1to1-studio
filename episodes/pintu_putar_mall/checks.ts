// Studio v7.8 Hard Verification Checks: Camera + Precision Grip + Frame-by-Frame Zero-Clipping Audit!
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
import {
  auditZeroClipping, evalGroundedLocomotion, makeBoxCollider, makeCylinderCollider,
  resolveSceneCollisions, type SpatialCollider,
} from "../../src/kit/physics/LocomotionAndCollision";
import { F_GLASS_SLAM, F_PAYOFF_0, F_POSTER_0, F_SPRINT_0, FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112, hookScaleCutBefore: 40, maxShotFrames: 180 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

const testProps: UniversalPropKind[] = ["mug", "phone"];
let maxGripErr = 0;
for (const k of testProps) {
  const r = computePrecisionGripTransform(buildUniversalPropMesh(k), GRIP_SPECS[k]);
  maxGripErr = Math.max(maxGripErr, r.gripError);
  if (r.gripError > 0.005) ok = false;
}
console.log(`GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);

// Studio v7.8 Frame-by-Frame Zero-Clipping & Planted-Foot Locomotion Audit!
const mallObstacles: SpatialCollider[] = [
  makeBoxCollider("mall_wall_L", -5.25, -3.2, 7.2, 0.65),
  makeBoxCollider("mall_pillar_mid", 2.05, -3.2, 1.1, 0.65),
  makeBoxCollider("mall_wall_R", 7.65, -3.2, 5.8, 0.65),
  makeCylinderCollider("revolving_door_drum", 0, -3.2, 1.46),
  makeBoxCollider("side_glass_door", 3.68, -3.2, 2.15, 0.25),
  makeCylinderCollider("bollard_0", -2.35, 0.15, 0.16),
  makeCylinderCollider("bollard_1", 2.25, 0.25, 0.16),
  makeBoxCollider("plaza_bench", -2.75, -1.35, 1.85, 0.62),
  makeBoxCollider("planter_R", 5.25, -1.45, 0.9, 0.9),
];

let maxPen = 0;
let checkedFrames = 0;
const clipViolations: string[] = [];

// Audit Shot 1 passing pair across every frame!
for (let f = 0; f < F_POSTER_0; f++) {
  const eLoc = evalGroundedLocomotion({ from: [-1.45, 0.88], to: [0.95, 0.82], f0: 0, f1: F_POSTER_0, frame: f, mode: "walk", obstacles: mallObstacles });
  const vLoc = evalGroundedLocomotion({ from: [1.55, 0.05], to: [-0.85, 0.12], f0: 0, f1: F_POSTER_0, frame: f, mode: "walk", obstacles: mallObstacles });
  const res = resolveSceneCollisions(
    [{ id: "eng", x: eLoc.x, z: eLoc.z, vel: [1, 0] }, { id: "vis", x: vLoc.x, z: vLoc.z, vel: [-1, 0] }],
    mallObstacles,
    { minObstacleGap: 0.05, minActorGap: 0.14 }
  );
  const a = auditZeroClipping(res, mallObstacles, { label: `s01_f${f}` });
  maxPen = Math.max(maxPen, a.maxPenetrationM);
  if (!a.pass) clipViolations.push(...a.violations);
  checkedFrames++;
}

// Audit Shot 4 sprint path before glass contact (curves cleanly around security guard at [1.55, -0.18]!)
const sprintObstacles = [...mallObstacles, makeCylinderCollider("sec_guard", 1.55, -0.18, 0.36)];
for (let f = F_SPRINT_0; f < F_GLASS_SLAM; f++) {
  const sLoc = evalGroundedLocomotion({ from: [0.65, -0.42], to: [3.48, -2.55], via: [2.25, -1.55], f0: F_SPRINT_0, f1: F_GLASS_SLAM, frame: f, mode: "run", obstacles: sprintObstacles });
  const a = auditZeroClipping([{ id: "vis", x: sLoc.x, z: sLoc.z }, { id: "sec", x: 1.55, z: -0.18 }], mallObstacles, { label: `s04_f${f}` });
  maxPen = Math.max(maxPen, a.maxPenetrationM);
  if (!a.pass) clipViolations.push(...a.violations);
  checkedFrames++;
}

// Audit Shot 6B passing recovery!
for (let f = F_PAYOFF_0; f < FRAMES; f++) {
  const eLoc = evalGroundedLocomotion({ from: [-0.85, 0.55], to: [0.05, 0.42], f0: F_PAYOFF_0, f1: FRAMES - 2, frame: f, mode: "stroll", obstacles: mallObstacles });
  const res = resolveSceneCollisions([{ id: "vis", x: 0.72, z: -0.82, locked: true }, { id: "eng", x: eLoc.x, z: eLoc.z, vel: [1, 0] }], mallObstacles, { minObstacleGap: 0.05, minActorGap: 0.16 });
  const a = auditZeroClipping(res, mallObstacles, { label: `s06b_f${f}` });
  maxPen = Math.max(maxPen, a.maxPenetrationM);
  if (!a.pass) clipViolations.push(...a.violations);
  checkedFrames++;
}

if (clipViolations.length > 0) {
  ok = false;
  console.log("ZERO_CLIP_VIOLATIONS:", clipViolations.slice(0, 6).join(" | "));
}
console.log(`ZERO_CLIP_CHECK: frames=${checkedFrames}, maxPenetrationM=${maxPen.toFixed(6)}m -> ${clipViolations.length === 0 ? "PASS" : "FAIL"}`);
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
