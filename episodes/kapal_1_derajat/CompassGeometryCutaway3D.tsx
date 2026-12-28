// REAL 3D Compass Geometry & Flooding Hull Cross-Section Cutaway (Studio v7.7 — ZERO flat 2D slides!).
// - Upper slab: 3D diverging track triangle (0° GREEN safe lane vs 1° RED diverging path across 60 NM / 111 km -> Scilly reef rocks!)
// - Lower sliced oak warship hold: giant ticking brass compass wheel, tilting keel ribs, rising translucent blue flooding water & live characters reacting!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { makeHaloSprite } from "../../kit/vfx3d";
import {
  buildBulgingBarrel,
  buildDeckCannon,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  paintedDeckMat,
  paintedPbrSurface,
  paintedWoodMat,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";

export interface CompassGeometryCutaway3DProps {
  f0: number;
  f1: number;
  floodF: number;
  origin?: [number, number, number];
  fps?: number;
}

export const CompassGeometryCutaway3D: React.FC<CompassGeometryCutaway3DProps> = ({
  f0,
  f1,
  floodF,
  origin = [0, 0, 0],
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const lf = frame - f0;
    const dur = Math.max(1, f1 - f0);
    const prog = Math.min(1, lf / (dur * 0.72));
    const floodFrac = frame >= floodF ? Math.min(1, (frame - floodF) / Math.max(1, f1 - floodF - 10)) : 0.08;

    const root = new THREE.Group();
    root.name = `compass_cutaway3d_f${frame}`;
    root.position.set(...origin);

    const outerOak = paintedWoodMat("#6d3c20", [4, 2]);
    const cutOak = paintedWoodMat("#d49c5c", [4, 1]);
    const holdBack = paintedWoodMat("#233663", [4, 2]);
    const oceanSlabMat = paintedPbrSurface("wet_asphalt", [4, 2]);
    const deckFloor = paintedDeckMat("#cf9a5a", [4, 2]);
    const brassM = new THREE.MeshStandardMaterial({ color: "#f5c242", roughness: 0.25, metalness: 0.82 });
    const greenM = new THREE.MeshBasicMaterial({ color: "#22c55e", toneMapped: false });
    const redM = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });

    const W = 7.8;
    // Lower solid keel & hold backing
    const lowerFloor = new THREE.Mesh(bevelBox(W, 0.34, 3.8, 0.05), paintedDeckMat("#4a3a30", [4, 2]));
    lowerFloor.position.set(0, -0.17, 0);
    lowerFloor.receiveShadow = true;
    const keelBase = new THREE.Mesh(bevelBox(W + 0.34, 1.8, 3.86, 0.08), paintedWoodMat("#3b2318", [4, 2]));
    keelBase.position.set(0, -1.22, 0);
    const redStripe = new THREE.Mesh(bevelBox(W + 0.4, 0.26, 3.92, 0.03), new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.6 }));
    redStripe.position.set(0, -0.46, 0);
    const backWallLower = new THREE.Mesh(bevelBox(W, 2.75, 0.32, 0.05), holdBack);
    backWallLower.position.set(0, 1.35, -1.78);
    backWallLower.receiveShadow = true;
    const backWallUpper = new THREE.Mesh(bevelBox(W, 2.95, 0.32, 0.05), paintedWoodMat("#1d3257", [4, 2]));
    backWallUpper.position.set(0, 4.2, -1.78);
    root.add(lowerFloor, keelBase, redStripe, backWallLower, backWallUpper);

    // Side sliced oak hull walls + bright exposed timber cut rim
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(bevelBox(0.36, 5.7, 3.8, 0.06), outerOak);
      side.position.set(sx * (W * 0.5 - 0.14), 2.7, 0);
      side.castShadow = true;
      const edge = new THREE.Mesh(bevelBox(0.3, 5.7, 0.12, 0.02), cutOak);
      edge.position.set(sx * (W * 0.5 - 0.14), 2.7, 1.88);
      root.add(side, edge);
    }

    // Exposed oak hull ribs inside lower hold
    for (let rx = -2.8; rx <= 2.81; rx += 1.4) {
      const rib = new THREE.Mesh(bevelBox(0.22, 2.7, 0.26, 0.03), outerOak);
      rib.position.set(rx, 1.35, -1.5);
      root.add(rib);
    }

    // Dividing mid-deck slab separating UPPER GEOMETRY STAGE (y=2.9) from LOWER FLOODING HOLD (y=0..2.65)
    const midDeck = new THREE.Mesh(bevelBox(W - 0.4, 0.34, 3.8, 0.04), deckFloor);
    midDeck.position.set(0, 2.74, 0);
    midDeck.receiveShadow = true;
    midDeck.castShadow = true;
    const cutRim = new THREE.Mesh(bevelBox(W - 0.3, 0.32, 0.12, 0.02), cutOak);
    cutRim.position.set(0, 2.74, 1.88);
    root.add(midDeck, cutRim);

    // ===== UPPER SLAB: 3D 0° SAFE vs 1° DIVERGING TRIANGLE -> SCILLY REEFS =====
    const oceanStrip = new THREE.Mesh(bevelBox(W - 0.8, 0.16, 2.9, 0.03), oceanSlabMat);
    oceanStrip.position.set(0, 2.96, 0.0);
    root.add(oceanStrip);

    // Miniature 3D safe green beam (straight horizontal to safe port at right-top)
    const beamLen = 5.4 * Math.max(0.18, prog);
    const safeBeam = new THREE.Mesh(new THREE.BoxGeometry(beamLen, 0.09, 0.16), greenM);
    safeBeam.position.set(-2.9 + beamLen * 0.5, 3.68, -0.4);
    safeBeam.rotation.z = 0.06;
    // Diverging 1° (visually magnified wedge!) crimson beam sloping right into jagged reefs!
    const errBeam = new THREE.Mesh(new THREE.BoxGeometry(beamLen, 0.11, 0.18), redM);
    errBeam.position.set(-2.9 + beamLen * 0.5, 3.68 - (beamLen * 0.11), 0.2);
    errBeam.rotation.z = -0.22;
    root.add(safeBeam, errBeam);

    // Start brass pivot disc & compass arc
    const startDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.22, 20), brassM);
    startDisc.position.set(-2.95, 3.62, -0.1);
    const arcWedge = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 5.25 * Math.max(0.25, prog), 18, 1, -0.24, 0.31),
      new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    arcWedge.position.set(-2.95, 3.68, -0.05);
    root.add(startDisc, arcWedge);

    // Tiny wooden miniature ship sliding along the RED error beam toward reefs!
    const miniShip = new THREE.Group();
    const mHull = new THREE.Mesh(bevelBox(0.76, 0.28, 0.34, 0.04), outerOak);
    const mMast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 6), cutOak);
    mMast.position.set(0, 0.42, 0);
    const mSail = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.44), new THREE.MeshStandardMaterial({ color: "#faf3e3", side: THREE.DoubleSide }));
    mSail.position.set(0.08, 0.48, 0);
    miniShip.add(mHull, mMast, mSail);
    miniShip.position.set(-2.9 + beamLen * 0.92, 3.85 - beamLen * 0.105, 0.24);
    miniShip.rotation.z = frame >= floodF ? -0.38 : -0.06;
    root.add(miniShip);

    // Safe green port lighthouse marker (upper right) & Jagged 3D Scilly reef rocks (lower right!)
    const portPin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 12), new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#15803d", emissiveIntensity: 0.9 }));
    portPin.position.set(2.65, 4.18, -0.45);
    root.add(portPin);

    const reefMat = paintedPbrSurface("gravel_bed", [2, 2]);
    for (const [rx, ry, rz, rr] of [[2.55, 3.18, 0.25, 0.48], [3.05, 3.25, 0.05, 0.56], [2.2, 3.05, 0.55, 0.32]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), reefMat);
      rock.position.set(rx, ry, rz);
      rock.scale.set(1.0, 1.25, 0.9);
      root.add(rock);
    }

    // Glowing overhead cold-blue studio beam across upper navigation stage
    const upperLamp = new THREE.PointLight("#dbeafe", 16.0, 11.0, 1.3);
    upperLamp.position.set(0, 5.2, 2.2);
    root.add(upperLamp);

    // ===== LOWER SLAB: GIANT TICKING BRASS COMPASS GEAR & RISING FLOODING HOLD =====
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 10, 18), brassM);
    gear.position.set(-1.75, 1.45, -1.0);
    gear.rotation.z = -(frame * 0.03);
    const cannon = buildDeckCannon();
    cannon.position.set(2.0, 0, -0.2);
    cannon.rotation.y = Math.PI * 0.46;
    const barrel = buildBulgingBarrel({ radius: 0.3, height: 0.76, color: "#9c5e2c" });
    barrel.position.set(-2.55, Math.min(0.45, floodFrac * 0.55), 0.35);
    barrel.rotation.z = floodFrac * 0.45;
    root.add(gear, cannon, barrel);

    // Rising translucent blue seawater flooding the lower oak hold! (MeshStandardMaterial, NO slow transmission!)
    if (floodFrac > 0.04) {
      const wh = Math.max(0.12, floodFrac * 1.48);
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(W - 0.76, wh, 3.45),
        new THREE.MeshStandardMaterial({
          color: "#0284c7",
          roughness: 0.16,
          metalness: 0.18,
          transparent: true,
          opacity: 0.62,
        })
      );
      water.position.set(0, wh * 0.5 + 0.02, 0.02);
      root.add(water);
      // Floating white splash foam beads along waterline
      const foamM = new THREE.MeshBasicMaterial({ color: "#e0f2fe", toneMapped: false });
      for (let i = 0; i < 10; i++) {
        const fx = -2.8 + i * 0.62;
        const fy = wh + 0.06 + Math.sin(frame * 0.3 + i) * 0.08;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), foamM);
        b.position.set(fx, fy, 1.35 + Math.cos(frame * 0.25 + i) * 0.18);
        root.add(b);
      }
    }

    // Dim warm swinging lantern inside lower hold
    const lGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: "#ffd87a", emissive: "#f59e0b", emissiveIntensity: 1.7, toneMapped: false })
    );
    lGlow.position.set(0.05, 2.15, -0.3);
    const lHalo = makeHaloSprite("#ffaa44", 2.2, 0.45);
    lHalo.position.set(0.05, 2.15, -0.3);
    const holdLamp = new THREE.PointLight("#ffb048", 9.5, 8.5, 1.4);
    holdLamp.position.set(0.05, 2.05, 0.65);
    root.add(lGlow, lHalo, holdLamp);

    // Real 360° characters reacting inside the lower hold cutaway!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [-0.35, 0.68, 0.62],
      shadow: "#101b36",
      shadowStrength: 0.56,
      shadowLength: 1.1,
      site: {
        color: "#d4e3fa",
        ambient: "#7a92cc",
        lamps: [{ pos: [0.05 / D_SCALE, 2.15 / D_SCALE, 0.3 / D_SCALE], color: "#ffb048", strength: 0.85, reach: 9.0 }],
      },
    };

    const capAct = evalAutoActing({
      role: "lead",
      frame,
      fps,
      seed: 1,
      beats: [{ f0, mood: "shock" }, { f0: floodF, mood: "panic" }],
    });
    const cap = buildWardrobeCharacter({
      wardrobe: "pirate_captain",
      x: -0.78,
      y: Math.min(0.32, floodFrac * 0.35),
      z: 0.42,
      yaw: 0.38,
      faceCamera: 0.78,
      clip: frame >= floodF ? "panic_run" : "shock",
      frame,
      fps,
      seed: 1,
      env,
      face: { ...capAct.face, eyes: "big", mouth: frame >= floodF ? "scream" : "o", sweat: 1 },
    });
    const crewAct = evalAutoActing({
      role: "secondary",
      frame,
      fps,
      seed: 4,
      beats: [{ f0, mood: "thinking" }, { f0: floodF, mood: "panic" }],
    });
    const crew = buildWardrobeCharacter({
      wardrobe: "traditional_merchant",
      x: 0.92,
      y: Math.min(0.32, floodFrac * 0.35),
      z: 0.25,
      yaw: -0.42,
      faceCamera: 0.8,
      clip: frame >= floodF ? "facepalm" : "point_explain",
      frame,
      fps,
      seed: 4,
      env,
      face: { ...crewAct.face, sweat: frame >= floodF ? 1 : 0 },
    });

    chars.add(cap.group, crew.group);
    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(cap.group);
      disposeCharacter(crew.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, floodF, frame, fps]);

  return null;
};
