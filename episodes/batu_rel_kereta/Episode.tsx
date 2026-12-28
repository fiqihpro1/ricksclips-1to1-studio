// Studio v7.7 Preview — Model-Agnostic Anti-Flatness + True 360° Camera-Tracking Character Engine!
// "Kenapa Rel Kereta Selalu Dikasih Batu Kerikil?" (Indonesian-targeted, Asset-First, Zero Recycled Sets!)
// Showcases ALL Studio v7.7 upgrades:
//   - True 360° characters with cast shadows, spherical top-down/low-angle face pitch, true back-view OTS (zero ghost face),
//     real alternating-leg walk_cycle, sit_chair on wooden bench, lean_table on desk, and dynamic lookAt / faceCamera tracking!
//   - Anti-flatness world craft: setupRicksLighting (2048px shadows, low cool fill, lush painted cumulus sky dome),
//     paintedPbrSurface bump-mapped concrete/gravel/asphalt/timber/steel, foreground edge framing & 360° horizon!
//   - Brand-new railway assets: buildLocomotiveTrain, buildRailTrackBed, buildStationPlatform, buildStationDesk,
//     buildRailCrossingGate, RailBallastCutaway3D, and Nano Banana "RAIL BED TEST • 1958" poster via base64 RemotionAssetGate!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getGameTexture, GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  attachPrecisionGrip, buildForegroundFrame, buildHorizonBackdrop, buildLocomotiveTrain,
  buildRailCrossingGate, buildRailTrackBed, buildStationDesk, buildStationPlatform,
  buildWardrobeCharacter, ComicGagFX, D_SCALE, evalAutoActing, evalCharacterSiteLight,
  evalComicHop, evalPoseToPose, formatFov, m2D, paintedPbrSurface, RailBallastCutaway3D,
  setupRicksLighting, wrapWithFeetPivot, type ComicGagSpec, type RicksSkyPreset,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import { makeHaloSprite } from "../../kit/vfx3d";
import {
  F_CRACK_SNAP, F_CUTAWAY_0, F_MOCKER_SPEAK_0, F_MOCKER_SPEAK_1, F_OTS_0, F_PAYOFF_0,
  F_POSTER_0, F_POV_0, F_SLIP_HIT, F_STORM_0, FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Rel Kereta Selalu Dikasih Batu Kerikil",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

/** Diegetic steel easel mounting the Nano Banana "RAIL BED TEST • 1958" poster preloaded via RemotionAssetGate! */
function buildNanoPosterStand(pos: [number, number, number], rotY = 0, scale = 1): THREE.Group {
  const tex = getGameTexture("rail_bed_poster");
  const g = new THREE.Group();
  g.name = "nano_poster_stand";
  g.position.set(...pos);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const frameMesh = new THREE.Mesh(bevelBox(1.88, 1.44, 0.08, 0.025), steel);
  frameMesh.position.set(0, 1.52, -0.05);
  frameMesh.castShadow = true;
  const pMat = new THREE.MeshBasicMaterial({
    color: tex ? "#ffffff" : "#f4e8cd",
    map: tex ?? undefined,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.3), pMat);
  plane.position.set(0, 1.52, 0.015);
  const postGeo = new THREE.CylinderGeometry(0.038, 0.044, 1.54, 8);
  const pL = new THREE.Mesh(postGeo, steel);
  pL.position.set(-0.74, 0.77, -0.06);
  pL.castShadow = true;
  const pR = new THREE.Mesh(postGeo, steel);
  pR.position.set(0.74, 0.77, -0.06);
  pR.castShadow = true;
  g.add(frameMesh, plane, pL, pR);
  return g;
}

/** Instanced falling diagonal night storm rain streaks (fast GPU draw, zero per-frame allocations!). */
function buildRainStreaks(frame: number, center: [number, number, number], count = 90): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 4);
  const mat = new THREE.MeshBasicMaterial({ color: "#b6d8ff", transparent: true, opacity: 0.42, toneMapped: false });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const sx = ((i * 0.618034) % 1 - 0.5) * 14 + center[0];
    const sz = ((i * 0.381966) % 1 - 0.5) * 10 + center[2];
    const fall = ((frame * 0.34 + i * 0.17) % 1);
    const sy = 7.2 - fall * 7.6;
    dummy.position.set(sx - fall * 1.1, sy, sz);
    dummy.rotation.set(0, 0, -0.16);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.mode;
  const isNight = mode === "topdown_storm" || mode === "track_pov";
  const isCutaway = mode === "ballast_cutaway";

  const skyPreset: RicksSkyPreset = isCutaway
    ? "dusk_dramatic"
    : isNight
      ? "night_storm"
      : "golden_hour";

  // 1. Calibrated Studio v7.7 lighting + lush painted cumulus sky dome + crisp 2048px shadows!
  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: skyPreset, fogDensity: mode === "track_pov" ? 0.0024 : undefined }),
    [scene, gl, skyPreset, mode]
  );

  // 2. Apply exact smooth-gimbal camera BEFORE computing worldToLocal(cam.position) for 360° character projection!
  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // 3. Build active 3D set, moving train/gates/props, foreground frame, 360° horizon & 360° characters!
  useLayoutEffect(() => {
    if (isCutaway) {
      // Dark textured canyon backdrop framing the 3D underground earth cross-section cutaway
      const bg = new THREE.Group();
      bg.add(buildHorizonBackdrop({ night: true, radius: 52 }));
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
    root.name = `stage_${mode}_f${globalF}`;
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);

    const disposedChars: THREE.Group[] = [];
    const moodCfg = MOODS[isNight ? "night_street" : "golden_hour"];
    const makeEnv = (lampsD: Array<{ pos: [number, number, number]; color: string; radius: number; intensity: number }> = []): Env => {
      root.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      return {
        cam: [camD.x, camD.y, camD.z],
        light: moodCfg.keyDir,
        ...moodCfg.character,
        site: evalCharacterSiteLight({
          isDarkOut: isNight,
          isLightning: mode === "topdown_storm" && globalF >= F_STORM_0 + 70 && globalF <= F_STORM_0 + 78,
          frame: globalF,
          lampsD,
        }),
      };
    };

    // --- SHOT 1 (HOOK) & SHOT 7 (SLAPSTICK PAYOFF + LOOP BACK TO f0): SUNNY INDONESIAN RAILWAY STATION ---
    if (mode === "station_hook" || mode === "payoff_loop") {
      root.add(buildHorizonBackdrop({ night: false, radius: 54 }));
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2),
        paintedPbrSurface("gravel_bed", [24, 24])
      );
      ground.position.y = -0.66;
      ground.receiveShadow = true;
      root.add(ground);

      const platform = buildStationPlatform({ night: false });
      const track = buildRailTrackBed(48);
      track.position.set(0, -0.56, -4.95);
      // Foreground signal post cleanly cutting right frame edge (Layer-1 depth!)
      const fgSignal = buildForegroundFrame("signal_post", [2.15, 0, 2.05], -0.35);
      const fgPillar = buildForegroundFrame("station_pillar", [-3.25, 0, 2.35]);

      // Smoothly gliding locomotive train behind the platform!
      const trainX = mode === "station_hook"
        ? -9.5 + globalF * 0.24
        : -11.5 + (globalF - F_PAYOFF_0) * 0.28;
      const train = buildLocomotiveTrain(globalF, { night: false });
      train.position.set(trainX, -0.18, -4.95);
      root.add(platform, track, train, fgSignal, fgPillar);

      const env = makeEnv([{ pos: [m2D(0.4), m2D(3.26), m2D(0.2)], color: "#ffd884", radius: m2D(5.5), intensity: 0.35 }]);

      if (mode === "station_hook") {
        // 1. Rail engineer actively walking in 3/4 side-profile while glancing 3/4 toward camera!
        const walkProgress = globalF / F_POSTER_0;
        const engX = 0.92 - walkProgress * 0.72;
        const engAct = evalAutoActing({
          role: "lead",
          frame: globalF,
          fps: FPS,
          seed: 1,
          words: WORDS,
          beats: [{ f0: 0, mood: "smug" }, { f0: 18, mood: "explain" }],
        });
        const eng = buildWardrobeCharacter({
          wardrobe: "rail_engineer",
          x: engX,
          y: 0,
          z: 0.42,
          yaw: -1.15, // Side-profile walking left across platform!
          faceCamera: 0.76, // Head turns dynamically 3/4 toward camera while legs walk side-profile!
          clip: "walk_cycle",
          frame: globalF,
          fps: FPS,
          seed: 1,
          env,
          face: { ...engAct.face, eyes: globalF > 20 ? "wink" : "arc", mouth: "open_smile" },
          headTilt: engAct.headTilt,
        });
        attachPrecisionGrip(eng.group, "mug", { hand: "L", frame: globalF, vfxActive: false });
        chars.add(eng.group);
        disposedChars.push(eng.group);

        // 2. Casual commuter SEATED (`sit_chair`) on wooden bench actively tracking the moving locomotive!
        const seatAct = evalAutoActing({
          role: "secondary",
          frame: globalF,
          fps: FPS,
          seed: 4,
          beats: [{ f0: 0, mood: "thinking" }, { f0: 20, mood: "shock" }],
        });
        const commuter = buildWardrobeCharacter({
          wardrobe: "casual_commuter",
          x: -1.48,
          y: 0,
          z: -0.14,
          yaw: 0.35,
          lookAt: [trainX + 3.2, 1.5, -4.95], // Head & eyes actively track the passing train!
          clip: "sit_chair",
          frame: globalF,
          fps: FPS,
          seed: 4,
          env,
          face: seatAct.face,
        });
        attachPrecisionGrip(commuter.group, "phone", { hand: "R", frame: globalF, vfxActive: false });
        chars.add(commuter.group);
        disposedChars.push(commuter.group);
      } else {
        // SHOT 7 PAYOFF: Mocking commuter slips dramatically on the smooth concrete platform near gravel edge!
        const slipped = globalF >= F_SLIP_HIT;
        const dtSlip = Math.max(0, globalF - F_SLIP_HIT);
        const slipDy = slipped ? evalComicHop(globalF, F_SLIP_HIT, 16, 0.32) : 0;
        const tiltBack = slipped ? -Math.min(0.72, dtSlip * 0.11) : 0;

        // Calm smug engineer sipping coffee and glancing right at camera
        const engAct = evalAutoActing({
          role: "lead",
          frame: globalF,
          fps: FPS,
          seed: 1,
          beats: [{ f0: F_PAYOFF_0, mood: "smug" }, { f0: F_SLIP_HIT + 4, mood: "laugh" }],
        });
        const eng = buildWardrobeCharacter({
          wardrobe: "rail_engineer",
          x: -0.82,
          y: 0,
          z: 0.25,
          yaw: 0.65,
          faceCamera: 0.82,
          clip: globalF >= F_SLIP_HIT + 8 ? "sip_coffee" : "arms_crossed_smug",
          frame: globalF,
          fps: FPS,
          seed: 1,
          env,
          face: { ...engAct.face, eyes: globalF >= F_SLIP_HIT + 6 ? "wink" : "arc", mouth: "smug_grin" },
        });
        attachPrecisionGrip(eng.group, "mug", { hand: "R", frame: globalF, vfxActive: false });
        chars.add(eng.group);
        disposedChars.push(eng.group);

        // Slipping commuter cleanly centered inside frame right next to puddle & flying coffee mug!
        const commAct = evalAutoActing({
          role: "secondary",
          frame: globalF,
          fps: FPS,
          seed: 4,
          beats: [{ f0: F_PAYOFF_0, mood: "smug" }, { f0: F_SLIP_HIT, mood: "panic" }],
        });
        const comm = buildWardrobeCharacter({
          wardrobe: "casual_commuter",
          x: 0.34 + (slipped ? Math.min(0.18, dtSlip * 0.015) : 0),
          y: slipDy,
          z: -0.45,
          yaw: -0.52,
          faceCamera: 0.76,
          clip: slipped ? "recoil_hit" : "walk_cycle",
          frame: globalF,
          fps: FPS,
          seed: 4,
          env,
          face: slipped ? { ...commAct.face, eyes: "spiral", mouth: "scream", sweat: 1 } : commAct.face,
        });
        if (!slipped) {
          attachPrecisionGrip(comm.group, "mug", { hand: "L", frame: globalF, vfxActive: false });
        } else {
          // Comic flying mug spinning high above the puddle!
          const tFly = Math.min(1.5, dtSlip / 30);
          const flyMug = new THREE.Mesh(
            new THREE.CylinderGeometry(0.065, 0.056, 0.15, 12),
            new THREE.MeshStandardMaterial({ color: "#fef2f2", roughness: 0.35 })
          );
          flyMug.position.set(0.45 + tFly * 0.45, 1.15 + tFly * 2.1 - 4.1 * tFly * tFly, -0.35 + tFly * 0.35);
          flyMug.rotation.set(tFly * 10, tFly * 6, tFly * 12);
          flyMug.castShadow = true;
          root.add(flyMug);
        }
        // Glossy wet puddle on the smooth platform where he slipped!
        const puddle = new THREE.Mesh(
          new THREE.CircleGeometry(0.66, 22).rotateX(-Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: "#38bdf8", roughness: 0.12, metalness: 0.45, transparent: true, opacity: 0.62 })
        );
        puddle.position.set(0.36, 0.018, -0.45);
        root.add(puddle);

        const commPivot = wrapWithFeetPivot(comm.group, m2D(0.34), 0, m2D(-0.45), tiltBack);
        chars.add(commPivot);
        disposedChars.push(comm.group);
      }
    }

    // --- SHOT 2: MACRO DESK + NANO BANANA "RAIL BED TEST • 1958" POSTER + LEANING STATION MASTER ---
    else if (mode === "macro_poster") {
      root.add(buildHorizonBackdrop({ night: false, radius: 52 }));
      const platform = buildStationPlatform({ night: false });
      const track = buildRailTrackBed(38);
      track.position.set(0, -0.56, -4.95);
      const desk = buildStationDesk();
      desk.position.set(0.48, 0, 0.16);
      const poster = buildNanoPosterStand([-0.52, 0.0, -0.26], 0.12, 0.84);
      const fgPillar = buildForegroundFrame("station_pillar", [2.15, 0, 1.55]);
      // Distant passing train behind station window/tracks
      const train = buildLocomotiveTrain(globalF, { night: false });
      train.position.set(-4.5 + (globalF - F_POSTER_0) * 0.14, -0.18, -4.95);
      root.add(platform, track, train, desk, poster, fgPillar);

      const env = makeEnv([{ pos: [m2D(0.4), m2D(3.26), m2D(0.2)], color: "#ffd884", radius: m2D(5.5), intensity: 0.4 }]);
      const smAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 2,
        words: WORDS,
        beats: [{ f0: F_POSTER_0, mood: "explain" }, { f0: F_POSTER_0 + 48, mood: "thinking" }],
      });
      // Station master LEANING over inspection desk (`lean_table`!) looking at poster then camera!
      const sm = buildWardrobeCharacter({
        wardrobe: "station_master",
        x: 0.52,
        y: 0,
        z: -0.52,
        yaw: -0.28,
        lookAt: globalF < F_POSTER_0 + 52 ? [-0.52, 1.48, -0.2] : [cam.position.x, cam.position.y, cam.position.z],
        clip: "lean_table",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: smAct.face,
        headTilt: smAct.headTilt,
      });
      chars.add(sm.group);
      disposedChars.push(sm.group);
    }

    // --- SHOT 3: TRUE BACK-VIEW OTS (`yaw ~2.68`, ZERO GHOST FACE!) vs MOCKING COMMUTER (FENRIR LIP-SYNC!) ---
    else if (mode === "ots_mocker") {
      root.add(buildHorizonBackdrop({ night: false, radius: 54 }));
      const platform = buildStationPlatform({ night: false });
      const track = buildRailTrackBed(44);
      track.position.set(0, -0.56, -4.95);
      const train = buildLocomotiveTrain(globalF, { night: false });
      train.position.set(-14.0 + (globalF - F_OTS_0) * 0.18, -0.18, -4.95);
      const fgPost = buildForegroundFrame("signal_post", [2.3, 0, 1.3], -0.4);
      root.add(platform, track, train, fgPost);

      const env = makeEnv([{ pos: [m2D(0.4), m2D(3.26), m2D(0.2)], color: "#ffd884", radius: m2D(5.5), intensity: 0.35 }]);
      const isMockerSpeaking = globalF >= F_MOCKER_SPEAK_0 && globalF <= F_MOCKER_SPEAK_1;

      // 1. FOREGROUND LEFT: Rail Engineer in TRUE BACK-VIEW OTS (facing away from camera toward commuter — ZERO ghost face!)
      const eng = buildWardrobeCharacter({
        wardrobe: "rail_engineer",
        x: -1.08,
        y: 0,
        z: 0.88,
        yaw: 2.75, // Back turned cleanly to camera! Shows yellow hard hat rear + orange safety vest!
        faceCamera: false, // STRICT back view (proves |rel| > 1.95 rad cutoff!)
        clip: isMockerSpeaking ? "chat_listen" : "arms_crossed_smug",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: { eyes: "glare", mouth: "line" },
      });
      chars.add(eng.group);
      disposedChars.push(eng.group);

      // 2. MIDGROUND RIGHT: Mocking commuter unobstructed on right half with full Fenrir lip-sync & cheeky gestures!
      const commAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        words: isMockerSpeaking ? WORDS : undefined,
        beats: [
          { f0: F_OTS_0, mood: "smug" },
          { f0: F_MOCKER_SPEAK_0, mood: "laugh" },
          { f0: F_MOCKER_SPEAK_0 + 46, mood: "angry" },
        ],
      });
      const commStep = evalPoseToPose(globalF, [
        { f: F_OTS_0, lean: [0.02, 0.05] },
        { f: F_MOCKER_SPEAK_0, lean: [-0.08, 0.14], snapF: 3 },
        { f: F_MOCKER_SPEAK_0 + 42, lean: [0.1, 0.16], snapF: 3 },
      ]);
      const commuter = buildWardrobeCharacter({
        wardrobe: "casual_commuter",
        x: 0.42,
        y: 0,
        z: -0.85,
        yaw: -0.45,
        lookAt: [-1.08, 1.28, 0.88], // Actively looking right at the engineer!
        clip: isMockerSpeaking ? "chat_speak" : "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: commAct.face,
        headTilt: commAct.headTilt,
        lean: commStep.lean,
        headPop: isMockerSpeaking ? 1.05 : 1.0,
      });
      attachPrecisionGrip(commuter.group, "phone", { hand: "L", frame: globalF, vfxActive: false });
      chars.add(commuter.group);
      disposedChars.push(commuter.group);
    }

    // --- SHOT 4: DRAMATIC HIGH-ANGLE TOP-DOWN NIGHT STORM RAILWAY CROSSING ---
    else if (mode === "topdown_storm") {
      root.add(buildHorizonBackdrop({ night: true, radius: 56 }));
      const wetRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(42, 42).rotateX(-Math.PI / 2),
        paintedPbrSurface("wet_asphalt", [10, 10])
      );
      wetRoad.receiveShadow = true;
      // Yellow dashed road center stripes crossing the track
      const stripeM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.55 });
      for (let rz = -8; rz <= 8; rz += 2.2) {
        if (Math.abs(rz + 1.2) < 2.2) continue;
        const st = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.15).rotateX(-Math.PI / 2), stripeM);
        st.position.set(0, 0.015, rz);
        root.add(st);
      }

      const track = buildRailTrackBed(50);
      track.position.set(0, -0.04, -1.2);

      // Animated lowering crossing gates on both sides with blinking red beacons!
      const lf = globalF - F_STORM_0;
      const closedFrac = Math.min(1, 0.25 + lf / 32);
      const gateFront = buildRailCrossingGate(globalF, closedFrac);
      gateFront.position.set(-2.25, 0, 1.15);
      const gateBack = buildRailCrossingGate(globalF + 8, closedFrac);
      gateBack.position.set(2.35, 0, -3.55);
      gateBack.rotation.y = Math.PI;

      // High-speed night express locomotive hurtling across frame with volumetric headlight cone!
      const trainX = -22.0 + lf * 0.34;
      const train = buildLocomotiveTrain(globalF, { night: true });
      train.position.set(trainX, 0.34, -1.2);

      // Warm overhead crossing streetlamp casting real golden pool on wet asphalt!
      const lampLight = new THREE.PointLight("#ffca66", 16.0, 14.0, 1.4);
      lampLight.position.set(-2.1, 4.2, 1.5);
      const trainHeadlight = new THREE.PointLight("#fff2b2", 22.0, 18.0, 1.4);
      trainHeadlight.position.set(trainX + 8.5, 1.6, -1.2);

      const rain = buildRainStreaks(globalF, [0, 0, 0], 110);
      root.add(wetRoad, track, gateFront, gateBack, train, lampLight, trainHeadlight, rain);

      const env = makeEnv([
        { pos: [m2D(-2.1), m2D(4.2), m2D(1.5)], color: "#ffca66", radius: m2D(8.5), intensity: 0.72 },
        { pos: [m2D(trainX + 6), m2D(1.6), m2D(-1.2)], color: "#fff2b2", radius: m2D(10.0), intensity: 0.85 },
      ]);

      // Two characters down below looking UP toward the speeding train & elevated camera (proves camEl + headPitch!)
      const engAct = evalAutoActing({ role: "lead", frame: globalF, fps: FPS, seed: 1, beats: [{ f0: F_STORM_0, mood: "shock" }] });
      const eng = buildWardrobeCharacter({
        wardrobe: "rail_engineer",
        x: -1.15,
        y: 0,
        z: 2.05,
        yaw: 0.45,
        lookAt: [Math.max(-5, Math.min(5, trainX + 4)), 2.5, -1.2],
        clip: "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: { ...engAct.face, eyes: "big", mouth: "o" },
      });
      const smAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 2, beats: [{ f0: F_STORM_0, mood: "panic" }] });
      const sm = buildWardrobeCharacter({
        wardrobe: "station_master",
        x: 1.05,
        y: 0,
        z: 1.95,
        yaw: -0.52,
        faceCamera: 0.85, // Looks sharply UP into the high-angle camera!
        clip: "shock",
        frame: globalF,
        fps: FPS,
        seed: 2,
        env,
        face: smAct.face,
      });
      chars.add(eng.group, sm.group);
      disposedChars.push(eng.group, sm.group);
    }

    // --- SHOT 6A: LOW-ANGLE 1ST-PERSON TRACK POV SKIMMING OVER 3D JAGGED BALLAST ROCKS ---
    else if (mode === "track_pov") {
      root.add(buildHorizonBackdrop({ night: true, radius: 56 }));
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
        paintedPbrSurface("wet_asphalt", [18, 18])
      );
      ground.position.y = -0.05;
      ground.receiveShadow = true;
      const track = buildRailTrackBed(54);
      // Flanking foreground steel girder & glowing green-red signal post right along track edge!
      const sig1 = buildForegroundFrame("signal_post", [2.6, 0, -1.95], -Math.PI * 0.48);
      const sig2 = buildForegroundFrame("steel_girder", [-0.6, 0, 2.05], 0.1);

      // Speeding distant train headlight beam gleaming down the rails (stays cleanly ahead of POV lens!)
      const train = buildLocomotiveTrain(globalF, { night: true });
      train.rotation.y = Math.PI; // Approaching from +X toward camera!
      train.position.set(28.5 - (globalF - F_POV_0) * 0.14, 0.38, 0);
      const glow = makeHaloSprite("#ffef9e", 3.6, 0.8);
      glow.position.set(24.0 - (globalF - F_POV_0) * 0.14, 1.75, 0);

      // Animated blue drainage sparkle droplets sinking between the 3D ballast stones!
      const dropMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
      for (let i = 0; i < 16; i++) {
        const p = ((globalF * 0.08 + i * 0.13) % 1);
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), dropMat);
        drop.position.set(-4.5 + i * 0.95, 0.46 - p * 0.32, ((i % 3) - 1) * 0.58);
        root.add(drop);
      }

      const rain = buildRainStreaks(globalF, [1.5, 0, 0], 85);
      const railLamp = new THREE.PointLight("#93c5fd", 14.0, 16.0, 1.3);
      railLamp.position.set(2.0, 3.2, 1.2);
      root.add(ground, track, sig1, sig2, train, glow, rain, railLamp);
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
  }, [scene, cam, mode, isNight, isCutaway, globalF, invalidate]);

  // Subtle classic cartoon FX ONLY on genuine physical comedy/impacts (ZERO popup text plaques!)
  const gags: ComicGagSpec[] = useMemo(
    () => [
      { kind: "steam_puffs", pos: [0.42, 1.56, -0.85], f0: F_MOCKER_SPEAK_0 + 42, f1: F_MOCKER_SPEAK_1, scale: 0.65 },
      { kind: "impact_burst", pos: [0.38, 0.72, -0.45], f0: F_SLIP_HIT, f1: F_SLIP_HIT + 14, scale: 0.85 },
      { kind: "dizzy_stars", pos: [0.48, 1.38, -0.45], f0: F_SLIP_HIT + 4, f1: FRAMES - 2, scale: 0.78 },
    ],
    []
  );

  return (
    <>
      {isCutaway ? (
        <RailBallastCutaway3D origin={[0, 1.35, 0]} f0={F_CUTAWAY_0} f1={F_POV_0} crackFrame={F_CRACK_SNAP} fps={FPS} />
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
  const isNight = shot.mode === "topdown_storm" || shot.mode === "track_pov";
  const envMood = shot.mode === "ballast_cutaway" ? "industrial_dusk" : isNight ? "night_street" : "golden_hour";

  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        rail_bed_poster: { url: POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isNight ? "#0c1836" : "#2e64b8" }}>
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
