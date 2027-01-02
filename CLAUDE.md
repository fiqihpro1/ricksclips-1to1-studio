# RicksClips3000 × SegmentZero × BackwardsBrillianceTV 1:1 Studio Autopilot — Claude / Codex / Cursor / Gemini / Muse Edition (Studio v16.0)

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

## Studio v17, for episodes that have a `v17/` folder

For every `ricksclips ...`, `bikin short`, `viral short id`, `ricks clips`, `segmentzero` and `backwards brilliance` request, make the picture and the mix with **Studio v17** (`tools/studio_v17/README.md`). `what-if style`, `paper cutout` and `analisis channel` are unchanged.

1. Topic, freshness, opening grade and script checks (Step 0) stay as they are. `--scaffold` now creates a v17 episode (`tools/new_episode.py`, files from `templates/v17/`).
2. Voice stays `tools/make_voice.py`. Put every cut and gag on a word start from `audio/words.json`.
3. Write the episode's own `v17/shots.py` (camera, acting, time of day) and `v17/scene.py` (the world). The template is a placeholder; never deliver it as the finished scene. Full example: `episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/`.
4. Look at stills from every shot (`still.sh`), then `render.sh`, `mix.py`, `encode.sh`.
5. Gate: `checkers/reference_gate.py <video>`, then look at a contact sheet of the finished video. The gate is orientation from one video per channel; it does not prove equal quality.
6. Do not use the 55 % Cycles world, the Three.js character overlay or `check_v77_parity.py` for v17 episodes. Older episodes still use them (`new_episode.py --engine v16`).

All triggers (`ricksclips id/en`, `ricksclips long id/en`, `bikin short`, `viral short id`, `ricks clips`, `segmentzero`, `backwards brilliance`) route identically into **Studio v16.0 Mock-Genius Viral Story Engine + 73.4% 3-Second Wall + Stylized Animated 3D Hybrid**:

- **Step 0 — Zero-Repeat Freshness, 73.4% Opening Wall & Mock-Genius Script Gate:**
  - `python tools/run_topic_automation.py --format <short|long> --lang <id|en> [--topic "<topic>"] --scaffold` + `python tools/score_story_ideas.py` (`topic_freshness_engine.py` auto-syncs `plans/topic_history_registry.json`, blocks bilingual duplicates & stale trends `> 90d` Short / `> 180d` Long, live-scouts fresh hits, drops `DUP`/`STALE`/`< 9/12`).
  - **Pre-Animation Wall Grader:** Run `python tools/grade_opening_3s.py --slug <slug> --record` BEFORE animating! Must land **`ABOVE_THE_WALL`** (`>= 73.4%` stayed; target `>= 80%` stayed + `> 90%` APV): Frame 0 mid-action + close readable face in `0–1s` + 2nd character doubting/smirking/laughing within `0–3s` (no repeated opening crutch across last 5 shorts!) + scale jump `< f40` (`1.3s`) + ZERO dates/textbook Q&A openers + Zero-Spoiler until `"You see..."`/`"Soalnya..."` at `55–65%` + **ZERO wrap-up moral in the final 6s** + `< 0.06s` tail silence loop (`make_voice.py --trim-tail 0.06`).
  - `python tools/check_script_glist.py <slug> --format short --v15 --v16` (cut non-drawable filler, split `> 16`-word sentences, anchor every gag to `audio/words.json`, log user/reviewer notes in `NOTES.md`).
- **Pre-Production Visual Gates (`tools/render_v15_preprod.py`):**
  - `people_sheet_v15.png` (`--mode people`: Front + Pure-Black Silhouette distinctiveness + 4 expressions `Calm/Scared/Angry/Proud`).
  - `_v15_world_scale_check.png` (`bridge_world_v13.py --world-scale-check`: 3-layer depth + `1.68m` full-body human scale ref).
  - `storyboard_v15.jpg` (`--mode storyboard`: 1-page grid of EVERY shot + `shotAudit` verifying mixed distances & `>= 2–3` cuts in first 5s).
  - `critique_10s_v15.jpg` (`--mode first10s`: 20 silent frames over first 10s; fix exact Top-3 weakest things with named targets + numeric deltas before full render!).
- **Pass 1 — Stylized Animated 3D World (`tools/blender_v11/bridge_world_v13.py`):** Blender 5.3.1 Cycles OptiX `--fast-film --samples 10 --scale 55` **full 30 FPS**, Cycles `use_camera_cull` + `use_distance_cull` + Python frustum culling (`48–78%` culled, `~1.04s/frame`!), **lower Sun (`58°` daylight / `66°` heatwave) for long directional shadows**, `AgX - Medium High Contrast`, `exposure=0.12`, **anti-haze `compositor_effects` Aerial Mist (`start=30m, depth=95m, Factor=0.20`)**, high-contrast amber/cool-indigo heatwave (ZERO washed-out pastel pink!), `f/4.0` DOF, sculpted `subdivisions=3` cloud-cluster trees, puffy clouds, **Yutapon-cube stylized debris**, satin toy-box vehicles (`_assert_forward_x` verified + live wheel spin), invisible `ShadowProxy` casters.
- **Pass 2 — Native `1080×1920` RGBA Actors (`src/hybrid/Hybrid<Slug>ActorsV13.tsx`):** Three.js + Remotion `@ concurrency=6`, `THREE.Box3` world-space frustum culling, **`uBallFace` 3D-ball face shading** (warm-white center + soft spherical edge/chin shade, NO 50/50 split!), **distance-adaptive screen-space outlines** (`distInkScale` `[0.84..1.28]`), locked 1H/2H grips, ambient birds/leaves/heat wisps, **2D cartoon impact bursts & directional tire dust trails**, invisible WebGL depth-occluders.
- **Cinema Camera (`tools/blender_v11/bridge_motion_v13.py`):** Single C2 easing (`smootherstep` / `ease_in_out_cubic` + `lerp3_lin`), zero opening buzz jitter, damped impact pulses, `audit_shot_variety()` + 1,428-frame Blender `scene.ray_cast()` sweep (`minCamCarDist >= 3.8m`, `minCamEngWorkDist >= 2.2m`).
- **Diegetic-Only Audio & Hard-Cut Compositor (`build_bridge_soundscape.py` + `composite_v13_hybrid.py`):** **ZERO fake camera-cut whooshes** (sounds ONLY for on-screen physical events!), brief `0.55s` climax music drop, lively upper-mid BGM (`hi1k >= 4%`, `~11–14 LU` under voice), `-14.0 LUFS / LRA 2.5–6.5 LU / TP <= -2.1 dBTP` WAV, crisp hard cuts (`dissolve_frames=0`), pure-white `#FEFEFE` captions (`cy=0.695`).
- **Honest Quantitative Gate (`Studio v16.1`):** Run `python tools/check_v77_parity.py <slug> --strict-out --full-motion` (`smooth_camera.py` + `still_frame.py` + `flaw_scan.py`) AND `python tools/check_visual_parity.py <slug> --mp4-20`, plus `checkers/{held_pose,ground_colour,pass_through,side_by_side,compare}.py` and **One Builds, One Judges** (`references/GATE_27.md`).
- **Additional Studio Modes & Toolkits (`Studio v16.1`):** Horizontal `16:9` What-If style (`styles/what-if/STYLE.md`), ultra-fast zero-Blender 2D SVG Paper-Cutout engine (`styles/paper-cutout/SKILL.md` + `src/styles/paper_cutout/PaperCutoutEngine.tsx`), WinkLore Blender Studio toolkit (`tools/blender_studio/` — `painted.py`, `double_shadow.py`, `fire.py`, `blank_stage/`, `blender_pro/build_shot.py`), and `references/{FINAL_LOOK,PROMPTS_7_ORDER,SHORTS_RETENTION_AUDITOR}.md`.

See full rules in `AGENTS.md` (mirrored identically from `autopilot-plugin/rules/AGENTS.md`). Never commit or print `.env`, use `;` in PowerShell 5.1, redirect long logs to files, and never invoke `social-auto-upload` without explicit user confirmation.
