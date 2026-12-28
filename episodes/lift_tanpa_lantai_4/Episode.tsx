import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import { buildWardrobeCharacter, D_SCALE, evalAutoActing, evalAutoBodyClip } from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX, type SceneMood } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import {
  FLOOR_Y,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  WORDS,
  type SceneKey,
  type StoryShot,
} from "./layout";
import { buildButtonMacroPanel3D, buildJapanLobbyStage3D, buildShaftCutaway3D } from "./props";

export const EPISODE_META = {
  title: "Kenapa Lift Jepang Nggak Punya Lantai 4?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  if (
    sk === "macro_skip49" ||
    sk === "cutaway_homophone" ||
    sk === "cutaway_shaft" ||
    sk === "macro_3af" ||
    sk === "cutaway_fire" ||
    sk === "macro_modern"
  ) {
    return "dramatic_dark";
  }
  return "golden_hour";
}

function disposeNonShared(root: THREE.Object3D) {
  if (root.userData?.sharedAsset) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      if (mat && !mat.userData?.sharedAsset) {
        const sm = mat as THREE.MeshStandardMaterial;
        if (sm.map && !sm.map.userData?.sharedAsset) sm.map.dispose();
        if (sm.emissiveMap && !sm.emissiveMap.userData?.sharedAsset) sm.emissiveMap.dispose();
        mat.dispose();
      }
    }
  });
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = moodFor(shot.scene);
  const config = MOODS[mood];

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, mood, []);
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, mood === "dramatic_dark" ? 1.15 : 1.55);
    if (mood === "dramatic_dark") {
      scene.background = new THREE.Color("#0A1220");
      scene.fog = new THREE.FogExp2("#0A1220", 0.012);
    }
    const rim = new THREE.DirectionalLight(
      mood === "dramatic_dark" ? "#38BDF8" : "#FFE8B6",
      mood === "dramatic_dark" ? 1.25 : 0.9
    );
    rim.position.set(-18, 16, 18);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const o of added) scene.remove(o);
    };
  }, [scene, gl, mood]);

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 420;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    const stage = new THREE.Group();
    const lf = Math.max(0, globalF - shot.f0);
    const df = Math.max(1, shot.f1 - shot.f0);
    const u = Math.min(1, lf / df);

    if (shot.scene === "macro_skip49") {
      stage.add(buildButtonMacroPanel3D({ mode: "skip_4_9", timeF: globalF }));
    } else if (shot.scene === "macro_3af") {
      stage.add(buildButtonMacroPanel3D({ mode: "rename_3a_f", timeF: globalF }));
    } else if (shot.scene === "macro_modern") {
      stage.add(buildButtonMacroPanel3D({ mode: "modern_full", timeF: globalF }));
    } else if (shot.scene === "cutaway_homophone") {
      stage.add(buildShaftCutaway3D({ carProgress: 0, mode: "homophone", timeF: globalF }));
    } else if (shot.scene === "cutaway_shaft") {
      stage.add(buildShaftCutaway3D({ carProgress: u, mode: "tricks_shaft", timeF: globalF }));
    } else if (shot.scene === "cutaway_fire") {
      stage.add(buildShaftCutaway3D({ carProgress: 0.3 + u * 0.7, mode: "fire_code", timeF: globalF }));
    } else {
      const doorOpen = shot.scene === "lobby_ride" ? 0.92 : shot.scene === "lobby_satpam" ? u * 0.55 : 0.0;
      const floorLabel = shot.scene === "lobby_ride" ? "↑ 5F" : "3 -> 5F";
      stage.add(
        buildJapanLobbyStage3D({
          doorOpen,
          floorLabel,
          panelMode: shot.scene === "lobby_ride" ? "skip49" : "skip4",
          timeF: globalF,
        })
      );
    }
    scene.add(stage);

    // Characters placed cleanly inside the Japanese lobby scenes
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const created: THREE.Group[] = [];

    if (
      shot.scene === "lobby_hook" ||
      shot.scene === "lobby_satpam" ||
      shot.scene === "lobby_ride" ||
      shot.scene === "lobby_loop"
    ) {
      const leadMood = shot.scene === "lobby_satpam" ? "shock" : shot.scene === "lobby_ride" ? "thinking" : "shock";
      const leadAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 7,
        words: WORDS,
        beats: [
          { f0: 0, mood: "shock" },
          { f0: 271, mood: "angry" },
          { f0: 656, mood: "thinking" },
          { f0: 1727, mood: "shock" },
        ],
      });
      const tx = shot.scene === "lobby_satpam" ? -0.95 : -0.78;
      const tz = shot.scene === "lobby_ride" ? -0.25 : 0.35;
      const leadClip = evalAutoBodyClip(leadMood, { speaking: shot.scene === "lobby_satpam", seed: 7 });
      const tourist = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: tx,
        y: FLOOR_Y,
        z: tz,
        yaw: shot.scene === "lobby_satpam" ? 0.55 : 0.38,
        clip: leadClip,
        frame: globalF,
        fps: FPS,
        seed: 7,
        env,
        face: leadAct.face,
        headTilt: leadAct.headTilt,
      });
      chars.add(tourist.group);
      created.push(tourist.group);

      if (shot.scene === "lobby_satpam" || shot.scene === "lobby_hook") {
        const staffAct = evalAutoActing({
          role: "secondary",
          frame: globalF,
          fps: FPS,
          seed: 14,
          words: WORDS,
          reactionLagF: 4,
          beats: [
            { f0: 0, mood: "smug" },
            { f0: 271, mood: "laugh" },
          ],
        });
        const staff = buildWardrobeCharacter({
          wardrobe: "police_tactical",
          x: 0.98,
          y: FLOOR_Y,
          z: -0.25,
          yaw: -0.45,
          clip: evalAutoBodyClip(shot.scene === "lobby_satpam" ? "smug" : "neutral", {
            speaking: false,
            seed: 14,
          }),
          frame: globalF,
          fps: FPS,
          seed: 14,
          env,
          face: staffAct.face,
          headTilt: staffAct.headTilt,
        });
        chars.add(staff.group);
        created.push(staff.group);
      }
    }

    scene.add(chars);
    invalidate();
    return () => {
      scene.remove(stage);
      disposeNonShared(stage);
      scene.remove(chars);
      for (const g of created) disposeCharacter(g);
    };
  }, [scene, cam, config, globalF, shot, invalidate]);

  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const shot = evalActiveShots(SHOTS, globalF).primary as StoryShot;
  const manifest = useMemo(() => getPresetAssetManifest("modern_metro_cafe"), []);
  const mood = moodFor(shot.scene);
  return (
    <AbsoluteFill style={{ backgroundColor: mood === "dramatic_dark" ? "#0A1220" : "#1E293B" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0A1220" }} />}>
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
          camera={{ fov: 80, near: 0.15, far: 420 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={mood} />
          <StudioPostFX
            aoIntensity={0.62}
            aoRadius={0.48}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.26}
            bloomThreshold={1.22}
            vignette
            vignetteOffset={0.48}
            vignetteDarkness={0.14}
            exposure={1.0}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
