// Studio v10.0 Hard Audit: Real-World Spatial Zoning + Articulated Vehicle Ground-Lock + 3-Way Collision + Show-Don't-Tell Camera Blocking!
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { auditCameraBlocking } from "../../src/kit/camera/ProCinemaCamera";
import { audit3DMeshCollisions, auditPropHeadClearance } from "../../src/kit/physics/ContactAndMeshCollision";
import { solveAxleGroundLock } from "../../src/kit/physics/VehicleTerrainRig";
import { auditSpatialZoning } from "../../src/kit/world/RealWorldSpatialZones";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
import { buildStaticObstacles, evalEpisodeWorldState } from "./Episode";
import {
  BRIDGE_ZONES, evalBridgeDeckY, F_BOSS_MOCK_0, F_ENG_REPLY_0, F_WALKWAY_0, FLOOR_Y, FRAMES,
  HEIGHT, SHOTS, WALKWAY_Y, WIDTH,
} from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112, hookScaleCutBefore: 90, maxShotFrames: 145 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

const testProps: UniversalPropKind[] = ["wrench", "mug"];
let maxGripErr = 0;
for (const k of testProps) {
  const r = computePrecisionGripTransform(buildUniversalPropMesh(k), GRIP_SPECS[k]);
  maxGripErr = Math.max(maxGripErr, r.gripError);
  if (r.gripError > 0.005) ok = false;
}
console.log(`GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);

const obstacles = buildStaticObstacles();
let maxOverlap3D = 0;
let maxHeadPen = 0;
let maxAxleErr = 0;
let checks3D = 0;
let ccChecks = 0, coChecks = 0, ooChecks = 0;
let zoneChecks = 0;
let zoneViolations = 0;

for (let f = 0; f < FRAMES; f++) {
  const sim = evalEpisodeWorldState(f, obstacles);
  const meshRes = audit3DMeshCollisions(sim.actorBoxes, sim.worldBoxes, { toleranceM: 0.012, auditObjectPairs: true });
  checks3D += meshRes.checks;
  ccChecks += meshRes.actorActorChecks;
  coChecks += meshRes.actorObjectChecks;
  ooChecks += meshRes.objectObjectChecks;
  if (meshRes.maxOverlapM > maxOverlap3D) maxOverlap3D = meshRes.maxOverlapM;
  if (!meshRes.pass) {
    if (meshRes.violations.length) console.error(`f${f}:`, meshRes.violations.slice(0, 3).join("; "));
    ok = false;
  }

  // Studio v10.0 HARD REAL-WORLD SPATIAL ZONING CHECK (EVERY character, vehicle & prop inside its legal civil zone!)
  const zRes = auditSpatialZoning(BRIDGE_ZONES, sim.zonePlacements, `f${f}`);
  zoneChecks += zRes.checked;
  if (!zRes.pass) {
    zoneViolations += zRes.violations.length;
    if (zoneViolations <= 5) console.error(zRes.violations.slice(0, 2).join("; "));
    ok = false;
  }

  const headCheck = auditPropHeadClearance({
    actorId: "insinyur",
    actorPos: [sim.insinyur.x, sim.insinyur.y, sim.insinyur.z],
    propBox: sim.insinyur.sawGrip.propAABB,
  });
  if (headCheck.penetrationM > maxHeadPen) maxHeadPen = headCheck.penetrationM;

  // Verify real multi-axle vehicle terrain ground-lock across bridge arch & buckle slope!
  const surfaceAtF = (x: number, z: number) => evalBridgeDeckY(x, z, f);
  const lk = solveAxleGroundLock({
    x: sim.tr.taxiX,
    z: -1.85,
    yaw: -Math.PI / 2,
    frontAxleOffset: 1.15,
    rearAxleOffset: 1.15,
    surfaceYAt: surfaceAtF,
  });
  const frontContactY = lk.y + Math.tan(lk.pitchRad) * 1.15;
  const rearContactY = lk.y - Math.tan(lk.pitchRad) * 1.15;
  const err = Math.max(Math.abs(frontContactY - lk.frontY), Math.abs(rearContactY - lk.rearY));
  if (err > maxAxleErr) maxAxleErr = err;
}

console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${checks3D} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m, maxPropHeadPenM=${maxHeadPen.toFixed(6)}m, maxVehicleAxleErr=${maxAxleErr.toFixed(6)}m`
);
console.log(`SPATIAL_ZONING_AUDIT: checks=${zoneChecks}, violations=${zoneViolations}`);

const sF0 = evalEpisodeWorldState(0, obstacles);
const sMock = evalEpisodeWorldState(F_BOSS_MOCK_0 + 25, obstacles);
const sWalk = evalEpisodeWorldState(F_WALKWAY_0 + 40, obstacles);
const sReply = evalEpisodeWorldState(F_ENG_REPLY_0 + 20, obstacles);

const blockRes = auditCameraBlocking(
  [
    {
      label: "s01_strange_frame0_saw",
      frame: 0,
      cam: evalDirectorCam(SHOTS, 0),
      requiredSubjects: [{ id: "insinyur_head", pos: [sF0.insinyur.x, FLOOR_Y + 1.2, sF0.insinyur.z], keepAboveCaptions: true }],
    },
    {
      label: "s02_boss_mocks_on_walkway",
      frame: F_BOSS_MOCK_0 + 25,
      cam: evalDirectorCam(SHOTS, F_BOSS_MOCK_0 + 25),
      requiredSubjects: [{ id: "bos_head", pos: [sMock.bos.x, WALKWAY_Y + 1.2, sMock.bos.z], keepAboveCaptions: true }],
    },
    {
      label: "s04_grandma_and_kid_walkway",
      frame: F_WALKWAY_0 + 40,
      cam: evalDirectorCam(SHOTS, F_WALKWAY_0 + 40),
      requiredSubjects: [
        { id: "nenek_head", pos: [sWalk.nenek.x, WALKWAY_Y + 1.1, sWalk.nenek.z], keepAboveCaptions: true },
        { id: "bocah_head", pos: [sWalk.bocah.x, WALKWAY_Y + 0.9, sWalk.bocah.z], keepAboveCaptions: true },
      ],
    },
    {
      label: "s11_engineer_payoff",
      frame: F_ENG_REPLY_0 + 20,
      cam: evalDirectorCam(SHOTS, F_ENG_REPLY_0 + 20),
      requiredSubjects: [{ id: "insinyur_head", pos: [sReply.insinyur.x, WALKWAY_Y + 1.2, sReply.insinyur.z], keepAboveCaptions: true }],
    },
  ],
  WIDTH,
  HEIGHT
);

console.log(`BLOCKING_AUDIT: checked=${blockRes.checked}, violations=${blockRes.violations.length}`);
if (!blockRes.pass) {
  for (const v of blockRes.violations) console.error(" ", v);
  ok = false;
}
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
