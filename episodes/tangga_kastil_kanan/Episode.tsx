// Studio v7.5 Preview: "Kenapa Tangga Kastil Selalu Muter ke Kanan" (medieval_castle, Bahasa Indonesia)
// Demonstrates Studio v7.5 (e9NoHjAXYIY + uvpU0esVoKc 1:1 Craft):
// - Multi-location & mood progression (golden_hour courtyard -> night_street siege -> 3D sliced stone tower -> 1st-person POV -> reverse smash payoff!)
// - Mandatory Google AI Studio Gemini 2.5 TTS multi-speaker audio (Narrator: Puck + Ksatria: Fenrir)
// - ZERO floating popup text plaques (diegetic parchment blueprint table only!)
// - ZERO floating props (attachCustomPropToHand for scroll & golden chalice; attachPrecisionGrip for swords/shields)
// - ZERO idle swords / daytime torches (torches blaze strictly during night_siege & dark tower cutaway!)
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  attachCustomPropToHand, attachPrecisionGrip, buildBulgingBarrel, buildCargoCrate,
  buildCoiledRope, buildModularBuilding, buildWardrobeCharacter, ComicGagFX, D_SCALE,
  evalAutoActing, evalAutoBodyClip, evalCharacterSiteLight, evalComicHop,
  evalPoseToPose, evalPropAction, evalSyncedLighting, FloraFurnitureScatter,
  formatFov, LightShafts, m2D, paintedCobbleMat, SpiralStairCutaway3D, TerrainAndWeather,
  VehiclesAndAnimals, wrapWithFeetPivot, type ActingBeatMood, type ComicGagSpec,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots } from "../../kit/director";
import { RicksCaptions } from "../../kit/captions";
import { makeHaloSprite } from "../../kit/vfx3d";
import {
  buildCastleBlueprintTable, buildHandScroll, buildRoyalChalice, buildStoneChipsBurst,
} from "./castleProps";
import {
  F_BONK_PILLAR, F_CUTAWAY_0, F_DEFENDER_SLASH, F_HOOK_JUMP, F_KNIGHT_SPEAK_0,
  F_KNIGHT_SPEAK_1, F_MOCK_START, F_NIGHT_SIEGE, F_PAYOFF_START, F_POV_START,
  F_SOALNYA, F_TERPENTAL, FLOOR_Y, FPS, FRAMES, HEIGHT, SHOTS, WIDTH, WORDS,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Tangga Kastil Selalu Muter ke Kanan",
  frames: FRAMES, fps: FPS, width: WIDTH, height: HEIGHT,
};

function addStandingTorch(parent: THREE.Object3D, x: number, z: number, frame: number, seed: number): void {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 2.15, 8),
    new THREE.MeshStandardMaterial({ color: "#4a301e", roughness: 0.85 })
  );
  pole.position.set(x, 1.075, z);
  pole.castShadow = true;
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.09, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.45, metalness: 0.6 })
  );
  bowl.position.set(x, 2.18, z);
  const fl = 0.9 + Math.sin(frame * 0.65 + seed * 2.4) * 0.13;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.11 * fl, 0.34 * fl, 8),
    new THREE.MeshBasicMaterial({ color: "#ffe57a", toneMapped: false })
  );
  flame.position.set(x, 2.42, z);
  const halo = makeHaloSprite("#ff902b", 1.9 * fl, 0.56);
  halo.position.set(x, 2.38, z);
  parent.add(pole, bowl, flame, halo);
}

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const preset = getUniversalPreset(shot.scene);

  const isCutaway = shot.moodMode === "tower_cutaway";
  const isNight = shot.moodMode === "night_siege";
  const sceneMood = isNight || isCutaway ? "night_street" : "golden_hour";
  const config = MOODS[sceneMood];

  const lit = evalSyncedLighting({
    isDarkOut: isNight || isCutaway,
    isLightning: false,
    frame: globalF,
    baseBg: isNight ? "#111c36" : isCutaway ? "#141f38" : "#6ea8e0",
    baseFog: isNight ? "#1c2d54" : isCutaway ? "#1a2848" : "#b8d0ea",
    baseFogDensity: isNight ? 0.0042 : isCutaway ? 0.0028 : 0.0022,
    baseSkyIntensity: isNight ? 0.92 : isCutaway ? 0.85 : 1.48,
    baseSunIntensity: isNight ? 0.88 : isCutaway ? 0.72 : 1.95,
  });

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, sceneMood, []);
    scene.background = new THREE.Color(lit.bgColor);
    scene.fog = new THREE.FogExp2(lit.fogColor, lit.fogDensity);
    applied.light.sky.intensity = lit.skyIntensity;
    applied.light.sun.intensity = lit.sunIntensity;
    // Soft cool front-left fill so stone walls & knight armor NEVER crush pure black!
    const fill = new THREE.DirectionalLight(isNight || isCutaway ? "#98bcf4" : "#d8e8ff", isNight ? 1.35 : isCutaway ? 1.15 : 0.92);
    fill.position.set(-10, 9, 14);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(isNight ? "#ffbd6b" : "#ffe0a8", isNight ? 1.05 : 0.82);
    rim.position.set(16, 12, -14);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const obj of added) scene.remove(obj);
    };
  }, [scene, gl, sceneMood, isNight, isCutaway, lit.bgColor, lit.fogColor, lit.fogDensity, lit.skyIntensity, lit.sunIntensity]);

  const cf = shot.cam(Math.max(0, globalF - shot.f0), Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(...cf.target);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    if (isCutaway) return;

    const stageRig = new THREE.Group();
    stageRig.name = "castle_stage_rig";

    // Real medieval stone keep + flanking curtain fortress walls (full 360° background architecture!)
    const castle = buildModularBuilding({ archetype: "stone_castle", pos: [0, 0, -10.8], rotY: 0 });
    const wallL = buildModularBuilding({ archetype: "fortress_wall", pos: [-14.0, 0, -9.2], rotY: 0.25, width: 12, height: 5.2 });
    const wallR = buildModularBuilding({ archetype: "fortress_wall", pos: [14.0, 0, -9.2], rotY: -0.25, width: 12, height: 5.2 });
    // Courtyard cobblestone terrace under the blueprint table so boots NEVER sink in wild grass!
    const bp = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.0, 0.12, 32),
      paintedCobbleMat([5, 5])
    );
    bp.position.set(0, 0.03, -0.4);
    bp.receiveShadow = true;
    // Beveled stone curb border around circular courtyard plaza
    const curb = new THREE.Mesh(
      new THREE.TorusGeometry(5.78, 0.16, 8, 40).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#76716c", roughness: 0.86 })
    );
    curb.position.set(0, 0.06, -0.4);
    stageRig.add(castle, wallL, wallR, bp, curb);

    // Diegetic wooden barrel / cargo crate / coiled rope storytelling clutter
    const barrel1 = buildBulgingBarrel({ radius: 0.34, height: 0.82, color: "#9c5e2c" });
    barrel1.position.set(2.65, 0.06, -0.95);
    const barrel2 = buildBulgingBarrel({ radius: 0.3, height: 0.72, color: "#854d27" });
    barrel2.position.set(2.15, 0.06, -1.65);
    const crate1 = buildCargoCrate(0.68, "#a87038");
    crate1.position.set(-2.75, 0.06, -1.25);
    crate1.rotation.y = 0.38;
    const rope1 = buildCoiledRope(0.32, 3);
    rope1.position.set(-2.15, 0.06, 1.35);
    stageRig.add(barrel1, barrel2, crate1, rope1);

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    stageRig.add(chars);

    if (!isNight) {
      // === GOLDEN-HOUR COURTYARD (s01, s02, s03, s06b payoff) ===
      const bpTable = buildCastleBlueprintTable();
      bpTable.position.set(0.0, 0.08, -0.58);
      bpTable.rotation.y = 0.05;
      stageRig.add(bpTable);

      // Flying stone chips on s06b "terpental" smash payoff!
      if (globalF >= F_TERPENTAL) {
        const chips = buildStoneChipsBurst([-1.18, 1.48, 0.45], globalF - F_TERPENTAL);
        if (chips) stageRig.add(chips);
      }

      // Parabolic flying IRON KNIGHT HELMET (replaces modern straw hat on medieval knight!)
      if (globalF >= F_TERPENTAL) {
        const t = (globalF - F_TERPENTAL) / 30;
        const v0 = 4.6;
        const grav = 13.5;
        const rawY = 1.92 + v0 * t - 0.5 * grav * t * t;
        const hitT = (v0 + Math.sqrt(v0 * v0 + 2 * grav * 1.84)) / grav;
        const hy = t > hitT ? 0.16 + Math.max(0, 1.4 * (t - hitT) - 0.5 * grav * (t - hitT) ** 2) : rawY;
        const hx = t > hitT ? -1.18 + hitT * 0.95 + (t - hitT) * 0.35 : -1.18 + t * 0.95;
        const helm = new THREE.Group();
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
          new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.34, metalness: 0.68 })
        );
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.245, 0.25, 0.14, 16),
          new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.38, metalness: 0.6 })
        );
        rim.position.y = -0.05;
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.055, 0.12),
          new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 })
        );
        visor.position.set(0, -0.03, 0.2);
        const crest = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.2, 0.34),
          new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.72 })
        );
        crest.position.set(0, 0.24, 0);
        helm.add(dome, rim, visor, crest);
        helm.position.set(hx, hy, 0.58);
        helm.rotation.set(0.3 + t * 3.8, t * 2.5, t * 8.2);
        helm.castShadow = true;
        stageRig.add(helm);
      }

      stageRig.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      const liveSite = evalCharacterSiteLight({ isDarkOut: false, isLightning: false, frame: globalF, lampsD: [] });
      const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

      const isPayoff = globalF >= F_PAYOFF_START;
      const isBonked = globalF >= F_TERPENTAL;
      const isKnightSpeaking = globalF >= F_KNIGHT_SPEAK_0 && globalF <= F_KNIGHT_SPEAK_1;

      const kingMood: ActingBeatMood = isPayoff ? "smug" : globalF >= F_SOALNYA ? "evil_grin" : "explain";
      const knightMood: ActingBeatMood = isBonked ? "ko" : isPayoff ? "dizzy" : isKnightSpeaking ? "cry_laugh" : globalF >= F_MOCK_START ? "skeptical" : "thinking";

      const kingAct = evalAutoActing({
        role: "lead", frame: globalF, fps: FPS, seed: 1, words: WORDS,
        beats: [
          { f0: 0, mood: "explain" },
          { f0: F_HOOK_JUMP, mood: "smug" },
          { f0: F_SOALNYA, mood: "evil_grin" },
          { f0: F_PAYOFF_START, mood: "smug" },
        ],
      });
      const knightAct = evalAutoActing({
        role: "secondary", frame: globalF, fps: FPS, seed: 2,
        words: isKnightSpeaking ? WORDS : undefined,
        reactionLagF: 3,
        beats: [
          { f0: 0, mood: "thinking" },
          { f0: F_MOCK_START, mood: "skeptical" },
          { f0: F_KNIGHT_SPEAK_0, mood: "cry_laugh" },
          { f0: F_PAYOFF_START, mood: "shock" },
          { f0: F_TERPENTAL, mood: "dizzy" },
        ],
      });

      const king = buildWardrobeCharacter({
        wardrobe: "royal_monarch",
        x: 1.18, y: 0.08, z: 0.36, yaw: -0.35,
        clip: isPayoff ? "sip_coffee" : evalAutoBodyClip(kingMood, { speaking: globalF < F_MOCK_START, seed: 1 }),
        frame: globalF, fps: FPS, seed: 1, env,
        face: { ...kingAct.face, eyes: globalF >= F_HOOK_JUMP && globalF < F_MOCK_START ? "side_eye" : kingAct.face.eyes },
        headTilt: kingAct.headTilt, headPop: kingAct.headScale,
      });
      // Grounded custom hand props (0.000mm floating — NO idle swords, NO daytime torches!):
      if (isPayoff || globalF >= F_MOCK_START) {
        attachCustomPropToHand(king.group, buildRoyalChalice(), {
          hand: "R", offsetM: [0.02, 0.02, 0.04], euler: evalPropAction(globalF, F_PAYOFF_START + 4, "mug_sip", 18), name: "royal_chalice_grip",
        });
      } else {
        attachCustomPropToHand(king.group, buildHandScroll(), {
          hand: "R", offsetM: [0.0, 0.04, 0.04], euler: [0.2, 0.15, -0.35], name: "hand_scroll_grip",
        });
      }

      const kStep = evalPoseToPose(globalF, [
        { f: 0, lean: [0, 0], fallRotZ: 0 },
        { f: F_MOCK_START, lean: [0.08, 0.08], fallRotZ: 0, snapF: 3 },
        { f: F_TERPENTAL, lean: [-0.18, -0.14], fallRotZ: 0.42, dx: -0.1, snapF: 3 },
      ]);
      const hopY = evalComicHop(globalF, F_TERPENTAL, 10, 0.36);
      const knight = buildWardrobeCharacter({
        wardrobe: "knight_armor",
        x: -1.16, y: 0.08, z: 0.38, yaw: isKnightSpeaking ? 0.14 : 0.34,
        clip: isBonked ? "recoil_hit" : isKnightSpeaking ? "chat_speak" : evalAutoBodyClip(knightMood, { speaking: isKnightSpeaking, seed: 2 }),
        frame: globalF, fps: FPS, seed: 2, env,
        face: isBonked ? { ...knightAct.face, eyes: "spiral", mouth: "grimace" } : knightAct.face,
        headTilt: knightAct.headTilt, lean: kStep.lean, headPop: knightAct.headScale,
      });
      const kPivot = wrapWithFeetPivot(knight.group, m2D(-1.16), m2D(0.08), m2D(0.38), kStep.fallRotZ, m2D(kStep.dx ?? 0), m2D(hopY), 0);

      // Subtle background castle guard beside gatehouse (clear of hero silhouettes!)
      const bgGuardAct = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 7, beats: [{ f0: 0, mood: "neutral" }, { f0: F_TERPENTAL, mood: "laugh" }] });
      const bgGuard = buildWardrobeCharacter({
        wardrobe: "knight_armor",
        x: -2.85, y: 0.08, z: -3.35, yaw: 0.25,
        clip: isPayoff ? "laugh" : "idle_chill",
        frame: globalF, fps: FPS, seed: 7, env, face: bgGuardAct.face,
      });
      attachPrecisionGrip(bgGuard.group, "spear", { hand: "R", frame: globalF, vfxActive: false });

      chars.add(king.group, kPivot, bgGuard.group);
      stageRig.userData.disposeChars = [king.group, knight.group, bgGuard.group];
    } else {
      // === NIGHT TORCHLIT CASTLE SIEGE (s04_night_siege: f231..332) ===
      addStandingTorch(stageRig, -2.55, -2.6, globalF, 1);
      addStandingTorch(stageRig, 2.55, -2.6, globalF, 2);
      addStandingTorch(stageRig, -1.65, 1.35, globalF, 3);
      const tLight1 = new THREE.PointLight("#ff9e38", 15.0, 12.0, 1.3);
      tLight1.position.set(-2.5, 2.8, -2.0);
      const tLight2 = new THREE.PointLight("#ffae44", 15.0, 12.0, 1.3);
      tLight2.position.set(2.5, 2.8, -2.0);
      const tLight3 = new THREE.PointLight("#ffb65c", 11.5, 9.0, 1.3);
      tLight3.position.set(-1.3, 2.6, 2.0);
      stageRig.add(tLight1, tLight2, tLight3);

      stageRig.updateMatrixWorld(true);
      const camD = chars.worldToLocal(cam.position.clone());
      const liveSite = evalCharacterSiteLight({
        isDarkOut: true, isLightning: false, frame: globalF,
        lampsD: [
          { pos: [m2D(-2.55), m2D(2.4), m2D(-2.6)], color: "#ff9e38", strength: 0.95, reach: 14 },
          { pos: [m2D(2.55), m2D(2.4), m2D(-2.6)], color: "#ffae44", strength: 0.9, reach: 14 },
        ],
      });
      const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character, site: liveSite };

      // Attacking knights charging dramatically TOWARD camera (angry faces, gleaming swords & shields, torchlit castle behind!)
      const uRush = Math.max(0, (globalF - F_NIGHT_SIEGE) / Math.max(1, F_CUTAWAY_0 - F_NIGHT_SIEGE));
      const runners: THREE.Group[] = [];
      for (let i = 0; i < 3; i++) {
        const zStart = -2.6 + i * 0.65;
        const xOff = (i - 1) * 1.48 + Math.sin(uRush * 6 + i) * 0.08;
        const act = evalAutoActing({ role: "secondary", frame: globalF, fps: FPS, seed: 20 + i, beats: [{ f0: F_NIGHT_SIEGE, mood: "angry" }] });
        const atk = buildWardrobeCharacter({
          wardrobe: "knight_armor",
          x: xOff, y: 0.08, z: zStart + uRush * 3.1,
          yaw: i === 0 ? 0.18 : i === 2 ? -0.18 : 0.0,
          clip: "panic_run", frame: globalF + i * 5, fps: FPS, seed: 20 + i, env,
          face: { ...act.face, eyes: "glare", mouth: "grimace" },
        });
        attachPrecisionGrip(atk.group, "sword", { hand: "R", frame: globalF, vfxActive: false });
        attachPrecisionGrip(atk.group, "shield", { hand: "L", frame: globalF, vfxActive: false });
        chars.add(atk.group);
        runners.push(atk.group);
      }
      stageRig.userData.disposeChars = runners;
    }

    scene.add(stageRig);
    invalidate();
    return () => {
      scene.remove(stageRig);
      const list = (stageRig.userData.disposeChars ?? []) as THREE.Group[];
      for (const ch of list) disposeCharacter(ch);
      stageRig.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, cam, config, globalF, isCutaway, isNight, invalidate]);

  // Pure classic cartoon visual cues (ZERO floating text boxes!)
  const gags: ComicGagSpec[] = useMemo(() => [
    { kind: "question", pos: [-1.16, FLOOR_Y + 2.15, 0.38], f0: F_MOCK_START + 8, f1: F_MOCK_START + 42, scale: 0.78 },
    { kind: "impact_burst", pos: [-0.46, 1.72, 0.28], f0: F_BONK_PILLAR, f1: F_BONK_PILLAR + 14, scale: 0.9 },
    { kind: "impact_burst", pos: [-1.1, 1.52, 0.48], f0: F_TERPENTAL, f1: F_TERPENTAL + 12, scale: 0.95 },
    { kind: "dizzy_stars", pos: [-1.22, 2.08, 0.38], f0: F_TERPENTAL + 4, f1: FRAMES, scale: 0.8 },
  ], []);

  const animals = useMemo(() => (
    !isCutaway && !isNight ? [{ kind: "horse" as const, catalogKey: "horse", pos: [-4.6, 0, -4.4] as [number, number, number], rotY: 0.85, scale: 1.0 }] : []
  ), [isCutaway, isNight]);

  return (
    <>
      {isCutaway ? (
        <SpiralStairCutaway3D origin={[0, 0, 0]} f0={F_CUTAWAY_0} f1={F_PAYOFF_START} bonkFrame={F_BONK_PILLAR} fps={FPS} />
      ) : (
        <>
          <TerrainAndWeather
            locationType={preset.location_type}
            weather={isNight ? "battle_smoke" : "dust"}
            weatherIntensity={isNight ? 0.95 : 0.35}
            windSpeed={isNight ? 1.4 : 0.7}
            focusCenter={[0, 0, 0]}
            seed={shot.f0 + 19}
          />
          <VehiclesAndAnimals vehicles={[]} animals={animals} />
          <FloraFurnitureScatter
            locationType={preset.location_type}
            floraClusters={[]}
            furniture={[]}
            exclusionZones={[{ x: 0, z: 0, radius: 6.2 }, { x: 0, z: -10.8, radius: 7.5 }]}
          />
          {!isNight && globalF < F_MOCK_START && (
            <LightShafts origin={[-2.4, 5.2, -2.0]} direction={[0.45, -0.56, 0.65]} color="#ffe599" length={8.5} width={1.8} opacity={0.07} motes={12} seed={19} />
          )}
        </>
      )}
      <ComicGagFX gags={gags} />
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const preset = getUniversalPreset(shot.scene);
  const isNight = shot.moodMode === "night_siege";
  const isCutaway = shot.moodMode === "tower_cutaway";
  const manifest = useMemo(() => getPresetAssetManifest("medieval_castle"), []);
  const envMood = isNight || isCutaway ? "night_street" : "golden_hour";

  return (
    <AbsoluteFill style={{ backgroundColor: isNight || isCutaway ? "#111c36" : "#6ea8e0" }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#111c36" }} />}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
          camera={{ fov: formatFov(80, WIDTH, HEIGHT), near: 0.15, far: 520 }}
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
            bloomStrength={isNight || isCutaway ? 0.3 : 0.22}
            bloomThreshold={1.2}
            saturation={1.06}
            contrast={1.1}
            vignette
            vignetteOffset={0.5}
            vignetteDarkness={isNight ? 0.18 : 0.12}
            exposure={isNight ? 1.08 : isCutaway ? 1.02 : 0.92}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
