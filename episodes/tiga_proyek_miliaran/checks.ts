import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

let ok = true;
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112 },
});
console.log(cam.lines.join("\n"));
if (!cam.pass) ok = false;
console.log(ok ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(ok ? 0 : 1);
