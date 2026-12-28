import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { auditCameraBlocking, type BlockingCheckBeat } from "../../src/kit/camera/ProCinemaCamera";
import { audit3DMeshCollisions, auditPropHeadClearance } from "../../src/kit/physics/ContactAndMeshCollision";
import {
  buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind,
} from "../../src/kit/sockets/UniversalPrecisionGrip";
import { BOARD_POS, buildStaticObstacles, evalEpisodeWorldState } from "./Episode";
import {
  F_BOARD_0, F_KOM_MOCK_0, F_MYSTERY_0, F_TEK_0, F_WARGA_0, F_XRAY_0, F_ZERO_FLIP,
  FLOOR_Y, FRAMES, HEIGHT, SHOTS, TANK_LANE_Z, WIDTH,
} from "./layout";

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

const testProps: UniversalPropKind[] = ["wrench", "phone"];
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
  if (f >= F_KOM_MOCK_0 && f < 445) {
    const hc = auditPropHeadClearance({
      actorId: "komandan",
      actorPos: [sim.komandan.x, FLOOR_Y, sim.komandan.z],
      propBox: sim.komandan.paddleBox,
    });
    if (hc.penetrationM > maxHeadPen) maxHeadPen = hc.penetrationM;
    if (!hc.pass) {
      console.error(`f${f}: ${hc.message}`);
      ok = false;
    }
  }
}
console.log(
  `MESH_3D_CLIP_CHECK: frames=${FRAMES}, total=${checks3D} (char-char=${ccChecks}, char-obj=${coChecks}, obj-obj=${ooChecks}), maxOverlapM=${maxOverlap3D.toFixed(6)}m, maxPropHeadPenM=${maxHeadPen.toFixed(6)}m`
);

// Studio v8.9 Automatic Screen-Space Blocking & Subject-Visibility Audit
const simHook = evalEpisodeWorldState(16, obstacles);
const simKom = evalEpisodeWorldState(F_KOM_MOCK_0 + 25, obstacles);
const simWar = evalEpisodeWorldState(F_WARGA_0 + 25, obstacles);
const simMys = evalEpisodeWorldState(F_MYSTERY_0 + 35, obstacles);
const simTek = evalEpisodeWorldState(F_TEK_0 + 20, obstacles);
const blockingBeats: BlockingCheckBeat[] = [
  {
    label: "hook_tank_and_hedgehog",
    frame: 16,
    cam: evalDirectorCam(SHOTS, 16),
    requiredSubjects: [
      { id: "hero_tank", pos: [simHook.enc.tankX + 0.5, FLOOR_Y + 1.4, TANK_LANE_Z], keepAboveCaptions: true },
      { id: "czech_hedgehog", pos: [simHook.enc.hhX, FLOOR_Y + 0.9, TANK_LANE_Z], keepAboveCaptions: true },
    ],
  },
  {
    label: "komandan_mock_visible",
    frame: F_KOM_MOCK_0 + 25,
    cam: evalDirectorCam(SHOTS, F_KOM_MOCK_0 + 25),
    requiredSubjects: [{ id: "komandan_head", pos: [simKom.komandan.x, FLOOR_Y + 1.1, simKom.komandan.z], keepAboveCaptions: true }],
  },
  {
    label: "warga_filming_visible",
    frame: F_WARGA_0 + 25,
    cam: evalDirectorCam(SHOTS, F_WARGA_0 + 25),
    requiredSubjects: [{ id: "warga_head", pos: [simWar.warga.x, FLOOR_Y + 1.1, simWar.warga.z], keepAboveCaptions: true }],
  },
  {
    label: "mystery_both_tank_and_cross",
    frame: F_MYSTERY_0 + 35,
    cam: evalDirectorCam(SHOTS, F_MYSTERY_0 + 35),
    requiredSubjects: [
      { id: "tank_goliath", pos: [simMys.enc.tankX, FLOOR_Y + 1.5, TANK_LANE_Z] },
      { id: "hedgehog_david", pos: [simMys.enc.hhX, FLOOR_Y + 0.9, TANK_LANE_Z] },
    ],
  },
  {
    label: "xray_belly_above_captions",
    frame: F_XRAY_0 + 180,
    cam: evalDirectorCam(SHOTS, F_XRAY_0 + 180),
    requiredSubjects: [{ id: "xray_belly_contact", pos: [0.25, 1.35, 0], keepAboveCaptions: true }],
  },
  {
    label: "climax_lifted_tank",
    frame: F_TEK_0 + 20,
    cam: evalDirectorCam(SHOTS, F_TEK_0 + 20),
    requiredSubjects: [{ id: "lifted_tank_front", pos: [simTek.enc.tankX + 1.1, FLOOR_Y + 1.2 + simTek.enc.tankLiftY, TANK_LANE_Z], keepAboveCaptions: true }],
  },
  {
    label: "zero_days_board_slam",
    frame: F_ZERO_FLIP + 4,
    cam: evalDirectorCam(SHOTS, F_ZERO_FLIP + 4),
    requiredSubjects: [{ id: "zero_board_face", pos: [BOARD_POS[0], FLOOR_Y + 1.65, BOARD_POS[2]], keepAboveCaptions: true }],
  },
];
const blockRes = auditCameraBlocking(blockingBeats, WIDTH, HEIGHT);
console.log(`BLOCKING_AUDIT: checked=${blockRes.checked}, violations=${blockRes.violations.length}`);
if (!blockRes.pass) {
  for (const v of blockRes.violations) console.error(" ", v);
  ok = false;
}

void F_BOARD_0;
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
