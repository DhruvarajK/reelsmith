# Checks, cheapest first

A mistake in the script costs a minute to fix before the voice, an hour after the render. Run the
checks in this order and do not move on with a P0 open. Each gate has a script that can FAIL; a
checklist you tick yourself always passes.

| # | When | Run | It catches | Cost |
|---|---|---|---|---|
| 1 | Script written | `script_check.py script.json --kind story`, then the cold read | a scene-setting opening, lines that describe the picture, told feelings, "then" chains, a moral at the end, no silence | seconds, free |
| 2 | Before paying for a voice | `voice.py script.json --provider say`, stills at each line, watch them against the draft voice | a story that drags, a beat with no picture, a film too long | free |
| 3 | Real voice made | read what `voice.py` printed | pace outside 1.8–2.6 words/s, a line much slower than the rest, the total length | the voice |
| 4 | Before any render | stills at every beat (`npm run sheet -- <beat> <beat>+0.5`), `npx tsc --noEmit -p .` | unreadable shots, a face under text, an off-model character, flat light | seconds a still |
| 5 | Sound | `sound.py` (always, even voice only) | an effect on a missing beat, a master off target | seconds |
| 6 | One draft render | `review.py out/<file>.mp4`, film-finish's `slop_check.py` | dead stretches, metronome cuts, a silent or dark start, loudness | one render |
| 7 | Final render | `review.py` again, then write `REVIEW.md` | what the fixes broke | one render |

## 1. Script (before voicing)
- [ ] `script_check.py` prints no P0, and every P1 is fixed or answered in one sentence.
- [ ] Cold read done: a reader who saw only the script retold it with the turn and its cost.
- [ ] Want, obstacle, stakes and cost each fit one line (`story.md`); beats join with "but / therefore".
- [ ] The token is in the first image and, changed, in the last. The last line is an image.

## 2–3. Voice and timing
- [ ] The draft was watched as stills against the `say` voice before the real voice was paid for.
- [ ] Every time in the film comes from the clock, `timeline()`: a line or a beat named in `beats.json`. No frame number is typed.
- [ ] A visual change starts 2–6 frames before its word; a mouth opens 1–2 frames before its sound (`src/lips.json`).
- [ ] Subtitles are the spoken words (the `text` in `timeline.json`) and never overlap.

## 4. Picture (stills)
- [ ] Frame 0 is a picture, not black; the first sound is within 0.5 s.
- [ ] The main character reads at once in every shot and looks the same in every shot.
- [ ] One light per scene, and it falls on the characters; the token is lit.
- [ ] Uneven shot lengths with real close-ups; every cut has a reason you can say aloud.
- [ ] Something new every 2–4 s (a move, a reveal, a cut, a reaction), and small life in held frames
      (a blink, a breath). No titles that float or pulse, no zoom that creeps on every shot.
- [ ] Nothing cut off at the edges; on 9:16 nothing to read below 65% of the height.

## 5. Sound (`sound.py` prints these)
- [ ] `master -14.0 LUFS`, `true peak` at or under -1 dBTP, `linear` gain.
- [ ] `background sits 15 dB under the voice` (the script solves it; a WARNING line means it could not).
- [ ] The film plays `audio/mix.wav`, never the raw narration (the voice would be early and unmastered).
- [ ] No effect lands on a key word; a hit lands on its frame, never more than one frame early.

## 6–7. Review (`review.py`, then your eyes)
- [ ] No P0 in `review/<name>/measured.md`; each P1 fixed or answered.
- [ ] Every `phone_<n>.jpg` page looked at: every line meant to be read is readable at that size.
- [ ] `safe_<n>.jpg` (9:16): no word, face or token in red; no text in amber.
- [ ] Each key frame described in one sentence as a stranger would; anything you would have to explain is a P0.
- [ ] With the words covered, the key frames still tell the story in order.
- [ ] Every default from `references/spec.md` → BANNED that the film used is named and fixed.

## REVIEW.md (at the project root)
1. **Measured**: a table copied from `measured.md` (length, frame 0, dead stretches, cuts, loudness, peak).
2. **Notes**: `t=4.2s · where · problem → exact change`, ranked **P0** (breaks the read: unreadable,
   wrong, broken, a generic default in the hero shot), **P1** (weakens it: a dead stretch, a soft
   payoff, a jump at a cut), **P2** (polish). Fix every P0 before delivery. Never a score out of 10.
3. **Creative calls** you made, and what you did not build.
4. **Measured / looked at / not checked**: say which is which. The sound was measured, not heard.
5. **The weakest shot** and what you would change with more time.

## Delivery
- [ ] `ffprobe`: video + audio, the right size and length.
- [ ] Tell the user: the file, the story in one line, the voice, what it cost, what was measured, the
      weakest shot, and ask them to watch and listen once.

## Common fixes
| Problem | Fix |
|---|---|
| `review.py` reports a dead stretch | A reaction, a take, a cut with a reason, or an action in the background. Not a camera creep |
| Cuts land like a metronome | Let the story set the length: short shots as trouble grows, one long hold at the turn |
| A character looks different in close-ups | One component with props; scale the whole group, never redraw it |
| The camera feels jumpy | One move per shot, eased; change angle or size clearly at a cut |
| The colours feel muddy | Fewer colours per scene; one warm light; darken and cool the far layers |
| The voice is early or too quiet in the render | The film points at the raw narration; run `sound.py` and set `audio: "audio/mix.wav"` |
| `sound.py` stops: unknown time | A beat or line name in `beats.json` is misspelled; the message lists the names that exist |
| The voice reads "[softly]" aloud | Sarvam and `say` read brackets: write plain text. Tags are for ElevenLabs only |
| A render fails once with a font error | Run it again; Google Fonts load on first use |
