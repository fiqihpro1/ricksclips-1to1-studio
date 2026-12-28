import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import {
  buildUniversalPropMesh,
  computePrecisionGripTransform,
  GRIP_SPECS,
  type UniversalPropKind,
} from "../../src/kit/sockets/UniversalPrecisionGrip";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;

const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 10, maxStillPct: 8, maxFov: 90 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;

const testProps: UniversalPropKind[] = ["sword", "pistol", "lantern", "torch", "shield", "spear"];
let maxGripErr = 0;
for (const kind of testProps) {
  const mesh = buildUniversalPropMesh(kind);
  const res = computePrecisionGripTransform(mesh, GRIP_SPECS[kind]);
  maxGripErr = Math.max(maxGripErr, res.gripError);
  if (res.gripError > 0.005) {
    console.error(`GRIP_ERR(${kind}): gripError=${res.gripError.toFixed(5)}`);
    ok = false;
  }
}
console.log(`STORY_GRIP_CHECK: tested=${testProps.length}, maxGripErr=${maxGripErr.toFixed(6)}m`);

console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
if (!ok) process.exit(1);
