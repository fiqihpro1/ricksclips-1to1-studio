import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env, type Style3 } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { ramp } from "../../kit/character/motion";
import { RicksCaptions } from "../../kit/captions";
import { ShotCrossDissolve } from "../../kit/transitions";
import type { ShotSpec } from "../../kit/director";
import { ComicCallout, CrackWeb, ImpactBurst, ShockRing, SpeedLines, StarGlint } from "../../kit/vfx";
import { Sea } from "../../kit/sea";
import { getWorldAssetManifest } from "../../kit/assets";
import {
  applySceneMood,
  buildSign3D,
  StudioEnvironment,
  StudioPostFX,
  useGameAssets,
  type SceneMood,
} from "../../kit/sets";
import { buildWorld } from "../../kit/world";
import { buildBeveledPedestal } from "../../kit/world/clutter";
import { actorsForShot, type CastKey } from "./acting";
import { ARSITEK, INSINYUR, KONTRAKTOR, WARGA } from "./cast";
import {
  D_SCALE,
  FPS,
  FRAMES,
  F_AMBRUK,
  F_ANEHNYA,
  F_BRUTAL,
  F_CELAH,
  F_FLUTTER,
  F_JOGET,
  F_KEBAL,
  F_KORUPSI,
  F_LAUT,
  F_MELENGKUNG,
  F_PUSARAN,
  F_PUTUS,
  F_RESONANSI,
  F_RETAK,
  F_SALAH,
  F_TERBANG,
  F_TOPAN,
  HEIGHT,
  PIER_Y,
  SHOTS,
  WIDTH,
  WORDS,
  type SceneKey,
} from "./layout";
import {
  buildAeroBridge3D,
  buildBayPierStage3D,
  buildWindGusts3D,
  buildWindTunnelCutaway3D,
} from "./props";
import { bevelBox as bevelBoxClip } from "../../kit/world/clutter";

export const EPISODE_META = {
  title: "Jembatan 90 Miliar Roboh Kena Angin! (@RicksClips3000 v6 ID)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const ACTOR_STYLES: Record<CastKey, Style3> = {
  warga: WARGA.style,
  arsitek: ARSITEK.style,
  insinyur: INSINYUR.style,
  kontraktor: KONTRAKTOR.style,
};

function moodForShot(shot: ShotSpec<SceneKey>): SceneMood {
  if (shot.scene === "bay_dusk" || shot.scene === "bay_collapse") return "industrial_dusk";
  if (shot.scene === "bridge_closeup") return "rooftop_sunset";
  if (shot.scene === "bay_day") return "rooftop_day";
  if (shot.scene === "lab_debate") return "scifi_hangar";
  if (shot.scene === "void_vortex" || shot.scene === "void_flutter") return "dramatic_dark";
  return "golden_hour";
}

function isBayScene(sceneKey: SceneKey): boolean {
  return (
    sceneKey === "bay_dusk" ||
    sceneKey === "bridge_closeup" ||
    sceneKey === "bay_day" ||
    sceneKey === "bay_collapse" ||
    sceneKey === "bay_rebuilt" ||
    sceneKey === "bay_punchline"
  );
}

function disposeNonShared(root: THREE.Object3D) {
  if (root.userData?.sharedAsset) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      if (!mat || mat.userData?.sharedAsset) continue;
      for (const k of Object.keys(mat)) {
        const val = (mat as unknown as Record<string, unknown>)[k];
        if (val && (val as THREE.Texture).isTexture && !(val as THREE.Texture).userData?.sharedAsset) {
          (val as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    }
  });
}

const Stage3D: React.FC<{ shot: ShotSpec<SceneKey>; globalF: number; skeleton: boolean }> = ({
  shot,
  globalF,
  skeleton,
}) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = moodForShot(shot);
  const bayMode = isBayScene(shot.scene);

  const worldBundle = useMemo(() => {
    if (shot.scene === "lab_debate") {
      return buildWorld("interiors_hub", { interior: "scifi_command_lab" });
    }
    if (shot.scene === "void_vortex" || shot.scene === "void_flutter") {
      return buildWorld("interiors_hub", { interior: "studio_void" });
    }
    return null;
  }, [shot.scene]);

  const seaObj = useMemo(() => {
    if (!bayMode) return null;
    const holder = new THREE.Group();
    holder.userData.sharedAsset = true;
    const sea = new Sea(
      holder,
      [
        { ang: 0.4, len: 18, amp: 0.22, phase: 0 },
        { ang: -0.6, len: 11.0, amp: 0.12, phase: 1.5 },
        { ang: 1.15, len: 7.2, amp: 0.07, phase: 3.2 },
        { ang: -1.35, len: 4.5, amp: 0.04, phase: 2.0 },
      ],
      { rings: 120, sides: 96, radius: 900 }
    );
    sea.mesh.userData.sharedAsset = true;
    sea.foam = [
      { a: [-5.4, -11.6], b: [-5.4, -9.8], r: 0.95 },
      { a: [5.4, -11.6], b: [5.4, -9.8], r: 0.95 },
      { a: [-4.4, -2.65], b: [4.4, -2.65], r: 0.45 },
    ];
    return { holder, sea };
  }, [bayMode]);

  const prebuilt = useMemo(() => {
    const pierStage = buildBayPierStage3D();
    const labPed = buildBeveledPedestal(0.9, 0.68, 0.64, "#38BDF8");
    const voidPed = buildBeveledPedestal(0.92, 0.52, 0.68, "#38BDF8");

    const hookSign = buildSign3D({
      width: 4.4,
      height: 1.4,
      lines: ["JEMBATAN RP 90 MILIAR!", "ROBOH KENA ANGIN SEPOI?!"],
      bg: "#0F172A",
      fg: "#FACC15",
      border: "#DC2626",
      emissive: true,
    });
    const jogetSign = buildSign3D({
      width: 4.3,
      height: 1.35,
      lines: ["ASPAL JOGET KAYAK KASUR AIR!", "KOPI WARGA TERBANG!"],
      bg: "#1E1B4B",
      fg: "#38BDF8",
      border: "#F97316",
      emissive: true,
    });
    const breezeSign = buildSign3D({
      width: 4.4,
      height: 1.4,
      lines: ["BUKAN BADAI TOPAN!", "CUMA ANGIN 60 KM/JAM"],
      bg: "#0F172A",
      fg: "#7DD3FC",
      border: "#0EA5E9",
      emissive: true,
    });
    const blameSign = buildSign3D({
      width: 2.05,
      height: 0.72,
      lines: ["KORUPSI SEMEN?!", "ATAS NAMA RESONANSI"],
      bg: "#1F1224",
      fg: "#FB7185",
      border: "#F43F5E",
      emissive: true,
    });
    const karmanSign = buildSign3D({
      width: 1.9,
      height: 0.68,
      lines: ["PELAT TERLALU TIPIS!", "BELAH ANGIN = PUSARAN KARMAN"],
      bg: "#0F172A",
      fg: "#38BDF8",
      border: "#0284C7",
      emissive: true,
    });
    const flutterSign = buildSign3D({
      width: 1.95,
      height: 0.7,
      lines: ["FLUTTER AEROELASTIS!", "PUNTIRAN MENGUNCI NADA ALAMI"],
      bg: "#1F1224",
      fg: "#FDE047",
      border: "#F43F5E",
      emissive: true,
    });
    const collapseSign = buildSign3D({
      width: 4.8,
      height: 1.5,
      lines: ["KABEL BAJA PUTUS!", "BETON PULUHAN MILIAR RUNTUH"],
      bg: "#1F1224",
      fg: "#FB7185",
      border: "#EF4444",
      emissive: true,
    });
    const fixSign = buildSign3D({
      width: 4.8,
      height: 1.45,
      lines: ["TAMBAH CELAH ANGIN DI DEK:", "LANGSUNG KEBAL BADAI!"],
      bg: "#052E16",
      fg: "#4ADE80",
      border: "#22C55E",
      emissive: true,
    });
    const verdictSign = buildSign3D({
      width: 4.8,
      height: 1.5,
      lines: ["DESAIN BARU STABIL!", "SALAH ARSITEK ATAU ALAM?"],
      bg: "#0F172A",
      fg: "#FACC15",
      border: "#F59E0B",
      emissive: true,
    });

    return {
      pierStage,
      labPed,
      voidPed,
      hookSign,
      jogetSign,
      breezeSign,
      blameSign,
      karmanSign,
      flutterSign,
      collapseSign,
      fixSign,
      verdictSign,
    };
  }, []);

  const { light, config } = useMemo(
    () => applySceneMood(scene, gl, mood, worldBundle?.lamps ?? []),
    [scene, gl, mood, worldBundle]
  );

  useLayoutEffect(() => {
    if (worldBundle) scene.add(worldBundle.group);
    if (seaObj) scene.add(seaObj.holder);
    return () => {
      if (worldBundle) scene.remove(worldBundle.group);
      if (seaObj) scene.remove(seaObj.holder);
    };
  }, [scene, worldBundle, seaObj]);

  const lf = Math.max(0, globalF - shot.f0);
  const dur = Math.max(1, shot.f1 - shot.f0);
  const cf = shot.cam(lf, dur, globalF);
  cam.position.set(...cf.pos);
  cam.lookAt(...cf.target);
  cam.fov = cf.fov;
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.near = 0.08;
  cam.far = 520;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  light.fit(cam, 26, 6);

  if (seaObj) {
    const sunDir = new THREE.Vector3(...config.keyDir).normalize();
    const isDay = mood === "rooftop_day";
    const isGold = mood === "golden_hour";
    seaObj.sea.update(globalF / FPS, cam, {
      sun: sunDir,
      sunCol: config.keyColor,
      near: isDay ? "#0E6490" : isGold ? "#124E78" : "#0F2B46",
      far: isDay ? "#1D4E89" : isGold ? "#1D3B6E" : "#0A1B33",
      crest: isDay ? "#38BDF8" : isGold ? "#2E86AB" : "#22658A",
      sky: config.skyTop,
      horizon: config.horizon,
      foam: isGold ? "#FFF4E0" : "#E2E8F0",
      fog: config.bg,
      fogD: [45, 220],
      stroke: 0.9,
      sunGlint: isGold ? 1.15 : 0.85,
      warm: isGold ? 0.9 : mood === "industrial_dusk" || mood === "rooftop_sunset" ? 0.55 : 0,
    });
  }

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();

    if (bayMode) {
      stageGroup.add(prebuilt.pierStage);

      let bridgeMode: "calm" | "ripple" | "flutter" | "snap" | "collapse" | "vented_fixed" = "calm";
      let twistAmp = 0.02;
      let heaveAmp = 0.02;
      let collapseFrac = 0;
      let flyingCoffee = false;

      if (shot.id === "s01_hook_miliar") {
        const startWave = ramp(globalF, 35, F_AMBRUK);
        bridgeMode = globalF >= 40 ? "ripple" : "calm";
        twistAmp = 0.03 + 0.34 * startWave;
        heaveAmp = 0.03 + 0.28 * startWave;
      } else if (shot.id === "s02_joget_gag") {
        bridgeMode = "flutter";
        twistAmp = 0.44;
        heaveAmp = 0.34;
        flyingCoffee = true;
      } else if (shot.id === "s03_angin_biasa") {
        bridgeMode = "ripple";
        twistAmp = 0.26;
        heaveAmp = 0.22;
      } else if (shot.id === "s07_collapse_ocean") {
        if (globalF >= F_RETAK - 6) {
          bridgeMode = "collapse";
          collapseFrac = ramp(globalF, F_RETAK - 6, F_ANEHNYA - 6);
        } else {
          bridgeMode = "snap";
          collapseFrac = ramp(globalF, F_PUTUS - 6, F_RETAK - 6) * 0.45;
        }
        twistAmp = 0.68;
        heaveAmp = 0.45;
      } else {
        bridgeMode = "vented_fixed";
      }

      const bridge = buildAeroBridge3D({
        mode: bridgeMode,
        twistAmpRad: twistAmp,
        heaveAmp,
        collapseFrac,
        flyingCoffee,
        timeF: globalF,
      });
      bridge.position.set(0.0, -0.15, -10.8);
      stageGroup.add(bridge);

      const gusts = buildWindGusts3D(globalF, shot.id === "s03_angin_biasa" ? 0.75 : 1.0);
      gusts.position.set(0.0, PIER_Y + 0.15, -9.8);
      stageGroup.add(gusts);

      if (shot.id === "s01_hook_miliar") {
        prebuilt.hookSign.position.set(0.0, 6.2 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.hookSign);
      } else if (shot.id === "s02_joget_gag") {
        prebuilt.jogetSign.position.set(0.0, 6.1 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.jogetSign);
      } else if (shot.id === "s03_angin_biasa") {
        prebuilt.breezeSign.position.set(0.0, 6.2 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.breezeSign);
      } else if (shot.id === "s07_collapse_ocean") {
        prebuilt.collapseSign.position.set(0.0, 6.2 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.collapseSign);
      } else if (shot.id === "s08_celah_fix") {
        prebuilt.fixSign.position.set(0.0, 6.2 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.fixSign);
      } else if (shot.id === "s09_verdict_punchline") {
        prebuilt.verdictSign.position.set(0.0, 6.0 + PIER_Y, -10.8);
        stageGroup.add(prebuilt.verdictSign);
      }
    }

    if (shot.id === "s04_blame_korupsi") {
      prebuilt.labPed.position.set(0.0, 0.0, -0.35);
      stageGroup.add(prebuilt.labPed);

      const miniBridge = buildAeroBridge3D({
        mode: "flutter",
        twistAmpRad: 0.45,
        heaveAmp: 0.25,
        timeF: globalF,
        scale: 0.052,
      });
      miniBridge.position.set(0.0, 0.66, -0.35);
      stageGroup.add(miniBridge);

      prebuilt.blameSign.position.set(0.0, 2.08, -1.05);
      stageGroup.add(prebuilt.blameSign);
    }

    if (shot.id === "s05_thin_deck_vortex" || shot.id === "s06_flutter_lock") {
      prebuilt.voidPed.position.set(0.25, 0.0, -0.35);
      stageGroup.add(prebuilt.voidPed);

      const mattePad = new THREE.Mesh(
        bevelBoxClip(0.92, 0.04, 0.68, 0.01),
        new THREE.MeshStandardMaterial({ color: "#0F172A", roughness: 0.95, metalness: 0.0, envMapIntensity: 0.05 })
      );
      mattePad.position.set(0.25, 0.53, -0.35);
      stageGroup.add(mattePad);

      const isFlut = shot.id === "s06_flutter_lock";
      const cutaway = buildWindTunnelCutaway3D({
        mode: isFlut ? "flutter" : "vortex",
        timeF: globalF,
        scale: 0.7,
      });
      cutaway.position.set(0.25, 0.55, -0.35);
      stageGroup.add(cutaway);

      if (isFlut) {
        prebuilt.flutterSign.position.set(0.0, 2.15, -1.05);
        stageGroup.add(prebuilt.flutterSign);
      } else {
        prebuilt.karmanSign.position.set(0.0, 2.15, -1.05);
        stageGroup.add(prebuilt.karmanSign);
      }
    }

    scene.add(stageGroup);

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: config.keyDir,
      ...config.character,
    };

    const builtChars: THREE.Group[] = [];
    for (const act of actorsForShot(shot.id, globalF)) {
      const ch = buildCharacter(act.pose, ACTOR_STYLES[act.key], env);
      if (skeleton) addSkeletonOverlay(ch);
      chars.add(ch);
      builtChars.push(ch);
    }
    scene.add(chars);
    invalidate();

    return () => {
      scene.remove(chars);
      for (const ch of builtChars) disposeCharacter(ch);
      scene.remove(stageGroup);
      const keep = new Set<THREE.Object3D>(Object.values(prebuilt));
      for (const child of stageGroup.children) {
        if (!keep.has(child)) {
          disposeNonShared(child);
        }
      }
    };
  });

  return null;
};

const ComicVfxLayer: React.FC<{ shotId: string; F: number }> = ({ shotId, F }) => {
  if (shotId === "s01_hook_miliar") {
    const df = F - F_AMBRUK;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={50} y={42} progress={df / 24} maxSize={240} color="#FACC15" />
          <ComicCallout x={52} y={24} text="OLENG?!" progress={df / 24} color="#FACC15" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s02_joget_gag") {
    const df = F - F_TERBANG;
    if (df >= 0 && df < 22) {
      return (
        <>
          <SpeedLines opacity={0.18} seed={2} />
          <ComicCallout x={62} y={26} text="TERBANG!" progress={df / 22} color="#38BDF8" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s03_angin_biasa") {
    const df = F - F_TOPAN;
    if (df >= 0 && df < 22) {
      return <ComicCallout x={50} y={24} text="60 KM/JAM?!" progress={df / 22} color="#7DD3FC" />;
    }
    return null;
  }
  if (shotId === "s04_blame_korupsi") {
    const df = F - F_KORUPSI;
    if (df >= 0 && df < 22) {
      return <ComicCallout x={42} y={24} text="KORUPSI?!" progress={df / 22} color="#FB7185" />;
    }
    const rf = F - F_RESONANSI;
    if (rf >= 0 && rf < 20) {
      return <StarGlint x={52} y={44} size={66} pulse={Math.sin((rf / 20) * Math.PI)} color="#38BDF8" />;
    }
    return null;
  }
  if (shotId === "s05_thin_deck_vortex") {
    const df = F - F_PUSARAN;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={50} y={48} progress={df / 24} maxSize={230} color="#38BDF8" />
          <ComicCallout x={54} y={24} text="PUSARAN!" progress={df / 24} color="#38BDF8" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s06_flutter_lock") {
    const df = F - F_FLUTTER;
    if (df >= 0 && df < 24) {
      return (
        <>
          <SpeedLines opacity={0.18} seed={6} />
          <ImpactBurst x={50} y={48} progress={df / 24} size={220} color="#FDE047" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s07_collapse_ocean") {
    if (F >= F_BRUTAL && F < F_PUTUS) {
      return <SpeedLines opacity={0.2} seed={7} />;
    }
    const pf = F - F_PUTUS;
    if (pf >= 0 && pf < 22) {
      return (
        <>
          <ImpactBurst x={50} y={40} progress={pf / 22} size={240} color="#FB7185" />
          <ComicCallout x={50} y={24} text="PUTUS!" progress={pf / 22} color="#FB7185" />
        </>
      );
    }
    const rf = F - F_RETAK;
    if (rf >= 0 && rf < 24) {
      return (
        <>
          <CrackWeb x={50} y={45} progress={rf / 24} size={220} color="#FDE047" />
          <ShockRing x={50} y={50} progress={(F - F_LAUT) > 0 ? (F - F_LAUT) / 16 : 0} maxSize={280} color="#E0F2FE" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s08_celah_fix") {
    const df = F - F_KEBAL;
    if (df >= 0 && df < 22) {
      return (
        <>
          <StarGlint x={52} y={40} size={72} pulse={Math.sin((df / 22) * Math.PI)} color="#4ADE80" />
          <ComicCallout x={52} y={24} text="STABIL!" progress={df / 22} color="#4ADE80" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s09_verdict_punchline") {
    const df = F - F_SALAH;
    if (df >= 0 && df < 35) {
      return <ComicCallout x={50} y={36} text="SIAPA YANG SALAH?!" progress={df / 35} color="#FACC15" />;
    }
    return null;
  }
  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({
  captions = true,
  skeleton,
}) => {
  const globalF = useCurrentFrame();
  const assetManifest = useMemo(
    () => getWorldAssetManifest(["core", "scifi", "interior_scifi", "hdris_day", "hdris_scifi"], []),
    []
  );
  const assetsReady = useGameAssets(assetManifest);
  const activeShot = SHOTS.find((s) => globalF >= s.f0 && globalF < s.f1) ?? SHOTS[SHOTS.length - 1];

  if (!assetsReady) {
    return <AbsoluteFill style={{ backgroundColor: "#0e152b" }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e152b" }}>
      <ShotCrossDissolve
        shots={SHOTS}
        renderShot={(shot, gf) => (
          <ThreeCanvas
            width={WIDTH}
            height={HEIGHT}
            shadows
            gl={{
              antialias: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
            }}
            camera={{ fov: 74, near: 0.08, far: 520 }}
          >
            <Stage3D shot={shot} globalF={gf} skeleton={skeleton ?? skeletonDebugDefault()} />
            <StudioEnvironment mood={moodForShot(shot)} />
            <StudioPostFX
              aoIntensity={0.62}
              aoRadius={0.45}
              aoSamples={12}
              bloom={shot.scene === "lab_debate"}
              bloomStrength={0.22}
              bloomThreshold={1.32}
            />
          </ThreeCanvas>
        )}
      />
      <ComicVfxLayer shotId={activeShot.id} F={globalF} />
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} />}
    </AbsoluteFill>
  );
};
