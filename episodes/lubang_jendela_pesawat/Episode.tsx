// Studio v7.7 - "Lubang Kecil Ini Penyelamat di Pesawat!"
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getGameTexture, GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  attachPrecisionGrip, buildAirlineSeatRow, buildHorizonBackdrop, buildRollingDrinkCart,
  buildVintageJetAirliner, buildWardrobeCharacter, ComicGagFX, D_SCALE, evalAutoActing,
  evalCharacterSiteLight, evalComicHop, formatFov, paintedPbrSurface, setupRicksLighting,
  type ComicGagSpec,
} from "../../src/kit";
import { buildBleedHoleCutaway3D, buildBleedWindow } from "../../src/kit/props/CabinWindowProps";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS, type StoryShot } from "./layout";

export const EPISODE_META = {
  title: "Lubang Kecil Ini Penyelamat di Pesawat!",
  frames: FRAMES, fps: FPS, width: WIDTH, height: HEIGHT,
};

/** 0..3 amount of junk stuck on the inner pane. */
function coverAt(f: number): number {
  if (f < 523) return 0;
  if (f < 578) return Math.min(1, (f - 523) / 42);
  if (f < 603) return 1 + Math.min(1, (f - 578) / 22);
  if (f < 1529) return 2 + Math.min(1, (f - 603) / 45);
  return Math.max(0, 3 * (1 - (f - 1529) / 60));
}

function addClouds(parent: THREE.Object3D, frame: number, z: number, y: number, n: number, spread: number, speed: number) {
  const mat = new THREE.MeshBasicMaterial({ color: "#f8fafc" });
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group();
    const s = 0.7 + (i % 3) * 0.3;
    for (const [dx, dy, r] of [[0, 0, 0.8], [0.8, 0.2, 0.55], [-0.75, 0.05, 0.5]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), mat);
      b.scale.set(1.4, 0.7, 0.6);
      b.position.set(dx * s, dy * s, 0);
      c.add(b);
    }
    c.position.set(-spread / 2 + ((i * spread) / n + frame * speed) % spread, y + (i % 3) * 0.9, z - (i % 2) * 2);
    parent.add(c);
  }
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.mode;
  const stage = shot.stage ?? 0;
  const solo = Boolean(shot.solo);

  useLayoutEffect(() => setupRicksLighting(scene, gl, { preset: mode === "cutaway" ? "dusk_dramatic" : "golden_hour", fogDensity: 0.0012 }), [scene, gl, mode]);

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.1;
  cam.far = 520;
  cam.lookAt(...cf.target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    const rig = new THREE.Group();
    const cast: THREE.Group[] = [];

    if (mode === "cutaway") {
      rig.add(buildBleedHoleCutaway3D(globalF, stage));
      addClouds(rig, globalF - shot.f0, -7, 0.2, 14, 34, 0.02);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 8), paintedPbrSurface("brushed_steel", [5, 3]));
      floor.position.set(0, 0.05, -1);
      rig.add(floor);
    } else if (mode === "flight") {
      const u = (globalF - shot.f0) / Math.max(1, shot.f1 - shot.f0);
      const plane = buildVintageJetAirliner(globalF, { squareWindows: false, scale: 1.2 });
      plane.position.set(-1 + u * 2, 2.1 + Math.sin(globalF * 0.2) * 0.2 + (shot.id === "climb" ? u * 0.8 : 0), 0);
      plane.scale.multiplyScalar(1.15);
      plane.rotation.set(Math.sin(globalF * (shot.id === "climb" ? 0.8 : 0.14)) * 0.05, 0.75, shot.id === "climb" ? 0.14 : 0);
      const horizon = buildHorizonBackdrop();
      horizon.position.y = -420;
      rig.add(plane, horizon);
      addClouds(rig, globalF, -9, -2, 20, 72, 0.3);
      addClouds(rig, globalF, 3, -4, 14, 60, 0.45);
    } else {
      const shake = globalF >= 694 && globalF < 760 ? Math.sin(globalF * 1.9) * 0.012 : 0;
      const win = buildBleedWindow(paintedPbrSurface("brushed_steel", [0.5, 0.5]), coverAt(globalF));
      win.position.set(shake, 0, -1.2);
      rig.add(win);
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ color: "#4aa3f0" }));
      sky.position.set(0, 1.5, -5.5);
      rig.add(sky);
      addClouds(rig, globalF - shot.f0, -3.6, 0.2, 11, 22, 0.015);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 8), paintedPbrSurface("platform_concrete", [4, 4]));
      floor.position.set(0, -0.1, 1.6);
      floor.receiveShadow = true;
      rig.add(floor);
      const bin = new THREE.Mesh(new THREE.BoxGeometry(6, 0.55, 0.8), new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.6 }));
      bin.position.set(0, 3.05, -0.8);
      rig.add(bin);

      const tex = getGameTexture("bleed_poster");
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: tex ? "#ffffff" : "#f2e5c6", map: tex ?? undefined }));
      poster.position.set(-1.28, 2.32, -1.17);
      rig.add(poster);

      if (!solo) {
        for (const sx of [-1.75, 1.75]) {
          const seat = buildAirlineSeatRow();
          seat.name = "fg_seat";
          seat.position.set(sx * 1.15, 0, 0.55);
          rig.add(seat);
        }
        if (globalF >= 322 && globalF < 403) {
          const cart = buildRollingDrinkCart(globalF);
          cart.position.set(2.1, 0, -0.75);
          rig.add(cart);
        }

        const chars = new THREE.Group();
        chars.scale.setScalar(D_SCALE);
        rig.add(chars);
        rig.updateMatrixWorld(true);
        const camD = chars.worldToLocal(cam.position.clone());
        const env: Env = { cam: [camD.x, camD.y, camD.z], light: [0.25, 0.85, 0.48], ...MOODS.day_street.character, site: evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] }) };

        const paxAct = evalAutoActing({
          role: "lead", frame: globalF, fps: FPS, seed: 2, words: WORDS,
          beats: [
            { f0: 0, mood: "shock" }, { f0: 230, mood: "panic" }, { f0: 497, mood: "angry" },
            { f0: 725, mood: "panic" }, { f0: 854, mood: "skeptical" }, { f0: 1029, mood: "thinking" },
            { f0: 1507, mood: "bugged" }, { f0: 1684, mood: "shock" },
          ],
        });
        const paxClip = globalF >= 322 && globalF < 403 ? "panic_run"
          : globalF >= 497 && globalF < 667 ? "inspect_lean"
          : globalF >= 1029 && globalF < 1100 ? "shrug_confused"
          : globalF >= 1507 && globalF < 1603 ? "facepalm" : "shock";
        const pax = buildWardrobeCharacter({
          wardrobe: "casual_modern", x: -0.95, y: evalComicHop(globalF, 322, 12, 0.22), z: -0.5, yaw: 0.45,
          clip: paxClip, frame: globalF, fps: FPS, seed: 2, env,
          face: paxAct.face, headTilt: paxAct.headTilt,
          faceCamera: 0.7,
        });

        const bapakAct = evalAutoActing({
          role: "secondary", frame: globalF, fps: FPS, seed: 4, reactionLagF: 4,
          beats: [
            { f0: 0, mood: "neutral" }, { f0: 403, mood: "laugh" }, { f0: 667, mood: "smug" },
            { f0: 854, mood: "laugh" }, { f0: 1029, mood: "smug" }, { f0: 1603, mood: "laugh" },
            { f0: 1649, mood: "shock" }, { f0: 1684, mood: "neutral" },
          ],
        });
        const bapak = buildWardrobeCharacter({
          wardrobe: "casual_commuter", x: 0.95, z: -0.5, yaw: -0.55,
          clip: globalF >= 951 && globalF < 1029 ? "point_explain" : "sip_coffee",
          frame: globalF, fps: FPS, seed: 4, env, face: bapakAct.face, faceCamera: 0.6,
        });
        attachPrecisionGrip(bapak.group, "mug", { hand: "R", frame: globalF });
        chars.add(pax.group, bapak.group);
        cast.push(pax.group, bapak.group);

        if (globalF >= 322 && globalF < 403) {
          const fa = buildWardrobeCharacter({
            wardrobe: "flight_attendant", x: 1.7, z: -0.8, yaw: -1.1, clip: "walk_cycle",
            frame: globalF, fps: FPS, seed: 5, env, lookAt: [-0.95, 1.4, -0.5],
          });
          chars.add(fa.group);
          cast.push(fa.group);
        }
      }

      // Coffee spill gag
      if (globalF >= 1649 && globalF < 1684) {
        const t = (globalF - 1649) / 30;
        const coffee = new THREE.MeshStandardMaterial({ color: "#6b3f1d", roughness: 0.3 });
        for (let i = 0; i < 12; i++) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 3) * 0.012, 8, 8), coffee);
          d.position.set(0.68 - t * (0.2 + (i % 4) * 0.12), Math.max(0.05, 1.15 + t * (1 + (i % 3) * 0.35) - 4.5 * t * t), -0.15 + (i % 5) * 0.04);
          rig.add(d);
        }
      }
    }

    scene.add(rig);
    invalidate();
    return () => {
      scene.remove(rig);
      for (const ch of cast) disposeCharacter(ch);
      rig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, cam, globalF, mode, stage, solo, shot.id, shot.f0, shot.f1, invalidate]);

  const gags: ComicGagSpec[] = useMemo(() => [
    { kind: "exclamation", pos: [-0.75, 2.3, -0.3], f0: 322, f1: 378, scale: 0.55 },
    { kind: "sweat_pop", pos: [-0.6, 2.05, -0.3], f0: 733, f1: 797, scale: 0.55 },
    { kind: "question", pos: [-0.65, 2.25, -0.3], f0: 1029, f1: 1069, scale: 0.55 },
    { kind: "impact_burst", pos: [0.7, 1.2, -0.1], f0: 1649, f1: 1665, scale: 0.6 },
  ], []);

  return mode === "cutaway" ? null : <ComicGagFX gags={gags} />;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const shot = evalActiveShots(SHOTS, globalF).primary as StoryShot;
  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return { ...base, textures: { ...(base.textures ?? {}), bleed_poster: { url: POSTER_URL, srgb: true, flipY: true } } };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#6db3f2" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#1e3a8a" }} />}>
        <ThreeCanvas
          width={WIDTH} height={HEIGHT} shadows
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
          camera={{ fov: formatFov(80, WIDTH, HEIGHT), near: 0.1, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood="day_street" />
          <StudioPostFX aoIntensity={0.68} bloomStrength={0.24} bloomThreshold={1.22} saturation={1.06} contrast={1.1}
            vignette vignetteOffset={0.5} vignetteDarkness={0.14} exposure={0.96} useOutputPass />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
