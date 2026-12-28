// Studio v9.0 Visual Analogy, Glossy 3D Diagram Arrows, Dashed Geometry Guides & Diegetic Broadcast Overlays!
// Directly brings @BackwardsBrillianceTV's unmistakable diagram clarity (glossy white-bordered 3D arrows, dashed arc guides,
// `<< EARLIER` flashback pill, `• LIVE` breaking screen) into EVERY Studio v9.0 episode!
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";

export interface Glossy3DArrowOpts {
  /** Start point `[x, y, z]` of the arrow tail. */
  from: [number, number, number];
  /** End point `[x, y, z]` of the arrow tip. */
  to: [number, number, number];
  color?: string;
  outlineColor?: string;
  shaftRadius?: number;
  headRadius?: number;
  headLength?: number;
  /** Optional subtle pulse animation driven by frame. */
  frame?: number;
}

/**
 * Glossy 3D Force/Direction Arrow with Crisp White Ink Rim Border (`@BackwardsBrillianceTV` signature diagram arrow!):
 * Uses an inverted-hull white border around a glossy colored 3D arrow so it pops effortlessly against ANY busy 3D background!
 */
export function buildGlossy3DArrow(opts: Glossy3DArrowOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_glossy_3d_arrow";
  const a = new THREE.Vector3(...opts.from);
  const b = new THREE.Vector3(...opts.to);
  const dir = b.clone().sub(a);
  const totalLen = Math.max(0.25, dir.length());
  dir.normalize();

  const headL = Math.min(totalLen * 0.45, opts.headLength ?? 0.34);
  const shaftL = Math.max(0.08, totalLen - headL);
  const sRad = opts.shaftRadius ?? 0.055;
  const hRad = opts.headRadius ?? 0.145;
  const pulse = opts.frame !== undefined ? 1.0 + Math.sin(opts.frame * 0.24) * 0.04 : 1.0;

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: opts.color ?? "#f97316",
    emissive: opts.color ?? "#f97316",
    emissiveIntensity: 0.32,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const borderMat = new THREE.MeshBasicMaterial({
    color: opts.outlineColor ?? "#ffffff",
    side: THREE.BackSide,
    toneMapped: false,
  });

  const inner = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(sRad, sRad, shaftL, 14), coreMat);
  shaft.position.y = shaftL * 0.5;
  const shaftB = new THREE.Mesh(new THREE.CylinderGeometry(sRad + 0.022, sRad + 0.022, shaftL + 0.03, 14), borderMat);
  shaftB.position.y = shaftL * 0.5;

  const head = new THREE.Mesh(new THREE.ConeGeometry(hRad, headL, 16), coreMat);
  head.position.y = shaftL + headL * 0.5;
  const headB = new THREE.Mesh(new THREE.ConeGeometry(hRad + 0.03, headL + 0.055, 16), borderMat);
  headB.position.y = shaftL + headL * 0.5 + 0.008;

  inner.add(shaft, shaftB, head, headB);
  inner.scale.set(pulse, 1, pulse);

  g.position.copy(a);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.add(inner);
  return g;
}

export interface DashedArcGuideOpts {
  center: [number, number, number];
  radius: number;
  startAngle?: number;
  endAngle?: number;
  segments?: number;
  color?: string;
  tubeRadius?: number;
  /** Orientation plane: `"xy"` (vertical wheel profile!), `"xz"` (horizontal ground ring!). */
  plane?: "xy" | "xz";
  frame?: number;
}

/**
 * Crisp 3D Dashed Arc / Semicircle Measurement Guide (`@BackwardsBrillianceTV` sheared tire / dime contact guide!):
 */
export function buildDashedArcGuide3D(opts: DashedArcGuideOpts): THREE.Group {
  const g = new THREE.Group();
  g.name = "v90_dashed_arc_guide";
  const [cx, cy, cz] = opts.center;
  g.position.set(cx, cy, cz);
  const a0 = opts.startAngle ?? 0;
  const a1 = opts.endAngle ?? Math.PI * 2;
  const segs = Math.max(6, opts.segments ?? 16);
  const tr = opts.tubeRadius ?? 0.018;
  const mat = new THREE.MeshBasicMaterial({ color: opts.color ?? "#fde047", toneMapped: false });
  const spin = opts.frame !== undefined ? opts.frame * 0.025 : 0;

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 0.58) / segs;
    const th0 = a0 + (a1 - a0) * t0 + spin;
    const th1 = a0 + (a1 - a0) * t1 + spin;
    const thM = (th0 + th1) * 0.5;
    const pt = (th: number) =>
      opts.plane === "xz"
        ? new THREE.Vector3(Math.cos(th) * opts.radius, 0, Math.sin(th) * opts.radius)
        : new THREE.Vector3(Math.cos(th) * opts.radius, Math.sin(th) * opts.radius, 0);
    const curve = new THREE.CatmullRomCurve3([pt(th0), pt(thM), pt(th1)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, tr, 6, false), mat));
  }
  return g;
}

/**
 * Crisp `<< SEBELUMNYA` / `<< EARLIER` Flashback Pill Badge (`@BackwardsBrillianceTV` timeline clarity!):
 */
export const RewindEarlierBadge: React.FC<{
  label?: string;
  f0: number;
  f1: number;
}> = ({ label = "« SEBELUMNYA", f0, f1 }) => {
  const f = useCurrentFrame();
  if (f < f0 || f >= f1) return null;
  const fade = Math.min(1, (f - f0) / 5) * Math.min(1, (f1 - f) / 5);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: "10.5%",
          left: "50%",
          transform: `translate(-50%, 0) scale(${0.92 + 0.08 * fade})`,
          opacity: fade,
          background: "rgba(15, 23, 42, 0.88)",
          border: "3px solid #f8fafc",
          borderRadius: 999,
          padding: "10px 26px",
          color: "#f8fafc",
          fontFamily: "'Montserrat', 'Arial Black', sans-serif",
          fontWeight: 900,
          fontSize: 28,
          letterSpacing: 1.8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Diegetic `• LIVE` Breaking-News / Telemetry Screen Inset (`@BackwardsBrillianceTV` cockpit & cabin cutaway TV!):
 */
export const LiveMonitorInset: React.FC<{
  headline: string;
  subline?: string;
  f0: number;
  f1: number;
  pos?: [number, number];
}> = ({ headline, subline, f0, f1, pos = [68, 22] }) => {
  const f = useCurrentFrame();
  if (f < f0 || f >= f1) return null;
  const fade = Math.min(1, (f - f0) / 5) * Math.min(1, (f1 - f) / 5);
  const blinkOn = Math.floor(f / 10) % 2 === 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: `${pos[0]}%`,
          top: `${pos[1]}%`,
          transform: `translate(-50%, -50%) scale(${0.9 + 0.1 * fade})`,
          opacity: fade,
          background: "rgba(15, 23, 42, 0.92)",
          border: "3px solid #94a3b8",
          borderRadius: 14,
          padding: "10px 16px",
          minWidth: 250,
          boxShadow: "0 10px 28px rgba(0,0,0,0.55)",
          fontFamily: "'Montserrat', Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: "50%",
              background: "#ef4444",
              opacity: blinkOn ? 1 : 0.25,
              display: "inline-block",
            }}
          />
          <span style={{ color: "#ef4444", fontWeight: 900, fontSize: 18, letterSpacing: 1.4 }}>LIVE</span>
        </div>
        <div style={{ color: "#f8fafc", fontWeight: 900, fontSize: 22, lineHeight: 1.15 }}>{headline}</div>
        {subline && <div style={{ color: "#fde047", fontWeight: 800, fontSize: 15, marginTop: 3 }}>{subline}</div>}
      </div>
    </AbsoluteFill>
  );
};
