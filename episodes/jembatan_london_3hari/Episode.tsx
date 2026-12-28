import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX, type SceneMood } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { Sea } from "../../kit/sea";
import { buildMillenniumBridge3D } from "../tiga_proyek_miliaran/props";
import { FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS, type SceneKey, type ShortShot } from "./layout";

export const EPISODE_META = {
  title: "Jembatan London Tutup 3 Hari!",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  return sk === "mil_dampers" ? "rooftop_day" : "evening_street";
}

function disposeNonShared(root: THREE.Object3D) {
  if (root.userData?.sharedAsset) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
  });
}

const Stage3D: React.FC<{ shot: ShortShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = moodFor(shot.scene);
  const config = MOODS[mood];

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, mood, []);
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, 1.45);
    const rim = new THREE.DirectionalLight("#FFE8B6", 0.9);
    rim.position.set(-22, 18, -24);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const o of added) scene.remove(o);
    };
  }, [scene, gl, mood]);

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos); cam.fov = cf.fov; cam.near = 0.15; cam.far = 420;
  cam.lookAt(...cf.target); if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  const seaObj = useMemo(() => {
    const holder = new THREE.Group();
    return { holder, sea: new Sea(holder) };
  }, []);

  useLayoutEffect(() => {
    scene.add(seaObj.holder);
    const isDay = mood === "rooftop_day";
    seaObj.sea.update(globalF / FPS, cam, {
      sun: new THREE.Vector3(0.45, isDay ? 0.6 : 0.22, -0.85).normalize(),
      sunCol: isDay ? "#FFF4D9" : "#FFBC7B",
      near: isDay ? "#176B87" : "#0E2942",
      far: isDay ? "#0F4C6E" : "#081726",
      crest: isDay ? "#66C5D6" : "#387899",
      sky: config.skyTop,
      horizon: config.horizon,
      foam: "#E2F4FF",
      stroke: 0.72,
      sunGlint: 0.85,
      fog: config.horizon,
      fogD: [45, 210],
      warm: isDay ? 0.15 : 0.55,
    });
    return () => { scene.remove(seaObj.holder); };
  }, [scene, seaObj, globalF, cam, mood, config]);

  useLayoutEffect(() => {
    const stage = new THREE.Group();
    stage.add(buildMillenniumBridge3D({
      timeF: globalF,
      swayAmp: shot.scene === "mil_sync" ? 0.72 : 0.48,
      syncFrac: shot.scene === "mil_sync" ? 1.0 : shot.scene === "mil_sway" ? Math.min(1, globalF / 700) : 0.2,
      dampersOn: shot.scene === "mil_dampers",
    }));
    scene.add(stage);
    invalidate();
    return () => { scene.remove(stage); disposeNonShared(stage); };
  }, [scene, globalF, shot, invalidate]);

  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const shot = evalActiveShots(SHOTS, globalF).primary as ShortShot;
  const manifest = useMemo(() => getPresetAssetManifest("modern_metro_cafe"), []);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0c1b2e" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
        <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }} camera={{ fov: 82, near: 0.15, far: 420 }} dpr={1}>
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={moodFor(shot.scene)} />
          <StudioPostFX aoIntensity={0.62} aoRadius={0.48} aoSamples={12} bloom={Boolean(shot.bloom)} bloomStrength={0.26} bloomThreshold={1.22} vignette vignetteOffset={0.48} vignetteDarkness={0.14} exposure={1.0} useOutputPass />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
