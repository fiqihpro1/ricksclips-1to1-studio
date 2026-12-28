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
import { ComicCallout, ImpactBurst, ShockRing, SpeedLines, StarGlint } from "../../kit/vfx";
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
import { BARISTA, EMAK, SCIENTIST, WARGA } from "./cast";
import {
  D_SCALE,
  FPS,
  FRAMES,
  F_BIANG,
  F_DERAS,
  F_GLUK,
  F_HADEEH,
  F_KARENA,
  F_KOLAM,
  F_LORONG,
  F_MAKIN,
  F_NGEPEL,
  F_NYEMBUR,
  F_NYIPRAT,
  F_PUSARAN2,
  F_REBUTAN,
  F_TABRAKAN,
  F_TEKANAN,
  F_TORNADO,
  F_TRIKNYA,
  F_WAKTU,
  F_WIH,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type SceneKey,
} from "./layout";
import {
  buildMopAndBucket3D,
  buildPitcherAndPuddle3D,
  buildPressureArrows3D,
  buildWaterGallon3D,
} from "./props";

export const EPISODE_META = {
  title: "Cara Tuang Galon Cepat Tanpa Gluk! (@RicksClips3000 v6 ID)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const ACTOR_STYLES: Record<CastKey, Style3> = {
  warga: WARGA.style,
  emak: EMAK.style,
  scientist: SCIENTIST.style,
  barista: BARISTA.style,
};

function moodForShot(shot: ShotSpec<SceneKey>): SceneMood {
  if (shot.scene === "lab_interior") return "scifi_hangar";
  if (shot.scene === "void_dark") return "dramatic_dark";
  if (shot.scene === "void_bright") return "studio_clean";
  if (shot.scene === "cafe_bright") return "rooftop_day";
  return "cafe_cozy";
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

const Stage3D: React.FC<{ shot: ShotSpec<SceneKey>; globalF: number; skeleton: boolean }> = ({ shot, globalF, skeleton }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = moodForShot(shot);

  const worldBundle = useMemo(() => {
    if (shot.scene === "lab_interior") {
      return buildWorld("interiors_hub", { interior: "scifi_command_lab" });
    }
    if (shot.scene === "void_dark" || shot.scene === "void_bright") {
      return buildWorld("interiors_hub", { interior: "studio_void" });
    }
    return buildWorld("interiors_hub", { interior: "cafe_interior" });
  }, [shot.scene]);

  const prebuilt = useMemo(() => {
    const cafePed = buildBeveledPedestal(0.72, 0.72, 0.72, "#F97316");
    const labPed = buildBeveledPedestal(0.9, 0.82, 0.9, "#38BDF8");
    const voidPed = buildBeveledPedestal(1.2, 0.65, 0.9, "#38BDF8");
    const mopProp = buildMopAndBucket3D();

    const glugSign = buildSign3D({
      width: 1.9,
      height: 0.72,
      lines: ["GALON KESEDAK!", "GLUK-GLUK-GLUK!"],
      bg: "#0F172A",
      fg: "#38BDF8",
      border: "#0284C7",
      emissive: true,
    });
    const floodSign = buildSign3D({
      width: 2.1,
      height: 0.76,
      lines: ["CUMA ISI TEKO:", "DAPUR JADI KOLAM!"],
      bg: "#0F172A",
      fg: "#38BDF8",
      border: "#0EA5E9",
      emissive: true,
    });
    const shakeBoard = buildSign3D({
      width: 2.15,
      height: 0.76,
      lines: ["DIGOYANG BRUTAL:", "TETAP LELET & NYEMBUR!"],
      bg: "#1F1224",
      fg: "#FB7185",
      border: "#F43F5E",
      emissive: true,
    });
    const battleSign = buildSign3D({
      width: 2.25,
      height: 0.78,
      lines: ["AIR vs UDARA", "REBUTAN PINTU SEMPIT!"],
      bg: "#0F172A",
      fg: "#FBBF24",
      border: "#F59E0B",
      emissive: true,
    });
    const clashSign = buildSign3D({
      width: 1.85,
      height: 0.72,
      lines: ["TABRAKAN UDARA!", "= CIPRATAN BRUTAL"],
      bg: "#1F1224",
      fg: "#FB7185",
      border: "#F43F5E",
      emissive: true,
    });
    const vortexSign = buildSign3D({
      width: 2.2,
      height: 0.78,
      lines: ["TRIK 2 DETIK!", "PUTAR MELINGKAR 1X"],
      bg: "#0F172A",
      fg: "#38BDF8",
      border: "#22D3EE",
      emissive: true,
    });
    const speedBoard = buildSign3D({
      width: 2.25,
      height: 0.78,
      lines: ["GLUK: 16 DTK  vs  VORTEX: 7 DTK", "MELUNCUR 2X LEBIH CEPAT!"],
      bg: "#0F172A",
      fg: "#22D3EE",
      border: "#06B6D4",
      emissive: true,
    });
    const endSign = buildSign3D({
      width: 2.15,
      height: 0.76,
      lines: ["MULUS TANPA NYIPRAT!", "(ASAL TEKONYA PAS DI BAWAH!)"],
      bg: "#052E16",
      fg: "#4ADE80",
      border: "#22C55E",
      emissive: true,
    });

    return {
      cafePed,
      labPed,
      voidPed,
      mopProp,
      glugSign,
      floodSign,
      shakeBoard,
      battleSign,
      clashSign,
      vortexSign,
      speedBoard,
      endSign,
    };
  }, []);

  const { light, config } = useMemo(
    () => applySceneMood(scene, gl, mood, worldBundle.lamps),
    [scene, gl, mood, worldBundle.lamps]
  );

  useLayoutEffect(() => {
    scene.add(worldBundle.group);
    return () => {
      scene.remove(worldBundle.group);
    };
  }, [scene, worldBundle.group]);

  const lf = Math.max(0, globalF - shot.f0);
  const dur = Math.max(1, shot.f1 - shot.f0);
  const cf = shot.cam(lf, dur, globalF);
  cam.position.set(...cf.pos);
  cam.lookAt(...cf.target);
  cam.fov = cf.fov;
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.near = 0.08;
  cam.far = 420;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  light.fit(cam, 22, 6);

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();

    if (shot.id === "s01_hook_glug" || shot.id === "s02_flood_gag" || shot.id === "s03_shake_spray") {
      prebuilt.cafePed.position.set(0.0, 0.0, 0.45);
      prebuilt.mopProp.position.set(0.88, 0.0, 1.05);
      prebuilt.mopProp.rotation.y = -0.55;
      stageGroup.add(prebuilt.cafePed, prebuilt.mopProp);

      const shakeTilt = shot.id === "s03_shake_spray" ? Math.sin(globalF * 0.9) * 0.28 : Math.sin(globalF * 0.4) * 0.1;
      const gallon = buildWaterGallon3D({
        mode: "glug",
        inverted: true,
        fillFrac: 0.72,
        timeF: globalF,
        scale: 0.86,
      });
      gallon.position.set(0.0, 1.18, 0.45);
      gallon.rotation.z = shakeTilt;
      stageGroup.add(gallon);

      const puddleFrac =
        shot.id === "s01_hook_glug" ? 0.55 : shot.id === "s02_flood_gag" ? 0.95 : 1.15;
      const pitcher = buildPitcherAndPuddle3D({
        mode: "glug",
        fillFrac: 0.25 + 0.1 * ramp(globalF, 0, F_BIANG),
        puddleSize: puddleFrac,
        timeF: globalF,
      });
      pitcher.position.set(0.0, 0.72, 0.45);
      stageGroup.add(pitcher);

      if (shot.id === "s01_hook_glug") {
        prebuilt.glugSign.position.set(0.0, 2.34, -1.2);
        stageGroup.add(prebuilt.glugSign);
      } else if (shot.id === "s02_flood_gag") {
        prebuilt.floodSign.position.set(0.0, 2.34, -1.2);
        stageGroup.add(prebuilt.floodSign);
      } else {
        prebuilt.shakeBoard.position.set(0.0, 2.34, -1.2);
        stageGroup.add(prebuilt.shakeBoard);
      }
    }

    if (shot.id === "s04_lab_blame") {
      prebuilt.labPed.position.set(0.0, 0.0, 0.25);
      stageGroup.add(prebuilt.labPed);

      const gallon = buildWaterGallon3D({
        mode: "glug",
        inverted: true,
        fillFrac: 0.76,
        timeF: globalF,
        scale: 1.05,
      });
      gallon.position.set(0.0, 0.86, 0.25);
      stageGroup.add(gallon);

      const arrows = buildPressureArrows3D("choked", globalF);
      arrows.position.set(0.0, 0.96, 0.62);
      stageGroup.add(arrows);

      prebuilt.battleSign.position.set(0.0, 2.12, -0.55);
      stageGroup.add(prebuilt.battleSign);
    }

    if (shot.id === "s05_pressure_void" || shot.id === "s06_choked_collision") {
      prebuilt.voidPed.position.set(0.0, 0.0, 0.0);
      stageGroup.add(prebuilt.voidPed);

      const gallon = buildWaterGallon3D({
        mode: "glug",
        inverted: true,
        fillFrac: shot.id === "s05_pressure_void" ? 0.74 - 0.14 * ramp(globalF, F_WAKTU, F_KARENA) : 0.68,
        timeF: globalF,
        scale: 1.25,
      });
      gallon.position.set(0.0, 0.72, 0.0);
      stageGroup.add(gallon);

      const arrows = buildPressureArrows3D("choked", globalF);
      arrows.position.set(0.0, 0.76, 0.42);
      stageGroup.add(arrows);

      if (shot.id === "s06_choked_collision") {
        prebuilt.clashSign.position.set(0.0, 2.12, -1.05);
        stageGroup.add(prebuilt.clashSign);
      } else {
        prebuilt.battleSign.position.set(0.0, 1.98, -0.95);
        stageGroup.add(prebuilt.battleSign);
      }
    }

    if (shot.id === "s07_vortex_spin") {
      prebuilt.voidPed.position.set(0.0, 0.0, 0.0);
      stageGroup.add(prebuilt.voidPed);

      const swirl = (globalF - F_TRIKNYA) * 0.45;
      const gallon = buildWaterGallon3D({
        mode: "vortex",
        inverted: true,
        swirlAngle: swirl,
        fillFrac: 0.78,
        timeF: globalF,
        scale: 1.25,
      });
      gallon.position.set(0.0, 0.74, 0.0);
      gallon.rotation.y = swirl * 0.35;
      stageGroup.add(gallon);

      const arrows = buildPressureArrows3D("vortex", globalF);
      arrows.position.set(0.0, 0.82, 0.44);
      stageGroup.add(arrows);

      prebuilt.vortexSign.position.set(0.0, 2.02, -0.95);
      stageGroup.add(prebuilt.vortexSign);
    }

    if (shot.id === "s08_air_tunnel") {
      prebuilt.voidPed.position.set(0.0, 0.0, 0.0);
      stageGroup.add(prebuilt.voidPed);

      const glugG = buildWaterGallon3D({
        mode: "glug",
        inverted: true,
        fillFrac: 0.72,
        timeF: globalF,
        scale: 0.92,
      });
      glugG.position.set(-0.38, 0.72, 0.0);

      const vortexG = buildWaterGallon3D({
        mode: "vortex",
        inverted: true,
        swirlAngle: (globalF - F_TRIKNYA) * 0.5,
        fillFrac: 0.65,
        timeF: globalF,
        scale: 0.92,
      });
      vortexG.position.set(0.38, 0.72, 0.0);

      const arrows = buildPressureArrows3D("vortex", globalF);
      arrows.position.set(0.38, 0.76, 0.36);

      prebuilt.speedBoard.position.set(0.0, 2.02, -0.95);
      stageGroup.add(glugG, vortexG, arrows, prebuilt.speedBoard);
    }

    if (shot.id === "s09_fast_pour_punchline") {
      prebuilt.cafePed.position.set(0.0, 0.0, 0.45);
      prebuilt.mopProp.position.set(0.88, 0.0, 1.05);
      prebuilt.mopProp.rotation.y = -0.55;
      stageGroup.add(prebuilt.cafePed, prebuilt.mopProp);

      const twistShift = ramp(globalF, F_NGEPEL - 12, F_NGEPEL + 4) * 0.24;
      const pitcher = buildPitcherAndPuddle3D({
        mode: "vortex",
        fillFrac: 0.35 + 0.55 * ramp(globalF, F_WIH, F_NGEPEL),
        puddleSize: 0.25,
        timeF: globalF,
      });
      pitcher.position.set(twistShift, 0.72, 0.45);

      const gallon = buildWaterGallon3D({
        mode: "vortex",
        inverted: true,
        swirlAngle: (globalF - F_TRIKNYA) * 0.55,
        fillFrac: 0.45,
        timeF: globalF,
        scale: 0.86,
      });
      gallon.position.set(0.0, 1.24, 0.45);

      prebuilt.endSign.position.set(0.0, 2.34, -1.2);
      stageGroup.add(pitcher, gallon, prebuilt.endSign);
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
  if (shotId === "s01_hook_glug") {
    const df = F - F_GLUK;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={50} y={48} progress={df / 24} maxSize={250} color="#38BDF8" />
          <ComicCallout x={54} y={24} text="GLUK!" progress={df / 24} color="#38BDF8" />
        </>
      );
    }
    if (F >= F_NYIPRAT && F < F_NYIPRAT + 20) {
      return <ImpactBurst x={50} y={54} progress={(F - F_NYIPRAT) / 20} size={180} color="#7DD3FC" />;
    }
    return null;
  }
  if (shotId === "s02_flood_gag") {
    const df = F - F_KOLAM;
    if (df >= 0 && df < 24) {
      return <ComicCallout x={32} y={24} text="BANJIR!" progress={df / 24} color="#38BDF8" />;
    }
    return null;
  }
  if (shotId === "s03_shake_spray") {
    const df = F - F_NYEMBUR;
    if (df >= 0 && df < 24) {
      return (
        <>
          <SpeedLines opacity={0.18} seed={3} />
          <ImpactBurst x={46} y={44} progress={df / 24} size={220} color="#38BDF8" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s04_lab_blame") {
    const df = F - F_REBUTAN;
    if (df >= 0 && df < 22) {
      return <StarGlint x={52} y={45} size={62} pulse={Math.sin((df / 22) * Math.PI)} color="#FBBF24" />;
    }
    return null;
  }
  if (shotId === "s05_pressure_void") {
    const df = F - F_TEKANAN;
    if (df >= 0 && df < 20) {
      return <ShockRing x={50} y={46} progress={df / 20} maxSize={210} color="#38BDF8" />;
    }
    return null;
  }
  if (shotId === "s06_choked_collision") {
    const df = F - F_TABRAKAN;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ImpactBurst x={50} y={50} progress={df / 24} size={220} color="#FB7185" />
          <ComicCallout x={62} y={24} text="TABRAK!" progress={df / 24} color="#FB7185" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s07_vortex_spin") {
    const df = F - F_TORNADO;
    if (df >= 0 && df < 24) {
      return (
        <>
          <SpeedLines opacity={0.16} seed={7} />
          <StarGlint x={50} y={46} size={68} pulse={Math.sin((df / 24) * Math.PI)} color="#22D3EE" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s08_air_tunnel") {
    const df = F - F_DERAS;
    if (df >= 0 && df < 24) {
      return <ComicCallout x={55} y={24} text="2X CEPAT!" progress={df / 24} color="#22D3EE" />;
    }
    return null;
  }
  if (shotId === "s09_fast_pour_punchline") {
    const df = F - F_NGEPEL;
    if (df >= 0 && df < 24) {
      return <ComicCallout x={52} y={24} text="LOH?!" progress={df / 24} color="#FDE047" />;
    }
    return null;
  }
  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true, skeleton }) => {
  const globalF = useCurrentFrame();
  const assetManifest = useMemo(
    () => getWorldAssetManifest(["core", "cafe", "interior_scifi", "hdris_day", "hdris_scifi", "hdris_interior"], []),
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
            camera={{ fov: 76, near: 0.08, far: 420 }}
          >
            <Stage3D shot={shot} globalF={gf} skeleton={skeleton ?? skeletonDebugDefault()} />
            <StudioEnvironment mood={moodForShot(shot)} />
            <StudioPostFX
              aoIntensity={0.68}
              aoRadius={0.45}
              aoSamples={12}
              bloom={shot.scene === "lab_interior" || shot.scene === "void_dark"}
              bloomStrength={0.26}
              bloomThreshold={1.16}
            />
          </ThreeCanvas>
        )}
      />
      <ComicVfxLayer shotId={activeShot.id} F={globalF} />
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} />}
    </AbsoluteFill>
  );
};
