// Studio v6.6 1:1 @RicksClips3000 Story Layout: "Kenapa Bajak Laut Pakai Penutup Mata?"
// Wide rectilinear lens (72-86° vertical FOV), literal story sets, cutaway diagram, loop return to f0!
import { camOrbit, camPullOut, camPushIn, camSnapZoom, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const FRAMES = 720;

export const DECK_TOP_Y = 1.55; // Above peak stormy wave crest (1.22m) => ZERO ocean clipping!

export const F_PEDANG = 76;      // "pedang?"
export const F_SALAH = 90;       // "Salah"
export const F_RAHASIANYA = 176; // "Rahasianya"
export const F_DI_ATAS = 289;    // "Di atas dek matahari"
export const F_RUANG = 346;      // "ruang meriam di bawah"
export const F_MATA = 394;       // "Mata butuh tiga puluh menit..." (3D Pupil Adaptation Cutaway!)
export const F_MAKANYA = 496;    // "Makanya satu mata disimpan"
export const F_GESER = 607;      // "geser!"
export const F_BOOM = 621;       // "Boom!"
export const F_SALAH_GESER = 667;// "salah geser"

export interface StoryShot extends ShotSpec<UniversalPresetId> {
  bloom?: boolean;
  setKind: "storm_deck" | "sunny_deck" | "gun_deck" | "pupil_cutaway";
}

export const SHOTS: StoryShot[] = [
  {
    id: "s01_hook_sword",
    f0: 0,
    f1: F_SALAH,
    scene: "pirate_stormy_sea",
    setKind: "storm_deck",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, DECK_TOP_Y + 0.95, -0.35], 3.7, 0.85, -0.26, 0.14, lf, df, {
          fov: 80,
          rollStart: -1.1,
          rollEnd: 0.9,
        }),
        gf,
        { amp: 0.036, rollAmp: 0.85, seed: 101 }
      ),
  },
  {
    id: "s02_kapten_flex",
    f0: F_SALAH,
    f1: F_RAHASIANYA,
    scene: "pirate_stormy_sea",
    setKind: "storm_deck",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([1.45, DECK_TOP_Y + 0.92, 2.35], [-0.78, DECK_TOP_Y + 1.12, 0.1], lf, df, {
          pushFrac: 0.3,
          driftX: -0.22,
          fov: 74,
          rollStart: 0.8,
          rollEnd: -0.7,
        }),
        gf,
        { amp: 0.03, rollAmp: 0.75, seed: 202 }
      ),
  },
  {
    id: "s03_jenius_fisika",
    f0: F_RAHASIANYA,
    f1: F_DI_ATAS,
    scene: "pirate_stormy_sea",
    setKind: "storm_deck",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-2.1, DECK_TOP_Y + 1.15, 2.55], [0.85, DECK_TOP_Y + 1.55, 3.85], [0, DECK_TOP_Y + 0.95, -0.3], [0, DECK_TOP_Y + 1.0, -1.2], lf, df, {
          fovStart: 76,
          fovEnd: 86,
          rollStart: -0.8,
          rollEnd: 0.8,
        }),
        gf,
        { amp: 0.032, rollAmp: 0.75, seed: 303 }
      ),
  },
  {
    id: "s04_terik_dek",
    f0: F_DI_ATAS,
    f1: F_RUANG,
    scene: "tropical_beach",
    setKind: "sunny_deck",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    bloom: false,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, DECK_TOP_Y + 0.9, -0.3], 3.85, 1.05, -0.48, 0.22, lf, df, {
          fov: 84,
          rollStart: 0.9,
          rollEnd: -0.9,
        }),
        gf,
        { amp: 0.028, rollAmp: 0.7, seed: 404 }
      ),
  },
  {
    id: "s05_ruang_meriam_gelap",
    f0: F_RUANG,
    f1: F_MATA,
    scene: "pirate_stormy_sea",
    setKind: "gun_deck",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camSnapZoom(
          { pos: [1.95, 1.08, 3.25], target: [-0.2, 1.15, -0.9], fov: 84, roll: -0.9 },
          { pos: [-1.1, 1.12, 2.55], target: [0.0, 1.15, -0.7], fov: 75, roll: 0.8 },
          lf,
          df,
          Math.floor(df * 0.45),
          10
        ),
        gf,
        { amp: 0.03, rollAmp: 0.75, seed: 505 }
      ),
  },
  {
    id: "s06_adaptasi_cutaway",
    f0: F_MATA,
    f1: F_MAKANYA,
    scene: "pirate_stormy_sea",
    setKind: "pupil_cutaway",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.75, 2.05, 3.35], [0, 1.9, -1.75], lf, df, {
          pushFrac: 0.28,
          driftX: -0.35,
          fov: 78,
          rollStart: -0.4,
          rollEnd: 0.4,
        }),
        gf,
        { amp: 0.022, rollAmp: 0.55, seed: 606 }
      ),
  },
  {
    id: "s07_simpan_gelap_geser",
    f0: F_MAKANYA,
    f1: F_BOOM,
    scene: "pirate_stormy_sea",
    setKind: "storm_deck",
    transitionIn: "dissolve",
    dissolveFrames: 6,
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([-0.55, DECK_TOP_Y + 1.05, 0.1], 2.85, 0.72, -0.46, 0.16, lf, df, {
          fov: 75,
          rollStart: 0.7,
          rollEnd: -0.7,
        }),
        gf,
        { amp: 0.03, rollAmp: 0.8, seed: 707 }
      ),
  },
  {
    id: "s08_boom_punchline",
    f0: F_BOOM,
    f1: FRAMES,
    scene: "pirate_stormy_sea",
    setKind: "storm_deck",
    transitionIn: "cut",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([1.55, DECK_TOP_Y + 0.88, 2.5], [-0.92, DECK_TOP_Y + 0.92, 3.65], [0, DECK_TOP_Y + 0.95, -0.15], [0, DECK_TOP_Y + 0.95, -0.35], lf, df, {
          fovStart: 74,
          fovEnd: 80,
          rollStart: 1.0,
          rollEnd: -1.0,
        }),
        gf,
        { amp: 0.04, rollAmp: 0.85, seed: 808 }
      ),
  },
];
