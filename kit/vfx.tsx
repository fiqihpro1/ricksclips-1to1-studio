// RicksClips3000 2D Flat Drawn Comic VFX Register (P095, P096, P104, P105, P109).
// Sharp-edged or dark-outlined flat accents placed over the scene (not lit by it).
import React from "react";
import { AbsoluteFill } from "remotion";

/** White 4-point star glint on shiny metal, gold, or glass (P104: flat, non-rotating, flickers in size). */
export const StarGlint: React.FC<{
  x: number; // % of frame width (0..100)
  y: number; // % of frame height (0..100)
  size?: number; // px
  pulse?: number; // 0..1 visibility/scale envelope
  color?: string;
}> = ({ x, y, size = 48, pulse = 1, color = "#FFFFFF" }) => {
  if (pulse <= 0.02) return null;
  const s = size * (0.45 + 0.65 * Math.sin(Math.min(1, pulse) * Math.PI));
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: s,
        height: s,
        transform: "translate(-50%, -50%)",
        pointerEvents: "none",
        filter: `drop-shadow(0 0 8px ${color})`,
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        <path
          d="M50 0 L57 43 L100 50 L57 57 L50 100 L43 57 L0 50 L43 43 Z"
          fill={color}
        />
        <circle cx="50" cy="50" r="10" fill={color} />
      </svg>
    </div>
  );
};

/** Multi-ray starburst on sudden hits/flashes (P104: 8-12 rays, white/warm). */
export const ImpactBurst: React.FC<{
  x: number;
  y: number;
  progress: number; // 0..1
  size?: number;
  rays?: number;
  color?: string;
}> = ({ x, y, progress, size = 180, rays = 10, color = "#FFF4D2" }) => {
  if (progress <= 0 || progress >= 1) return null;
  const scale = 0.4 + 0.9 * Math.sin(progress * Math.PI * 0.65);
  const opacity = 1 - Math.pow(progress, 1.8);
  const pts: string[] = [];
  for (let i = 0; i < rays * 2; i++) {
    const a = (i / (rays * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 48 : 14;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        opacity,
        transform: `translate(-50%, -50%) scale(${scale})`,
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        <polygon points={pts.join(" ")} fill={color} stroke="#2E1A10" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/** Branching crack lines at hard impact surfaces (P105). */
export const CrackWeb: React.FC<{
  x: number;
  y: number;
  progress: number; // 0..1 (grows fast in 1-5 frames, then holds)
  size?: number;
  color?: string;
}> = ({ x, y, progress, size = 200, color = "#23141A" }) => {
  if (progress <= 0) return null;
  const grow = Math.min(1, progress * 3);
  const paths = [
    "M50 50 L24 22 L12 18",
    "M50 50 L74 18 L88 12",
    "M50 50 L82 54 L94 64",
    "M50 50 L62 84 L68 95",
    "M50 50 L26 78 L14 86",
    "M50 50 L15 48 L6 42",
    "M34 32 L38 14",
    "M68 35 L86 38",
  ];
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        transform: `translate(-50%, -50%) scale(${0.65 + 0.35 * grow})`,
        opacity: Math.min(1, grow * 1.4),
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        {paths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={idx < 4 ? 3 : 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
};

/** Expanding shock ring (P099: median ~0.5s, white/warm). */
export const ShockRing: React.FC<{
  x: number;
  y: number;
  progress: number;
  maxSize?: number;
  color?: string;
}> = ({ x, y, progress, maxSize = 260, color = "#FFF8E8" }) => {
  if (progress <= 0 || progress >= 1) return null;
  const s = 0.25 + 0.85 * (1 - Math.pow(1 - progress, 2));
  const op = (1 - progress) * 0.9;
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: maxSize,
        height: maxSize,
        borderRadius: "50%",
        border: `8px solid ${color}`,
        boxShadow: "0 0 14px rgba(255,220,160,0.65)",
        opacity: op,
        transform: `translate(-50%, -50%) scale(${s})`,
        pointerEvents: "none",
      }}
    />
  );
};

/** Comic '!' or '?' alert icon above a startled character. */
export const ComicCallout: React.FC<{
  x: number;
  y: number;
  text?: string;
  progress: number;
  color?: string;
}> = ({ x, y, text = "!", progress, color = "#FFD43B" }) => {
  if (progress <= 0 || progress >= 1) return null;
  const pop = progress < 0.2 ? 0.6 + (progress / 0.2) * 0.5 : 1.0;
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%, -50%) scale(${pop})`,
        fontFamily: "'Montserrat', 'Arial Black', sans-serif",
        fontWeight: 900,
        fontSize: 72,
        color,
        WebkitTextStroke: "10px #2A1612",
        paintOrder: "stroke fill",
        pointerEvents: "none",
      }}
    >
      {text}
    </div>
  );
};

/** Subtle edge speed lines for fast motion/shock beats (P096). */
export const SpeedLines: React.FC<{ opacity?: number; seed?: number }> = ({ opacity = 0.25, seed = 0 }) => {
  if (opacity <= 0.01) return null;
  const lines = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + (seed % 5) * 0.07;
    const x1 = 50 + Math.cos(a) * 34;
    const y1 = 50 + Math.sin(a) * 34;
    const x2 = 50 + Math.cos(a) * 68;
    const y2 = 50 + Math.sin(a) * 68;
    return { x1, y1, x2, y2, w: i % 3 === 0 ? 3 : 1.6 };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
        {lines.map((l, idx) => (
          <line key={idx} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#FFFFFF" strokeWidth={l.w * 0.25} strokeLinecap="round" />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
