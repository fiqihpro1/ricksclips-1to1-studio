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
  F_ANEHNYA,
  F_LUCUNYA,
  F_PELAT,
  F_PUBLIK,
  F_RITME,
  F_SALAH,
  F_TIAP,
  F_WOI,
  HEIGHT,
  PIER_Y,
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

function actorCap(shotId: string, key: CastKey, F: number, yBase = 0) {
  const a = actorsForShot(shotId, F).find((x) => x.key === key)!;
  const h = toWorld(a.pose.hips);
  return { x: h[0], z: h[2], y0: yBase, y1: yBase + 1.55, r: 0.24 };
}

const PIER_GROUND = PIER_Y + 0.0153;

const contacts = checkContacts({
  frames: FRAMES,
  feet: [
    {
      name: "s01_warga_pier_feet",
      from: 0,
      to: 25,
      ground: PIER_GROUND,
      foot: (F) => toWorld(actorsForShot("s01_hook_miliar", F).find((x) => x.key === "warga")!.pose.footR.p),
    },
    {
      name: "s03_arsitek_pier_feet",
      from: F_LUCUNYA,
      to: F_PUBLIK - 1,
      ground: PIER_GROUND,
      foot: (F) => toWorld(actorsForShot("s03_angin_biasa", F).find((x) => x.key === "arsitek")!.pose.footR.p),
    },
    {
      name: "s04_insinyur_lab_feet",
      from: F_PUBLIK,
      to: F_PELAT - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s04_blame_korupsi", F).find((x) => x.key === "insinyur")!.pose.footL.p),
    },
    {
      name: "s05_insinyur_void_feet",
      from: F_PELAT,
      to: F_RITME - 1,
      ground: 0.0153,
      foot: (F) => toWorld(actorsForShot("s05_thin_deck_vortex", F).find((x) => x.key === "insinyur")!.pose.footR.p),
    },
    {
      name: "s08_arsitek_pier_feet",
      from: F_ANEHNYA,
      to: F_SALAH - 1,
      ground: PIER_GROUND,
      foot: (F) => toWorld(actorsForShot("s08_celah_fix", F).find((x) => x.key === "arsitek")!.pose.footL.p),
    },
    {
      name: "s09_kontraktor_pier_feet",
      from: F_SALAH + 16,
      to: FRAMES - 1,
      ground: PIER_GROUND,
      foot: (F) => toWorld(actorsForShot("s09_verdict_punchline", F).find((x) => x.key === "kontraktor")!.pose.footR.p),
    },
  ],
  touches: [],
  clear: [
    {
      name: "bay_pier_actors_vs_railing",
      from: 0,
      to: F_PUBLIK - 1,
      minAir: 0.25,
      air: (F) => {
        const shotId = SHOTS.find((s) => F >= s.f0 && F < s.f1)!.id;
        const rail = { cx: 0, cz: -2.25, hx: 4.5, hz: 0.18, y0: PIER_Y, y1: PIER_Y + 1.0 };
        const w = actorCap(shotId, "warga", F, PIER_Y);
        let min = capsuleObbAir(w, rail);
        if (shotId !== "s02_joget_gag") {
          const a = actorCap(shotId, "arsitek", F, PIER_Y);
          min = Math.min(min, capsuleAir(w, a), capsuleObbAir(a, rail));
        }
        return min;
      },
    },
    {
      name: "lab_actors_vs_pedestal_and_desk",
      from: F_PUBLIK,
      to: F_PELAT - 1,
      minAir: 0.2,
      air: (F) => {
        const k = actorCap("s04_blame_korupsi", "kontraktor", F);
        const i = actorCap("s04_blame_korupsi", "insinyur", F);
        const ped = { cx: 0.0, cz: -0.35, hx: 0.45, hz: 0.32 };
        const desk = { cx: 0.2, cz: -1.35, hx: 1.15, hz: 0.55 };
        return Math.min(
          capsuleAir(k, i),
          capsuleObbAir(k, ped),
          capsuleObbAir(i, ped),
          capsuleObbAir(k, desk),
          capsuleObbAir(i, desk)
        );
      },
    },
    {
      name: "void_actor_vs_wind_tunnel_pedestal",
      from: F_PELAT,
      to: F_TIAP - 1,
      minAir: 0.2,
      air: (F) => {
        const shotId = SHOTS.find((s) => F >= s.f0 && F < s.f1)!.id;
        const ped = { cx: 0.25, cz: -0.35, hx: 0.46, hz: 0.34 };
        const i = actorCap(shotId, "insinyur", F);
        return capsuleObbAir(i, ped);
      },
    },
    {
      name: "collapse_and_rebuilt_pier_clearances",
      from: F_TIAP,
      to: FRAMES - 1,
      minAir: 0.25,
      air: (F) => {
        const shotId = SHOTS.find((s) => F >= s.f0 && F < s.f1)!.id;
        const rail = { cx: 0, cz: -2.25, hx: 4.5, hz: 0.18, y0: PIER_Y, y1: PIER_Y + 1.0 };
        const list = actorsForShot(shotId, F).map((x) => actorCap(shotId, x.key, F, PIER_Y));
        let min = Infinity;
        for (let idx = 0; idx < list.length; idx++) {
          min = Math.min(min, capsuleObbAir(list[idx], rail));
          for (let j = idx + 1; j < list.length; j++) {
            min = Math.min(min, capsuleAir(list[idx], list[j]));
          }
        }
        return min;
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
