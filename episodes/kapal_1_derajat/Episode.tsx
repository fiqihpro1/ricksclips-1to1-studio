// Studio v7.7 @RicksClips3000 Episode — "Kesalahan 1 Derajat Tenggelamkan Kapal!" (Isles of Scilly 1707 & 1-in-60 Rule)
// Full deterministic anti-flatness craft: setupRicksLighting + paintedPbrSurface + buildForegroundFrame + buildHorizonBackdrop
// + 360° camera-tracking characters (castShadow, spherical pitch, clean back-view OTS) + real 3D CompassGeometryCutaway3D!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  buildBulgingBarrel,
  buildForegroundFrame,
  buildHorizonBackdrop,
  buildNauticalChartTable,
  buildWardrobeCharacter,
  ComicGagFX,
  D_SCALE,
  evalAutoActing,
  evalCharacterSiteLight,
  evalComicHop,
  evalPoseToPose,
  formatFov,
  m2D,
  paintedDeckMat,
  paintedWoodMat,
  setupRicksLighting,
  wrapWithFeetPivot,
  type ComicGagSpec,
  type RicksSkyPreset,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import {
  buildAnimatedOcean,
  buildBrassCompassPedestal,
  buildHarrisonChronometer,
  buildScillyPosterEasel,
  buildScillyReefRocks,
  buildSeaHorizonBackdrop,
  buildShipDeckStage,
  buildWarship1707,
} from "./shipAssets";
import { CompassGeometryCutaway3D } from "./CompassGeometryCutaway3D";
import {
  F_CRASH_HIT,
  F_CUTAWAY_0,
  F_CHRONO_0,
  F_FLOOD,
  F_LAKSAMANA,
  F_LAKSAMANA_END,
  F_LOOP,
  F_PELAUT,
  F_PERINGATAN,
  F_SLIP,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kesalahan 1 Derajat Tenggelamkan Kapal!",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function buildRainStreaks(frame: number, center: [number, number, number], count = 95): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(0.014, 0.014, 0.85, 4);
  const mat = new THREE.MeshBasicMaterial({ color: "#b8dcff", transparent: true, opacity: 0.42, toneMapped: false });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const sx = (((i * 0.618034) % 1) - 0.5) * 18 + center[0];
    const sz = (((i * 0.381966) % 1) - 0.5) * 14 + center[2];
    const fall = (frame * 0.36 + i * 0.17) % 1;
    dummy.position.set(sx - fall * 1.4, 9.5 - fall * 10.5, sz);
    dummy.rotation.set(0, 0, -0.18);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.scene;
  const isStorm =
    mode === "ocean_storm_impact" ||
    mode === "storm_fleet_wide" ||
    mode === "deck_lookout_panic" ||
    mode === "reef_crash";
  const isCabin = mode === "cabin_chart";
  const isCutaway = mode === "cutaway_1deg";
  const isChrono = mode === "chronometer_stage";

  const skyPreset: RicksSkyPreset = isCutaway
    ? "dusk_dramatic"
    : isStorm
      ? "night_storm"
      : isCabin || isChrono
        ? "golden_hour"
        : "vivid_day";

  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: skyPreset, fogDensity: isStorm ? 0.0044 : 0.0028 }),
    [scene, gl, skyPreset, isStorm]
  );

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    if (isCutaway) {
      const bg = new THREE.Group();
      bg.add(buildSeaHorizonBackdrop(true));
      scene.add(bg);
      invalidate();
      return () => {
        scene.remove(bg);
        bg.traverse((o) => {
          if (o.userData?.sharedAsset) return;
          const m = o as THREE.Mesh;
          if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
        });
      };
    }

    const root = new THREE.Group();
    root.name = `k1d_${mode}_f${globalF}`;
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    const disposedChars: THREE.Group[] = [];

    const moodCfg = MOODS[isStorm ? "night_street" : isCabin ? "golden_hour" : "day_street"];
    const makeEnv = (lampsD: Array<{ pos: [number, number, number]; color: string; radius: number; intensity: number }> = []): Env => {
      root.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      return {
        cam: [camD.x, camD.y, camD.z],
        light: moodCfg.keyDir,
        ...moodCfg.character,
        site: evalCharacterSiteLight({
          isDarkOut: isStorm,
          isLightning: mode === "storm_fleet_wide" && (globalF % 75 >= 62 && globalF % 75 <= 68),
          frame: globalF,
          lampsD,
        }),
      };
    };

    // --- 1. SUNLIT / LOOP WARSHIP DECK (Hook + Analogy + Gag + Loop back to f0!) ---
    if (mode === "ocean_day_hook" || mode === "ocean_day_loop" || mode === "deck_gag_payoff") {
      root.add(buildSeaHorizonBackdrop(false));
      const ocean = buildAnimatedOcean(globalF, false);
      ocean.position.y = -1.6;
      const deck = buildShipDeckStage(globalF, false);
      const compass = buildBrassCompassPedestal(mode === "deck_gag_payoff" ? 2.4 : 0.4, 0.92);
      compass.position.set(1.15, 0, -0.35);
      // Distant companion warship gliding gracefully across horizon
      const peerShip = buildWarship1707(globalF, { scale: 0.72, rollRad: Math.sin(globalF * 0.05) * 0.04 });
      peerShip.position.set(-14.5 + (globalF % 320) * 0.03, -1.4, -22.0);
      peerShip.rotation.y = 0.65;
      // Foreground edge depth props (authentic wooden barrels — NO railway signal posts on ship!)
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [2.65, 0, 2.35]);
      const fgBarrelL = buildForegroundFrame("wooden_barrel_edge", [-3.05, 0, 2.2]);
      root.add(ocean, deck, compass, peerShip, fgBarrel, fgBarrelL);

      const env = makeEnv([]);
      const isGag = mode === "deck_gag_payoff";
      const slipped = isGag && globalF >= F_SLIP;
      const dtSlip = Math.max(0, globalF - F_SLIP);

      // Lead Admiral (pirate_captain)
      const admAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 1,
        words: mode === "ocean_day_hook" || mode === "ocean_day_loop" ? WORDS : undefined,
        beats: isGag
          ? [{ f0: F_SLIP - 60, mood: "smug" }, { f0: F_SLIP, mood: "panic" }]
          : [{ f0: 0, mood: "smug" }],
      });
      const adm = buildWardrobeCharacter({
        wardrobe: "pirate_captain",
        x: isGag ? 0.42 : -0.78,
        y: slipped ? evalComicHop(globalF, F_SLIP, 14, 0.28) : 0,
        z: isGag ? -0.55 : -0.45,
        yaw: isGag ? -0.45 : 0.72,
        faceCamera: 0.82,
        clip: slipped ? "recoil_hit" : mode === "ocean_day_hook" ? "walk_cycle" : "arms_crossed_smug",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: slipped ? { ...admAct.face, eyes: "spiral", mouth: "scream", sweat: 1 } : { ...admAct.face, eyes: "moon", mouth: "smirk" },
      });
      const admNode = slipped
        ? wrapWithFeetPivot(adm.group, m2D(0.42), 0, m2D(-0.55), -Math.min(0.55, dtSlip * 0.08))
        : adm.group;
      chars.add(admNode);
      disposedChars.push(adm.group);

      // Lookout Sailor (traditional_merchant)
      const sailorAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        beats: isGag ? [{ f0: F_SLIP - 60, mood: "laugh" }] : [{ f0: 0, mood: "thinking" }],
      });
      const sailor = buildWardrobeCharacter({
        wardrobe: "traditional_merchant",
        x: isGag ? -1.05 : 0.85,
        y: 0,
        z: isGag ? -0.2 : -1.05,
        yaw: isGag ? 0.55 : -0.82,
        lookAt: isGag ? [0.42, 1.35, -0.55] : [1.15, 1.1, -0.35],
        clip: isGag ? "laugh" : "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: isGag ? { ...sailorAct.face, eyes: "arc", mouth: "open_smile" } : sailorAct.face,
      });
      chars.add(sailor.group);
      disposedChars.push(sailor.group);
    }

    // --- 2. CLOSE-UP GIANT BRASS COMPASS (0° -> 1° WEDGE!) ---
    else if (mode === "compass_macro") {
      root.add(buildSeaHorizonBackdrop(false));
      const ocean = buildAnimatedOcean(globalF, false);
      ocean.position.y = -1.6;
      const deck = buildShipDeckStage(globalF, false);
      const deg = 0.25 + Math.sin(globalF * 0.14) * 0.15 + (globalF > 150 ? 1.4 : 0.9);
      const compass = buildBrassCompassPedestal(deg, 1.55);
      compass.position.set(0.0, -0.22, -0.25);
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [-2.2, 0, 1.8]);
      root.add(ocean, deck, compass, fgBarrel);
    }

    // --- 3. CAPTAIN'S CABIN WITH EMBEDDED 1707 SCILLY CHART POSTER ---
    else if (mode === "cabin_chart") {
      root.add(buildHorizonBackdrop({ night: false, radius: 54 }));
      const floor = new THREE.Mesh(bevelBox(10.5, 0.3, 8.5, 0.04), paintedDeckMat("#8a5c36", [5, 4]));
      floor.position.set(0, -0.15, 0);
      floor.receiveShadow = true;
      const backWall = new THREE.Mesh(bevelBox(10.5, 5.2, 0.32, 0.05), paintedWoodMat("#56321d", [4, 2]));
      backWall.position.set(0, 2.6, -2.5);
      backWall.receiveShadow = true;
      const easel = buildScillyPosterEasel([-0.68, 0.05, -0.95], 0.12, 1.02);
      const chartTable = buildNauticalChartTable();
      chartTable.position.set(1.18, 0, 0.25);
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [-2.85, 0, 2.0]);
      const cabinLamp = new THREE.PointLight("#ffd27f", 14.0, 12.0, 1.3);
      cabinLamp.position.set(0.5, 3.8, 1.6);
      root.add(floor, backWall, easel, chartTable, fgBarrel, cabinLamp);

      const env = makeEnv([{ pos: [m2D(0.5), m2D(3.8), m2D(1.6)], color: "#ffd27f", radius: m2D(9.0), intensity: 0.55 }]);
      const admAct = evalAutoActing({ role: "lead", frame: globalF, fps: FPS, seed: 1, beats: [{ f0: shot.f0, mood: "explain" }] });
      const adm = buildWardrobeCharacter({
        wardrobe: "pirate_captain",
        x: 1.08,
        y: 0,
        z: -0.62,
        yaw: -0.45,
        lookAt: [-0.68, 1.65, -0.95],
        clip: "lean_table",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: admAct.face,
      });
      chars.add(adm.group);
      disposedChars.push(adm.group);
    }

    // --- 4. TRUE BACK-VIEW OTS: SAILOR vs SMUG ADMIRAL (FENRIR LIP-SYNC!) ---
    else if (mode === "deck_ots_admiral") {
      root.add(buildSeaHorizonBackdrop(false));
      const ocean = buildAnimatedOcean(globalF, false);
      ocean.position.y = -1.6;
      const deck = buildShipDeckStage(globalF, false);
      const compass = buildBrassCompassPedestal(1.8, 0.95);
      compass.position.set(1.35, 0, -0.35);
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [2.5, 0, 1.9]);
      root.add(ocean, deck, compass, fgBarrel);

      const env = makeEnv([]);
      // Foreground left: Sailor in STRICT back-view OTS (yaw=2.76, zero ghost face!)
      const sailor = buildWardrobeCharacter({
        wardrobe: "traditional_merchant",
        x: -1.05,
        y: 0,
        z: 0.85,
        yaw: 2.76,
        faceCamera: false,
        clip: "chat_listen",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: { eyes: "big", mouth: "line" },
      });
      chars.add(sailor.group);
      disposedChars.push(sailor.group);

      const speaking = globalF >= F_LAKSAMANA && globalF <= F_LAKSAMANA_END;
      const admAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 1,
        words: speaking ? WORDS : undefined,
        beats: [{ f0: F_LAKSAMANA, mood: "laugh" }, { f0: F_LAKSAMANA + 42, mood: "smug" }],
      });
      const step = evalPoseToPose(globalF, [
        { f: F_LAKSAMANA, lean: [0.02, 0.04] },
        { f: F_LAKSAMANA + 24, lean: [-0.08, 0.14], snapF: 3 },
      ]);
      const adm = buildWardrobeCharacter({
        wardrobe: "pirate_captain",
        x: 0.42,
        y: 0,
        z: -0.95,
        yaw: -0.45,
        lookAt: [-1.05, 1.32, 0.85],
        clip: speaking ? "chat_speak" : "arms_crossed_smug",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: admAct.face,
        lean: step.lean,
        headPop: speaking ? 1.05 : 1.0,
      });
      chars.add(adm.group);
      disposedChars.push(adm.group);
    }

    // --- 5. DRAMATIC NIGHT STORM: FLEET & REEF IMPACT! ---
    else if (mode === "ocean_storm_impact" || mode === "storm_fleet_wide" || mode === "reef_crash") {
      root.add(buildSeaHorizonBackdrop(true));
      const ocean = buildAnimatedOcean(globalF, true);
      ocean.position.y = -0.5;
      const reef = buildScillyReefRocks(globalF);
      reef.position.set(mode === "reef_crash" ? 2.2 : 10.5, -0.4, -3.5);
      const rain = buildRainStreaks(globalF, [0, 0, -2.0], 115);

      const crashProgress = mode === "reef_crash" ? Math.min(1, Math.max(0, (globalF - F_PERINGATAN) / 52)) : 0;
      const shipRoll = mode === "reef_crash"
        ? -0.14 - Math.max(0, (globalF - F_CRASH_HIT) * 0.015)
        : Math.sin(globalF * 0.12) * 0.12;
      const heroShip = buildWarship1707(globalF, { scale: 1.05, rollRad: Math.max(-0.62, shipRoll), stormy: true, lantern: true });
      heroShip.position.set(
        mode === "reef_crash" ? -5.8 + crashProgress * 5.2 : 0,
        mode === "reef_crash" ? -0.25 - Math.max(0, (globalF - F_CRASH_HIT) * 0.025) : Math.sin(globalF * 0.1) * 0.35,
        mode === "reef_crash" ? -1.2 : -1.0
      );
      heroShip.rotation.y = mode === "reef_crash" ? -Math.PI * 0.45 : -0.3;
      root.add(ocean, reef, heroShip, rain);

      // Fleet silhouettes following in the storm (Scilly 1707 four doomed warships!)
      if (mode === "storm_fleet_wide") {
        for (const [fx, fz, sc, ph] of [[-12, -10, 0.72, 1.2], [11, -13, 0.68, 2.4], [-5, -18, 0.64, 3.6]] as Array<[number, number, number, number]>) {
          const s = buildWarship1707(globalF + Math.round(ph * 10), { scale: sc, rollRad: Math.sin(globalF * 0.1 + ph) * 0.14, stormy: true, lantern: true });
          s.position.set(fx, -0.35 + Math.cos(globalF * 0.08 + ph) * 0.25, fz);
          s.rotation.y = -0.35;
          root.add(s);
        }
      }
      // Subtle foam explosion splash spheres on impact
      if (mode === "reef_crash" && globalF >= F_CRASH_HIT) {
        const dt = globalF - F_CRASH_HIT;
        const splashM = new THREE.MeshBasicMaterial({ color: "#e0f2fe", transparent: true, opacity: Math.max(0, 0.85 - dt * 0.02), toneMapped: false });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (i % 3) * 0.22, 8, 6), splashM);
          sp.position.set(0.8 + Math.cos(a) * dt * 0.16, 0.8 + Math.sin(Math.min(Math.PI, dt * 0.1)) * (2.6 + (i % 2)), -2.2 + Math.sin(a) * dt * 0.12);
          root.add(sp);
        }
      }
      const stormLamp = new THREE.PointLight("#93c5fd", mode === "storm_fleet_wide" && globalF % 75 >= 62 && globalF % 75 <= 68 ? 38.0 : 8.5, 45.0, 1.0);
      stormLamp.position.set(-4, 14, 10);
      root.add(stormLamp);
    }

    // --- 6. PANICKING LOOKOUT SAILOR ON STORMY DECK (FENRIR LIP-SYNC!) ---
    else if (mode === "deck_lookout_panic") {
      root.add(buildSeaHorizonBackdrop(true));
      const ocean = buildAnimatedOcean(globalF, true);
      ocean.position.y = -1.6;
      const deck = buildShipDeckStage(globalF, true);
      const rain = buildRainStreaks(globalF, [0, 0, -1], 95);
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [-2.35, 0, 1.9]);
      root.add(ocean, deck, rain, fgBarrel);

      const env = makeEnv([{ pos: [m2D(2.2), m2D(2.75), m2D(-3.6)], color: "#ffb854", radius: m2D(8.5), intensity: 0.72 }]);
      const speak = globalF >= F_PELAUT && globalF < F_PERINGATAN;
      const pAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 4,
        words: speak ? WORDS : undefined,
        beats: [{ f0: F_PELAUT, mood: "panic" }],
      });
      const lookout = buildWardrobeCharacter({
        wardrobe: "traditional_merchant",
        x: 0.25,
        y: 0,
        z: -0.95,
        yaw: 0.15,
        faceCamera: 0.85,
        clip: speak ? "chat_speak" : "panic_run",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: { ...pAct.face, eyes: "big", mouth: "scream", sweat: 1 },
      });
      const adm = buildWardrobeCharacter({
        wardrobe: "pirate_captain",
        x: -1.15,
        y: 0,
        z: -1.25,
        yaw: 0.75,
        lookAt: [0.25, 1.35, -0.95],
        clip: "arms_crossed_smug",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: { eyes: "moon", mouth: "smirk" },
      });
      chars.add(lookout.group, adm.group);
      disposedChars.push(lookout.group, adm.group);
    }

    // --- 7. JOHN HARRISON H4 MARINE CHRONOMETER GOLDEN-HOUR PAYOFF ---
    else if (mode === "chronometer_stage") {
      root.add(buildHorizonBackdrop({ night: false, radius: 56 }));
      const tableFloor = new THREE.Mesh(bevelBox(10.0, 0.35, 8.0, 0.05), paintedDeckMat("#85522c", [4, 3]));
      tableFloor.position.set(0, -0.18, 0);
      tableFloor.receiveShadow = true;
      const backPanel = new THREE.Mesh(bevelBox(10.0, 5.2, 0.3, 0.04), paintedWoodMat("#4d2c19", [4, 2]));
      backPanel.position.set(0, 2.5, -2.8);
      const ped = buildBulgingBarrel({ radius: 0.56, height: 0.76, color: "#78421f" });
      ped.position.set(0, 0, -0.35);
      const chrono = buildHarrisonChronometer(globalF, 0.92);
      chrono.position.set(0, 0.74, -0.35);
      const goldCoins = new THREE.Group();
      const coinM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.25, metalness: 0.85 });
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), coinM);
        c.position.set(-1.35 + (i % 4) * 0.24, 0.02 + Math.floor(i / 4) * 0.045, 0.25 + (i % 2) * 0.22);
        goldCoins.add(c);
      }
      const fgBarrel = buildForegroundFrame("wooden_barrel_edge", [2.65, 0, 1.9]);
      root.add(tableFloor, backPanel, ped, chrono, goldCoins, fgBarrel);

      const env = makeEnv([]);
      const adm = buildWardrobeCharacter({
        wardrobe: "royal_monarch",
        x: -1.42,
        y: 0,
        z: -0.9,
        yaw: 0.58,
        lookAt: [0, 1.85, -0.35],
        clip: "cheer_jump",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: { eyes: "arc", mouth: "open_smile" },
      });
      const harrison = buildWardrobeCharacter({
        wardrobe: "traditional_merchant",
        x: 1.42,
        y: 0,
        z: -0.85,
        yaw: -0.58,
        faceCamera: 0.82,
        clip: "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 3,
        env,
        face: { eyes: "wink", mouth: "smug_grin" },
      });
      chars.add(adm.group, harrison.group);
      disposedChars.push(adm.group, harrison.group);
    }

    scene.add(root);
    invalidate();
    return () => {
      scene.remove(root);
      for (const cg of disposedChars) disposeCharacter(cg);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, mode, isStorm, isCabin, isCutaway, globalF, shot.f0, invalidate]);

  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [0.42, 1.65, -0.95], f0: F_LAKSAMANA + 44, f1: F_LAKSAMANA_END, scale: 0.65 },
      { kind: "impact_burst", pos: [0.42, 0.9, -0.55], f0: F_SLIP, f1: F_SLIP + 14, scale: 0.82 },
      { kind: "dizzy_stars", pos: [0.42, 1.55, -0.55], f0: F_SLIP + 4, f1: F_LOOP, scale: 0.78 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <CompassGeometryCutaway3D origin={[0, 1.35, 0]} f0={F_CUTAWAY_0} f1={F_CHRONO_0} floodF={F_FLOOD} fps={FPS} />
      ) : (
        <ComicGagFX gags={gags} />
      )}
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const isStorm =
    shot.scene === "ocean_storm_impact" ||
    shot.scene === "storm_fleet_wide" ||
    shot.scene === "deck_lookout_panic" ||
    shot.scene === "reef_crash";
  const envMood = shot.scene === "cutaway_1deg" ? "industrial_dusk" : isStorm ? "night_street" : "golden_hour";

  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("pirate_stormy_sea");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        scilly_1707_chart: { url: POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isStorm ? "#0c1836" : "#2e64b8" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1836" }} />}>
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
          camera={{ fov: formatFov(82, WIDTH, HEIGHT), near: 0.15, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={envMood} />
          <StudioPostFX
            aoIntensity={0.68}
            aoRadius={0.5}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.24}
            bloomThreshold={1.22}
            saturation={1.06}
            contrast={1.1}
            vignette
            vignetteOffset={0.5}
            vignetteDarkness={0.14}
            exposure={0.96}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
