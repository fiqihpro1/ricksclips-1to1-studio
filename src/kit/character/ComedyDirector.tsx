// @RicksClips3000 6-Pillar Comedy Director Engine (Studio v7.0):
// 1. Stepped Pose-to-Pose & Extreme Silhouettes (anticipate -> snap 2-5f -> hold 7-14f -> settle, comic falls/hops)
// 2. Modular Prop Physical Comedy (eulerOffset swings, wind-up/strike/recoil, flying spinning hats!)
// 3. Staggered Crowd & Sidekick Chain Reactions (+2..+4f wave cascade + phase-offset laughs)
// 4. Audio-Driven Word Anchor Helpers (findWordF / snap events strictly to words.json)
// 5. 3D Cartoon Visual Gag Pop-Icons (exclamation, question, anger_vein, dizzy_stars, impact_burst, steam_puffs, sweat_pop)
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { TimedWord } from "../../../kit/captions";
import { INK, inkMat } from "../../../kit/character/paint";
import { bevelBox } from "../../../kit/world/clutter";
import type { ActingBeat } from "./ActingTimeline";

export interface PoseKey {
  f: number;
  dx?: number;
  dy?: number;
  dz?: number;
  lean?: [number, number];
  /** Whole-character comic rotation around Z axis (rad; e.g. 1.38 = flat KO / laugh-fall!). */
  fallRotZ?: number;
  /** Rapid 2-5f snap-in duration (default 3f). */
  snapF?: number;
}

const easeOutSnap = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 4);

/** Evaluate crisp @RicksClips3000 stepped pose-to-pose motion (ZERO floaty filler sine!). */
export function evalPoseToPose(
  frame: number,
  keys: PoseKey[]
): { dx: number; dy: number; dz: number; lean: [number, number]; fallRotZ: number } {
  if (!keys.length) return { dx: 0, dy: 0, dz: 0, lean: [0, 0], fallRotZ: 0 };
  const sorted = [...keys].sort((a, b) => a.f - b.f);
  if (frame <= sorted[0].f) {
    const k = sorted[0];
    return { dx: k.dx ?? 0, dy: k.dy ?? 0, dz: k.dz ?? 0, lean: k.lean ?? [0, 0], fallRotZ: k.fallRotZ ?? 0 };
  }
  let idx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (frame >= sorted[i].f) idx = i;
  }
  const cur = sorted[idx];
  const prev = sorted[Math.max(0, idx - 1)];
  const snap = Math.max(1, cur.snapF ?? 3);
  const t = idx === 0 ? 1 : easeOutSnap(Math.min(1, (frame - cur.f) / snap));
  const l = (a = 0, b = 0) => a + (b - a) * t;
  return {
    dx: l(prev.dx, cur.dx),
    dy: l(prev.dy, cur.dy),
    dz: l(prev.dz, cur.dz),
    lean: [l(prev.lean?.[0], cur.lean?.[0]), l(prev.lean?.[1], cur.lean?.[1])],
    fallRotZ: l(prev.fallRotZ, cur.fallRotZ),
  };
}

/** Parabolic cartoon hop peaking at `heightM` over `durF` frames (0 before/after). */
export function evalComicHop(frame: number, f0: number, durF = 10, heightM = 0.55): number {
  const df = frame - f0;
  if (df < 0 || df > durF) return 0;
  const u = df / Math.max(1, durF);
  return 4 * heightM * u * (1 - u);
}

/** Wrap a character in a grounded feet-pivot group so comic fallRotZ rotates around its OWN ankles (never world origin!). */
export function wrapWithFeetPivot(
  charGroup: THREE.Group,
  anchorX_D: number,
  anchorY_D: number,
  anchorZ_D: number,
  fallRotZ: number,
  dxD = 0,
  dyD = 0,
  dzD = 0
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(anchorX_D + dxD, anchorY_D + dyD, anchorZ_D + dzD);
  pivot.rotation.z = fallRotZ;
  charGroup.position.set(-anchorX_D, -anchorY_D, -anchorZ_D);
  pivot.add(charGroup);
  return pivot;
}

/** Apply extreme comic displacement/tilt directly (prefer wrapWithFeetPivot when fallRotZ != 0). */
export function applyComicBodyTilt(group: THREE.Group, fallRotZ: number, dx = 0, dy = 0, dz = 0): void {
  if (Math.abs(dx) > 1e-4 || Math.abs(dy) > 1e-4 || Math.abs(dz) > 1e-4) {
    group.position.x += dx;
    group.position.y += dy;
    group.position.z += dz;
  }
  if (Math.abs(fallRotZ) > 1e-4) {
    group.rotation.z += fallRotZ;
  }
}

export type PropActionKind = "sword_point" | "sword_slash" | "lantern_panic" | "mug_sip" | "bonk_recoil";

/** Evaluate animated prop eulerOffset ([rx, ry, rz] rad) driven strictly by audio beat frame `triggerF`. */
export function evalPropAction(frame: number, triggerF: number, kind: PropActionKind, durF = 14): [number, number, number] {
  const df = frame - triggerF;
  if (kind === "lantern_panic") {
    if (df < 0 || df > durF) return [0, 0, Math.sin(frame * 0.22) * 0.08];
    return [Math.sin(df * 0.95) * 0.28, 0, Math.cos(df * 1.1) * 0.55];
  }
  if (df < -4 || df > durF) return [0, 0, 0];
  if (kind === "sword_point") {
    if (df < 0) return [-0.35, 0, -0.25]; // wind-up anticipation
    const k = Math.min(1, df / 3);
    const out = df > durF - 5 ? (durF - df) / 5 : 1;
    return [0.85 * k * out, 0.25 * k * out, -0.15 * k * out];
  }
  if (kind === "sword_slash") {
    if (df < 0) return [-0.95, -0.35, 0.45]; // wind-up high!
    if (df < 3) return [1.15, 0.35, -0.95]; // 2f snap slash!
    const settle = Math.max(0, 1 - (df - 3) / Math.max(1, durF - 3));
    return [0.95 * settle, 0.2 * settle, -0.75 * settle];
  }
  if (kind === "mug_sip") {
    const k = df < 0 ? 0 : Math.min(1, df / 4);
    const out = df > durF - 4 ? Math.max(0, (durF - df) / 4) : 1;
    return [-0.58 * k * out, 0, -0.22 * k * out];
  }
  // bonk_recoil
  const env = Math.max(0, 1 - df / Math.max(1, durF));
  return [Math.sin(df * 1.6) * 1.1 * env, 0, Math.cos(df * 1.2) * 0.85 * env];
}

/** Stagger a crowd/sidekick's acting beats by +2..+4f wave cascade per member index. */
export function staggerCrowdBeats(beats: ActingBeat[], memberIdx: number, lagPerMemberF = 3): ActingBeat[] {
  const shift = memberIdx * lagPerMemberF;
  return beats.map((b) => ({
    ...b,
    f0: b.f0 + shift,
    f1: b.f1 !== undefined ? b.f1 + shift : undefined,
  }));
}

/** Lookup the exact start frame of a unique content word inside words.json (audio-driven animation anchor!). */
export function findWordF(words: TimedWord[], needle: string, fps = 30, occurrence = 0): number {
  const q = needle.toLowerCase().trim();
  let seen = 0;
  for (const w of words) {
    if (w.w.toLowerCase().includes(q)) {
      if (seen === occurrence) return Math.round(w.a * fps);
      seen++;
    }
  }
  return 0;
}

/** Draw a crisp billboarded cartoon CanvasTexture icon (e.g. "!", "?", "💢"). */
function makeIconTexture(kind: "exclamation" | "question" | "anger_vein"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128);
  g.lineJoin = "round";
  g.lineCap = "round";
  if (kind === "exclamation" || kind === "question") {
    const glyph = kind === "exclamation" ? "!" : "?";
    g.font = "900 104px 'Montserrat', 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 18;
    g.strokeStyle = INK;
    g.strokeText(glyph, 64, 68);
    g.fillStyle = kind === "exclamation" ? "#ef4444" : "#facc15";
    g.fillText(glyph, 64, 68);
  } else {
    // Classic 4-arc comic anger cross-vein popping mark
    g.strokeStyle = "#dc2626";
    g.lineWidth = 14;
    const arcs: Array<[number, number, number, number]> = [
      [28, 28, 0, Math.PI * 0.5],
      [100, 28, Math.PI * 0.5, Math.PI],
      [100, 100, Math.PI, Math.PI * 1.5],
      [28, 100, Math.PI * 1.5, Math.PI * 2],
    ];
    for (const [cx, cy, a0, a1] of arcs) {
      g.beginPath();
      g.arc(cx, cy, 26, a0, a1);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type ComicGagKind =
  | "exclamation"
  | "question"
  | "anger_vein"
  | "dizzy_stars"
  | "impact_burst"
  | "steam_puffs"
  | "sweat_pop";

export interface ComicGagSpec {
  kind: ComicGagKind;
  pos: [number, number, number];
  f0: number;
  f1: number;
  scale?: number;
}

/** 3D cartoon visual gag pop-icons (exclamation, question, anger vein, dizzy stars, impact burst, steam, sweat). */
export const ComicGagFX: React.FC<{ gags: ComicGagSpec[] }> = ({ gags }) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    const active = gags.filter((gg) => frame >= gg.f0 && frame < gg.f1);
    if (!active.length) return;
    const root = new THREE.Group();
    root.name = `comic_gags_f${frame}`;
    root.userData.noAO = true;
    root.userData.noInk = true;

    for (const gg of active) {
      const df = frame - gg.f0;
      const sc = gg.scale ?? 1.0;
      const pop = Math.min(1.18, easeOutSnap((df + 1) / 3) * (df < 3 ? 1.18 : 1.0));
      const g = new THREE.Group();
      g.position.set(...gg.pos);
      g.userData.noAO = true;
      g.userData.noInk = true;

      if (gg.kind === "exclamation" || gg.kind === "question" || gg.kind === "anger_vein") {
        const tex = makeIconTexture(gg.kind);
        if (tex) {
          const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
          const sp = new THREE.Sprite(mat);
          const pulse = gg.kind === "anger_vein" ? 1 + Math.sin(df * 1.1) * 0.14 : 1;
          sp.scale.setScalar(0.56 * sc * pop * pulse);
          sp.renderOrder = 20;
          g.position.y += gg.kind === "anger_vein" ? 0 : Math.sin(df * 0.45) * 0.08;
          g.add(sp);
        }
      } else if (gg.kind === "dizzy_stars") {
        const starMat = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });
        const rimMat = inkMat(INK, THREE.BackSide);
        for (let i = 0; i < 3; i++) {
          const ang = df * 0.34 + (i * Math.PI * 2) / 3;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * sc, 0), starMat);
          const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 * sc, 0), rimMat);
          star.add(hull);
          star.position.set(Math.cos(ang) * 0.48 * sc, Math.sin(ang * 2) * 0.06, Math.sin(ang) * 0.3 * sc);
          star.rotation.set(df * 0.2, df * 0.35, 0);
          g.add(star);
        }
      } else if (gg.kind === "impact_burst") {
        // Smooth decaying yellow->white cartoon collision starburst (zero 1f strobing flicker!)
        const u = df / Math.max(1, gg.f1 - gg.f0);
        const fade = Math.max(0.15, 1 - u);
        const col = new THREE.Color("#ffffff").lerp(new THREE.Color("#fde047"), Math.min(1, u * 1.4));
        const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: fade });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11 * sc, 0.72 * sc * pop, 4), mat);
          spike.position.set(Math.cos(a) * 0.28 * sc, Math.sin(a) * 0.28 * sc, 0);
          spike.rotation.z = a - Math.PI / 2;
          g.add(spike);
        }
        g.quaternion.copy(camera.quaternion);
      } else if (gg.kind === "steam_puffs") {
        for (const sx of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            const p = ((df + k * 5) % 10) / 10;
            // Fade smoothly to 0 at cycle reset so flaw_scan & eye see organic puff drift (no pop!)
            const sMat = new THREE.MeshBasicMaterial({ color: "#f8fafc", transparent: true, opacity: 0.42 * (1 - p) });
            const puff = new THREE.Mesh(new THREE.SphereGeometry((0.065 + p * 0.085) * sc, 10, 8), sMat);
            puff.position.set(sx * (0.28 + p * 0.36) * sc, p * 0.42 * sc, 0);
            g.add(puff);
          }
        }
      } else if (gg.kind === "sweat_pop") {
        const dMat = new THREE.MeshBasicMaterial({ color: "#7dd3fc", toneMapped: false });
        for (let i = 0; i < 3; i++) {
          const t = Math.min(1, (df + i) / Math.max(1, gg.f1 - gg.f0));
          const sx = i === 1 ? -1 : 1;
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065 * sc, 8, 6), dMat);
          drop.scale.set(0.75, 1.35, 0.75);
          drop.position.set(sx * (0.3 + t * 0.65) * sc, (0.28 * t - 0.55 * t * t) * sc + i * 0.08, 0);
          g.add(drop);
        }
      }

      root.add(g);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          (mat as THREE.SpriteMaterial).map?.dispose?.();
          mat?.dispose?.();
        }
      });
    };
  }, [scene, camera, gags, frame]);

  return null;
};

/** Parabolic flying & bouncing cartoon hat / prop gag (e.g. straw hat pops off on mast bonk!). */
export const FlyingHatGag: React.FC<{
  startPos: [number, number, number];
  floorY: number;
  triggerF: number;
  color?: string;
  bandColor?: string;
}> = ({ startPos, floorY, triggerF, color = "#f2c968", bandColor = "#dc2626" }) => {
  const frame = useCurrentFrame();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const df = frame - triggerF;
    if (df < 0) return;
    const t = df / 30;
    const v0 = 4.6;
    const grav = 13.5;
    const rawY = startPos[1] + v0 * t - 0.5 * grav * t * t;
    const hitT = (v0 + Math.sqrt(v0 * v0 + 2 * grav * Math.max(0.1, startPos[1] - floorY))) / grav;
    let y = rawY;
    let x = startPos[0] + t * 1.18;
    let rotZ = t * 9.5;
    if (t > hitT) {
      const tb = t - hitT;
      const bounceY = Math.max(0, 1.55 * tb - 0.5 * grav * tb * tb);
      y = floorY + 0.08 + bounceY;
      x = startPos[0] + hitT * 1.18 + tb * 0.45;
      rotZ = hitT * 9.5 + Math.min(tb, 0.5) * 4.5;
    }

    const g = new THREE.Group();
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.045, 16),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.2, 0.16, 16),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    crown.position.y = 0.09;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.208, 0.045, 16),
      new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.6 })
    );
    band.position.y = 0.045;
    const rim = new THREE.Mesh(bevelBox(0.01, 0.01, 0.01, 0.002), inkMat(INK));
    rim.visible = false;
    g.add(brim, crown, band, rim);
    g.position.set(x, y, startPos[2] + 0.2);
    g.rotation.set(0.35, t * 4.2, rotZ);
    g.castShadow = true;

    scene.add(g);
    return () => {
      scene.remove(g);
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) mat?.dispose?.();
      });
    };
  }, [scene, startPos, floorY, triggerF, color, bandColor, frame]);

  return null;
};
