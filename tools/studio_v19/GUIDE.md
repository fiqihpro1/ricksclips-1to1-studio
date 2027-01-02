# How to make a video with this studio

You write one file: `episodes/<slug>/story.json`. The program builds the people, animals, vehicles, places and objects in 3D, acts every word, flies the camera, draws the call-outs, mixes the sound and prepares YouTube. Never write animation code for an episode. Run the steps in order and do not skip one. When a step says `FIX`, change the story file and run the step again.

1. `python studio.py doctor` - the computer is ready.
2. `python studio.py learn` - what the own channel shows, and the **one** thing to change in the next video. The first time: `--channel <handle or UC...>`.
3. `python studio.py topics --lang id` (or `en`; `--format long` for long videos) - which title patterns break out today, measured on public channels. Take the pattern. Never take a story, never translate a title.
4. Think of ten stories of your own and write them into the file it names. Open every source yourself (`python studio.py read <address> --find <word>` shows the text of a page). Then `python studio.py ideas <file>`: it ranks them and refuses copies, weak titles and sources that do not exist. Take one with 60 points or more. A topic given by the user goes through the same gate; if it is refused, show the user the strongest version of it.
5. **Title and first picture first, then the story.** `python studio.py new <slug>`, then fill in `story.json`. Patterns: `episodes/penjaga_palang_ambulans/story.json` (an Indonesian quarrel, mostly dialogue) and `episodes/gajah_penguji_jembatan/story.json` (told by a narrator). Copy the structure, never the content.
6. `python studio.py check <slug>` until it prints `OK`.
7. `python studio.py voice <slug>`. Everything one person says is one request, so the voice stays the same. A free Gemini key allows only about ten requests a day for each voice model; the program moves on to the next model by itself, keeps every finished take, and refuses a take that says another number than the text.
8. `python studio.py look <slug>`, open `look.jpg`, and fix every shot that is cut off, hidden, empty or confusing. `python studio.py preview <slug>` plays the film at once with sound, for a person who wants to watch before rendering.
9. `python studio.py render <slug>`. If your tool stops long commands, add `--minutes 1.5` and repeat the command until it says `Film:`. On a slow computer add `--small` and `--quality 8`.
10. `python studio.py pack <slug>`: titles, description, subtitles, thumbnails (three for a long video, for "Test & compare") and a sheet for the upload. Look at the contact sheet and the thumbnails, and report honestly what you checked. Never upload without a clear yes from the user. Two days after the upload: `python studio.py learn --video "<title>" --s15 .. --apv .. --stayed ..`.

## Why people click, and why they stay

The numbers and their limits are in `docs/PENONTON_BERTAHAN.md`. `check` enforces what follows.

**The title holds two things that do not fit together** (`youtube.fight`: both must be in the first title). Indonesian Shorts: an ordinary person does something that looks wrong, and others are angry, forbid or laugh. English: a big machine or a well-known thing loses, stops or does the opposite. Long Indonesian videos: a whole village, class or market behaves strangely for one person. Never explain ("how X works"), never give the answer away.

**The first picture proves the title at once**, without sound: the same people, the same thing, the same place, a strong face. It is the thumbnail come alive.

Every line has a `beat`, its one job (two are joined with `+`):

| beat | what happens |
|---|---|
| `act` | somebody does something, the story moves |
| `doubt` | somebody laughs, forbids or is angry |
| `stake` | what is lost if it fails |
| `back` | who and where, in the same moment; at most two short lines, before second 22 |
| `lose` | he loses, or it gets worse |
| `turn` | a new idea or a clue, not explained yet |
| `test` | the moment of truth |
| `answer` | why he was right; only after 52 % of a Short (60 % of a long video), best at 60 to 70 % |
| `like` | the same thing at home or on the street |
| `ask` | somebody asks what every viewer asks now |
| `proof` | the result is seen |
| `hook` | long videos: the next question is opened at the end of a chapter |
| `end` | the last line: the first line or the mockery comes back reversed |

- **Line 0** starts inside the quarrel (`act` or `doubt`). No greeting, no question of the narrator, no date.
- **Seconds 5 to 15 decide.** At least two lines that start there move the story. Explain nothing.
- **The story only goes forward.** No "two weeks earlier", no year in the first 15 seconds, one name; the others are called by their job.
- **He loses, then he loses worse**, both before the answer. People oppose him one after another, each with a reason of their own.
- `clue`: a thing, person or place that is visible in the first 10 seconds and again when the answer is told. `spoiler`: one to four words that would give the answer away; nobody may say, write or title them before it.
- `setup_word`: a word of the early mockery that returns in the last two lines. Never a moral, never a summary at the end.
- **Indonesian Shorts:** 75 to 150 seconds, three to six people who quarrel, more than half of the words spoken by them; the narrator only connects ("Jadi gini ..." after 10 to 16 seconds). **English Shorts:** 50 to 75 seconds, a narrator with two or three spoken lines. 8 to 16 words per line, and every line shows something a camera could film.
- **Long videos (8 to 15 minutes):** the scene of the thumbnail first, then the big question. At least three `youtube.chapters` (`title`, `line`), each with its own setback and small answer, each but the last ending with a `hook`. Something turns at least every 75 seconds. The big answer waits until the last quarter.
- **Collections:** `python studio.py join <slug> <episode> <episode> <episode> ...` turns three or more finished Shorts into one long 16:9 video. The scenes are drawn again in the wide format, the recorded voices stay, and every story becomes a chapter. Best with 8 minutes or more on one theme; write a title of its own for it.
- **Not the same mould twice:** `check` compares opening, order of beats, first camera, music, ending and place with the last four films. YouTube judges a channel as a whole.

## The picture follows the voice

Words of a line are counted from 0. Almost everything can wait for its word.

```json
{"who": "Narrator", "feel": "sarcastic",
 "text": "Juragan feri tertawa paling keras, karena tiap penumpang adalah uangnya.",
 "shots": [
  {"place": "dermaga", "cam": {"type": "medium", "on": "juragan"},
   "put": {"juragan": {"do": [{"act": "hips", "feel": "proud"}, {"word": 2, "act": "laugh", "feel": "mocking"}]}}},
  {"place": "dermaga", "from_word": 5, "cam": {"type": "push", "on": "uang"},
   "put": {"uang": {"do": [{"act": "still"}, {"word": 9, "act": "hop"}]}},
   "marks": [{"kind": "number", "text": "+1 PENUMPANG", "on": "uang", "word": 7}],
   "fx": [{"name": "coins", "on": "uang", "word": 9, "up": 1}],
   "sfx": [{"name": "coins", "word": 9}]}]}
```

- **A new picture every 1.3 to 2.5 seconds.** Two or three shots per line; the later ones start on `from_word`.
- **Stay in one place for two or three shots.** Then the camera flies through the set from person to person, like the reference channels. A new place is reached by a dissolve or by a fast whip with motion blur; `"move": "melt"`, `"whip"` or `"cut"` in `cam` decides it yourself.
- **What the voice names must be in the picture.** `check` lists every named thing that nobody can see. Put it in a hand, on the stage, on a label or in a mark.
- **Show what is said, on the word that says it:** an action with `word`, a mark, an effect, or the next shot. At least two thirds of the lines need this.
- `do` is one action or a list. Everybody breathes, blinks, looks at the speaker and turns to the lens without being told.
- `look` and `toward`: a name, or `left right up down camera back away`. Looking at the camera is a joke; use it for deadpan and smug moments.
- `hold`: something in the hand, for example `"hold": "lantern"` or `{"L": "map", "R": "pen"}`. It can carry print: `{"R": {"kind": "news", "text": "JEMBATAN ROBOH|Seluruh kota panik", "icon": "🐘"}}`. With print: `news paper letter sign clipboard map plan box tablet phone card`; a `card` takes any label `look` and a `size`.

## Movement jokes

Gestures such as `hips` or `nod` keep people alive. A joke is what viewers remember. Use three to six in a Short, each on the word it belongs to, never twice the same one.

- **Alone:** `rage` (the face turns purple, steam from the ears), `jaw_drop`, `eye_pop`, `double_take`, `spit_take`, `slip`, `zip` (gone in a cloud of dust) and `zip_in`, `frozen`, `sooty` (after a blast), `blush`, `sick`, `shrink` (from shame), `tower` (from pride), `puff_up`, `squash`, `melt`, `roll_laugh`, `mind_blown`, `bonk`, `sneeze`, `flex`, `rub_hands`, `chef_kiss`, `tip_hat`, `cover_eyes`, `zip_lips`, `tap_foot`, `gulp`, `toss` and more.
- **With somebody:** `{"act": "slap", "with": "juragan", "word": 6}`. Also `shove high_five handshake hug pat poke hit_head whisper_to in_face clink give snatch tug dance_with`. The one who acts walks up by himself and arrives on the word, and the other one answers by himself. Write an action for the other one only when the answer must be a special one.
- `throw` with `"with"` and `"item": "egg"` really flies. He catches it if he has the action `catch`; otherwise it hits his head. `pull` with `"with"` draws a rope.

```json
"put": {"juragan": {"do": [{"act": "laugh", "feel": "mocking"}, {"word": 7, "act": "jaw_drop"}]},
        "insinyur": {"do": [{"act": "stand"}, {"word": 4, "act": "snatch", "with": "juragan", "item": "moneybag"}]}}
```

## Places keep their people

`stage` says who and what stands in a place. They stay there from shot to shot, so a shot only names those who do something.

```json
"places": {"dermaga": {"kind": "harbor", "time": "day", "stage": {
  "juragan": {"at": [-0.6, 0]}, "uang": {"at": [1.0, -0.1]}, "insinyur": {"at": [-3.3, 1.0]}, "feri": {"at": [1.5, 15.5], "turn": 82}}}}
```

- `at: [x, y]`: metres, x to the right, y away from the camera, 0,0 is the middle. People are about 2 m tall and stand about 1 m apart. Keep the main action within x -3..3 and y -1..6. Put onlookers at the sides, not between the lens and the main thing.
- `to: [x, y]`: walks or drives there during the shot; a list of points makes a bend. `on: "<name>"`: rides that vehicle, animal or object, at the spot `offset: [x, y, z]` if you give one (sitting on a stretcher, hanging from a barrier). `turn`: degrees (0 faces the camera, 90 faces right).
- Somebody who stands elsewhere in the next shot (up to 3 m) hurries there by himself, and the camera flies along. `"hidden": true` takes somebody out of one shot.
- A thing can start in a state: `"open": 1` (a barrier that is up), `"value": 0.8` (a full tank), `"lit": 0`.
- The same place at another hour or with another crowd is a second entry with the same `kind`.
- `"crowd": {"n": 8, "at": [0, 5], "spread": [4, 1.5], "do": "cheer"}` in `put` or `stage` adds bystanders with faces of their own.
- `weather`: rain, snow, fog, storm. `name`: the text on the station or shop sign.

## Camera

`close medium two wide` for people; `low ground` make things huge; `top drone crane` show the whole set; `push reveal crash` move in or out; `track follow orbit` move along; `insert` for a detail (`"part": "feet"`, `"hands"`, `"head"`, `"trunk"`); `over pov` between two people; `dutch` for trouble. Start on a face. Change distance or subject every shot. `from`: left, right, front, back or degrees, only when a shot needs it.

## Marks and frames

- `arrow circle` point at a thing; `number label stamp` write a fact; `check cross ban` judge it; `bubble thought icon` show a thought (an emoji works); `bars` compares two things: `"bars": [["GAJAH", 0.14], ["LOKO", 1]]`; `dial` and `measure` for amounts. Short words only. One mark at a time.
- `"frame": "tv"` for earlier, `"news"`, `"photo"`, `"film"` for an old tale, `"phone"`, `"scope"`.

## Avoid slop

- A reader should learn one true thing they can check. If a detail has no source, cut it or list it in `invented`. When sources disagree, leave the detail out.
- Do not translate or retell a reference video. `check` compares titles.
- Give the thumbnail its own `shot`: one big face with a strong feeling plus the odd thing of the story. Leave the lower third free for the 1 to 4 words.
- No filler ("menakjubkan", "tahukah kamu", "you won't believe").
- `sfx` belongs to something visible, on its word. No whooshes on camera moves.

## Nothing is used twice

`plans/used_assets.json` remembers every finished episode. `check` refuses a person or animal with the same shape and colours as any earlier one, and a vehicle or a place (with the same time of day) from the last 12 episodes. Let the story choose: a tale from a desert caravan needs other people, animals and things than one from a submarine. People differ most by `hat`, `hair`, `top`, `girth` (0.85 to 1.3), `legs` (short, normal, long) and `size`.

## Things made for this story

The reference videos never stay with stock things. Each has a few that exist only there: a fuel gauge next to an envelope that says WINTER BONUS, a tank with 950 L on a plate, a newspaper with the town's own headline. Make at least two or three. Describe them with `build`: a list of parts in metres, z up, the front faces -y. Large plain boxes get boards, rivets or a pressed panel by themselves.

```json
"tangki": {"build": [
  {"s": "kit", "kind": "tank", "size": [0.9, 1.5], "at": [0, 0, 0]},
  {"s": "kit", "kind": "gauge", "size": 0.34, "at": [-0.16, -0.47, 1.15], "name": "TEKANAN"},
  {"s": "label", "look": "plate", "text": "950 L", "size": [0.34, 0.16], "at": [-0.16, -0.46, 0.78]},
  {"s": "kit", "kind": "valve", "size": 0.3, "at": [0.05, -0.5, 0.42]},
  {"s": "label", "look": "brass", "text": "BUANG", "size": [0.26, 0.09], "at": [0, -0.47, 0.62]}]},
"peti": {"build": [
  {"s": "box", "m": "wood", "size": [1.2, 0.7, 0.6], "at": [0, 0, 0.3]},
  {"s": "box", "m": "darkwood", "size": [1.24, 0.74, 0.1], "at": [0, 0, 0.66], "group": "tutup", "move": {"lid": 78, "on": "open"}},
  {"s": "kit", "kind": "money", "size": 0.3, "at": [0, 0, 0.5]},
  {"s": "label", "look": "stamp", "text": "RAHASIA", "size": [0.7, 0.22], "at": [0, -0.37, 0.28]}]}
```

- **Shapes:** `box` [x, y, z], `cyl` and `cone` [radius, height, top radius], `ball` [x, y, z], `dome` [radius, height], `capsule` [radius, length], `torus` [radius, thickness], `arch` and `wedge` [x, y, z], `wheel` [radius], `tube` with `pts` and `r`, `plate` with `pts` [[x, z], ...]. `rot` is in degrees. `m` is body, trim, glass, a surface from the list (wood, brick, copper, brass, steel, canvas, marble ...) or "#rrggbb".
- **`label`** is anything with writing. `text` lines are separated by `|`, `icon` is an emoji, `m` the colour of the letters, `bg` the ground. Looks: plate brass board paper note envelope poster news ticket tag chalk paint neon screen digits warning sticker stamp (a rubber stamp) postage (a postage stamp with a perforated edge: the first line on top, the rest below the icon) calendar banner tin dial map plan.
- **`kit`** is a ready piece that works: gauge thermometer level valve lever button fan gear propeller spring clock pipe hose chain bolts vent padlock door drawer window lamp bulb face (eyes on a machine) ... Mounted pieces take the middle as `at`; standing ones (bottle can box tank books money candle pot ...) the spot they stand on. `bricks` with `size` [wide, deep, high] lays single bricks for a wall or a pile (`gap` 0 to 1 makes the top ragged), and a `crate` takes `"stamp": "54 SEN"`. Put both a little in front of the surface.
- **Parts that move:** give them a `group` name and a `move`: `{"lid": 78}`, `{"door": 100}`, `{"drawer": 0.4}`, `{"flap": 90}`, `{"rise": 0.5}`, `{"push": 0.1}`, `{"turn": [x, y, z], "pivot": [x, y, z]}`, or without end `{"spin": [0, 90, 0]}`, `{"swing": [0, 12, 0]}`, `{"bob": [0, 0, 0.05]}`. They start with `"on": "open"` (or start, press, fill, ring), or when the action `move` names them: `{"act": "move", "part": "tutup", "word": 4}`.
- **Things act on words as well**, and remember it in later shots: `open close`, `start stop`, `fill` and `empty` with `value` 0 to 1 (needles and levels follow), `press`, `light dark` (with `part` only the lamp of that group), `heat freeze burn rust gold paint` (with `color`) and `cool`, `break mend`, `squash inflate deflate melt`, `shake tip hop ring`.
- **`write`** lets writing appear: each `write` shows the next part that has `"step": 1`, `"step": 2` ... A `chalkboard` with `"text": "2+2 = 4|3+2 = ?"` writes one line at a time.
- **`add`** puts parts on a ready object or vehicle, for example a name on the side of a truck: `"truk": {"kind": "truck", "add": [{"s": "label", "look": "paint", "text": "MADU CAIR", "size": [1.8, 0.5], "at": [1.02, 0, 1.5], "rot": [0, 0, 90]}]}`.
