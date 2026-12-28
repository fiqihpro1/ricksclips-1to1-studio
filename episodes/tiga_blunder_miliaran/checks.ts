import { checkCamera } from "../../checkers/camera_check";
import { evalDirectorCam, declaredCuts } from "../../kit/director";
import { SHOTS, FRAMES, HEIGHT } from "./layout";

const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 32, maxStillPct: 8, maxFov: 112 },
});
console.log(["CAMERA", ...cam.lines, "", `RESULT: ${cam.pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass ? 0 : 1);
