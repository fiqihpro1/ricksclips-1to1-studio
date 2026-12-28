import { checkCamera } from "../../checkers/camera_check";
import {
  capsuleAir,
  capsuleObbAir,
  checkContacts,
  obbObbAir,
  type P3,
} from "../../checkers/contacts";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { validateMasterWorld } from "../../kit/world/validate";
import { buildingToOBB, WORLD_BUILDINGS } from "../../kit/world/zones";
import { actorsForShot, type CastKey } from "./acting";
import {
  D_SCALE,
  FRAMES,
  F_JAMUR,
  F_MASALAHNYA,
  F_PADAHAL,
  F_PANIK,
  F_SOLUSINYA,
  F_TAPI,
  F_WAKTU,
  HEIGHT,
  HERO_CAR_POS,
  SHOTS,
} from "./layout";

const worldReport = validateMasterWorld();

const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 20, maxStillPct: 8, maxFov: 112 },
});

const toWorld = (p: [number, number, number]): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];

function actorCap(shotId: string, key: CastKey, F: number) {
  const a = actorsForShot(shotId, F).find((x) => x.key === key)!;
  const h = toWorld(a.pose.hips);
  return { x: h[0], z: h[2], y0: 0, y1: 1.55, r: 0.24 };
}

const CAR_OBB = { cx: HERO_CAR_POS[0], cz: HERO_CAR_POS[2], hx: 1.02, hz: 2.15 };

const contacts = checkContacts({
  frames: FRAMES,
  feet: [
    {
      name: "s03_friend_sidewalk_feet",
      from: F_PANIK,
      to: F_PADAHAL - 1,
      ground: 0.12 + 0.0153,
      foot: (F) => toWorld(actorsForShot("s03_parfum_overkill", F).find((x) => x.key === "friend")!.pose.footR.p),
    },
    {
      name: "s04_scientist_lab_feet",
      from: F_PADAHAL,
      to: F_WAKTU - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s04_dash_lab_reveal", F).find((x) => x.key === "scientist")!.pose.footR.p),
    },
    {
      name: "s05_scientist_void_feet",
      from: F_WAKTU,
      to: F_MASALAHNYA - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s05_evaporator_condense", F).find((x) => x.key === "scientist")!.pose.footR.p),
    },
    {
      name: "s09_mechanic_sidewalk_feet",
      from: F_SOLUSINYA,
      to: F_SOLUSINYA + 10,
      ground: 0.12 + 0.0153,
      foot: (F) => toWorld(actorsForShot("s09_mechanic_trick", F).find((x) => x.key === "mechanic")!.pose.footR.p),
    },
  ],
  touches: [],
  clear: [
    {
      name: "s03_actors_vs_car_board_and_buildings",
      from: F_PANIK,
      to: F_PADAHAL - 1,
      minAir: 0.25,
      air: (F) => {
        const drv = actorCap("s03_parfum_overkill", "driver", F);
        const frd = actorCap("s03_parfum_overkill", "friend", F);
        const brd = { cx: 9.8, cz: -32.6, hx: 1.25, hz: 0.85, yaw: -0.32 };
        let min = Math.min(
          capsuleAir(drv, frd),
          capsuleObbAir(drv, CAR_OBB),
          capsuleObbAir(frd, CAR_OBB),
          capsuleObbAir(drv, brd),
          capsuleObbAir(frd, brd),
          obbObbAir(CAR_OBB, brd)
        );
        for (const b of WORLD_BUILDINGS) {
          const bObb = buildingToOBB(b);
          min = Math.min(min, capsuleObbAir(drv, bObb), capsuleObbAir(frd, bObb), obbObbAir(brd, bObb));
        }
        return min;
      },
    },
    {
      name: "s04_lab_actors_vs_pedestal_and_desk",
      from: F_PADAHAL,
      to: F_WAKTU - 1,
      minAir: 0.2,
      air: (F) => {
        const sci = actorCap("s04_dash_lab_reveal", "scientist", F);
        const mec = actorCap("s04_dash_lab_reveal", "mechanic", F);
        const ped = { cx: 0, cz: 0.25, hx: 0.65, hz: 0.39 };
        const desk = { cx: 0.2, cz: -1.35, hx: 1.15, hz: 0.55 };
        return Math.min(
          capsuleAir(sci, mec),
          capsuleObbAir(sci, ped),
          capsuleObbAir(mec, ped),
          capsuleObbAir(sci, desk),
          capsuleObbAir(mec, desk)
        );
      },
    },
    {
      name: "s05_07_void_actors_vs_pedestal",
      from: F_WAKTU,
      to: F_JAMUR + 40,
      minAir: 0.2,
      air: (F) => {
        const shotId = F < F_MASALAHNYA ? "s05_evaporator_condense" : F < F_JAMUR ? "s06_dark_trap" : "s07_bacteria_hotel";
        const key: CastKey = shotId === "s06_dark_trap" ? "driver" : "scientist";
        const act = actorCap(shotId, key, F);
        const ped = { cx: 0, cz: 0, hx: 1.05, hz: 0.5 };
        return capsuleObbAir(act, ped);
      },
    },
    {
      name: "s09_10_mechanic_vs_car_and_board",
      from: F_SOLUSINYA,
      to: FRAMES - 1,
      minAir: 0.25,
      air: (F) => {
        const shotId = F < F_TAPI ? "s09_mechanic_trick" : "s10_sock_twist";
        const mec = actorCap(shotId, "mechanic", F);
        const brd = { cx: 9.6, cz: -32.4, hx: 1.25, hz: 0.85, yaw: -0.32 };
        return Math.min(capsuleObbAir(mec, CAR_OBB), capsuleObbAir(mec, brd));
      },
    },
  ],
});

const ok = worldReport.ok && cam.pass && contacts.pass;
console.log(
  [
    "WORLD",
    `ok=${worldReport.ok} buildings=${worldReport.checkedBuildings} spots=${worldReport.checkedSpots} errors=${worldReport.errors.length}`,
    ...(worldReport.errors.length ? worldReport.errors : []),
    "",
    "CAMERA",
    ...cam.lines,
    "",
    "CONTACTS",
    ...contacts.lines,
    "",
    `RESULT: ${ok ? "PASS" : "FAIL"}`,
  ].join("\n")
);
process.exit(ok ? 0 : 1);
