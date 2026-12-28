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
import {
  buildEastcheapStreetStage3D,
  buildJaguarCar3D,
  buildSolarRayCutaway3D,
  buildWalkieTalkieTower3D,
} from "../tiga_proyek_miliaran/props";
import { FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS, type SceneKey, type ShortShot } from "./layout";

export const EPISODE_META = {
  title: "Gedung 4 Triliun Lelehkan Mobil!",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  return sk === "lon_cutaway" || sk === "lon_cutaway_fins" ? "dramatic_dark" : "golden_hour";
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
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, mood === "dramatic_dark" ? 1.05 : 1.45);
    const rim = new THREE.DirectionalLight(mood === "dramatic_dark" ? "#38BDF8" : "#FFE8B6", mood === "dramatic_dark" ? 1.15 : 0.85);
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

  useLayoutEffect(() => {
    const stage = new THREE.Group();
    const t = globalF / FPS;
    if (shot.scene === "lon_cutaway" || shot.scene === "lon_cutaway_fins") {
      stage.add(buildSolarRayCutaway3D({ timeF: globalF, showFins: shot.scene === "lon_cutaway_fins" }));
    } else {
      const isFins = shot.scene === "lon_fins";
      const isSmoke = shot.scene === "lon_smoke";
      const isPark = shot.scene === "lon_park";
      const isMelt = shot.scene === "lon_melt";
      const isEgg = shot.scene === "lon_egg";
      stage.add(
        buildEastcheapStreetStage3D({
          hotspotIntensity: isFins ? 0.0 : isPark ? 0.45 : isSmoke ? 0.72 : 1.0,
          eggOn: isEgg,
          smokeT: t,
          barricadeOn: isFins,
        })
      );
      const tower = buildWalkieTalkieTower3D({
        finsOn: isFins,
        sunBeamIntensity: isFins ? 0.0 : isPark ? 0.45 : 0.95,
        timeF: globalF,
      });
      tower.position.set(0, 0, isFins ? -17.5 : -16.5);
      stage.add(tower);

      const meltVal = isFins ? 0.85 : isEgg ? 1.0 : isMelt ? 0.95 : isPark ? 0.08 : isSmoke ? 0.35 : 0.75;
      const car = buildJaguarCar3D({ meltFrac: meltVal, smokeT: t });
      car.position.set(0.5, 0, -1.3);
      car.rotation.y = -0.14;
      stage.add(car);
    }
    scene.add(stage);

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const created: THREE.Group[] = [];
    if (shot.scene === "lon_day" || shot.scene === "lon_smoke" || shot.scene === "lon_melt" || shot.scene === "lon_egg") {
      const act = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 11,
        words: WORDS,
        beats: [
          { f0: 0, mood: "shock" },
          { f0: 206, mood: "explain" },
          { f0: 682, mood: "panic" },
        ],
      });
      const cx = shot.scene === "lon_smoke" ? -1.45 : shot.scene === "lon_melt" ? -1.05 : -1.05;
      const cz = shot.scene === "lon_smoke" ? 0.85 : shot.scene === "lon_melt" ? 1.85 : 1.55;
      const built = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: cx,
        y: 0,
        z: cz,
        yaw: 0.42,
        clip: shot.scene === "lon_smoke" ? "chat_speak" : "shock",
        frame: globalF,
        fps: FPS,
        seed: 11,
        env,
        face: act.face,
        headTilt: act.headTilt,
      });
      chars.add(built.group);
      created.push(built.group);
    }
    scene.add(chars);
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
