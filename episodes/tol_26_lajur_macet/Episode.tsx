// Studio v7.8 @RicksClips3000 YouTube Long Episode (16:9, 1920x1080, 9m 33s)
// "Kenapa 26 Lajur Tol Masih Macet?" (Paradoks Braess, Sugiyama 2008, Katy Freeway 26 Lajur, Cheonggyecheon Seoul 2003)
// Full v7.8 deterministic parity: setupRicksLighting + paintedPbrSurface + buildForegroundFrame + buildHorizonBackdrop
// + evalGroundedLocomotion (0.000m slip!) + resolveSceneCollisions + evalCharacterFall + <HardImpactFX /> + 3 REAL 3D Cutaways!
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { POSTER_URL } from "./posterData";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import {
  buildForegroundFrame,
  buildHorizonBackdrop,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalCharacterFall,
  evalCharacterSiteLight,
  evalGroundedLocomotion,
  formatFov,
  HardImpactFX,
  makeBoxCollider,
  makeCylinderCollider,
  resolveSceneCollisions,
  setupRicksLighting,
  type HardImpactEvent,
  type RicksSkyPreset,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import {
  buildHighwayBlueprintEasel,
  buildKatyFreewayStage,
  buildObservationWalkway,
} from "./highwayAssets";
import { BraessNetworkCutaway3D } from "./BraessNetworkCutaway3D";
import { SugiyamaRingCutaway3D } from "./SugiyamaRingCutaway3D";
import { CheonggyecheonCutaway3D } from "./CheonggyecheonCutaway3D";
import {
  BUDI_SPEAKING,
  F_BRAESS_SHORTCUT,
  F_BUDI_TRIP,
  F_SEOUL_DEMO,
  F_SUGIYAMA_JAM,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  SLAMET_SPEAKING,
  WIDTH,
  WORDS,
  type LongShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa 26 Lajur Tol Masih Macet?",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const OVERPASS_OBSTACLES = [
  makeBoxCollider("overpass_rail", 0, 6.18, 9.2, 0.2),
  makeCylinderCollider("cone_left", -4.8, 7.4, 0.26),
  makeCylinderCollider("cone_right", 3.6, 7.4, 0.26),
];

const Stage3D: React.FC<{ shot: LongShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mode = shot.scene;
  const isDusk = mode === "katy_jam_wide" || mode === "katy_overpass_gag";
  const isCutaway = mode === "braess_cutaway" || mode === "sugiyama_cutaway" || mode === "seoul_cutaway";

  const skyPreset: RicksSkyPreset = isDusk
    ? "dusk_dramatic"
    : mode === "sugiyama_cutaway"
      ? "vivid_day"
      : "golden_hour";

  useLayoutEffect(
    () => setupRicksLighting(scene, gl, { preset: skyPreset, fogDensity: 0.0024 }),
    [scene, gl, skyPreset]
  );

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.2;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Compute physical fall coordinates for Budi's comic cone trip (used by both actor & HardImpactFX!)
  const budiFall = useMemo(
    () =>
      evalCharacterFall({
        origin: [1.35, 8.35],
        floorY: 0,
        dir: [-0.85, 0.35],
        triggerF: F_BUDI_TRIP,
        frame: globalF,
        fps: FPS,
        kind: "slip_fall",
        travelM: 1.55,
        peakHeightM: 0.72,
        getUpF: F_BUDI_TRIP + 90,
      }),
    [globalF]
  );

  useLayoutEffect(() => {
    if (isCutaway) {
      // Clean rolling horizon hills behind cutaway signboards (no railway catenary poles slicing across text!)
      const bg = new THREE.Group();
      const hillMat = new THREE.MeshStandardMaterial({ color: mode === "braess_cutaway" ? "#1e2a4a" : "#4a7a5c", roughness: 0.95 });
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const dist = 62 + (i % 3) * 12;
        const h = 7 + (i % 4) * 4;
        const hill = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 3) * 5, 12, 8), hillMat);
        hill.scale.set(1.8, h / 14, 1.0);
        hill.position.set(Math.cos(ang) * dist, h * 0.16 - 1.5, Math.sin(ang) * dist);
        bg.add(hill);
      }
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
    root.name = `t26_${mode}_f${globalF}`;
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    const disposedChars: THREE.Group[] = [];

    const moodCfg = MOODS[isDusk ? "industrial_dusk" : "golden_hour"];
    const makeEnv = (): Env => {
      root.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      return {
        cam: [camD.x, camD.y, camD.z],
        light: moodCfg.keyDir,
        ...moodCfg.character,
        site: evalCharacterSiteLight({
          isDarkOut: isDusk,
          isLightning: false,
          frame: globalF,
          lampsD: [],
        }),
      };
    };

    root.add(buildHorizonBackdrop({ night: isDusk, radius: 62 }));

    const isSmooth = mode === "katy_smooth_solution";
    const freeway = buildKatyFreewayStage(globalF, {
      signLine1: isSmooth ? "ALUR STABIL · BRT" : "KATY FREEWAY I-10",
      signLine2: isSmooth ? "TANPA REM MENDADAK" : "26 LAJUR · MACET!",
      jammed: !isSmooth,
      dusk: isDusk,
    });
    const walkway = buildObservationWalkway();
    const fgPillar = buildForegroundFrame("station_pillar", [-4.6, 0, 11.4]);
    root.add(freeway, walkway, fgPillar);

    if (mode === "poster_compare") {
      const easel = buildHighwayBlueprintEasel([0.0, 0.0, 6.75], 0, 1.44);
      root.add(easel);
    }

    const env = makeEnv();

    if (mode === "katy_overpass_gag" || mode === "outro_overpass" || mode === "poster_compare") {
      // Studio v7.8 TRUE Planted-Foot World Locomotion (0.000m foot slip!)
      const hostLoc = evalGroundedLocomotion({
        from: mode === "outro_overpass" ? [-2.6, 8.35] : [-1.8, 8.35],
        to: mode === "outro_overpass" ? [-0.6, 8.35] : [-1.5, 8.35],
        f0: shot.f0,
        f1: shot.f0 + 180,
        frame: globalF,
        fps: FPS,
        mode: "walk",
        obstacles: OVERPASS_OBSTACLES,
      });

      const budiPos = mode === "katy_overpass_gag"
        ? { x: budiFall.x, y: budiFall.y, z: budiFall.z }
        : { x: 2.05, y: 0, z: 8.35 };

      const resolved = resolveSceneCollisions(
        [
          { id: "host_eng", x: hostLoc.x, z: hostLoc.z },
          { id: "budi", x: budiPos.x, z: budiPos.z },
          { id: "slamet", x: 0.25, z: 9.35 },
        ],
        OVERPASS_OBSTACLES,
        { minObstacleGap: 0.04, minActorGap: 0.14 }
      );
      const rHost = resolved[0];
      const rBudi = resolved[1];
      const rSlamet = resolved[2];

      const hostAct = evalAutoActing({
        role: "lead",
        frame: globalF,
        fps: FPS,
        seed: 1,
        words: WORDS,
        speakingRanges: [], // Narrator off-screen voiceover
        beats: [{ f0: shot.f0, mood: "explain" }],
      });
      const host = buildWardrobeCharacter({
        wardrobe: "rail_engineer",
        x: rHost.x,
        y: hostLoc.y,
        z: rHost.z,
        yaw: hostLoc.moving ? hostLoc.yaw : 0.48,
        faceCamera: 0.78,
        locomotion: hostLoc.moving ? hostLoc : undefined,
        clip: hostLoc.moving ? "walk_cycle" : "point_explain",
        frame: globalF,
        fps: FPS,
        seed: 1,
        env,
        face: hostAct.face,
      });
      chars.add(host.group);
      disposedChars.push(host.group);

      const budiAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 4,
        words: WORDS,
        speakingRanges: BUDI_SPEAKING,
        beats: [{ f0: shot.f0, mood: "shock" }],
      });
      const budi = buildWardrobeCharacter({
        wardrobe: "mall_visitor",
        x: rBudi.x,
        y: budiPos.y,
        z: rBudi.z,
        yaw: -0.45,
        faceCamera: 0.85,
        clip: mode === "katy_overpass_gag" && budiFall.phase !== "before" ? budiFall.clip : "chat_speak",
        frame: globalF,
        fps: FPS,
        seed: 4,
        env,
        face: mode === "katy_overpass_gag" && budiFall.phase !== "before"
          ? { ...budiAct.face, ...budiFall.faceOverrides }
          : budiAct.face,
      });
      chars.add(budi.group);
      disposedChars.push(budi.group);

      // True back-view OTS commuter looking toward highway (yaw = 2.75 rad, ZERO ghost face!)
      const slametAct = evalAutoActing({
        role: "secondary",
        frame: globalF,
        fps: FPS,
        seed: 7,
        words: WORDS,
        speakingRanges: SLAMET_SPEAKING,
        beats: [{ f0: shot.f0, mood: "angry" }],
      });
      const slamet = buildWardrobeCharacter({
        wardrobe: "casual_commuter",
        x: rSlamet.x,
        y: 0,
        z: rSlamet.z,
        yaw: 2.75,
        faceCamera: false,
        clip: "chat_listen",
        frame: globalF,
        fps: FPS,
        seed: 7,
        env,
        face: slametAct.face,
      });
      chars.add(slamet.group);
      disposedChars.push(slamet.group);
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
  }, [scene, cam, mode, isDusk, isCutaway, globalF, shot.f0, budiFall, invalidate]);

  const impactEvents: HardImpactEvent[] = useMemo(
    () => [
      {
        pos: budiFall.impactPos,
        f0: budiFall.impactF,
        f1: 588,
        kind: "ground_splat",
        dir: [-0.85, 0.35],
        scale: 1.0,
      },
    ],
    [budiFall.impactPos, budiFall.impactF]
  );

  return (
    <>
      {mode === "braess_cutaway" && (
        <BraessNetworkCutaway3D origin={[0, 0.5, 0]} f0={1281} f1={5353} shortcutF={F_BRAESS_SHORTCUT} fps={FPS} />
      )}
      {mode === "sugiyama_cutaway" && (
        <SugiyamaRingCutaway3D origin={[0, 0.5, 0]} f0={5353} f1={8614} jamStartF={F_SUGIYAMA_JAM} fps={FPS} />
      )}
      {mode === "seoul_cutaway" && (
        <CheonggyecheonCutaway3D
          origin={[0, 0.5, 0]}
          f0={globalF < 1500 ? 590 : globalF < 14500 ? 11750 : 15100}
          f1={globalF < 1500 ? 1281 : globalF < 14500 ? 13930 : 16000}
          demoStartF={globalF < 1500 ? 740 : globalF < 14500 ? F_SEOUL_DEMO : 15100}
          fps={FPS}
        />
      )}
      {mode === "katy_overpass_gag" && <HardImpactFX events={impactEvents} />}
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as LongShot;
  const isDusk = shot.scene === "katy_jam_wide" || shot.scene === "katy_overpass_gag";
  const envMood = isDusk ? "industrial_dusk" : "golden_hour";

  const manifest = useMemo(() => {
    const base = getPresetAssetManifest("modern_metro_cafe");
    return {
      ...base,
      textures: {
        ...(base.textures ?? {}),
        highway_data_poster: { url: POSTER_URL, srgb: true, flipY: true },
      },
    };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: isDusk ? "#1e2e5c" : "#2e64b8" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0f172a" }} />}>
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
          camera={{ fov: formatFov(58, WIDTH, HEIGHT), near: 0.2, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={envMood} />
          <StudioPostFX
            aoIntensity={0.62}
            aoRadius={0.45}
            aoSamples={8}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.22}
            bloomThreshold={1.24}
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
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={86.0} fontSize={50} />}
    </AbsoluteFill>
  );
};
