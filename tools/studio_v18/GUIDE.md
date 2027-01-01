# How to make a video with this studio

You write one file: `episodes/<slug>/story.json`. The program draws the people, animals, vehicles, places and objects, moves the camera, acts the voice, mixes the sound and prepares YouTube. Never write Blender or animation code for an episode. Run the steps in order and do not skip one. When a step says `FIX`, change the story file and run the step again.

1. `python studio.py doctor` - the computer is ready.
2. `python studio.py research` - see which stories break out on the reference channels, and why.
3. Choose **your own** true story. Open at least two independent websites that confirm it. Write down what you invented.
4. `python studio.py new <slug>`, then fill in `story.json`. Pattern: `episodes/gajah_penguji_jembatan/story.json`. Copy its structure, never its content.
5. `python studio.py check <slug>` until it prints `OK`.
6. `python studio.py voice <slug>`
7. `python studio.py look <slug>`, open `look.png`, and fix every shot that is cut off, hidden, empty or confusing.
8. `python studio.py render <slug>`. If your tool stops long commands, add `--minutes 1.5` and repeat the command until it says `Film:`.
9. `python studio.py pack <slug>`. Look at the contact sheet and the thumbnails, and report honestly what you checked. Never upload without a clear yes from the user.

## The story engine shared by the reference videos

- **Line 1:** one person does something that looks wrong or mad. No question, no date, no greeting.
- **Line 2:** "Soalnya..." / "You see...": the stake, in one sentence.
- **Within 12 seconds** somebody mocks that person, in their own voice. Remember one word of the mockery: that is `setup_word`.
- **Middle:** it gets worse in small concrete steps. The person does not argue; the world does.
- **About 60-70 %:** the turn. One everyday comparison (an egg, socks on a kitchen floor, a shopping cart) makes the mechanism clear.
- **Last line:** the early mockery comes back reversed, usually from the mocker. Never a moral, never a summary.
- 8 to 16 words per line. Every line shows something a camera could film. 130-200 words for a Short.

## Avoid slop

- A reader should learn one true thing they can check. If a detail has no source, cut it or list it in `invented`.
- When sources disagree, leave the disputed detail out.
- Do not translate or retell a reference video. `check` compares titles.
- Give the thumbnail its own `shot` (same format as in `lines`): one big face with a strong feeling plus the odd thing of the story. Leave the lower third free for the 1 to 4 words.
- No filler ("menakjubkan", "tahukah kamu", "you won't believe").

## Nothing is used twice

`plans/used_assets.json` remembers every finished episode. `check` refuses a person or animal with the same shape and colours as any earlier one, a vehicle or a place (with the same time of day) from the last 12 episodes, and warns about objects. Let the story choose: a tale from a desert caravan needs other people, animals and things than one from a submarine.

When the kind you need does not exist, describe it with `build`: a list of simple parts. Metres, z up, the front faces -y.

```json
"mesin_kopi": {"build": [
  {"s": "box", "size": [0.9, 0.6, 1.1], "at": [0, 0, 0.55], "m": "#8a3b2e", "bev": 0.06},
  {"s": "cyl", "size": [0.18, 0.5], "at": [0, -0.2, 1.3], "m": "metal"},
  {"s": "tube", "pts": [[0.3, -0.3, 0.8], [0.3, -0.55, 0.8], [0.3, -0.55, 0.6]], "r": 0.03, "m": "metal"},
  {"s": "ball", "size": [0.08, 0.08, 0.08], "at": [-0.3, -0.34, 0.9], "m": "red"}]}
```

`size` is [x, y, z] for box and ball, [radius, height, top radius] for cyl and cone, [radius, width] for wheel. `rot` is in degrees. `m` is body, trim, dark, glass, metal, wood, light, glow, tire, white, red, yellow, blue, green, stone, or any "#rrggbb".

## Placing a shot

- `at: [x, y]`: x to the right, y away from the camera, 0,0 is the middle. People are 1.9 m tall and about 1 m apart. Keep the main action within x -3..3 and y -1..6.
- `to: [x, y]`: where it has moved by the end of the shot. `on: "<name>"`: rides that thing. `turn`: degrees, for vehicles and objects. Vehicles face the camera at 0 and the right at 90.
- `ghost: true` makes a thing see-through, to show what is inside. `shake: true` on a shot: one short jolt, for real impacts only.
- `cam.on` names who the picture is about. Start on a face. Change distance or subject every shot.
- Two shots in one line: give the second a `from_word` (word number where it starts).
- `sfx` belongs to something visible, on its word. No whooshes on cuts.
- `feel` on a line directs the voice; `feel` on a character directs the face. Use at least five different ones.
