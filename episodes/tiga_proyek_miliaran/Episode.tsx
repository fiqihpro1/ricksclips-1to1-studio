import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest } from "../../src/data/universalPresets";
import { buildWardrobeCharacter, D_SCALE, evalAutoActing, type WardrobeId } from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX, type SceneMood } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { Sea } from "../../kit/sea";
import {
  buildAeroBridge3D,
  buildBayPierStage3D,
  buildWindGusts3D,
  buildWindTunnelCutaway3D,
} from "../jembatan_angin_90m/props";
import {
  FPS,
  FRAMES,
  HEIGHT,
  MARTIN_SPEAKING,
  PIER_Y,
  SHOTS,
  WARGA_SPEAKING,
  WIDTH,
  WORDS,
  type LongShot,
  type SceneKey,
} from "./layout";
import {
  buildEastcheapStreetStage3D,
  buildJaguarCar3D,
  buildMillenniumBridge3D,
  buildRumbleCutaway3D,
  buildSingingRoadStage3D,
  buildSolarRayCutaway3D,
  buildTrioRecapStage3D,
  buildWalkieTalkieTower3D,
  buildWindTunnelDuctFrame3D,
} from "./props";

export const EPISODE_META = {
  title: "3 Proyek Miliaran Jadi Bencana! (KotakLogika Long)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

function moodForScene(sk: SceneKey): SceneMood {
  switch (sk) {
    case "lon_day":
    case "lon_melt":
    case "lon_barricade":
    case "lon_fins":
      return "golden_hour";
    case "lon_cutaway":
    case "tac_cutaway":
    case "nld_cutaway":
    case "void_trio":
      return "dramatic_dark";
    case "tac_calm":
    case "tac_gertie":
    case "tac_collapse":
      return "industrial_dusk";
    case "tac_fixed":
    case "nld_day":
    case "nld_scrape":
    case "mil_dampers":
      return "rooftop_day";
    case "nld_night":
      return "night_street";
    case "mil_sway":
    case "mil_sync":
      return "evening_street";
    default:
      return "golden_hour";
  }
}

function disposeNonShared(root: THREE.Object3D) {
  if (root.userData?.sharedAsset) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      if (!mat || mat.userData?.sharedAsset) continue;
      mat.dispose();
    }
  });
}

const Stage3D: React.FC<{ shot: LongShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = moodForScene(shot.scene);
  const config = MOODS[mood];
  const needsSea =
    shot.scene === "tac_calm" ||
    shot.scene === "tac_gertie" ||
    shot.scene === "tac_collapse" ||
    shot.scene === "tac_fixed" ||
    shot.scene === "mil_sway" ||
    shot.scene === "mil_sync" ||
    shot.scene === "mil_dampers";

  // 1. Apply scene lighting mood, background, fog & rim light when scene mood shifts
  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, mood, []);
    applied.light.sky.intensity = Math.max(applied.light.sky.intensity, mood === "dramatic_dark" ? 1.05 : 1.45);
    const rim = new THREE.DirectionalLight(
      mood === "dramatic_dark" ? "#38BDF8" : mood === "night_street" ? "#FB7185" : "#FFE8B6",
      mood === "dramatic_dark" ? 1.15 : 0.85
    );
    rim.position.set(-22, 18, -24);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const obj of added) scene.remove(obj);
    };
  }, [scene, gl, mood]);

  // 2. Drive persistent camera every frame
  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 420;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // 3. Persistent Sea instance for Tacoma Narrows & River Thames
  const seaObj = useMemo(() => {
    const holder = new THREE.Group();
    const sea = new Sea(holder);
    return { holder, sea };
  }, []);

  useLayoutEffect(() => {
    if (!needsSea) return;
    scene.add(seaObj.holder);
    const t = globalF / FPS;
    const isDay = mood === "rooftop_day";
    const isNight = mood === "evening_street";
    seaObj.sea.update(t, cam, {
      sun: new THREE.Vector3(0.45, isDay ? 0.6 : 0.22, -0.85).normalize(),
      sunCol: isDay ? "#FFF4D9" : "#FFBC7B",
      near: isNight ? "#0E2942" : isDay ? "#176B87" : "#1B445E",
      far: isNight ? "#081726" : isDay ? "#0F4C6E" : "#152B44",
      crest: isNight ? "#387899" : "#66C5D6",
      sky: config.skyTop,
      horizon: config.horizon,
      foam: "#E2F4FF",
      stroke: 0.72,
      sunGlint: isDay ? 0.7 : 0.9,
      fog: config.horizon,
      fogD: [45, 210],
      warm: isDay ? 0.15 : 0.55,
    });
    return () => {
      scene.remove(seaObj.holder);
    };
  }, [needsSea, scene, seaObj, globalF, cam, mood, config]);

  // 4. Build dynamic per-frame chapter world & cutaway geometry
  useLayoutEffect(() => {
    const stage = new THREE.Group();
    const t = globalF / FPS;

    if (
      shot.scene === "lon_day" ||
      shot.scene === "lon_melt" ||
      shot.scene === "lon_barricade" ||
      shot.scene === "lon_fins"
    ) {
      const isFins = shot.scene === "lon_fins";
      const isMelt = shot.scene === "lon_melt";
      const isBar = shot.scene === "lon_barricade";
      const street = buildEastcheapStreetStage3D({
        hotspotIntensity: isFins ? 0.0 : isMelt ? 1.0 : isBar ? 0.45 : 0.85,
        eggOn: isMelt || shot.scene === "lon_day",
        smokeT: t,
        barricadeOn: isBar,
      });
      stage.add(street);

      if (isFins) {
        // Show cutaway + tower with permanent horizontal brise-soleil aluminum fins!
        const cut = buildSolarRayCutaway3D({ timeF: globalF, showFins: true });
        cut.position.set(0, 0, -1.5);
        stage.add(cut);
        const tower = buildWalkieTalkieTower3D({ finsOn: true, sunBeamIntensity: 0.0, timeF: globalF });
        tower.position.set(0, 0, -19.0);
        stage.add(tower);
      } else {
        const tower = buildWalkieTalkieTower3D({
          finsOn: false,
          sunBeamIntensity: isBar ? 0.35 : 0.95,
          timeF: globalF,
        });
        tower.position.set(0, 0, -16.5);
        tower.rotation.y = 0.08;
        stage.add(tower);

        const car = buildJaguarCar3D({ meltFrac: isMelt ? 0.95 : isBar ? 0.7 : 0.8, smokeT: t });
        car.position.set(0.5, 0, -1.3);
        car.rotation.y = -0.14;
        stage.add(car);
      }
    } else if (shot.scene === "lon_cutaway") {
      const cut = buildSolarRayCutaway3D({ timeF: globalF, showFins: false });
      cut.position.set(0, 0, 0);
      stage.add(cut);
    } else if (
      shot.scene === "tac_calm" ||
      shot.scene === "tac_gertie" ||
      shot.scene === "tac_collapse" ||
      shot.scene === "tac_fixed"
    ) {
      const pier = buildBayPierStage3D();
      stage.add(pier);
      const colFrac =
        shot.scene === "tac_collapse"
          ? Math.min(1, Math.max(0, (globalF - shot.f0) / 260))
          : 0;
      const mode =
        shot.scene === "tac_calm"
          ? "ripple"
          : shot.scene === "tac_gertie"
          ? "flutter"
          : shot.scene === "tac_collapse"
          ? "collapse"
          : "vented_fixed";
      const bridge = buildAeroBridge3D({
        mode,
        collapseFrac: colFrac,
        flyingCoffee: shot.scene === "tac_gertie",
        timeF: globalF,
      });
      bridge.position.set(0, 0.25, -13.5);
      stage.add(bridge);
      if (shot.scene === "tac_gertie" || shot.scene === "tac_collapse") {
        const wind = buildWindGusts3D(globalF, 1.0);
        wind.position.set(0, 2.2, -13.5);
        stage.add(wind);
      }
    } else if (shot.scene === "tac_cutaway") {
      const vented = globalF >= shot.f0 + 620;
      const frame = buildWindTunnelDuctFrame3D({ vented });
      stage.add(frame);
      const tunnel = buildWindTunnelCutaway3D({
        mode: vented ? "vented" : "flutter",
        timeF: globalF,
        scale: 2.55,
      });
      tunnel.position.set(0, 0.3, 0);
      stage.add(tunnel);
    } else if (
      shot.scene === "nld_day" ||
      shot.scene === "nld_night" ||
      shot.scene === "nld_scrape"
    ) {
      const road = buildSingingRoadStage3D({
        timeF: globalF,
        scraping: shot.scene === "nld_scrape",
        carSpeed: shot.scene === "nld_night" ? 1.85 : 1.0,
        nightMode: shot.scene === "nld_night",
      });
      stage.add(road);
    } else if (shot.scene === "nld_cutaway") {
      const rc = buildRumbleCutaway3D({ timeF: globalF });
      stage.add(rc);
    } else if (
      shot.scene === "mil_sway" ||
      shot.scene === "mil_sync" ||
      shot.scene === "mil_dampers"
    ) {
      const mb = buildMillenniumBridge3D({
        timeF: globalF,
        swayAmp: shot.scene === "mil_sync" ? 0.72 : 0.48,
        syncFrac: shot.scene === "mil_sync" ? 1.0 : shot.scene === "mil_sway" ? Math.min(1, (globalF - shot.f0) / 600) : 0.2,
        dampersOn: shot.scene === "mil_dampers",
      });
      stage.add(mb);
    } else if (shot.scene === "void_trio") {
      const trio = buildTrioRecapStage3D({ timeF: globalF });
      stage.add(trio);
    }

    scene.add(stage);

    // 5. Build expressive @RicksClips3000 characters grounded strictly on floor height
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };

    const addActor = (
      wardrobe: WardrobeId,
      xM: number,
      yM: number,
      zM: number,
      yaw: number,
      seed: number,
      role: "lead" | "secondary",
      speakingRanges: Array<[number, number]>,
      moodName: "shock" | "panic" | "angry" | "explain" | "smug" | "laugh" | "thinking"
    ) => {
      const act = evalAutoActing({
        role,
        frame: globalF,
        fps: FPS,
        seed,
        words: WORDS,
        speakingRanges,
        beats: [{ f0: shot.f0, mood: moodName }],
      });
      const clipName =
        moodName === "panic" || moodName === "shock"
          ? "shock"
          : "chat_speak";
      const built = buildWardrobeCharacter({
        wardrobe,
        x: xM,
        y: yM,
        z: zM,
        yaw,
        clip: clipName,
        frame: globalF,
        fps: FPS,
        seed,
        env,
        face: act.face,
        headTilt: act.headTilt,
      });
      chars.add(built.group);
      return built.group;
    };

    const createdGroups: THREE.Group[] = [];
    if (shot.scene === "lon_melt" || shot.scene === "lon_day") {
      createdGroups.push(
        addActor("casual_modern", -1.95, 0, 1.35, 0.42, 11, "lead", MARTIN_SPEAKING, shot.scene === "lon_melt" ? "panic" : "shock")
      );
    } else if (shot.scene === "lon_barricade") {
      createdGroups.push(
        addActor("casual_modern", -3.05, 0, 2.55, 0.38, 11, "secondary", MARTIN_SPEAKING, "angry"),
        addActor("doctor_medic", 3.15, 0, 2.55, -0.38, 22, "lead", [], "explain")
      );
    } else if (shot.scene === "tac_calm" || shot.scene === "tac_gertie" || shot.scene === "tac_collapse" || shot.scene === "tac_fixed") {
      createdGroups.push(
        addActor(
          "casual_modern", -2.1, PIER_Y, -0.35, 0.72, 33, "lead", WARGA_SPEAKING,
          shot.scene === "tac_gertie" || shot.scene === "tac_collapse" ? "panic" : shot.scene === "tac_fixed" ? "smug" : "explain"
        ),
        addActor(
          "police_tactical", 2.15, PIER_Y, -0.35, -0.72, 44, "secondary", [],
          shot.scene === "tac_fixed" ? "smug" : "thinking"
        )
      );
    } else if (shot.scene === "nld_night") {
      createdGroups.push(
        addActor("casual_modern", -1.85, 0, -1.55, 0.35, 55, "lead", WARGA_SPEAKING, "angry")
      );
    } else if (shot.scene === "void_trio") {
      createdGroups.push(
        addActor("doctor_medic", -5.85, 0, 1.85, 0.42, 66, "lead", [], "explain")
      );
    }

    scene.add(chars);
    invalidate();
    return () => {
      scene.remove(stage);
      disposeNonShared(stage);
      scene.remove(chars);
      for (const grp of createdGroups) disposeCharacter(grp);
    };
  }, [scene, cam, config, globalF, shot, invalidate]);

  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as LongShot;
  const manifest = useMemo(() => getPresetAssetManifest("modern_metro_cafe"), []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0c1b2e" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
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
          camera={{ fov: 72, near: 0.15, far: 420 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={moodForScene(shot.scene)} />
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

      {/* Crisp diegetic-style top-left chapter pill badge (only first ~5s of chapter!) */}
      {shot.banner && globalF - shot.f0 < 165 && (
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 48,
            padding: "12px 24px",
            background: "rgba(15, 23, 42, 0.86)",
            border: "3px solid #FACC15",
            borderRadius: 12,
            color: "#FEFEFE",
            fontFamily: "'Inter', 'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize: 30,
            letterSpacing: "0.06em",
            textShadow: "0 2px 6px rgba(0,0,0,0.65)",
          }}
        >
          {shot.banner}
        </div>
      )}

      {captions && (
        <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={76} fontSize={58} />
      )}
    </AbsoluteFill>
  );
};
