import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Studio v16.1 Fast 2D Layered SVG Paper-Cutout Remotion Engine (`styles/paper-cutout/SKILL.md`).
 * Zero Blender / zero WebGL alternative for rapid 30-second 9:16 animated story Shorts (1080x1920 @ 30fps).
 */

export type PaperPaletteName = "night_tech" | "warm_editorial" | "daylight_clean";

export interface PaperPalette {
  bgTop: string;
  bgBottom: string;
  accent: string;
  highlight: string;
  text: string;
  midTone: string;
}

export const PAPER_PALETTES: Record<PaperPaletteName, PaperPalette> = {
  night_tech: {
    bgTop: "#0B1020",
    bgBottom: "#172554",
    accent: "#38BDF8",
    highlight: "#FACC15",
    text: "#F8FAFC",
    midTone: "#1E293B",
  },
  warm_editorial: {
    bgTop: "#1C1917",
    bgBottom: "#292524",
    accent: "#F59E0B",
    highlight: "#FEF3C7",
    text: "#FFFBEB",
    midTone: "#44403C",
  },
  daylight_clean: {
    bgTop: "#1E3A5F",
    bgBottom: "#3B82F6",
    accent: "#FDBA74",
    highlight: "#FACC15",
    text: "#F8FAFC",
    midTone: "#DBEAFE",
  },
};

export type PaperMood = "curious" | "smirk" | "shock" | "happy" | "focus";

export interface VectorCharacterProps {
  x?: number;
  y?: number;
  scale?: number;
  mood?: PaperMood;
  shirtColor?: string;
  hairColor?: string;
  skinTop?: string;
  skinBottom?: string;
  speaking?: boolean;
  armGesture?: "rest" | "point_right" | "point_up" | "hands_up";
  seed?: number;
}

export const VectorCharacterSVG: React.FC<VectorCharacterProps> = ({
  x = 540,
  y = 1120,
  scale = 1.0,
  mood = "curious",
  shirtColor = "#2563EB",
  hairColor = "#1F2937",
  skinTop = "#FFFFFF",
  skinBottom = "#E2E8F0",
  speaking = false,
  armGesture = "rest",
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Subtle blink every 3.2s (4 frames closed) + gentle beat head-bob (+-3 deg)
  const blinkCycle = Math.round(fps * 3.2);
  const blinkPhase = (frame + seed * 19) % blinkCycle;
  const isBlinking = blinkPhase >= blinkCycle - 4;
  const headBob = Math.sin((frame / fps) * 3.4 + seed) * 2.6;
  const talkPhase = speaking ? Math.abs(Math.sin(frame * 0.65)) : 0;

  const gradId = `paperHeadGrad_${seed}`;
  const eyeRy = isBlinking ? 1.8 : mood === "shock" ? 15 : 13;

  const leftBrowPath =
    mood === "shock"
      ? "M -42 -28 Q -28 -44 -14 -30"
      : mood === "smirk"
        ? "M -42 -24 Q -28 -32 -14 -26"
        : mood === "focus"
          ? "M -42 -28 Q -28 -22 -14 -16"
          : mood === "happy"
            ? "M -42 -26 Q -28 -38 -14 -28"
            : "M -42 -26 Q -28 -36 -14 -26";

  const rightBrowPath =
    mood === "shock"
      ? "M 14 -30 Q 28 -44 42 -28"
      : mood === "smirk"
        ? "M 14 -34 Q 28 -44 42 -26"
        : mood === "focus"
          ? "M 14 -16 Q 28 -22 42 -28"
          : mood === "happy"
            ? "M 14 -28 Q 28 -38 42 -26"
            : "M 14 -24 Q 28 -30 42 -24";

  const renderMouth = () => {
    if (speaking && talkPhase > 0.35) {
      const h = 10 + talkPhase * 14;
      return <ellipse cx={0} cy={34} rx={16} ry={h} fill="#111827" stroke="#111827" strokeWidth={4} />;
    }
    if (mood === "shock") {
      return <ellipse cx={0} cy={36} rx={14} ry={18} fill="#111827" stroke="#111827" strokeWidth={4} />;
    }
    if (mood === "smirk") {
      return <path d="M -18 34 Q 4 42 24 24" fill="none" stroke="#111827" strokeWidth={6} strokeLinecap="round" />;
    }
    if (mood === "happy") {
      return (
        <path
          d="M -24 28 Q 0 56 24 28 Z"
          fill="#FFFFFF"
          stroke="#111827"
          strokeWidth={5}
          strokeLinejoin="round"
        />
      );
    }
    if (mood === "focus") {
      return <path d="M -16 34 Q 0 31 16 34" fill="none" stroke="#111827" strokeWidth={6} strokeLinecap="round" />;
    }
    return <path d="M -16 34 Q 0 44 18 32" fill="none" stroke="#111827" strokeWidth={6} strokeLinecap="round" />;
  };

  const rightArmPath =
    armGesture === "point_right"
      ? "M 74 118 Q 142 96 196 76"
      : armGesture === "point_up"
        ? "M 74 118 Q 126 52 120 -38"
        : armGesture === "hands_up"
          ? "M 74 118 Q 132 46 112 -22"
          : "M 74 118 Q 108 188 88 262";

  const leftArmPath =
    armGesture === "hands_up"
      ? "M -74 118 Q -132 46 -112 -22"
      : "M -74 118 Q -108 188 -88 262";

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      style={{ filter: "drop-shadow(0px 10px 18px rgba(0,0,0,0.35))" }}
    >
      <defs>
        <radialGradient id={gradId} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor={skinTop} />
          <stop offset="100%" stopColor={skinBottom} />
        </radialGradient>
      </defs>

      {/* Curved Bezier arms behind torso */}
      <path d={leftArmPath} fill="none" stroke="#111827" strokeWidth={24} strokeLinecap="round" />
      <path d={leftArmPath} fill="none" stroke={shirtColor} strokeWidth={13} strokeLinecap="round" />
      <path d={rightArmPath} fill="none" stroke="#111827" strokeWidth={24} strokeLinecap="round" />
      <path d={rightArmPath} fill="none" stroke={shirtColor} strokeWidth={13} strokeLinecap="round" />

      {/* Rounded trapezoid torso with jacket lapel / collar detail */}
      <path
        d="M -68 92 Q -84 220 -94 340 L 94 340 Q 84 220 68 92 Q 0 72 -68 92 Z"
        fill={shirtColor}
        stroke="#111827"
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d="M -30 84 L 0 132 L 30 84" fill="#F8FAFC" stroke="#111827" strokeWidth={5} strokeLinejoin="round" />

      {/* Head group with gentle beat head-bob */}
      <g transform={`rotate(${headBob.toFixed(2)}, 0, 20)`}>
        <ellipse cx={0} cy={0} rx={68} ry={74} fill={`url(#${gradId})`} stroke="#111827" strokeWidth={6} />
        {/* Stylized Bezier hair overlapping top 25% of head + highlight curve */}
        <path
          d="M -66 -18 C -72 -78 2 -96 58 -68 C 76 -54 74 -26 66 -14 C 42 -42 -26 -44 -66 -18 Z"
          fill={hairColor}
          stroke="#111827"
          strokeWidth={6}
          strokeLinejoin="round"
        />
        <path d="M -36 -58 Q 4 -72 36 -52" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={5} strokeLinecap="round" />

        {/* Expressive eyebrows */}
        <path d={leftBrowPath} fill="none" stroke="#111827" strokeWidth={6} strokeLinecap="round" />
        <path d={rightBrowPath} fill="none" stroke="#111827" strokeWidth={6} strokeLinecap="round" />

        {/* Large readable eyes + crisp specular highlights */}
        <ellipse cx={-26} cy={-4} rx={11} ry={eyeRy} fill="#111827" />
        <ellipse cx={26} cy={-4} rx={11} ry={eyeRy} fill="#111827" />
        {!isBlinking && (
          <>
            <circle cx={-29} cy={-9} r={3.6} fill="#FFFFFF" />
            <circle cx={23} cy={-9} r={3.6} fill="#FFFFFF" />
          </>
        )}

        {/* Mouth */}
        {renderMouth()}
      </g>
    </g>
  );
};

export interface PaperCaptionWord {
  w: string;
  a: number;
  b: number;
  highlight?: boolean;
}

export interface PaperCutoutStageProps {
  palette?: PaperPaletteName;
  panX?: number;
  panY?: number;
  zoomFrom?: number;
  zoomTo?: number;
  backgroundLayer?: React.ReactNode;
  midgroundLayer?: React.ReactNode;
  foregroundLayer?: React.ReactNode;
  words?: PaperCaptionWord[];
}

export const PaperCutoutStage: React.FC<PaperCutoutStageProps> = ({
  palette = "night_tech",
  panX = 28,
  panY = -14,
  zoomFrom = 1.0,
  zoomTo = 1.08,
  backgroundLayer,
  midgroundLayer,
  foregroundLayer,
  words = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pal = PAPER_PALETTES[palette];
  const tSec = frame / fps;

  // Continuous eased 2D camera drift (never static!)
  const prog = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camScale = zoomFrom + (zoomTo - zoomFrom) * prog;
  const dx = panX * prog;
  const dy = panY * prog;

  const activeWord = words.find((wd) => tSec >= wd.a && tSec <= wd.b);
  const wordStartFrame = activeWord ? Math.round(activeWord.a * fps) : 0;
  const popScale = activeWord
    ? 0.85 + 0.15 * spring({ frame: Math.max(0, frame - wordStartFrame), fps, config: { damping: 14, stiffness: 260 } })
    : 1;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${pal.bgTop} 0%, ${pal.bgBottom} 100%)`,
        overflow: "hidden",
      }}
    >
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {/* Layer 1: Background (0.25x parallax) */}
        <g transform={`translate(${(dx * 0.25).toFixed(2)}, ${(dy * 0.25).toFixed(2)}) scale(${(1 + (camScale - 1) * 0.25).toFixed(4)})`}>
          {backgroundLayer}
        </g>

        {/* Layer 2: Midground props (0.70x parallax + soft paper-cutout drop shadow) */}
        <g
          transform={`translate(${(dx * 0.7).toFixed(2)}, ${(dy * 0.7).toFixed(2)}) scale(${(1 + (camScale - 1) * 0.7).toFixed(4)})`}
          style={{ filter: "drop-shadow(0px 10px 18px rgba(0,0,0,0.35))" }}
        >
          {midgroundLayer}
        </g>

        {/* Layer 3: Hero & foreground (1.0x parallax) */}
        <g transform={`translate(${dx.toFixed(2)}, ${dy.toFixed(2)}) scale(${camScale.toFixed(4)})`}>
          {foregroundLayer}
        </g>
      </svg>

      {/* Subtle radial vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.34) 100%)",
        }}
      />

      {/* Pop-in Captions at 70% height */}
      {activeWord && (
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: "70%",
            transform: `translateY(-50%) scale(${popScale.toFixed(3)})`,
            textAlign: "center",
            fontFamily: "Montserrat, Inter, sans-serif",
            fontWeight: 800,
            fontSize: 72,
            lineHeight: 1.08,
            color: activeWord.highlight ? pal.highlight : "#FFFFFF",
            WebkitTextStroke: "4px #0F172A",
            textShadow: "0 8px 20px rgba(0,0,0,0.65)",
            letterSpacing: "0.01em",
            userSelect: "none",
          }}
        >
          {activeWord.w}
        </div>
      )}
    </AbsoluteFill>
  );
};
