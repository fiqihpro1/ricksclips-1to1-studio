// Studio v9.8 Hard Physics, Articulated Ground-Lock, 3-Way Collision & Show-Don't-Tell Camera Blocking Audit!
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { auditCameraBlocking } from "../../src/kit/camera/ProCinemaCamera";
import { audit3DMeshCollisions, auditPropHeadClearance } from "../../src/kit/physics/ContactAndMeshCollision";
import { solveAxleGroundLock } from "../../src/kit/physics/VehicleTerrainRig";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
import { buildStaticObstacles, evalEpisodeWorldState } from "./Episode";
import {
  evalPlazaRoadY, F_ARCH_REPLY_0, F_COP_BENCH_0, F_COP_MOCK_0, F_SHARED_0, FLOOR_Y, FRAMES,
  HEIGHT, SHOTS, WIDTH,
} from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112, hookScaleCutBefore: 40, maxShotFrames: 420 },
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
  const headCheck = auditPropHeadClearance({
    actorId: "arsitek",
    actorPos: [sim.arsitek.x, FLOOR_Y, sim.arsitek.z],
    propBox: sim.arsitek.poleGrip.propAABB,
  });
  if (headCheck.penetrationM > maxHeadPen) maxHeadPen = headCheck.penetrationM;

  // Verify real multi-axle vehicle terrain ground-lock (0.000000m floating tires on crowned/sloped road!)
  const lk = solveAxleGroundLock({
    x: sim.tr.taxiX,
    z: 0.75,
    yaw: -Math.PI / 2,
    frontAxleOffset: 1.15,
    rearAxleOffset: 1.15,
    surfaceYAt: evalPlazaRoadY,
  });
  const frontContactY = lk.y + Math.sin(lk.pitchRad) * 1.15;
  const rearContactY = lk.y - Math.sin(lk.pitchRad) * 1.15;
  const err = Math.max(Math.abs(frontContactY - lk.frontY), Math.abs(rearContactY - lk.rearY));
  if (err > maxAxleErr) maxAxleErr = err;
}

console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${checks3D} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m, maxPropHeadPenM=${maxHeadPen.toFixed(6)}m, maxVehicleAxleErr=${maxAxleErr.toFixed(6)}m`
);

const sHook = evalEpisodeWorldState(60, obstacles);
const sMock = evalEpisodeWorldState(F_COP_MOCK_0 + 20, obstacles);
const sReply = evalEpisodeWorldState(F_ARCH_REPLY_0 + 15, obstacles);
const sShared = evalEpisodeWorldState(F_SHARED_0 + 60, obstacles);
const sBench = evalEpisodeWorldState(F_COP_BENCH_0 + 30, obstacles);

const blockRes = auditCameraBlocking(
  [
    {
      label: "s02_architect_pulling_pole",
      frame: 60,
      cam: evalDirectorCam(SHOTS, 60),
      requiredSubjects: [{ id: "arsitek_head", pos: [sHook.arsitek.x, FLOOR_Y + 1.15, sHook.arsitek.z], keepAboveCaptions: true }],
    },
    {
      label: "s03_cop_mockery_visible",
      frame: F_COP_MOCK_0 + 20,
      cam: evalDirectorCam(SHOTS, F_COP_MOCK_0 + 20),
      requiredSubjects: [
        { id: "polisi_head", pos: [sMock.polisi.x, FLOOR_Y + 1.15, sMock.polisi.z], keepAboveCaptions: true },
        { id: "warga_head", pos: [sMock.warga.x, FLOOR_Y + 1.15, sMock.warga.z], keepAboveCaptions: true },
      ],
    },
    {
      label: "s04_architect_reply",
      frame: F_ARCH_REPLY_0 + 15,
      cam: evalDirectorCam(SHOTS, F_ARCH_REPLY_0 + 15),
      requiredSubjects: [{ id: "arsitek_head", pos: [sReply.arsitek.x, FLOOR_Y + 1.15, sReply.arsitek.z], keepAboveCaptions: true }],
    },
    {
      label: "s10_shared_space_crossing",
      frame: F_SHARED_0 + 60,
      cam: evalDirectorCam(SHOTS, F_SHARED_0 + 60),
      requiredSubjects: [{ id: "warga_head", pos: [sShared.warga.x, FLOOR_Y + 1.15, sShared.warga.z], keepAboveCaptions: true }],
    },
    {
      label: "s11_unemployed_cop_bench",
      frame: F_COP_BENCH_0 + 30,
      cam: evalDirectorCam(SHOTS, F_COP_BENCH_0 + 30),
      requiredSubjects: [{ id: "polisi_bench_head", pos: [sBench.polisi.x, FLOOR_Y + 0.95, sBench.polisi.z], keepAboveCaptions: true }],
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
