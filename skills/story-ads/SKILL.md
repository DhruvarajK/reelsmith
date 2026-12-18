---
name: story-ads
description: Make short animated story ADS that promote a product: a funny, hooked 20–45 second cartoon where a relatable character has a very specific problem, the product is the turn of the story, and the ending pays off the hook, with an end card and one call to action. Every frame is drawn in code (Remotion, built on the story-animator skill), narrated with Sarvam, ElevenLabs or a free Mac voice, with code-made music and comic sound effects, word-highlighted captions, and 2–3 hook variants to A/B test. Use whenever someone wants a promo video, product ad, Reel/Short/TikTok ad, story-based marketing video, brand mascot video or launch video for their app, service or product, e.g. "make a funny 30-second ad for my invoicing app" or "turn our product into a story video people watch to the end".
---

# Story Ads

You make a 20–45 s animated ad that people watch to the end because it is a story, and remember
because the product caused the happy ending. You write the strategy and the script, voice it, draw
every frame in code, add music and comic sound, render 2–3 hook variants, and hand over the videos,
the post copy and a test plan.

The drawing, timing and sound engine is the **story-animator** skill (it must be installed next to
this one). The marketing craft (briefs, hooks, persuasion, copy rules, platform specs, testing) is
adapted from Corey Haines' MIT-licensed [marketingskills](https://github.com/coreyhaines31/marketingskills);
see `NOTICE.md`. A complete worked ad with three hooks is in `examples/brekko/`.

## The rules that never change
1. **The customer is the hero; the product is the turn.** The story is about a person (or pet, or
   mascot standing in for them) with a specific, visible problem. The product enters as the thing that
   changes the story and is *shown doing its job*. Never a feature list, never a pitch in the middle.
2. **Stop the scroll on frame 0.** Open at the peak of the story (mid-crash, mid-pounce), big and
   close, with motion and a sound on the first frame and a payoff within 3 seconds, in three parts that
   don't repeat each other: what we SEE, what we HEAR (the first words, ≤ 7, start at 0.1 s) and what
   we READ (a title readable on frame 0). Never open on setup or calm. Rules and scoring in
   `references/hooks.md`.
3. **Every claim is true.** No invented numbers, customers, testimonials, reviews, offers, deadlines or
   scarcity. Fictional characters are fine; fake proof is not. A gap in the proof becomes
   `[NEED: proof]` and a question to the user, never a made-up fact.
4. **Funny, and kind.** The problem is the butt of the joke, never the customer. Ask for the brand's
   no-joke zones (money, health, grief, billing errors...) and respect them.
5. **Something changes on screen at least every 1.5 s**, and there is a new story beat every 3–5 s.
6. **It works with the sound off.** The hook title and the captions carry the story; the brand name and
   the CTA are in the picture.
7. **One call to action**, on an end card held for at least 2.5 s.
8. **Lit and shot, not flat.** Light on the characters and the product, depth, close-ups
   (story-animator's `references/cinematography.md`, `kit/cinema.tsx`). For a 3D or movie-like ad keep this
   skill's strategy, script and hooks (Steps 1–3, 6b) and build the picture with **cinematic-film**.
9. **Drawn in code.** The only outside images allowed are the brand's own assets that the user gives
   you (their logo SVG, their app screenshots). Never generate or download images or footage.
10. **Be honest about cost and limits.** Say what costs money before you spend it. You can't hear or
   watch the result: report what you measured and ask the user to watch once with sound and once muted.

## Step 0: Check the setup
- `<skills>/story-animator/template` and `<skills>/story-animator/scripts` exist (this skill reuses them).
  If not, ask the user to install story-animator too.
- Node 18+, ffmpeg, Python 3 (same as story-animator's Step 0).
- A voice: **Sarvam** (`SARVAM_API_KEY`, Bulbul v4 Flash, Indian English and 10 Indian languages),
  **ElevenLabs** (`ELEVENLABS_API_KEY` or its connector), or **macOS `say`** (free, fine for drafts).
  Check `docs.sarvam.ai` for the newest Bulbul model and voices before a new ad. Never print a key or
  write it into the project; read it from the environment.

## Step 1: The brief
Read `.agents/product-marketing.md` (or `.claude/product-marketing.md`) first if it exists: it is the
shared product context the marketingskills skills use. Ask only for what is missing. Otherwise ask the
questions in `references/brief.md` in ONE message, each with a default, and say "reply 'go' to use the
defaults". The essentials: the product in one line, the one person it is for, their #1 pain **in their
own words**, the proof you may show, the offer and CTA, the platform and shape, the brand (colours,
logo, voice, words to avoid, no-joke zones), and the narration language. Save the answers to
`.agents/product-marketing.md` so the next ad (and other marketing skills) can reuse them.

## Step 2: Pick the bet (strategy)
Follow `references/ad-story.md`:
1. Make an **awareness-level** guess for the audience (unaware → product-aware) and say it out loud.
2. Choose ONE segment × ONE motivation (a verbatim pain). Narrow beats broad.
3. Pitch **three concepts** in a short table: logline, structure (from the eight in `ad-story.md`), the
   comic engine (`references/comedy.md`), and why it fits this audience. Recommend one. Skip the
   pitch only if the user said "just go".

## Step 3: Write the ad
Produce all of this in one message and wait for an OK (unless told to just go):
1. **Spine** in three sentences, and the **token**: one visible object that links the first and last
   shot (a clock, a cup, a phone, a sign).
2. **Beat sheet** on the Story-Ad Spine (`ad-story.md`): hook → on-ramp → escalation (rule of three) →
   turn (the product) → payoff → callback/twist → end card. With a **retention map**: what visibly
   changes every 1–2 s.
3. **Narration**, one short line per picture, about 2.4 words per second (30 s ≈ 65–75 words including
   the end card line). Lines get keys (`mon`, `then`, `cta`).
4. **The hook lab** (`references/hooks.md`): write 8–10 hooks, score them against the scroll-stop
   rules, and keep the best 2–3 *different* opening moves, each with the three columns (visual /
   spoken / title), each flowing into the SAME first body line (the on-ramp rule). Frame 0 shows the
   peak of the story, big and close; the first payoff lands within 3 seconds. One variable per test:
   only the hook changes.
5. **Copy checks** (`references/persuasion-and-copy.md`): the AI-tells list, the claims check with
   `[NEED: ...]` flags, the CTA formula (verb + what they get + qualifier).
6. **End card:** wordmark or logo, a tagline of 3–7 words, one CTA button, a small note line (offer
   terms, "fictional", or a dramatization label where needed).
7. **Post copy** for each platform within its limits (`references/platforms.md`).

## Step 4: Set up the project
```bash
cp -R <skills>/story-animator/template ./<ad-name>
cp -R <skills>/story-ads/template/. ./<ad-name>/
cd <ad-name> && rm -f src/Film.tsx && npm install
```
The overlay adds `src/timeline.ts` (the clock; don't edit), `src/Root.tsx` (one composition per
variant: `Ad-A`, `Ad-B`...), a starter `src/Ad.tsx` and `src/story.ts`, `script.json`, `beats.json`,
`render_all.sh` and a `tsconfig.json` that allows JSON imports. The ad parts live in
`src/kit/ad.tsx` (from story-animator's template). Pick the shape in `story.ts` (default 9:16).

## Step 5: Voice it
Write `script.json` (format in `references/production.md`; hook lines carry `"variant": "A"`), tell the
user the cost, then:
```bash
python3 <skills>/story-animator/scripts/voice.py script.json
```
It voices each line once, builds one narration per variant, and writes `src/timeline.json` with every
line's start and end. Unchanged lines come from a cache, so re-timing pauses or fixing one line costs
almost nothing. For a free draft (an animatic) use `"provider": "say"`.

## Step 6: Spec, beats, camera, and the look frame
0. Write `SPEC.md` (story-animator's `references/spec.md`; a filled-in one is in
   `examples/brekko/SPEC.md`): every adjective as a number, every shot with its framing and its one
   hero move, and the BANNED list (a dark or calm opening, a small subject, "POV:" titles, faces under
   text, moods that snap...).
1. Write `beats.json`: one named beat per visual event, as a line plus an offset (`"crash": "tue.e+0.5"`),
   per variant where needed (`{"A": "hookA+0.1"}`). The picture AND the sound read this file, so they
   can't drift apart, and each hook variant re-times itself.
2. In `story.ts`: `BRAND`, `HOOK_TITLES` (the sound-off hooks, `*accent*` words), and `camKeys(t)`
   (shots as `[cx, cy, zoom]`, hard cuts as two keys one frame apart). Frame every shot so faces and the
   product sit in y 450–1050: the hook title owns the top of the safe area, the captions its bottom.
3. Draw the **product reveal** frame first: the product legible, in brand colours, inside the safe band
   (`safeArea()`), the character's reaction visible. Check it against story-animator's
   `references/visual-style.md` and fix it before animating everything.

## Step 6b: Build the hooks first, get them approved
Animate only the hooks (up to the first body line), render `./render_hooks.sh` (a ~20 s reel of
the openings plus `out/hook_<V>.mp4`), check frame 0 of each as a still against the scroll-stop
scorecard, and send the reel for an OK before building the body. If the user's team says a hook is
weak, go back to the hook lab, not to the body.

## Step 7: Build the whole ad
Write `src/Ad.tsx` beat by beat. From `kit/ad.tsx`: `HookTitle`, `AdCaptions` (word-highlighted),
`EndCard`, `PhoneFrame`, `Impact`, `SpeedLines`, `SweatDrop`, `Exclaim`, `Bubble`, `Zzz`, `shake()`,
`frameTransform()`, `safeArea()`. From story-animator's kit: `camera()`, `ramp/eio/eback`, `Face`,
`Glow`, and the acting helpers in `kit/acting.tsx`: `take()` on every mood change and reaction,
`keyed()` mood states, `lag()` so parts follow the lead, `spring()` for anything with mass (rules in
story-animator's `references/motion-and-acting.md`). Use `t.B.<beat>` and `t.L.<line>` for every
time; never type a frame number. Comedy timing (holds, takes, the beat before the punchline) is in
`references/comedy.md`.
- Typecheck often: `npx tsc --noEmit -p .`
- Check each variant with stills at every beat:
  `npx remotion still src/index.ts Ad-A out/check.png --frame=<n>` and LOOK at them.

## Step 8: Sound
Add the music plan and the effects to `beats.json` (moods: warm, playful, mischief, curious, tense, sad,
magic, triumph, lullaby, sting, stop; effects: `python3 <skills>/story-animator/scripts/sfx.py --list`). Then:
```bash
python3 <skills>/story-ads/scripts/ad_audio.py
```
It writes `public/audio/mix_<V>.wav` per variant and prints how far the background sits under the voice.
Aim for **12–15 dB** for ads (the comic effects are part of the joke), never closer than 10. An effect
goes just before or after a key word, never on it. Free: no credits, no licences.

## Step 9: Render and deliver
1. `./render_all.sh` → `out/ad_A.mp4`, `out/ad_B.mp4`... plus a cover frame for each.
2. **Review with measurements:** `python3 <skills>/story-animator/scripts/review.py out/ad_<V>.mp4` for
   each variant. It measures frame 0 (brightness, detail), dead stretches, sound on frame 0, loudness,
   the drop before the loudest hit and whether the hook title is on long enough, and writes
   `review/ad_<V>/` with `phone.jpg` and `safe.jpg` (key frames with the TikTok/Reels/Shorts UI shaded
   red). Look at both; nothing that must be read, no face and no product may sit in red.
3. Run film-finish's `slop_check.py` on each variant, then review as a stranger and write `REVIEW.md` with P0/P1/P2 notes (`references/qa.md`); fix every P0,
   render again and re-run `review.py`. Then go through the rest of `references/qa.md` (hook,
   retention, product, captions, claims).
4. Tell the user: where the files are, the story in one line, what each hook tests and which metric
   decides it, the post copy, the costs, what `review.py` measured, the weakest shot from `REVIEW.md`,
   and ask them to watch each once with sound and once muted. Offer other shapes (4:5, 1:1, 16:9): re-frame the camera for each shape and check
   the safe areas again. Never just crop.

## When results come back
Read the funnel (`references/hooks.md`): weak 3-second views → change the hook's visual; weak hold to
15 s → change the on-ramp (seconds 3–15); weak clicks → sharpen the offer or CTA; weak conversion → the
landing page doesn't continue the ad. Change one thing per round and keep a short log of what was learned.

## References
- `references/brief.md`: the brief questions and the product-marketing file.
- `references/ad-story.md`: the Story-Ad Spine, eight story structures, timing for 15/30/45/60 s, awareness levels.
- `references/hooks.md`: three-part hooks, opening moves for cartoons, the hook matrix, the on-ramp rule, testing.
- `references/comedy.md`: the comic engines and how to draw and time them.
- `references/persuasion-and-copy.md`: persuasion levers as scenes, copy rules, AI tells, claims and offers.
- `references/platforms.md`: shapes, safe areas, lengths, captions, post-copy limits, disclosure.
- `references/production.md`: the project files, `script.json`, `beats.json`, voices, music, effects, variants.
- `references/qa.md`: the checklist before delivery, and how to write `REVIEW.md`.
- story-animator's `references/spec.md` (the spec and the BANNED defaults) and
  `references/motion-and-acting.md` (eases, holds, cuts, takes, offset parts).
