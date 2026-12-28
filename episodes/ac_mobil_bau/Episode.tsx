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
import { getWorldAssetManifest, pickRiggedClip, spawnRiggedActor } from "../../kit/assets";
import {
  applySceneMood,
  buildMessageTrailer3D,
  buildSign3D,
  buildStylizedCar,
  StudioEnvironment,
  StudioPostFX,
  useGameAssets,
  type SceneMood,
} from "../../kit/sets";
import { buildWorld } from "../../kit/world";
import { buildBeveledPedestal } from "../../kit/world/clutter";
import { actorsForShot, type CastKey } from "./acting";
import { BARISTA, BYSTANDER, DRIVER, FRIEND, MECHANIC, SCIENTIST } from "./cast";
import {
  D_SCALE,
  FPS,
  FRAMES,
  F_BESOK,
  F_DISERANG,
  F_GELAS,
  F_HASILNYA,
  F_HOEEEK,
  F_JAMUR,
  F_KIPASNYA,
  F_KOLONG,
  F_MASALAHNYA,
  F_PADAHAL,
  F_PANIK,
  F_SOLUSINYA,
  F_TAPI,
  F_WAKTU,
  HEIGHT,
  HERO_CAR_POS,
  SHOTS,
  WIDTH,
  WORDS,
  type SceneKey,
} from "./layout";
import {
  buildAirFreshenerCluster,
  buildEvaporatorCutaway,
  buildIcedTeaGlass,
  buildStinkCloud,
  buildStinkSockProp,
} from "./props";

export const EPISODE_META = {
  title: "Kenapa AC Mobil Bau Pas Baru Nyala? (@RicksClips3000 v6 ID)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const ACTOR_STYLES: Record<CastKey, Style3> = {
  driver: DRIVER.style,
  mechanic: MECHANIC.style,
  scientist: SCIENTIST.style,
  friend: FRIEND.style,
  bystander: BYSTANDER.style,
  barista: BARISTA.style,
};

function moodForShot(shot: ShotSpec<SceneKey>): SceneMood {
  if (shot.scene === "neo_metro_golden") return "golden_hour";
  if (shot.scene === "lab_interior") return "scifi_hangar";
  if (shot.scene === "dark_trap") return "garage_moody";
  if (shot.scene === "cutaway_void") return "dramatic_dark";
  if (shot.id === "s09_mechanic_trick") return "rooftop_day";
  return "modern_city";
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
    if (shot.scene === "cutaway_void" || shot.scene === "dark_trap") {
      return buildWorld("interiors_hub", { interior: "studio_void" });
    }
    return buildWorld("neo_metro", { night: false, districts: ["roads", "downtown"] });
  }, [shot.scene]);

  const prebuiltSigns = useMemo(() => {
    const parfumBoard = buildMessageTrailer3D({
      width: 2.35,
      height: 1.32,
      title: "PARFUM MOBIL",
      value: "99X!",
      valueColor: "#F472B6",
    });
    const vanilaBoard = buildMessageTrailer3D({
      width: 2.35,
      height: 1.32,
      title: "HASILNYA:\nBAU KAOS KAKI",
      value: "VANILA",
      valueColor: "#A3E635",
    });
    const evapSign = buildSign3D({
      width: 1.75,
      height: 0.72,
      lines: ["EVAPORATOR", "DI BALIK DASBOR"],
      bg: "#0F172A",
      fg: "#38BDF8",
      border: "#38BDF8",
      emissive: true,
    });
    const trapSign = buildSign3D({
      width: 2.1,
      height: 0.78,
      lines: ["KOTAK GELAP", "+ AIR TERJEBAK!"],
      bg: "#111827",
      fg: "#FBBF24",
      border: "#F59E0B",
      emissive: true,
    });
    const hotelSign = buildSign3D({
      width: 2.3,
      height: 0.85,
      lines: ["HOTEL BINTANG 5", "JAMUR & BAKTERI"],
      bg: "#142614",
      fg: "#A3E635",
      border: "#84CC16",
      emissive: true,
    });
    const trickBoard = buildMessageTrailer3D({
      width: 2.45,
      height: 1.4,
      title: "TRIK AMPUH:\n1. AC OFF",
      value: "KIPAS ON",
      valueColor: "#38BDF8",
    });
    const labPed = buildBeveledPedestal(1.3, 0.85, 0.78, "#38BDF8");
    const voidPed = buildBeveledPedestal(2.1, 0.45, 1.0, "#38BDF8");
    const teaPed = buildBeveledPedestal(0.75, 0.45, 0.75, "#F59E0B");
    return {
      parfumBoard,
      vanilaBoard,
      evapSign,
      trapSign,
      hotelSign,
      trickBoard,
      labPed,
      voidPed,
      teaPed,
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
  const isInterior = shot.scene === "lab_interior" || shot.scene === "cutaway_void" || shot.scene === "dark_trap";
  light.fit(cam, isInterior ? 22 : 70, isInterior ? 6 : 24);

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();
    const [carX, carY, carZ] = HERO_CAR_POS;

    if (
      shot.id === "s01_hook_blast" ||
      shot.id === "s02_driver_gag" ||
      shot.id === "s03_parfum_overkill" ||
      shot.id === "s08_morning_stink" ||
      shot.id === "s09_mechanic_trick" ||
      shot.id === "s10_sock_twist"
    ) {
      const car = buildStylizedCar({
        color: "#2563EB",
        trimColor: "#F8FAFC",
        convertible: true,
        headlights: shot.id === "s08_morning_stink",
      });
      car.position.set(carX, carY, carZ);
      stageGroup.add(car);
    }

    if (shot.id === "s01_hook_blast") {
      if (globalF >= F_DISERANG - 2) {
        const phase = (globalF - F_DISERANG) / 28;
        stageGroup.add(
          buildStinkCloud([carX - 0.32, 1.02, carZ + 0.42], phase, {
            color: "#84CC16",
            secondaryColor: "#D9F99D",
            count: 9,
            spread: 0.72,
            scale: 0.78,
            seed: 12,
          })
        );
      }
    } else if (shot.id === "s02_driver_gag") {
      const phase = (globalF - F_HOEEEK) / 26;
      stageGroup.add(
        buildStinkCloud([carX - 0.34, 1.06, carZ + 0.34], phase, {
          color: "#84CC16",
          secondaryColor: "#BEF264",
          count: 10,
          spread: 0.85,
          scale: 0.88,
          seed: 22,
        })
      );
    } else if (shot.id === "s03_parfum_overkill") {
      const fres = buildAirFreshenerCluster(6, globalF * 0.14);
      fres.position.set(carX, 1.24, carZ + 0.65);
      stageGroup.add(fres);

      const board = globalF >= F_HASILNYA ? prebuiltSigns.vanilaBoard : prebuiltSigns.parfumBoard;
      board.position.set(9.8, 0.12, -32.6);
      board.rotation.y = -0.32;
      stageGroup.add(board);

      const phase = (globalF - F_PANIK) / 30;
      stageGroup.add(
        buildStinkCloud([carX - 0.15, 1.05, carZ + 0.4], phase, {
          color: globalF >= F_HASILNYA ? "#A3E635" : "#F472B6",
          secondaryColor: "#D9F99D",
          count: 9,
          spread: 1.05,
          scale: 0.95,
          seed: 33,
        })
      );
    } else if (shot.id === "s04_dash_lab_reveal") {
      prebuiltSigns.labPed.position.set(0, 0, 0.25);
      stageGroup.add(prebuiltSigns.labPed);

      const evap = buildEvaporatorCutaway({
        wet: 0.5,
        frost: 0.7,
        mold: 0,
        fanAngle: globalF * 0.35,
        timeF: globalF,
      });
      evap.scale.setScalar(0.62);
      evap.position.set(0, 0.85, 0.25);
      stageGroup.add(evap);

      prebuiltSigns.evapSign.position.set(0, 1.98, 0.05);
      stageGroup.add(prebuiltSigns.evapSign);

      const robotClip = pickRiggedClip("robot_expressive", "action");
      const robot = spawnRiggedActor("robot_expressive", {
        height: 1.68,
        pos: [1.85, 0, -0.35],
        rotY: -0.45,
        clipName: robotClip,
        timeSec: lf / FPS,
      });
      if (robot) stageGroup.add(robot);
    } else if (shot.id === "s05_evaporator_condense") {
      prebuiltSigns.voidPed.position.set(0.0, 0, 0);
      stageGroup.add(prebuiltSigns.voidPed);

      const wetLvl = ramp(globalF, F_WAKTU, F_WAKTU + 48);
      const evap = buildEvaporatorCutaway({
        wet: 0.25 + 0.75 * wetLvl,
        frost: 0.95,
        mold: 0,
        fanAngle: globalF * 0.42,
        timeF: globalF,
      });
      evap.position.set(0.0, 0.45, 0);
      stageGroup.add(evap);

      if (globalF >= F_GELAS - 6) {
        const pop = ramp(globalF, F_GELAS - 6, F_GELAS + 10);
        prebuiltSigns.teaPed.position.set(1.42, 0, 0.22);
        stageGroup.add(prebuiltSigns.teaPed);
        const glass = buildIcedTeaGlass(1.0, globalF);
        glass.scale.setScalar(0.85 * (0.4 + 0.6 * pop));
        glass.position.set(1.42, 0.45, 0.22);
        stageGroup.add(glass);
      }
    } else if (shot.id === "s06_dark_trap") {
      prebuiltSigns.voidPed.position.set(0.0, 0, 0);
      stageGroup.add(prebuiltSigns.voidPed);

      const evap = buildEvaporatorCutaway({
        wet: 1.0,
        frost: 0.15,
        mold: ramp(globalF, F_MASALAHNYA + 40, F_JAMUR) * 0.25,
        fanAngle: 0.25, // fan stopped!
        darkHousing: true,
        timeF: globalF,
      });
      evap.position.set(0.0, 0.45, 0);
      stageGroup.add(evap);

      prebuiltSigns.trapSign.position.set(0.0, 2.08, -0.1);
      stageGroup.add(prebuiltSigns.trapSign);
    } else if (shot.id === "s07_bacteria_hotel") {
      prebuiltSigns.voidPed.position.set(0.0, 0, 0);
      stageGroup.add(prebuiltSigns.voidPed);

      const moldGrow = 0.45 + 0.55 * ramp(globalF, F_JAMUR, F_JAMUR + 35);
      const evap = buildEvaporatorCutaway({
        wet: 1.0,
        frost: 0.0,
        mold: moldGrow,
        fanAngle: 0.25,
        darkHousing: true,
        timeF: globalF,
      });
      evap.position.set(0.0, 0.45, 0);
      stageGroup.add(evap);

      prebuiltSigns.hotelSign.position.set(0.0, 2.1, -0.1);
      stageGroup.add(prebuiltSigns.hotelSign);

      stageGroup.add(
        buildStinkCloud([0.2, 1.25, 0.28], (globalF - F_JAMUR) / 26, {
          color: "#84CC16",
          secondaryColor: "#BEF264",
          count: 8,
          spread: 0.95,
          scale: 0.85,
          seed: 77,
        })
      );
    } else if (shot.id === "s08_morning_stink") {
      if (globalF >= F_BESOK + 10) {
        const phase = (globalF - F_BESOK) / 22;
        stageGroup.add(
          buildStinkCloud([carX, 1.04, carZ + 0.4], phase, {
            color: "#84CC16",
            secondaryColor: "#D9F99D",
            count: 11,
            spread: 1.15,
            scale: 1.05,
            seed: 88,
          })
        );
      }
    } else if (shot.id === "s09_mechanic_trick") {
      prebuiltSigns.trickBoard.position.set(9.6, 0.12, -32.4);
      prebuiltSigns.trickBoard.rotation.y = -0.32;
      stageGroup.add(prebuiltSigns.trickBoard);

      if (globalF >= F_KIPASNYA - 8) {
        const phase = (globalF - F_KIPASNYA) / 24;
        stageGroup.add(
          buildStinkCloud([carX - 0.3, 1.04, carZ + 0.4], phase, {
            color: "#38BDF8",
            secondaryColor: "#E0F2FE",
            count: 8,
            spread: 0.85,
            scale: 0.72,
            seed: 99,
          })
        );
      }
    } else if (shot.id === "s10_sock_twist") {
      const sock = buildStinkSockProp();
      sock.position.set(carX + 1.12, 0.02, carZ + 0.18);
      sock.rotation.y = 0.65;
      sock.scale.setScalar(1.22);
      stageGroup.add(sock);

      if (globalF >= F_KOLONG - 6) {
        stageGroup.add(
          buildStinkCloud([carX + 1.05, 0.45, carZ + 0.3], (globalF - F_KOLONG) / 24, {
            color: "#A3E635",
            secondaryColor: "#ECFCCB",
            count: 6,
            spread: 0.55,
            scale: 0.58,
            seed: 101,
          })
        );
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
      for (const child of stageGroup.children) {
        const isPrebuilt =
          child === prebuiltSigns.parfumBoard ||
          child === prebuiltSigns.vanilaBoard ||
          child === prebuiltSigns.evapSign ||
          child === prebuiltSigns.trapSign ||
          child === prebuiltSigns.hotelSign ||
          child === prebuiltSigns.trickBoard ||
          child === prebuiltSigns.labPed ||
          child === prebuiltSigns.voidPed ||
          child === prebuiltSigns.teaPed;
        if (!isPrebuilt) {
          disposeNonShared(child);
        }
      }
    };
  });

  return null;
};

const ComicVfxLayer: React.FC<{ shotId: string; F: number }> = ({ shotId, F }) => {
  if (shotId === "s01_hook_blast") {
    const df = F - F_DISERANG;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={50} y={48} progress={df / 24} maxSize={260} color="#A3E635" />
          <ComicCallout x={52} y={24} text="!" progress={df / 24} color="#A3E635" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s02_driver_gag") {
    const p = Math.min(0.99, Math.max(0.01, (F - F_HOEEEK) / 36));
    return (
      <>
        <SpeedLines opacity={0.16} seed={5} />
        <ComicCallout x={62} y={22} text="HOEK!" progress={p} color="#A3E635" />
      </>
    );
  }
  if (shotId === "s03_parfum_overkill") {
    const df = F - F_HASILNYA;
    if (df >= 0 && df < 24) {
      return <ImpactBurst x={46} y={45} progress={df / 24} size={200} color="#D9F99D" />;
    }
    return null;
  }
  if (shotId === "s05_evaporator_condense") {
    const df = F - F_GELAS;
    if (df >= 0 && df < 22) {
      return <StarGlint x={68} y={50} size={62} pulse={Math.sin((df / 22) * Math.PI)} color="#7DD3FC" />;
    }
    return null;
  }
  if (shotId === "s07_bacteria_hotel") {
    const df = F - F_JAMUR;
    if (df >= 0 && df < 24) {
      return <ComicCallout x={30} y={25} text="?!" progress={df / 24} color="#A3E635" />;
    }
    return null;
  }
  if (shotId === "s08_morning_stink") {
    const df = F - (F_BESOK + 14);
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={50} y={46} progress={df / 24} maxSize={280} color="#A3E635" />
          <SpeedLines opacity={0.18} seed={8} />
        </>
      );
    }
    return null;
  }
  if (shotId === "s09_mechanic_trick") {
    const df = F - F_KIPASNYA;
    if (df >= 0 && df < 24) {
      return (
        <>
          <ShockRing x={54} y={48} progress={df / 24} maxSize={240} color="#38BDF8" />
          <StarGlint x={52} y={44} size={64} pulse={Math.sin((df / 24) * Math.PI)} color="#38BDF8" />
        </>
      );
    }
    return null;
  }
  if (shotId === "s10_sock_twist") {
    const df = F - F_KOLONG;
    if (df >= 0 && df < 26) {
      return <ComicCallout x={55} y={26} text="?!" progress={df / 26} color="#FDE047" />;
    }
    return null;
  }
  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true, skeleton }) => {
  const globalF = useCurrentFrame();
  const assetManifest = useMemo(
    () =>
      getWorldAssetManifest(
        ["core", "downtown", "cafe", "vehicles", "interior_scifi", "hdris_day", "hdris_scifi", "hdris_interior"],
        ["robot_expressive"]
      ),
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
            camera={{ fov: 78, near: 0.08, far: 420 }}
          >
            <Stage3D shot={shot} globalF={gf} skeleton={skeleton ?? skeletonDebugDefault()} />
            <StudioEnvironment mood={moodForShot(shot)} />
            <StudioPostFX
              aoIntensity={0.68}
              aoRadius={0.45}
              aoSamples={12}
              bloom={shot.scene === "lab_interior" || shot.scene === "cutaway_void"}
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

