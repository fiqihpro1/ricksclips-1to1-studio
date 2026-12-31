import React from "react";
import { Composition } from "remotion";
import { PirateShip } from "../examples/pirate_ship/PirateShip";
import { FRAMES as PS_FRAMES, FPS as PS_FPS, WIDTH as PS_W, HEIGHT as PS_H } from "../examples/pirate_ship/layout";
import {
  HybridBridgeActors,
  HYBRID_ATLAS_HEIGHT,
  HYBRID_ATLAS_WIDTH,
  HYBRID_FPS,
  HYBRID_FRAMES,
} from "./hybrid/HybridBridgeActors";
import {
  HybridBridgeActorsV13,
  HybridBridgePeopleSheetV15,
  HybridBridgeThumbV13,
  V13_FPS,
  V13_FRAMES,
  V13_HEIGHT,
  V13_WIDTH,
} from "./hybrid/HybridBridgeActorsV13";
import {
  HybridPenCapActorsV13,
  HybridPenCapThumbV13,
  PENCAP_V13_FPS,
  PENCAP_V13_FRAMES,
  PENCAP_V13_HEIGHT,
  PENCAP_V13_WIDTH,
} from "./hybrid/HybridPenCapActorsV13";
import {
  HybridTroliActorsV13,
  HybridTroliThumbV13,
  TROLI_V13_FPS,
  TROLI_V13_FRAMES,
  TROLI_V13_HEIGHT,
  TROLI_V13_WIDTH,
} from "./hybrid/HybridTroliActorsV13";
import {
  HybridTmaActorsV16,
  TMA_V16_FPS,
  TMA_V16_FRAMES,
  TMA_V16_HEIGHT,
  TMA_V16_WIDTH,
} from "./hybrid/HybridTmaActorsV16";
import { Episode as AcMobilBauEpisode, EPISODE_META as AcMobilBauMeta } from "../episodes/ac_mobil_bau/Episode";
import { Episode as BatuRelKeretaEpisode, EPISODE_META as BatuRelKeretaMeta } from "../episodes/batu_rel_kereta/Episode";
import { Episode as BentukPenyelamatRollerCoasterEpisode, EPISODE_META as BentukPenyelamatRollerCoasterMeta } from "../episodes/bentuk_penyelamat_roller_coaster/Episode";
import { Episode as CerminLiftEpisode, EPISODE_META as CerminLiftMeta } from "../episodes/cermin_lift/Episode";
import { Episode as DendaTelatEpisode, EPISODE_META as DendaTelatMeta } from "../episodes/denda_telat/Episode";
import { Episode as EskalatorPeganganCepatEpisode, EPISODE_META as EskalatorPeganganCepatMeta } from "../episodes/eskalator_pegangan_cepat/Episode";
import { Episode as Gedung4tLelehMobilEpisode, EPISODE_META as Gedung4tLelehMobilMeta } from "../episodes/gedung_4t_leleh_mobil/Episode";
import { Episode as InstingBikinNabrakEpisode, EPISODE_META as InstingBikinNabrakMeta } from "../episodes/insting_bikin_nabrak/Episode";
import { Episode as JebakanTankBesiSilangEpisode, EPISODE_META as JebakanTankBesiSilangMeta } from "../episodes/jebakan_tank_besi_silang/Episode";
import { Episode as Jembatan1940FlutterEpisode, EPISODE_META as Jembatan1940FlutterMeta } from "../episodes/jembatan_1940_flutter/Episode";
import { Episode as JembatanAngin90mEpisode, EPISODE_META as JembatanAngin90mMeta } from "../episodes/jembatan_angin_90m/Episode";
import { Episode as JembatanLondon3hariEpisode, EPISODE_META as JembatanLondon3hariMeta } from "../episodes/jembatan_london_3hari/Episode";
import { Episode as JendelaPesawatKotakEpisode, EPISODE_META as JendelaPesawatKotakMeta } from "../episodes/jendela_pesawat_kotak/Episode";
import { Episode as Kapal1DerajatEpisode, EPISODE_META as Kapal1DerajatMeta } from "../episodes/kapal_1_derajat/Episode";
import { Episode as KenapaJembatanMelengkungPanasEpisode, EPISODE_META as KenapaJembatanMelengkungPanasMeta } from "../episodes/kenapa_jembatan_melengkung_panas/Episode";
import { Episode as KenapaKeretaBawaPasirEpisode, EPISODE_META as KenapaKeretaBawaPasirMeta } from "../episodes/kenapa_kereta_bawa_pasir/Episode";
import { Episode as KotaHapusSemuaLampuMerahEpisode, EPISODE_META as KotaHapusSemuaLampuMerahMeta } from "../episodes/kota_hapus_semua_lampu_merah/Episode";
import { Episode as LiftTanpaLantai4Episode, EPISODE_META as LiftTanpaLantai4Meta } from "../episodes/lift_tanpa_lantai_4/Episode";
import { Episode as LubangJendelaPesawatEpisode, EPISODE_META as LubangJendelaPesawatMeta } from "../episodes/lubang_jendela_pesawat/Episode";
import { Episode as LubangTutupGorongEpisode, EPISODE_META as LubangTutupGorongMeta } from "../episodes/lubang_tutup_gorong/Episode";
import { Episode as PenutupMataBajakLautEpisode, EPISODE_META as PenutupMataBajakLautMeta } from "../episodes/penutup_mata_bajak_laut/Episode";
import { Episode as PintuPutarMallEpisode, EPISODE_META as PintuPutarMallMeta } from "../episodes/pintu_putar_mall/Episode";
import { Episode as PreviewV69Episode, EPISODE_META as PreviewV69Meta } from "../episodes/preview_v69/Episode";
import { Episode as Roket5tSalahKetikEpisode, EPISODE_META as Roket5tSalahKetikMeta } from "../episodes/roket_5t_salah_ketik/Episode";
import { Episode as SpikeEffectEpisode, EPISODE_META as SpikeEffectMeta } from "../episodes/spike_effect/Episode";
import { Episode as TanggaKastilKananEpisode, EPISODE_META as TanggaKastilKananMeta } from "../episodes/tangga_kastil_kanan/Episode";
import { Episode as TigaBlunderMiliaranEpisode, EPISODE_META as TigaBlunderMiliaranMeta } from "../episodes/tiga_blunder_miliaran/Episode";
import { Episode as TigaProyekMiliaranEpisode, EPISODE_META as TigaProyekMiliaranMeta } from "../episodes/tiga_proyek_miliaran/Episode";
import { Episode as Tol26LajurMacetEpisode, EPISODE_META as Tol26LajurMacetMeta } from "../episodes/tol_26_lajur_macet/Episode";
import { Episode as TuangGalonVortexEpisode, EPISODE_META as TuangGalonVortexMeta } from "../episodes/tuang_galon_vortex/Episode";
import { Episode as UniversalShowcaseEpisode, EPISODE_META as UniversalShowcaseMeta } from "../episodes/universal_showcase/Episode";
import { Episode as WarnaPaspor4Episode, EPISODE_META as WarnaPaspor4Meta } from "../episodes/warna_paspor_4/Episode";
import { Episode as WorldShowcaseEpisode, EPISODE_META as WorldShowcaseMeta } from "../episodes/world_showcase/Episode";
import { Episode as WorldShowcaseV6Episode, EPISODE_META as WorldShowcaseV6Meta } from "../episodes/world_showcase_v6/Episode";

export const Root: React.FC = () => (
  <>
      <Composition id="PirateShip" component={PirateShip} durationInFrames={PS_FRAMES} fps={PS_FPS} width={PS_W} height={PS_H} defaultProps={{ hour: "afternoon" as const, skeleton: false }} />
      <Composition id="HybridBridgeActors" component={HybridBridgeActors} durationInFrames={HYBRID_FRAMES} fps={HYBRID_FPS} width={HYBRID_ATLAS_WIDTH} height={HYBRID_ATLAS_HEIGHT} />
      <Composition id="HybridBridgeActorsV13" component={HybridBridgeActorsV13} durationInFrames={V13_FRAMES} fps={V13_FPS} width={V13_WIDTH} height={V13_HEIGHT} />
      <Composition id="HybridBridgeThumbV13" component={HybridBridgeThumbV13} durationInFrames={1} fps={V13_FPS} width={V13_WIDTH} height={V13_HEIGHT} />
      <Composition id="HybridBridgePeopleSheetV15" component={HybridBridgePeopleSheetV15} durationInFrames={1} fps={V13_FPS} width={1280} height={720} />
      <Composition id="HybridPenCapActorsV13" component={HybridPenCapActorsV13} durationInFrames={PENCAP_V13_FRAMES} fps={PENCAP_V13_FPS} width={PENCAP_V13_WIDTH} height={PENCAP_V13_HEIGHT} />
      <Composition id="HybridPenCapThumbV13" component={HybridPenCapThumbV13} durationInFrames={1} fps={PENCAP_V13_FPS} width={PENCAP_V13_WIDTH} height={PENCAP_V13_HEIGHT} />
      <Composition id="HybridTroliActorsV13" component={HybridTroliActorsV13} durationInFrames={TROLI_V13_FRAMES} fps={TROLI_V13_FPS} width={TROLI_V13_WIDTH} height={TROLI_V13_HEIGHT} />
      <Composition id="HybridTroliThumbV13" component={HybridTroliThumbV13} durationInFrames={1} fps={TROLI_V13_FPS} width={TROLI_V13_WIDTH} height={TROLI_V13_HEIGHT} />
      <Composition id="HybridTmaActorsV16" component={HybridTmaActorsV16} durationInFrames={TMA_V16_FRAMES} fps={TMA_V16_FPS} width={TMA_V16_WIDTH} height={TMA_V16_HEIGHT} />
      <Composition id="AcMobilBau" component={AcMobilBauEpisode} durationInFrames={AcMobilBauMeta.frames} fps={AcMobilBauMeta.fps} width={AcMobilBauMeta.width} height={AcMobilBauMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="AcMobilBauNoCaptions" component={AcMobilBauEpisode} durationInFrames={AcMobilBauMeta.frames} fps={AcMobilBauMeta.fps} width={AcMobilBauMeta.width} height={AcMobilBauMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="AcMobilBauSkeleton" component={AcMobilBauEpisode} durationInFrames={AcMobilBauMeta.frames} fps={AcMobilBauMeta.fps} width={AcMobilBauMeta.width} height={AcMobilBauMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="BatuRelKereta" component={BatuRelKeretaEpisode} durationInFrames={BatuRelKeretaMeta.frames} fps={BatuRelKeretaMeta.fps} width={BatuRelKeretaMeta.width} height={BatuRelKeretaMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="BatuRelKeretaNoCaptions" component={BatuRelKeretaEpisode} durationInFrames={BatuRelKeretaMeta.frames} fps={BatuRelKeretaMeta.fps} width={BatuRelKeretaMeta.width} height={BatuRelKeretaMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="BatuRelKeretaSkeleton" component={BatuRelKeretaEpisode} durationInFrames={BatuRelKeretaMeta.frames} fps={BatuRelKeretaMeta.fps} width={BatuRelKeretaMeta.width} height={BatuRelKeretaMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="BentukPenyelamatRollerCoaster" component={BentukPenyelamatRollerCoasterEpisode} durationInFrames={BentukPenyelamatRollerCoasterMeta.frames} fps={BentukPenyelamatRollerCoasterMeta.fps} width={BentukPenyelamatRollerCoasterMeta.width} height={BentukPenyelamatRollerCoasterMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="BentukPenyelamatRollerCoasterNoCaptions" component={BentukPenyelamatRollerCoasterEpisode} durationInFrames={BentukPenyelamatRollerCoasterMeta.frames} fps={BentukPenyelamatRollerCoasterMeta.fps} width={BentukPenyelamatRollerCoasterMeta.width} height={BentukPenyelamatRollerCoasterMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="BentukPenyelamatRollerCoasterSkeleton" component={BentukPenyelamatRollerCoasterEpisode} durationInFrames={BentukPenyelamatRollerCoasterMeta.frames} fps={BentukPenyelamatRollerCoasterMeta.fps} width={BentukPenyelamatRollerCoasterMeta.width} height={BentukPenyelamatRollerCoasterMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="CerminLift" component={CerminLiftEpisode} durationInFrames={CerminLiftMeta.frames} fps={CerminLiftMeta.fps} width={CerminLiftMeta.width} height={CerminLiftMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="CerminLiftNoCaptions" component={CerminLiftEpisode} durationInFrames={CerminLiftMeta.frames} fps={CerminLiftMeta.fps} width={CerminLiftMeta.width} height={CerminLiftMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="CerminLiftSkeleton" component={CerminLiftEpisode} durationInFrames={CerminLiftMeta.frames} fps={CerminLiftMeta.fps} width={CerminLiftMeta.width} height={CerminLiftMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="DendaTelat" component={DendaTelatEpisode} durationInFrames={DendaTelatMeta.frames} fps={DendaTelatMeta.fps} width={DendaTelatMeta.width} height={DendaTelatMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="DendaTelatNoCaptions" component={DendaTelatEpisode} durationInFrames={DendaTelatMeta.frames} fps={DendaTelatMeta.fps} width={DendaTelatMeta.width} height={DendaTelatMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="DendaTelatSkeleton" component={DendaTelatEpisode} durationInFrames={DendaTelatMeta.frames} fps={DendaTelatMeta.fps} width={DendaTelatMeta.width} height={DendaTelatMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="EskalatorPeganganCepat" component={EskalatorPeganganCepatEpisode} durationInFrames={EskalatorPeganganCepatMeta.frames} fps={EskalatorPeganganCepatMeta.fps} width={EskalatorPeganganCepatMeta.width} height={EskalatorPeganganCepatMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="EskalatorPeganganCepatNoCaptions" component={EskalatorPeganganCepatEpisode} durationInFrames={EskalatorPeganganCepatMeta.frames} fps={EskalatorPeganganCepatMeta.fps} width={EskalatorPeganganCepatMeta.width} height={EskalatorPeganganCepatMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="EskalatorPeganganCepatSkeleton" component={EskalatorPeganganCepatEpisode} durationInFrames={EskalatorPeganganCepatMeta.frames} fps={EskalatorPeganganCepatMeta.fps} width={EskalatorPeganganCepatMeta.width} height={EskalatorPeganganCepatMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="Gedung4tLelehMobil" component={Gedung4tLelehMobilEpisode} durationInFrames={Gedung4tLelehMobilMeta.frames} fps={Gedung4tLelehMobilMeta.fps} width={Gedung4tLelehMobilMeta.width} height={Gedung4tLelehMobilMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="Gedung4tLelehMobilNoCaptions" component={Gedung4tLelehMobilEpisode} durationInFrames={Gedung4tLelehMobilMeta.frames} fps={Gedung4tLelehMobilMeta.fps} width={Gedung4tLelehMobilMeta.width} height={Gedung4tLelehMobilMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="Gedung4tLelehMobilSkeleton" component={Gedung4tLelehMobilEpisode} durationInFrames={Gedung4tLelehMobilMeta.frames} fps={Gedung4tLelehMobilMeta.fps} width={Gedung4tLelehMobilMeta.width} height={Gedung4tLelehMobilMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="InstingBikinNabrak" component={InstingBikinNabrakEpisode} durationInFrames={InstingBikinNabrakMeta.frames} fps={InstingBikinNabrakMeta.fps} width={InstingBikinNabrakMeta.width} height={InstingBikinNabrakMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="InstingBikinNabrakNoCaptions" component={InstingBikinNabrakEpisode} durationInFrames={InstingBikinNabrakMeta.frames} fps={InstingBikinNabrakMeta.fps} width={InstingBikinNabrakMeta.width} height={InstingBikinNabrakMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="InstingBikinNabrakSkeleton" component={InstingBikinNabrakEpisode} durationInFrames={InstingBikinNabrakMeta.frames} fps={InstingBikinNabrakMeta.fps} width={InstingBikinNabrakMeta.width} height={InstingBikinNabrakMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="JebakanTankBesiSilang" component={JebakanTankBesiSilangEpisode} durationInFrames={JebakanTankBesiSilangMeta.frames} fps={JebakanTankBesiSilangMeta.fps} width={JebakanTankBesiSilangMeta.width} height={JebakanTankBesiSilangMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="JebakanTankBesiSilangNoCaptions" component={JebakanTankBesiSilangEpisode} durationInFrames={JebakanTankBesiSilangMeta.frames} fps={JebakanTankBesiSilangMeta.fps} width={JebakanTankBesiSilangMeta.width} height={JebakanTankBesiSilangMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="JebakanTankBesiSilangSkeleton" component={JebakanTankBesiSilangEpisode} durationInFrames={JebakanTankBesiSilangMeta.frames} fps={JebakanTankBesiSilangMeta.fps} width={JebakanTankBesiSilangMeta.width} height={JebakanTankBesiSilangMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="Jembatan1940Flutter" component={Jembatan1940FlutterEpisode} durationInFrames={Jembatan1940FlutterMeta.frames} fps={Jembatan1940FlutterMeta.fps} width={Jembatan1940FlutterMeta.width} height={Jembatan1940FlutterMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="Jembatan1940FlutterNoCaptions" component={Jembatan1940FlutterEpisode} durationInFrames={Jembatan1940FlutterMeta.frames} fps={Jembatan1940FlutterMeta.fps} width={Jembatan1940FlutterMeta.width} height={Jembatan1940FlutterMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="Jembatan1940FlutterSkeleton" component={Jembatan1940FlutterEpisode} durationInFrames={Jembatan1940FlutterMeta.frames} fps={Jembatan1940FlutterMeta.fps} width={Jembatan1940FlutterMeta.width} height={Jembatan1940FlutterMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="JembatanAngin90m" component={JembatanAngin90mEpisode} durationInFrames={JembatanAngin90mMeta.frames} fps={JembatanAngin90mMeta.fps} width={JembatanAngin90mMeta.width} height={JembatanAngin90mMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="JembatanAngin90mNoCaptions" component={JembatanAngin90mEpisode} durationInFrames={JembatanAngin90mMeta.frames} fps={JembatanAngin90mMeta.fps} width={JembatanAngin90mMeta.width} height={JembatanAngin90mMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="JembatanAngin90mSkeleton" component={JembatanAngin90mEpisode} durationInFrames={JembatanAngin90mMeta.frames} fps={JembatanAngin90mMeta.fps} width={JembatanAngin90mMeta.width} height={JembatanAngin90mMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="JembatanLondon3hari" component={JembatanLondon3hariEpisode} durationInFrames={JembatanLondon3hariMeta.frames} fps={JembatanLondon3hariMeta.fps} width={JembatanLondon3hariMeta.width} height={JembatanLondon3hariMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="JembatanLondon3hariNoCaptions" component={JembatanLondon3hariEpisode} durationInFrames={JembatanLondon3hariMeta.frames} fps={JembatanLondon3hariMeta.fps} width={JembatanLondon3hariMeta.width} height={JembatanLondon3hariMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="JembatanLondon3hariSkeleton" component={JembatanLondon3hariEpisode} durationInFrames={JembatanLondon3hariMeta.frames} fps={JembatanLondon3hariMeta.fps} width={JembatanLondon3hariMeta.width} height={JembatanLondon3hariMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="JendelaPesawatKotak" component={JendelaPesawatKotakEpisode} durationInFrames={JendelaPesawatKotakMeta.frames} fps={JendelaPesawatKotakMeta.fps} width={JendelaPesawatKotakMeta.width} height={JendelaPesawatKotakMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="JendelaPesawatKotakNoCaptions" component={JendelaPesawatKotakEpisode} durationInFrames={JendelaPesawatKotakMeta.frames} fps={JendelaPesawatKotakMeta.fps} width={JendelaPesawatKotakMeta.width} height={JendelaPesawatKotakMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="JendelaPesawatKotakSkeleton" component={JendelaPesawatKotakEpisode} durationInFrames={JendelaPesawatKotakMeta.frames} fps={JendelaPesawatKotakMeta.fps} width={JendelaPesawatKotakMeta.width} height={JendelaPesawatKotakMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="Kapal1Derajat" component={Kapal1DerajatEpisode} durationInFrames={Kapal1DerajatMeta.frames} fps={Kapal1DerajatMeta.fps} width={Kapal1DerajatMeta.width} height={Kapal1DerajatMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="Kapal1DerajatNoCaptions" component={Kapal1DerajatEpisode} durationInFrames={Kapal1DerajatMeta.frames} fps={Kapal1DerajatMeta.fps} width={Kapal1DerajatMeta.width} height={Kapal1DerajatMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="Kapal1DerajatSkeleton" component={Kapal1DerajatEpisode} durationInFrames={Kapal1DerajatMeta.frames} fps={Kapal1DerajatMeta.fps} width={Kapal1DerajatMeta.width} height={Kapal1DerajatMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="KenapaJembatanMelengkungPanas" component={KenapaJembatanMelengkungPanasEpisode} durationInFrames={KenapaJembatanMelengkungPanasMeta.frames} fps={KenapaJembatanMelengkungPanasMeta.fps} width={KenapaJembatanMelengkungPanasMeta.width} height={KenapaJembatanMelengkungPanasMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="KenapaJembatanMelengkungPanasNoCaptions" component={KenapaJembatanMelengkungPanasEpisode} durationInFrames={KenapaJembatanMelengkungPanasMeta.frames} fps={KenapaJembatanMelengkungPanasMeta.fps} width={KenapaJembatanMelengkungPanasMeta.width} height={KenapaJembatanMelengkungPanasMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="KenapaJembatanMelengkungPanasSkeleton" component={KenapaJembatanMelengkungPanasEpisode} durationInFrames={KenapaJembatanMelengkungPanasMeta.frames} fps={KenapaJembatanMelengkungPanasMeta.fps} width={KenapaJembatanMelengkungPanasMeta.width} height={KenapaJembatanMelengkungPanasMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="KenapaKeretaBawaPasir" component={KenapaKeretaBawaPasirEpisode} durationInFrames={KenapaKeretaBawaPasirMeta.frames} fps={KenapaKeretaBawaPasirMeta.fps} width={KenapaKeretaBawaPasirMeta.width} height={KenapaKeretaBawaPasirMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="KenapaKeretaBawaPasirNoCaptions" component={KenapaKeretaBawaPasirEpisode} durationInFrames={KenapaKeretaBawaPasirMeta.frames} fps={KenapaKeretaBawaPasirMeta.fps} width={KenapaKeretaBawaPasirMeta.width} height={KenapaKeretaBawaPasirMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="KenapaKeretaBawaPasirSkeleton" component={KenapaKeretaBawaPasirEpisode} durationInFrames={KenapaKeretaBawaPasirMeta.frames} fps={KenapaKeretaBawaPasirMeta.fps} width={KenapaKeretaBawaPasirMeta.width} height={KenapaKeretaBawaPasirMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="KotaHapusSemuaLampuMerah" component={KotaHapusSemuaLampuMerahEpisode} durationInFrames={KotaHapusSemuaLampuMerahMeta.frames} fps={KotaHapusSemuaLampuMerahMeta.fps} width={KotaHapusSemuaLampuMerahMeta.width} height={KotaHapusSemuaLampuMerahMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="KotaHapusSemuaLampuMerahNoCaptions" component={KotaHapusSemuaLampuMerahEpisode} durationInFrames={KotaHapusSemuaLampuMerahMeta.frames} fps={KotaHapusSemuaLampuMerahMeta.fps} width={KotaHapusSemuaLampuMerahMeta.width} height={KotaHapusSemuaLampuMerahMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="KotaHapusSemuaLampuMerahSkeleton" component={KotaHapusSemuaLampuMerahEpisode} durationInFrames={KotaHapusSemuaLampuMerahMeta.frames} fps={KotaHapusSemuaLampuMerahMeta.fps} width={KotaHapusSemuaLampuMerahMeta.width} height={KotaHapusSemuaLampuMerahMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="LiftTanpaLantai4" component={LiftTanpaLantai4Episode} durationInFrames={LiftTanpaLantai4Meta.frames} fps={LiftTanpaLantai4Meta.fps} width={LiftTanpaLantai4Meta.width} height={LiftTanpaLantai4Meta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="LiftTanpaLantai4NoCaptions" component={LiftTanpaLantai4Episode} durationInFrames={LiftTanpaLantai4Meta.frames} fps={LiftTanpaLantai4Meta.fps} width={LiftTanpaLantai4Meta.width} height={LiftTanpaLantai4Meta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="LiftTanpaLantai4Skeleton" component={LiftTanpaLantai4Episode} durationInFrames={LiftTanpaLantai4Meta.frames} fps={LiftTanpaLantai4Meta.fps} width={LiftTanpaLantai4Meta.width} height={LiftTanpaLantai4Meta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="LubangJendelaPesawat" component={LubangJendelaPesawatEpisode} durationInFrames={LubangJendelaPesawatMeta.frames} fps={LubangJendelaPesawatMeta.fps} width={LubangJendelaPesawatMeta.width} height={LubangJendelaPesawatMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="LubangJendelaPesawatNoCaptions" component={LubangJendelaPesawatEpisode} durationInFrames={LubangJendelaPesawatMeta.frames} fps={LubangJendelaPesawatMeta.fps} width={LubangJendelaPesawatMeta.width} height={LubangJendelaPesawatMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="LubangJendelaPesawatSkeleton" component={LubangJendelaPesawatEpisode} durationInFrames={LubangJendelaPesawatMeta.frames} fps={LubangJendelaPesawatMeta.fps} width={LubangJendelaPesawatMeta.width} height={LubangJendelaPesawatMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="LubangTutupGorong" component={LubangTutupGorongEpisode} durationInFrames={LubangTutupGorongMeta.frames} fps={LubangTutupGorongMeta.fps} width={LubangTutupGorongMeta.width} height={LubangTutupGorongMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="LubangTutupGorongNoCaptions" component={LubangTutupGorongEpisode} durationInFrames={LubangTutupGorongMeta.frames} fps={LubangTutupGorongMeta.fps} width={LubangTutupGorongMeta.width} height={LubangTutupGorongMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="LubangTutupGorongSkeleton" component={LubangTutupGorongEpisode} durationInFrames={LubangTutupGorongMeta.frames} fps={LubangTutupGorongMeta.fps} width={LubangTutupGorongMeta.width} height={LubangTutupGorongMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="PenutupMataBajakLaut" component={PenutupMataBajakLautEpisode} durationInFrames={PenutupMataBajakLautMeta.frames} fps={PenutupMataBajakLautMeta.fps} width={PenutupMataBajakLautMeta.width} height={PenutupMataBajakLautMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="PenutupMataBajakLautNoCaptions" component={PenutupMataBajakLautEpisode} durationInFrames={PenutupMataBajakLautMeta.frames} fps={PenutupMataBajakLautMeta.fps} width={PenutupMataBajakLautMeta.width} height={PenutupMataBajakLautMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="PenutupMataBajakLautSkeleton" component={PenutupMataBajakLautEpisode} durationInFrames={PenutupMataBajakLautMeta.frames} fps={PenutupMataBajakLautMeta.fps} width={PenutupMataBajakLautMeta.width} height={PenutupMataBajakLautMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="PintuPutarMall" component={PintuPutarMallEpisode} durationInFrames={PintuPutarMallMeta.frames} fps={PintuPutarMallMeta.fps} width={PintuPutarMallMeta.width} height={PintuPutarMallMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="PintuPutarMallNoCaptions" component={PintuPutarMallEpisode} durationInFrames={PintuPutarMallMeta.frames} fps={PintuPutarMallMeta.fps} width={PintuPutarMallMeta.width} height={PintuPutarMallMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="PintuPutarMallSkeleton" component={PintuPutarMallEpisode} durationInFrames={PintuPutarMallMeta.frames} fps={PintuPutarMallMeta.fps} width={PintuPutarMallMeta.width} height={PintuPutarMallMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="PreviewV69" component={PreviewV69Episode} durationInFrames={PreviewV69Meta.frames} fps={PreviewV69Meta.fps} width={PreviewV69Meta.width} height={PreviewV69Meta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="PreviewV69NoCaptions" component={PreviewV69Episode} durationInFrames={PreviewV69Meta.frames} fps={PreviewV69Meta.fps} width={PreviewV69Meta.width} height={PreviewV69Meta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="PreviewV69Skeleton" component={PreviewV69Episode} durationInFrames={PreviewV69Meta.frames} fps={PreviewV69Meta.fps} width={PreviewV69Meta.width} height={PreviewV69Meta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="Roket5tSalahKetik" component={Roket5tSalahKetikEpisode} durationInFrames={Roket5tSalahKetikMeta.frames} fps={Roket5tSalahKetikMeta.fps} width={Roket5tSalahKetikMeta.width} height={Roket5tSalahKetikMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="Roket5tSalahKetikNoCaptions" component={Roket5tSalahKetikEpisode} durationInFrames={Roket5tSalahKetikMeta.frames} fps={Roket5tSalahKetikMeta.fps} width={Roket5tSalahKetikMeta.width} height={Roket5tSalahKetikMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="Roket5tSalahKetikSkeleton" component={Roket5tSalahKetikEpisode} durationInFrames={Roket5tSalahKetikMeta.frames} fps={Roket5tSalahKetikMeta.fps} width={Roket5tSalahKetikMeta.width} height={Roket5tSalahKetikMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="SpikeEffect" component={SpikeEffectEpisode} durationInFrames={SpikeEffectMeta.frames} fps={SpikeEffectMeta.fps} width={SpikeEffectMeta.width} height={SpikeEffectMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="SpikeEffectNoCaptions" component={SpikeEffectEpisode} durationInFrames={SpikeEffectMeta.frames} fps={SpikeEffectMeta.fps} width={SpikeEffectMeta.width} height={SpikeEffectMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="SpikeEffectSkeleton" component={SpikeEffectEpisode} durationInFrames={SpikeEffectMeta.frames} fps={SpikeEffectMeta.fps} width={SpikeEffectMeta.width} height={SpikeEffectMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="TanggaKastilKanan" component={TanggaKastilKananEpisode} durationInFrames={TanggaKastilKananMeta.frames} fps={TanggaKastilKananMeta.fps} width={TanggaKastilKananMeta.width} height={TanggaKastilKananMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="TanggaKastilKananNoCaptions" component={TanggaKastilKananEpisode} durationInFrames={TanggaKastilKananMeta.frames} fps={TanggaKastilKananMeta.fps} width={TanggaKastilKananMeta.width} height={TanggaKastilKananMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="TanggaKastilKananSkeleton" component={TanggaKastilKananEpisode} durationInFrames={TanggaKastilKananMeta.frames} fps={TanggaKastilKananMeta.fps} width={TanggaKastilKananMeta.width} height={TanggaKastilKananMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="TigaBlunderMiliaran" component={TigaBlunderMiliaranEpisode} durationInFrames={TigaBlunderMiliaranMeta.frames} fps={TigaBlunderMiliaranMeta.fps} width={TigaBlunderMiliaranMeta.width} height={TigaBlunderMiliaranMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="TigaBlunderMiliaranNoCaptions" component={TigaBlunderMiliaranEpisode} durationInFrames={TigaBlunderMiliaranMeta.frames} fps={TigaBlunderMiliaranMeta.fps} width={TigaBlunderMiliaranMeta.width} height={TigaBlunderMiliaranMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="TigaBlunderMiliaranSkeleton" component={TigaBlunderMiliaranEpisode} durationInFrames={TigaBlunderMiliaranMeta.frames} fps={TigaBlunderMiliaranMeta.fps} width={TigaBlunderMiliaranMeta.width} height={TigaBlunderMiliaranMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="TigaProyekMiliaran" component={TigaProyekMiliaranEpisode} durationInFrames={TigaProyekMiliaranMeta.frames} fps={TigaProyekMiliaranMeta.fps} width={TigaProyekMiliaranMeta.width} height={TigaProyekMiliaranMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="TigaProyekMiliaranNoCaptions" component={TigaProyekMiliaranEpisode} durationInFrames={TigaProyekMiliaranMeta.frames} fps={TigaProyekMiliaranMeta.fps} width={TigaProyekMiliaranMeta.width} height={TigaProyekMiliaranMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="TigaProyekMiliaranSkeleton" component={TigaProyekMiliaranEpisode} durationInFrames={TigaProyekMiliaranMeta.frames} fps={TigaProyekMiliaranMeta.fps} width={TigaProyekMiliaranMeta.width} height={TigaProyekMiliaranMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="Tol26LajurMacet" component={Tol26LajurMacetEpisode} durationInFrames={Tol26LajurMacetMeta.frames} fps={Tol26LajurMacetMeta.fps} width={Tol26LajurMacetMeta.width} height={Tol26LajurMacetMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="Tol26LajurMacetNoCaptions" component={Tol26LajurMacetEpisode} durationInFrames={Tol26LajurMacetMeta.frames} fps={Tol26LajurMacetMeta.fps} width={Tol26LajurMacetMeta.width} height={Tol26LajurMacetMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="Tol26LajurMacetSkeleton" component={Tol26LajurMacetEpisode} durationInFrames={Tol26LajurMacetMeta.frames} fps={Tol26LajurMacetMeta.fps} width={Tol26LajurMacetMeta.width} height={Tol26LajurMacetMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="TuangGalonVortex" component={TuangGalonVortexEpisode} durationInFrames={TuangGalonVortexMeta.frames} fps={TuangGalonVortexMeta.fps} width={TuangGalonVortexMeta.width} height={TuangGalonVortexMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="TuangGalonVortexNoCaptions" component={TuangGalonVortexEpisode} durationInFrames={TuangGalonVortexMeta.frames} fps={TuangGalonVortexMeta.fps} width={TuangGalonVortexMeta.width} height={TuangGalonVortexMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="TuangGalonVortexSkeleton" component={TuangGalonVortexEpisode} durationInFrames={TuangGalonVortexMeta.frames} fps={TuangGalonVortexMeta.fps} width={TuangGalonVortexMeta.width} height={TuangGalonVortexMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="UniversalShowcase" component={UniversalShowcaseEpisode} durationInFrames={UniversalShowcaseMeta.frames} fps={UniversalShowcaseMeta.fps} width={UniversalShowcaseMeta.width} height={UniversalShowcaseMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="UniversalShowcaseNoCaptions" component={UniversalShowcaseEpisode} durationInFrames={UniversalShowcaseMeta.frames} fps={UniversalShowcaseMeta.fps} width={UniversalShowcaseMeta.width} height={UniversalShowcaseMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="UniversalShowcaseSkeleton" component={UniversalShowcaseEpisode} durationInFrames={UniversalShowcaseMeta.frames} fps={UniversalShowcaseMeta.fps} width={UniversalShowcaseMeta.width} height={UniversalShowcaseMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="WarnaPaspor4" component={WarnaPaspor4Episode} durationInFrames={WarnaPaspor4Meta.frames} fps={WarnaPaspor4Meta.fps} width={WarnaPaspor4Meta.width} height={WarnaPaspor4Meta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="WarnaPaspor4NoCaptions" component={WarnaPaspor4Episode} durationInFrames={WarnaPaspor4Meta.frames} fps={WarnaPaspor4Meta.fps} width={WarnaPaspor4Meta.width} height={WarnaPaspor4Meta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="WarnaPaspor4Skeleton" component={WarnaPaspor4Episode} durationInFrames={WarnaPaspor4Meta.frames} fps={WarnaPaspor4Meta.fps} width={WarnaPaspor4Meta.width} height={WarnaPaspor4Meta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="WorldShowcase" component={WorldShowcaseEpisode} durationInFrames={WorldShowcaseMeta.frames} fps={WorldShowcaseMeta.fps} width={WorldShowcaseMeta.width} height={WorldShowcaseMeta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="WorldShowcaseNoCaptions" component={WorldShowcaseEpisode} durationInFrames={WorldShowcaseMeta.frames} fps={WorldShowcaseMeta.fps} width={WorldShowcaseMeta.width} height={WorldShowcaseMeta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="WorldShowcaseSkeleton" component={WorldShowcaseEpisode} durationInFrames={WorldShowcaseMeta.frames} fps={WorldShowcaseMeta.fps} width={WorldShowcaseMeta.width} height={WorldShowcaseMeta.height} defaultProps={{ captions: true, skeleton: true }} />
      <Composition id="WorldShowcaseV6" component={WorldShowcaseV6Episode} durationInFrames={WorldShowcaseV6Meta.frames} fps={WorldShowcaseV6Meta.fps} width={WorldShowcaseV6Meta.width} height={WorldShowcaseV6Meta.height} defaultProps={{ captions: true, skeleton: false }} />
      <Composition id="WorldShowcaseV6NoCaptions" component={WorldShowcaseV6Episode} durationInFrames={WorldShowcaseV6Meta.frames} fps={WorldShowcaseV6Meta.fps} width={WorldShowcaseV6Meta.width} height={WorldShowcaseV6Meta.height} defaultProps={{ captions: false, skeleton: false }} />
      <Composition id="WorldShowcaseV6Skeleton" component={WorldShowcaseV6Episode} durationInFrames={WorldShowcaseV6Meta.frames} fps={WorldShowcaseV6Meta.fps} width={WorldShowcaseV6Meta.width} height={WorldShowcaseV6Meta.height} defaultProps={{ captions: true, skeleton: true }} />
  </>
);
