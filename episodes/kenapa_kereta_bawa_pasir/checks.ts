import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { auditCameraBlocking, type BlockingCheckBeat } from "../../src/kit/camera/ProCinemaCamera";
import { audit3DMeshCollisions, auditPropHeadClearance } from "../../src/kit/physics/ContactAndMeshCollision";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
import { BOARD_POS, buildStaticObstacles, evalEpisodeWorldState, GANTRY_POS } from "./Episode";
import {
  F_BOS_MOCK_0, F_LEVER_PULL, F_MAS_REPLY_1, F_MYSTERY_0, F_OVERTAKE_0, F_RACE_START,
  F_SAND_SPRAY_0, F_THERMAL_0, F_XRAY_0, FRAMES, HEIGHT, rotTrainLocal, SHOTS, WIDTH,
} from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112, hookScaleCutBefore: 40, maxShotFrames: 480 },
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
  if (!sim.bos.inCab && f >= F_BOS_MOCK_0 && f < F_MAS_REPLY_1) {
    const hc = auditPropHeadClearance({
      actorId: "bos",
      actorPos: [sim.bos.x, sim.bos.y, sim.bos.z],
      propBox: sim.bos.paddleBox,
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

// Studio v8.9 Automatic Screen-Space Blocking & Subject-Visibility Audit (catches offscreen rivals, obstacle occlusions & caption-band collisions!)
const simHook = evalEpisodeWorldState(18, obstacles);
const simRace = evalEpisodeWorldState(F_RACE_START + 55, obstacles);
const simMyst = evalEpisodeWorldState(F_MYSTERY_0 + 40, obstacles);
const simXray = evalEpisodeWorldState(F_XRAY_0 + 60, obstacles);
const simXray2 = evalEpisodeWorldState(F_SAND_SPRAY_0 + 60, obstacles);
const simSlide = evalEpisodeWorldState(F_THERMAL_0 + 70, obstacles);
const simLever = evalEpisodeWorldState(F_LEVER_PULL + 12, obstacles);
const simOver = evalEpisodeWorldState(F_OVERTAKE_0 + 55, obstacles);

const xrayNip = rotTrainLocal(0.15, 0.04, 0.72, simXray.race.sandTrainX, simXray.race.sandTrainY, -3.2, simXray.race.sandPitch);
const xrayNip2 = rotTrainLocal(0.15, 0.04, 0.72, simXray2.race.sandTrainX, simXray2.race.sandTrainY, -3.2, simXray2.race.sandPitch);
const blockingBeats: BlockingCheckBeat[] = [
  {
    label: "hook_board_clear",
    frame: 18,
    cam: evalDirectorCam(SHOTS, 18),
    requiredSubjects: [{ id: "masinis_head", pos: [simHook.masinis.x, simHook.masinis.y + 1.1, simHook.masinis.z], keepAboveCaptions: true }],
    blockingObstacles: [{ id: "zero_days_board", min: [BOARD_POS[0] - 0.7, 0, BOARD_POS[2] - 0.2], max: [BOARD_POS[0] + 0.7, 2.2, BOARD_POS[2] + 0.2] }],
  },
  {
    label: "hill1_dual_train_race",
    frame: F_RACE_START + 55,
    cam: evalDirectorCam(SHOTS, F_RACE_START + 55),
    requiredSubjects: [
      { id: "crimson_train", pos: [simRace.race.bossTrainX, simRace.race.bossTrainY + 1.4, -7.4] },
      { id: "navy_sand_train", pos: [simRace.race.sandTrainX, simRace.race.sandTrainY + 1.4, -3.2] },
    ],
  },
  {
    label: "mystery_cab_unobstructed",
    frame: F_MYSTERY_0 + 40,
    cam: evalDirectorCam(SHOTS, F_MYSTERY_0 + 40),
    requiredSubjects: [{ id: "masinis_cab_face", pos: [simMyst.masinis.x, simMyst.masinis.y + 1.05, simMyst.masinis.z], keepAboveCaptions: true }],
    blockingObstacles: [{ id: "sanding_gantry", min: [GANTRY_POS[0] - 0.95, 0, GANTRY_POS[2] - 0.6], max: [GANTRY_POS[0] + 0.95, 2.65, GANTRY_POS[2] + 0.6] }],
  },
  {
    label: "inworld_xray_above_captions",
    frame: F_XRAY_0 + 60,
    cam: evalDirectorCam(SHOTS, F_XRAY_0 + 60),
    requiredSubjects: [{ id: "xray_dime_contact", pos: xrayNip, keepAboveCaptions: true }],
  },
  {
    label: "inworld_xray2_above_captions",
    frame: F_SAND_SPRAY_0 + 60,
    cam: evalDirectorCam(SHOTS, F_SAND_SPRAY_0 + 60),
    requiredSubjects: [{ id: "xray_sand_spray_nip", pos: xrayNip2, keepAboveCaptions: true }],
  },
  {
    label: "hill3_backward_slide",
    frame: F_THERMAL_0 + 70,
    cam: evalDirectorCam(SHOTS, F_THERMAL_0 + 70),
    requiredSubjects: [{ id: "crimson_slipping_wheels", pos: [simSlide.race.bossTrainX, simSlide.race.bossTrainY + 0.6, -7.4] }],
  },
  {
    label: "masinis_lever_grip",
    frame: F_LEVER_PULL + 12,
    cam: evalDirectorCam(SHOTS, F_LEVER_PULL + 12),
    requiredSubjects: [
      { id: "masinis_cab_head", pos: [simLever.masinis.x, simLever.masinis.y + 1.05, simLever.masinis.z], keepAboveCaptions: true },
      { id: "red_lever_knob", pos: simLever.cabLeverKnobPos },
    ],
  },
  {
    label: "climax_dual_train_overtake",
    frame: F_OVERTAKE_0 + 55,
    cam: evalDirectorCam(SHOTS, F_OVERTAKE_0 + 55),
    requiredSubjects: [
      { id: "navy_overtaking_train", pos: [simOver.race.sandTrainX, simOver.race.sandTrainY + 1.4, -3.2] },
      { id: "crimson_overtaken_bos_train", pos: [simOver.race.bossTrainX, simOver.race.bossTrainY + 1.4, -7.4] },
    ],
  },
];
const blockRes = auditCameraBlocking(blockingBeats, WIDTH, HEIGHT);
console.log(`BLOCKING_AUDIT: checked=${blockRes.checked}, violations=${blockRes.violations.length}`);
if (!blockRes.pass) {
  for (const v of blockRes.violations) console.error(" ", v);
  ok = false;
}

console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
