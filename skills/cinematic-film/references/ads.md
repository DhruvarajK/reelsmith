# A 3D ad (9:16, 15-40 s, with voices)

The film camera, plus everything an ad needs that a film does not: voices with moving mouths, one clock for
picture and sound, a sound-off hook, word captions, an end card, a product screen that can be read. It lives
in `ad/` and goes ON TOP of `template/`.

The story, the hook and the copy come first and are not written here: follow **story-ads** (brief, concept,
hook variants, table read) up to an approved script. Then build it with this page.

## Set up
```bash
cp -R <skill>/template/. ./<ad>/ && cp -R <skill>/ad/. ./<ad>/ && cd <ad>
npm install                                              # or: ln -s ../<older film>/node_modules node_modules
npm pkg set config.skills="<the folder that holds the skills>"   # so `npm run ...` finds the tools
```
| File | You write |
|---|---|
| `src/brand.ts` | the brand: colours, font, logo, CTA, contact, the small honest line. The ONLY file that differs per client |
| `script.json` | `cast` (one voice per character) and `lines`: `{k, who, text, pause, fx?, caption?}`. `pause` = silence after the line; negative = the next line cuts in |
| `beats.json` | named moments the picture and the sound both use: `{"wide": "ask.e+0.15", "card": "brand-0.15"}`. A beat `card` is required |
| `src/world.ts` | ONE world: set, light, people, and everything that happens, on the film's clock (`at("buzz")`) |
| `src/shots.ts` | one line per shot: a lens on that world |
| `src/story.ts` | `LOOK`, `HOOK {text, to}`, `END_LINE`, `CUTS [[shot, "time"]]`, optional `Over` |
| `sound.json` | cues with times as words; `"voice_db"` puts the voice in the mix |

Time words everywhere: `start`, `end`, a line (`ask`), its end (`ask.e`), a beat, each with `+s/-s`.
Do not edit `src/cine/*`, `src/ad/*`, `src/timeline.ts`, `src/Film.tsx`.

## The loop (cheap steps first)
1. `npm run check` the table read: pace, hook, brand, AI-sounding lines. Fix every P0.
2. `npm run voice -- --say` free scratch voices, real timings (`src/timeline.json`, `src/lips.json`).
   Build and judge the whole ad on these. Voice it for real (`npm run voice`, Sarvam, costs money per
   character, cached per line) only when the words are approved. After that change `pause` freely; never a word.
3. World, light, people (cinematic-film Step 3), then `npm run sheet -- --auto`: one frame per shot.
4. `npm run sound`, set `AUDIO = "audio/mix.wav"`.
5. `npm run draft` (minutes): watch it once with sound. Timing, acting, cuts. Fix, repeat.
6. `bash render.sh 0-71` the first three seconds at full quality: this is what the client judges first.
7. `npm run render`, then film-finish `slop_check.py out/ad.mp4`.

## In the world
- `world = once(async () => ...)`: built once, filmed by every shot. A shot changes only its lens, where the
  soft shadows are best (`sky.center / radius`) and what a crew would cheat (hide someone, a stop darker).
- Mouths: `mouth: talk(t, "owner")` follows the real voice. `gesture(t, speaking(t, "owner"), 1, 1, stress(t, "owner"))`
  adds nods that land on the stressed words.
  Whoever listens gets `gesture(t, 0.25 * speaking(t, other))` and eyes on the speaker.
- `src/ad/props.ts`: `phone(screens)`, `laptop`, `panel` (any lit screen), `hangingLamp`, and `ui.*` to draw
  the product's screens in the brand's colours: `ui.chat, ui.bubble, ui.phone, ui.card, ui.button, ui.pill,
  ui.tick, ui.text`. `screen.show(i)` switches pictures, `power(x)` is brightness: a screen is also a light.
- `src/ad/dress.ts`: `shirt, tie, glasses, headset, hardhat, hivis, badge`. Never leave a body as a bare knit lump.
- `src/ad/acting.ts`: `reach(person, pose, "R", point)` finds the arm that puts a hand on something;
  `armKeys` moves between such arms; `heroHand` is a hand for close-ups; `sweat`.
- `src/ad/overlay.tsx`: `Slug` (a small place/time line), `Source` (the line under a claim). The hook, the
  captions and the end card are already in `Film.tsx`.

## Rules that decide whether it gets approved
0. **Lenses in 9:16 are longer than they sound**: the frame is the narrow way round, so 50 mm frames like a
   75 and 85 like a 125. A face that fills 40% of a phone frame: 70 mm from about 1.7 m.
1. **Frame 0 is the peak.** A face or a threat filling 40% of the frame, lit, mid-action, with a hard sound at
   0.0 s. The hook title is readable on frame 0: 5 words or fewer, never the spoken words. No fade-in, no
   logo, no calm, no establishing shot. More than two shots in the first 5 s.
2. **The brand is seen in the scene in the first 5 s** (its colour on a wall, its screen, its product), not
   as a bare logo. The proposition is understood by 3 s with the sound off.
3. **Phone framing** (1080 x 1920): faces, the screen and the joke sit in y 420-1130. Hook title y 270-480,
   captions y 1180-1330. Nothing to read below y 1250 or in the right 190 px below y 840.
4. **The product moment**: the screen fills most of the width for 2 s or more, still, few words in big type
   (`ui.bubble` px 74+ when the phone fills the width), showing only what the story says.
5. **It looks like a film**: a named light source, real darks, haze where light passes, something near and
   soft, 9-16 shots of uneven length for 30 s, sizes that jump. Something new every 1.5 s or so.
6. **No plain shots.** A dressed set with near, middle and far things. Different people (skin, build, age,
   clothes). Clients reject pale, minimal or empty.
7. **Sound**: a bed that never stops (-26 to -32 dB), exact effects (-8 to -14), a near-silence before the
   turn, music late and short, voice on top (-3). Message heard AND seen: the CTA is spoken and on the card.
8. **Truth**: no numbers, customers, offers or claims beyond the script. No competitor names or other
   companies' app designs on screen. Nobody hurt. The joke is on the problem, never on the person.
9. **The end**: card from beat `card` (about `brand-0.15`), `tail_s` about 2.6, over a warm or funny callback.
   20-35 s total is where these perform; past 42 s cut a beat, do not speed up the voice.

## Several ads for one brand
Make one folder as the kit (brand, dressed people, the product's screens), get ONE ad approved, then copy the
folder per ad. Show the client the hooks of all of them first (`bash render.sh 0-71` in each): a rejected
hook costs three seconds of render, a rejected ad costs the whole thing.
