// Studio v7.8 @RicksClips3000 YouTube Long Layout (16:9, 1920x1080 @ 30fps, 9m 33s = 17,196f)
// Episode: tol_26_lajur_macet ("Kenapa 26 Lajur Tol Masih Macet?")
import { camOrbit, camPullOut, camPushIn, formatFov, type ShotSpec } from "../../kit/director";
import type { CamFrame } from "../../checkers/camera_check";
import { withSmoothGimbal } from "../../src/kit/camera/DynamicCamera";
import type { TimedWord } from "../../kit/captions";
import rawWords from "./audio/words.json";
import chaptersMeta from "./audio/chapters_meta.json";

export const WORDS = rawWords as TimedWord[];
export const CHAPTERS = chaptersMeta.chapters;
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FRAMES = chaptersMeta.final_frames;

// Exact word-anchored character speaking ranges [startF, endF] (Studio v7.8 — zero silent lip-sync!)
export const BUDI_SPEAKING: Array<[number, number]> = [
  [331, 460],     // "Lebar banget... kura-kura?!"
  [2483, 2585],   // "Wah, ada jalan pintas... ah!"
  [9964, 10078],  // "Empat puluh lima triliun... Bang?"
  [16609, 16744], // "Berarti solusinya... depan!"
];
export const SLAMET_SPEAKING: Array<[number, number]> = [
  [5737, 5796],   // "Woi, yang di depan berhenti ngapain sih?! ... apa-apa?!"
];

export const F_BUDI_TRIP = 378;   // Physical slip/crash into cone during hook complaint!
export const F_BRAESS_SHORTCUT = 2320;
export const F_SUGIYAMA_JAM = 6650;
export const F_SEOUL_DEMO = 11920;

export type SceneMode =
  | "katy_jam_wide"
  | "katy_overpass_gag"
  | "seoul_cutaway"
  | "braess_cutaway"
  | "poster_compare"
  | "sugiyama_cutaway"
  | "katy_smooth_solution"
  | "outro_overpass";

export interface LongShot extends ShotSpec<SceneMode> {
  bloom?: boolean;
  banner?: string;
}

function withImpactShake(cam: CamFrame, gf: number, hitF: number, durF = 14, amp = 0.085): CamFrame {
  const dt = gf - hitF;
  if (dt < 0 || dt > durF) return cam;
  const env = Math.pow(1 - dt / durF, 1.6) * amp;
  return {
    ...cam,
    pos: [
      cam.pos[0] + Math.sin(dt * 2.9) * env,
      cam.pos[1] + Math.cos(dt * 3.7) * env * 0.72,
      cam.pos[2],
    ],
    target: [
      cam.target[0] + Math.cos(dt * 3.3) * env * 0.42,
      cam.target[1] + Math.sin(dt * 2.5) * env * 0.42,
      cam.target[2],
    ],
  };
}

const LOOP_POS: [number, number, number] = [0.5, 11.5, 22.0];
const LOOP_TGT: [number, number, number] = [0.0, 2.2, -5.0];
const LOOP_FOV = formatFov(62, WIDTH, HEIGHT);

export const SHOTS: LongShot[] = [
  // ── CHAPTER 0: HOOK (0..1281) ──
  {
    id: "s01a_hook_katy_wide",
    f0: 0,
    f1: 325,
    scene: "katy_jam_wide",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut(LOOP_POS, [-4.5, 7.8, 16.5], LOOP_TGT, [0.0, 2.8, -6.5], lf, df, {
          fovStart: LOOP_FOV,
          fovEnd: formatFov(58, WIDTH, HEIGHT),
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 101 }
      ),
  },
  {
    id: "s01b_hook_budi_trip",
    f0: 325,
    f1: 590,
    scene: "katy_overpass_gag",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withImpactShake(
        withSmoothGimbal(
          camPushIn([2.4, 2.2, 13.8], [0.0, 1.35, 8.2], lf, df, {
            pushFrac: 0.16,
            driftX: -1.1,
            fov: formatFov(60, WIDTH, HEIGHT),
            fovEnd: formatFov(54, WIDTH, HEIGHT),
          }),
          gf,
          { amp: 0.005, rollAmp: 0, freq: 0.02, seed: 102 }
        ),
        gf,
        F_BUDI_TRIP + 10,
        12,
        0.09
      ),
  },
  {
    id: "s01c_hook_seoul_tease",
    f0: 590,
    f1: 1281,
    scene: "seoul_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 0 · 26 LAJUR VS SEOUL",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 2.1, 0], 17.5, 6.2, -0.45, 0.35, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 103 }
      ),
  },

  // ── CHAPTER 1: PARADOKS BRAESS & STUTTGART 1969 (1281..5353) ──
  {
    id: "s02a_braess_balanced",
    f0: 1281,
    f1: 2320,
    scene: "braess_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 1 · PARADOKS BRAESS (1968–1969)",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.4, 0], 15.2, 8.8, -0.85, 1.15, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 201 }
      ),
  },
  {
    id: "s02b_braess_shortcut",
    f0: 2320,
    f1: 3650,
    scene: "braess_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 0.85, 0], 12.8, 9.2, -0.95, 1.35, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 202 }
      ),
  },
  {
    id: "s02c_braess_stuttgart",
    f0: 3650,
    f1: 5353,
    scene: "braess_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.4, 0], 14.2, 7.6, 0.85, -1.25, lf, df, { fov: formatFov(56, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 203 }
      ),
  },

  // ── CHAPTER 2: EKSPERIMEN SUGIYAMA 2008 (5353..8614) ──
  {
    id: "s03a_ring_setup",
    f0: 5353,
    f1: 6650,
    scene: "sugiyama_cutaway",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 2 · 22 MOBIL MELINGKAR (2008)",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.2, 0], 15.8, 9.2, -1.1, 1.2, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 301 }
      ),
  },
  {
    id: "s03b_ring_shockwave",
    f0: 6650,
    f1: 8614,
    scene: "sugiyama_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.1, 0], 11.4, 12.2, -0.85, 1.65, lf, df, { fov: formatFov(56, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 302 }
      ),
  },

  // ── CHAPTER 3: KATY FREEWAY 26 LAJUR VS SEOUL CHEONGGYECHEON (8614..13930) ──
  {
    id: "s04a_katy_26lanes",
    f0: 8614,
    f1: 10120,
    scene: "katy_jam_wide",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 3 · KATY FREEWAY VS SEOUL",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 3.0, -4.0], 21.0, 9.8, -1.05, 1.15, lf, df, { fov: formatFov(62, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 401 }
      ),
  },
  {
    id: "s04b_poster_compare",
    f0: 10120,
    f1: 11750,
    scene: "poster_compare",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) => {
      const t = lf / Math.max(1, df - 1);
      const base: CamFrame = {
        pos: [Math.sin(t * Math.PI * 3) * 3.8, 2.0 + Math.sin(t * Math.PI * 2) * 0.45, 12.8 - Math.cos(t * Math.PI * 2) * 1.4],
        target: [0.0, 1.72, 7.15],
        fov: formatFov(56, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 402 });
    },
  },
  {
    id: "s04c_seoul_demolition",
    f0: 11750,
    f1: 13930,
    scene: "seoul_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 2.2, 0], 16.5, 6.5, 0.95, -1.15, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 403 }
      ),
  },

  // ── CHAPTER 4: SOLUSI NYATA (13930..16000) ──
  {
    id: "s05a_solution_smooth",
    f0: 13930,
    f1: 15100,
    scene: "katy_smooth_solution",
    transitionIn: "cut",
    bloom: true,
    banner: "BAB 4 · SOLUSI NYATA",
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 2.8, -4.0], 19.5, 7.2, 0.45, -0.45, lf, df, { fov: formatFov(60, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.016, seed: 501 }
      ),
  },
  {
    id: "s05b_solution_seoul",
    f0: 15100,
    f1: 16000,
    scene: "seoul_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camOrbit([0, 1.8, -0.5], 14.5, 5.8, -0.85, 0.95, lf, df, { fov: formatFov(58, WIDTH, HEIGHT) }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 502 }
      ),
  },

  // ── CHAPTER 5: OUTRO & DEBAT KOMENTAR (16000..17196) ──
  {
    id: "s06a_outro_walk",
    f0: 16000,
    f1: 16820,
    scene: "outro_overpass",
    transitionIn: "cut",
    bloom: true,
    banner: "MENURUTMU DI KOTAMU?",
    cam: (lf, df, gf) => {
      const t = lf / Math.max(1, df - 1);
      const base: CamFrame = {
        pos: [Math.sin(t * Math.PI * 2) * 3.6, 2.05 + Math.cos(t * Math.PI * 2) * 0.35, 13.4 - Math.sin(t * Math.PI) * 1.4],
        target: [0.0, 1.35, 8.2],
        fov: formatFov(58, WIDTH, HEIGHT),
        roll: 0,
      };
      return withSmoothGimbal(base, gf, { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 601 });
    },
  },
  {
    id: "s06b_outro_loop",
    f0: 16820,
    f1: FRAMES,
    scene: "katy_jam_wide",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSmoothGimbal(
        camPullOut([-4.0, 7.6, 16.0], LOOP_POS, [0.0, 2.6, -6.0], LOOP_TGT, lf, df, {
          fovStart: formatFov(58, WIDTH, HEIGHT),
          fovEnd: LOOP_FOV,
        }),
        gf,
        { amp: 0.005, rollAmp: 0, freq: 0.018, seed: 602 }
      ),
  },
];
