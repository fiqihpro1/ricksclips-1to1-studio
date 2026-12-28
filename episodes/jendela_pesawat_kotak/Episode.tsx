// Studio v7.6 Preview (Indonesian-Targeted, Asset-First, High-Activity Humor, Locked Brand Thumbnails!)
// "Kenapa Jendela Pesawat Gak Pernah Kotak" — ZERO recycled pirate/castle sets!
// Brand-new assets built in v7.6:
//   - Outfits: airline_pilot & flight_attendant (OutfitAndWardrobe.tsx)
//   - Aviation props: buildVintageJetAirliner, buildWavingWindsock, buildRollingDrinkCart, buildHardShellSuitcase, buildAirlineSeatRow, buildAirportSignBoard
//   - Real 3D cutaway: FuselageStressCutaway3D (SQUARE crimson corner crack vs ROUNDED smooth cyan flow!)
//   - Nano Banana diegetic poster: public/posters/aviation_window_blueprint.jpg ("STRESS TEST • 1954 | KOTAK vs BULAT")
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getGameTexture, GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  attachPrecisionGrip, buildAirlineSeatRow, buildAirportSignBoard, buildHardShellSuitcase,
  buildRollingDrinkCart, buildVintageJetAirliner, buildWardrobeCharacter, buildWavingWindsock,
  ComicGagFX, D_SCALE, evalAutoActing, evalAutoBodyClip, evalCharacterSiteLight,
  evalComicHop, evalPoseToPose, evalPropAction, evalSyncedLighting, formatFov,
  FuselageStressCutaway3D, m2D, paintedAsphaltMat, wrapWithFeetPivot,
  type ActingBeatMood, type ComicGagSpec,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import { makeHaloSprite } from "../../kit/vfx3d";
import {
  F_CABIN_0, F_CRACK_SNAP, F_CUTAWAY_0, F_FLIGHT_0, F_HOOK_JUMP, F_PAX_SPEAK_0,
  F_PAX_SPEAK_1, F_PAYOFF_0, F_SUITCASE_POP, F_WIN_POV_0, FPS, FRAMES, HEIGHT,
  SHOTS, WIDTH, WORDS, type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Jendela Pesawat Gak Pernah Kotak",
  frames: FRAMES, fps: FPS, width: WIDTH, height: HEIGHT,
};

/** Diegetic steel easel mounting the Nano Banana "STRESS TEST • 1954" poster preloaded via RemotionAssetGate! */
const NanoPosterStand: React.FC<{ pos: [number, number, number]; rotY?: number; scale?: number }> = ({
  pos, rotY = 0, scale = 1,
}) => {
  const { scene } = useThree();
  const px = pos[0];
  const py = pos[1];
  const pz = pos[2];

  useLayoutEffect(() => {
    const tex = getGameTexture("stress_poster");
    const g = new THREE.Group();
    g.position.set(px, py, pz);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    const steel = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.55 });
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.5, 0.08), steel);
    frameMesh.position.set(0, 1.55, -0.06);
    frameMesh.castShadow = true;
    const pMat = new THREE.MeshBasicMaterial({
      color: tex ? "#ffffff" : "#f2e5c6",
      map: tex ?? undefined,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 1.36), pMat);
    plane.position.set(0, 1.55, 0.02);
    const postGeo = new THREE.CylinderGeometry(0.04, 0.045, 1.56, 8);
    const pL = new THREE.Mesh(postGeo, steel);
    pL.position.set(-0.78, 0.78, -0.07);
    const pR = new THREE.Mesh(postGeo, steel);
    pR.position.set(0.78, 0.78, -0.07);
    g.add(frameMesh, plane, pL, pR);
    scene.add(g);

    return () => {
      scene.remove(g);
      frameMesh.geometry.dispose();
      plane.geometry.dispose();
      postGeo.dispose();
      steel.dispose();
      pMat.dispose();
    };
  }, [scene, px, py, pz, rotY, scale]);
  return null;
};

/** Reusable puffy cartoon sky clouds drifting smoothly in flight & outside cabin windows. */
function addAnimatedClouds(parent: THREE.Object3D, frame: number, opts: { count: number; zBase: number; spreadX: number; yBase: number; speed: number; tint?: string }): void {
  const mat = new THREE.MeshBasicMaterial({ color: opts.tint ?? "#f8fafc" });
  for (let i = 0; i < opts.count; i++) {
    const cx = -opts.spreadX * 0.5 + (((i * (opts.spreadX / opts.count) + frame * opts.speed) % opts.spreadX));
    const g = new THREE.Group();
    const s = 0.85 + (i % 3) * 0.35;
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 12, 10), mat);
    p1.scale.set(1.85, 0.72, 0.65);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.7 * s, 12, 10), mat);
    p2.position.set(0.7 * s, 0.25 * s, 0);
    p2.scale.set(1.4, 0.75, 0.65);
    g.add(p1, p2);
    g.position.set(cx, opts.yBase + (i % 3) * 1.15, opts.zBase - (i % 2) * 2.4);
    parent.add(g);
  }
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.mode;

  const isCutaway = mode === "cutaway";
  const isFlight = mode === "sky_flight" || mode === "cabin_pov";
  const isCabin = mode === "cabin_day";
  const sceneMood = isFlight || isCutaway ? "night_street" : "day_street";
  const config = MOODS[sceneMood];

  const lit = evalSyncedLighting({
    isDarkOut: isFlight || isCutaway,
    isLightning: false,
    frame: globalF,
    baseBg: isFlight ? "#1e3a8a" : isCutaway ? "#1c3468" : isCabin ? "#4c8ee6" : "#6db3f2",
    baseFog: isFlight ? "#2d55a8" : isCutaway ? "#244482" : isCabin ? "#89bdf2" : "#bad8f6",
    baseFogDensity: isFlight ? 0.004 : isCutaway ? 0.002 : 0.0024,
    baseSkyIntensity: isFlight ? 1.15 : isCutaway ? 1.05 : 1.55,
    baseSunIntensity: isFlight ? 1.15 : isCutaway ? 0.92 : 1.88,
  });

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, sceneMood, []);
    scene.background = new THREE.Color(lit.bgColor);
    scene.fog = new THREE.FogExp2(lit.fogColor, lit.fogDensity);
    applied.light.sky.intensity = lit.skyIntensity;
    applied.light.sun.intensity = lit.sunIntensity;
    const fill = new THREE.DirectionalLight("#e6f0ff", isFlight ? 1.45 : isCabin ? 1.55 : 0.95);
    fill.position.set(-10, 10, 14);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(isFlight ? "#ffe0a0" : "#ffdba2", 0.85);
    rim.position.set(14, 10, -14);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const obj of added) scene.remove(obj);
    };
  }, [scene, gl, sceneMood, isFlight, isCabin, lit.bgColor, lit.fogColor, lit.fogDensity, lit.skyIntensity, lit.sunIntensity]);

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
    if (isCutaway) return;

    const stageRig = new THREE.Group();
    stageRig.name = `aviation_stage_${mode}`;
    const disposeChars: THREE.Group[] = [];

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);

    if (mode === "tarmac_day" || mode === "payoff_chaos") {
      // === SUNLIT AIRPORT TARMAC (GATE 04 JAKARTA) ===
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), paintedAsphaltMat([14, 14]));
      apron.receiveShadow = true;
      // Crisp painted yellow tarmac taxi guideline + white zebra threshold bars
      const yellowM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.72 });
      const whiteM = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.75 });
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 42), yellowM);
      line.position.set(-0.2, 0.012, -2);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(28, 0.02, 0.35), yellowM);
      cross.position.set(0, 0.012, -4.5);
      stageRig.add(apron, line, cross);
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 3.8), whiteM);
        stripe.position.set(i * 2.2, 0.011, -13.5);
        stageRig.add(stripe);
      }

      // Retro jetliner parked dramatically across background CLEAR of the poster & characters (square on s01/s02, ROUND on payoff!)
      const plane = buildVintageJetAirliner(globalF, { squareWindows: mode === "tarmac_day", scale: 1.05 });
      plane.position.set(0.6, 2.25, -14.8);
      plane.rotation.y = -0.14;
      // Landing gear wheels touching tarmac under fuselage
      const wheelMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.85 });
      const noseGear = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14).rotateX(Math.PI / 2), wheelMat);
      noseGear.position.set(3.8, 0.24, -14.3);
      stageRig.add(plane, noseGear);

      // Gate sign + waving orange-white windsock + clouds overhead (all cleanly framed inside viewport!)
      const gateSign = buildAirportSignBoard();
      gateSign.position.set(-2.95, 0, -5.8);
      gateSign.rotation.y = 0.22;
      gateSign.scale.setScalar(0.84);
      const windsock = buildWavingWindsock(globalF, mode === "payoff_chaos" ? 1.8 : 1.0);
      windsock.position.set(3.25, 0, -5.2);
      addAnimatedClouds(stageRig, globalF, { count: 7, zBase: -26, spreadX: 46, yBase: 10.5, speed: 0.045 });
      stageRig.add(gateSign, windsock);

      // Rolling drink cart (calm beside attendant in s01, RUNAWAY zooming right in s07!)
      const cart = buildRollingDrinkCart(globalF);
      if (mode === "payoff_chaos") {
        const u = (globalF - F_PAYOFF_0) / Math.max(1, FRAMES - F_PAYOFF_0);
        cart.position.set(-0.6 + u * 3.8, 0, -0.8 + Math.sin(u * 10) * 0.22);
        cart.rotation.y = Math.PI * 0.5 + Math.sin(u * 14) * 0.12;
      } else {
        cart.position.set(-2.35, 0, -0.2);
        cart.rotation.y = 0.25;
      }
      stageRig.add(cart);

      // Parked suitcases near tarmac edge
      const bag1 = buildHardShellSuitcase("#eab308");
      bag1.position.set(1.95, 0, -0.35);
      const bag2 = buildHardShellSuitcase("#dc2626");
      bag2.position.set(2.45, 0, -0.85);
      bag2.rotation.y = 0.4;
      stageRig.add(bag1, bag2);

      // Flying comic yellow suitcase + wobbling coffee cup on s07 payoff!
      if (mode === "payoff_chaos" && globalF >= F_SUITCASE_POP) {
        const t = (globalF - F_SUITCASE_POP) / 30;
        const flyBag = buildHardShellSuitcase("#facc15");
        flyBag.position.set(-0.9 + t * 1.15, Math.max(0.22, 1.55 + 3.6 * t - 11.5 * t * t), 0.72);
        flyBag.rotation.set(t * 5.2, t * 3.5, t * 7.4);
        const flyCup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.08, 0.24, 12),
          new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 })
        );
        flyCup.position.set(-1.35 + t * 0.85, Math.max(0.12, 1.75 + 4.4 * t - 11.2 * t * t), 0.95);
        flyCup.rotation.set(t * 9, 0, t * 11);
        stageRig.add(flyBag, flyCup);
      }

      stageRig.add(chars);
      stageRig.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] }) };

      const isChaos = mode === "payoff_chaos";
      const pilotAct = evalAutoActing({ role: "lead", frame: globalF, fps: FPS, seed: 1, words: WORDS, beats: [{ f0: 0, mood: "explain" }, { f0: F_PAYOFF_0, mood: "smug" }] });
      const pilot = buildWardrobeCharacter({
        wardrobe: "airline_pilot",
        x: 1.18, y: 0, z: 0.35, yaw: -0.3,
        clip: isChaos ? "sip_coffee" : "point_explain",
        frame: globalF, fps: FPS, seed: 1, env,
        face: isChaos ? { ...pilotAct.face, eyes: "side_eye", mouth: "smug_grin" } : pilotAct.face,
        headTilt: pilotAct.headTilt,
      });
      attachPrecisionGrip(pilot.group, "mug", { hand: "R", frame: globalF, eulerOffset: isChaos ? evalPropAction(globalF, F_PAYOFF_0 + 6, "mug_sip", 18) : [0, 0, 0] });

      const paxStep = evalPoseToPose(globalF, [
        { f: 0, lean: [0, 0], fallRotZ: 0 },
        { f: F_SUITCASE_POP, lean: [-0.2, -0.15], fallRotZ: 0.38, dx: -0.18, snapF: 3 },
      ]);
      const paxHop = evalComicHop(globalF, F_SUITCASE_POP, 10, 0.34);
      const paxAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 2, beats: [{ f0: 0, mood: "happy" }, { f0: F_PAYOFF_0, mood: "panic" }, { f0: F_SUITCASE_POP, mood: "dizzy" }] });
      const pax = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: -1.12, y: 0, z: 0.35, yaw: 0.28,
        clip: isChaos ? "panic_run" : "cheer_jump",
        frame: globalF, fps: FPS, seed: 2, env,
        face: isChaos ? { ...paxAct.face, eyes: "panic", mouth: "scream" } : paxAct.face,
        lean: paxStep.lean,
      });
      attachPrecisionGrip(pax.group, "phone", { hand: "R", frame: globalF, vfxActive: false });
      const paxPivot = wrapWithFeetPivot(pax.group, m2D(-1.12), 0, m2D(0.35), paxStep.fallRotZ, m2D(paxStep.dx ?? 0), m2D(paxHop), 0);

      const faAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 5, reactionLagF: 4, beats: [{ f0: 0, mood: "happy" }, { f0: F_PAYOFF_0, mood: "shock" }] });
      const fa = buildWardrobeCharacter({
        wardrobe: "flight_attendant",
        x: -2.05, y: 0, z: -1.55, yaw: 0.22,
        clip: isChaos ? "shock" : "wave_hi",
        frame: globalF, fps: FPS, seed: 5, env, face: faAct.face,
      });

      chars.add(pilot.group, paxPivot, fa.group);
      disposeChars.push(pilot.group, pax.group, fa.group);
    } else if (mode === "cabin_day") {
      // === BRAND-NEW AIRPLANE CABIN INTERIOR (s03_cabin_selfie) ===
      const floorM = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.88 });
      const wallM = new THREE.MeshStandardMaterial({ color: "#f1ede4", roughness: 0.72 });
      const binM = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.58 });
      const carpetStrip = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 14), new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.9 }));
      carpetStrip.position.set(0, 0.02, -1);
      const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 14), floorM);
      cabFloor.position.set(0, -0.1, -1);
      cabFloor.receiveShadow = true;
      // Curved ceiling arch + side fuselage walls
      const ceil = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 14, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), wallM);
      ceil.material.side = THREE.DoubleSide;
      ceil.position.set(0, 2.0, -1);
      // Warm cabin LED ceiling strip lights
      const ledM = new THREE.MeshBasicMaterial({ color: "#fef3c7", toneMapped: false });
      const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 12), ledM);
      ledL.position.set(-1.1, 3.65, -1);
      const ledR = ledL.clone();
      ledR.position.x = 1.1;
      // Overhead luggage bins
      for (const sx of [-1.75, 1.75]) {
        const bin = new THREE.Mesh(bevelBox(1.05, 0.58, 12, 0.12), binM);
        bin.position.set(sx, 2.95, -1);
        stageRig.add(bin);
      }
      // Left & right SQUARE passenger windows showing zipping blue sky & animated puffy clouds!
      const winSky = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
      for (const sx of [-2.54, 2.54]) {
        for (let z = -3.8; z <= 2.2; z += 2.0) {
          const wFrame = new THREE.Mesh(bevelBox(0.18, 0.92, 0.88, 0.04), new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.4 }));
          wFrame.position.set(sx, 1.65, z);
          const wPane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.76).rotateY(sx < 0 ? Math.PI / 2 : -Math.PI / 2), winSky);
          wPane.position.set(sx + (sx < 0 ? 0.1 : -0.1), 1.65, z);
          stageRig.add(wFrame, wPane);
        }
      }
      addAnimatedClouds(stageRig, globalF, { count: 5, zBase: -8.5, spreadX: 22, yBase: 1.5, speed: 0.18 });
      // Seat rows along left & right sides
      for (const rz of [-3.2, -1.2, 0.8]) {
        const sL = buildAirlineSeatRow();
        sL.position.set(-1.55, 0, rz);
        const sR = buildAirlineSeatRow();
        sR.position.set(1.55, 0, rz);
        stageRig.add(sL, sR);
      }
      // Animated rolling drink trolley gliding forward down the aisle!
      const uCart = (globalF - F_CABIN_0) / Math.max(1, F_FLIGHT_0 - F_CABIN_0);
      const trolley = buildRollingDrinkCart(globalF);
      trolley.position.set(0, 0, -2.5 + uCart * 3.1);
      stageRig.add(cabFloor, carpetStrip, ceil, ledL, ledR, trolley);

      stageRig.add(chars);
      stageRig.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      const env: Env = { cam: [camD.x, camD.y, camD.z], light: [0.25, 0.85, 0.48], ...config.character, site: evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] }) };

      const isSpeaking = globalF >= F_PAX_SPEAK_0 && globalF <= F_PAX_SPEAK_1;
      const paxAct = evalAutoActing({
        role: "lead", frame: globalF, fps: FPS, seed: 2,
        words: isSpeaking ? WORDS : undefined,
        beats: [{ f0: F_CABIN_0, mood: "happy" }, { f0: F_PAX_SPEAK_0, mood: "laugh" }],
      });
      const pax = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: -0.62, y: 0.0, z: 1.15, yaw: 0.32,
        clip: isSpeaking ? "chat_speak" : "cheer_jump",
        frame: globalF, fps: FPS, seed: 2, env,
        face: paxAct.face, headTilt: paxAct.headTilt,
      });
      attachPrecisionGrip(pax.group, "phone", { hand: "R", frame: globalF, vfxActive: false });

      const faAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 4, reactionLagF: 4, beats: [{ f0: F_CABIN_0, mood: "skeptical" }, { f0: F_PAX_SPEAK_0 + 12, mood: "bugged" }] });
      const fa = buildWardrobeCharacter({
        wardrobe: "flight_attendant",
        x: 0.52, y: 0.0, z: -0.25, yaw: -0.24,
        clip: "shrug_confused",
        frame: globalF, fps: FPS, seed: 4, env, face: faAct.face,
      });
      const pilotAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 1, reactionLagF: 6, beats: [{ f0: F_CABIN_0, mood: "neutral" }, { f0: F_PAX_SPEAK_0 + 20, mood: "thinking" }] });
      const pilot = buildWardrobeCharacter({
        wardrobe: "airline_pilot",
        x: 0.56, y: 0.0, z: 1.48, yaw: -0.45,
        clip: "sip_coffee",
        frame: globalF, fps: FPS, seed: 1, env, face: pilotAct.face,
      });
      attachPrecisionGrip(pilot.group, "mug", { hand: "R", frame: globalF });

      chars.add(pax.group, fa.group, pilot.group);
      disposeChars.push(pax.group, fa.group, pilot.group);
    } else if (mode === "sky_flight") {
      // === HIGH-ALTITUDE TWILIGHT CLOUD FLIGHT (s04_high_altitude) ===
      const u = (globalF - F_FLIGHT_0) / Math.max(1, F_WIN_POV_0 - F_FLIGHT_0);
      const plane = buildVintageJetAirliner(globalF, { squareWindows: true, scale: 1.25 });
      plane.position.set(-1.2 + u * 2.4, 2.2 + Math.sin(globalF * 0.22) * 0.28, 0);
      plane.rotation.set(0.06 + Math.sin(globalF * 0.14) * 0.05, 0.25, Math.sin(globalF * 0.18) * 0.1);
      stageRig.add(plane);
      addAnimatedClouds(stageRig, globalF, { count: 10, zBase: -10, spreadX: 38, yBase: -1.8, speed: 0.36, tint: "#dbeafe" });
      addAnimatedClouds(stageRig, globalF, { count: 8, zBase: 4.5, spreadX: 34, yBase: -3.2, speed: 0.55, tint: "#bfdbfe" });
      // Subtle glowing contrail ribbons behind both jet turbines
      const trailM = new THREE.MeshBasicMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.42, toneMapped: false });
      for (const sz of [-2.2, 2.2]) {
        const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.52, 8.5, 10).rotateZ(Math.PI / 2), trailM);
        trail.position.set(plane.position.x - 5.2, plane.position.y - 0.8, sz * 1.2);
        stageRig.add(trail);
      }
      stageRig.add(chars);
    } else if (mode === "cabin_pov") {
      // === 1st-PERSON RATTLING SQUARE WINDOW POV (s05_window_pov — true open cutout, clouds cleanly OUTSIDE!) ===
      const vib = Math.sin(globalF * 1.35) * 0.02;
      const aluWallM = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.55, metalness: 0.28 });
      // Build cabin wall from 4 solid surrounding panels around an ACTUAL open square window hole!
      const wallTop = new THREE.Mesh(bevelBox(10.0, 3.0, 0.36, 0.03), aluWallM);
      wallTop.position.set(0, 4.1, -1.6);
      const wallBot = new THREE.Mesh(bevelBox(10.0, 3.0, 0.36, 0.03), aluWallM);
      wallBot.position.set(0, -1.2, -1.6);
      const wallL = new THREE.Mesh(bevelBox(4.0, 2.5, 0.36, 0.03), aluWallM);
      wallL.position.set(-3.2, 1.45, -1.6);
      const wallR = new THREE.Mesh(bevelBox(4.0, 2.5, 0.36, 0.03), aluWallM);
      wallR.position.set(3.2, 1.45, -1.6);
      // Distant blue sky backdrop far behind the clouds
      const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshBasicMaterial({ color: "#2563eb" }));
      skyBack.position.set(0, 1.45, -9.5);
      // Heavy riveted square frame pulsing crimson stress warning at all 4 sharp 90° corners!
      const frameM = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.4, metalness: 0.6 });
      for (const [x, y, w, h] of [[0, 2.6, 2.55, 0.26], [0, 0.3, 2.55, 0.26], [-1.2, 1.45, 0.26, 2.55], [1.2, 1.45, 0.26, 2.55]] as Array<[number, number, number, number]>) {
        const bar = new THREE.Mesh(bevelBox(w, h, 0.26, 0.03), frameM);
        bar.position.set(x + vib, y, -1.36);
        stageRig.add(bar);
      }
      const pulse = 0.55 + Math.sin(globalF * 0.55) * 0.4;
      for (const [cx, cy] of [[-1.12, 2.52], [1.12, 2.52], [-1.12, 0.38], [1.12, 0.38]] as Array<[number, number]>) {
        const h = makeHaloSprite("#ef4444", 0.92 + pulse * 0.25, 0.65 * pulse);
        h.position.set(cx + vib, cy, -1.18);
        stageRig.add(h);
      }
      addAnimatedClouds(stageRig, globalF, { count: 6, zBase: -5.8, spreadX: 16, yBase: 0.75, speed: 0.34, tint: "#f1f5f9" });
      stageRig.add(wallTop, wallBot, wallL, wallR, skyBack, chars);
    }

    scene.add(stageRig);
    invalidate();
    return () => {
      scene.remove(stageRig);
      for (const ch of disposeChars) disposeCharacter(ch);
      stageRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, cam, config, globalF, isCutaway, mode, invalidate]);

  const gags: ComicGagSpec[] = useMemo(() => [
    { kind: "exclamation", pos: [-0.94, 3.05, 0.35], f0: F_CRACK_SNAP, f1: F_CRACK_SNAP + 24, scale: 0.9 },
    { kind: "impact_burst", pos: [-0.94, 3.0, 0.32], f0: F_CRACK_SNAP, f1: F_CRACK_SNAP + 12, scale: 0.95 },
    { kind: "impact_burst", pos: [-1.05, 1.55, 0.45], f0: F_SUITCASE_POP, f1: F_SUITCASE_POP + 12, scale: 0.95 },
    { kind: "dizzy_stars", pos: [-1.32, 2.02, 0.38], f0: F_SUITCASE_POP + 4, f1: FRAMES, scale: 0.82 },
  ], []);

  const showPoster = mode === "tarmac_day" || mode === "payoff_chaos";

  return (
    <>
      {isCutaway ? (
        <FuselageStressCutaway3D origin={[0, 0, 0]} f0={F_CUTAWAY_0} f1={F_PAYOFF_0} crackFrame={F_CRACK_SNAP} fps={FPS} />
      ) : (
        showPoster && (
          <NanoPosterStand pos={[-0.08, 0, -1.05]} rotY={0.0} scale={0.98} />
        )
      )}
      <ComicGagFX gags={gags} />
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const isDark = shot.mode === "sky_flight" || shot.mode === "cabin_pov" || shot.mode === "cutaway";
  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        stress_poster: { url: POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isDark ? "#1e3a8a" : "#6db3f2" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#1e3a8a" }} />}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
          camera={{ fov: formatFov(80, WIDTH, HEIGHT), near: 0.15, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={isDark ? "night_street" : "day_street"} />
          <StudioPostFX
            aoIntensity={0.65}
            aoRadius={0.5}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={isDark ? 0.3 : 0.22}
            bloomThreshold={1.2}
            saturation={1.08}
            contrast={1.1}
            vignette
            vignetteOffset={0.5}
            vignetteDarkness={isDark ? 0.16 : 0.1}
            exposure={isDark ? 1.06 : 0.96}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
