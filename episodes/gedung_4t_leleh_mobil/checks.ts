import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { FRAMES, HEIGHT, SHOTS } from "./layout";
const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: (F) => evalDirectorCam(SHOTS, F), cuts: declaredCuts(SHOTS), limits: { maxCuts: 20, maxStillPct: 8, maxFov: 112 } });
console.log(cam.lines.join("\n"));
console.log(cam.pass ? "RESULT: PASS" : "RESULT: FAIL");
process.exit(cam.pass ? 0 : 1);
