import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { audit3DMeshCollisions } from "../../src/kit/physics/ContactAndMeshCollision";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
import { buildStaticObstacles, evalEpisodeWorldState } from "./Episode";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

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

const testProps: UniversalPropKind[] = ["phone", "wrench"];
let maxGripErr = 0;
for (const k of testProps) {
  const r = computePrecisionGripTransform(buildUniversalPropMesh(k), GRIP_SPECS[k]);
  maxGripErr = Math.max(maxGripErr, r.gripError);
  if (r.gripError > 0.005) ok = false;
}
console.log(`GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);

const obstacles = buildStaticObstacles();
let maxOverlap3D = 0;
let checks3D = 0;
let ccChecks = 0, coChecks = 0, ooChecks = 0;
let printedErr = 0;
for (let f = 0; f < FRAMES; f++) {
  const sim = evalEpisodeWorldState(f, obstacles);
  const meshRes = audit3DMeshCollisions(sim.actorBoxes, sim.worldBoxes, {
    toleranceM: 0.012,
    ignorePairs: sim.ignorePairs,
    auditObjectPairs: true,
  });
  checks3D += meshRes.checks;
  ccChecks += meshRes.actorActorChecks;
  coChecks += meshRes.actorObjectChecks;
  ooChecks += meshRes.objectObjectChecks;
  if (meshRes.maxOverlapM > maxOverlap3D) maxOverlap3D = meshRes.maxOverlapM;
  if (!meshRes.pass) {
    if (printedErr < 12 && meshRes.violations.length) {
      console.error(`f${f}:`, meshRes.violations.slice(0, 3).join("; "));
      printedErr++;
    }
    ok = false;
  }
}
console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${checks3D} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m`
);
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
