import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import { buildWardrobeCharacter, D_SCALE, evalAutoActing } from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX, type SceneMood } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { Sea } from "../../kit/sea";
import { buildAeroBridge3D, buildBayPierStage3D, buildWindGusts3D, buildWindTunnelCutaway3D } from "../jembatan_angin_90m/props";
import { buildWindTunnelDuctFrame3D } from "../tiga_proyek_miliaran/props";
import { FPS, FRAMES, HEIGHT, PIER_Y, SHOTS, WIDTH, WORDS, type SceneKey, type ShortShot } from "./layout";

export const EPISODE_META = {
  title: "Kenapa Jembatan 1940 Kalah Angin?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  if (sk === "tac_cutaway_flutter" || sk === "tac_cutaway_vented") return "dramatic_dark";
  return sk === "tac_fixed" ? "rooftop_day" : "industrial_dusk";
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
  const needsSea = !shot.scene.startsWith("tac_cutaway");

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, mood, []);
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, mood === "dramatic_dark" ? 1.05 : 1.45);
    const rim = new THREE.DirectionalLight(mood === "dramatic_dark" ? "#38BDF8" : "#FFE8B6", 0.95);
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
    if (!needsSea) return;
    scene.add(seaObj.holder);
    const isDay = mood === "rooftop_day";
    seaObj.sea.update(globalF / FPS, cam, {
      sun: new THREE.Vector3(0.45, isDay ? 0.6 : 0.22, -0.85).normalize(),
      sunCol: isDay ? "#FFF4D9" : "#FFBC7B",
      near: isDay ? "#176B87" : "#1B445E",
      far: isDay ? "#0F4C6E" : "#152B44",
      crest: "#66C5D6",
      sky: config.skyTop,
      horizon: config.horizon,
      foam: "#E2F4FF",
      stroke: 0.72,
      sunGlint: isDay ? 0.7 : 0.9,
      fog: config.horizon,
      fogD: [45, 210],
      warm: isDay ? 0.15 : 0.55,
    });
    return () => { scene.remove(seaObj.holder); };
  }, [needsSea, scene, seaObj, globalF, cam, mood, config]);

  useLayoutEffect(() => {
    const stage = new THREE.Group();
    const created: THREE.Group[] = [];
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };

    if (shot.scene === "tac_cutaway_flutter" || shot.scene === "tac_cutaway_vented") {
      const vented = shot.scene === "tac_cutaway_vented";
      stage.add(buildWindTunnelDuctFrame3D({ vented }));
      const wt = buildWindTunnelCutaway3D({ mode: vented ? "vented" : "flutter", timeF: globalF, scale: 2.55 });
      wt.position.set(0, 0.3, 0);
      stage.add(wt);
    } else {
      stage.add(buildBayPierStage3D());
      const colFrac = shot.scene === "tac_collapse" ? Math.min(1, Math.max(0, (globalF - shot.f0) / Math.max(1, shot.f1 - shot.f0))) : 0;
      const mode = shot.scene === "tac_calm" ? "ripple" : shot.scene === "tac_gertie" ? "flutter" : shot.scene === "tac_collapse" ? "collapse" : "vented_fixed";
      const bridge = buildAeroBridge3D({ mode, collapseFrac: colFrac, flyingCoffee: shot.scene === "tac_gertie", timeF: globalF });
      bridge.position.set(0, 0.25, -13.5);
      stage.add(bridge);
      if (shot.scene === "tac_gertie" || shot.scene === "tac_collapse") {
        const w = buildWindGusts3D(globalF, 1.0);
        w.position.set(0, 2.2, -13.5);
        stage.add(w);
      }
      const wAct = evalAutoActing({ role: "lead", frame: globalF, fps: FPS, seed: 33, words: WORDS, beats: [{ f0: shot.f0, mood: shot.scene === "tac_fixed" ? "smug" : "panic" }] });
      const iAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 44, words: WORDS, beats: [{ f0: shot.f0, mood: shot.scene === "tac_fixed" ? "smug" : "thinking" }] });
      const warga = buildWardrobeCharacter({ wardrobe: "casual_modern", x: -2.0, y: PIER_Y, z: -0.35, yaw: 0.72, clip: "shock", frame: globalF, fps: FPS, seed: 33, env, face: wAct.face, headTilt: wAct.headTilt });
      const ins = buildWardrobeCharacter({ wardrobe: "police_tactical", x: 2.05, y: PIER_Y, z: -0.35, yaw: -0.72, clip: "chat_speak", frame: globalF, fps: FPS, seed: 44, env, face: iAct.face, headTilt: iAct.headTilt });
      chars.add(warga.group, ins.group);
      created.push(warga.group, ins.group);
    }

    scene.add(stage, chars);
    invalidate();
    return () => {
      scene.remove(stage); disposeNonShared(stage);
      scene.remove(chars); for (const g of created) disposeCharacter(g);
    };
  }, [scene, cam, config, globalF, shot, invalidate]);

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
