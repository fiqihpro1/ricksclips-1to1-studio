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
  buildControlRoomStage3D,
  buildLaunchPadStage3D,
  buildOverflowCutaway3D,
} from "./props";

export const EPISODE_META = {
  title: "1 Salah Ketik, Roket 5 Triliun Meledak!",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodFor(sk: SceneKey): SceneMood {
  if (sk === "cutaway_compare" || sk === "cutaway_bucket" || sk === "cutaway_crash") {
    return "dramatic_dark";
  }
  if (sk === "ctrl_normal" || sk === "ctrl_alarm" || sk === "ctrl_satellites" || sk === "ctrl_gag") {
    return "scifi_hangar";
  }
  if (sk === "pad_explode_hook" || sk === "pad_explode_climax") {
    return "rooftop_sunset";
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
      scene.background = new THREE.Color("#09111E");
      scene.fog = new THREE.FogExp2("#09111E", 0.012);
    }
    const rim = new THREE.DirectionalLight(
      mood === "dramatic_dark" ? "#38BDF8" : mood === "scifi_hangar" ? "#60A5FA" : "#FFE8B6",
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

    if (shot.scene === "cutaway_compare") {
      stage.add(buildOverflowCutaway3D({ mode: "compare_code", u, timeF: globalF }));
    } else if (shot.scene === "cutaway_bucket") {
      stage.add(buildOverflowCutaway3D({ mode: "overflow_bucket", u, timeF: globalF }));
    } else if (shot.scene === "cutaway_crash") {
      stage.add(buildOverflowCutaway3D({ mode: "dual_crash", u, timeF: globalF }));
    } else if (
      shot.scene === "ctrl_normal" ||
      shot.scene === "ctrl_alarm" ||
      shot.scene === "ctrl_satellites" ||
      shot.scene === "ctrl_gag"
    ) {
      stage.add(
        buildControlRoomStage3D({
          alertMode:
            shot.scene === "ctrl_alarm"
              ? "red_alarm"
              : shot.scene === "ctrl_satellites"
                ? "satellites"
                : "normal",
          timeF: globalF,
        })
      );
    } else if (shot.scene === "pad_countdown") {
      const secLeft = globalF < 14 ? "T-03" : globalF < 26 ? "T-02" : "T-01";
      stage.add(
        buildLaunchPadStage3D({
          rocketY: 0.86,
          thrust: 0.35 + u * 0.5,
          explodeFrac: 0,
          countdownLabel: secLeft,
          timeF: globalF,
        })
      );
    } else if (shot.scene === "pad_liftoff") {
      stage.add(
        buildLaunchPadStage3D({
          rocketY: 0.86 + u * 2.8,
          thrust: 1.0,
          explodeFrac: 0,
          countdownLabel: "T+00:05",
          timeF: globalF,
        })
      );
    } else if (shot.scene === "pad_veer") {
      stage.add(
        buildLaunchPadStage3D({
          rocketY: 3.1 + u * 2.1,
          rocketTiltZ: -0.18 - u * 0.58,
          thrust: 1.0,
          explodeFrac: 0,
          countdownLabel: "T+00:36",
          timeF: globalF,
        })
      );
    } else if (shot.scene === "pad_explode_hook" || shot.scene === "pad_explode_climax") {
      stage.add(
        buildLaunchPadStage3D({
          rocketY: 4.1,
          rocketTiltZ: -0.68,
          thrust: 0,
          explodeFrac: 0.25 + u * 0.68,
          countdownLabel: "T+00:37!",
          timeF: globalF,
        })
      );
    } else {
      // pad_loop mirrors pad_countdown framing for seamless loop
      stage.add(
        buildLaunchPadStage3D({
          rocketY: 0.86,
          thrust: 0.4,
          explodeFrac: 0,
          countdownLabel: "T+00:37!",
          timeF: globalF,
        })
      );
    }
    scene.add(stage);

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const created: THREE.Group[] = [];

    if (
      shot.scene === "ctrl_normal" ||
      shot.scene === "ctrl_alarm" ||
      shot.scene === "ctrl_satellites" ||
      shot.scene === "ctrl_gag"
    ) {
      const cmdAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 9,
        words: WORDS,
        beats: [
          { f0: 0, mood: "neutral" },
          { f0: 370, mood: "panic" },
          { f0: 521, mood: "explain" },
          { f0: 842, mood: "shock" },
        ],
      });
      const cmd = buildWardrobeCharacter({
        wardrobe: "police_tactical",
        x: -1.02,
        y: FLOOR_Y,
        z: 0.35,
        yaw: 0.42,
        clip: evalAutoBodyClip(shot.scene === "ctrl_alarm" ? "panic" : "explain", {
          speaking: shot.scene === "ctrl_alarm",
          seed: 9,
        }),
        frame: globalF,
        fps: FPS,
        seed: 9,
        env,
        face: cmdAct.face,
        headTilt: cmdAct.headTilt,
      });
      chars.add(cmd.group);
      created.push(cmd.group);

      const engAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 16,
        words: WORDS,
        reactionLagF: 4,
        beats: [
          { f0: 0, mood: "thinking" },
          { f0: 370, mood: "shock" },
          { f0: 1562, mood: "laugh" },
        ],
      });
      const eng = buildWardrobeCharacter({
        wardrobe: "casual_modern",
        x: 1.02,
        y: FLOOR_Y,
        z: 0.32,
        yaw: -0.42,
        clip: evalAutoBodyClip(shot.scene === "ctrl_gag" ? "shock" : "thinking", {
          speaking: shot.scene === "ctrl_gag",
          seed: 16,
        }),
        frame: globalF,
        fps: FPS,
        seed: 16,
        env,
        face: engAct.face,
        headTilt: engAct.headTilt,
      });
      chars.add(eng.group);
      created.push(eng.group);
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
  const manifest = useMemo(() => getPresetAssetManifest("scifi_space_station"), []);
  const mood = moodFor(shot.scene);
  return (
    <AbsoluteFill style={{ backgroundColor: mood === "dramatic_dark" ? "#09111E" : "#1E293B" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#09111E" }} />}>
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
            bloomStrength={0.28}
            bloomThreshold={1.2}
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
