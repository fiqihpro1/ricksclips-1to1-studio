// 8-Era Universal 3D Engine Showcase Layout (1080x1920, 30 fps, 240 frames)
import { camOrbit, camPullOut, camPushIn, type ShotSpec } from "../../kit/director";
import { withSimplexHandheld } from "../../src/kit/camera/DynamicCamera";
import type { UniversalPresetId } from "../../src/data/universalPresets";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const FRAMES = 240;

export interface UniversalShot extends ShotSpec<UniversalPresetId> {
  label: string;
  sublabel: string;
  bloom?: boolean;
}

export const SHOTS: UniversalShot[] = [
  {
    id: "s01_pirate_storm",
    f0: 0,
    f1: 30,
    scene: "pirate_stormy_sea",
    transitionIn: "cut",
    label: "ERA 1 • LAUT BADAI BAJAK LAUT",
    sublabel: "Ocean GLSL Waves + Hujan/Petir + Kapal Layar + Pedang & Lentera + Hiu",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 2.05, -0.5], 5.6, 1.85, -0.32, 0.14, lf, df, { fov: 60, rollStart: -1.2, rollEnd: 1.0 }),
        gf,
        { amp: 0.042, rollAmp: 1.0, seed: 11 }
      ),
  },
  {
    id: "s02_medieval_castle",
    f0: 30,
    f1: 60,
    scene: "medieval_castle",
    transitionIn: "cut",
    label: "ERA 2 • BENTENG KASTIL ABAD PERTENGAHAN",
    sublabel: "Kastil Batu Bevel + Ksatria Zirah + Pedang/Perisai + Kuda + Kereta & Asap",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([-3.6, 1.2, 4.2], [-1.8, 2.35, 7.6], [0, 1.15, 0], [0, 1.65, -2.5], lf, df, {
          fovStart: 50,
          fovEnd: 58,
          rollStart: -1.2,
          rollEnd: 1.0,
        }),
        gf,
        { amp: 0.036, rollAmp: 0.85, seed: 22 }
      ),
  },
  {
    id: "s03_traditional_market",
    f0: 60,
    f1: 90,
    scene: "traditional_market",
    transitionIn: "cut",
    label: "ERA 3 • PASAR TRADISIONAL & PEDATI",
    sublabel: "Ruko Pasar + Kabel Gantung + Botol Minyak (Tumpah) + Palu + Ternak",
    bloom: false,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([0.8, 1.7, 5.8], [-0.4, 1.45, -1.6], lf, df, {
          pushFrac: 0.2,
          driftX: -0.45,
          fov: 62,
          rollStart: 1.0,
          rollEnd: -0.9,
        }),
        gf,
        { amp: 0.032, rollAmp: 0.85, seed: 33 }
      ),
  },
  {
    id: "s04_rainforest_jungle",
    f0: 90,
    f1: 120,
    scene: "prehistoric_jungle",
    transitionIn: "cut",
    label: "ERA 4 • HUTAN HUJAN PURBA & RIMBA",
    sublabel: "Terrain Simplex + Instanced Palem/Rumput + Daun Gugur + Busur & Obor + Fauna",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 1.25, -0.3], 5.6, 1.25, -0.68, -0.1, lf, df, { fov: 55, radiusEnd: 4.8 }),
        gf,
        { amp: 0.034, rollAmp: 0.9, seed: 44 }
      ),
  },
  {
    id: "s05_desert_caravan",
    f0: 120,
    f1: 150,
    scene: "desert_caravan",
    transitionIn: "cut",
    label: "ERA 5 • GURUN PASIR & KONVOI TEMPUR",
    sublabel: "Bukit Pasir + Badai Debu + Benteng Tanah + Tank + Helikopter + Muzzle Flash",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPullOut([3.2, 1.15, 4.8], [2.2, 2.25, 8.2], [0, 1.35, 0], [0, 1.95, -2.0], lf, df, {
          fovStart: 56,
          fovEnd: 63,
        }),
        gf,
        { amp: 0.04, rollAmp: 0.95, seed: 55 }
      ),
  },
  {
    id: "s06_snow_mountain",
    f0: 150,
    f1: 180,
    scene: "snow_mountain",
    transitionIn: "cut",
    label: "ERA 6 • PUNCAK BERSALJU & KABIN ALPEN",
    sublabel: "Gunung Salju + Hujan Salju GPU + Kabin Beratap Salju + Pesawat + Kapak Es",
    bloom: false,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 1.95, -1.6], 7.0, 1.85, -0.32, 0.25, lf, df, { fov: 66, heightEnd: 2.1 }),
        gf,
        { amp: 0.032, rollAmp: 0.85, seed: 66 }
      ),
  },
  {
    id: "s07_modern_cafe",
    f0: 180,
    f1: 210,
    scene: "modern_metro_cafe",
    transitionIn: "cut",
    label: "ERA 7 • KOTA METROPOLITAN & KAFE NEON",
    sublabel: "Kafe Neon + Ferrari & Motor + Polisi/Kasual + Pistol, Cangkir & Laptop",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camPushIn([-0.4, 1.55, 6.2], [0.4, 1.6, -2.5], lf, df, { pushFrac: 0.2, driftX: 0.35, fov: 62 }),
        gf,
        { amp: 0.03, rollAmp: 0.8, seed: 77 }
      ),
  },
  {
    id: "s08_scifi_space_lab",
    f0: 210,
    f1: 240,
    scene: "scifi_space_station",
    transitionIn: "cut",
    label: "ERA 8 • STASIUN ORBIT & LAB SCI-FI",
    sublabel: "Dek Orbit + Planet & Bintang + Lab HUD + Pesawat Antariksa + Pedang Laser",
    bloom: true,
    cam: (lf, df, gf) =>
      withSimplexHandheld(
        camOrbit([0, 1.6, -1.8], 6.8, 1.6, 0.32, -0.22, lf, df, { fov: 66, rollStart: 1.2, rollEnd: -1.2 }),
        gf,
        { amp: 0.036, rollAmp: 0.9, seed: 88 }
      ),
  },
];
