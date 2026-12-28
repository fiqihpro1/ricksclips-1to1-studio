// Studio v8.9 SegmentZero Luminous Blueprint Navy X-Ray Cutaway:
// Czech Hedgehog 200kg Unanchored Steel Cross Rolling Underneath a 60-Ton Tank Belly!
// - Zero dark dome (#1c355c..#2b5185 luminous blueprint navy -> BLK% < 1.0%)
// - Zero `wireframe: true` (clean GLSL Fresnel hologram + EdgesGeometry contours)
// - Layered topsoil/clay/bedrock soil diorama + spinning airborne tracks + glowing belly puncture!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { addCleanXRayMesh, createFresnelXRayMaterial } from "../../src/kit/vfx/SegmentZeroAndRicksFX";
import { paintedPbrSurface } from "../../src/kit/world/WorldCraftKit";

function makeBlueprintPlaque(text: string, borderHex = "#38bdf8", textHex = "#f8fafc"): THREE.Mesh {
  const w = 1.62;
  const h = 0.36;
  if (typeof document === "undefined") {
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: borderHex })
    );
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const g = c.getContext("2d")!;
  g.fillStyle = "#11284a";
  g.fillRect(0, 0, 512, 112);
  g.strokeStyle = borderHex;
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 102);
  let fs = 42;
  g.font = `900 ${fs}px 'Arial Black', Arial, sans-serif`;
  const mw = g.measureText(text).width;
  if (mw > 460) {
    fs = Math.max(22, Math.floor((fs * 460) / mw));
    g.font = `900 ${fs}px 'Arial Black', Arial, sans-serif`;
  }
  g.fillStyle = textHex;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
}

export const TankBellyCutaway3D: React.FC<{
  f0: number;
  f1: number;
  origin?: [number, number, number];
  fps?: number;
}> = ({ f0, f1, origin = [0, 0, 0], fps = 30 }) => {
  const globalF = useCurrentFrame();
  const { scene, invalidate } = useThree();
  void fps;

  useLayoutEffect(() => {
    const dur = Math.max(1, f1 - f0);
    const u = Math.max(0, Math.min(1, (globalF - f0) / dur));
    const smooth = (t: number) => {
      const x = Math.max(0, Math.min(1, t));
      return x * x * (3 - 2 * x);
    };

    const root = new THREE.Group();
    root.name = "tank_belly_xray_cutaway_v89";
    root.position.set(origin[0], origin[1], origin[2]);

    // 1. Luminous Blueprint Navy studio backdrop cyclorama (never #0xxxxx black crush -> BLK <= 1%!)
    const prevBg = scene.background;
    scene.background = new THREE.Color("#1f3b66");
    const backWallM = new THREE.MeshBasicMaterial({ color: "#224273" });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), backWallM);
    backWall.position.set(0, 3.8, -5.2);
    root.add(backWall);

    // Subtle crisp blueprint grid lines behind the cutaway so depth reads effortlessly
    const gridHelper = new THREE.GridHelper(18, 18, "#4da6e8", "#2d5d96");
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.set(0, 3.0, -4.95);
    root.add(gridHelper);

    const floorGrid = new THREE.GridHelper(16, 16, "#5ab8f5", "#3568a6");
    floorGrid.position.set(0, 0.015, 0);
    root.add(floorGrid);

    // Bright dedicated cutaway lighting
    const keyL = new THREE.DirectionalLight("#f8fbff", 1.85);
    keyL.position.set(5, 8, 7);
    const hemiL = new THREE.HemisphereLight("#bae6fd", "#335887", 1.35);
    const rimL = new THREE.DirectionalLight("#38bdf8", 0.9);
    rimL.position.set(-5, 4, -3);
    root.add(keyL, hemiL, rimL);

    // 2. Tactile layered soil / clay / pebble / bedrock cutaway diorama slab
    const soilSlab = new THREE.Group();
    const topSoilM = new THREE.MeshStandardMaterial({ color: "#6c5f43", roughness: 0.92 });
    const clayM = new THREE.MeshStandardMaterial({ color: "#8c6244", roughness: 0.9 });
    const rockM = new THREE.MeshStandardMaterial({ color: "#525d6e", roughness: 0.88 });
    const pebbleM = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.82 });

    const topLayer = new THREE.Mesh(bevelBox(8.6, 0.28, 3.2, 0.03), topSoilM);
    topLayer.position.set(0, -0.14, 0);
    const clayLayer = new THREE.Mesh(bevelBox(8.6, 0.52, 3.16, 0.03), clayM);
    clayLayer.position.set(0, -0.54, 0);
    const bedLayer = new THREE.Mesh(bevelBox(8.6, 0.72, 3.12, 0.04), rockM);
    bedLayer.position.set(0, -1.16, 0);
    soilSlab.add(topLayer, clayLayer, bedLayer);

    for (let i = 0; i < 12; i++) {
      const px = -3.6 + i * 0.66;
      const py = i % 2 === 0 ? -0.52 : -0.98;
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.03, 0), pebbleM);
      peb.position.set(px, py, 1.56);
      soilSlab.add(peb);
    }
    root.add(soilSlab);

    // 3. Animation phases: Approach (0..0.32) -> Roll under & Jack-lift (0.32..0.72) -> Airborne wheel spin & puncture (0.72..1.0)
    const approachT = smooth(u / 0.34);
    const liftT = smooth((u - 0.3) / 0.38);
    const puncturePulse = 0.75 + 0.25 * Math.sin(globalF * 0.55);

    const tankX = -2.25 + approachT * 2.05; // Approaches x = -0.2
    const liftY = liftT * 0.56;
    const pitchZ = liftT * 0.24; // Nose pitches sharply up off ground!

    // 4. Clean GLSL Fresnel X-Ray 60-Ton Tank Hull (ZERO wireframe triangles!)
    const fresnelMat = createFresnelXRayMaterial("#38bdf8", 0.9);
    const edgeMat = new THREE.LineBasicMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.88 });
    const thinBellyMat = new THREE.MeshBasicMaterial({
      color: liftT > 0.35 ? "#ef4444" : "#f59e0b",
      transparent: true,
      opacity: 0.92 * puncturePulse,
      toneMapped: false,
    });
    const trackWheelMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.55, metalness: 0.55 });
    const trackRimMat = new THREE.MeshBasicMaterial({ color: "#7dd3fc", toneMapped: false });

    const tankG = new THREE.Group();
    tankG.position.set(tankX, liftY + 0.12, 0);
    tankG.rotation.z = pitchZ;

    // Main translucent hull + glacis + turret + barrel
    addCleanXRayMesh(tankG, bevelBox(4.3, 0.88, 2.2, 0.08), [0, 1.05, 0], [0, 0, 0], fresnelMat, edgeMat);
    addCleanXRayMesh(tankG, bevelBox(0.95, 0.65, 2.16, 0.05), [2.2, 0.96, 0], [0, 0, -0.58], fresnelMat, edgeMat);
    addCleanXRayMesh(tankG, new THREE.CylinderGeometry(0.84, 0.98, 0.68, 16), [-0.15, 1.78, 0], [0, 0, 0], fresnelMat, edgeMat);
    addCleanXRayMesh(
      tankG,
      new THREE.CylinderGeometry(0.08, 0.105, 2.75, 12).rotateZ(Math.PI / 2),
      [1.72, 1.84, 0],
      [0, 0, 0],
      fresnelMat,
      edgeMat
    );

    // Vulnerable thin lower belly armor slab glowing amber -> crimson!
    const bellyArmor = new THREE.Mesh(bevelBox(3.4, 0.14, 1.65, 0.02), thinBellyMat);
    bellyArmor.position.set(0.18, 0.62, 0);
    tankG.add(bellyArmor);

    // Side tracks + road wheels spinning uselessly in empty air!
    const wheelSpin = u < 0.34 ? -globalF * 0.22 : -globalF * 0.62;
    for (const sz of [-1.06, 1.06]) {
      addCleanXRayMesh(tankG, bevelBox(4.5, 0.42, 0.36, 0.05), [0, 0.44, sz], [0, 0, 0], fresnelMat, edgeMat);
      for (let w = -1.75; w <= 1.75; w += 0.7) {
        const rwG = new THREE.Group();
        rwG.position.set(w, 0.34, sz);
        rwG.rotation.z = wheelSpin;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.28, 14).rotateX(Math.PI / 2), trackWheelMat);
        const spoke = new THREE.Mesh(bevelBox(0.46, 0.055, 0.31, 0.01), trackRimMat);
        rwG.add(disc, spoke);
        tankG.add(rwG);
      }
    }
    root.add(tankG);

    // 5. Bolted Steel I-Beam Czech Hedgehog rolling underneath tank belly (unanchored steel jack!)
    const steelM = paintedPbrSurface("brushed_steel", [2, 1]);
    const ironM = paintedPbrSurface("cast_iron", [2, 2]);
    const hhTipMat = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });

    const hhRollT = smooth((u - 0.25) / 0.42);
    const hhX = 1.65 - hhRollT * 1.12; // Slides & rolls straight underneath the sloped belly!
    const hhY = 0.64 + hhRollT * 0.08;
    const hhRotZ = hhRollT * 0.92; // Rotates upward acting like a giant lever jack!

    const hhG = new THREE.Group();
    hhG.position.set(hhX, hhY, 0.34);
    hhG.rotation.z = hhRotZ;
    hhG.scale.setScalar(1.08);
    const beamSpecs: [number, number, number][] = [
      [0.62, 0.2, 0.55],
      [-0.62, 0.4, 0.55],
      [0.05, -0.5, -0.78],
    ];
    for (const [rx, ry, rz] of beamSpecs) {
      const bm = new THREE.Mesh(bevelBox(0.16, 1.85, 0.16, 0.02), ironM);
      bm.rotation.set(rx, ry, rz);
      hhG.add(bm);
    }
    hhG.add(new THREE.Mesh(bevelBox(0.36, 0.36, 0.36, 0.02), steelM));
    // Glowing steel contact tip piercing belly plate!
    const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.05 * puncturePulse, 14, 10), hhTipMat);
    tipGlow.position.set(-0.32, 0.66, 0);
    if (liftT > 0.25) hhG.add(tipGlow);
    root.add(hhG);

    // 6. Hot golden/crimson sparks flying off the jammed belly plate
    if (liftT > 0.3) {
      const sparkM = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });
      for (let i = 0; i < 12; i++) {
        const su = (globalF * 0.13 + i * 0.19) % 1;
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), sparkM);
        const ang = (i / 12) * Math.PI * 2;
        sp.position.set(
          0.15 + Math.cos(ang) * su * 1.15,
          0.78 + Math.sin(ang) * su * 0.55 - su * su * 0.3,
          0.85 + (i % 2) * 0.22
        );
        root.add(sp);
      }
    }

    // 7. Stacked crisp Blueprint plaques framed strictly centered inside 9:16 margins & clear of barrel!
    const pTop = makeBlueprintPlaque("200 KG BAJA SILANG", "#38bdf8", "#f8fafc");
    pTop.position.set(-0.92, 3.24, 0.35);
    const pBelly = makeBlueprintPlaque(
      liftT > 0.55 ? "RODA MELAYANG!" : "PERUT TIPIS 60 TON!",
      liftT > 0.55 ? "#f87171" : "#facc15",
      "#f8fafc"
    );
    pBelly.position.set(0.95, 2.98, 0.4);
    root.add(pTop, pBelly);

    scene.add(root);
    invalidate();
    return () => {
      scene.background = prevBg;
      scene.remove(root);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, globalF, f0, f1, origin, invalidate]);

  return null;
};
