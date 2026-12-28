// Studio v8.2 Full 3-Way Verification Suite for `bentuk_penyelamat_roller_coaster`:
// - Camera grammar (`checkCamera`)
// - 2D zero-clipping (`auditZeroClipping`)
// - Full 3-Way 3D Box3 anti-clipping (`audit3DMeshCollisions(..., { auditObjectPairs: true })` covering
//   char-char, char-obj AND obj-obj across ALL 1819 frames!)
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { audit3DMeshCollisions } from "../../src/kit/physics/ContactAndMeshCollision";
import { auditZeroClipping } from "../../src/kit/physics/LocomotionAndCollision";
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

const obstacles = buildStaticObstacles();
let maxPen2D = 0;
let maxOverlap3D = 0;
let totalChecks = 0;
let ccChecks = 0, coChecks = 0, ooChecks = 0;
let worstF = -1;
let worstMsg = "";

for (let f = 0; f < FRAMES; f++) {
  const sim = evalEpisodeWorldState(f, obstacles);
  const r2d = auditZeroClipping(
    [
      { id: "teknisi", x: sim.tech.x, z: sim.tech.z, radius: 0.34 },
      { id: "pengunjung", x: sim.visitor.x, z: sim.visitor.z, radius: 0.34 },
      { id: "warga", x: sim.bystander.x, z: sim.bystander.z, radius: 0.34 },
    ],
    obstacles,
    { toleranceM: 0.008 }
  );
  if (r2d.maxPenetrationM > maxPen2D) maxPen2D = r2d.maxPenetrationM;
  if (!r2d.pass) ok = false;

  const r3d = audit3DMeshCollisions(sim.actorBoxes, sim.worldBoxes, {
    toleranceM: 0.012,
    ignorePairs: sim.ignorePairs,
    auditObjectPairs: true,
  });
  totalChecks += r3d.checks;
  ccChecks += r3d.actorActorChecks;
  coChecks += r3d.actorObjectChecks;
  ooChecks += r3d.objectObjectChecks;
  if (r3d.maxOverlapM > maxOverlap3D) {
    maxOverlap3D = r3d.maxOverlapM;
    worstF = f;
    worstMsg = r3d.violations.slice(0, 3).join("; ");
  }
  if (!r3d.pass) ok = false;
}

console.log(`ZERO_CLIP_2D_CHECK: frames=${FRAMES}, obstacles=${obstacles.length}, maxPenetrationM=${maxPen2D.toFixed(6)}m`);
console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${totalChecks} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m` +
    (worstMsg ? ` (FAIL @ f=${worstF}: ${worstMsg})` : " (PASS!)")
);
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
