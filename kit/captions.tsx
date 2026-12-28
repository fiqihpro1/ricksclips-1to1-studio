// RicksClips3000-faithful word-by-word captions (P016, P115-P118, P137, P143, P171).
// - 1 word per card by default (or 2 short words when a short function word leads, punctuation attached, sentence case).
// - Pure white #FEFEFE fill, thick black outline, soft drop shadow, NO yellow highlight, NO scale/fade animation.
// - Fixed position at x=50%, y=70.3% (1350px of 1920px height), sitting on its own top layer above dissolves.
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";

export interface TimedWord {
  w: string;
  a: number; // start seconds
  b: number; // end seconds
}

export interface CaptionCard {
  text: string;
  f0: number;
  f1: number;
}

const LEAD_FUNCTION_WORDS = new Set([
  "a", "an", "the", "in", "on", "at", "to", "of", "for", "by", "as", "is", "it", "he",
  "we", "my", "no", "so", "or", "if", "his", "her", "all", "one", "two",
  // Indonesian equivalents
  "di", "ke", "si", "ke-", "yg", "ini", "itu", "tak", "ada", "dan", "pun", "cuma", "yang", "dari", "pada",
]);

/** Words that must NEVER hang alone at the END of a 2-word card (fixes "keras yang", "gugur hancur di", "pasir cuma"!). */
const DANGLING_TAIL_WORDS = new Set([
  "yang", "di", "ke", "dari", "untuk", "dengan", "dan", "atau", "tapi", "cuma", "hanya", "saat", "karena", "pada", "dalam", "ke-", "si",
  "the", "a", "an", "of", "to", "in", "on", "at", "for", "with", "that", "and", "or", "but", "just", "from", "by", "as",
]);

function stripPunct(w: string): string {
  return w.replace(/^["'“”‘’(]+|[.,!?;:"'“”‘’)]+$/g, "").toLowerCase();
}

function endsClause(w: string): boolean {
  return /[.,!?;:—]$/.test(w.trim());
}

/**
 * Studio v8.8 @SegmentZero × @RicksClips3000 rhythmic 1–2 word phrase captions:
 * Pairs short function-word leads ("di rel", "satu ton", "the sand") while NEVER dangling prepositions/connectors
 * at the end of a card ("keras yang", "gugur hancur di", "pasir cuma")!
 */
export function buildRicksCaptionCards(words: TimedWord[], fps = 30, totalFrames?: number): CaptionCard[] {
  if (!words.length) return [];
  const raw: CaptionCard[] = [];
  let i = 0;

  while (i < words.length) {
    const cur = words[i];
    const cleanCur = cur.w.trim();
    const next = i + 1 < words.length ? words[i + 1] : null;
    const cleanNext = next ? next.w.trim() : "";
    const third = i + 2 < words.length ? words[i + 2] : null;
    const cleanThird = third ? third.w.trim() : "";

    const pairGapOk = next !== null && !endsClause(cleanCur) && next.a - cur.b <= 0.16;
    const nextIsDanglingTail = next !== null && !endsClause(cleanNext) && DANGLING_TAIL_WORDS.has(stripPunct(cleanNext));
    const thirdIsDanglingTail = third !== null && !endsClause(cleanThird) && DANGLING_TAIL_WORDS.has(stripPunct(cleanThird));

    const canPair2 =
      pairGapOk &&
      !nextIsDanglingTail &&
      (LEAD_FUNCTION_WORDS.has(stripPunct(cleanCur)) || cleanCur.length <= 5) &&
      cleanCur.length + 1 + cleanNext.length <= 15;

    const canTriple =
      pairGapOk &&
      next !== null &&
      third !== null &&
      !endsClause(cleanNext) &&
      !thirdIsDanglingTail &&
      third.a - next.b <= 0.12 &&
      (LEAD_FUNCTION_WORDS.has(stripPunct(cleanCur)) || nextIsDanglingTail) &&
      cleanCur.length + 1 + cleanNext.length + 1 + cleanThird.length <= 17 &&
      cleanThird.length <= 6;

    if (canTriple && third) {
      raw.push({
        text: `${cleanCur} ${cleanNext} ${cleanThird}`,
        f0: Math.round(cur.a * fps),
        f1: Math.round(third.b * fps),
      });
      i += 3;
    } else if (canPair2 && next) {
      raw.push({
        text: `${cleanCur} ${cleanNext}`,
        f0: Math.round(cur.a * fps),
        f1: Math.round(next.b * fps),
      });
      i += 2;
    } else {
      raw.push({
        text: cleanCur,
        f0: Math.round(cur.a * fps),
        f1: Math.round(cur.b * fps),
      });
      i += 1;
    }
  }

  // Enforce gapless coverage (P115), 2-frame anticipation after pauses (P171), and last-frame hold (P142).
  const cards: CaptionCard[] = raw.map((c) => ({ ...c }));
  for (let k = 0; k < cards.length; k++) {
    if (k === 0) {
      cards[k].f0 = 0; // First caption present at frame 0 (P113, P141)
    } else {
      const prevEnd = raw[k - 1].f1;
      const gap = raw[k].f0 - prevEnd;
      if (gap >= 5) {
        // After a pause, appear ~2 frames (67ms) before the spoken word (P171)
        cards[k].f0 = Math.max(prevEnd + 1, raw[k].f0 - 2);
      }
      // Hold previous word until the next word starts (P143)
      cards[k - 1].f1 = cards[k].f0;
    }
    if (cards[k].f1 <= cards[k].f0) {
      cards[k].f1 = cards[k].f0 + 2;
    }
  }

  const endF = totalFrames ?? (cards[cards.length - 1].f1 + 4);
  cards[cards.length - 1].f1 = Math.max(cards[cards.length - 1].f1, endF);
  return cards;
}

const FONT_STYLE = `
@font-face {
  font-family: 'RicksCaptionSans';
  src: url('${staticFile("fonts/Montserrat-ExtraBold.ttf")}') format('truetype'),
       url('${staticFile("fonts/Inter-ExtraBold.otf")}') format('opentype');
  font-weight: 800;
  font-style: normal;
}
`;

export const RicksCaptions: React.FC<{
  words: TimedWord[];
  fps?: number;
  totalFrames?: number;
  yPercent?: number;
  fontSize?: number;
  strokeWidth?: number;
  /** Studio v8.4 snappy 2-frame SegmentZero/RicksClips kinetic pop-in (default true). */
  popIn?: boolean;
  /** Optional emphasis keywords highlighted in vibrant yellow (#FDE047) for high-retention punch words. */
  accentWords?: string[];
}> = ({ words, fps = 30, totalFrames, yPercent = 70.3, fontSize = 72, strokeWidth, popIn = true, accentWords }) => {
  const F = useCurrentFrame();
  const effectiveStroke = strokeWidth ?? Math.max(7, Math.round(fontSize * 0.2));
  const cards = React.useMemo(
    () => buildRicksCaptionCards(words, fps, totalFrames),
    [words, fps, totalFrames]
  );

  const active =
    cards.find((c) => F >= c.f0 && F < c.f1) ??
    (cards.length && F >= cards[cards.length - 1].f0 ? cards[cards.length - 1] : null);

  if (!active) return null;

  const age = Math.max(0, F - active.f0);
  const popScale = popIn ? (age === 0 ? 1.09 : age === 1 ? 1.03 : 1.0) : 1.0;
  const cleanActive = stripPunct(active.text);
  const isAccent = Boolean(accentWords?.some((kw) => cleanActive.includes(kw.toLowerCase())));

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 100 }}>
      <style>{FONT_STYLE}</style>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: `${yPercent}%`,
          transform: `translate(-50%, -50%) scale(${popScale.toFixed(3)})`,
          maxWidth: "90%",
          whiteSpace: "nowrap",
          textAlign: "center",
          fontFamily: "'RicksCaptionSans', 'Montserrat', 'Arial Black', sans-serif",
          fontWeight: 800,
          fontSize,
          lineHeight: 1.05,
          letterSpacing: "-0.01em",
          color: isAccent ? "#FDE047" : "#FEFEFE",
          WebkitTextStroke: `${effectiveStroke}px #0A080A`,
          paintOrder: "stroke fill",
          textShadow: "3px 6px 8px rgba(0, 0, 0, 0.72)",
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};
