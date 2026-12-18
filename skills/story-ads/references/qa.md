# Checks before you call an ad done

## Strategy and story
- [ ] One segment, one motivation, stated. The awareness-level guess is stated.
- [ ] The spine fits in three sentences; the product is the turn (remove it and the story breaks).
- [ ] The rule-of-three escalation reads without sound (each beat is a new picture).
- [ ] The ending is a callback or warm beat, then the end card.

## Hook (check every variant)
- [ ] Frame 0 as a muted still: mid-action (the peak, not the setup), the subject over 40% of the frame,
      lit, the title fully readable. Scores 12+ of 14 on the scorecard in `hooks.md`.
- [ ] Motion and a sound on frame 0; the voice starts at 0.1 s; the first payoff lands within 3 s.
- [ ] The hooks reel (`render_hooks.sh`) was approved before the body was polished.
- [ ] Visual / spoken / title are three different things (no duplication).
- [ ] Each hook flows into the same first body line (the on-ramp rule).
- [ ] The hook title is inside the safe band and readable in under a second (≤ 7 words).

## Retention
- [ ] Something visibly changes at least every 1.5 s (check a still every 1.5 s through the body).
- [ ] A new beat every 3–5 s; no shot held longer than ~4 s without movement.
- [ ] The comic pauses are in `script.json`, and the reaction holds long enough to read.

## Product and brand
- [ ] The product is shown doing its job, legible, in brand colours, on screen ≥ 3 s, never cut by an
      edge or the platform's buttons.
- [ ] The product name is said at the turn and shown on the product or the end card.
- [ ] The end card: one CTA, a 3–7 word tagline, held ≥ 2.5 s, everything inside the safe band.
- [ ] No outside images except the brand's own assets from the user.

## Measured review (`review.py`, every variant)
- [ ] `python3 <skills>/story-animator/scripts/review.py out/ad_<V>.mp4` ran with no P0 left.
- [ ] Frame 0: detail ≥ 2 and brightness ≥ 50; sound in the first 0.3 s; first sound at ≈ 0.0–0.1 s.
- [ ] No dead stretch over 3 s before the end card.
- [ ] Hook title on screen ≥ 0.5 s + 0.3 s per word.
- [ ] `safe.jpg`: no word, face or product in the red zones (y < 288, y > 1248, x > 888, x > 780 below y 840).
- [ ] `phone.jpg`: every caption and the product name readable at 360 px.
- [ ] Loudness about −14 LUFS, true peak ≤ −1 dBFS; a clear drop (6 dB or more) before the loudest hit.

## REVIEW.md (write it at the project root)
Look at the key frames as a stranger seeing the ad once, on a phone:
1. Describe each key frame in one sentence, naming every object. Anything you'd have to explain is a P0.
2. Cover the words: do the frames alone still tell the story in order?
3. Name every default from story-animator's `references/spec.md` → BANNED that the ad used; fix them first.
4. Write each problem as `t=4.2s · where · problem → exact change`, ranked **P0** (breaks the read or
   the hook), **P1** (weakens it: a dead stretch, a soft payoff, a jump at a cut), **P2** (polish).
   Fix every P0; never score the ad out of 10.
5. End with: the creative calls made, what was measured vs only looked at (the sound is measured, not
   heard), the weakest shot, and what you'd change with more time.

## Words and claims
- [ ] Every claim is true and has a source; no invented numbers, reviews, customers, deadlines.
- [ ] `[NEED: ...]` flags are resolved or removed with the user.
- [ ] No AI tells (`persuasion-and-copy.md`); the CTA follows verb + what you get + qualifier.
- [ ] Captions match the spoken words; names spelled right.
- [ ] Demo/fictional products or dramatized customers are labelled.

## Picture
- [ ] `npx tsc --noEmit -p .` passes.
- [ ] Characters look the same in every shot; faces never covered by captions or titles.
- [ ] Hook title and captions never overlap each other, a face or the product.
- [ ] Every mood change plays as a take; no two limbs or eyes move in unison.
- [ ] Stills checked at every beat of every variant.

## Sound
- [ ] `ad_audio.py` ran; background 12–15 dB under the voice (never closer than 10); final ≈ −14 LUFS.
- [ ] No effect sits on a key word; the punchline pauses are silent or nearly (`stop` mood).

## Delivery
- [ ] `ffprobe`: video + audio, the right size, 30 fps, the expected length, for every variant.
- [ ] The user gets: the files, the one-line story, what each hook tests and which metric decides it,
      post copy within limits, the costs, what you measured, and a request to watch once with sound
      and once muted.
