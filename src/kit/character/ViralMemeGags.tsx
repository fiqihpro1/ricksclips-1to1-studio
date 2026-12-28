// Studio v8.1 Viral Meme, Dark Comedy & Absurd Unfaedah 3D Gag Kit (@RicksClips3000 Viral Humor Engine!)
// Provides real physical 3D comedy props & cartoon meme VFX (ZERO ugly flat text popups, 100% advertiser-friendly!):
// 1. `buildZeroDaysBoard`: physical 3D steel-framed "HARI TANPA INSIDEN / DAYS SINCE CRASH" flip-sign that slams
//    from "1" back to crimson "0" on the exact fail frame (tribute to @RicksClips3000 fRiuArwaa5E 0:30!).
// 2. `buildScorecardPaddle`: handheld 3D judge paddle ("0/10", "-99 IQ", "RIP") held deadpan by a witness/lead!
// 3. `buildAbsurdUnfaedahProp`: ink-outlined 3D absurd/unfaedah gags ("red_plunger", "rubber_duck", "recording_phone", "tiny_violin")!
// 4. `<ViralMemeFX />`: 3D cartoon meme accents — "soul_exit" (dark-joke mini ghost + halo floating up after a cartoon fail!),
//    "record_scratch_ring" (mid-air freeze shock lines), "ironic_confetti" (sarcastic celebration on disaster),
//    and "dramatic_vine_spot" (tight comedic spotlight cone for deadpan Vine-Boom / eyebrow-raise reactions!).
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { INK, inkMat, paintMat } from "../../../kit/character/paint";
import { bevelBox } from "../../../kit/world/clutter";
import { makeBoxCollider, type SpatialCollider } from "../physics/LocomotionAndCollision";

const _memeMatCache = new Map<string, THREE.MeshBasicMaterial>();
const _DEFAULT_LIGHT: [number, number, number] = [0.55, 0.72, 0.45];

function makeSignTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshBasicMaterial {
  const hit = _memeMatCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: "#1e293b" });
    fb.userData.sharedAsset = true;
    _memeMatCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  mat.userData.sharedAsset = true;
  _memeMatCache.set(key, mat);
  return mat;
}

/**
 * Physical 3D diegetic "HARI TANPA INSIDEN" / "DAYS SINCE CRASH" flip-sign mounted on steel posts!
 * Flips dynamically from `beforeNum` (e.g. "1") down to crimson `afterNum` ("0") at frame `fFlip` with elastic slam!
 */
export function buildZeroDaysBoard(opts: {
  frame: number;
  fFlip: number;
  pos?: [number, number, number];
  rotY?: number;
  header?: string;
  beforeNum?: string;
  afterNum?: string;
  id?: string;
}): { group: THREE.Group; collider: SpatialCollider } {
  const g = new THREE.Group();
  g.name = opts.id ?? "meme_zero_days_board";
  const [px, py, pz] = opts.pos ?? [0, 0, 0];
  g.position.set(px, py, pz);
  g.rotation.y = opts.rotY ?? 0;

  const header = opts.header ?? "HARI TANPA INSIDEN";
  const beforeNum = opts.beforeNum ?? "1";
  const afterNum = opts.afterNum ?? "0";
  const flipped = opts.frame >= opts.fFlip;
  const flipDf = opts.frame - opts.fFlip;
  const slamAngle = flipped && flipDf < 6 ? Math.sin((flipDf / 6) * Math.PI) * 0.45 : 0;

  const steel = new THREE.MeshStandardMaterial({ color: "#27303f", roughness: 0.48, metalness: 0.6 });
  for (const sx of [-0.58, 0.58]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.25, 8), steel);
    post.position.set(sx, 1.125, 0);
    post.castShadow = true;
    g.add(post);
  }
  const board = new THREE.Mesh(bevelBox(1.48, 1.05, 0.09, 0.025), steel);
  board.position.set(0, 1.72, 0);
  board.castShadow = true;
  g.add(board);

  const headMat = makeSignTex(`zdb_h_${header}`, 512, 128, (ctx) => {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#18181b";
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = "#18181b";
    ctx.font = "900 42px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(header, 256, 66);
  });
  const headPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), headMat);
  headPlate.position.set(0, 2.02, 0.052);
  g.add(headPlate);

  const numStr = flipped ? afterNum : beforeNum;
  const numMat = makeSignTex(`zdb_n_${numStr}_${flipped ? "r" : "g"}`, 256, 256, (ctx) => {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 244, 244);
    ctx.fillStyle = flipped ? "#dc2626" : "#15803d";
    ctx.font = "900 176px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(numStr, 128, 138);
  });
  const cardPivot = new THREE.Group();
  cardPivot.position.set(0, 1.82, 0.055);
  cardPivot.rotation.x = -slamAngle;
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.02), [steel, steel, steel, steel, numMat, steel]);
  card.position.set(0, -0.28, 0);
  cardPivot.add(card);
  g.add(cardPivot);

  return {
    group: g,
    collider: makeBoxCollider(opts.id ?? "meme_zero_days_board", px, pz, 1.5, 0.32, opts.rotY ?? 0, 0, 2.3),
  };
}

/** Build a handheld physical 3D judge scorecard paddle ("0/10", "-99 IQ", "RIP") for deadpan meme reactions! */
export function buildScorecardPaddle(scoreText = "0/10"): THREE.Group {
  const g = new THREE.Group();
  g.name = `scorecard_${scoreText}`;
  const wood = new THREE.MeshStandardMaterial({ color: "#a06236", roughness: 0.78 });
  const rim = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 8), wood);
  handle.position.y = 0.14;
  handle.castShadow = true;

  const faceMat = makeSignTex(`score_${scoreText}`, 256, 192, (ctx) => {
    ctx.fillStyle = "#fefce8";
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, 240, 176);
    ctx.fillStyle = "#b91c1c";
    ctx.font = scoreText.length > 4 ? "900 60px Arial, sans-serif" : "900 82px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(scoreText, 128, 100, 212);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.024), [rim, rim, rim, rim, faceMat, faceMat]);
  card.position.y = 0.4;
  card.castShadow = true;
  g.add(handle, card);
  return g;
}

export type AbsurdUnfaedahKind = "red_plunger" | "rubber_duck" | "recording_phone" | "tiny_violin";

/**
 * Build ink-outlined 3D absurd/unfaedah viral comedy props matching @RicksClips3000 visual gags
 * (red toilet plunger, deadpan squeaky rubber duck, shameless bystander smartphone filming disaster, tiny sarcastic violin!).
 */
export function buildAbsurdUnfaedahProp(kind: AbsurdUnfaedahKind): THREE.Group {
  const g = new THREE.Group();
  g.name = `unfaedah_${kind}`;
  const hullMat = inkMat(INK, THREE.BackSide);
  const pm = (color: string, sheen = 0.35) =>
    paintMat({ color, shade: [0.68, 0.62, 0.74], bright: 0.06, rim: 0.14, sheen, paint: 0.85, light: _DEFAULT_LIGHT });
  const addInked = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, pad = 0.1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    const h = new THREE.Mesh(geo, hullMat);
    h.scale.setScalar(1 + pad);
    m.add(h);
    g.add(m);
    return m;
  };

  if (kind === "red_plunger") {
    addInked(new THREE.CylinderGeometry(0.018, 0.02, 0.46, 10), pm("#b07442", 0.2), 0, 0.23, 0, 0.2);
    addInked(new THREE.SphereGeometry(0.095, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), pm("#dc2626", 0.45), 0, 0.46, 0, 0.1);
  } else if (kind === "rubber_duck") {
    const yel = pm("#facc15", 0.5);
    const org = pm("#f97316", 0.4);
    addInked(new THREE.SphereGeometry(0.11, 14, 12), yel, 0, 0.1, 0, 0.09);
    addInked(new THREE.SphereGeometry(0.075, 14, 12), yel, 0, 0.21, 0.06, 0.09);
    addInked(new THREE.ConeGeometry(0.032, 0.065, 8).rotateX(Math.PI / 2), org, 0, 0.2, 0.14, 0.12);
  } else if (kind === "recording_phone") {
    addInked(bevelBox(0.11, 0.2, 0.018, 0.006), pm("#1e293b", 0.4), 0, 0.1, 0, 0.12);
    const recMat = makeSignTex("rec_phone_scr", 128, 256, (ctx) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(34, 34, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 26px Arial, sans-serif";
      ctx.fillText("REC", 54, 43);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 72, 100, 130);
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.175), recMat);
    scr.position.set(0, 0.1, 0.011);
    g.add(scr);
  } else {
    // tiny_violin
    const brn = pm("#92400e", 0.4);
    addInked(new THREE.SphereGeometry(0.055, 12, 10), brn, 0, 0.06, 0, 0.12);
    addInked(new THREE.SphereGeometry(0.044, 12, 10), brn, 0, 0.13, 0, 0.12);
    addInked(new THREE.BoxGeometry(0.018, 0.12, 0.014), pm("#292524", 0.2), 0, 0.22, 0, 0.18);
  }
  return g;
}

export type ViralMemeFxKind = "soul_exit" | "record_scratch_ring" | "ironic_confetti" | "dramatic_vine_spot";

export interface ViralMemeEvent {
  kind: ViralMemeFxKind;
  pos: [number, number, number];
  f0: number;
  f1: number;
  scale?: number;
}

/**
 * Studio v8.1 3D Cartoon Viral Meme & Dark-Comedy VFX Renderer:
 * - `soul_exit`: cute translucent mini-ghost + golden halo drifting calmly skyward from a defeated/sprawled stickman!
 * - `record_scratch_ring`: snappy comic freeze-frame shock ring + radial speed lines!
 * - `ironic_confetti`: sarcastic colorful confetti burst right as the cocky mocker fails!
 * - `dramatic_vine_spot`: overhead comedy spotlight cone tightening onto a deadpan judging character!
 */
export const ViralMemeFX: React.FC<{ events: ViralMemeEvent[] }> = ({ events }) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    const active = events.filter((ev) => frame >= ev.f0 && frame < ev.f1);
    if (!active.length) return;
    const root = new THREE.Group();
    root.name = `viral_meme_fx_f${frame}`;
    root.userData.noAO = true;
    root.userData.noInk = true;

    for (const ev of active) {
      const df = frame - ev.f0;
      const dur = Math.max(1, ev.f1 - ev.f0);
      const u = df / dur;
      const sc = ev.scale ?? 1.0;
      const g = new THREE.Group();
      g.position.set(...ev.pos);
      g.userData.noAO = true;
      g.userData.noInk = true;

      if (ev.kind === "soul_exit") {
        // Dark-comedy cartoon mini-soul + tiny golden halo floating peacefully skyward!
        const rise = u * 1.45 * sc;
        const sway = Math.sin(df * 0.28) * 0.12 * sc;
        const alpha = Math.min(0.82, df < 5 ? (df / 5) * 0.82 : (1 - u * 0.72) * 0.82);
        const soulMat = new THREE.MeshBasicMaterial({
          color: "#e0f2fe",
          transparent: true,
          opacity: alpha,
          toneMapped: false,
        });
        const soulG = new THREE.Group();
        soulG.position.set(sway, 0.35 + rise, 0);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 14, 12), soulMat);
        head.position.y = 0.24 * sc;
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16 * sc, 0.36 * sc, 12).rotateX(Math.PI), soulMat);
        tail.position.y = 0.02 * sc;
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.14 * sc, 0.022 * sc, 8, 20).rotateX(Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: alpha, toneMapped: false })
        );
        halo.position.y = 0.48 * sc;
        soulG.add(head, tail, halo);
        g.add(soulG);
      } else if (ev.kind === "record_scratch_ring") {
        // Studio v8.4 Razor-Sharp Anime Comic Impact Burst (replaces crude thick yellow hoop!)
        const ringG = new THREE.Group();
        const r = (0.42 + u * 0.44) * sc;
        const alpha = Math.max(0.12, 1 - u * 0.88);
        const outerMat = new THREE.MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: alpha * 0.92,
          toneMapped: false,
        });
        const accentMat = new THREE.MeshBasicMaterial({
          color: "#fbbf24",
          transparent: true,
          opacity: alpha * 0.85,
          toneMapped: false,
        });
        // Sleek crisp thin shockwave ring + secondary inner echo ring
        ringG.add(new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 32), outerMat));
        ringG.add(new THREE.Mesh(new THREE.RingGeometry(r * 0.68, r * 0.72, 28), accentMat));
        // Tapered needle-sharp triangular anime speed spikes (never boxy rectangles!)
        const spikeGeo = new THREE.ConeGeometry(0.032 * sc, 0.36 * sc, 3);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + 0.14;
          const lenScale = i % 2 === 0 ? 1.15 : 0.72;
          const sp = new THREE.Mesh(spikeGeo, i % 2 === 0 ? outerMat : accentMat);
          sp.scale.set(1, lenScale, 1);
          sp.position.set(Math.cos(a) * (r + 0.18 * lenScale * sc), Math.sin(a) * (r + 0.18 * lenScale * sc), 0);
          sp.rotation.z = a - Math.PI / 2;
          ringG.add(sp);
        }
        ringG.quaternion.copy(camera.quaternion);
        g.add(ringG);
      } else if (ev.kind === "ironic_confetti") {
        const colors = ["#ef4444", "#facc15", "#38bdf8", "#4ade80", "#f472b6"];
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + 0.3;
          const spd = 0.55 + (i % 4) * 0.22;
          const px = Math.cos(ang) * spd * u * 1.6 * sc;
          const py = (1.5 * u - 1.35 * u * u) * (0.9 + (i % 3) * 0.25) * sc + 0.4;
          const pz = Math.sin(ang) * spd * u * 1.4 * sc;
          const conf = new THREE.Mesh(
            new THREE.PlaneGeometry(0.085 * sc, 0.055 * sc),
            new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide, toneMapped: false })
          );
          conf.position.set(px, Math.max(0.05, py), pz);
          conf.rotation.set(df * 0.35 + i, df * 0.45, i * 0.7);
          g.add(conf);
        }
      } else {
        // Studio v8.4 dramatic_vine_spot: ZERO milky haze in front of camera! Uses a crisp golden floor spotlight pool + overhead warm rim PointLight!
        const poolAlpha = 0.55 * (1 - u * 0.25);
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(0.95 * sc, 28).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: "#fef3c7",
            transparent: true,
            opacity: poolAlpha * 0.35,
            depthWrite: false,
            toneMapped: false,
          })
        );
        pool.position.y = 0.02;
        const rimRing = new THREE.Mesh(
          new THREE.RingGeometry(0.86 * sc, 0.96 * sc, 32).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: "#fde047",
            transparent: true,
            opacity: poolAlpha,
            depthWrite: false,
            toneMapped: false,
          })
        );
        rimRing.position.y = 0.025;
        const spotLight = new THREE.PointLight("#fff2b2", 18 * sc, 8, 1.4);
        spotLight.position.set(0, 3.2 * sc, 0.4);
        g.add(pool, rimRing, spotLight);
      }

      root.add(g);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, events, frame]);

  return null;
};
