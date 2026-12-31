# What-if style

A flat drawn character with real volume, inside a painted 3D world, in 16:9 (1920x1080, 30 fps).
One impossible rule happens to "you", and the hero does not care.

**Use these numbers, not your taste.** D = the diameter of the hero's head. Every number was measured, then used on a
finished 52-second cartoon. The code in `project/` already follows them: change the parameters, keep the proportions.

## The 12 rules

1. **One hero, always the same.** 2.6 D tall without hair (2.6 to 2.9; "about 2.7 heads"). Adults 3.4 D. The head is an almost
   perfect circle. **No neck:** the head sits into the hood and covers its top by 0.12 D. Clothes end 0.5 D above the ground,
   wider at the bottom. One strong clothing colour and one hair shape that nobody else in the film has.
2. **Purple outline.** 2 % of D, dark purple (`#210063`), never black. The same purple draws eyes, eyebrows and mouth.
   When the hero grows, the line stays 2 % of the head.
3. **Drawn character, 3D world.** The world is simple 3D with painted textures and **no outlines**. Only what a hand holds gets
   the purple line, and those props are real 3D models, never flat drawings.
4. **A face that does not care.** Eyes sit on a sphere: filled ovals 0.21 x 0.31 D, centres 0.43 D apart from the front, closer
   together as the head turns. A straight eyelid: 17 % closed at rest, **40 % when he is bored** (35 to 50). In the code
   `lid: 0.4` covers exactly 40 % of the eye, `lid: 1` closes it. Eyebrows 0.30 D
   carry the emotion. Mouth 0.11 D at rest.
5. **One impossible thing, treated as normal.** Every wide or medium shot has one witness who reacts for the hero. Close-ups and
   inserts are exempt. The witness opens the
   mouth first. The others follow one by one, 4 to 6 frames apart, never together.
6. **Cut every 1.6 seconds.** Middle value 1.4 to 1.8 s, almost all shots between 0.7 and 3.0 s. Hard cuts only, on a word.
   No fades, no wipes.
7. **Strong, clean colour.** Blue sky, green grass, warm stone; the hero is the strongest colour in the picture. No purple or pink
   cast on walls or sky. Outdoors: mean lightness L* 55 to 62, mean Lab chroma 30 to 42, mean HSV saturation 0.55 to 0.63.
   `sat` of the shot moves the last two: 1.2 for shots with sky and stone, 1.1 for wide shots full of grass or with many figures in a strong red or orange.
8. **A body with volume.** See "The paint". Arms and legs are tubes with elbows and folds, never lines. Shoulders and sleeves are
   wider and puffier than a real body, and the sleeve bulges over the cuff. Hands: four round fingers, about one third of D, drawn
   over the body. They open before they arrive, and they really hold.
9. **"You", present tense,** from the first line to the last. Rule first, in six seconds or less. Jokes of two to six words.
   150 to 175 words a minute.
10. **Inserts.** About 15 % of the shots are a close hand or object. A blurred background only there. About a third of the shots are
    face or chest, about half are full figures. Wide shots stay sharp.
11. **Slow push-in.** 40 % of the shots move in at 2 to 3 % of the distance per second. The others only breathe, but something in
    them is alive: an eyebrow, a hand, a flag. Nobody in front is frozen for more than 1 second.
12. **Sun from the side.** On the left and 40 degrees high. The shadow on the ground is the real shape of the character, and it is
    clearly visible: see "The shadow". No subtitles. One white pill, top left, for the number that changes (height, age, day).

## The paint (rule 8 in detail)

In this order, the same on every character:
1. Flat fill. 2. Purple line. 3. A soft radial gradient on the head: warm white in the middle, a little lilac at the edge.
4. A **hard** lilac crescent inside the upper left edge of the head. 5. One thin white stroke on top of the crescent.
6. Dark masses on the cloth: the inside of the hood, under the chin, under the arm, a dark core along each sleeve, the pocket slit.
7. A hard light stripe on each sleeve. 8. Three to five fold strokes per sleeve, all at the elbow and the cuff.

Shadow tones are deeper and richer versions of the same colour, never grey.

## Camera and cards

The characters are flat cards that always turn to the camera. The drawing changes with the angle (front, three-quarter, side, back).
- No steep angles: keep the camera within about 25 degrees up or down on a figure. From kid height looking up is the best "he is big" shot.
- Prefer three-quarter views (card 18 to 65 degrees). Straight frontal shots: 15 % at most.
- Nobody is cropped by accident, faces stay clear, nothing goes through anything.

## Shot helpers

`src/shots.ts` has cameras that already respect these numbers. Each one returns the camera (`cam`) and the card angle of the hero (`yaw`).

| Helper | For | Share of the film | Witness |
|---|---|---|---|
| `close({at,h})` | head and shoulders, one eyebrow | 20 to 30 % | not needed |
| `medium({at,h})` | down to the hands | 20 to 25 % | yes, on the side he looks at |
| `wide({at,h})` | whole figures, feet and shadow | 20 to 30 % | yes |
| `over(hero, witness)` | from behind the witness | 5 to 10 % | it is the witness |
| `insert(point, size)` | a hand or an object, blurred background | about 15 % | not needed |
| `giant(h)` | the hero from 2.5 m up | when he has grown | yes, at `kid` |

Never use the same helper with the same `side` twice in a row: change the size, the side or the camera (`from`).
`npm run shotlist` prints the card angle of every shot and names the shots without a witness.

## Ready moves

`src/acting.ts` has the usual moves with their timing. **Use them before you write a gesture by hand.** `at` is the frame that counts
(the hands touch, the prop changes hands): put it on the word. Most of them return keys for `act()`.

| Move | What it does |
|---|---|
| `clap(S, at, n)` + `clapMark(...)` | hands wide open, together edge-on, apart again; a small star, so it is read at any size |
| `wave(S, at, side)`, `point(S, at, q)`, `shrug(S, at)` | the eyes go first when he points; `reach()` turns a place of the world into `q` |
| `lookUp(at)`, `gasp(S, at)` | eyes, then head, then hands |
| `sit(S, at, { seat, side })` | turns to the side and sits, on the ground or on the bench (`BENCH`) |
| `pickUp(who, cam, at, prop, place)` | crouches as far as needed, the open hand arrives first, the prop is in the hand on `at`. Draw `thing(prop, place)` until that frame |
| `handOver(giver, taker, cam, at, prop)` | both hands meet at one point; keys for `give` and `take`. They stand 1.0 to 1.2 m apart. The giver starts with `holding()` |
| `walkIn(...)`, `walkOut(...)` | place and pose of the frame; the speed comes from the legs, so the feet do not slide |
| `crowd(f, cam, n, {...})` | n witnesses in 2 or 3 rows of depth, different sizes, reacting one after another, the nearest first |
| `copies(f, cam, n, {...})` | n copies of one character: see "Many of the same" |
| `crowdCam(n, at, { extra })` | the camera that shows all of them |

```ts
const at: V3 = [-4.6, 0, 12.2], me: V3 = [-7.9, 0, 12.6], cam = crowdCam(8, at, { extra: [me] });   // the hero at one END of the group, never in front of it
shot("eight open mouths", from, { size: "wide" }, () => cam, (f, _t, c) => ({ sat: 1.2, actors: [
  { spec: HERO, at: me, pose: live(act(stance(HERO)({ yaw: 32, face: { lid: 0.4 } }), shrug(HERO, from + 20), f), f, 0, []) },
  ...crowd(f, c, 8, { at, look: me, react: from + 8, specs: [FRIEND, CLASSMATE] }) ] }))
```
**Smallest faces.** On a phone, a face is read when it has at least **7 % of the height of the picture** (75 pixels at 1080: the picture is at
most 14 heads tall). The main face has at least 12 %, in a wide shot 9 %. More than 36 figures cannot do that: show 36, let the edges cut the
group between two figures, and let the pill say the number.

## Many of the same (copies)

Copies are people, not stickers:
1. **Every copy stands on the ground,** in rows of depth, with its own shadow. **Never pile them up in the air,** not even as a joke: a flat card on
   top of another one looks like a stack of stickers. If the script says "a tower", show them side by side and let the pill count.
2. Each one has its own angle, eyebrow and blink. They all have the same size.
3. They appear one by one, 2 to 4 frames apart, each with a ring of dust. The first one does not move from its place.
4. Leave one witness who is not a copy at one end of the group.

`copies(f, c, 12, { spec: HERO, at, born: (i) => (i ? from + 6 + i * 3 : undefined) })` does the first three.

## The giant shot

Without these four things a giant looks like a sticker on a photo:
1. **Low camera**, 1.45 m from the ground, looking up. Never from his own height.
2. **Feet on the ground, inside the picture,** with the dark pool under them and the long shadow beside them.
3. **Something of known size behind him.** The flagpole is 6 m: at 6 m he covers it, at 9 m it reaches his chest.
4. **One readable witness near the lens,** about a quarter of the picture high. A dot at his feet is not a witness.

```ts
const G = giant(8);                                    // { cam, yaw, at, kid }
shot("the giant", from, { push: 2, size: "wide" }, (_f, t) => push(G.cam, 2, t), (f, _t, c) => ({ sat: 1.2, actors: [
  ...hero(f, { spec: HERO, at: G.at, h0: 8, pose: stance(HERO)({ yaw: G.yaw, face: { lid: 0.4 } }) }),
  { spec: FRIEND, at: G.kid, pose: live(act(pose({ yaw: to(G.kid, c, G.at) }), amazed(FRIEND, from + 8, 0.4, 2), f), f, 1, []) } ] }))
```
Above 10 m he does not fit in the yard any more. Show a part of him: shoes beside the kids, a hand over the roof, his face among the clouds.

## The shadow

It is on by default in `src/stage.ts` (`SHADE`, `sunFor`). Do not set `sun` or `shadow` in a shot unless you have a reason.
- The ground in the shadow has **45 to 70 % of the brightness** of the same ground in the sun. Under 45 it is a hole, over 70 nobody sees it.
- The taller the hero, the more the sun comes from the side: 62 degrees left at 1.4 m, 84 from 2.5 m, 122 from 5 m. His shadow lies next to him and comes a little towards the camera.
- Check it on a still, with one point in the shadow and one beside it, on the same grass or on a tile of the same colour (pixels of the picture):
  `python checks/measure.py --shadow out/stills/shot_01_f28.jpg 520,455 700,455`

## The idea

One rule a stranger understands in five seconds + it happens to "you" + a number. Best family: a strange everyday power.
Search the title before you start: if it exists, change the idea.

## The script

Rule, first proof, first joke, then the same thing, bigger each time. **One place.** Every object in the set comes back as a joke
(clock, ball on the roof, megaphone, cat). The hero never finds it strange. End on one short line.

## When something grows

At 30 fps: 4 frames down (6 % smaller), 5 frames up (at most 8 % too big), 6 frames to settle. A smear on the stretch, a ring of dust
at the feet, a 2-frame bump of the camera. The number in the pill changes on the first frame of the stretch. `hero()` does all this.

## Make the character yours

Colours, hair, clothes, height, glasses and bags are parameters in `project/src/film/cast.ts`.
**Hair never covers the light on the upper left of the head** (the lilac crescent): it is what makes the head look round. For a hero use
`hair: "locks"`, loose pieces on the crown. With a full head of hair the code paints the crescent on the hair itself. The grey hero there is a placeholder.
If the user has no character, ask for three things before you draw: a clothing colour, a hair shape and one detail.
**Never reproduce a character from an existing channel, film, game or person,** even if the user asks for "the same one".

## Order of work (for Claude)

1. Copy `project/` to the user's own folder. Never build inside the skill folder. Run `npm install` there once.
2. Idea, then a plan in five lines. Wait for a yes.
3. Character: edit `src/film/cast.ts`, run `npm run hero`, show the sheet. Wait for a yes.
4. Set: the school yard is ready (`npm run set`). Change it in `src/world/` only if the idea needs it.
5. Script in `src/film/script.json`. 6. Shot list in `src/film/film.ts`, then `npm run shotlist`.
7. `npm run check` and fix every warning, until there are none. Then `npm run stills`: one still per shot. **Open every picture yourself** and fix it before the user sees it. Wait for a yes.
8. Fix the acting, then `npm run preview`, `python checks/measure.py out/preview.mp4`, watch it, then `npm run render`.
9. Voice and sound. With the real voice, write the start of each word in `script.json` (`words`): cuts and growths move by themselves.

## Check before you show anything

- `npm run check` has no warnings (cut heads, feet in the air, piled figures, hidden or small faces, no shadow). It cannot see hands and props: you do.
- Hero 2.6 to 2.9 D tall. Outline 2 % of D, purple. No neck and no gap between head and hood. You can see the shadow in every shot with feet in it (45 to 70 %).
- Cover the hero: the set still looks like a drawing.
- Middle shot 1.4 to 1.8 s. Push-ins 35 to 45 %. Inserts 12 to 18 %. Frontal cards 15 % or less.
- Every medium and wide shot has a witness, and you can read the face at half size.
- Hands hold objects. Nothing floats and nothing goes through anything.
- "You" and the present tense in every line of the narrator.
