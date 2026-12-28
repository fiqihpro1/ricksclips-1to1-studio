// Studio v7.9 Real Lit 3D Architectural Cutaway: Square vs Round Manhole Shaft Geometry (`ManholeGeometryCutaway3D`)
// Shows literal 1:1 3D geometry proof of why round manhole covers NEVER fall into their shaft:
// - LEFT SHAFT ("KOTAK 1.41×"): Square shaft sliced open in earth/concrete cross-section; a square cast-iron cover
//   rotates 45° along the diagonal (d*sqrt(2) = 1.41d > d), tips cleanly through the mouth, and plunges straight
//   down into the underground sewer water with a dramatic cyan/white splash & crimson warning ruler!
// - RIGHT SHAFT ("BULAT 1.00×"): Circular shaft sliced open; a round cast-iron cover tilts and spins across all angles
//   yet remains PHYSICALLY BLOCKED on the circular concrete collar (constant diameter d = 1.00d!) with crisp cyan gauge!
// - Includes live animated 3D underground brick tunnels, flowing sewer stream, steel ladder rungs & glowing calipers!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { buildManholeCover } from "../clutter/MicroSetDressingKit";
import { paintedPbrSurface } from "./WorldCraftKit";

const _labelCache = new Map<string, THREE.MeshBasicMaterial>();

function makeCutawayHeaderMat(text: string, bgHex: string, borderHex: string): THREE.MeshBasicMaterial {
  const key = `mh_cut_${text}_${bgHex}`;
  const hit = _labelCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: bgHex });
    fb.userData.sharedAsset = true;
    _labelCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = borderHex;
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = "#ffffff";
  g.font = "900 54px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mat.userData.sharedAsset = true;
  _labelCache.set(key, mat);
  return mat;
}

export interface ManholeGeometryCutawayProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  fps?: number;
}

export const ManholeGeometryCutaway3D: React.FC<ManholeGeometryCutawayProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
}) => {
  const frame = useCurrentFrame();
  const { scene, invalidate } = useThree();

  useLayoutEffect(() => {
    const root = new THREE.Group();
    root.name = "v79_manhole_geometry_cutaway_3d";
    root.position.set(...origin);

    const dur = Math.max(1, f1 - f0);
    const t = Math.max(0, Math.min(1, (frame - f0) / dur));

    const earthMat = paintedPbrSurface("earth_cross_section", [4, 2]);
    const asphaltMat = paintedPbrSurface("asphalt_road", [3, 2]);
    const brickMat = paintedPbrSurface("brick_urban", [2, 3]);
    const concMat = paintedPbrSurface("platform_concrete", [2, 2]);
    const steelMat = paintedPbrSurface("brushed_steel", [1, 2]);
    const waterMat = new THREE.MeshStandardMaterial({
      color: "#1a6a78",
      roughness: 0.18,
      metalness: 0.25,
      emissive: "#0c3542",
      emissiveIntensity: 0.35,
    });
    const redGlow = new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: "#38e8ff", toneMapped: false });

    // 1. Sliced Geological Earth & Road Cross-Section Slab (Center divider + outer walls leaving 2 open shafts!)
    // Road top deck at y = 2.60 m, underground sewer floor at y = 0.0 m
    const leftX = -1.32;
    const rightX = 1.32;
    const roadY = 2.65;

    // Back geological earth wall behind both shafts
    const backEarth = new THREE.Mesh(bevelBox(6.8, 3.1, 0.7, 0.06), earthMat);
    backEarth.position.set(0, 1.1, -0.82);
    backEarth.receiveShadow = true;
    root.add(backEarth);

    // Three earth pillars forming two vertical cut-open shafts (left, center, right)
    for (const [px, pw] of [
      [-2.72, 1.45],
      [0.0, 1.35],
      [2.72, 1.45],
    ]) {
      const col = new THREE.Mesh(bevelBox(pw, 2.55, 1.4, 0.05), earthMat);
      col.position.set(px, 1.28, -0.1);
      col.castShadow = true;
      col.receiveShadow = true;
      root.add(col);
      // Road asphalt cap atop each earth column
      const roadCap = new THREE.Mesh(bevelBox(pw + 0.02, 0.22, 1.56, 0.03), asphaltMat);
      roadCap.position.set(px, roadY, -0.08);
      roadCap.receiveShadow = true;
      root.add(roadCap);
    }

    // Underground concrete sewer channel floor, deep bedrock skirt (prevents sky peeking underneath!) & flowing water stream
    const deepBedrock = new THREE.Mesh(bevelBox(18, 4.2, 4.0, 0.04), earthMat);
    deepBedrock.position.set(0, -2.35, -0.35);
    const sewerFloor = new THREE.Mesh(bevelBox(6.8, 0.34, 1.75, 0.04), concMat);
    sewerFloor.position.set(0, -0.17, -0.05);
    sewerFloor.receiveShadow = true;
    const waterStream = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 1.22), waterMat);
    waterStream.position.set(0, 0.08, -0.06);
    root.add(deepBedrock, sewerFloor, waterStream);

    // Flowing water ripple foam highlights
    for (let i = 0; i < 6; i++) {
      const fx = ((i * 1.15 + frame * 0.04) % 6.0) - 3.0;
      const foam = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.02, 0.08),
        new THREE.MeshBasicMaterial({ color: "#b6f4ff", transparent: true, opacity: 0.65 })
      );
      foam.position.set(fx, 0.17, 0.18 + (i % 2) * 0.14);
      root.add(foam);
    }

    // 2. Brick-lined back & side inner walls + steel ladder rungs inside BOTH shafts
    for (const sx of [leftX, rightX]) {
      const shaftBack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.48, 0.12), brickMat);
      shaftBack.position.set(sx, 1.32, -0.45);
      shaftBack.receiveShadow = true;
      root.add(shaftBack);
      // Steel vertical ladder rungs on shaft back wall
      for (let ry = 0.4; ry <= 2.3; ry += 0.36) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).rotateZ(Math.PI / 2), steelMat);
        rung.position.set(sx + 0.34, ry, -0.35);
        root.add(rung);
      }
      // Concrete top lip collars on left & right edges of each shaft mouth
      for (const side of [-1, 1]) {
        const lip = new THREE.Mesh(bevelBox(0.16, 0.14, 0.95, 0.02), concMat);
        lip.position.set(sx + side * 0.56, roadY - 0.02, -0.04);
        root.add(lip);
      }
    }

    // 3. LEFT ANIMATED PROOF: Square Cover Tilting 45° Diagonally & PLUNGING Straight Down during s06a (t=0..0.56)!
    const sqCover = buildManholeCover("square", 0.94);
    const sqDropT = Math.max(0, Math.min(1, (t - 0.12) / 0.34));
    const sqFallY =
      t < 0.12
        ? roadY + 0.24 + Math.sin(t * 32) * 0.03
        : roadY + 0.24 - sqDropT * sqDropT * 2.48;
    const sqTiltZ =
      t < 0.12
        ? (t / 0.12) * 0.72
        : 0.72 + Math.min(0.62, sqDropT * 0.75);
    const sqYawY = Math.PI * 0.25 * Math.min(1, t / 0.1); // Rotated 45° to align width with diagonal!
    sqCover.position.set(leftX, Math.max(0.42, sqFallY), 0.05);
    sqCover.rotation.set(0.24, sqYawY, sqTiltZ);
    root.add(sqCover);

    // Glowing Crimson Diagonal Dimension Bar ("1.41× DIAGONAL > SISI!") across Left Mouth
    const diagBar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.048, 0.048), redGlow);
    diagBar.position.set(leftX, roadY + 0.14, 0.52);
    diagBar.rotation.z = -0.16;
    root.add(diagBar);

    // Sewer Splash Droplets when Square Cover hits water (`t >= 0.44`)!
    if (t >= 0.44) {
      const spT = Math.min(1, (t - 0.44) / 0.26);
      const dropMat = new THREE.MeshBasicMaterial({ color: "#b6f4ff", transparent: true, opacity: Math.max(0, 1 - spT * 0.85) });
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const r = 0.18 + spT * 0.64;
        const py = 0.22 + (1.35 * spT - 1.48 * spT * spT) * (0.8 + (i % 3) * 0.25);
        if (py > 0.12) {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06 * (1 - spT * 0.45), 8, 6), dropMat);
          drop.position.set(leftX + Math.cos(ang) * r, py, Math.sin(ang) * r * 0.45 + 0.12);
          root.add(drop);
        }
      }
    }

    // 4. RIGHT ANIMATED PROOF: Round Cover Spinning & Rocking 360° — PHYSICALLY BLOCKED ON LIP!
    const rndCover = buildManholeCover("round", 1.04);
    const rock = Math.sin(t * Math.PI * 4.5) * 0.24;
    const bounce = Math.abs(Math.sin(t * Math.PI * 4.5)) * 0.09;
    rndCover.position.set(rightX, roadY + 0.13 + bounce, 0.05);
    rndCover.rotation.set(rock * 0.45, t * Math.PI * 2.2, rock);
    root.add(rndCover);

    // Glowing Cyan Constant-Diameter Bar ("1.00× SAMA SEMUA ARAH!") across Right Mouth
    const diamBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.048, 0.048), cyanGlow);
    diamBar.position.set(rightX, roadY + 0.14, 0.52);
    root.add(diamBar);
    // Twin cyan caliper end-ticks showing constant lock on both rims
    for (const side of [-1, 1]) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), cyanGlow);
      tick.position.set(rightX + side * 0.52, roadY + 0.14, 0.52);
      root.add(tick);
    }

    // 5. Crisp Diegetic Steel Inspection Plaques Mounted Above Each Shaft (Clean Architectural Engineering Labels!)
    const frameSteel = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5, metalness: 0.6 });
    const leftPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.42, 0.06),
      [frameSteel, frameSteel, frameSteel, frameSteel, makeCutawayHeaderMat("KOTAK: 1.41x", "#7f1d1d", "#ff4d4d"), frameSteel]
    );
    leftPlaque.position.set(leftX, roadY + 1.02, -0.1);
    const rightPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.42, 0.06),
      [frameSteel, frameSteel, frameSteel, frameSteel, makeCutawayHeaderMat("BULAT: 1.00x", "#0c4a6e", "#38e8ff"), frameSteel]
    );
    rightPlaque.position.set(rightX, roadY + 1.02, -0.1);
    // Support rods attaching plaques physically to roadwork posts (diegetic, NEVER floating!)
    for (const sx of [leftX, rightX]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), steelMat);
      rod.position.set(sx, roadY + 0.48, -0.35);
      root.add(rod);
    }
    root.add(leftPlaque, rightPlaque);

    // Warm underground work light illuminating the brick sewer & splash!
    const sewerLightL = new THREE.PointLight("#ff7b54", 3.6, 5.5);
    sewerLightL.position.set(leftX, 1.35, 1.15);
    const sewerLightR = new THREE.PointLight("#6ce8ff", 3.2, 5.5);
    sewerLightR.position.set(rightX, 1.45, 1.15);
    root.add(sewerLightL, sewerLightR);

    scene.add(root);
    invalidate();

    return () => {
      scene.remove(root);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, frame, f0, f1, origin, invalidate]);

  return null;
};
