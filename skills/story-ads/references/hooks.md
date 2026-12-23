# Hooks

The first three seconds decide whether the rest of the ad exists. In a cartoon you have an unfair
advantage: you can show anything, instantly, with no shoot. Use it.

## A hook is three parts, not a line
| Part | What it is | Job |
|---|---|---|
| **Visual action** (0–1 s) | Something happening: a paw on a face, a clock snapping to 5:00, a cup at the edge | Stop the thumb |
| **Spoken line** | The narrator's first words, 7 or fewer | Open a question |
| **Hook title** | Big text at the top (`HookTitle`), 5 words or fewer | Carry the hook with the sound off |

**No duplication:** the three parts say three different things. If the voice says "Miso. Don't you
dare.", the title says "She's staring at *you.*" and the picture shows a paw on the clock. A title
that repeats the voice wastes a slot. `script_check.py --title` flags a shared word.

The captions (`AdCaptions`) are the transcript for sound-off viewers. They are not the hook title,
and they sit lower so the two never collide.

## The reviewer's rule
Calm and explanatory openings get rejected. Brekko's first hooks failed this way: a small clock on a
dark wall, the voice starting at 0.5 s with "Every morning at five...", and the first laugh at 3–8 s.
Every rule below fixes one of those.

1. **Open at the peak, not the setup.** Frame 0 is the most charged moment of the story: mid-crash,
   mid-pounce, the cat already on her face. Explain afterwards ("It wasn't always this bad.").
2. **Big and close.** The subject fills at least 40% of the frame (camera zoom 2–2.5). No wide
   establishing shot in the first 3 seconds.
3. **A face, ideally looking at the viewer.** A character staring at *you* while doing something it
   shouldn't holds a thumb.
4. **Tension the eye can see.** A thing at the edge, a countdown, a crouch before a pounce. Suspense
   openings hold longer (+16% watch time, TikTok/Lumen 2021); surprise lifts view-through (1.7x).
5. **Pay it off by 3 seconds**, then open the next loop with a bridge line. The proposition must be
   clear by 3 s and the hook complete inside 6 s (TikTok Creative Codes).
6. **Cut.** More than two shots in the first 5 s (Google ABCD): the action, the reaction, the result.
   One held shot with a slow push is one shot.
7. **Sound on frame 0**: a hit or a tick, with something already moving. The voice starts at 0.1 s
   (`voice_start_s` in `beats.json`), never after a silent lead-in.
8. **The first words come from inside the moment.** "Miso. Don't you dare." beats "Every morning at
   five, Priya's alarm goes off."
9. **Light the subject.** A dark, flat first frame looks like nothing in the feed.
10. **The brand is in the scene, not on a card.** Its colour, product or mascot is visible in the first
    5 s; a bare logo is swiped in about 2 s (System1/TikTok 2025).
11. **Never calm.** A sunrise, a sleeping room, a happy result at rest all read as "nothing is
    happening". A proof-first hook still needs action in frame 0.

## Checks that can fail
Do not score your own hook. Each check below is measured by a script or answered by someone who has
not seen your notes. A hook that fails one is rewritten, not defended.

| Check | Passes when | Who measures | When |
|---|---|---|---|
| First spoken line | 7 words or fewer, not a scene-setter | `script_check.py` | before voicing |
| Hook title | 5 words or fewer, no word shared with the voice, not a stock opener | `script_check.py --title "A=..."` | before voicing |
| First payoff | the beat named `hit` in `beats.json` (the crash, the laugh, the reveal) lands by 3.5 s | `script_check.py`, `review.py` | after the draft voice |
| Frame 0 | not empty, not dark | `review.py` (detail, brightness) | hooks reel |
| Sound on frame 0 | the first 0.3 s is not silent | `review.py` | hooks reel |
| Cuts | more than 2 shots in the first 5 s; the first shot 2.5 s or shorter | `review.py --kind ad` | hooks reel |
| Title on screen | 0.5 s + 0.3 s per word, at least | `review.py` | hooks reel |
| Muted read | shown `frame0.png` alone, a fresh reader says what is happening and what will happen next | cold read | hooks reel |
| Subject size and eyeline | the subject fills 40% or more; you can say where it looks | you, on `frame0.png` | hooks reel |

The cold read: give a fresh reader (a subagent with no other context, or a person) ONLY the three
`frame0.png` files and the three first lines. Ask: "Which one would you stop for, and what do you
expect to happen?" If the answer for a hook is "nothing yet" or "I don't know", it is a setup: rewrite.

## The hook lab (before building the body)
1. Write **8–10 hooks** across different opening moves (below), each as visual / spoken / title, all
   leading into the same first body line.
2. Run `script_check.py` on them. Keep the best **three different moves**, never three wordings of one.
3. Build only the hooks and render `./render_hooks.sh`: `out/hook_<V>.mp4` for each and a reel of all
   of them (about 20 s). Run `review.py` on each hook clip and do the cold read.
4. **Get the reviewer's OK on that reel before touching the body.** It is the cheapest moment to
   change course, and the hooks decide whether anyone sees the rest.

## Opening moves (rotate them)
| Move | Cartoon version | Watch out |
|---|---|---|
| **Flash-forward** | Frame 0 is the worst moment; freeze, "It wasn't always this bad." | The most reliable cold open |
| **Suspense stare** | Eyes to camera, a paw on the thing at the edge | Pay off by 3 s |
| **Countdown** | A huge clock: 4:59:57 → 5:00:00 over a crouched cat | The count must end in an action |
| **Curiosity gap** | "Why is Dad hiding in the fridge?": show it, explain later | Must be answered in the ad |
| **Proof-first** | Open on the result mid-action, then rewind | The result must be honest |
| **Contrast** | Split screen: two neighbours, two mornings | Compare things the viewer really weighs |
| **Fake-out** | A nature-film voice about an office printer | Turn within 4 s or it is bait |
| **Bold, specific claim** | "This feeder ended 700 days of 5 a.m. wake-ups" | Needs proof (`[NEED: proof]`) |
| **Question in their words** | "Does your cat think you're the breakfast button?" | Their phrasing, from reviews |
| **Confession** | "I was the person who answered client emails at 2 a.m." | Needs lived-in detail |

Avoid hook slop: a generic "POV:", "Stop scrolling", "Here's what nobody tells you", "Wait for it".

## The hook matrix
Work top-down: **segment → motivation (their words) → move → hook**. Ten hooks for ten cells beat
thirty rewordings of one.

| # | Motivation (verbatim) | Move | Visual action | Spoken line → bridge | Title |
|---|---|---|---|---|---|
| A | "She sits on my face at 5 a.m." | Flash-forward | Frame 0: the cat on her face, arms flailing, "MMF!"; freeze + record scratch at 2 s | "This is Priya's alarm clock." → "It wasn't always this bad." | Snooze button: *not found* |
| B | "She knocks things off the nightstand" | Suspense stare | Extreme close-up: cat staring into the lens, paw on the clock; nudge, nudge, CRASH at 2.4 s | "Miso. Don't you dare." → "She has a new trick every morning." | She's staring at *you.* |
| C | "She knows exactly when it's five" | Countdown | A huge clock ticks to 5:00:00 over the crouched cat; she launches at 2.6 s | "Priya has three seconds of sleep left." → "Every single morning." | Cats can *tell time.* |

## The on-ramp rule
Seconds 3–15 extend the hook's premise. Every variant flows into the SAME first body line, or the
test is unfair. Read each hook aloud followed by that line; if one needs a bridge, write the bridge.

## Testing the variants
- **One variable per test.** Variants differ ONLY in the hook (first 2–5 s). Same body, same end card.
- The hook is judged by the **3-second view rate**, the body by the **hold rate** (to 15 s or 50%),
  then clicks, then sales.

| If this is weak... | The problem is... | Change... |
|---|---|---|
| 3-second views | The hook's picture or title | A new opening move, same body |
| Hold to 15 s | The on-ramp | The first escalation beat; faster cuts |
| Clicks | The promise, offer or CTA | The turn's clarity, the end card |
| Sales after the click | The page doesn't continue the ad | The page (same words, same picture) |

- A high 3-second rate with a collapsed hold is a clickbait hook: kill it.
- Keep a log in `.agents/product-marketing.md` under Learnings: date, what was tested, result, sample.
- Cheap first: test new angles as `say`-voiced hook reels; spend full production on what showed a signal.
