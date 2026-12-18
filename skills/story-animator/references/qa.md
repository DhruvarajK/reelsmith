# Checks before you call it done

## Story
- [ ] The spine fits in three sentences, with a clear turn.
- [ ] The token appears at the start and pays off at the end.
- [ ] Every narration line has a picture.

## Timing
- [ ] Every frame number lives in `story.ts` (`CUES`, `SUBS`, `CAM`); none are typed into Film.tsx.
- [ ] Each visual beat starts 2–6 frames before its word.
- [ ] Subtitles match the spoken words exactly and never overlap.
- [ ] `durationFrames` = last word + about 2.5 s.

## Picture (contact sheet at every beat: `scripts/contact_sheet.sh`)
- [ ] The first frame is not black for more than about 0.3 s; the voice starts within about 0.5 s.
- [ ] The main character reads instantly in every shot and looks the same in every shot.
- [ ] One light source per scene; it falls on the characters (lit side, shadow side, cast shadow); the token is lit.
- [ ] 8–16 shots a minute, uneven lengths, at least three close-ups, something out of focus in every shot.
- [ ] `slop_check.py` (film-finish) ran; every flag fixed or defended.
- [ ] No dead air: something moves every second (blink, breathing, particles, camera creep).
- [ ] Nothing is cut off at the edges in the chosen shape (9:16 crops the sides of the 16:9 world).
- [ ] Subtitles are readable on every background and clear of the platform's buttons on 9:16.
- [ ] `npx tsc --noEmit -p .` passes.

## Sound
- [ ] The chosen narration take says every word, with no tags read aloud.
- [ ] `mix.py` was run (even for voice only) and `STORY.audio` points at `audio/mix.wav`, not the raw narration.
- [ ] `mix.py` reports the background 12–18 dB under the voice and the final at about −14 LUFS.
- [ ] No effect lands on a key word.

## Review (after the render: measure, then look as a stranger)
- [ ] `python3 <skill>/scripts/review.py out/<file>.mp4` ran; no P0 in `review/<name>/measured.md`.
- [ ] `phone.jpg` checked: every line meant to be read is readable at 360 px wide.
- [ ] `safe.jpg` checked (9:16): no word, face or product in the red zones.
- [ ] Each key frame described in one sentence as a stranger would; nothing needs explaining.
- [ ] With the words covered, the key frames still tell the story in order.
- [ ] Every default from `references/spec.md` → BANNED that the film used is named and fixed.
- [ ] `REVIEW.md` written at the project root:
  - notes as `t=… · where · problem → change`, ranked **P0** (breaks the read: unreadable, wrong,
    broken, a generic default in the hero shot), **P1** (weakens it: a dead stretch, a soft payoff,
    a jump at a cut), **P2** (polish); every P0 fixed;
  - the creative calls you made and what you didn't build;
  - what was measured, what was only looked at, and what nobody checked (the sound was measured, not heard);
  - the weakest shot and what you'd change with more time.

## Delivery
- [ ] `out/film.mp4` has video + audio, the right size and the expected length (`ffprobe`).
- [ ] Tell the user: the file path, the story line, the voice, the credits spent, what you measured,
      and ask them to watch and listen once.

## Common fixes
| Problem | Fix |
|---|---|
| A character looks different in close-ups | Draw it as one component with props; scale the whole group, never redraw it |
| The film feels static | Idle motion on every character, particles, a slow camera creep in long beats |
| The camera feels jumpy | One move per beat, eased; add a hold keyframe between big moves |
| The colours feel muddy | Fewer colours per scene; one warm light; darken and cool the far layers |
| Render is slow | Fewer particles; avoid huge blur filters; cache static shapes outside the frame loop |
| A render fails once with a font error | Run it again; Google Fonts load on first use |
| The voice reads "[softly]" aloud | Use the other take, or remove that tag and regenerate |
| The voice is 0.5 s ahead of the subtitles | `STORY.audio` points at the raw narration; run `mix.py` and use `audio/mix.wav` |
| npm warns about esbuild's postinstall script | Harmless; rendering works without it |
