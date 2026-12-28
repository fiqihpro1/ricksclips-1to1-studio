# RicksClips 1:1 Studio Autopilot (`Studio v14.1`)

Cross-agent production pipeline for **Stylized Animated 3D + True 2-Pass Film Hybrid** YouTube Shorts (`9:16`) & Longs (`16:9`) inspired by `@RicksClips3000`, `@SegmentZero`, and `@BackwardsBrillianceTV` — ready to use in **Muse**, **ChatGPT / Custom GPTs**, **Claude (Desktop / Code)**, **Google Antigravity**, **Gemini**, **Cursor**, and **Codex**.

> **Privacy & Assets Note:** This repository contains source code, rig/kit modules, camera/audio/compositor pipelines, episode blueprints, docs, and the portable autopilot rule pack. Rendered `.mp4` videos, `.wav`/`.mp3` audio, `node_modules/`, heavy 3D `.glb`/HDRI downloads (`public/`, `assets/`), and `.env` secrets are intentionally excluded via `.gitignore`.

## Visual Showcase (`Studio v14.1`)

| Before (`v13.4` Photoreal) vs After (`v14.0+` Stylized Animated 3D) | Final Decoded 16-Frame MP4 (`v14.1`) |
| :---: | :---: |
| ![Before vs After](docs/showcase/qa_v134_vs_v140.jpg) | ![Decoded 16-Frame Sheet](docs/showcase/final_v14_1_decoded_contact_sheet.jpg) |

| Short Thumbnail (`1080×1920`) | Long 2-Panel Thumbnail (`1280×720`) |
| :---: | :---: |
| ![Short Thumbnail](docs/showcase/thumb_short.jpg) | ![Long Thumbnail](docs/showcase/thumb_long.jpg) |

## What's New in `Studio v14.1`
- **Stylized Animated 3D Lookdev (`bridge_world_v13.py` + `cycles_engine.py`):** Painted vertical sky gradient (with dynamic golden-peach heatwave shift), cool slate-blue ground bounce `(0.20, 0.32, 0.56)`, soft `5.5°` Sun penumbra, `AgX - Medium High Contrast` (`exposure=0.12`), low-frequency matte/satin diorama shaders (no photo grain, no 3D black outlines), sculpted `subdivisions=3` Pixar cloud-cluster trees (zero alpha cards), puffy 3D clouds, Blender 5.3 `compositor_effects` Aerial Mist (`ShaderNodeMix` RGBA, `Factor=0.26`), and `f/4.0` soft DOF.
- **Silky C2 Camera & Crisp Hard Cuts (`bridge_motion_v13.py` + `composite_v13_hybrid.py`):** Single `smootherstep` / `ease_in_out_cubic` easing (no double-easing wobble!), removed opening 11 Hz buzz jitter, short damped impact-only pulses, unbroken loop return, 1,428-frame `scene.ray_cast()` obstruction sweep, and **crisp hard cuts (`dissolve_frames=0`)** with zero cross-dissolve ghosting.
- **Shadow-Safe Camera-Frustum Culling (Both Passes):** Blender Cycles `use_camera_cull` + `use_distance_cull` + Python `_cull_by_camera_frustum()` (**48%–78% objects culled**, full 30 FPS at `~1.04s/frame` on RTX 4050 OptiX!) plus Three.js world-space `THREE.Box3().setFromObject(holder)` + `+1.6m` pad.
- **Lively Phone-Speaker-Ready Soundscape (`build_bridge_soundscape.py`):** Switched to BGM tracks with upper-mid energy (`hi1k >= 4%`, intro offsets in `music_segments.json`), ducked music audible at **`~11–14 LU` under voice** (`-4.8 dB` duck, `-1.8 dB` EQ dip), continuous ambience + highway bed + rhythmic X-Ray telemetry pulse, `-14.0 LUFS / LRA 4.3 LU / TP <= -2.1 dBTP` WAV.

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
- `tools/run_topic_automation.py` — Topic selection & episode scaffolding
- `tools/blender_v11/bridge_motion_v13.py` — Single-source camera, clearances & motion JSON
- `tools/blender_v11/bridge_world_v13.py` — Pass 1 Blender Cycles OptiX stylized 3D world + frustum culling
- `src/hybrid/HybridBridgeActorsV13.tsx` — Pass 2 native `1080×1920` RGBA Three.js actors + `Box3` culling
- `tools/build_bridge_soundscape.py` — Layered living-world Foley & lively BGM mix
- `tools/blender_v11/composite_v13_hybrid.py` — Zero-temp-PNG hard-cut rawvideo stream compositor
- `tools/check_v77_parity.py` — Strict decoded MP4 & metadata parity gate

## License
MIT (see `package.json`). External assets downloaded locally (Poly Haven CC0, Sketchfab models, CC0 SFX/BGM) retain their respective upstream licenses.
