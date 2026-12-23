# Checks, cheapest first

A weak hook costs a minute to fix in the script and a day after the render. Run the gates in this
order and do not pass one with a P0 open. Each gate has a script that can FAIL or a reader who has
not seen your notes; a checklist you tick yourself always passes.

| # | When | Run | It catches | Cost |
|---|---|---|---|---|
| 1 | Script written | `script_check.py script.json --brand "<name>" --title "A=..."`, then the cold read | a slow or scene-setting first line, a title that repeats the voice, lines that describe the picture, AI tells, claims without proof, an ad too long | seconds, free |
| 2 | Before paying for a voice | `voice.py script.json --provider say`, then `script_check.py` again (real times) | the first payoff after 3.5 s, too little silence, the length | free |
| 3 | Hooks built | stills of frame 0 for every variant, `./render_hooks.sh --draft`, `review.py` on each `out/hook_<V>.mp4`, the cold read | an empty or dark frame 0, one long shot, no sound on frame 0 | seconds |
| 4 | **Hooks reel approved** | send `out/hooks_reel.mp4` to the person who signs off | a calm or explanatory opening, before the body exists | their minute |
| 5 | Real voice, body built | stills at every beat, `npx tsc --noEmit -p .`, `ad_audio.py` | unreadable shots, a face under a caption, a mix off target | the voice |
| 6 | One draft render per variant | `review.py out/ad_<V>.mp4 --kind ad` | dead stretches, metronome cuts, safe-area collisions, loudness | one render |
| 7 | Final render | `review.py` again, then `REVIEW.md` | what the fixes broke | one render |

## 1–2. Script
- [ ] `script_check.py` prints no P0; every P1 is fixed or answered in one sentence.
- [ ] One segment, one motivation, one awareness-level guess, stated.
- [ ] The spine fits three sentences; remove the product and the story breaks.
- [ ] Cold read: a reader who saw only the script names what is sold, what it does and where they got bored.
- [ ] Every claim is true and has a source; `[NEED: ...]` flags are resolved with the user.
- [ ] Demo or fictional products and dramatized customers are labelled.

## 3–4. Hook (every variant)
- [ ] Frame 0 is the peak, not the setup: the subject fills 40% or more, lit, mid-action.
- [ ] `review.py`: frame 0 detail 2 or more and brightness 50 or more; sound in the first 0.3 s.
- [ ] More than 2 shots in the first 5 s; the first shot 2.5 s or shorter; the `hit` beat by 3.5 s.
- [ ] Picture, voice and title say three different things; the title is on screen 0.5 s + 0.3 s a word.
- [ ] The brand's colour, product or mascot is in the scene before 5 s. No logo card.
- [ ] Every hook flows into the same first body line.
- [ ] The reviewer approved the hooks reel. Their words are in `REVIEW.md`.

## 5. Body, product and brand
- [ ] The escalation reads without sound: each beat is a new picture.
- [ ] The product is shown doing its job, in brand colours, on screen 3 s or more, in more than one scene.
- [ ] The name is said at the turn and readable on the product or the end card.
- [ ] End card: one CTA, spoken and shown, a 3–7 word tagline, held 2.5 s or more.
- [ ] Characters look the same in every shot; every mood change plays as a take.
- [ ] No outside images except the brand's own assets.

## 5. Sound (`ad_audio.py` prints these, per variant)
- [ ] `master -14.0 LUFS`, `true peak` at or under -1 dBTP.
- [ ] `background sits 13 dB under the voice`; a `WARNING` line means a target was missed.
- [ ] The music stops for the punchline (`stop`), and a hit lands on its beat (`music.hits`).
- [ ] No effect sits on a key word. Hits are on the frame, never more than one frame early.

## 6–7. Measured review (`review.py`, every variant)
- [ ] No P0 in `review/ad_<V>/measured.md`; each P1 fixed or answered.
- [ ] No dead stretch over 1.5 s before the end card.
- [ ] Cut rhythm: not more than 60% of the shots at one length.
- [ ] Every `safe_<n>.jpg` page: no word, face or product in red (above y 288, below y 1248, right of
      x 960 below y 840); no text in amber (the side margins: x under 90 or over 990).
- [ ] Every `phone_<n>.jpg` page: each caption and the product name readable at that size.
- [ ] Watch the key frames with the words covered: the story still reads in order.

## REVIEW.md (at the project root)
1. **Measured**: one row per variant from `measured.md` (frame 0, shots in the first 5 s, first
   payoff, dead stretches, loudness, true peak).
2. **Notes**: `t=4.2s · where · problem → exact change`, ranked **P0** (breaks the read or the hook),
   **P1** (weakens it: a dead stretch, a soft payoff, a jump at a cut), **P2** (polish). Describe each
   key frame as a stranger would; anything you would have to explain is a P0. Never a score out of 10.
3. **Defaults used**: every item from story-animator's `references/spec.md` → BANNED that the ad
   used, and its fix.
4. **Approval**: who saw the hooks reel, what they said, what changed.
5. **Measured / looked at / not checked**: say which is which. The sound was measured, not heard.
6. **The weakest shot**, and what you would change with more time.

## Delivery
- [ ] `ffprobe`: video + audio, the right size, 30 fps, the expected length, for every variant.
- [ ] The user gets: the files, the one-line story, what each hook tests and which number decides it,
      post copy within limits, the costs, what was measured, and a request to watch once with sound
      and once muted.

## Common fixes
| Problem | Fix |
|---|---|
| The first payoff lands late | Shorten the first line or its pause; start later in the action |
| One shot in the first 5 s | Cut to the reaction, a closer angle, the thing about to fall. A slow push is not a cut |
| `review.py` reports a dead stretch | A reaction, a take, a cut with a reason. Not a camera creep |
| Cuts land like a metronome | Short shots through the escalation, one long hold at the turn |
| A caption covers a face | Push the camera's centre down (a larger `cy`) so the subject sits higher |
| `ad_audio.py` stops: no timeline | Voice the script first (`voice.py`); use `--provider say` for drafts |
| The title repeats the voice | Give the title what neither the picture nor the voice can show |
| A beat only one hook has breaks another variant | A beat a variant lacks is `Infinity` there: guard it with `t.has("<beat>")` |
| A mouth does not move | The line needs `"who"` in `script.json`, the same name as in `t.talk(f, who)` |
