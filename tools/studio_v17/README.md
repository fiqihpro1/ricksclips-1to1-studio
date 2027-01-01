# Studio v17: paint & ink, one pass

An alternative to the two-pass pipeline (Cycles world at 55 % scale + Three.js characters pasted on top).
Status: the default engine for new episodes since v17. One finished example so far.

| File | Job |
|---|---|
| `charpaint.py` | Painted 2D characters (hair strands, folds, nib-weight ink, expressions, hands) as RGBA sprites |
| `textures.py` | Painted road, grass, day/dusk/night skies, signs, dust (cached in `out/v17_cache/tex`) |
| `world.py` | Blender blocks: inked materials, trees, grass, wheels, character cards. EEVEE at native 1080x1920 |
| `post.py` | Haze, brush filter, ink lines from depth + normals, bloom, grade, captions |
| `shotkit.py` | Easing, day/dusk/night grades, sprite and meta step |
| `stage.py` | Ready outdoor stage (sky, sun, grass, trees), actors, lamps, render loop |
| `cars.py` | Takes the maker badges off the bundled sports car and puts our own emblem on |
| `audio.py` | Mix helpers: ducking, placement, loudness to -14 LUFS |
| `../../checkers/reference_gate.py` | Compares a render with numbers measured on the three reference channels |

`python tools/new_episode.py <slug>` copies `templates/v17/` into the episode; it renders as it is, with placeholder shots and props.

An episode owns `episodes/<slug>/v17/`: `shots.py` (cuts, camera, time of day, acting - the only source of timing),
`scene.py` (its world), `mix.py` (its sound), plus `still.sh`, `sheet.py`, `render.sh`, `encode.sh`.
Example: `episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/`.

```sh
E=episodes/<slug>/v17
sh $E/still.sh out/test 60 0 40 120      # look at single frames first
sh $E/render.sh out/full                 # resumes; delete a PNG to redo it
python $E/mix.py out/mix.wav
sh $E/encode.sh out/full out/mix.wav out/preview.mp4
python checkers/reference_gate.py out/preview.mp4
```

## Rules that came from comparing with the references
1. Frame 0 is a readable face doing something; the pull-back then reveals the situation.
2. A seated character sits inside the vehicle, behind its glass and wheel. Nothing is pasted over the world.
3. Every object has ink; foliage and ground have brush texture instead.
4. Large empty areas get something: tar lines, joints, weeds, cones, skid marks.
5. Change the time of day when the story allows it. It is the cheapest new picture in a short.
6. Show the mechanism breaking in the same place it broke, never on an empty blue stage.
7. The reference gate is orientation from one video per channel. It does not replace looking at the frames.
8. On a 12 GB machine use two Blender workers. Three swap and are slower in total.
