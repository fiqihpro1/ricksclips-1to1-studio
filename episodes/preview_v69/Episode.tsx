// Studio v7.4 @RicksClips3000 (uvpU0esVoKc 1:1 Craft):
// - ZERO floating popup text plaques ("HA HA!", "LOL!", "OBAT MATA", "BAHAYA!", "WET DECK", "NO RUNNING" removed!)
// - Full multi-part curved-stave pirate sloop (quarterdeck, helm wheel, cabin door, WANTED poster, cannons, hatch, billowing sails, Jolly Roger, map table)
// - REAL 3D sliced ship-hull cross-section cutaway (HullCrossSection3D) replacing flat blue UI slide!
// - Calibrated rich royal-cobalt sky & high-contrast diagonal shadows (matching uvpU0esVoKc!)
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  applyComicBodyTilt,
  attachCustomPropToHand,
  attachPrecisionGrip,
  buildBulgingBarrel,
  buildGlassDropperBottle,
  buildModularBuilding,
  buildPowderKegHazard,
  buildRollingCannonball,
  buildSeaSprayBurst,
  buildSwingingLantern,
  buildWardrobeCharacter,
  buildWoodenSplinters,
  ComicGagFX,
  D_SCALE,
  evalAutoActing,
  evalAutoBodyClip,
  evalCharacterSiteLight,
  evalComicHop,
  evalEnvironmentPhysics,
  evalPoseToPose,
  evalPropAction,
  evalSyncedLighting,
  findWordF,
  FlyingHatGag,
  formatFov,
  HullCrossSection3D,
  LightShafts,
  m2D,
  staggerCrowdBeats,
  TerrainAndWeather,
  VehiclesAndAnimals,
  wrapWithFeetPivot,
  type ActingBeat,
  type ActingBeatMood,
  type ComicGagSpec,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { makeHaloSprite } from "../../kit/vfx3d";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { FLOOR_Y, FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS, type StoryShot } from "./layout";

export const EPISODE_META = {
  title: "Preview Studio v7.5 - e9NoHjAXYIY + uvpU0esVoKc 1:1 Craft",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const F_NUTUP = findWordF(WORDS, "nutup", FPS) || 14;
const F_NGAKAK = findWordF(WORDS, "ngakak", FPS) || 110;
const F_SAKIT = findWordF(WORDS, "sakit", FPS) || 194;
const F_KENAPA = findWordF(WORDS, "kenapa", FPS) || 236;
const F_BADAI = findWordF(WORDS, "badai", FPS) || 260;
const F_PADAM = findWordF(WORDS, "padam", FPS) || 287;
const F_NABRAK = findWordF(WORDS, "nabrak", FPS) || 424;

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const preset = getUniversalPreset(shot.scene);
  const isStorm = globalF >= 223;
  const isCutaway = globalF >= 292 && globalF < 350;
  const activeMood = isStorm && !isCutaway ? "night_street" : "day_street";
  const config = MOODS[activeMood];

  const isDarkOut = globalF >= F_PADAM && globalF < 444;
  const isLightning = (globalF >= F_BADAI && globalF <= F_BADAI + 5) || (globalF >= F_BADAI + 18 && globalF <= F_BADAI + 21);

  // 1. Live Environmental Physics: gentle swell (f0-222) -> storm waves (f223-450)
  const phys = evalEnvironmentPhysics("stormy_sea", globalF, FPS, { ampScale: isStorm ? 1.25 : 0.4 });

  // 4. High-Contrast e9NoHjAXYIY + uvpU0esVoKc Lighting (rich sunny shadows, lifted night shadows blk<=3%!)
  const lit = isCutaway
    ? {
        bgColor: "#214b9a",
        fogColor: "#4670ba",
        fogDensity: 0.0028,
        skyIntensity: 0.85,
        sunIntensity: 1.45,
        fillColor: "#93c5fd",
        fillIntensity: 0.25,
        lanternFlicker: 1.0,
      }
    : isStorm
      ? evalSyncedLighting({
          isDarkOut,
          isLightning,
          frame: globalF,
          baseBg: "#16336e",
          baseFog: "#284c96",
          baseFogDensity: 0.0042,
          baseSkyIntensity: 2.05,
          baseSunIntensity: 2.15,
        })
      : {
          bgColor: "#1442ad",
          fogColor: "#7ab7f0",
          fogDensity: 0.002,
          skyIntensity: 0.56,
          sunIntensity: 1.52,
          fillColor: "#8cb8ed",
          fillIntensity: 0.22,
          lanternFlicker: 1.0,
        };

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, activeMood, []);
    scene.background = new THREE.Color(lit.bgColor);
    scene.fog = new THREE.FogExp2(lit.fogColor, lit.fogDensity);
    applied.light.sky.intensity = lit.skyIntensity;
    applied.light.sun.intensity = lit.sunIntensity;
    applied.light.sun.position.set(isStorm ? -14 : 18, 22, isStorm ? 10 : 12);
    const fill = new THREE.DirectionalLight(lit.fillColor, lit.fillIntensity);
    fill.position.set(-12, 10, 16);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(
      isStorm ? preset.atmosphere.rimLight.color : "#ffdba1",
      isStorm ? preset.atmosphere.rimLight.intensity : 0.72
    );
    rim.position.set(
      preset.atmosphere.rimLight.dir[0] * 35,
      preset.atmosphere.rimLight.dir[1] * 35,
      preset.atmosphere.rimLight.dir[2] * 35
    );
    scene.add(rim);
    // Warm sculpted cartoon sun disc + soft radial halo sprite during bright sunlit shots (ZERO hard ring!)
    if (!isStorm && !isCutaway) {
      const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(2.0, 20, 16),
        new THREE.MeshBasicMaterial({ color: "#ffe57a", toneMapped: false })
      );
      sunDisc.position.set(9.2, 11.4, -26);
      const sunHalo = makeHaloSprite("#ffeb99", 11.5, 0.52);
      sunHalo.position.copy(sunDisc.position);
      scene.add(sunDisc, sunHalo);
    }
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const obj of added) scene.remove(obj);
    };
  }, [scene, gl, preset, activeMood, isStorm, isCutaway, lit.bgColor, lit.fogColor, lit.fogDensity, lit.skyIntensity, lit.sunIntensity, lit.fillColor, lit.fillIntensity]);

  // 5. Smooth-gimbal camera
  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // SINGLE SYNCED SHIP PLATFORM (ZERO floating popup text plaques!)
  useLayoutEffect(() => {
    if (isCutaway) return;
    const shipRig = new THREE.Group();
    shipRig.name = "synced_ship_platform";
    shipRig.position.set(0, FLOOR_Y + phys.heaveY, 0);
    shipRig.rotation.set(phys.pitchX, 0, phys.rollZ);

    // Complete multi-part @RicksClips3000 pirate sloop (deck top === localY 0.0!)
    const shipMesh = buildModularBuilding({ archetype: "sailing_ship_deck", pos: [0, -1.8, 1.0], rotY: 0 });
    const bonkDf = globalF - F_NABRAK;
    if (bonkDf >= 0 && bonkDf < 14) {
      shipMesh.rotation.z += Math.sin(bonkDf * 1.9) * 0.018 * (1 - bonkDf / 14);
    }
    shipRig.add(shipMesh);

    // Physical sliding/rolling nautical props (curved stave barrel, cannonball, swinging iron lantern)
    const barrel = buildBulgingBarrel({ radius: 0.31, height: 0.76, color: "#b97732" });
    barrel.position.set(-2.55 + phys.slideX * 0.55, 0, 1.15);
    barrel.rotation.z = -phys.slideX * 0.35;
    const cannonball = buildRollingCannonball(0.14);
    cannonball.position.set(0.32 + phys.slideX * (isStorm ? 1.15 : 0.3), 0, 1.38);
    cannonball.rotation.z = -phys.slideX * 4.5;
    const swingLan = buildSwingingLantern(globalF, phys.rollZ, FPS, isStorm && !isDarkOut);
    swingLan.position.set(-2.55, 2.75, -0.3);
    shipRig.add(barrel, cannonball, swingLan);

    // Note: glass dropper bottle is now attached directly to Kelasi's hand (0.000mm floating!) at f160-222!

    // Real 3D wooden gunpowder keg with sizzling lit fuse & live sparks (NO floating "BAHAYA!" box!)
    if (globalF >= 350) {
      const keg = buildPowderKegHazard(globalF);
      keg.position.set(1.06, 0, 0.72);
      shipRig.add(keg);
    }

    // Flying splintering wood chips on mast bonk (exact uvpU0esVoKc bark-chip craft!)
    const splinters = buildWoodenSplinters([-1.35, 1.28, -1.15], globalF, F_NABRAK);
    if (splinters) shipRig.add(splinters);

    // Sea spray foam only in stormy weather!
    if (isStorm) {
      const sprayL = buildSeaSprayBurst([-2.2, 1.35, -3.55], globalF, phys.sprayIntensity, 12);
      const sprayR = buildSeaSprayBurst([2.8, 1.35, -3.55], globalF + 7, phys.sprayIntensity, 10);
      if (sprayL) shipRig.add(sprayL);
      if (sprayR) shipRig.add(sprayR);
    }

    const fgBarrel = buildBulgingBarrel({ radius: 0.36, height: 0.85, color: "#7a441f" });
    fgBarrel.position.set(2.95, 0, 2.35);
    shipRig.add(fgBarrel);

    // Pre-evaluate Kelasi pose so handLanLight & liveSite drop to deck on KO!
    const crewStep = evalPoseToPose(globalF, [
      { f: 0, dx: 0, dz: 0, fallRotZ: 0 },
      { f: F_NGAKAK, dx: 0.08, fallRotZ: -0.18, snapF: 3 },
      { f: 154, dx: 0, fallRotZ: 0, snapF: 3 },
      { f: F_BADAI, dx: 0.14, fallRotZ: -0.1, snapF: 2 },
      { f: F_NABRAK - 12, dx: -1.65, dz: -0.85, fallRotZ: 0.22, snapF: 8 },
      { f: F_NABRAK, dx: -2.02, dz: -1.08, fallRotZ: -0.32, snapF: 2 },
      { f: F_NABRAK + 4, dx: -1.65, dz: -0.68, fallRotZ: -1.12, snapF: 4 },
    ]);
    const crewHop = evalComicHop(globalF, F_BADAI, 9, 0.42);
    const lanDropY = crewStep.fallRotZ < -0.5 ? 0.24 : 0.95 + crewHop;

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    shipRig.add(chars);
    shipRig.updateMatrixWorld(true);
    const camD = chars.worldToLocal(cam.position.clone());
    const liveSite = isStorm
      ? evalCharacterSiteLight({
          isDarkOut,
          isLightning,
          frame: globalF,
          lampsD: [
            {
              pos: [m2D(0.92 + crewStep.dx - 0.35), m2D(lanDropY), m2D(-0.15 + crewStep.dz + 0.35)],
              color: "#ffae42",
              strength: isDarkOut ? 0.25 : 0.85,
              reach: 9.0,
            },
            { pos: [m2D(-2.55), m2D(2.0), m2D(-0.3)], color: "#ffc266", strength: isDarkOut ? 0.15 : 0.65, reach: 8.5 },
          ],
        })
      : undefined;
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

    // 1. LEAD: Pirate Captain
    const leadBeats: ActingBeat[] = [
      { f0: 0, mood: "evil_grin", patch: -1 },
      { f0: 36, mood: "wink", patch: -1 },
      { f0: 80, mood: "skeptical", patch: -1 },
      { f0: 160, mood: "angry", patch: -1 },
      { f0: F_SAKIT, mood: "rage_peak", patch: -1 },
      { f0: F_KENAPA, mood: "skeptical", patch: -1 },
      { f0: F_PADAM, mood: "evil_grin", patch: 1, patchDur: 9 },
      { f0: 350, mood: "smug", patch: 1 },
      { f0: 424, mood: "evil_grin", patch: 1 },
    ];
    const leadMood: ActingBeatMood =
      globalF >= 424 ? "evil_grin" : globalF >= 350 ? "smug" : globalF >= F_PADAM ? "evil_grin" : globalF >= F_KENAPA ? "skeptical" : globalF >= F_SAKIT ? "rage_peak" : globalF >= 160 ? "angry" : globalF >= 80 ? "skeptical" : globalF >= 36 ? "wink" : "evil_grin";
    const leadAct = evalAutoActing({ role: "lead", frame: globalF, fps: FPS, seed: 1, words: WORDS, beats: leadBeats });
    const leadStep = evalPoseToPose(globalF, [
      { f: 0, lean: [0.06, 0.08] },
      { f: F_NUTUP, lean: [-0.08, 0.14], snapF: 3 },
      { f: 80, lean: [0.1, -0.04], snapF: 4 },
      { f: F_SAKIT - 4, lean: [0.12, -0.06], snapF: 4 },
      { f: F_SAKIT, lean: [-0.22, 0.24], snapF: 2 },
      { f: F_PADAM, lean: [0.05, 0.1], snapF: 4 },
      { f: 350, lean: [0.1, 0.06], snapF: 3 },
      { f: 424, lean: [-0.08, 0.12], snapF: 3 },
    ]);
    const leadHop = evalComicHop(globalF, F_SAKIT, 10, 0.35);
    const leadClip =
      globalF >= F_SAKIT && globalF < F_SAKIT + 24
        ? "sword_slash"
        : globalF < 80
          ? "inspect_lean"
          : evalAutoBodyClip(leadMood, { speaking: globalF >= F_PADAM && globalF < 350, seed: 1 });
    const lead = buildWardrobeCharacter({
      wardrobe: "pirate_captain",
      x: -0.82,
      y: 0,
      z: 0.15,
      yaw: 0.25,
      clip: leadClip,
      frame: globalF,
      fps: FPS,
      seed: 1,
      env,
      face: leadAct.face,
      headTilt: leadAct.headTilt,
      lean: [leadStep.lean[0] + phys.rollZ * 0.35, leadStep.lean[1]],
      headPop: leadAct.headScale,
    });
    applyComicBodyTilt(lead.group, 0, leadStep.dx / D_SCALE, (leadStep.dy + leadHop) / D_SCALE, leadStep.dz / D_SCALE);
    // Story-specific grip (ZERO idle sword in calm sunny hook/eyepatch shots — draw ONLY on rage/payoff!)
    if (globalF >= F_SAKIT - 4) {
      const swordEuler =
        globalF < F_SAKIT + 24
          ? evalPropAction(globalF, F_SAKIT, "sword_slash", 20)
          : evalPropAction(globalF, 355, "sword_point", 55);
      attachPrecisionGrip(lead.group, "sword", {
        hand: "R",
        frame: globalF,
        vfxActive: globalF >= F_BADAI && globalF <= F_BADAI + 24,
        eulerOffset: swordEuler,
      });
    }

    // 2. MOCKER #1 (Kelasi)
    const crewBaseBeats: ActingBeat[] = [
      { f0: 0, mood: "sus" },
      { f0: 80, mood: "cry_laugh" },
      { f0: 154, mood: "skeptical" },
      { f0: F_BADAI, mood: "bugged" },
      { f0: F_PADAM, mood: "panic" },
      { f0: F_NABRAK - 12, mood: "panic" },
      { f0: F_NABRAK, mood: "dizzy" },
      { f0: F_NABRAK + 8, mood: "ko" },
    ];
    const crewMood: ActingBeatMood =
      globalF >= F_NABRAK + 8 ? "ko" : globalF >= F_NABRAK ? "dizzy" : globalF >= F_PADAM ? "panic" : globalF >= F_BADAI ? "bugged" : globalF >= 154 ? "skeptical" : globalF >= 80 ? "cry_laugh" : "sus";
    const crewAct = evalAutoActing({
      role: "secondary",
      frame: globalF,
      fps: FPS,
      seed: 2,
      words: WORDS,
      speakingRanges: [[154, 218]],
      reactionLagF: 0,
      beats: crewBaseBeats,
    });
    const crewClip =
      globalF >= F_NABRAK ? "recoil_hit" : globalF >= F_NABRAK - 12 ? "panic_run" : evalAutoBodyClip(crewMood, { speaking: globalF >= 154 && globalF < 218, seed: 2 });
    const crew = buildWardrobeCharacter({
      wardrobe: "traditional_merchant",
      x: 0.92,
      y: 0,
      z: -0.15,
      yaw: -0.32,
      clip: crewClip,
      frame: globalF,
      fps: FPS,
      seed: 2,
      env,
      face: crewAct.face,
      headTilt: crewAct.headTilt,
      lean: crewStep.lean,
    });
    const crewWrapped = wrapWithFeetPivot(
      crew.group,
      m2D(0.92),
      0,
      m2D(-0.15),
      crewStep.fallRotZ,
      crewStep.dx / D_SCALE,
      (crewStep.dy + crewHop) / D_SCALE,
      crewStep.dz / D_SCALE
    );
    // Grounded props per story beat (e9NoHjAXYIY craft: ZERO daytime lantern, ZERO floating dropper bottle!)
    if (globalF >= 160 && globalF < 223) {
      const bottle = buildGlassDropperBottle(0.68);
      attachCustomPropToHand(crew.group, bottle, {
        hand: "L",
        offsetM: [0.16, -0.1, 0.06],
        euler: [0.18, 0, Math.sin(globalF * 0.28) * 0.2],
      });
    } else if (isStorm) {
      const lanEuler =
        globalF >= F_NABRAK
          ? evalPropAction(globalF, F_NABRAK, "bonk_recoil", 20)
          : evalPropAction(globalF, F_BADAI, "lantern_panic", 90);
      attachPrecisionGrip(crew.group, "lantern", {
        hand: "L",
        frame: globalF,
        vfxActive: !isDarkOut,
        eulerOffset: lanEuler,
      });
    }

    if (isStorm) {
      const handLanLight = new THREE.PointLight("#ffad42", (isDarkOut ? 1.1 : 4.6) * lit.lanternFlicker, 6.2, 1.5);
      handLanLight.position.set(0.92 + crewStep.dx - 0.35, lanDropY, -0.15 + crewStep.dz + 0.35);
      shipRig.add(handLanLight);
    }

    // 3. SIDEKICK #2 (staggered +4f laugh/panic cascade!)
    const side2Beats = staggerCrowdBeats(
      [
        { f0: 0, mood: "neutral" },
        { f0: 80, mood: "cry_laugh" },
        { f0: 165, mood: "blush_embarrassed" },
        { f0: F_BADAI, mood: "bugged" },
        { f0: F_NABRAK, mood: "bugged" },
      ],
      1,
      4
    );
    const side2Act = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 5, reactionLagF: 4, beats: side2Beats });
    const side2Step = evalPoseToPose(globalF, [
      { f: 0, fallRotZ: 0 },
      { f: F_NGAKAK + 4, fallRotZ: -0.78, snapF: 4 },
      { f: 158, fallRotZ: 0, snapF: 4 },
      { f: F_BADAI + 4, fallRotZ: 0.16, snapF: 2 },
      { f: F_NABRAK + 4, fallRotZ: -0.18, snapF: 2 },
    ]);
    const side2 = buildWardrobeCharacter({
      wardrobe: "traditional_merchant",
      x: 1.85,
      y: 0,
      z: -0.58,
      yaw: -0.42,
      clip: globalF >= 84 && globalF < 158 ? "celebrate_dance" : globalF >= F_BADAI + 4 ? "cower_duck" : "nod_agree",
      frame: globalF + 3,
      fps: FPS,
      seed: 5,
      env,
      face: side2Act.face,
      headTilt: side2Act.headTilt,
    });
    const side2Wrapped = wrapWithFeetPivot(side2.group, m2D(1.85), 0, m2D(-0.58), side2Step.fallRotZ);
    attachPrecisionGrip(side2.group, "mug", { hand: "R", frame: globalF, vfxActive: false });

    // 4. Era-authentic deadpan quartermaster calmly sipping coffee beside the cannons!
    const deadpanAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 9, deadpan: true });
    const deadpan = buildWardrobeCharacter({
      wardrobe: "traditional_merchant",
      x: -0.12,
      y: 0,
      z: -0.95,
      yaw: 0.08,
      clip: "arms_crossed_smug",
      frame: globalF,
      fps: FPS,
      seed: 9,
      env,
      face: deadpanAct.face,
    });
    const sipEuler = evalPropAction(globalF, 120, "mug_sip", 36);
    attachPrecisionGrip(deadpan.group, "mug", { hand: "R", frame: globalF, vfxActive: false, eulerOffset: sipEuler });

    chars.add(lead.group, crewWrapped, side2Wrapped, deadpan.group);
    scene.add(shipRig);
    invalidate();
    return () => {
      scene.remove(shipRig);
      disposeCharacter(lead.group);
      disposeCharacter(crew.group);
      disposeCharacter(side2.group);
      disposeCharacter(deadpan.group);
      shipRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, cam, config, globalF, isCutaway, isStorm, isDarkOut, isLightning, phys.heaveY, phys.pitchX, phys.rollZ, phys.slideX, phys.sprayIntensity, lit.lanternFlicker, invalidate]);

  // Subtle classic cartoon FX ONLY (matching uvpU0esVoKc's white steam puffs — ZERO cluttered floating icons!)
  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [-0.82, FLOOR_Y + phys.heaveY + 1.38, 0.15], f0: F_SAKIT, f1: F_SAKIT + 26, scale: 0.72 },
      { kind: "steam_puffs", pos: [0.58, FLOOR_Y + phys.heaveY + 1.15, 0.15], f0: F_PADAM, f1: F_PADAM + 18, scale: 0.88 },
      { kind: "impact_burst", pos: [-1.25, FLOOR_Y + phys.heaveY + 1.25, -1.05], f0: F_NABRAK, f1: F_NABRAK + 6, scale: 1.2 },
      { kind: "dizzy_stars", pos: [-0.55, FLOOR_Y + phys.heaveY + 1.05, -0.83], f0: F_NABRAK + 3, f1: 450, scale: 0.88 },
    ],
    [phys.heaveY]
  );

  const skyBirdPos: [number, number, number] = [-4.2 + globalF * 0.085, 7.6 + Math.sin(globalF * 0.12) * 0.35, -14.5];
  const stormSharkPos: [number, number, number] = [-8.5 + (globalF - 223) * 0.09, 0.35, -9.2];

  return (
    <>
      {isCutaway ? (
        <>
          <TerrainAndWeather
            locationType={preset.location_type}
            oceanMode="calm_tropical"
            weather="none"
            weatherIntensity={0}
            windSpeed={0.35}
            focusCenter={[0, 0, 0]}
            seed={29}
          />
          <HullCrossSection3D f0={292} f1={350} origin={[0, 1.95, 0]} fps={FPS} />
        </>
      ) : (
        <>
          <TerrainAndWeather
            locationType={preset.location_type}
            oceanMode={isStorm ? "stormy" : "calm_tropical"}
            weather={isStorm ? "rain" : "none"}
            weatherIntensity={isStorm ? 1.15 : 0.0}
            windSpeed={isStorm ? 1.65 : 0.45}
            lightning={isStorm && globalF < 350}
            focusCenter={[0, 0, 0]}
            seed={shot.f0 + 19}
          />
          <VehiclesAndAnimals
            vehicles={[]}
            animals={
              isStorm
                ? [{ kind: "shark", pos: stormSharkPos, rotY: Math.PI * 0.5, scale: 1.55, oceanMode: "stormy" }]
                : [{ kind: "bird", pos: skyBirdPos, rotY: Math.PI * 0.45, scale: 1.25 }]
            }
          />
          <ComicGagFX gags={gags} />
          <FlyingHatGag
            startPos={[-1.08, FLOOR_Y + phys.heaveY + 1.45, -1.2]}
            floorY={FLOOR_Y + phys.heaveY}
            triggerF={F_NABRAK}
            color="#f2c968"
            bandColor="#dc2626"
          />
          {(!isStorm || globalF >= 350) && (
            <LightShafts
              origin={isStorm ? [-2.2, 4.4 + phys.heaveY, -1.8] : [3.2, 6.2 + phys.heaveY, -2.5]}
              direction={isStorm ? [0.45, -0.58, 0.65] : [-0.45, -0.68, 0.55]}
              color={isStorm ? "#cfe8ff" : "#ffe799"}
              length={8.0}
              width={1.7}
              opacity={isStorm ? 0.06 : 0.075}
              motes={12}
              seed={19}
            />
          )}
        </>
      )}
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const isStorm = globalF >= 223;
  const isCutaway = globalF >= 292 && globalF < 350;
  const activeMood = isStorm && !isCutaway ? "night_street" : "day_street";
  const manifest = useMemo(() => getPresetAssetManifest("pirate_stormy_sea"), []);
  const boltOpacity = globalF === F_BADAI ? 0.35 : globalF === F_BADAI + 1 ? 0.16 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: isCutaway ? "#214b9a" : isStorm ? "#112858" : "#1d56c4" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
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
          camera={{ fov: formatFov(86, WIDTH, HEIGHT), near: 0.15, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={activeMood} />
          <StudioPostFX
            aoIntensity={0.68}
            aoRadius={0.5}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.24}
            bloomThreshold={1.24}
            saturation={1.06}
            contrast={1.12}
            vignette
            vignetteOffset={0.5}
            vignetteDarkness={0.14}
            exposure={isCutaway ? 0.9 : isStorm ? 1.08 : 0.84}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {Boolean(shot.pov) && (
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle 48% at 52% 48%, rgba(20,255,190,0.0) 64%, rgba(6,12,24,0.82) 100%)",
            pointerEvents: "none",
            zIndex: 40,
          }}
        />
      )}
      {boltOpacity > 0 && (
        <AbsoluteFill style={{ backgroundColor: "#e0f2fe", opacity: boltOpacity, pointerEvents: "none", zIndex: 50 }} />
      )}
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
