# RicksClips 1:1 Studio Autopilot (`Studio v16.1`)

## Studio v19: one command for every AI (this section overrides everything below it)

For every `ricksclips ...`, `bikin short`, `viral short id`, `ricks clips`, `segmentzero` or `backwards brilliance` request, in any AI tool (Claude, Gemini, Antigravity, GPT, Codex, Cursor, Muse or another) and with any model:

1. Run `python studio.py doctor`, then `python studio.py guide`, and follow the guide step by step. It needs Python, FFmpeg and Chrome or Edge. No Blender, no Node.
2. Topic first: `learn` (what the own channel shows), `topics` (what breaks out today, measured), then your own ideas through `ideas`. Take the pattern of what works, never the story, and never translate a title. Open every source (`python studio.py read <address>`).
3. Title and first picture before the story. The title holds two things that do not fit together; the first picture proves it at once, without sound.
4. Write only `episodes/<slug>/story.json`. Every line has a `beat`, its one job: seconds 5 to 15 move, nothing goes back in time, he loses and then loses worse, and the answer waits until 60 to 70 %. Do not write Blender, Three.js or animation code for an episode.
5. Tie the picture to the voice: actions, marks, effects and new shots carry the number of the word they belong to. Keep two or three shots in one place, so that the camera flies from person to person. What the voice names must be visible.
6. Give every story things of its own (`build` with `label` and `kit` parts: a gauge, a labelled tank, a newspaper with its own headline) and three to six movement jokes (`rage`, `slip`, `spit_take`, `slap` with somebody ...). The guide shows how.
7. Run `check`, `voice`, `look`, `render` and `pack` in that order. Fix everything marked `FIX`. Never skip, fake or edit a check to get past it.
8. If your tool stops long commands, use `python studio.py render <slug> --minutes 1.5` and repeat it until it prints `Film:`.
9. Report what you really looked at and heard. Views cannot be promised. Never upload or publish without a clear yes from the user.

**Every other video** (any style and any tool, Short or long, Indonesian or English): read `docs/PENONTON_BERTAHAN.md` before you write an idea, a title, a script, a thumbnail or a video prompt, and fill in its checklist. Where older instructions disagree (38 to 54 seconds, titles of at most 40 characters, no "Kenapa", no hashtags, likes above 4 %), that document is right: those rules were compared with measured data and have no support.

`python studio.py install` puts these rules, the skills and the scheduled tasks into Antigravity and Claude on this computer and keeps the originals. `what-if style`, `paper cutout` and `analisis channel` are unchanged. The v17 and v13-v16 steps below are kept only for older episodes.

### What it makes

![Sixteen moments of the film about the railway barrier](docs/showcase/v19_dialogue.jpg)

![Eighteen moments of the elephant film](docs/showcase/v19_film.jpg)

![The same seconds before and after](docs/showcase/v19_before_after.jpg)

- **Topics with evidence.** `topics` measures which title patterns break out today, `ideas` ranks your own ideas and refuses copies (also translated ones), weak titles and sources that do not exist, and `learn` names the one thing to change next on your channel. Numbers and limits: [docs/PENONTON_BERTAHAN.md](docs/PENONTON_BERTAHAN.md).
- **Stories that are watched to the end.** Every line has a job. `check` refuses a slow second 5 to 15, a story that goes back in time, an answer that comes too early or leaks into the title, and a film from the same mould as the last four.
- **Shorts become a long video.** `join` draws three or more finished Shorts again in 16:9 with their recorded voices and makes every story a chapter.
- **One file in, one film out.** `story.json` holds the cast, the places and what happens on which word. 43 places, 53 vehicles, 33 animals, 61 objects, 32 outfits and 35 hats are built by the program, each in any colour.
- **Every story gets things of its own.** 77 working pieces (gauges, tanks, drawers, lamps, springs) and 24 kinds of print (plates, posters, tickets, newspapers, chalk) are put together with `build`. They open, fill, heat, break and fill up with writing on the word that says so. `check` refuses a story without them, and lists every thing that the voice names and nobody can see.
- **Characters are 2.5D:** real bodies with painted shading, lit by the scene, with an ink line, moving faces and lip movement from the recorded words. 142 actions, 46 of them movement jokes and 15 for two people: the one who slaps walks up and arrives on the word, and the other one answers.
- **Light and detail:** light bounces from floors and walls in their colour, haze and lamp glow, surfaces with fine grain and wear, and small things that people leave on a floor. Dust floats, feet and wheels leave tracks.
- **The camera flies** from person to person inside a place while people hurry to their new spots, and dissolves or whips to the next one. It is solved before rendering, so nobody stands in front of the lens.
- **Call-outs on the word:** arrows, circles, numbers, stamps, thoughts, gauges, comparison bars, and picture frames for "earlier".
- **Fast:** every frame is the average of 16 or more complete pictures (motion blur, smooth edges, soft shadows). A 51-second Short took 2 min 46 s on a laptop RTX 4050. `preview` plays a film at once with sound.
- **It checks itself:** facts and freshness, hidden or cut-off faces, captions over faces, camera jerks, light and colour against the reference channels.

Code and materials: `tools/studio_v19/` (sources in `CREDITS.md`).

## Studio v17, for episodes that have a `v17/` folder

For every `ricksclips ...`, `bikin short`, `viral short id`, `ricks clips`, `segmentzero` and `backwards brilliance` request, make the picture and the mix with **Studio v17** (`tools/studio_v17/README.md`). `what-if style`, `paper cutout` and `analisis channel` are unchanged.

1. Topic, freshness, opening grade and script checks (Step 0) stay as they are. `--scaffold` now creates a v17 episode (`tools/new_episode.py`, files from `templates/v17/`).
2. Voice stays `tools/make_voice.py`. Put every cut and gag on a word start from `audio/words.json`.
3. Write the episode's own `v17/shots.py` (camera, acting, time of day) and `v17/scene.py` (the world). The template is a placeholder; never deliver it as the finished scene. Full example: `episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/`.
4. Look at stills from every shot (`still.sh`), then `render.sh`, `mix.py`, `encode.sh`.
5. Gate: `checkers/reference_gate.py <video>`, then look at a contact sheet of the finished video. The gate is orientation from one video per channel; it does not prove equal quality.
6. Do not use the 55 % Cycles world, the Three.js character overlay or `check_v77_parity.py` for v17 episodes. Older episodes still use them (`new_episode.py --engine v16`).

Cross-agent production pipeline for **Mock-Genius Viral Story Engine + 73.4% 3-Second Retention Wall + Zero-Repeat Freshness + Stylized Animated 3D Hybrid** YouTube Shorts (`9:16`) & Longs (`16:9`) inspired by `@RicksClips3000`, `@SegmentZero`, and `@BackwardsBrillianceTV` — ready to use in **Muse**, **ChatGPT / Custom GPTs**, **Claude (Desktop / Code)**, **Google Antigravity**, **Gemini**, **Cursor**, and **Codex**.

> **Privacy & Assets Note:** This repository contains source code, rig/kit modules, camera/audio/compositor pipelines, pre-production & quantitative parity tools, episode blueprints, docs, and the portable autopilot rule pack. Rendered `.mp4` videos, `.wav`/`.mp3` audio, `node_modules/`, heavy 3D `.glb`/HDRI downloads (`public/`, `assets/`), and `.env` secrets are intentionally excluded via `.gitignore`.

## Visual Showcase (`Studio v15.0`)

| `v14.1` vs `v15.0` (3D-Ball Faces, Long 58°/66° Shadows, Non-Pastel Heat, 2D Comic FX) | Character Silhouette & 4-Face Sheet (`people_sheet_v15.png`) |
| :---: | :---: |
| ![v14.1 vs v15.0 Upgrade](docs/showcase/qa_v141_vs_v150_upgrade.jpg) | ![Character Silhouette & 4-Face Sheet](docs/showcase/people_sheet_v15.png) |

| Before (`v13.4` Photoreal) vs After (`v14.0+` Stylized Animated 3D) | Final Decoded 16-Frame MP4 (`v14.1`) |
| :---: | :---: |
| ![Before vs After](docs/showcase/qa_v134_vs_v140.jpg) | ![Decoded 16-Frame Sheet](docs/showcase/final_v14_1_decoded_contact_sheet.jpg) |

| Short Thumbnail (`1080×1920`) | Long 2-Panel Thumbnail (`1280×720`) |
| :---: | :---: |
| ![Short Thumbnail](docs/showcase/thumb_short.jpg) | ![Long Thumbnail](docs/showcase/thumb_long.jpg) |

## What's New in `Studio v16.1`
- **All Optional Styles, Blender Studio Helpers & Reference Comparison Tools Integrated:**
  - **`styles/what-if/`**: Complete horizontal `16:9` "What if you..." cartoon pipeline (`STYLE.md`, 12 measured rules, `src/shots.ts`, `src/acting.ts` with `clap`/`handOver`/`pickUp`/`crowd`/`copies`/`giant`, and `checks/measure.py`).
  - **`styles/paper-cutout/` + `src/styles/paper_cutout/PaperCutoutEngine.tsx`**: Zero-Blender 2D layered SVG Paper-Cutout Remotion engine (3 curated palettes, `<VectorCharacterSVG>`, 3-layer parallax, `spring()` pop-in captions).
  - **`tools/blender_studio/`**: WinkLore published Blender Cycles toolkit (`world/painted.py` `luz_suave`, `cards/double_shadow.py` `sombra_doble`/`contacto_pies`, `cards/card_material.py`, `fx/fire.py`, `blank_stage/`, `blender_pro/build_shot.py`).
  - **`checkers/side_by_side.py` & `checkers/compare.py`**: Same-size ours-vs-reference contact sheets and frame-by-frame SSIM + 5-metric color audit, plus `references/{FINAL_LOOK,PROMPTS_7_ORDER,SHORTS_RETENTION_AUDITOR}.md`.
- **Pre-Animation 73.4% Opening Wall & 5-Point Retention Grader (`tools/grade_opening_3s.py` + `references/OPENINGS_BENCHMARK.md`):** Grades EVERY Short opening before animating against 31 real published Shorts (`<= 71.8%` stayed caps at ~4K views vs `>= 73.4%` crosses the wall, `> 90%` APV hits `2.8M–3.5M`!). Enforces Mock-Genius 5-Act Fable hooks (mid-action Frame 0, close face `0–1s`, 2nd character doubting/smirking/laughing `0–3s`, anti-crutch check over last 5 shorts, zero dates/textbook Q&A openers, Zero-Spoiler until `"You see..."`/`"Soalnya..."` at `55–65%`, **ZERO wrap-up moral in the final 6s**, and `<= 0.06s` seamless loop tail trim via `make_voice.py --trim-tail 0.06`).
- **Full Optical-Flow, Statue, Colour-Cast, Flicker & Pass-Through Quantitative Gate (`checkers/` + `check_v77_parity.py --strict-out --full-motion`):** Added `smooth_camera.py` (1-peak bell moves, 0 shakes, dead rest `<= 13f`), `still_frame.py` (0.5s/1s pixel motion vs 29 reference hooks), `held_pose.py` (camera-cancelled statue detector `<= 12f`), `ground_colour.py` (CIE Lab pink/purple cast check), `pass_through.py` (Blender BVHTree intersection check), `references/GATE_27.md`, and `templates/{ONE_SHEET,NOTES,DIRECTION}.md`.
- **Zero-Repeat Registry & Live Freshness Scout (`tools/topic_freshness_engine.py`):** Auto-syncs `plans/topic_history_registry.json` across ALL uploaded YouTube videos, local `episodes/*`, active picks, and past weekly Long plans; enforces 4-layer bilingual (`ID <-> EN`) semantic/concept deduplication, pillar/world diversity cooldown, and live recency scouting (`<= 90d` Short / `<= 180d` Long) — ZERO fallback to repeated or stale topics!
- **12-Point Story Scorer (`tools/score_story_ideas.py` + `run_topic_automation.py`):** Scores every idea `0..12` on 6 criteria (`strange_one_sentence`, `visually_drawable`, `clever_turn`, `escalation`, `two_sources`, `compact_locations`) with hard `>= 9/12` + `DUP` + `STALE` blocking.
- **Visual & Breath-Length Script Linter (`tools/check_script_glist.py --v15`):** Flags non-drawable abstract filler (*"if you can't draw it, cut it"*) and run-on sentences `> 16` words (*"split where you run out of breath"*).
- **Pre-Production Visual Gates (`tools/render_v15_preprod.py` + `--world-scale-check`):**
  - `people_sheet_v15.png`: Front + **Pure-Black Silhouette** distinctiveness + 4 expressions (`Calm / Scared / Angry / Proud`).
  - `_v15_world_scale_check.png`: 3-layer depth + `1.68m` full-body human scale check.
  - `storyboard_v15.jpg`: 1-page numbered shot grid + `audit_shot_variety()` distance-band audit.
  - `critique_10s_v15.jpg`: 20-frame silent critique over the first 10 seconds (`0.5s` step) to fix the Top-3 weakest things before full renders.
- **3D-Ball Face Shading & Distance-Adaptive Outlines (`kit/character/paint.ts` + `build.ts`):** `uBallFace` shades white cartoon heads like a 3D ball (luminous warm-white center, soft edge + chin shadow — zero 50/50 split!), while `distInkScale` (`0.84–1.28`) keeps cartoon ink weight consistent from wide cranes to tight macro close-ups.
- **Long Shadows, Anti-Haze Mist, Non-Pastel Heat Sunset & Yutapon/2D Cartoon FX (`bridge_world_v13.py` + `HybridBridgeActorsV13.tsx`):** Lower Sun (`58°` daylight / `66°` heatwave) for long directional ground shadows, `start=30m / Factor=0.20` anti-haze mist, bold amber + cool-indigo heatwave (no washed-out pastel pink), beveled Yutapon-cube cuboid debris, and 2D comic impact bursts + directional tire dust trails.
- **Diegetic-Only SFX (`tools/build_bridge_soundscape.py`):** Removed all 10 arbitrary camera-cut whooshes (sounds ONLY for on-screen physical events!), added crisp `0.55s` pre-climax music drop, kept lively upper-mid BGM (`hi1k >= 4%`, `~12 LU` under voice).
- **20-Frame Quantitative Parity Gate (`tools/check_visual_parity.py --mp4-20`):** Measures 20 evenly-spaced decoded MP4 frames across 7 bands (`L50`, `dL`, `shadow_pct`, `blk_pct`, `hi_clip_pct`, `C90`, `ink_edge_pct`) and outputs exact named-target + numeric-delta directives.

## Quick Setup (Any AI Agent)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/fiqihpro1/ricksclips-1to1-studio.git
cd ricksclips-1to1-studio
npm install
cp .env.example .env
# Fill GEMINI_API_KEY (for Gemini 2.5 TTS) and optional SKETCHFAB_API_TOKEN
```

Requirements:
- **Node.js 20+** & **npm** (Three.js + Remotion 4)
- **Python 3.10+** (`numpy`, `scipy`, `pillow`, `requests`)
- **Blender 5.3.1** (Cycles OptiX/CUDA GPU recommended)
- **FFmpeg / FFprobe** on `PATH`

### 2. Use With Your Favorite AI Tool
| Platform | How to Load |
| :--- | :--- |
| **Antigravity / Gemini** | Copy `autopilot-plugin/` to `~/.gemini/config/plugins/ricksclips-1to1-autopilot/` (reads `rules/AGENTS.md` automatically). |
| **Claude Code** | Open the repo root — `CLAUDE.md` and `AGENTS.md` load automatically. |
| **Claude Desktop (Projects)** | Paste `CLAUDE_PROJECT_INSTRUCTIONS.txt` into **Project Instructions** and attach `SYSTEM_PROMPT.md` + `AGENTS.md`. |
| **ChatGPT / Custom GPT** | Paste `SYSTEM_PROMPT.md` into **Instructions** and upload `AGENTS.md` + `docs/WORLD_AND_ASSETS.md` to Knowledge. |
| **Muse / Other Agents** | Import `SYSTEM_PROMPT.md` or point the agent directly at `AGENTS.md` in this repository. |
| **Codex / Cursor** | Open the repo root — `AGENTS.md` is auto-discovered at the top level. |

### 3. Simple Trigger Commands
- `ricksclips id` / `ricksclips id: <topic>` — 9:16 Short (Bahasa Indonesia)
- `ricksclips en` / `ricksclips en: <topic>` — 9:16 Short (English)
- `ricksclips long id` / `ricksclips long en` — 16:9 YouTube Long (8–16 min)
- `bikin short: <topic>` — 9:16 Short (Bahasa Indonesia)
- `analisis channel` — YouTube growth diagnostics (`Stayed-to-Watch` + `AVD` + TAM)

### 4. Key Pipeline Entrypoints
- `tools/topic_freshness_engine.py`, `tools/score_story_ideas.py`, `tools/grade_opening_3s.py` & `tools/run_topic_automation.py` — Zero-repeat bilingual registry, live trend freshness scout, 12-point story scoring (`>=9/12`), 73.4% opening wall grader & scaffolding
- `tools/check_script_glist.py --v15 --v16` — Mock-Genius 5-act, zero-spoiler, final-6s anti-swipe, drawable-sentence & breath-length script linter
- `tools/render_v15_preprod.py` — People silhouette/4-face sheet, 1-page storyboard & 10s silent critique
- `tools/blender_v11/bridge_motion_v13.py` — Single-source C2 camera, shot-variety audit & motion JSON
- `tools/blender_v11/bridge_world_v13.py` — Pass 1 Blender Cycles OptiX stylized 3D world + frustum culling + `--world-scale-check`
- `src/hybrid/HybridBridgeActorsV13.tsx` — Pass 2 native `1080×1920` RGBA Three.js actors (`uBallFace`, `distInkScale`, `Box3` culling, 2D comic FX)
- `tools/build_bridge_soundscape.py` — Diegetic-only layered soundscape (0 camera whooshes) & lively BGM
- `tools/blender_v11/composite_v13_hybrid.py` — Zero-temp-PNG hard-cut rawvideo stream compositor
- `tools/check_v77_parity.py --strict-out --full-motion`, `tools/check_visual_parity.py --mp4-20` & `checkers/{smooth_camera,still_frame,held_pose,ground_colour,flaw_scan,pass_through}.py` — Full optical-flow, motion, statue, colour-cast, flicker, pass-through & 20-frame parity gates

## License
MIT (see `package.json`). External assets downloaded locally (Poly Haven CC0, Sketchfab models, CC0 SFX/BGM) retain their respective upstream licenses.
