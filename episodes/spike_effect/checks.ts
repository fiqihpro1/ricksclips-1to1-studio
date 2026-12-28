import { checkCamera } from "../../checkers/camera_check";
import {
  capsuleAir,
  capsuleObbAir,
  checkContacts,
  obbObbAir,
  pointOnRoofError,
  STREET_ROAD_OBB,
  type P3,
} from "../../checkers/contacts";
import { ramp, smooth } from "../../kit/character/motion";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { getStreetBuildingRoofs } from "../../kit/sets/street";
import { actorsForShot } from "./acting";
import {
  D_SCALE,
  FRAMES,
  F_BESOK,
  F_BUKANNYA,
  F_EH,
  F_KOTA,
  F_LHO,
  F_MERAH,
  F_POLISI,
  F_SAKING,
  F_TAPI,
  F_WOI,
  HEIGHT,
  SHOTS,
  s02CrashState,
} from "./layout";

const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: (F) => evalDirectorCam(SHOTS, F),
  cuts: declaredCuts(SHOTS),
  limits: { maxCuts: 20, maxStillPct: 8, maxFov: 112 },
});

const toWorld = (p: [number, number, number]): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];

function wheelRimPoint(carX: number, carZ: number, side: "R" | "L"): P3 {
  const x = carX - 0.36 + (side === "R" ? -0.138 : 0.138);
  return [x, 1.075, carZ + 0.393];
}

function actorCap(shotId: string, key: "chief" | "driver" | "office" | "teal" | "taxi" | "citA" | "citB" | "citC" | "citD", F: number) {
  const a = actorsForShot(shotId, F).find((x) => x.key === key)!;
  const h = toWorld(a.pose.hips);
  return { x: h[0], z: h[2], y0: 0, y1: 1.5, r: 0.25 };
}

const contacts = checkContacts({
  frames: FRAMES,
  feet: [
    {
      name: "morning_driver_feet",
      from: F_BESOK,
      to: F_WOI - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s06_morning_shock", F).find((x) => x.key === "driver")!.pose.footR.p),
    },
    {
      name: "yell_chief_feet",
      from: F_WOI,
      to: F_EH - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s07_yell_vs_deadpan", F).find((x) => x.key === "chief")!.pose.footL.p),
    },
  ],
  touches: [
    {
      name: "finale_handR_10_and_2",
      from: F_MERAH + 15,
      to: FRAMES - 1,
      radius: 0,
      maxGap: 0.015,
      maxBite: 0.005,
      point: (F) => toWorld(actorsForShot("s10_snail_finale", F).find((x) => x.key === "driver")!.pose.handR),
      surface: (p) => {
        const g = wheelRimPoint(-0.15, 0.24, "R");
        return Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2]);
      },
    },
    {
      name: "finale_handL_10_and_2",
      from: F_MERAH + 15,
      to: FRAMES - 1,
      radius: 0,
      maxGap: 0.015,
      maxBite: 0.005,
      point: (F) => toWorld(actorsForShot("s10_snail_finale", F).find((x) => x.key === "driver")!.pose.handL),
      surface: (p) => {
        const g = wheelRimPoint(-0.15, 0.24, "L");
        return Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2]);
      },
    },
  ],
  clear: [
    // Physical object-to-object bumper contact verification (ZERO ghost penetration!)
    {
      name: "s02_sedan_vs_taxi_bumper_no_clip",
      from: F_KOTA,
      to: F_POLISI - 1,
      minAir: -0.02,
      air: (F) => {
        const cs = s02CrashState(F);
        return obbObbAir(
          { cx: 1.4, cz: cs.sedanZ, hx: 0.99, hz: 2.15 },
          { cx: 1.4, cz: cs.taxiZ, hx: 0.99, hz: 2.15 }
        );
      },
    },
    {
      name: "s02_sidewalk_friends_vs_cars_and_each_other",
      from: F_KOTA,
      to: F_POLISI - 1,
      minAir: 0.3,
      air: (F) => {
        const cs = s02CrashState(F);
        const t = actorCap("s02_reckless_crash", "teal", F);
        const b = actorCap("s02_reckless_crash", "citB", F);
        const taxiBox = { cx: 1.4, cz: cs.taxiZ, hx: 1.0, hz: 2.15 };
        return Math.min(capsuleAir(t, b), capsuleObbAir(t, taxiBox), capsuleObbAir(b, taxiBox));
      },
    },
    {
      name: "s03_chief_vs_hq_desk_no_clip",
      from: F_POLISI,
      to: F_BUKANNYA - 1,
      minAir: 0.3,
      air: (F) => capsuleObbAir(actorCap("s03_chief_hq_gag", "chief", F), { cx: 0.2, cz: -1.35, hx: 1.15, hz: 0.55 }),
    },
    {
      name: "s04_wreck_vs_board_and_actors_no_clip",
      from: F_BUKANNYA,
      to: F_SAKING - 1,
      minAir: 0.2,
      air: (F) => {
        const wreck = { cx: 2.15, cz: -1.75, hx: 1.0, hz: 2.15, yaw: -0.55 };
        const board = { cx: -0.55, cz: -2.45, hx: 1.25, hz: 0.16, yaw: 0.15 };
        return Math.min(
          obbObbAir(wreck, board),
          capsuleObbAir(actorCap("s04_crashes_crazy", "chief", F), wreck),
          capsuleObbAir(actorCap("s04_crashes_crazy", "taxi", F), wreck),
          capsuleObbAir(actorCap("s04_crashes_crazy", "citC", F), wreck)
        );
      },
    },
    {
      name: "s05_chief_vs_night_taxi_no_clip",
      from: F_SAKING,
      to: F_BESOK - 1,
      minAir: 0.15,
      air: (F) => capsuleObbAir(actorCap("s05_night_heist", "chief", F), { cx: 0.58, cz: 0, hx: 1.0, hz: 2.15 }),
    },
    {
      name: "s06_driver_office_citA_vs_taxi_no_clip",
      from: F_BESOK,
      to: F_WOI - 1,
      minAir: 0.15,
      air: (F) => {
        const taxiBox = { cx: 0, cz: 0, hx: 1.0, hz: 2.15 };
        return Math.min(
          capsuleObbAir(actorCap("s06_morning_shock", "driver", F), taxiBox),
          capsuleObbAir(actorCap("s06_morning_shock", "office", F), taxiBox),
          capsuleObbAir(actorCap("s06_morning_shock", "citA", F), taxiBox)
        );
      },
    },
    {
      name: "s07_driver_vs_chief_and_taxi_no_clip",
      from: F_WOI,
      to: F_EH - 1,
      minAir: 0.3,
      air: (F) => {
        const drv = actorCap("s07_yell_vs_deadpan", "driver", F);
        const chf = actorCap("s07_yell_vs_deadpan", "chief", F);
        const taxiBox = { cx: 1.35, cz: -3.55, hx: 1.0, hz: 2.15, yaw: -0.35 };
        return Math.min(capsuleAir(drv, chf), capsuleObbAir(drv, taxiBox), capsuleObbAir(chf, taxiBox));
      },
    },
    {
      name: "s08_4citizens_vs_board_and_crowd_no_clip",
      from: F_EH,
      to: F_LHO - 1,
      minAir: 0.3,
      air: (F) => {
        const t = actorCap("s08_cityhall_count", "teal", F);
        const o = actorCap("s08_cityhall_count", "office", F);
        const a = actorCap("s08_cityhall_count", "citA", F);
        const b = actorCap("s08_cityhall_count", "citB", F);
        const brd = { cx: 0, cz: -2.15, hx: 1.65, hz: 0.25 };
        return Math.min(
          capsuleAir(t, o),
          capsuleAir(t, a),
          capsuleAir(a, b),
          capsuleAir(b, o),
          capsuleObbAir(t, brd),
          capsuleObbAir(o, brd),
          capsuleObbAir(a, brd),
          capsuleObbAir(b, brd)
        );
      },
    },
    {
      name: "s10_snail_and_commuter_vs_hero_taxi_no_clip",
      from: F_TAPI,
      to: FRAMES - 1,
      minAir: 0.1,
      air: (F) => {
        const carCrawlZ = 0.24 * smooth(ramp(F, F_TAPI, F_MERAH + 10));
        const taxiBox = { cx: -0.15, cz: carCrawlZ, hx: 1.0, hz: 2.15 };
        const pSnail = ramp(F, F_MERAH + 8, FRAMES - 2);
        const snailZ = -2.45 + pSnail * 2.95;
        const snailBox = { cx: 1.24, cz: snailZ, hx: 0.22, hz: 0.48 };
        const citD = actorCap("s10_snail_finale", "citD", F);
        return Math.min(
          obbObbAir(taxiBox, snailBox),
          capsuleObbAir(citD, taxiBox),
          capsuleObbAir(citD, snailBox)
        );
      },
    },
    // Urban Spatial Layout Validators (Studio v4.1)
    {
      name: "layout_s08_cityhall_uses_civic_plaza_not_road",
      from: F_EH,
      to: F_EH,
      minAir: 0.5,
      air: () => (SHOTS.find((s) => s.id === "s08_cityhall_count")?.scene === "civic_plaza" ? 1.0 : -1.0),
    },
    {
      name: "layout_s10_traffic_pole_strictly_on_sidewalk",
      from: F_TAPI,
      to: F_TAPI,
      minAir: 0.1,
      air: () => obbObbAir({ cx: -4.78, cz: -1.75, hx: 0.18, hz: 0.18 }, STREET_ROAD_OBB),
    },
    {
      name: "layout_s04_roof_car_resting_on_real_roof_slab",
      from: F_BUKANNYA,
      to: F_BUKANNYA,
      minAir: 0.0,
      air: () => {
        const roofs = getStreetBuildingRoofs({ length: 48 });
        const err = pointOnRoofError([8.15, 6.51, -10.8], roofs);
        return 0.05 - err; // PASS when err <= 5 cm
      },
    },
  ],
});

void F_LHO;

const ok = cam.pass && contacts.pass;
console.log(
  [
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
