import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { auditZeroClipping, makeBoxCollider, makeCylinderCollider } from "../../src/kit/physics/LocomotionAndCollision";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

// Studio v7.8 Zero-Clipping 3D Spatial Collision Audit across overpass actors & props!
const obstacles = [
  makeBoxCollider("overpass_rail", 0, 6.18, 9.2, 0.2),
  makeCylinderCollider("cone_left", -4.8, 7.4, 0.26),
  makeCylinderCollider("cone_right", 3.6, 7.4, 0.26),
];
const actors = [
  { id: "host_eng", x: -1.65, z: 8.35 },
  { id: "budi", x: 1.35, z: 8.35 },
  { id: "slamet", x: 0.0, z: 9.25 },
];
const clipRes = auditZeroClipping(actors, obstacles, { toleranceM: 0.008, label: "overpass" });
console.log(`COLLISION_AUDIT: pass=${clipRes.pass} maxPen=${clipRes.maxPenetrationM.toFixed(4)}m violations=${clipRes.violations.length}`);
if (!clipRes.pass) {
  console.log(clipRes.violations.join("\n"));
  ok = false;
}

console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
