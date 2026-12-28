// Studio v8.0 Full Verification Suite for `lubang_tutup_gorong`:
// 1. Pro-Director Camera Grammar & Continuity Audit
// 2. 2D Spatial Zero-Clipping Audit (`auditZeroClipping`)
// 3. TRUE 3D `Box3` Mesh-vs-Mesh Anti-Clipping Audit (`audit3DMeshCollisions`) across ALL 794 frames covering:
//    - Standing & falling stickman 3D body volumes
//    - ALL static props (hydrant, trash bin, utility box, bollards, café table, barricade, toolbox, cones, poster easel, 95kg crate)
//    - ALL dynamic hero props (rolling round cover, held square cover, contact-triggered cone, detached flying helmet)
//    - ALL moving background vehicles!
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { audit3DMeshCollisions } from "../../src/kit/physics/ContactAndMeshCollision";
import { auditZeroClipping } from "../../src/kit/physics/LocomotionAndCollision";
import { buildStaticRoadObstacles, evalEpisodeWorldState } from "./Episode";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;

// 1. Pro-Director Camera Grammar & Continuity Audit
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112, hookScaleCutBefore: 40, maxShotFrames: 180 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

// 2. 2D Spatial + TRUE 3D Box3 Mesh Anti-Clipping Audit across ALL 794 frames!
const obstacles = buildStaticRoadObstacles();
let maxPen2D = 0;
let maxOverlap3D = 0;
let total3DChecks = 0;
let worst3DF = -1;
let worst3DMsg = "";

for (let f = 0; f < FRAMES; f++) {
  const sim = evalEpisodeWorldState(f, obstacles);
  const res2D = auditZeroClipping(
    [
      { id: "engineer", x: sim.eng.x, z: sim.eng.z, radius: 0.34 },
      { id: "biker", x: sim.biker.x, z: sim.biker.z, radius: 0.34 },
    ],
    obstacles,
    { toleranceM: 0.008 }
  );
  if (res2D.maxPenetrationM > maxPen2D) maxPen2D = res2D.maxPenetrationM;
  if (!res2D.pass) ok = false;

  const res3D = audit3DMeshCollisions(sim.actorBoxes, sim.worldBoxes, { toleranceM: 0.012 });
  total3DChecks += res3D.checks;
  if (res3D.maxOverlapM > maxOverlap3D) {
    maxOverlap3D = res3D.maxOverlapM;
    worst3DF = f;
    worst3DMsg = res3D.violations.join("; ");
  }
  if (!res3D.pass) ok = false;
}

console.log(`ZERO_CLIP_2D_CHECK: frames=${FRAMES}, obstacles=${obstacles.length}, maxPenetrationM=${maxPen2D.toFixed(6)}m`);
console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, checks=${total3DChecks}, maxOverlapM=${maxOverlap3D.toFixed(6)}m` +
    (worst3DMsg ? ` (FAIL @ f=${worst3DF}: ${worst3DMsg})` : " (0 violations across static, dynamic, held & traffic 3D boxes — PASS!)")
);

console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
