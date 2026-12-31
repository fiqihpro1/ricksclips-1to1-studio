---
name: paper-cutout-shorts
description: >-
  Creates clean, studio-grade 9:16 vertical 2D animated story Shorts (1080x1920 @ 30fps)
  in Remotion using a pure React + SVG Paper-Cutout Motion-Graphics engine (curated
  cinematic palettes, properly proportioned vector characters with soft shading and
  expressive eyes, 3-layer parallax scenes, smooth eased 2D camera pan/zoom, pop-in
  captions, and -14 LUFS audio mix). Zero Blender and zero heavy 3D WebGL required.
---

# Paper-Cutout 2D Shorts Engine (Remotion — Studio SVG Edition)

Use this skill to build clean, modern, fast-rendering **2D layered SVG / Paper-Cutout** animated story Shorts in Remotion (`1080x1920 @ 30fps`, `35–48 s`). No Blender and no Three.js required.

## 1. Visual Direction & Color Palettes (NEVER use raw primary MS-Paint colors!)
Pick ONE curated two-tone cinematic palette per scene with soft gradients and a subtle radial vignette:
- **Night Tech / Mystery:** Deep Navy (`#0B1020` → `#172554`) + Cyan Accent (`#38BDF8`) + Warm Gold (`#FACC15`)
- **Warm Editorial / History:** Warm Charcoal (`#1C1917` → `#292524`) + Amber Glow (`#F59E0B`) + Cream (`#FEF3C7`)
- **Daylight Clean:** Sky Slate (`#1E3A5F` → `#3B82F6`) + Soft Peach (`#FDBA74`) + Crisp White (`#F8FAFC`)

Every major midground and foreground SVG group MUST have a soft paper-cutout depth shadow (`filter="drop-shadow(0px 10px 18px rgba(0,0,0,0.35))"`).

## 2. Clean Vector Character Spec (NO crude stick-figures or raw circles!)
Build a reusable `<VectorCharacter>` React SVG component with clean proportions and layered shading:
- **Head:** Organic rounded oval (`rx=68, ry=74`) with a subtle directional radial gradient (`#FFFFFF` → `#E2E8F0` or warm skin tone) and crisp uniform outline (`stroke="#111827" strokeWidth="6"`).
- **Hair / Hat:** Separate stylized Bezier silhouette shape overlapping the top 25% of the head with a subtle highlight curve.
- **Expressive Face (swappable `mood`: `curious` | `smirk` | `shock` | `happy` | `focus`):**
  - Large readable eyes (`rx=11, ry=13`) with dark pupils, a tiny crisp white specular highlight dot, and expressive curved eyebrows (`<path>`).
  - Smooth animated mouth paths (`smile`, `smirk`, `open-O`, `toothy-grin`, `talk` synced to audio amplitude).
  - Subtle eye blink every `3.2 s` (`4` frames closed) and gentle head-bob (`±3°`) on beat changes.
- **Torso & Limbs:** Rounded trapezoid/capsule torso with collar, jacket lapel or hoodie detail, and **smooth curved Bezier `<path>` arms** (`strokeLinecap="round"`, never stiff straight lines!) with clean rounded hands that gesture toward props.
- **Scale on Screen:** In medium/reaction shots, the character MUST fill **55%–75% of the vertical frame** so facial expressions read clearly on phones.

## 3. 3-Layer Parallax World & Motion Rules
Every scene has 3 stacked layers moving at different parallax multipliers (`0.25x` background, `0.7x` midground props, `1.0x` hero character + foreground):
- **Never Static:** Apply continuous subtle camera drift (`scale` `1.0 → 1.08` or gentle `translateX/Y` with `Easing.bezier(0.22, 1, 0.36, 1)`) on every shot.
- **Visual Variety Every 2.5–4 s:** Alternate between:
  1. **Medium Character Shot** (character gesturing beside a clean SVG prop/diagram),
  2. **Macro Prop Insert** (`scale: 1.6–2.0` zooming directly onto a key object like a window hole, dial, coin, or blueprint),
  3. **Clean Diagram / Cutaway Card** (labeled arrows, X-ray cross-section, or animated counter).
- **Pop-In Captions:** Bold sans-serif (`Inter` / `Montserrat` 800, `72px`) at **`70%` screen height**, white fill with crisp dark outline (`-webkit-text-stroke` / `text-shadow`), highlighting power words in `#FACC15` with a snappy `spring()` pop (`scale 0.85 → 1.0`).

## 4. Production Pipeline (3 Fast Steps)
1. **Script & Beats:** Write a tight `35–46 s` (`105–135 words`) curiosity script with a strong 3-second hook, zero spoilers before `"You see..."`, and a clean ending/loop.
2. **Voice & Audio (`-14 LUFS`):** Generate narration (`edge-tts` free for drafts, or user's preferred TTS), extract word timestamps (`words.json`), duck soft background music `-16 dB` under voice, add crisp UI `pop` / `whoosh` SFX on transitions, and normalize to `-14.0 LUFS` / True Peak `<= -1.5 dBFS`.
3. **Verify & Render:** Export 3 verification stills with `remotion still` (`0.5s`, mid-diagram, finale) to verify framing and character cleanliness, then render final MP4 (`1080x1920 @ 30fps`, `--codec h264 --crf 18`).
