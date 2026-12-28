// Studio v8.1 Full Verification Suite for `eskalator_pegangan_cepat`:
// 1. Pro-Director Camera Grammar & Continuity Audit
// 2. 2D Spatial Zero-Clipping Audit (`auditZeroClipping`)
// 3. TRUE 3D `Box3` Mesh-vs-Mesh Anti-Clipping Audit (`audit3DMeshCollisions`) across ALL 1863 frames covering:
//    - Standing, walking & falling stickman 3D body volumes (`teknisi`, `pengunjung`, `warga`)
//    - ALL static mall/plaza/street micro-props (escalator truss, speed gauge, poster easel, zero-days board, bollards, hydrant, bench, bin, utility box, café table)
//    - ALL dynamic hero props (contact-triggered cone, detached flying cap, rubber duck, plunger, held phone & scorecard)
//    - ALL moving distant city avenue vehicles!
import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { audit3DMeshCollisions } from "../../src/kit/physics/ContactAndMeshCollision";
import { auditZeroClipping } from "../../src/kit/physics/LocomotionAndCollision";
import { buildStaticMallObstacles, evalEpisodeWorldState } from "./Episode";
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

// 2. 2D Spatial + TRUE 3D Box3 Mesh Anti-Clipping Audit across ALL frames!
const obstacles = buildStaticMallObstacles();
let maxPen2D = 0;
let maxOverlap3D = 0;
let total3DChecks = 0;
let worst3DF = -1;
let worst3DMsg = "";

for (let f = 0; f < FRAMES; f++) {
  const sim = evalEpisodeWorldState(f, obstacles);
  const res2D = auditZeroClipping(
    [
      { id: "teknisi", x: sim.tech.x, z: sim.tech.z, radius: 0.34 },
      { id: "pengunjung", x: sim.visitor.x, z: sim.visitor.z, radius: 0.34 },
      { id: "warga", x: sim.bystander.x, z: sim.bystander.z, radius: 0.34 },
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
    (worst3DMsg ? ` (FAIL @ f=${worst3DF}: ${worst3DMsg})` : " (0 violations across static, dynamic, held, meme & traffic 3D boxes — PASS!)")
);

console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
