import type { ShotSpec } from "../../kit/director";
import {
  camMove,
  camOrbit,
  camPullOut,
  camPushIn,
  camSnapZoom,
  easeOutCubic,
  withCartoonMotion,
  withImpactShake,
} from "../../kit/director";
import { ramp } from "../../kit/character/motion";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";

export const WORDS = rawWords as TimedWord[];
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const D_SCALE = 0.45;
export const m2D = (m: number) => m / D_SCALE;
export const FRAMES = Math.max(180, Math.ceil((WORDS[WORDS.length - 1]?.b ?? 45) * FPS) + 12);

/** Match exact whole word (stripped of punctuation/quotes) at 0-based occurrence. */
export function findExactWordFrame(word: string, occurrence = 0): number {
  const target = word.toLowerCase().trim();
  let seen = 0;
  for (const w of WORDS) {
    const clean = w.w.replace(/^["'“”‘’(]+|[.,!?;:"'“”‘’—)]+$/g, "").toLowerCase();
    if (clean === target) {
      if (seen === occurrence) return Math.round(w.a * FPS);
      seen++;
    }
  }
  return 0;
}

// Unique content-word anchors locked to casual Indonesian Gemini 2.5 Multi-Speaker words.json
export const F_PAKU_HOOK = findExactWordFrame("paku", 0);                 // ~58: "dipasang paku baja"
export const F_KOTA = findExactWordFrame("kota", 0) - 4;                  // ~158: "Di kota ini..."
export const F_BANTENG = findExactWordFrame("banteng", 0);                // ~274: "...adu banteng."
export const F_POLISI = findExactWordFrame("polisi", 0) - 6;              // ~284: "Pak polisi..."
export const F_KALI = findExactWordFrame("kali", 0);                      // ~425: "...Ya kali." (window explosion)
export const F_BUKANNYA = findExactWordFrame("bukannya", 0) - 4;          // ~442: "Bukannya turun..."
export const F_SAKING = findExactWordFrame("saking", 0) - 4;              // ~546: "Saking keselnya..."
export const F_MASANG = findExactWordFrame("masang", 0);                  // ~626: "...masang paku baja"
export const F_BESOK = findExactWordFrame("besok", 0) - 4;                // ~696: "Besok paginya..."
export const F_WOI = findExactWordFrame("woi", 0) - 4;                    // ~783: "Woi Pak!"
export const F_EH = Math.max(F_WOI + 30, findExactWordFrame("eh", 0) - 4); // ~840: "Eh tapi di depan balai kota..."
export const F_SATU = findExactWordFrame("satu", 0);                      // ~945: "Satu."
export const F_DUA = findExactWordFrame("dua", 0);                        // ~959: "Dua."
export const F_TIGA = findExactWordFrame("tiga", 0);                      // ~970: "Tiga."
export const F_LHO = Math.max(F_TIGA + 10, findExactWordFrame("lho", 0) - 4); // ~981: "Lho, kok..."
export const F_SOALNYA = findExactWordFrame("soalnya", 0);                // ~1052: "Soalnya mobil..."
export const F_TAPI = Math.max(F_LHO + 40, findExactWordFrame("tapi", 1) - 4); // ~1179: "Tapi begitu paku baja..."
export const F_MERAH = findExactWordFrame("merah", 0);                    // ~1274: "...berasa merah"
export const F_DISALIP = findExactWordFrame("disalip", 0);                // ~1341: "...disalip siput"

/** Shared physical crash simulation for s02 (exact bumper contact, momentum rebound & crumple damage). */
export function s02CrashState(globalF: number) {
  const hitOff = globalF - F_BANTENG;
  const crashed = hitOff >= 0;
  if (!crashed) {
    const k = ramp(globalF, F_KOTA, F_BANTENG);
    return {
      crashed: false,
      hitOff,
      sedanZ: -6.25 + k * 4.15, // meets rear of taxi at z = +0.05 with 0.00 m overlap
      taxiZ: 2.2,
      sedanPitch: 0,
      taxiPitch: 0,
      frontDamage: 0,
      rearDamage: 0,
    };
  }
  const p = Math.min(1, hitOff / 12);
  const pt = Math.min(1, hitOff / 14);
  return {
    crashed: true,
    hitOff,
    sedanZ: -2.1 - easeOutCubic(p) * 0.26,
    taxiZ: 2.2 + easeOutCubic(pt) * 0.68,
    sedanPitch: 0.11 * Math.exp(-hitOff / 5.0) * Math.sin(hitOff * 0.65 + 0.6),
    taxiPitch: -0.09 * Math.exp(-hitOff / 5.5) * Math.sin(hitOff * 0.8 + 0.4),
    frontDamage: Math.min(1, (hitOff + 1) / 4),
    rearDamage: Math.min(1, (hitOff + 1) / 5),
  };
}

export type SceneKey = "street_day" | "street_night" | "civic_plaza" | "hq_interior" | "dark_void";

export const SHOTS: ShotSpec<SceneKey>[] = [
  {
    id: "s01_hook_spike",
    f0: 0,
    f1: F_KOTA,
    scene: "street_day",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [-2.15, 1.46, 1.25], target: [-0.45, 0.98, 0.08], fov: 85, roll: 0 },
          { pos: [-1.62, 1.34, 0.38], target: [-0.36, 0.98, 0.14], fov: 80, roll: 3.0 },
          lf,
          dur,
          Math.max(8, F_PAKU_HOOK - 4),
          10
        ),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 1 }
      ),
  },
  {
    id: "s02_reckless_crash",
    f0: F_KOTA,
    f1: F_POLISI,
    scene: "street_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        withImpactShake(
          camMove(
            { pos: [-4.4, 2.15, 5.9], target: [1.1, 0.92, 0.1], fov: 86, roll: 0 },
            { pos: [-2.85, 1.72, 4.15], target: [1.55, 0.96, 0.45], fov: 81, roll: 4.5 },
            lf,
            dur
          ),
          lf,
          F_BANTENG - F_KOTA,
          0.14,
          10
        ),
        gf,
        { amp: 0.03, rollAmp: 0.95, seed: 2 }
      ),
  },
  {
    id: "s03_chief_hq_gag",
    f0: F_POLISI,
    f1: F_BUKANNYA,
    scene: "hq_interior",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([0.75, 1.42, 3.25], [0.05, 1.18, -1.2], lf, dur, {
          pushFrac: 0.16,
          driftX: -0.18,
          fov: 86,
          fovEnd: 82,
          rollStart: 0.5,
          rollEnd: -2.0,
        }),
        gf,
        { amp: 0.022, rollAmp: 0.75, seed: 3 }
      ),
  },
  {
    id: "s04_crashes_crazy",
    f0: F_BUKANNYA,
    f1: F_SAKING,
    scene: "street_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-2.55, 1.66, 5.25], [0.15, 1.22, -0.45], lf, dur, {
          pushFrac: 0.2,
          driftX: 0.16,
          fov: 86,
          fovEnd: 82,
          rollStart: -3.5,
          rollEnd: -5.0,
        }),
        gf,
        { amp: 0.03, rollAmp: 1.0, seed: 4 }
      ),
  },
  {
    id: "s05_night_heist",
    f0: F_SAKING,
    f1: F_BESOK,
    scene: "street_night",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([-0.15, 1.04, 0.15], 3.15, 0.62, -1.65, -0.68, lf, dur, {
          fov: 84,
          fovEnd: 80,
          rollStart: 2.5,
          rollEnd: -2.0,
        }),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 5 }
      ),
  },
  {
    id: "s06_morning_shock",
    f0: F_BESOK,
    f1: F_WOI,
    scene: "street_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camSnapZoom(
          { pos: [2.85, 1.56, 3.05], target: [0.05, 1.04, 0.1], fov: 86, roll: 0 },
          { pos: [2.35, 1.44, 2.35], target: [0.05, 1.04, 0.12], fov: 81, roll: -3.2 },
          lf,
          dur,
          14,
          10
        ),
        gf,
        { amp: 0.026, rollAmp: 0.85, seed: 6 }
      ),
  },
  {
    id: "s07_yell_vs_deadpan",
    f0: F_WOI,
    f1: F_EH,
    scene: "street_day",
    transitionIn: "cut",
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([-1.55, 1.38, 2.75], [0.05, 1.06, -0.15], lf, dur, {
          pushFrac: 0.26,
          driftX: 0.16,
          fov: 79,
          fovEnd: 74,
          rollStart: 4.5,
          rollEnd: 5.8,
        }),
        gf,
        { amp: 0.032, rollAmp: 1.05, seed: 7 }
      ),
  },
  {
    id: "s08_cityhall_count",
    f0: F_EH,
    f1: F_LHO,
    scene: "civic_plaza",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPullOut([1.45, 2.15, 5.2], [2.15, 2.45, 7.25], [0, 1.85, -2.5], [0, 1.55, -2.0], lf, dur, {
          fovStart: 80,
          fovEnd: 88,
          rollStart: -1.5,
          rollEnd: 1.5,
        }),
        gf,
        { amp: 0.025, rollAmp: 0.8, seed: 8 }
      ),
  },
  {
    id: "s09_cutaway_paradox",
    f0: F_LHO,
    f1: F_TAPI,
    scene: "dark_void",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camOrbit([0, 1.02, 0], 2.55, 0.34, -0.78, 0.28, lf, dur, {
          fov: 80,
          fovEnd: 78,
          rollStart: -3.0,
          rollEnd: 2.5,
        }),
        gf,
        { amp: 0.024, rollAmp: 0.85, seed: 9 }
      ),
  },
  {
    id: "s10_snail_finale",
    f0: F_TAPI,
    f1: FRAMES,
    scene: "street_day",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    cam: (lf, dur, gf) =>
      withCartoonMotion(
        camPushIn([2.95, 1.44, 1.85], [-0.08, 0.9, -0.05], lf, dur, {
          pushFrac: 0.26,
          driftX: -0.22,
          fov: 84,
          fovEnd: 79,
          rollStart: 1.5,
          rollEnd: -2.0,
        }),
        gf,
        { amp: 0.025, rollAmp: 0.85, seed: 10 }
      ),
  },
];
