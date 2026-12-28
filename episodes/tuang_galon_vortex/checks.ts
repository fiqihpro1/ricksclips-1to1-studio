import { checkCamera } from "../../checkers/camera_check";
import {
  capsuleAir,
  capsuleObbAir,
  checkContacts,
  type P3,
} from "../../checkers/contacts";
import { declaredCuts, evalDirectorCam } from "../../kit/director";
import { validateMasterWorld } from "../../kit/world/validate";
import { actorsForShot, type CastKey } from "./acting";
import {
  D_SCALE,
  FRAMES,
  F_BIANG,
  F_KARENA,
  F_TRIKNYA,
  F_WAKTU,
  F_WIH,
  HEIGHT,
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

const contacts = checkContacts({
  frames: FRAMES,
  feet: [
    {
      name: "s01_warga_cafe_feet",
      from: 0,
      to: 20,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s01_hook_glug", F).find((x) => x.key === "warga")!.pose.footR.p),
    },
    {
      name: "s04_scientist_lab_feet",
      from: F_BIANG,
      to: F_WAKTU - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s04_lab_blame", F).find((x) => x.key === "scientist")!.pose.footR.p),
    },
    {
      name: "s05_scientist_void_feet",
      from: F_WAKTU,
      to: F_KARENA - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s05_pressure_void", F).find((x) => x.key === "scientist")!.pose.footR.p),
    },
    {
      name: "s07_warga_void_feet",
      from: F_TRIKNYA,
      to: F_WIH - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s07_vortex_spin", F).find((x) => x.key === "warga")!.pose.footR.p),
    },
    {
      name: "s09_emak_cafe_feet",
      from: F_WIH,
      to: FRAMES - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s09_fast_pour_punchline", F).find((x) => x.key === "emak")!.pose.footR.p),
    },
  ],
  touches: [],
  clear: [
    {
      name: "cafe_actors_vs_pedestal_and_furniture",
      from: 0,
      to: F_BIANG - 1,
      minAir: 0.25,
      air: (F) => {
        const shotId = SHOTS.find((s) => F >= s.f0 && F < s.f1)!.id;
        const w = actorCap(shotId, "warga", F);
        const e = actorCap(shotId, "emak", F);
        const ped = { cx: 0.0, cz: 0.45, hx: 0.36, hz: 0.36 };
        const counter = { cx: -1.0, cz: -2.6, hx: 1.75, hz: 0.4 };
        const chairR = { cx: 1.5, cz: -1.5, hx: 0.35, hz: 0.35 };
        return Math.min(
          capsuleAir(w, e),
          capsuleObbAir(w, ped),
          capsuleObbAir(e, ped),
          capsuleObbAir(w, counter),
          capsuleObbAir(e, counter),
          capsuleObbAir(e, chairR)
        );
      },
    },
    {
      name: "lab_actors_vs_pedestal_and_desk",
      from: F_BIANG,
      to: F_WAKTU - 1,
      minAir: 0.2,
      air: (F) => {
        const s = actorCap("s04_lab_blame", "scientist", F);
        const w = actorCap("s04_lab_blame", "warga", F);
        const ped = { cx: 0.0, cz: 0.25, hx: 0.45, hz: 0.45 };
        const desk = { cx: 0.2, cz: -1.35, hx: 1.15, hz: 0.55 };
        return Math.min(
          capsuleAir(s, w),
          capsuleObbAir(s, ped),
          capsuleObbAir(w, ped),
          capsuleObbAir(s, desk),
          capsuleObbAir(w, desk)
        );
      },
    },
    {
      name: "void_actors_vs_pedestal",
      from: F_WAKTU,
      to: F_WIH - 1,
      minAir: 0.2,
      air: (F) => {
        const shotId = SHOTS.find((s) => F >= s.f0 && F < s.f1)!.id;
        const ped = { cx: 0.0, cz: 0.0, hx: 0.6, hz: 0.45 };
        const s = actorCap(shotId, "scientist", F);
        let min = capsuleObbAir(s, ped);
        if (shotId === "s07_vortex_spin" || shotId === "s08_air_tunnel") {
          const w = actorCap(shotId, "warga", F);
          min = Math.min(min, capsuleAir(s, w), capsuleObbAir(w, ped));
        }
        return min;
      },
    },
    {
      name: "end_cafe_actors_vs_pedestal",
      from: F_WIH,
      to: FRAMES - 1,
      minAir: 0.25,
      air: (F) => {
        const w = actorCap("s09_fast_pour_punchline", "warga", F);
        const e = actorCap("s09_fast_pour_punchline", "emak", F);
        const ped = { cx: 0.0, cz: 0.45, hx: 0.36, hz: 0.36 };
        return Math.min(capsuleAir(w, e), capsuleObbAir(w, ped), capsuleObbAir(e, ped));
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
if (!ok) process.exit(1);
