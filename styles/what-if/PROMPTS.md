# The ten prompts from the video, in order

Ten messages, about half an hour. Paste them one at a time and look at the result before the next one. Prompt 1 works in any chat. From prompt 2 on you need the skill.
The parts in *(brackets)* are for you: replace them with your own idea and your own character.

## 1. Premise
> Give me 10 cartoon ideas that start with "What if you". Each idea needs one impossible rule, it happens to YOU, and a number. I must understand it in five seconds. Make it a strange everyday power. No romance. Keep each idea under 15 words.

## 2. Style
> Use the what-if style, and follow its numbers, not your taste. Read styles/what-if/STYLE.md first. My idea is: What if you grew one meter every time someone said your name? Tell me your plan in five lines before you build anything.

*(Your idea goes after "My idea is:".)*

## 3. Character
> Draw my hero, a boy with an orange hoodie and three pieces of hair. 2.7 heads tall. Outline 2% of the head, dark purple, never black. A straight eyelid covers 40% of the eye. Each hand is one third of the head. Tube arms with elbows. Show me front, side and back.

*(That is the hero of the video. Yours: change the clothes, the colour and the hair, and keep the numbers. For example: "Draw my hero, a girl with a green cardigan, a bun and round glasses.")*

## 4. Set
> Build one school yard, in the daytime, with painted walls and no outlines. Only the things he touches get a line. Add five things that cause trouble later: a clock, a flagpole six meters tall, a ball stuck on the roof, a megaphone and a cat. Show me one picture without the hero.

*(This yard ships with the pack, so Claude only has to open it. The megaphone appears in the shot where somebody holds it. For another place, describe yours and ask Claude to build it with the same pieces: `src/world/`.)*

## 5. Light
> Keep the yard. Change only the light. Put the sun on the left, forty degrees above the ground. Soft shadows, and his shadow must have his real shape. Green grass, blue sky, warm stone. The orange hoodie is the strongest color in every shot.

## 6. Script
> Write a 50-second script, 125 to 145 words. Say "you", and stay in the present, from the first line to the last. Start with the rule. Very short jokes, two to six words. The hero never finds it strange. Every object in the yard has to come back as a joke.

## 7. Shot list
> Before you animate, write the shot list. One line per shot: what we see, how long it stays, and what the camera does. One cut every 1.6 seconds, always a hard cut. In 40% of the shots the camera pushes in very slowly, the rest almost still. 15% close shots of a hand or an object. No subtitles.

## 8. Stills first
> Don't make the video yet. Show me one still picture per shot, in order, with the shot number. Run the check from the style pack and fix every warning first. Then open every picture yourself and fix what is cut, floating or hidden. Then I will tell you what to fix.

## 9. Acting fix
> The kids around him don't move. Keep his eyelids flat, and give every shot one witness. The witness opens his mouth first. The others react one after another, never together. The hero moves one eyebrow. Close-ups and inserts don't need a witness. Change nothing else.

*(Say what is wrong in your pictures, with the shot number: "In shot 14...".)*

## 10. Make the video
> The pictures are right. Now make the video. First a small preview at half size. Look at it yourself every half second, measure it, and fix what is wrong. Then render it at full size and give me the file.

---

# Extra fixes (not in the video)

- **The head floats:** "There is a gap between the head and the hood. No neck. Lower the head until it covers the top of the hood. Change it in every view."
- **It looks flat:** "Read 'The paint' in STYLE.md. Tell me which of the eight layers are missing on the sleeves and the head, then add only those."
- **A hand goes through something:** "Shot 4, the left hand goes through the sign. Open the still at full size, fix the hand target, and show me the same still again."
- **Too slow:** "Run the shot list. Name every shot longer than 2.5 seconds, and shorten it or give it a second action."
- **My computer struggles:** "Work at half size with npm run preview and one render at a time. Full size only at the very end."
