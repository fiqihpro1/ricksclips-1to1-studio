// Step 3.6 (Upgraded): @RicksClips3000 Ink-Outlined Painted Weapons/Tools,
// Character-Stable World Orientation (zero slashing across faces!), Exact Box3 Grip & Soft Additive VFX.
import * as THREE from "three";
import { cloneGameModel } from "../../../kit/sets/glb";
import { INK, inkMat, paintMat } from "../../../kit/character/paint";
import { makeHaloSprite, softPuffTex } from "../../../kit/vfx3d";
import { bevelBox } from "../../../kit/world/clutter";
import type { Joints } from "../../../kit/character/skeleton";
import { D_SCALE } from "../character/OutfitAndWardrobe";

export type UniversalPropKind =
  | "sword"
  | "shield"
  | "spear"
  | "bow"
  | "axe"
  | "cannon"
  | "pistol"
  | "rifle"
  | "laser_sword"
  | "plasma_rifle"
  | "oil_bottle"
  | "jerrycan"
  | "lantern"
  | "treasure_chest"
  | "mug"
  | "laptop"
  | "phone"
  | "torch"
  | "wrench"
  | "hammer";

export type PropVfxKind = "none" | "muzzle_flash" | "slash_trail" | "sparks" | "torch_flame" | "liquid_spill";

export interface GripSpec {
  targetLengthM: number;
  gripRatio: [number, number, number];
  tipRatio: [number, number, number];
  /** Orientation relative to stable character frame (right, up, front); mirrored on X/Y for Left hand! */
  worldEuler: [number, number, number];
  defaultVfx: PropVfxKind;
}

export const GRIP_SPECS: Record<UniversalPropKind, GripSpec> = {
  // Melee & polearms angle cleanly UP & OUT away from face (negative Z leans outward for Right hand)
  sword: { targetLengthM: 0.78, gripRatio: [0.5, 0.14, 0.5], tipRatio: [0.5, 0.98, 0.5], worldEuler: [0.28, 0, -0.45], defaultVfx: "slash_trail" },
  laser_sword: { targetLengthM: 0.84, gripRatio: [0.5, 0.12, 0.5], tipRatio: [0.5, 0.99, 0.5], worldEuler: [0.26, 0, -0.42], defaultVfx: "slash_trail" },
  shield: { targetLengthM: 0.48, gripRatio: [0.5, 0.5, 0.15], tipRatio: [0.5, 0.5, 0.95], worldEuler: [0, 0.35, 0], defaultVfx: "none" },
  spear: { targetLengthM: 1.32, gripRatio: [0.5, 0.42, 0.5], tipRatio: [0.5, 0.99, 0.5], worldEuler: [0.22, 0, -0.2], defaultVfx: "none" },
  bow: { targetLengthM: 0.76, gripRatio: [0.5, 0.5, 0.72], tipRatio: [0.5, 0.5, 0.1], worldEuler: [0, -0.35, 0.08], defaultVfx: "none" },
  axe: { targetLengthM: 0.62, gripRatio: [0.5, 0.2, 0.5], tipRatio: [0.85, 0.86, 0.5], worldEuler: [0.26, 0, -0.46], defaultVfx: "none" },
  cannon: { targetLengthM: 1.05, gripRatio: [0.5, 0.25, 0.25], tipRatio: [0.5, 0.62, 0.99], worldEuler: [0, 0, 0], defaultVfx: "muzzle_flash" },
  // Firearms always point FORWARD (+Z) with outward yaw so muzzle flash clears chin/torso!
  pistol: { targetLengthM: 0.3, gripRatio: [0.5, 0.2, 0.26], tipRatio: [0.5, 0.72, 0.98], worldEuler: [0.05, -0.36, -0.18], defaultVfx: "muzzle_flash" },
  rifle: { targetLengthM: 0.62, gripRatio: [0.5, 0.24, 0.32], tipRatio: [0.5, 0.7, 0.99], worldEuler: [0.04, -0.28, 0], defaultVfx: "muzzle_flash" },
  plasma_rifle: { targetLengthM: 0.64, gripRatio: [0.5, 0.24, 0.3], tipRatio: [0.5, 0.68, 0.99], worldEuler: [0.04, -0.28, 0], defaultVfx: "muzzle_flash" },
  // Tools & everyday props stay cleanly upright or tilted outward to pour!
  oil_bottle: { targetLengthM: 0.28, gripRatio: [0.5, 0.48, 0.5], tipRatio: [0.5, 0.98, 0.5], worldEuler: [0.42, 0, -0.88], defaultVfx: "liquid_spill" },
  jerrycan: { targetLengthM: 0.3, gripRatio: [0.5, 0.86, 0.5], tipRatio: [0.88, 0.92, 0.5], worldEuler: [0, -0.2, -0.1], defaultVfx: "none" },
  lantern: { targetLengthM: 0.28, gripRatio: [0.5, 0.92, 0.5], tipRatio: [0.5, 0.45, 0.5], worldEuler: [0, 0, 0], defaultVfx: "torch_flame" },
  treasure_chest: { targetLengthM: 0.34, gripRatio: [0.5, 0.2, 0.5], tipRatio: [0.5, 0.85, 0.5], worldEuler: [0, 0, 0], defaultVfx: "none" },
  mug: { targetLengthM: 0.14, gripRatio: [0.18, 0.5, 0.5], tipRatio: [0.5, 0.96, 0.5], worldEuler: [0, 0, 0], defaultVfx: "none" },
  laptop: { targetLengthM: 0.28, gripRatio: [0.5, 0.15, 0.22], tipRatio: [0.5, 0.85, 0.6], worldEuler: [0.15, -0.25, 0], defaultVfx: "none" },
  phone: { targetLengthM: 0.15, gripRatio: [0.5, 0.42, 0.5], tipRatio: [0.5, 0.9, 0.55], worldEuler: [-0.2, -0.2, 0], defaultVfx: "none" },
  torch: { targetLengthM: 0.46, gripRatio: [0.5, 0.22, 0.5], tipRatio: [0.5, 0.96, 0.5], worldEuler: [0.14, 0, -0.2], defaultVfx: "torch_flame" },
  wrench: { targetLengthM: 0.3, gripRatio: [0.5, 0.24, 0.5], tipRatio: [0.5, 0.95, 0.5], worldEuler: [0.18, 0, -0.35], defaultVfx: "sparks" },
  hammer: { targetLengthM: 0.32, gripRatio: [0.5, 0.2, 0.5], tipRatio: [0.5, 0.9, 0.72], worldEuler: [0.18, 0, -0.4], defaultVfx: "sparks" },
};

const _DEFAULT_LIGHT: [number, number, number] = [0.55, 0.72, 0.45];

/** Build crisp ink-outlined, hand-painted @RicksClips3000 weapon, tool, or prop mesh in metre-space. */
export function buildUniversalPropMesh(kind: UniversalPropKind, catalogKey?: string): THREE.Group {
  if (catalogKey) {
    const cat = cloneGameModel(catalogKey, 1.0, { maxDim: GRIP_SPECS[kind].targetLengthM });
    if (cat) return cat;
  }

  const g = new THREE.Group();
  g.name = `prop_${kind}`;

  const pm = (color: string, sheen = 0.25) =>
    paintMat({ color, shade: [0.68, 0.62, 0.72], bright: 0.06, rim: 0.14, sheen, paint: 0.85, light: _DEFAULT_LIGHT });
  const hullMat = inkMat(INK, THREE.BackSide);
  const steelM = pm("#d6e0ec", 0.5);
  const darkM = pm("#334155", 0.35);
  const woodM = pm("#a06236", 0.2);
  const goldM = pm("#f5b82e", 0.55);

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0, inkPad = 0.08) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    const h = new THREE.Mesh(geo, hullMat);
    h.scale.set(1 + inkPad, 1 + inkPad * 0.6, 1 + inkPad);
    m.add(h);
    g.add(m);
    return m;
  };

  switch (kind) {
    case "sword":
      add(new THREE.CylinderGeometry(0.022, 0.025, 0.18, 10), woodM, 0, 0.09, 0, 0, 0, 0.25);
      add(bevelBox(0.2, 0.04, 0.05, 0.01), goldM, 0, 0.19, 0, 0, 0, 0.14);
      add(bevelBox(0.065, 0.56, 0.02, 0.008), steelM, 0, 0.49, 0, 0, 0, 0.12);
      break;
    case "laser_sword": {
      add(new THREE.CylinderGeometry(0.024, 0.026, 0.2, 10), darkM, 0, 0.1, 0, 0, 0, 0.25);
      const blade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.022, 0.64, 12),
        new THREE.MeshBasicMaterial({ color: "#7dd3fc", toneMapped: false })
      );
      blade.position.set(0, 0.52, 0);
      g.add(blade);
      if (typeof document !== "undefined") {
        const halo = makeHaloSprite("#00e5ff", 0.55, 0.55);
        halo.position.set(0, 0.52, 0);
        g.add(halo);
      }
      break;
    }
    case "shield":
      add(bevelBox(0.42, 0.48, 0.055, 0.045), pm("#1d4ed8", 0.35), 0, 0.24, 0, 0, 0, 0.08);
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.075, 16).rotateX(Math.PI / 2), goldM, 0, 0.25, 0.02, 0, 0, 0.12);
      break;
    case "spear":
      add(new THREE.CylinderGeometry(0.02, 0.022, 1.08, 10), woodM, 0, 0.54, 0, 0, 0, 0.26);
      add(new THREE.ConeGeometry(0.058, 0.22, 6), steelM, 0, 1.19, 0, 0, 0, 0.16);
      break;
    case "bow": {
      add(new THREE.TorusGeometry(0.36, 0.022, 8, 22, Math.PI), woodM, 0, 0.38, 0, 0, -Math.PI / 2, 0.18);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.72, 6), inkMat("#f8fafc"));
      str.position.set(0, 0.38, -0.02);
      g.add(str);
      break;
    }
    case "axe":
      add(new THREE.CylinderGeometry(0.022, 0.025, 0.56, 10), woodM, 0, 0.28, 0, 0, 0, 0.24);
      add(bevelBox(0.2, 0.15, 0.036, 0.015), steelM, 0.09, 0.52, 0, 0, 0, 0.14);
      break;
    case "pistol":
      add(bevelBox(0.04, 0.11, 0.055, 0.01), woodM, 0, 0.055, 0.03, 0, 0, 0.18);
      add(bevelBox(0.044, 0.055, 0.24, 0.01), darkM, 0, 0.13, 0.13, 0, 0, 0.14);
      break;
    case "rifle":
      add(bevelBox(0.046, 0.12, 0.2, 0.012), woodM, 0, 0.07, 0, 0, 0, 0.16);
      add(bevelBox(0.048, 0.07, 0.42, 0.012), darkM, 0, 0.12, 0.2, 0, 0, 0.12);
      add(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8).rotateX(Math.PI / 2), steelM, 0, 0.13, 0.49, 0, 0, 0.22);
      break;
    case "plasma_rifle": {
      add(bevelBox(0.06, 0.13, 0.48, 0.018), darkM, 0, 0.1, 0.18, 0, 0, 0.12);
      const glow = new THREE.Mesh(
        bevelBox(0.07, 0.038, 0.34, 0.01),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false })
      );
      glow.position.set(0, 0.13, 0.26);
      g.add(glow);
      break;
    }
    case "oil_bottle": {
      const amber = pm("#f59e0b", 0.55);
      add(new THREE.CylinderGeometry(0.068, 0.076, 0.18, 14), amber, 0, 0.09, 0, 0, 0, 0.14);
      add(new THREE.CylinderGeometry(0.025, 0.038, 0.08, 12), amber, 0, 0.21, 0, 0, 0, 0.18);
      break;
    }
    case "jerrycan":
      add(bevelBox(0.2, 0.26, 0.12, 0.025), pm("#dc2626", 0.3), 0, 0.13, 0, 0, 0, 0.1);
      add(bevelBox(0.11, 0.045, 0.032, 0.01), darkM, 0, 0.28, 0, 0, 0, 0.18);
      break;
    case "lantern": {
      // Open-cage ship lantern: base + hood + 4 slim struts + bright visible warm amber glass core!
      add(bevelBox(0.14, 0.036, 0.14, 0.01), darkM, 0, 0.018, 0, 0, 0, 0.14);
      add(bevelBox(0.15, 0.04, 0.15, 0.014), darkM, 0, 0.22, 0, 0, 0, 0.14);
      add(new THREE.ConeGeometry(0.082, 0.06, 4).rotateY(Math.PI / 4), darkM, 0, 0.26, 0, 0, 0, 0.14);
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.048, 0.165, 12),
        new THREE.MeshBasicMaterial({ color: "#ffe588", toneMapped: false })
      );
      glass.position.set(0, 0.12, 0);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 10, 8),
        new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })
      );
      flame.position.set(0, 0.115, 0);
      for (const sx of [-0.056, 0.056]) {
        for (const sz of [-0.056, 0.056]) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 6), darkM);
          bar.position.set(sx, 0.12, sz);
          g.add(bar);
        }
      }
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 14), goldM);
      loop.position.set(0, 0.305, 0);
      g.add(glass, flame, loop);
      break;
    }
    case "torch": {
      add(new THREE.CylinderGeometry(0.022, 0.018, 0.4, 10), woodM, 0, 0.2, 0, 0, 0, 0.22);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.08, 10), darkM);
      wrap.position.set(0, 0.4, 0);
      g.add(wrap);
      break;
    }
    case "wrench":
      add(bevelBox(0.03, 0.24, 0.02, 0.006), steelM, 0, 0.12, 0, 0, 0, 0.22);
      add(new THREE.TorusGeometry(0.04, 0.014, 8, 14, Math.PI * 1.45), steelM, 0, 0.26, 0, 0, 0, 0.2);
      break;
    case "hammer":
      add(new THREE.CylinderGeometry(0.02, 0.022, 0.28, 10), woodM, 0, 0.14, 0, 0, 0, 0.24);
      add(bevelBox(0.062, 0.062, 0.14, 0.012), darkM, 0, 0.28, 0, 0, 0, 0.15);
      break;
    case "mug": {
      add(new THREE.CylinderGeometry(0.048, 0.042, 0.12, 14), pm("#f8fafc", 0.45), 0, 0.06, 0, 0, 0, 0.16);
      const coffeeTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.041, 0.041, 0.01, 12),
        new THREE.MeshStandardMaterial({ color: "#4a2a14", roughness: 0.25 })
      );
      coffeeTop.position.set(0, 0.116, 0);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI), pm("#f8fafc", 0.45));
      handle.position.set(-0.048, 0.065, 0);
      handle.rotation.z = Math.PI * 0.5;
      g.add(coffeeTop, handle);
      break;
    }
    case "laptop":
      add(bevelBox(0.24, 0.018, 0.17, 0.005), steelM, 0, 0.009, 0, 0, 0, 0.12);
      add(bevelBox(0.24, 0.16, 0.012, 0.005), darkM, 0, 0.09, -0.08, -0.22, 0, 0.12);
      break;
    case "phone": {
      add(bevelBox(0.075, 0.14, 0.012, 0.004), darkM, 0, 0.07, 0, 0, 0, 0.14);
      const scr = new THREE.Mesh(
        bevelBox(0.062, 0.115, 0.005, 0.002),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false })
      );
      scr.position.set(0, 0.07, 0.006);
      g.add(scr);
      break;
    }
    case "treasure_chest":
      add(bevelBox(0.32, 0.2, 0.22, 0.02), woodM, 0, 0.1, 0, 0, 0, 0.12);
      add(bevelBox(0.34, 0.05, 0.24, 0.012), goldM, 0, 0.2, 0, 0, 0, 0.12);
      break;
    default:
      add(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 14).rotateX(Math.PI / 2), darkM, 0, 0.3, 0.32, 0, 0, 0.1);
      add(bevelBox(0.38, 0.24, 0.4, 0.04), woodM, 0, 0.12, 0.22, 0, 0, 0.1);
      break;
  }
  return g;
}

export interface PrecisionGripResult {
  socketGroup: THREE.Group;
  gripError: number;
  tipWorldLocalD: THREE.Vector3;
  boxSizeM: THREE.Vector3;
}

/** Pure Box3 computation locking exact grip handle ratio to (0,0,0) inside gripPivot. */
export function computePrecisionGripTransform(mesh: THREE.Object3D, spec: GripSpec): {
  gripPivot: THREE.Group;
  gripPointM: THREE.Vector3;
  tipLocalM: THREE.Vector3;
  boxSizeM: THREE.Vector3;
  gripError: number;
} {
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const size = new THREE.Vector3();
  box.getSize(size);

  const gripPt = new THREE.Vector3(
    box.min.x + size.x * spec.gripRatio[0],
    box.min.y + size.y * spec.gripRatio[1],
    box.min.z + size.z * spec.gripRatio[2]
  );
  const tipPt = new THREE.Vector3(
    box.min.x + size.x * spec.tipRatio[0],
    box.min.y + size.y * spec.tipRatio[1],
    box.min.z + size.z * spec.tipRatio[2]
  );

  const gripPivot = new THREE.Group();
  gripPivot.name = "grip_pivot";
  mesh.position.sub(gripPt);
  gripPivot.add(mesh);
  gripPivot.updateMatrixWorld(true);

  const postBox = new THREE.Box3().setFromObject(gripPivot);
  const checkGrip = new THREE.Vector3(
    postBox.min.x + size.x * spec.gripRatio[0],
    postBox.min.y + size.y * spec.gripRatio[1],
    postBox.min.z + size.z * spec.gripRatio[2]
  );
  return {
    gripPivot,
    gripPointM: gripPt,
    tipLocalM: tipPt.clone().sub(gripPt),
    boxSizeM: size,
    gripError: checkGrip.length(),
  };
}

/** Soft additive cinematic action VFX anchored cleanly at tool/weapon tip (NO solid yellow cones or macaroni rings!). */
export function attachPropActionVfx(
  gripPivot: THREE.Group,
  tipLocalM: THREE.Vector3,
  vfx: PropVfxKind,
  frame: number
): void {
  if (vfx === "none" || typeof document === "undefined") return;
  const g = new THREE.Group();
  g.position.copy(tipLocalM);
  g.name = `prop_vfx_${vfx}`;
  g.userData.noAO = true;
  g.userData.noInk = true;

  if (vfx === "muzzle_flash") {
    const pulse = (frame % 10) < 4 ? 1.0 - (frame % 10) * 0.2 : 0.45;
    const halo = makeHaloSprite("#ffd266", 0.36 * pulse + 0.14, 0.85 * pulse);
    halo.position.z = 0.05;
    const core = makeHaloSprite("#ffffff", 0.18 * pulse + 0.06, 0.95);
    core.position.z = 0.04;
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: softPuffTex(), color: "#cbd5e1", transparent: true, opacity: 0.22, depthWrite: false })
    );
    puff.scale.setScalar(0.28);
    puff.position.set(0, 0.05, 0.18);
    g.add(puff, halo, core);
  } else if (vfx === "slash_trail") {
    const arcGeo = new THREE.PlaneGeometry(0.45, 0.45);
    const arcMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uPhase: { value: frame * 0.25 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uPhase;
        void main() {
          vec2 p = vUv - vec2(0.5);
          float r = length(p);
          float ang = atan(p.y, p.x);
          float band = smoothstep(0.32, 0.44, r) * (1.0 - smoothstep(0.44, 0.5, r));
          float sweep = smoothstep(-1.4, 0.7, sin(ang + uPhase * 0.4)) * smoothstep(-2.4, 1.1, ang);
          float a = band * sweep * 0.52;
          gl_FragColor = vec4(vec3(0.55, 0.9, 1.0), a);
        }
      `,
    });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.position.set(-0.08, -0.22, 0.04);
    g.add(arc);
  } else if (vfx === "torch_flame") {
    const flicker = 0.88 + Math.sin(frame * 0.8) * 0.14;
    const outer = makeHaloSprite("#ff7a22", 0.34 * flicker, 0.72);
    outer.position.y = 0.06;
    const inner = makeHaloSprite("#fff5a8", 0.18 * flicker, 0.92);
    inner.position.y = 0.04;
    g.add(outer, inner);
  } else if (vfx === "liquid_spill") {
    // Smooth continuous pouring amber stream curve (NOT disconnected balls!)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, -0.1, 0.02),
      new THREE.Vector3(0.14, -0.34, 0.04),
    ]);
    const streamMat = new THREE.MeshPhysicalMaterial({
      color: "#fbbf24",
      roughness: 0.08,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1.0,
    });
    const stream = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 8, false), streamMat);
    g.add(stream);
  } else if (vfx === "sparks") {
    const spMat = new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.85, toneMapped: false });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + frame * 0.4;
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.09, 4), spMat);
      sp.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.06, Math.sin(a) * 0.04);
      sp.rotation.z = a;
      g.add(sp);
    }
  }
  gripPivot.add(g);
}

/** Attach weapon/tool onto character handR / handL oriented in STABLE character frame (zero face-slashing!). */
export function attachPrecisionGrip(
  charGroup: THREE.Group,
  kind: UniversalPropKind,
  opts: {
    hand?: "R" | "L";
    catalogKey?: string;
    vfx?: PropVfxKind;
    /** Set false to suppress combat/flash VFX on calm or idle dialogue beats (e.g. pistol muzzle flash only on shot word!). */
    vfxActive?: boolean;
    /** Additional per-beat orientation offset [rx, ry, rz] (radians) for dynamic sword raises / pours / aiming. */
    eulerOffset?: [number, number, number];
    frame?: number;
  } = {}
): PrecisionGripResult | null {
  const jt = charGroup.userData.joints as Joints | undefined;
  if (!jt) return null;

  const side = opts.hand ?? "R";
  const handPt = side === "R" ? jt.handR : jt.handL;
  const spec = GRIP_SPECS[kind];

  const propMesh = buildUniversalPropMesh(kind, opts.catalogKey);
  const { gripPivot, tipLocalM, boxSizeM, gripError } = computePrecisionGripTransform(propMesh, spec);
  const activeVfx: PropVfxKind = opts.vfxActive === false ? "none" : (opts.vfx ?? spec.defaultVfx);
  attachPropActionVfx(gripPivot, tipLocalM, activeVfx, opts.frame ?? 0);

  // Rotate outward away from face/torso in socket frame (right = +X = screen-right/char-left):
  // char Right hand (screen-left, -X) needs +Z tilt for negative worldEuler[2], and same Y sign.
  const signZ = side === "R" ? -1 : 1;
  const signY = side === "R" ? 1 : -1;
  const eo = opts.eulerOffset ?? [0, 0, 0];
  gripPivot.scale.setScalar(1 / D_SCALE);
  gripPivot.rotation.set(
    spec.worldEuler[0] + eo[0],
    (spec.worldEuler[1] + eo[1]) * signY,
    (spec.worldEuler[2] + eo[2]) * signZ
  );

  // Use STABLE character world basis (right = up × front, up = +Y, fwd = jt.front)
  const up = new THREE.Vector3(0, 1, 0);
  const fwd = jt.front.clone();
  fwd.y = 0;
  if (fwd.lengthSq() < 1e-5) fwd.set(0, 0, 1);
  else fwd.normalize();
  const right = new THREE.Vector3().crossVectors(up, fwd).normalize();

  const socketGroup = new THREE.Group();
  socketGroup.name = `socket_${side}_${kind}`;
  socketGroup.position.copy(handPt).addScaledVector(fwd, 0.04);
  socketGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));
  socketGroup.add(gripPivot);
  charGroup.add(socketGroup);

  return {
    socketGroup,
    gripError,
    tipWorldLocalD: tipLocalM.clone().divideScalar(D_SCALE),
    boxSizeM,
  };
}

/**
 * Attach ANY custom 3D prop Group (e.g. glass dropper bottle, stamp, compass, phone, tray) strictly to handR/handL
 * using the stable character basis with AUTOMATIC TORSO ANTI-CLIPPING clearance!
 * - Studio v8.0 Fix: converts `offsetM` properly from metres into D-units (`m / D_SCALE`) AND automatically computes
 *   the prop's 3D Box3 so large props are pushed forward (+fwd) cleanly outside the stickman torso cylinder!
 */
export function attachCustomPropToHand(
  charGroup: THREE.Group,
  propGroup: THREE.Group,
  opts: {
    hand?: "R" | "L";
    offsetM?: [number, number, number];
    euler?: [number, number, number];
    name?: string;
    /** Auto-enforce forward torso clearance (default true so props NEVER slice through chest/belly!). */
    avoidTorsoClip?: boolean;
  } = {}
): THREE.Group | null {
  const jt = charGroup.userData.joints as Joints | undefined;
  if (!jt) return null;
  const side = opts.hand ?? "R";
  const handPt = side === "R" ? jt.handR : jt.handL;
  const up = new THREE.Vector3(0, 1, 0);
  const fwd = jt.front.clone();
  fwd.y = 0;
  if (fwd.lengthSq() < 1e-5) fwd.set(0, 0, 1);
  else fwd.normalize();
  const right = new THREE.Vector3().crossVectors(up, fwd).normalize();

  const pivot = new THREE.Group();
  pivot.scale.setScalar(1 / D_SCALE);
  if (opts.euler) pivot.rotation.set(...opts.euler);
  pivot.add(propGroup);

  // Convert metre offset accurately into character D-space!
  const offD = opts.offsetM
    ? new THREE.Vector3(opts.offsetM[0] / D_SCALE, opts.offsetM[1] / D_SCALE, opts.offsetM[2] / D_SCALE)
    : new THREE.Vector3();

  // Automatic 3D Box3 torso + HEAD/HAT anti-clipping push-out (guarantees ZERO prop-through-chest or prop-through-head/cap bug!)
  if (opts.avoidTorsoClip !== false) {
    pivot.updateMatrixWorld(true);
    const localBox = new THREE.Box3().setFromObject(pivot);
    const torsoCenter = jt.spine(0.55).p;
    const handFwdFromTorso = handPt.clone().sub(torsoCenter).dot(fwd);
    const minBackZInD = localBox.min.z; // local Z is aligned with character +fwd inside socketGroup!
    const torsoSafeEdgeD = 0.48; // 0.365 bean rmax + 0.045 ink + 0.07 buffer (~0.22 m)
    const propBackEdgeFromTorso = handFwdFromTorso + 0.04 + offD.z + minBackZInD;
    if (propBackEdgeFromTorso < torsoSafeEdgeD) {
      offD.z += torsoSafeEdgeD - propBackEdgeFromTorso;
    }

    // Studio v8.8 Head + Hat Sphere Exclusion Guard (prevents paddles/signs/tools from impaling head or cap!)
    const propCenterLocal = new THREE.Vector3();
    const propHalfLocal = new THREE.Vector3();
    localBox.getCenter(propCenterLocal);
    localBox.getSize(propHalfLocal).multiplyScalar(0.5);
    const propWorldD = handPt
      .clone()
      .addScaledVector(fwd, 0.04 + offD.z + propCenterLocal.z)
      .addScaledVector(right, offD.x + propCenterLocal.x)
      .addScaledVector(up, offD.y + propCenterLocal.y);
    const headCenterD = jt.head.clone().addScaledVector(up, 0.08);
    const headSafeR = 0.72; // covers head sphere (0.50 D) + cap brim + ink ring!
    const deltaH = propWorldD.clone().sub(headCenterD);
    const distH = deltaH.length();
    const propRad = Math.min(0.65, Math.max(propHalfLocal.x, propHalfLocal.z) * 0.75);
    if (distH < headSafeR + propRad) {
      const pushOut = headSafeR + propRad - distH + 0.1;
      const sideSign = side === "R" ? -1 : 1; // right hand sits on -right side; push cleanly outward away from head!
      offD.x += sideSign * pushOut * 0.85;
      offD.z += pushOut * 0.45;
    }
  }
  pivot.position.copy(offD);

  const socketGroup = new THREE.Group();
  socketGroup.name = opts.name ?? `socket_custom_${side}`;
  socketGroup.position.copy(handPt).addScaledVector(fwd, 0.04);
  socketGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));
  socketGroup.add(pivot);
  charGroup.add(socketGroup);
  return socketGroup;
}
