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
import {
  buildDurabilityScanner3D,
  buildImmigrationCounterStage3D,
  buildPassportQuadShowcase3D,
} from "./props";

export const EPISODE_META = {
  title: "Kenapa Warna Paspor Dunia Cuma Ada 4?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  if (
    sk === "cutaway_rainbow" ||
    sk === "cutaway_icao" ||
    sk === "cutaway_durability" ||
    sk === "cutaway_red_blue" ||
    sk === "cutaway_green_black"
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
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, mood === "dramatic_dark" ? 1.15 : 1.5);
    if (mood === "dramatic_dark") {
      scene.background = new THREE.Color("#0A1220");
      scene.fog = new THREE.FogExp2("#0A1220", 0.012);
    }
    const rim = new THREE.DirectionalLight(
      mood === "dramatic_dark" ? "#38BDF8" : "#FFE8B6",
      mood === "dramatic_dark" ? 1.25 : 0.85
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

    if (shot.scene === "cutaway_rainbow") {
      stage.add(buildPassportQuadShowcase3D({ mode: "rainbow_vs_4", timeF: globalF }));
    } else if (shot.scene === "cutaway_icao") {
      stage.add(buildPassportQuadShowcase3D({ mode: "icao_doc9303", timeF: globalF }));
    } else if (shot.scene === "cutaway_durability") {
      stage.add(buildDurabilityScanner3D({ scanU: u }));
    } else if (shot.scene === "cutaway_red_blue") {
      stage.add(buildPassportQuadShowcase3D({ mode: "red_blue", timeF: globalF }));
    } else if (shot.scene === "cutaway_green_black") {
      stage.add(buildPassportQuadShowcase3D({ mode: "green_black", timeF: globalF }));
    } else {
      stage.add(
        buildImmigrationCounterStage3D({
          showNeonJoke: shot.scene === "hall_neon",
          showIndoTosca: shot.scene === "hall_indo",
          timeF: globalF,
        })
      );
    }
    scene.add(stage);

    // Grounded Tourist & Immigration Officer inside the airport hall
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const created: THREE.Group[] = [];

    if (
      shot.scene === "hall_hook" ||
      shot.scene === "hall_neon" ||
      shot.scene === "hall_indo" ||
      shot.scene === "hall_loop"
    ) {
      const leadAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 5,
        words: WORDS,
        beats: [
          { f0: 0, mood: "shock" },
          { f0: 256, mood: "angry" },
          { f0: 1600, mood: "laugh" },
        ],
      });
      const tourist = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: -1.12,
        y: FLOOR_Y,
        z: 0.72,
        yaw: 0.42,
        clip: evalAutoBodyClip(shot.scene === "hall_neon" ? "shock" : "explain", {
          speaking: shot.scene === "hall_neon",
          seed: 5,
        }),
        frame: globalF,
        fps: FPS,
        seed: 5,
        env,
        face: leadAct.face,
        headTilt: leadAct.headTilt,
      });
      chars.add(tourist.group);
      created.push(tourist.group);

      const officerAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 12,
        words: WORDS,
        reactionLagF: 4,
        beats: [
          { f0: 0, mood: "smug" },
          { f0: 256, mood: "thinking" },
          { f0: 1600, mood: "smug" },
        ],
      });
      const officer = buildWardrobeCharacter({
        wardrobe: "police_tactical",
        x: 1.12,
        y: FLOOR_Y,
        z: 0.55,
        yaw: -0.45,
        clip: evalAutoBodyClip(shot.scene === "hall_indo" ? "smug" : "neutral", {
          speaking: shot.scene === "hall_indo",
          seed: 12,
        }),
        frame: globalF,
        fps: FPS,
        seed: 12,
        env,
        face: officerAct.face,
        headTilt: officerAct.headTilt,
      });
      chars.add(officer.group);
      created.push(officer.group);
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
