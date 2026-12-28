// Studio v8.2 Real Lit 3D Engineering Cutaway: Circular 12G vs Clothoid Teardrop 4G (`ClothoidLoopCutaway3D.tsx`)
// Stacked cleanly for 9:16 mobile clarity (ZERO edge text cropping!):
// - TOP BAY: RED circular loop with constant radius `r`, violent pulsing 12G bottom force spike & speeding cart!
// - BOTTOM BAY: GREEN clothoid teardrop loop with wide gradual bottom `R` & tight apex `r`, silky ~4G arrow & smooth cart!
// - Deep bedrock/concrete backing below (ZERO sky peeking underneath!), zero slow transmission shaders!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { paintedPbrSurface } from "../../src/kit/world/WorldCraftKit";
import { buildCoasterCart, buildCoasterLoop, evalLoopPoint } from "./coasterAssets";

const _cache = new Map<string, THREE.Material>();
function cMat<T extends THREE.Material>(k: string, fn: () => T): T {
  const hit = _cache.get(k) as T | undefined;
  if (hit) return hit;
  const m = fn();
  m.userData.sharedAsset = true;
  _cache.set(k, m);
  return m;
}

function makePlaque(key: string, l1: string, l2: string, bg: string, border: string): THREE.MeshBasicMaterial {
  return cMat(key, () => {
    if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: bg });
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 148;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 148);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 132);
    g.fillStyle = "#f8fafc";
    g.font = "900 28px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(l1, 256, 52);
    g.fillStyle = "#fde047";
    g.font = "900 23px Arial, sans-serif";
    g.fillText(l2, 256, 104);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.sharedAsset = true;
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  });
}

export const ClothoidLoopCutaway3D: React.FC<{ f0: number; f1: number; origin?: [number, number, number] }> = ({
  f0,
  f1,
  origin = [0, 0, 0],
}) => {
  const frame = useCurrentFrame();
  const { scene, invalidate } = useThree();

  useLayoutEffect(() => {
    const root = new THREE.Group();
    root.name = "v82_clothoid_loop_cutaway_3d";
    root.position.set(...origin);

    const dur = Math.max(1, f1 - f0);
    const t = Math.max(0, Math.min(1, (frame - f0) / dur));
    const uCirc = (t * 2.15) % 1;
    const uClot = (t * 1.95 + 0.08) % 1;

    const earthMat = paintedPbrSurface("earth_cross_section", [4, 2]);
    const concMat = paintedPbrSurface("platform_concrete", [3, 2]);
    const steelMat = paintedPbrSurface("brushed_steel", [2, 2]);
    const darkBay = cMat("cc_cut_bay", () => new THREE.MeshStandardMaterial({ color: "#0b172a", roughness: 0.8, metalness: 0.28 }));
    const redGlow = cMat("cc_cut_red", () => new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false }));
    const greenGlow = cMat("cc_cut_grn", () => new THREE.MeshBasicMaterial({ color: "#4ade80", toneMapped: false }));
    const yellowGlow = cMat("cc_cut_ylw", () => new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false }));

    // Deep bedrock + dark cutaway housing frame
    const bedrock = new THREE.Mesh(bevelBox(18, 4.4, 3.6, 0.04), earthMat);
    bedrock.position.set(0, -2.0, -0.5);
    const backWall = new THREE.Mesh(bevelBox(6.8, 6.2, 0.48, 0.06), darkBay);
    backWall.position.set(0, 2.95, -0.78);
    const slabBot = new THREE.Mesh(bevelBox(7.2, 0.42, 1.5, 0.04), concMat);
    slabBot.position.set(0, 0.14, -0.1);
    const slabMid = new THREE.Mesh(bevelBox(6.8, 0.18, 1.35, 0.02), steelMat);
    slabMid.position.set(0, 3.05, -0.1);
    const slabTop = new THREE.Mesh(bevelBox(7.2, 0.28, 1.45, 0.03), concMat);
    slabTop.position.set(0, 5.95, -0.1);
    for (const sx of [-3.35, 3.35]) {
      const col = new THREE.Mesh(bevelBox(0.45, 6.1, 1.45, 0.04), concMat);
      col.position.set(sx, 2.98, -0.1);
      root.add(col);
    }
    root.add(bedrock, backWall, slabBot, slabMid, slabTop);

    // TOP BAY: RED CIRCULAR LOOP (y = 3.25 base, scale 0.62)
    const cOrig: [number, number, number] = [0, 3.45, 0.0];
    const topLoop = buildCoasterLoop("circle", { origin: [0, 0, 0], scale: 0.62 });
    topLoop.position.set(cOrig[0], cOrig[1], cOrig[2]);
    root.add(topLoop);
    const pC = evalLoopPoint("circle", uCirc, [0, 0, 0]);
    const cartRed = buildCoasterCart("#ef4444", "#fef08a");
    cartRed.scale.setScalar(0.55);
    cartRed.position.set(cOrig[0] + pC.pos[0] * 0.62, cOrig[1] + pC.pos[1] * 0.62, cOrig[2] + pC.pos[2] * 0.62);
    cartRed.rotation.z = pC.tangentZ;
    root.add(cartRed);

    // Constant-radius caliper line inside red circle + giant pulsing 12G spike bar at bottom!
    const radBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.92, 0.045), yellowGlow);
    radBar.position.set(0, cOrig[1] + 0.48, 0.35);
    const spikePulse = 0.8 + 0.25 * Math.abs(Math.sin(frame * 0.45));
    const gSpikeRed = new THREE.Mesh(new THREE.BoxGeometry(2.2 * spikePulse, 0.16, 0.1), redGlow);
    gSpikeRed.position.set(0, cOrig[1] - 0.12, 0.42);
    root.add(radBar, gSpikeRed);

    // BOTTOM BAY: GREEN CLOTHOID TEARDROP LOOP (y = 0.45 base, scale 0.62)
    const gOrig: [number, number, number] = [0, 0.55, 0.0];
    const botLoop = buildCoasterLoop("clothoid", { origin: [0, 0, 0], scale: 0.62 });
    botLoop.position.set(gOrig[0], gOrig[1], gOrig[2]);
    root.add(botLoop);
    const pG = evalLoopPoint("clothoid", uClot, [0, 0, 0]);
    const cartGreen = buildCoasterCart("#22c55e", "#fef9c3");
    cartGreen.scale.setScalar(0.55);
    cartGreen.position.set(gOrig[0] + pG.pos[0] * 0.62, gOrig[1] + pG.pos[1] * 0.62, gOrig[2] + pG.pos[2] * 0.62);
    cartGreen.rotation.z = pG.tangentZ;
    root.add(cartGreen);

    // Gentle short 4G bar + wide bottom radius marker
    const gBarGreen = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.1), greenGlow);
    gBarGreen.position.set(0, gOrig[1] - 0.12, 0.42);
    const wideRBar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.045, 0.045), yellowGlow);
    wideRBar.position.set(0, gOrig[1] + 0.35, 0.35);
    root.add(gBarGreen, wideRBar);

    // Centered crisp 9:16-safe engineering plaques mounted directly on steel frames!
    const pFrame = cMat("cc_cut_pf", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.6 }));
    const pTop = new THREE.Mesh(bevelBox(3.85, 0.7, 0.08, 0.02), pFrame);
    pTop.position.set(0, 6.48, 0.72);
    const pTopF = new THREE.Mesh(
      new THREE.PlaneGeometry(3.72, 0.62),
      makePlaque("cc_p_top", "LOOP BULAT (r TETAP)", "HENTAKAN: ~12 G! RAWAN!", "#7f1d1d", "#ff4d4d")
    );
    pTopF.position.set(0, 6.48, 0.772);
    const pBot = new THREE.Mesh(bevelBox(3.85, 0.7, 0.08, 0.02), pFrame);
    pBot.position.set(0, 3.05, 0.76);
    const pBotF = new THREE.Mesh(
      new THREE.PlaneGeometry(3.72, 0.62),
      makePlaque("cc_p_bot", "LOOP KLOTOID (R LEBAR)", "HALUS: ~3.5 - 4.5 G AMAN!", "#14532d", "#4ade80")
    );
    pBotF.position.set(0, 3.05, 0.812);
    root.add(pTop, pTopF, pBot, pBotF);

    for (const px of [-1.2, 1.2]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), steelMat);
      rod.position.set(px, 6.12, -0.02);
      root.add(rod);
    }

    const lTop = new THREE.PointLight("#ff6b6b", 4.0, 8.0);
    lTop.position.set(0, 4.4, 2.2);
    const lBot = new THREE.PointLight("#4ade80", 3.8, 8.0);
    lBot.position.set(0, 1.5, 2.2);
    root.add(lTop, lBot);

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
