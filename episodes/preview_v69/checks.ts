import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { buildUniversalPropMesh, computePrecisionGripTransform, GRIP_SPECS, type UniversalPropKind } from "../../src/kit/sockets/UniversalPrecisionGrip";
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

const testProps: UniversalPropKind[] = ["sword", "lantern", "mug"];
let maxGripErr = 0;
for (const k of testProps) {
  const r = computePrecisionGripTransform(buildUniversalPropMesh(k), GRIP_SPECS[k]);
  maxGripErr = Math.max(maxGripErr, r.gripError);
  if (r.gripError > 0.005) ok = false;
}
console.log(`GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
