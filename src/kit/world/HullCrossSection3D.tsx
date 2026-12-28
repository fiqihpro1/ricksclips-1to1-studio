// REAL 3D Ship Hull Cross-Section Cutaway (Studio v7.4 — matches uvpU0esVoKc's sliced underground bunker & steel tree!).
// Replaces flat 2D cobalt UI slide with an ACTUAL lit 3D architectural cross-section:
// - Upper sunlit deck (blazing sunbeams, hatch opening, mast base, railing)
// - Exposed sliced oak floor beams & curved hull ribs
// - Lower dark moonlit gun-deck hold (wheeled iron cannon, stacked cannonballs, sizzling powder keg, wooden ladder, dim lantern)
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { paintedDeckMat, paintedWoodMat } from "../materials/paintedTextures";
import { buildBulgingBarrel, buildCannonballRack, buildCoiledRope, buildDeckCannon, buildPowderKegHazard } from "../props/ShipStoryProps";
import { buildWardrobeCharacter, D_SCALE } from "../character/OutfitAndWardrobe";
import { disposeCharacter, type Env } from "../../../kit/character/build";
import { evalAutoActing, evalAutoBodyClip } from "../character/ActingTimeline";

export interface HullCrossSection3DProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Optional captain patch flip inside the lower hold cutaway. */
  fps?: number;
}

export const HullCrossSection3D: React.FC<HullCrossSection3DProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const root = new THREE.Group();
    root.name = `hull_cross_section_f${frame}`;
    root.position.set(...origin);

    const outerOak = paintedWoodMat("#7a4424", [4, 2]);
    const innerOak = paintedWoodMat("#5e361e", [4, 2]);
    const holdBackMat = paintedWoodMat("#293d6e", [4, 2]); // deep cool moonlit slate-indigo hold backing!
    const cutOak = paintedWoodMat("#d19858", [4, 1]); // bright exposed sliced timber face!
    const deckGold = paintedDeckMat("#dba86a", [4, 2]);
    const holdFloor = paintedDeckMat("#4a3a30", [4, 2]);
    const keelMat = paintedWoodMat("#3b2318", [4, 2]);
    const ironM = new THREE.MeshStandardMaterial({ color: "#2d3748", roughness: 0.42, metalness: 0.55 });

    // 1. Lower hold floor, solid dark lower hull keel (ZERO flat turquoise gap!) & split upper/lower back wall
    const W = 7.4;
    const lowerFloor = new THREE.Mesh(bevelBox(W, 0.34, 3.8, 0.05), holdFloor);
    lowerFloor.position.set(0, -0.17, 0);
    lowerFloor.receiveShadow = true;
    const lowerKeel = new THREE.Mesh(bevelBox(W + 0.3, 2.15, 3.85, 0.08), keelMat);
    lowerKeel.position.set(0, -1.42, 0);
    const keelStripe = new THREE.Mesh(
      bevelBox(W + 0.36, 0.28, 3.9, 0.03),
      new THREE.MeshStandardMaterial({ color: "#b8352a", roughness: 0.62 })
    );
    keelStripe.position.set(0, -0.52, 0);
    const upperBackWall = new THREE.Mesh(bevelBox(W, 2.65, 0.32, 0.05), innerOak);
    upperBackWall.position.set(0, 4.05, -1.78);
    upperBackWall.receiveShadow = true;
    const lowerBackWall = new THREE.Mesh(bevelBox(W, 2.75, 0.32, 0.05), holdBackMat);
    lowerBackWall.position.set(0, 1.35, -1.78);
    lowerBackWall.receiveShadow = true;
    root.add(lowerFloor, lowerKeel, keelStripe, upperBackWall, lowerBackWall);

    // Side curved hull walls sliced open cleanly
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(bevelBox(0.36, 5.4, 3.8, 0.06), outerOak);
      side.position.set(sx * (W * 0.5 - 0.14), 2.55, 0);
      side.castShadow = true;
      side.receiveShadow = true;
      // Bright exposed cut-face edge facing camera!
      const cutEdge = new THREE.Mesh(bevelBox(0.3, 5.4, 0.1, 0.02), cutOak);
      cutEdge.position.set(sx * (W * 0.5 - 0.14), 2.55, 1.88);
      root.add(side, cutEdge);
    }

    // Thick exposed curved interior oak hull ribs along the back wall
    for (let rx = -2.8; rx <= 2.81; rx += 1.4) {
      const rib = new THREE.Mesh(bevelBox(0.24, 2.75, 0.3, 0.03), outerOak);
      rib.position.set(rx, 1.38, -1.48);
      root.add(rib);
    }

    // 2. MID-DECK SLAB dividing blazing sunlit UPPER DECK (y=2.82) from dark LOWER HOLD (y=0..2.5)
    // Left half solid slab, small gap in center-right for companionway hatch ladder!
    const deckLeft = new THREE.Mesh(bevelBox(3.75, 0.36, 3.8, 0.05), deckGold);
    deckLeft.position.set(-1.82, 2.7, 0);
    deckLeft.castShadow = true;
    deckLeft.receiveShadow = true;
    const deckRight = new THREE.Mesh(bevelBox(2.25, 0.36, 3.8, 0.05), deckGold);
    deckRight.position.set(2.52, 2.7, 0);
    deckRight.castShadow = true;
    deckRight.receiveShadow = true;
    // Exposed golden cross-section front rim (reads immediately as an architectural slice!)
    const cutRimL = new THREE.Mesh(bevelBox(3.75, 0.34, 0.12, 0.02), cutOak);
    cutRimL.position.set(-1.82, 2.7, 1.88);
    const cutRimR = new THREE.Mesh(bevelBox(2.25, 0.34, 0.12, 0.02), cutOak);
    cutRimR.position.set(2.52, 2.7, 1.88);
    // Upper deck railing behind characters
    const railBack = new THREE.Mesh(bevelBox(W, 0.92, 0.22, 0.04), outerOak);
    railBack.position.set(0, 3.32, -1.68);
    const railCap = new THREE.Mesh(bevelBox(W + 0.1, 0.12, 0.3, 0.03), cutOak);
    railCap.position.set(0, 3.82, -1.68);
    // Mast trunk rising straight through the sliced ship!
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 6.9, 14), paintedWoodMat("#a0683c", [1, 4], true));
    mast.position.set(-2.3, 3.25, -0.78);
    mast.castShadow = true;
    for (const hy of [0.85, 1.9, 3.7, 4.9]) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 14), ironM);
      hoop.position.set(-2.3, hy, -0.78);
      root.add(hoop);
    }
    root.add(deckLeft, deckRight, cutRimL, cutRimR, railBack, railCap, mast);

    // 3. Wooden companionway ladder descending straight from UPPER DECK through the hatch into LOWER HOLD!
    const ladMat = paintedWoodMat("#c08546", [1, 2]);
    for (const sx of [0.22, 1.1]) {
      const rail = new THREE.Mesh(bevelBox(0.08, 3.1, 0.09, 0.015), ladMat);
      rail.position.set(sx, 1.5, -0.55);
      rail.rotation.x = 0.16;
      root.add(rail);
    }
    for (let i = 0; i < 8; i++) {
      const rung = new THREE.Mesh(bevelBox(0.92, 0.06, 0.08, 0.01), ladMat);
      rung.position.set(0.66, 0.26 + i * 0.36, -0.34 - i * 0.056);
      root.add(rung);
    }

    // 4. Lower Gun Deck Interior Props (cannon, stacked cannonballs, barrel, rope, sizzling powder keg!)
    const cannon = buildDeckCannon();
    cannon.position.set(2.15, 0, -0.2);
    cannon.rotation.y = Math.PI * 0.45;
    const rack = buildCannonballRack();
    rack.position.set(1.38, 0, -1.05);
    const barrel = buildBulgingBarrel({ radius: 0.28, height: 0.72, color: "#9c5e2c" });
    barrel.position.set(-2.65, 0, 0.1);
    const rope = buildCoiledRope(0.32, 4);
    rope.position.set(-1.75, 0, 0.55);
    const keg = buildPowderKegHazard(frame);
    keg.position.set(1.68, 0, 0.85);
    root.add(cannon, rack, barrel, rope, keg);

    // Hanging dimmed lantern inside lower hold
    const lChain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), ironM);
    lChain.position.set(-0.65, 2.22, -0.2);
    const lBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#f59e0b", emissiveIntensity: 1.5, toneMapped: false })
    );
    lBody.position.set(-0.65, 1.82, -0.2);
    const lCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 8), ironM);
    lCap.position.set(-0.65, 1.98, -0.2);
    const lHalo = makeHaloSprite("#ffaa44", 2.0, 0.44);
    lHalo.position.set(-0.65, 1.82, -0.2);
    const holdLamp = new THREE.PointLight("#ffad42", 5.2, 6.2, 1.4);
    holdLamp.position.set(-0.65, 1.75, 0.35);
    root.add(lChain, lBody, lCap, lHalo, holdLamp);

    // Subtle cool moonlit fill inside lower hold + blazing golden spotlight confined strictly to UPPER DECK!
    const sunBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.85, 4.4, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ffe58f", transparent: true, opacity: 0.19, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    sunBeam.position.set(-0.75, 4.95, 0.05);
    sunBeam.rotation.z = -0.2;
    const upperSun = new THREE.PointLight("#fff1c2", 18.0, 7.2, 1.35);
    upperSun.position.set(-0.85, 5.2, 1.4);
    root.add(sunBeam, upperSun);

    // 5. Real Characters acting out the science directly inside the 3D cutaway!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const envTop: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.55, 0.72, 0.42],
      shadow: "#2b3975",
      shadowStrength: 0.52,
      shadowLength: 1.4,
      site: { color: "#fff0d0", ambient: "#b8c7ea", lamps: [] },
    };
    const envHold: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [-0.35, 0.65, 0.62],
      shadow: "#0c1630",
      shadowStrength: 0.58,
      shadowLength: 1.0,
      site: {
        color: "#c2d4f5",
        ambient: "#6d84c4",
        lamps: [{ pos: [-0.65 / D_SCALE, 1.82 / D_SCALE, 0.25 / D_SCALE], color: "#ffad42", strength: 0.9, reach: 9.0 }],
      },
    };

    // Sailor on the SUNLIT UPPER DECK squinting tightly from glare!
    const topAct = evalAutoActing({
      role: "secondary",
      frame,
      fps,
      seed: 12,
      beats: [{ f0: f0, mood: "bugged" }],
    });
    const topSailor = buildWardrobeCharacter({
      wardrobe: "traditional_merchant",
      x: -0.65,
      y: 2.88,
      z: 0.25,
      yaw: 0.15,
      clip: "cower_duck",
      frame,
      fps,
      seed: 12,
      env: envTop,
      face: { ...topAct.face, eyes: "chevron", brows: { ang: -0.25, height: -0.1 }, mouth: "grimace" },
    });

    // Pirate Captain in the DARK LOWER HOLD: flips patch UP -> dark-adapted eye sees keg & cannon clearly!
    const capAct = evalAutoActing({
      role: "lead",
      frame,
      fps,
      seed: 1,
      beats: [{ f0: f0, mood: "evil_grin", patch: 1, patchDur: 10 }],
    });
    const captain = buildWardrobeCharacter({
      wardrobe: "pirate_captain",
      x: -0.68,
      y: 0.0,
      z: 0.35,
      yaw: 0.32,
      clip: evalAutoBodyClip("smug", { speaking: false, seed: 1 }),
      frame,
      fps,
      seed: 1,
      env: envHold,
      face: { ...capAct.face, eyes: "big", mouth: "smirk" },
      headTilt: 0.05,
    });

    chars.add(topSailor.group, captain.group);
    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(topSailor.group);
      disposeCharacter(captain.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, camera, origin, f0, f1, frame, fps]);

  return null;
};
