---
name: story-animator
description: Make a narrated 2D animated story video (kids' story, bedtime story, fable, festival story, short animated film) where every frame is drawn in code with Remotion, the narration is a Sarvam voice (a free Mac voice for drafts, ElevenLabs as an option), and the music and sound effects are made in code. No AI image or video generation. Use whenever someone asks to make, animate or create a story video, cartoon, 2D animation, animated short or kids' video from an idea, e.g. "use story-animator to make a 60-second story about a little robot who finds a flower".
---

# Story Animator

You turn a one-line story idea into a finished, narrated 2D animated film (MP4). You write the story,
voice it line by line, put every beat on the spoken words, draw every frame in code (SVG inside
Remotion), add music and sound, and render once. The look is a picture book **lit and shot like a
film**: characters with a lit side, a shade side and a shadow, real depth, close-ups that act, hard cuts.

If the user says "movie", "cinematic", "3D" or "stop-motion", use the **cinematic-film** skill instead.
For an ad, use **story-ads** (it builds on this skill).

**Start from the starter.** `template/src/Film.tsx` is a finished 14-second film in about 90 lines: a
cast character, poses on beats, shots, a lit world on planes, subtitles. Read it before you write
anything, keep its four parts (poses, shots, world, text and sound), and replace the story. Do not
study older films for structure.

## The rules that never change
1. **Every frame is drawn in code.** SVG in React. Never generate or download images or video.
   (Google Fonts are fine.)
2. **The story comes first.** One character, one problem, one turn, one ending, and one small object
   (a "token") that matters at the start and pays off at the end. `references/story.md`.
3. **The voice is the clock.** Lines are voiced one by one, so every line's start and end is known.
   Every time in the film is a line or a beat **by name** (`t.L.miss.s`, `t.B.sulk`, `"see+0.4"`).
   Never type a frame number. `references/pipeline.md`.
4. **Frame 0 is the peak, not black.** Open inside the action, big and close. No fade from black, no
   establishing shot.
5. **Lit and cut, never flat.** One light for the whole scene, every shape drawn with `Cel`, four to
   six planes, 8 to 16 shots a minute of uneven length, real close-ups. `references/cinematography.md`.
6. **Characters act.** Use the cast (`kit/cast.tsx`) and `pose()`: eyes first, then head, body, arms;
   a small move the other way before a big one; one settle. A landed title or caption stays still.
   Something changes at least every 3 s. `references/motion-and-acting.md`.
7. **Look before you render.** Stills are cheap, a render is not. Check a contact sheet at every beat,
   fix what you see, and render the film once. Say what costs money before you spend it. You cannot
   hear the film: report what you measured and ask the user to watch and listen once.

## Step 0: Check the setup (once)
- **Node 18+**, **ffmpeg**, **Python 3**. If one is missing, say how to install it and ask first.
- **A voice.** Sarvam is the default: `SARVAM_API_KEY` in the environment or a `.env` file. With no key,
  draft with the free Mac voice (`--provider say`) and ask for the key before the final voice.
  ElevenLabs is an option (`references/voice-and-sound.md`). Never print a key.
- Music and sound effects are made in code by this skill's scripts: no account needed.

## Step 1: Ask the questions (one message)
Ask only what the request leaves open, each with a default, and say "reply 'go' to use the defaults":
the story idea (or "surprise me"); the length (30 s, 60 s default, 90 s); the shape (16:9 default,
9:16, 4:5); the language and the voice feel (English, warm storyteller); music and effects (yes);
the audience (young kids). Say that the voice is billed by the character and that a free draft comes first.

## Step 2: Write the story and check the script
Follow `references/story.md`: the spine in three sentences, the token, and the last beat first.
Write the narration as `script.json`, one short line per picture, each with a key and the pause after it
(about 2.2 words a second: 30 s is about 60 words). A line a character speaks gets `"who"`.
```bash
python3 <skill>/scripts/script_check.py script.json
```
Fix every P0 it prints and defend or fix each P1. Then show the user the narration and a beat list
(what we see on each line) and wait for an OK, unless they said to just go.

## Step 3: Set up the project
```bash
cp -R <skill>/template ./<story-name> && cd <story-name>
npm install && npm pkg set config.skills="<the folder that holds story-animator>"
```
If another film project is on this computer, link its `node_modules` instead of installing (same
Remotion version). Pick the shape in `src/story.ts`. The world is drawn in the film's own pixels.

## Step 4: Voice it
```bash
python3 <skill>/scripts/voice.py script.json --provider say     # free draft: timing only
python3 <skill>/scripts/voice.py script.json                    # Sarvam, when the script is settled
```
It writes one narration, `src/timeline.json` (each line's start and end) and `src/lips.json` (how open
the mouth is, 30 times a second, measured from the recording). Unchanged lines come from a cache, so
changing a pause or one line costs almost nothing. Voices, languages and ElevenLabs: `references/voice-and-sound.md`.

## Step 5: Write the beats
`beats.json` names every visual event as a line plus an offset in seconds: `"sulk": "miss+0.5"`,
`"see": "down-0.2"`. A change starts 2 to 6 frames before its word; an impact lands on it. Set
`tail_s` (the hold after the last word, at least 1.5) and `voice_start_s`. The picture and the sound
read this one file. In code: `const t = timeline()`, then `t.L.<line>.s/.e`, `t.B.<beat>`,
`t.at("see+0.4")`, `t.span(f, "rain", "see")`. A wrong name stops the build and lists the right ones.

## Step 6: Spec, then one look frame
Write `SPEC.md` (`references/spec.md`): the look, the light, the cast, every shot, as numbers. Then
build the hardest moment (usually the turn) and look at it before animating anything:
```bash
npm run sheet -- turn turn+0.6
```
Judge `out/sheet.jpg` against `references/visual-style.md`: is the character appealing and lit, can you
tell where the light is, is there depth, does anything cover the face or the token. Fix it until an
illustrator would sign it. Show it to the user if they want to approve the look.

## Step 7: Build the film, looking as you go
Write `src/Film.tsx` in the starter's four parts:
1. **Poses.** One object per beat, played with `pose(f, [[t.B.x, POSE, opts], ...])`. Characters from
   `kit/cast.tsx`: `Cat`, `Person`, `Blob`, with `facing`, `look`, `mood`, `mouth={t.talk(f, who)}`,
   `blink={[beats]}`, `feet={walk(...)}`. Draw your own the same way (`Cel` shapes + `Face`), once,
   as one component.
2. **Shots.** `shots([{ at: "miss", frame: "face" }, ...])`: hard cuts, at most one move each
   (`push`, `pan`, `to`). Frame by name from `catBox()` / `personBox()` / `blobBox()`.
3. **The world.** `<World cam light>` then `<Plane depth>` from far to near, `Air` between far planes,
   every shape a `Cel`, a `ContactShadow` or `CastShadow` under whoever stands on the ground.
4. **Text and sound.** `<Subtitles words={t.words} />` outside `FilmFrame`.
After each beat: `npx tsc --noEmit -p .` and `npm run sheet -- <the beat> <the beat>+0.5`. Use `--pairs`
on a cut or a fast move. Before the render, one sheet across the whole film (8 to 12 times) and
`references/qa.md`.

## Step 8: Sound
Add the music plan and the effects to `beats.json` (they use the same time words as the picture), then
```bash
python3 <skill>/scripts/sound.py        # music, effects and voice -> public/audio/mix.wav, mastered to -14 LUFS
```
It sets the music and effects 15 dB under the voice by itself and prints what it measured
(`references/voice-and-sound.md`). An effect lands on its frame, never more than a frame early
(`"peak_at"` puts a sound's loudest moment on a beat). Set `audio: "audio/mix.wav"` in `src/story.ts`,
never the raw narration.

## Step 9: One render, then review
1. `npm run draft` if you want to watch the timing first (a third of the size, for review only).
2. `npm run render` → `out/film.mp4`.
3. `python3 <skill>/scripts/review.py out/film.mp4`: frame 0, dead stretches, loudness, the phone
   sheet and the safe-area sheet. Then film-finish's `slop_check.py`. Look at the sheets.
4. Review as a stranger (`references/qa.md`): write `REVIEW.md` with P0/P1/P2 notes as
   `t=4.2s · where · problem → change`. Fix every P0 with stills first, then render again. Never
   score the film out of 10.
5. Tell the user where the file is, the story in one line, the voice, what it cost, what you
   measured, and ask them to watch and listen once.

## When something goes wrong
- **"No beat ..." or "Unknown time ..."**: the name is misspelled or missing from `beats.json`; the
  message lists the names that exist.
- **A font times out:** fonts load with explicit weights and subsets (`kit/Subtitles.tsx`,
  `kit/ad.tsx`). Add only the weight or subset you need; never call `loadFont()` with no arguments.
- **A still takes many seconds:** something uses an SVG filter (`Light`, a `Plane` with `aperture`,
  `BoilFilter`, a CSS blur). Keep those for one hero shot; everything else is `Cel`.
- **It looks flat:** a shape is a plain `<path>` with no `Cel`, there is no shadow under the
  character, or every plane has the same value. `references/cinematography.md`.
- **It feels static** (`review.py` reports a dead stretch): add a reaction, a look, a cut with a
  reason, a pose change. Not a camera creep on every shot, not a pulsing title.
- **The mouth does not move:** the line needs `"who"` in `script.json` and the same name in `t.talk(f, who)`.
- More: `references/qa.md`.
