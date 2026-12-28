import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { ramp, smooth } from "../../kit/character/motion";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { RicksCaptions } from "../../kit/captions";
import { ShotCrossDissolve } from "../../kit/transitions";
import type { ShotSpec } from "../../kit/director";
import { ComicCallout, CrackWeb, ImpactBurst, ShockRing, SpeedLines, StarGlint } from "../../kit/vfx";
import { buildCrashDebris, buildDustBurst, buildExplosionCluster } from "../../kit/vfx3d";
import {
  applySceneMood,
  buildCityStreet,
  buildCivicPlaza,
  buildInteriorRoom,
  buildMessageTrailer3D,
  buildScoreboard3D,
  buildSign3D,
  buildSnailProp,
  buildSteeringWheelProp,
  buildStylizedCar,
  buildTrafficSignal,
  cloneGameModel,
  getStreetBuildingRoofs,
  getStudioGameAssets,
  StudioEnvironment,
  StudioPostFX,
  useGameAssets,
  type SceneMood,
} from "../../kit/sets";
import { actorsForShot } from "./acting";
import { CHIEF, CITIZEN_A, CITIZEN_B, CITIZEN_C, CITIZEN_D, DRIVER, OFFICE, TAXI_DRIVER, TEAL } from "./cast";
import {
  D_SCALE,
  FPS,
  FRAMES,
  F_BANTENG,
  F_BESOK,
  F_BUKANNYA,
  F_DISALIP,
  F_DUA,
  F_KALI,
  F_LHO,
  F_MASANG,
  F_MERAH,
  F_PAKU_HOOK,
  F_SATU,
  F_SOALNYA,
  F_TAPI,
  F_TIGA,
  F_WOI,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  s02CrashState,
  type SceneKey,
} from "./layout";

export const EPISODE_META = {
  title: "Efek Paku Setir (@RicksClips3000 v4 ID)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const ACTOR_STYLES = {
  chief: CHIEF.style,
  driver: DRIVER.style,
  office: OFFICE.style,
  teal: TEAL.style,
  taxi: TAXI_DRIVER.style,
  citA: CITIZEN_A.style,
  citB: CITIZEN_B.style,
  citC: CITIZEN_C.style,
  citD: CITIZEN_D.style,
} as const;

function moodForScene(s: SceneKey): SceneMood {
  if (s === "street_night") return "night_street";
  if (s === "hq_interior") return "day_interior";
  if (s === "dark_void") return "dramatic_dark";
  return "day_street";
}

function disposeGroupResources(root: THREE.Object3D) {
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
  const mood = moodForScene(shot.scene);

  const setBundle = useMemo(() => {
    if (shot.scene === "civic_plaza") {
      return buildCivicPlaza({ night: false });
    }
    if (shot.scene === "hq_interior") {
      const g = buildInteriorRoom({ floorMode: "wood" });
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 1.5, 0.14),
        new THREE.MeshStandardMaterial({ color: "#3d2f28", roughness: 0.65 })
      );
      frame.position.set(1.35, 1.9, -3.65);
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.32),
        new THREE.MeshBasicMaterial({ color: "#a8d8ff", toneMapped: false })
      );
      glass.position.set(1.35, 1.9, -3.57);
      g.add(frame, glass);
      return { group: g, lamps: [] as { pos: [number, number, number]; color: string; strength: number; reach: number }[] };
    }
    if (shot.scene === "dark_void") {
      const g = new THREE.Group();
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(2.8, 48).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: "#1d274b", roughness: 0.72 })
      );
      floor.receiveShadow = true;
      g.add(floor);
      return { group: g, lamps: [] as { pos: [number, number, number]; color: string; strength: number; reach: number }[] };
    }
    return buildCityStreet({ night: shot.scene === "street_night", length: 48 });
  }, [shot.scene]);

  const prebuiltAssets = useMemo(() => {
    const hqSign = buildSign3D({
      width: 1.5,
      height: 1.0,
      lines: ["ATURAN:", "SABUK +", "REM MAHAL"],
      bg: "#fff9eb",
      fg: "#164ba8",
      border: "#231922",
    });
    const toyCar = buildStylizedCar({ color: "#e54826", trimColor: "#ffffff" });
    toyCar.scale.setScalar(0.24);

    const crashBoard99 = buildMessageTrailer3D({
      width: 2.4,
      height: 1.35,
      title: "TABRAKAN\nMINGGU INI",
      value: "99+",
      valueColor: "#ff9f43",
    });
    const crashBoard999 = buildMessageTrailer3D({
      width: 2.4,
      height: 1.35,
      title: "TABRAKAN\nMINGGU INI",
      value: "999!",
      valueColor: "#ff4842",
    });

    const cityBoards = ["0", "1", "2", "3"].map((v) =>
      buildScoreboard3D({
        width: 3.1,
        height: 1.65,
        title: "HARI TANPA\nKECELAKAAN",
        value: v,
        bg: "#151e34",
        valueColor: v === "0" ? "#ff6b6b" : "#4fe38a",
      })
    );

    const streetRoofs = getStreetBuildingRoofs({ length: 48 });
    const darkSign = buildSign3D({
      width: 1.65,
      height: 0.75,
      lines: ["EFEK PAKU", "SETIR"],
      bg: "#171f3b",
      border: "#4fe38a",
      fg: "#ffffff",
      emissive: true,
    });

    const cushionPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.52, 0.36),
      new THREE.MeshStandardMaterial({ color: "#ff7266", roughness: 0.85 })
    );
    const sigYellow = buildTrafficSignal(false, { side: -1, armLength: 2.65 });
    const sigRed = buildTrafficSignal(true, { side: -1, armLength: 2.65 });
    const snail = buildSnailProp();

    return {
      hqSign,
      toyCar,
      crashBoard99,
      crashBoard999,
      cityBoards,
      streetRoofs,
      darkSign,
      cushionPillow,
      sigYellow,
      sigRed,
      snail,
    };
  }, []);

  const { light, config } = useMemo(
    () => applySceneMood(scene, gl, mood, setBundle.lamps),
    [scene, gl, mood, setBundle.lamps]
  );

  useLayoutEffect(() => {
    scene.add(setBundle.group);
    return () => {
      scene.remove(setBundle.group);
    };
  }, [scene, setBundle.group]);

  const lf = globalF - shot.f0;
  const dur = Math.max(1, shot.f1 - shot.f0);
  const cf = shot.cam(lf, dur, globalF);
  cam.position.set(...cf.pos);
  cam.lookAt(...cf.target);
  cam.fov = cf.fov;
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.near = 0.05;
  cam.far = 600;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  light.fit(cam, 40, 10);

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();

    if (shot.id === "s01_hook_spike") {
      const heroTaxi = buildStylizedCar({ color: "#f2b92e", trimColor: "#282d3b", withSpike: true, convertible: true, isTaxi: true });
      heroTaxi.position.set(-0.15, 0, 0);
      stageGroup.add(heroTaxi);

      // Photoreal high-poly Three.js Ferrari driving smoothly in oncoming lane!
      const bgFerrari = cloneGameModel("ferrari", 1.28, { maxDim: 4.35, pos: [2.05, 0, 6.2], rotY: Math.PI })
        ?? buildStylizedCar({ color: "#4e7ac7", trimColor: "#f4f6fa" });
      stageGroup.add(bgFerrari);
    } else if (shot.id === "s02_reckless_crash") {
      const cs = s02CrashState(globalF);
      const taxi = buildStylizedCar({
        color: "#f2b92e",
        trimColor: "#282d3b",
        isTaxi: true,
        rearDamage: cs.rearDamage,
      });
      taxi.position.set(1.4, 0, cs.taxiZ);
      taxi.rotation.x = cs.taxiPitch;
      stageGroup.add(taxi);

      const sedan = buildStylizedCar({
        color: "#e54826",
        trimColor: "#f4f6fa",
        headlights: !cs.crashed,
        frontDamage: cs.frontDamage,
      });
      sedan.position.set(1.4, 0, cs.sedanZ);
      sedan.rotation.x = cs.sedanPitch;
      stageGroup.add(sedan);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.5, 18),
        new THREE.MeshStandardMaterial({ color: "#ff6e24", roughness: 0.45 })
      );
      if (cs.crashed) {
        const pC = Math.min(1, cs.hitOff / 18);
        cone.position.set(2.5 + pC * 1.4, 0.25 + Math.sin(pC * Math.PI) * 1.4, 1.2);
        cone.rotation.z = pC * 3.8;
      } else {
        cone.position.set(2.4, 0.25, 1.2);
      }
      stageGroup.add(cone);

      if (cs.crashed) {
        stageGroup.add(buildCrashDebris([1.4, 0.58, 0.05], cs.hitOff, { scale: 1.15, color: "#e54826" }));
        if (cs.hitOff < 32) {
          stageGroup.add(buildDustBurst([1.4, 0.45, 0.15], cs.hitOff / 32, { count: 10, maxScale: 1.2, spread: 1.25 }));
        }
      }
    } else if (shot.id === "s03_chief_hq_gag") {
      prebuiltAssets.hqSign.position.set(-0.95, 2.05, -2.55);
      prebuiltAssets.hqSign.rotation.y = 0.18;
      stageGroup.add(prebuiltAssets.hqSign);

      prebuiltAssets.toyCar.position.set(0.28, 0.79, -1.18);
      prebuiltAssets.toyCar.rotation.y = 0.55;
      stageGroup.add(prebuiltAssets.toyCar);

      const pFly = ramp(globalF, F_KALI - 32, F_KALI + 14);
      if (pFly > 0.02) {
        const flyCar = buildStylizedCar({ color: "#e54826", trimColor: "#ffffff" });
        flyCar.scale.setScalar(0.55);
        flyCar.position.set(0.5 + pFly * 1.65, 1.88 + Math.sin(pFly * Math.PI) * 0.35, -3.45);
        flyCar.rotation.set(0.3, 0.4, Math.PI + pFly * 1.6);
        stageGroup.add(flyCar);
      }
      if (globalF >= F_KALI - 10) {
        stageGroup.add(buildExplosionCluster([1.35, 1.72, -3.45], globalF - (F_KALI - 10), 34, 0.92));
      }
    } else if (shot.id === "s04_crashes_crazy") {
      const board = globalF >= F_BUKANNYA + 40 ? prebuiltAssets.crashBoard999 : prebuiltAssets.crashBoard99;
      board.position.set(-0.55, 0, -2.45);
      board.rotation.y = 0.15;
      stageGroup.add(board);

      // Heavily damaged smoking wreck with popped hood & engine smoke + scattered Poly Haven tire/rim!
      const wreck = buildStylizedCar({ color: "#e54826", trimColor: "#f4f6fa", frontDamage: 1.0 });
      wreck.position.set(2.15, 0, -1.75);
      wreck.rotation.y = -0.55;
      stageGroup.add(wreck);

      const looseTire = cloneGameModel("old_tyre", 0.3, { maxDim: 0.72, pos: [3.15, 0.0, -0.25], rotY: 0.8 });
      if (looseTire) stageGroup.add(looseTire);
      const looseRim = cloneGameModel("rusted_wheel_rim_01", 0.3, { maxDim: 0.48, pos: [0.95, 0.0, -0.35], rotY: -0.4 });
      if (looseRim) stageGroup.add(looseRim);

      stageGroup.add(buildCrashDebris([1.45, 0.5, -0.8], 28 + (globalF - F_BUKANNYA), { scale: 0.9, seed: 41 }));

      // Roof-parked upside-down photoreal Ferrari anchored strictly flush onto real flat roof bi = 7!
      const roof = prebuiltAssets.streetRoofs.find((r) => r.bi === 7) ?? { topY: 6.51 };
      const roofCar = cloneGameModel("ferrari", 1.1, { maxDim: 3.3, pos: [8.15, roof.topY + 0.88, -10.8] })
        ?? buildStylizedCar({ color: "#3d78d8", trimColor: "#ffffff" });
      if (!roofCar.userData?.sharedAsset) {
        roofCar.position.set(8.15, roof.topY + 0.88, -10.8);
        roofCar.scale.setScalar(0.75);
      }
      roofCar.rotation.set(0.05, -0.45, Math.PI + 0.08);
      stageGroup.add(roofCar);
    } else if (shot.id === "s05_night_heist") {
      const spikeProgress = ramp(globalF, F_MASANG - 8, F_MASANG + 18);
      const parkTaxi = buildStylizedCar({
        color: "#f2b92e",
        trimColor: "#282d3b",
        withSpike: true,
        spikeProgress,
        convertible: true,
        isTaxi: true,
      });
      parkTaxi.position.set(0.58, 0, 0);
      stageGroup.add(parkTaxi);
    } else if (shot.id === "s06_morning_shock") {
      const parkTaxi = buildStylizedCar({ color: "#f2b92e", trimColor: "#282d3b", withSpike: true, convertible: true, isTaxi: true });
      parkTaxi.position.set(0, 0, 0);
      stageGroup.add(parkTaxi);
    } else if (shot.id === "s07_yell_vs_deadpan") {
      const parkTaxi = buildStylizedCar({ color: "#f2b92e", trimColor: "#282d3b", withSpike: true, convertible: true, isTaxi: true });
      parkTaxi.position.set(1.35, 0, -3.55);
      parkTaxi.rotation.y = -0.35;
      stageGroup.add(parkTaxi);
    } else if (shot.id === "s08_cityhall_count") {
      const valIdx = globalF >= F_TIGA ? 3 : globalF >= F_DUA ? 2 : globalF >= F_SATU ? 1 : 0;
      const b = prebuiltAssets.cityBoards[valIdx];
      b.position.set(0, 0, -2.15);
      stageGroup.add(b);
    } else if (shot.id === "s09_cutaway_paradox") {
      const wheelHero = buildSteeringWheelProp({ withSpike: true, spikeProgress: 1.0 });
      wheelHero.scale.setScalar(2.15);
      wheelHero.position.set(0.62, 0.92, -0.1);
      wheelHero.rotation.set(0.08 * Math.sin(globalF * 0.14), -Math.PI / 2 - 0.15, 0);
      stageGroup.add(wheelHero);

      if (globalF >= F_SOALNYA - 6) {
        const pC = ramp(globalF, F_SOALNYA - 6, F_SOALNYA + 10);
        const bounce = Math.sin(globalF * 0.3) * 0.06;
        prebuiltAssets.cushionPillow.position.set(0.62, 0.35 + (1 - pC) * 0.6 + bounce, 0.65);
        prebuiltAssets.cushionPillow.rotation.set(0.15, -0.35, 0.1);
        stageGroup.add(prebuiltAssets.cushionPillow);
      }

      prebuiltAssets.darkSign.position.set(0.62, 1.88, -0.65);
      prebuiltAssets.darkSign.rotation.y = -0.25;
      stageGroup.add(prebuiltAssets.darkSign);
    } else if (shot.id === "s10_snail_finale") {
      const carCrawlZ = 0.24 * smooth(ramp(F_TAPI + lf, F_TAPI, F_MERAH + 10));
      const heroTaxi = buildStylizedCar({ color: "#f2b92e", trimColor: "#282d3b", withSpike: true, convertible: true, isTaxi: true });
      heroTaxi.position.set(-0.15, 0, carCrawlZ);
      stageGroup.add(heroTaxi);

      // Sidewalk-mounted cantilever traffic signal (pole safely on left curb at x = -4.78, glowing arm over road!)
      const isRed = globalF >= F_MERAH;
      const sig = isRed ? prebuiltAssets.sigRed : prebuiltAssets.sigYellow;
      sig.position.set(-4.78, 0.09, -1.75);
      sig.rotation.y = 0.18;
      stageGroup.add(sig);

      const pSnail = ramp(globalF, F_MERAH + 8, FRAMES - 2);
      const snailZ = -2.45 + pSnail * 2.95;
      const snailBounce = Math.abs(Math.sin(globalF * 0.55)) * 0.08;
      prebuiltAssets.snail.position.set(1.24, snailBounce, snailZ);
      prebuiltAssets.snail.scale.setScalar(1.22);
      stageGroup.add(prebuiltAssets.snail);

      if (pSnail > 0.02 && pSnail < 0.98) {
        const pDust = ((globalF - F_MERAH) % 18) / 18;
        stageGroup.add(buildDustBurst([1.24, 0.15, snailZ - 0.6], pDust, { count: 5, maxScale: 0.5, spread: 0.38 }));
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
          child === prebuiltAssets.hqSign ||
          child === prebuiltAssets.toyCar ||
          child === prebuiltAssets.crashBoard99 ||
          child === prebuiltAssets.crashBoard999 ||
          child === prebuiltAssets.darkSign ||
          child === prebuiltAssets.cushionPillow ||
          child === prebuiltAssets.sigYellow ||
          child === prebuiltAssets.sigRed ||
          child === prebuiltAssets.snail ||
          prebuiltAssets.cityBoards.includes(child as THREE.Group);
        if (!isPrebuilt) {
          disposeGroupResources(child);
        }
      }
    };
  });

  return null;
};

const ComicVfxLayer: React.FC<{ shotId: string; F: number }> = ({ shotId, F }) => {
  if (shotId === "s01_hook_spike") {
    const p = ramp(F, F_PAKU_HOOK - 4, F_PAKU_HOOK + 32);
    const pulse = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
    return <StarGlint x={52} y={48} size={64} pulse={pulse} />;
  }
  if (shotId === "s02_reckless_crash") {
    const df = F - F_BANTENG;
    if (df >= 0 && df < 28) {
      return (
        <>
          <ImpactBurst x={46} y={53} progress={df / 20} size={220} />
          <ShockRing x={46} y={53} progress={df / 24} maxSize={280} />
          <CrackWeb x={46} y={53} progress={df / 28} size={170} />
          <ComicCallout x={78} y={32} text="!" progress={df / 26} />
        </>
      );
    }
    return null;
  }
  if (shotId === "s05_night_heist") {
    const df = F - F_MASANG;
    if (df >= 2 && df < 30) {
      return <StarGlint x={54} y={50} size={62} pulse={Math.sin(((df - 2) / 28) * Math.PI)} color="#FFEFA6" />;
    }
    return null;
  }
  if (shotId === "s06_morning_shock") {
    const df = F - (F_BESOK + 14);
    if (df >= 0 && df < 24) {
      return <ComicCallout x={48} y={24} text="!" progress={df / 24} color="#FFE042" />;
    }
    return <StarGlint x={50} y={50} size={46} pulse={0.45 + 0.55 * Math.sin((F - F_BESOK) * 0.2)} />;
  }
  if (shotId === "s07_yell_vs_deadpan") {
    const p = Math.min(0.99, Math.max(0.01, (F - F_WOI) / 36));
    return (
      <>
        <SpeedLines opacity={0.18} seed={3} />
        <ComicCallout x={38} y={22} text="?!" progress={p} color="#FF5238" />
      </>
    );
  }
  if (shotId === "s08_cityhall_count") {
    for (const bf of [F_SATU, F_DUA, F_TIGA]) {
      const df = F - bf;
      if (df >= 0 && df < 14) {
        return (
          <>
            <ShockRing x={50} y={40} progress={df / 14} maxSize={260} color="#4FE38A" />
            <StarGlint x={59} y={34} size={64} pulse={Math.sin((df / 14) * Math.PI)} />
          </>
        );
      }
    }
    return null;
  }
  if (shotId === "s09_cutaway_paradox") {
    const p = Math.min(0.99, Math.max(0.01, (F - F_LHO) / 60));
    return <ComicCallout x={28} y={28} text="?" progress={p} color="#5ED3FF" />;
  }
  if (shotId === "s10_snail_finale") {
    const df = F - F_MERAH;
    if (df >= 0 && df < 22) {
      return <StarGlint x={24} y={24} size={56} pulse={Math.sin((df / 22) * Math.PI)} color="#FF5238" />;
    }
    const dfS = F - F_DISALIP;
    if (dfS >= 0 && dfS < 28) {
      return <SpeedLines opacity={0.14} seed={9} />;
    }
    return null;
  }
  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true, skeleton }) => {
  const globalF = useCurrentFrame();
  const assetManifest = useMemo(() => getStudioGameAssets(), []);
  const assetsReady = useGameAssets(assetManifest);
  const activeShot = SHOTS.find((s) => globalF >= s.f0 && globalF < s.f1) ?? SHOTS[SHOTS.length - 1];

  if (!assetsReady) {
    return <AbsoluteFill style={{ backgroundColor: "#141c33" }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#141c33" }}>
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
            camera={{ fov: 84, near: 0.05, far: 600 }}
          >
            <Stage3D shot={shot} globalF={gf} skeleton={skeleton ?? skeletonDebugDefault()} />
            <StudioEnvironment mood={moodForScene(shot.scene)} />
            <StudioPostFX aoIntensity={0.62} aoRadius={0.42} aoSamples={12} />
          </ThreeCanvas>
        )}
      />
      <ComicVfxLayer shotId={activeShot.id} F={globalF} />
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} />}
    </AbsoluteFill>
  );
};
