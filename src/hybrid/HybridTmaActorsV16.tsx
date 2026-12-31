/**
 * Studio v16.0 Pass 2: Native 1080x1920 Transparent RGBA Three.js Actors (`src/hybrid/HybridTmaActorsV16.tsx`)
 * for `pekerjaan_paling_ngeri_di_jalan_tol` (TMA Crash Truck Operator — 13.16s / 395 frames @ 30fps).
 *
 * Implements ALL Studio v16.0 Visual & Acting Standards:
 * - `uBallFace` 3D-ball face shading + `distInkScale` distance-adaptive screen-space outlines
 * - `THREE.Box3` world-space frustum culling
 * - ZERO statues (`held_pose.py` OK): every visible character acts continuously with expression swaps <=1.5s:
 *   Hero (`construction`) calmly sips coffee / smirks / winks; Rival Foreman (`rich_boss`) laughs hard in 6f
 *   cycles & points mockingly in Shot 1-2 -> jaw-drop shock + flying white hardhat on f245 impact;
 *   Road Crewman (`worker`) waves orange safety flag; Ferrari Driver (`driver`) frantically steers in panic!
 * - 2D cartoon comic starburst + directional cartoon dust burst right on f245 impact + soaring V-wing birds!
 * - Invisible WebGL depth occluders for TMA truck body, attenuator & Ferrari hull.
 */
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  attachCustomPropToHand,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalNarrationChoreography,
  evalSquashStretch,
} from "../kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import rawMotion from "../../episodes/pekerjaan_paling_ngeri_di_jalan_tol/out/_v13_scene_motion.json";
import rawWords from "../../episodes/pekerjaan_paling_ngeri_di_jalan_tol/audio/words.json";

export const TMA_V16_WIDTH = 1080;
export const TMA_V16_HEIGHT = 1920;
export const TMA_V16_FPS = 30;
export const TMA_V16_FRAMES = (rawMotion as { frames: number }).frames;

interface MotionFrame {
  f: number;
  cpos: [number, number, number];
  ctgt: [number, number, number];
  vfov: number;
  rollDeg?: number;
  sedanX: number;
  showSedan: boolean;
  ferrariX: number;
  ferrariPitch: number;
  showFerrari: boolean;
  crushFrac: number;
  truckNudgeX: number;
  ledPhase: number;
  isXray: boolean;
}

const MOTION = rawMotion as unknown as {
  frames: number;
  impactFrame: number;
  xrayFrame: number;
  truckY: number;
  truckRearBaseX: number;
  attenLenFull: number;
  attenLenCrushed: number;
  actors: {
    heroXY: [number, number];
    rivalXY: [number, number];
    workerXY: [number, number];
  };
  data: MotionFrame[];
};

const WORDS = rawWords as Array<{ w: string; a: number; b: number }>;

function b2t(bx: number, by: number, bz: number): [number, number, number] {
  return [bx, bz, -by];
}

function makeOccluderMat(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
  });
}

function buildCoffeeMug(): THREE.Group {
  const g = new THREE.Group();
  const cupM = new THREE.MeshBasicMaterial({ color: "#fefcf6" });
  const rimM = new THREE.MeshBasicMaterial({ color: "#3a2010" });
  const inkM = new THREE.MeshBasicMaterial({ color: "#1a1220", side: THREE.BackSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.19, 14), cupM);
  body.position.set(0, 0.05, 0);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.084, 0.21, 14), inkM);
  hull.position.set(0, 0.05, 0);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.015, 14), rimM);
  top.position.set(0, 0.145, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 8, 14, Math.PI), cupM);
  handle.position.set(0.082, 0.05, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(body, hull, top, handle);
  return g;
}

function buildCautionFlag(): THREE.Group {
  const g = new THREE.Group();
  const inkM = new THREE.MeshBasicMaterial({ color: "#1a1220", side: THREE.BackSide });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.05, 10), new THREE.MeshBasicMaterial({ color: "#4e341c" }));
  stick.position.set(0, 0.42, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.032), new THREE.MeshBasicMaterial({ color: "#ff4808" }));
  flag.position.set(0.35, 0.78, 0);
  const flagInk = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.51, 0.044), inkM);
  flagInk.position.set(0.35, 0.78, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.10, 0.038), new THREE.MeshBasicMaterial({ color: "#fefefe" }));
  stripe.position.set(0.35, 0.78, 0);
  g.add(stick, flag, flagInk, stripe);
  return g;
}

function buildFlyingShades(): THREE.Group {
  const g = new THREE.Group();
  const frameM = new THREE.MeshBasicMaterial({ color: "#1a1220" });
  const lensM = new THREE.MeshBasicMaterial({ color: "#ef4444" });
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), lensM);
  l1.position.set(-0.09, 0, 0);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), lensM);
  l2.position.set(0.09, 0, 0);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.032), frameM);
  bridge.position.set(0, 0.035, 0);
  g.add(l1, l2, bridge);
  return g;
}

function buildAmbientBirds(frame: number): THREE.Group {
  const g = new THREE.Group();
  const birdM = new THREE.MeshBasicMaterial({ color: "#2b3042", side: THREE.DoubleSide });
  const specs = [
    { x0: -14, y0: 9.2, z0: -26, vx: 0.14, ph: 0.0, sc: 0.90 },
    { x0: -10, y0: 10.4, z0: -32, vx: 0.12, ph: 1.4, sc: 0.78 },
    { x0: 10, y0: 10.0, z0: -30, vx: -0.11, ph: 3.1, sc: 0.80 },
  ];
  for (const s of specs) {
    const b = new THREE.Group();
    const x = ((s.x0 + frame * s.vx + 36) % 72) - 36;
    const flap = Math.sin(frame * 0.24 + s.ph) * 0.52;
    b.position.set(x, s.y0 + Math.sin(frame * 0.06 + s.ph) * 0.45, s.z0);
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.50 * s.sc, 0.04 * s.sc, 0.14 * s.sc), birdM);
      w.position.x = side * 0.25 * s.sc;
      w.rotation.z = side * flap;
      b.add(w);
    }
    g.add(b);
  }
  return g;
}

function buildComicImpactFX(frame: number): THREE.Group {
  const g = new THREE.Group();
  const fi = MOTION.impactFrame;
  if (frame < fi || frame > fi + 24) return g;
  const age = (frame - fi) / 24.0;
  const [ix, iy, iz] = b2t(-5.75, MOTION.truckY, 0.92);

  if (frame <= fi + 10) {
    const sAge = (frame - fi) / 10.0;
    const sc = 0.58 + 1.15 * Math.sin(sAge * Math.PI);
    const burst = new THREE.Group();
    burst.position.set(ix, iy + 0.15, iz + 0.55);
    const outerM = new THREE.MeshBasicMaterial({ color: "#ffc81c", transparent: true, opacity: 1.0 - sAge * 0.85, depthTest: false });
    const innerM = new THREE.MeshBasicMaterial({ color: "#fffef4", transparent: true, opacity: 1.0 - sAge * 0.9, depthTest: false });
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14 * sc, (k % 2 === 0 ? 1.18 : 0.72) * sc, 4), k % 2 === 0 ? outerM : innerM);
      spike.position.set(Math.cos(a) * 0.46 * sc, Math.sin(a) * 0.46 * sc, 0);
      spike.rotation.z = a - Math.PI / 2;
      burst.add(spike);
    }
    g.add(burst);
  }

  // Keep cartoon dust localized around the rear bumper impact (-X biased) & fade cleanly before f=270 so Boss CEO face stays 100% clear!
  const op = Math.max(0, 1.0 - age * 1.15);
  const puffM = new THREE.MeshBasicMaterial({ color: "#f4eee2", transparent: true, opacity: op * 0.84 });
  const rimM = new THREE.MeshBasicMaterial({ color: "#241c28", side: THREE.BackSide, transparent: true, opacity: op * 0.42 });
  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2 + 0.4;
    const dist = 0.25 + age * (1.25 + (p % 3) * 0.30);
    const r = (0.20 + age * 0.28) * (0.8 + 0.20 * (p % 3));
    const px = ix - 0.45 * age + Math.cos(a) * dist * 0.75;
    const py = iy + Math.abs(Math.sin(a)) * dist * 0.72 + 0.12;
    const pz = iz + Math.sin(a) * dist * 0.45;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), puffM);
    m.position.set(px, py, pz);
    const rMesh = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 12, 10), rimM);
    rMesh.position.set(px, py, pz);
    g.add(m, rMesh);
  }
  return g;
}

function buildDepthOccluders(row: MotionFrame, occMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const nx = row.truckNudgeX;
  const curLen = MOTION.attenLenFull + (MOTION.attenLenCrushed - MOTION.attenLenFull) * row.crushFrac;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 2.25), occMat);
  cab.position.set(...b2t(0.75 + nx, MOTION.truckY, 1.35));
  cab.renderOrder = -10;
  g.add(cab);
  const att = new THREE.Mesh(new THREE.BoxGeometry(curLen, 0.86, 2.08), occMat);
  att.position.set(...b2t(MOTION.truckRearBaseX - curLen * 0.5 + nx, MOTION.truckY, 0.82));
  att.renderOrder = -10;
  g.add(att);
  if (row.showFerrari) {
    // Raised door-sill depth occluder (z=0.0..0.94m) clips Ferrari driver's lower torso cleanly inside the red door panel!
    const fHull = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.94, 1.96), occMat);
    fHull.position.set(...b2t(row.ferrariX, MOTION.truckY, 0.47));
    fHull.rotation.z = THREE.MathUtils.degToRad(-row.ferrariPitch);
    fHull.renderOrder = -10;
    g.add(fHull);
  }
  return g;
}

const ScenePass2: React.FC = () => {
  const frame = useCurrentFrame();
  const { scene, camera, gl } = useThree();
  const row = MOTION.data[Math.max(0, Math.min(MOTION.data.length - 1, frame))];

  useLayoutEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.localClippingEnabled = true;

    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = row.vfov;
    pCam.aspect = TMA_V16_WIDTH / TMA_V16_HEIGHT;
    pCam.near = 0.15;
    pCam.far = 420;
    pCam.position.set(...b2t(row.cpos[0], row.cpos[1], row.cpos[2]));
    pCam.up.set(0, 1, 0);
    pCam.lookAt(...b2t(row.ctgt[0], row.ctgt[1], row.ctgt[2]));
    if (row.rollDeg && Math.abs(row.rollDeg) > 1e-4) {
      pCam.rotateZ(THREE.MathUtils.degToRad(row.rollDeg));
    }
    pCam.updateProjectionMatrix();
    pCam.updateMatrixWorld(true);

    const root = new THREE.Group();
    root.name = "tma_actors_v16";

    const amb = new THREE.AmbientLight("#fffdf8", 1.18);
    const key = new THREE.DirectionalLight("#fff6e4", 1.55);
    key.position.set(10, 18, 12);
    const rim = new THREE.DirectionalLight("#dbeafe", 0.65);
    rim.position.set(-10, 8, -8);
    root.add(amb, key, rim);

    const occMat = makeOccluderMat();
    root.add(buildDepthOccluders(row, occMat));

    const camInD: [number, number, number] = [
      pCam.position.x / D_SCALE,
      pCam.position.y / D_SCALE,
      pCam.position.z / D_SCALE,
    ];
    const sharedEnv: Env = {
      cam: camInD,
      light: [0.48, 0.78, 0.44],
      ground: 0,
      shadowStrength: 0,
      site: { color: "#fffdf8", ambient: "#dcd8ea" },
    };

    const frustum = new THREE.Frustum();
    const viewProj = new THREE.Matrix4().multiplyMatrices(pCam.projectionMatrix, pCam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProj);
    const tmpBox = new THREE.Box3();
    const tmpSphere = new THREE.Sphere();
    const disposables: THREE.Object3D[] = [];

    const mount = (builtGroup: THREE.Group, extraObj?: THREE.Object3D) => {
      const holder = new THREE.Group();
      holder.scale.setScalar(D_SCALE);
      holder.add(builtGroup);
      holder.updateMatrixWorld(true);
      tmpBox.setFromObject(holder);
      if (!tmpBox.isEmpty()) {
        tmpBox.getBoundingSphere(tmpSphere);
        tmpSphere.radius += 1.6;
      }
      const inView = tmpBox.isEmpty() || frustum.intersectsSphere(tmpSphere);
      holder.visible = inView;
      if (extraObj) extraObj.visible = inView;
      root.add(holder);
      if (extraObj) root.add(extraObj);
      disposables.push(builtGroup);
    };

    const fi = MOTION.impactFrame;
    const isImpact = frame >= fi;

    if (!row.isXray) {
      root.add(buildAmbientBirds(frame));
      root.add(buildComicImpactFX(frame));

      // --- 1. HERO (TMA Crash Truck Driver: `construction` vest + yellow hardhat + coffee mug!) ---
      const heroCh = evalNarrationChoreography(
        frame,
        [
          { f0: 0, clip: "hand_on_hips", mood: "smug", lean: [0.03, 0.04] },
          { f0: 38, clip: "point_explain", mood: "happy_eyes", lean: [0.04, 0.05] },
          { f0: 82, clip: "arms_crossed_smug", mood: "smug", lean: [-0.02, 0.03] },
          { f0: fi, clip: "wave_hi", mood: "wink", lean: [0.04, 0.05] },
        ],
        { blendFrames: 5 }
      );
      const heroAct = evalAutoActing({
        role: "lead",
        personality: "calm_engineer",
        frame,
        fps: TMA_V16_FPS,
        seed: 11,
        words: WORDS,
        naturalLife: true,
        beats: heroCh.beats,
      });
      const hx = isImpact ? -1.10 : MOTION.actors.heroXY[0];
      const hy = isImpact ? -3.55 : MOTION.actors.heroXY[1];
      const [htx, hty, htz] = b2t(hx, hy, 0.0);
      const sipRaise = 0.06 * Math.sin(frame * 0.14);
      const heroBuilt = buildWardrobeCharacter({
        wardrobe: "road_engineer",
        personality: "calm_engineer",
        x: htx,
        y: hty,
        z: htz,
        yaw: isImpact ? 0.35 : -0.22,
        faceCamera: 0.78,
        handPoseR: "grip_fist",
        handPoseL: isImpact ? "thumbs_up" : "open_palm",
        handTargetR: [htx + 0.24, hty + 0.92 + sipRaise, htz + 0.24],
        clip: heroCh.clip,
        prevClip: heroCh.prevClip,
        clipBlendT: heroCh.clipBlendT,
        frame,
        fps: TMA_V16_FPS,
        seed: 11,
        env: sharedEnv,
        face: { ...heroAct.face, featureScale: 1.03 },
        headTilt: heroAct.headTilt,
        lean: heroCh.lean,
        headPop: heroAct.headScale,
        squash: evalSquashStretch(frame, fi, "shock_pop"),
      });
      attachCustomPropToHand(heroBuilt.group, buildCoffeeMug(), { hand: "R", offsetM: [0.02, 0.02, 0.04] });
      mount(heroBuilt.group);

      // --- 2. RIVAL FOREMAN (`rich_boss`: laughing & mocking right at f0 -> jaw-drop shock + flying hat at f245!) ---
      const rivalCh = evalNarrationChoreography(
        frame,
        [
          { f0: 0, clip: "laugh", mood: "laugh", lean: [-0.04, 0.05] },
          { f0: 42, clip: "point_explain", mood: "smug", lean: [0.06, 0.06] },
          { f0: 70, clip: "laugh", mood: "laugh", lean: [-0.05, 0.06] },
          { f0: fi, clip: "shock", mood: "bugged", lean: [-0.10, 0.10] },
          { f0: fi + 18, clip: "shock", mood: "panic", lean: [-0.08, 0.08] },
        ],
        { blendFrames: 4 }
      );
      const rivalAct = evalAutoActing({
        role: "secondary",
        personality: "cocky_boss",
        frame,
        fps: TMA_V16_FPS,
        seed: 22,
        words: WORDS,
        speakingRanges: [[55, 112], [120, 198]],
        naturalLife: true,
        beats: rivalCh.beats,
      });
      const rx = isImpact ? -2.35 : MOTION.actors.rivalXY[0];
      const ry = isImpact ? -3.72 : MOTION.actors.rivalXY[1];
      const [rtx, rty, rtz] = b2t(rx, ry, 0.0);
      const rivalBuilt = buildWardrobeCharacter({
        wardrobe: "boss_ceo",
        personality: "cocky_boss",
        x: rtx,
        y: rty,
        z: rtz,
        yaw: isImpact ? -0.45 : -0.58,
        faceCamera: 0.72,
        handPoseR: isImpact ? "open_palm" : "point_finger",
        handPoseL: "open_palm",
        clip: rivalCh.clip,
        prevClip: rivalCh.prevClip,
        clipBlendT: rivalCh.clipBlendT,
        frame,
        fps: TMA_V16_FPS,
        seed: 22,
        env: sharedEnv,
        face: { ...rivalAct.face, featureScale: 1.03 },
        headTilt: rivalAct.headTilt,
        lean: rivalCh.lean,
        headPop: rivalAct.headScale,
        squash: evalSquashStretch(frame, fi, "shock_pop"),
      });
      let flyShades: THREE.Group | undefined;
      if (isImpact && frame <= fi + 22) {
        const dt = (frame - fi) / 30.0;
        flyShades = buildFlyingShades();
        const hz = 1.85 + 5.2 * dt - 4.2 * dt * dt;
        flyShades.position.set(...b2t(rx - 1.35 * dt, ry + 0.45 * dt, hz));
        flyShades.rotation.set(dt * 9.5, dt * 6.0, dt * 8.2);
      }
      mount(rivalBuilt.group, flyShades);

      // --- 3. ROAD CREWMAN (`hvac_engineer`: actively waving orange caution flag beside TMA attenuator in Shot 2!) ---
      if (frame < 205) {
        const wAct = evalAutoActing({
          role: "secondary",
          personality: "hyper_bystander",
          frame,
          fps: TMA_V16_FPS,
          seed: 33,
          words: WORDS,
          naturalLife: true,
          beats: [{ f0: 0, mood: "explain" }, { f0: 75, mood: "happy_eyes" }],
        });
        const [wtx, wty, wtz] = b2t(MOTION.actors.workerXY[0], MOTION.actors.workerXY[1], 0.0);
        const workerBuilt = buildWardrobeCharacter({
          wardrobe: "hvac_engineer",
          personality: "hyper_bystander",
          x: wtx,
          y: wty,
          z: wtz,
          yaw: -0.25,
          faceCamera: 0.72,
          handPoseR: "grip_fist",
          clip: "wave_hi",
          frame,
          fps: TMA_V16_FPS,
          seed: 33,
          env: sharedEnv,
          face: { ...wAct.face, featureScale: 1.02 },
          headTilt: wAct.headTilt,
        });
        attachCustomPropToHand(workerBuilt.group, buildCautionFlag(), { hand: "R", offsetM: [0.0, 0.02, 0.02] });
        mount(workerBuilt.group);
      }

      // --- 4. FERRARI DRIVER (`driver`: seated deep inside crimson cockpit, frantic wide-eyed panic!) ---
      if (row.showFerrari) {
        const dAct = evalAutoActing({
          role: "secondary",
          personality: "hyper_bystander",
          frame,
          fps: TMA_V16_FPS,
          seed: 44,
          words: WORDS,
          naturalLife: true,
          beats: [{ f0: 0, mood: "shock" }, { f0: fi - 25, mood: "panic" }],
        });
        // Seat deep inside open-top Ferrari cockpit (z = -0.26m) so lower torso hides cleanly behind door sill!
        const [dtx, dty, dtz] = b2t(row.ferrariX - 0.18, MOTION.truckY - 0.22, -0.26);
        const drvBuilt = buildWardrobeCharacter({
          wardrobe: "casual_modern",
          personality: "hyper_bystander",
          x: dtx,
          y: dty,
          z: dtz,
          yaw: 1.48,
          faceCamera: 0.52,
          handPoseR: "grip_fist",
          handPoseL: "grip_fist",
          clip: "shock",
          frame,
          fps: TMA_V16_FPS,
          seed: 44,
          env: sharedEnv,
          face: { ...dAct.face, featureScale: 1.02 },
          headTilt: dAct.headTilt,
        });
        mount(drvBuilt.group);
      }
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      for (const obj of disposables) disposeCharacter(obj);
      occMat.dispose();
    };
  }, [frame, scene, camera, gl, row]);

  return null;
};

export const HybridTmaActorsV16: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={TMA_V16_WIDTH}
      height={TMA_V16_HEIGHT}
      style={{ backgroundColor: "transparent" }}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
    >
      <ScenePass2 />
    </ThreeCanvas>
  </AbsoluteFill>
);
