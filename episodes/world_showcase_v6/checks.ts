import { checkCamera } from "../../checkers/camera_check";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { validateMasterWorld } from "../../kit/world";
import { FRAMES, HEIGHT, SHOTS } from "./layout";

const world = validateMasterWorld();
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 20, maxStillPct: 8, maxFov: 112 },
});

console.log(
  `WORLD_VALIDATION_V6: buildings=${world.checkedBuildings}, poles=${world.checkedPoles}, pylons=${world.checkedPylons}, spots=${world.checkedSpots}, minBuildingAir=${world.minBuildingClearance.toFixed(2)}m, minRoadAir=${world.minRoadClearance.toFixed(2)}m, minSpotAir=${world.minSpotClearance.toFixed(2)}m`
);
if (!world.ok) {
  for (const e of world.errors) console.error("WORLD_ERR:", e);
}
console.log(cam.lines.join("\n"));

const ok = world.ok && cam.pass;
console.log(`RESULT: ${ok ? "PASS" : "FAIL"}`);
if (!ok) process.exit(1);
