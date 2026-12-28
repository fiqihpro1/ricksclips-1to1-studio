/**
 * Studio v13.4 TRUE 2-PASS FILM HYBRID — Pass 2: Native 1080x1920 Transparent RGBA @ 30 FPS!
 * Episode: `kenapa_tutup_pulpen_bolong` ("Kenapa Tutup Pulpen Selalu Bolong?")
 * - 1:1 perspective camera mirror from `_v13_scene_motion.json` (`b2t(bx,by,bz) = (bx,bz,-by)` + `rollDeg`)
 * - Invisible WebGL depth-occluders matching the giant blue pen cap & crystal barrel
 * - Locked held props: spinning yellow/black power drill + blue plastic shavings, `-99 IQ` paddle,
 *   mini blue pen cap, green `"8 L/MENIT"` doctor check paddle, flying red sunglasses on reveal!
 * - Zero denoiser blur, razor-sharp ink outlines, ambient sunlit dust motes!
 */
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  attachCustomPropToHand,
  buildScorecardPaddle,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalNarrationChoreography,
  evalSquashStretch,
} from "../kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { TimedWord } from "../../kit/captions";
import rawWords from "../../episodes/kenapa_tutup_pulpen_bolong/audio/words.json";
import rawMotion from "../../episodes/kenapa_tutup_pulpen_bolong/out/_v13_scene_motion.json";

export const PENCAP_V13_WIDTH = 1080;
export const PENCAP_V13_HEIGHT = 1920;
export const PENCAP_V13_FPS = 30;
export const PENCAP_V13_FRAMES = 1294;

const WORDS = rawWords as TimedWord[];
const F_BOS_0 = 181;
const F_BOS_1 = 266;
const F_MURID_0 = 269;
const F_CHOKE_0 = 382;
const F_STAT_0 = 491;
const F_REDESIGN_0 = 605;
const F_XRAY_0 = 855;
const F_DOKTER_0 = 1030;
const F_DOKTER_1 = 1108;
const F_SAVE_0 = 1109;
const F_LOOP_0 = 1190;

export const PENCAP_THUMB_CAM = {
  pos: [1.65, -3.55, 3.05] as [number, number, number],
  tgt: [-0.28, -0.15, 1.42] as [number, number, number],
  vfov: 56.0,
};

interface MotionFrame {
  f: number;
  cpos: [number, number, number];
  ctgt: [number, number, number];
  vfov: number;
  rollDeg?: number;
  isXray: boolean;
  isSolidCap: boolean;
  isDrilling: boolean;
  boardZero: boolean;
  showDokter: boolean;
}

const MOTION = rawMotion as unknown as {
  actors: {
    capXY: [number, number];
    barrelXY: [number, number];
    workerXY: [number, number];
    bosXY: [number, number];
    muridXY: [number, number];
    dokterXY: [number, number];
  };
  data: MotionFrame[];
};

function b2t(bx: number, by: number, bz: number): [number, number, number] {
  return [bx, bz, -by];
}

function buildWorldPowerDrill(frame: number): THREE.Group {
  // Aimed cleanly along +Z in local space so `.lookAt(capHoleWorld)` locks bit 0.000m into the pen cap vent hole!
  const g = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.34, metalness: 0.14 });
  const gripM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.72 });
  const steelM = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.22, metalness: 0.90 });
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), gripM);
  bat.position.set(0, -0.34, -0.04);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.12), gripM);
  grip.position.set(0, -0.16, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.44), bodyM);
  body.position.set(0, 0.04, 0.06);
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.088, 0.16, 14).rotateX(Math.PI / 2), gripM);
  chuck.position.set(0, 0.04, 0.35);
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 12).rotateX(Math.PI / 2), steelM);
  bit.position.set(0, 0.04, 0.64);
  bit.rotation.z = frame * 1.1;
  g.add(bat, grip, body, chuck, bit);

  // Bright flying blue plastic shavings + white-gold sparks bursting right off the tip contact!
  const chipM = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
  const sparkM = new THREE.MeshBasicMaterial({ color: "#fef08a", toneMapped: false });
  for (let i = 0; i < 18; i++) {
    const t = (frame * 0.22 + i * 0.11) % 1.0;
    const ang = (i / 18) * Math.PI * 2;
    const r = 0.06 + t * 0.52;
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.028), i % 3 === 0 ? sparkM : chipM);
    chip.position.set(Math.cos(ang) * r, 0.04 + Math.sin(ang) * r * 0.85 - t * t * 0.22, 0.84 - t * 0.16);
    chip.rotation.set(t * 9 + i, t * 7, t * 5);
    g.add(chip);
  }
  return g;
}

function buildMiniPenCap(): THREE.Group {
  const g = new THREE.Group();
  const blueM = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 0.24, 14), blueM);
  body.position.set(0, 0.12, 0);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.025), blueM);
  clip.position.set(-0.055, 0.12, 0);
  g.add(body, clip);
  return g;
}

function buildAmbientDust(frame: number): THREE.Group {
  const g = new THREE.Group();
  const moteM = new THREE.MeshBasicMaterial({ color: "#fef3c7", transparent: true, opacity: 0.45, toneMapped: false });
  for (let i = 0; i < 14; i++) {
    const ph = i * 1.7;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), moteM);
    m.position.set(
      Math.sin(frame * 0.015 + ph) * 3.4,
      0.8 + ((i * 0.29 + frame * 0.008) % 2.8),
      -1.2 + Math.cos(frame * 0.013 + ph * 1.2) * 2.2
    );
    g.add(m);
  }
  return g;
}

const HybridPenCapScene: React.FC<{ isThumb?: boolean }> = ({ isThumb = false }) => {
  const globalF = useCurrentFrame();
  const { scene, camera, gl } = useThree();

  useLayoutEffect(() => {
    const f = isThumb ? 12 : Math.max(0, Math.min(MOTION.data.length - 1, globalF));
    const row = MOTION.data[f];
    const pCam = camera as THREE.PerspectiveCamera;
    const cpos = isThumb ? PENCAP_THUMB_CAM.pos : row.cpos;
    const ctgt = isThumb ? PENCAP_THUMB_CAM.tgt : row.ctgt;
    const vfov = isThumb ? PENCAP_THUMB_CAM.vfov : row.vfov;
    const rollDeg = isThumb ? 0 : row.rollDeg ?? 0;

    pCam.position.set(...b2t(...cpos));
    pCam.fov = vfov;
    pCam.near = 0.1;
    pCam.far = 120;
    pCam.up.set(0, 1, 0);
    pCam.lookAt(...b2t(...ctgt));
    if (Math.abs(rollDeg) > 1e-4) pCam.rotateZ((rollDeg * Math.PI) / 180);
    pCam.updateProjectionMatrix();
    pCam.updateMatrixWorld(true);
    gl.setClearColor(0x000000, 0);

    const root = new THREE.Group();
    const disposables: THREE.Object3D[] = [];
    const mount = (obj: THREE.Object3D) => {
      root.add(obj);
      disposables.push(obj);
    };

    const amb = new THREE.AmbientLight("#fff8eb", 0.92);
    const key = new THREE.DirectionalLight("#fff2d6", 1.15);
    key.position.set(4, 7, 5);
    const fill = new THREE.DirectionalLight("#bae6fd", 0.45);
    fill.position.set(-4, 3, -3);
    root.add(amb, key, fill);

    const occMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
    });

    if (!row.isXray || isThumb) {
      // Depth occluder matching giant blue pen cap so worker arm/drill clips naturally behind cap silhouette!
      const capOcc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 2.05, 24), occMat);
      capOcc.position.set(...b2t(MOTION.actors.capXY[0], MOTION.actors.capXY[1], 1.057));
      capOcc.renderOrder = -10;
      root.add(capOcc);

      const barOcc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 3.15, 6), occMat);
      barOcc.position.set(...b2t(MOTION.actors.barrelXY[0], MOTION.actors.barrelXY[1], 1.98));
      barOcc.renderOrder = -10;
      root.add(barOcc);
    }

    if (!row.isXray || isThumb) {
      root.add(buildAmbientDust(f));
    }

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);

    const camD = chars.worldToLocal(pCam.position.clone());
    const sharedEnv: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.48, 0.76, 0.44],
      ground: 0,
      shadowStrength: 0,
      site: {
        color: "#fff8ec",
        ambient: "#e2dce8",
      },
    };

    const mountActor = (g: THREE.Object3D) => {
      chars.add(g);
      disposables.push(g);
    };

    const ef = f >= F_LOOP_0 ? 0 : f;

    // Show Dokter cleanly inside X-Ray airflow reveal (f >= F_DOKTER_0) AND in finale!
    if (row.isXray && !isThumb) {
      if (f >= F_DOKTER_0) {
        const docAct = evalAutoActing({
          role: "lead",
          frame: ef,
          fps: PENCAP_V13_FPS,
          seed: 4,
          words: WORDS,
          speakingRanges: [[F_DOKTER_0, F_DOKTER_1]],
          naturalLife: true,
        });
        const [dx, dy, dz] = b2t(1.48, -0.65, 0.0);
        const doc = buildWardrobeCharacter({
          wardrobe: "doctor_medic",
          x: dx,
          y: dy,
          z: dz,
          yaw: -0.62,
          faceCamera: 0.78,
          clip: "point_explain",
          frame: ef,
          fps: PENCAP_V13_FPS,
          seed: 4,
          env: sharedEnv,
          face: { ...docAct.face, featureScale: 1.04 },
          headTilt: docAct.headTilt,
          squash: evalSquashStretch(ef, F_DOKTER_0, "snappy_settle"),
        });
        attachCustomPropToHand(doc.group, buildScorecardPaddle("8 L/MNT"), { hand: "L", offsetM: [-0.05, 0.08, 0.06] });
        mountActor(doc.group);
      }
    } else {
      // --- 1. Pekerja Pabrik (golden hardhat, drilling hole straight into giant blue pen cap!) ---
      const wCh = evalNarrationChoreography(
        ef,
        [
          { f0: 0, clip: "point_explain", mood: "explain", lean: [0.04, 0.08] },
          { f0: F_BOS_0, clip: "arms_crossed_smug", mood: "contempt" },
          { f0: F_REDESIGN_0, clip: "point_explain", mood: "smug" },
          { f0: F_LOOP_0, clip: "point_explain", mood: "explain" },
        ],
        { blendFrames: 6 }
      );
      const wAct = evalAutoActing({ role: "lead", frame: ef, fps: PENCAP_V13_FPS, seed: 1, naturalLife: true, beats: wCh.beats });
      const [wx, wy, wz] = b2t(MOTION.actors.workerXY[0], MOTION.actors.workerXY[1], 0.0);
      const worker = buildWardrobeCharacter({
        wardrobe: "road_engineer",
        x: wx,
        y: wy,
        z: wz,
        yaw: 0.18,
        faceCamera: 0.75,
        clip: wCh.clip,
        prevClip: wCh.prevClip,
        clipBlendT: wCh.clipBlendT,
        frame: ef,
        fps: PENCAP_V13_FPS,
        seed: 1,
        env: sharedEnv,
        face: { ...wAct.face, featureScale: 1.04 },
        headTilt: wAct.headTilt,
      });
      if (row.isDrilling || isThumb) {
        // World-space locked power drill aimed directly from worker's raised hands straight into giant pen cap vent hole!
        const drillWorld = buildWorldPowerDrill(f);
        drillWorld.position.set(...b2t(MOTION.actors.workerXY[0] - 0.34, MOTION.actors.workerXY[1] + 0.02, 0.72));
        drillWorld.lookAt(...b2t(MOTION.actors.capXY[0] - 0.14, MOTION.actors.capXY[1] - 0.38, 1.82));
        drillWorld.scale.setScalar(0.92);
        root.add(drillWorld);
      }
      mountActor(worker.group);

      // --- 2. Bos Pabrik (outraged `-99 IQ` paddle, shocked jaw-drop at reveal!) ---
      const bCh = evalNarrationChoreography(
        ef,
        [
          { f0: 0, clip: "hand_on_hips", mood: "smug" },
          { f0: F_BOS_0, clip: "angry_rant", mood: "panic", speaking: true, lean: [-0.08, 0.1] },
          { f0: F_MURID_0, clip: "chat_listen", mood: "thinking" },
          { f0: F_SAVE_0, clip: "shock", mood: "bugged" },
        ],
        { blendFrames: 6 }
      );
      const bAct = evalAutoActing({
        role: "secondary",
        frame: ef,
        fps: PENCAP_V13_FPS,
        seed: 2,
        words: WORDS,
        speakingRanges: [[F_BOS_0, F_BOS_1]],
        naturalLife: true,
        beats: bCh.beats,
      });
      const [bx, by, bz] = b2t(MOTION.actors.bosXY[0], MOTION.actors.bosXY[1], 0.0);
      const bos = buildWardrobeCharacter({
        wardrobe: "station_master",
        x: bx,
        y: by,
        z: bz,
        yaw: -0.68,
        faceCamera: 0.72,
        clip: bCh.clip,
        prevClip: bCh.prevClip,
        clipBlendT: bCh.clipBlendT,
        frame: ef,
        fps: PENCAP_V13_FPS,
        seed: 2,
        env: sharedEnv,
        face: f >= F_SAVE_0 && !isThumb
          ? { eyes: "bugged", mouth: "jaw_drop", sweat: 0.9, featureScale: 1.04 }
          : { ...bAct.face, featureScale: 1.03 },
        headTilt: bAct.headTilt,
        squash: evalSquashStretch(ef, f >= F_SAVE_0 ? F_SAVE_0 : F_BOS_0, "shock_pop"),
      });
      if (!isThumb && f >= F_BOS_0 && f < F_MURID_0) {
        attachCustomPropToHand(bos.group, buildScorecardPaddle("-99 IQ"), { hand: "R", offsetM: [-0.03, 0.08, 0.05] });
      }
      mountActor(bos.group);

      // --- 3. Murid (daydreaming chewing miniature pen cap, panicking at F_CHOKE_0!) ---
      const mCh = evalNarrationChoreography(
        ef,
        [
          { f0: 0, clip: "idle_chill", mood: "neutral" },
          { f0: F_MURID_0, clip: "shrug_confused", mood: "thinking" },
          { f0: F_CHOKE_0, clip: "cower_duck", mood: "panic" },
          { f0: F_STAT_0, clip: "shock", mood: "bugged" },
          { f0: F_SAVE_0, clip: "cheer_jump", mood: "happy" },
        ],
        { blendFrames: 6 }
      );
      const mAct = evalAutoActing({ role: "secondary", frame: ef, fps: PENCAP_V13_FPS, seed: 3, naturalLife: true, beats: mCh.beats });
      const [mx, my, mz] = b2t(MOTION.actors.muridXY[0], MOTION.actors.muridXY[1], 0.0);
      const murid = buildWardrobeCharacter({
        wardrobe: "casual_commuter",
        x: mx,
        y: my,
        z: mz,
        yaw: 0.55,
        faceCamera: 0.72,
        clip: mCh.clip,
        prevClip: mCh.prevClip,
        clipBlendT: mCh.clipBlendT,
        frame: ef,
        fps: PENCAP_V13_FPS,
        seed: 3,
        env: sharedEnv,
        face: { ...mAct.face, featureScale: 1.03 },
        headTilt: mAct.headTilt,
      });
      if (!isThumb && f >= F_MURID_0 && f < F_CHOKE_0) {
        attachCustomPropToHand(murid.group, buildMiniPenCap(), { hand: "R", offsetM: [0.0, 0.05, 0.04] });
      }
      mountActor(murid.group);

      // --- 4. Dokter (reassuring cameo holding "8 L/MNT" in finale!) ---
      if (!isThumb && row.showDokter && f < F_LOOP_0) {
        const dAct = evalAutoActing({ role: "secondary", frame: ef, fps: PENCAP_V13_FPS, seed: 4, naturalLife: true });
        const [dx, dy, dz] = b2t(MOTION.actors.dokterXY[0], MOTION.actors.dokterXY[1] + 0.85, 0.0);
        const doc = buildWardrobeCharacter({
          wardrobe: "doctor_medic",
          x: dx,
          y: dy,
          z: dz,
          yaw: -0.42,
          faceCamera: 0.75,
          clip: "point_explain",
          frame: ef,
          fps: PENCAP_V13_FPS,
          seed: 4,
          env: sharedEnv,
          face: { ...dAct.face, featureScale: 1.04 },
          headTilt: dAct.headTilt,
        });
        attachCustomPropToHand(doc.group, buildScorecardPaddle("8 L/MNT"), { hand: "L", offsetM: [-0.04, 0.06, 0.05] });
        mountActor(doc.group);
      }
    }

    void mount;
    scene.add(root);
    return () => {
      scene.remove(root);
      for (const d of disposables) disposeCharacter(d);
      occMat.dispose();
    };
  }, [scene, camera, gl, globalF, isThumb]);

  return null;
};

export const HybridPenCapActorsV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={PENCAP_V13_WIDTH}
      height={PENCAP_V13_HEIGHT}
      style={{ background: "transparent" }}
      camera={{ fov: 60, near: 0.1, far: 120, position: b2t(2.05, -3.95, 2.55) }}
      gl={{
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
      }}
    >
      <HybridPenCapScene />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const HybridPenCapThumbV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={PENCAP_V13_WIDTH}
      height={PENCAP_V13_HEIGHT}
      style={{ background: "transparent" }}
      camera={{ fov: PENCAP_THUMB_CAM.vfov, near: 0.1, far: 120, position: b2t(...PENCAP_THUMB_CAM.pos) }}
      gl={{
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
      }}
    >
      <HybridPenCapScene isThumb />
    </ThreeCanvas>
  </AbsoluteFill>
);
