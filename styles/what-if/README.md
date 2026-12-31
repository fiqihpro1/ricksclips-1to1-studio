# what-if

A cartoon style for Claude: a flat drawn character with real volume, inside a painted 3D world, for "What if you..." videos in 16:9.
Everything is code, so Claude can change all of it.

## Use it in three lines

1. In Claude, open an empty folder and type: **Use the what-if style. My idea is: What if you ...?**
2. Say who your hero is (clothing colour, hair, one detail) and approve the drawing.
3. Ask for one still per shot, say what to fix, and only then ask for the video.

## What is inside

| | |
|---|---|
| `STYLE.md` | The 12 rules, with the numbers. Claude follows this file. |
| `PROMPTS.md` | The ten prompts from the video, in order, plus five extra fixes. |
| `project/` | A working project: the character rig, the paint, the school yard and its town, the camera, the number pill and a 6-second example with 4 shots. |
| `project/checks/measure.py` | Measures your video against the numbers. |
| `CREDITS.md` | Licences. |

## What you need

- A computer with **Node.js 20 or newer** (nodejs.org, free). Any normal graphics card is enough.
- About 1 GB of free disk. The first time, npm and Remotion download their parts, including a small browser that draws the frames.
- **Nothing else.** Python 3 (`pip install numpy opencv-python`) and ffmpeg are only for the optional step that measures your video
  (`checks/measure.py`) and for cutting it into pictures. Without them the cartoon comes out the same.

**The three problems most beginners meet**

| You see | Do this |
|---|---|
| `node` or `npm` is not recognised | Install Node.js from nodejs.org, then close and open Claude (and the terminal). |
| The first picture seems stuck | It is downloading its browser. Wait a few minutes; it happens once. |
| PowerShell says that running scripts is disabled | Type `npm.cmd` instead of `npm`. |

## Run the example by hand

Copy the `project` folder to where you keep your work, open a terminal in the copy, and type:

```
npm install
npm run hero       the character sheet          out/hero.png
npm run check      cut heads, feet in the air, small faces, missing shadows (no picture needed)
npm run stills     one picture per shot         out/stills/
npm run preview    the 6 seconds at 960x540     out/preview.mp4
npm run render     the 6 seconds at 1920x1080   out/film.mp4
```

Also: `npm run studio` opens it in the browser, `npm run set` draws the empty yard, `npm run shotlist` checks the rhythm.

## Where to change things

| You want | Open |
|---|---|
| Your hero and the other characters | `src/film/cast.ts` |
| The words and their times | `src/film/script.json` |
| The shots, the acting, the camera | `src/film/film.ts` |
| Ready cameras (close, medium, wide, insert, over the shoulder, giant) | `src/shots.ts` |
| Ready moves (clap, wave, point, sit, pick up, hand over, walk in, crowd, copies) | `src/acting.ts` |
| Small gestures (film with a phone, be amazed) | `src/gestures.ts` |
| Signs, clock, giant phone, dust, a leaf, a rain cloud | `src/inserts.ts` |
| The name of the school | `src/world/names.ts` |
| The yard and the town | `src/world/` |

## What it costs to render

Rendering is free: it runs on your computer. Measured on a desktop with a mid-range graphics card (RTX 3060 Ti): the 6-second example
takes about 35 seconds at half size and about 80 seconds at full size. **The full render of a 50-second cartoon at 1080p takes 7 minutes or more,
usually about 10.** It is not stuck: the terminal counts the frames. Do it once, at the end. The preview at half size takes about half of that.
A laptop without a graphics card can take many times longer: work at half size. What you do spend is Claude usage: the more shots you
ask for at once, the more it takes, so approve the stills first.

## If something fails

- **Black pictures:** in `remotion.config.ts` change `"angle"` to `"swangle"`. For `npm run stills`, set the variable `GL` to `swangle`.
- **It has no sound:** right, the example is silent. Record or generate your voice, put the start of every word in `script.json`, and
  ask Claude to add the audio.
