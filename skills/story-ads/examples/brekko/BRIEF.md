# Example: "Brekko: the 5 a.m. alarm" (demo ad, fictional product)

A complete 9:16 story ad with three hook variants (34–35 s each). **Brekko is invented** for this
example; the end card says so. Use it to study the structure, the beat sheet, the comedy timing and
the code. Don't reuse the brand.

`SPEC.md` is its filled-in spec and `REVIEW.md` its measured review (P0/P1/P2 notes).

To rebuild it: set up a project (SKILL.md Step 4), copy `script.json`, `beats.json` and `src/` from
here over it, then run `voice.py`, `ad_audio.py` and `./render_all.sh`.

## The brief (short)
- **Product:** a smart cat feeder that serves breakfast on a schedule. (Fictional.)
- **For:** cat owners whose cat wakes them at dawn for food.
- **Pain, in their words:** "She screams at 5 a.m. for food", "I haven't slept in since we got her".
- **Proof:** none (fictional), so the story shows the mechanism and claims no numbers.
- **Offer / CTA:** 20% off the first one (demo offer). "Get 20% off".
- **Brand:** teal `#19b3a6`, ink `#0d3b3a`, accent yellow `#ffd23f`; warm, a bit cheeky. No jokes
  about the cat being hurt.
- **Voice:** Sarvam Bulbul v4 Flash, `aditi_en_stories`, pace 1.0. About 470 characters for all
  three variants.

## Strategy
- **Awareness:** problem-aware (they know the dawn wake-ups, not this fix).
- **Structure:** escalating fail → fix (#1), with a callback twist.
- **Comic engine:** rule of three with a deadpan narrator, plus the cat staring at you while pushing a cup.
- **Token:** the clock showing 5:00. It starts as the alarm and ends as breakfast time; at the end it shows 7:30.

**Spine:** Every morning at five, Miso wakes Priya up, each day more creatively. Priya gets Brekko,
which serves breakfast at five sharp. Miso eats, Priya sleeps, and Miso still curls up on her, just
for love now.

## The hook matrix
Version 2. The first three hooks (a POV clock, a "three ways" countdown, proof-first with a rewind)
were rejected for not stopping the scroll: each opened on setup or calm, small and dark, with the voice
starting at 0.5 s and the first laugh 3–8 s in. These open at the peak, big and close, with a sound on
frame 0, the voice at 0.1 s, and a payoff by about 2.5 s (rules in `references/hooks.md`).

| # | Move | Frame 0 and the first 3 s | Spoken | Hook title |
|---|---|---|---|---|
| A | Flash-forward cold open | Miso already sitting on Priya's face, arms flailing, "MMF!" (thud); freeze frame + record scratch at 2 s | "This is Priya's alarm clock." / "It wasn't always this bad." | Snooze button: *not found* |
| B | Suspense stare | Extreme close-up: Miso staring into the lens, paw on an alarm clock teetering at the edge (tick); nudge, nudge, CRASH at 2.4 s, Priya bolts up | "Miso. Don't you dare." / "She has a new trick every morning." | She's staring at *you.* |
| C | Countdown | A huge clock ticks 4:59:57 → 5:00:00 above Miso crouched to pounce, butt wiggling; at 5:00 she launches onto Priya's face | "Priya has three seconds of sleep left." / "Every single morning." | Cats can *tell time.* |

All three flow into the same body line, "Monday: the paw.", at about 5 s.

## Beat sheet (variant A timings)
| s | Line | Picture | Sound |
|---|---|---|---|
| 0–4.9 | Hook (variant A) | Cold open on the full sit, freeze frame | thud, record scratch |
| 5.0 | Monday: the paw. | Calendar flips MON; three boops; Priya's grumpy half-eye, sweat drop | pop, boop ×2, boing |
| 7.2 | Tuesday: the cup. | Cut to nightstand; Miso stares at us while pushing the mug; it falls; crash, shake; Priya jolts | squeak, slide-whistle, crash, then music stops |
| 10.1 | Wednesday: the full sit. | Miso hops onto Priya's face; "MMF!" bubble | thud |
| 12.9 | Then Priya got Brekko. | Cut to the floor: Brekko pops in with sparkles | magic shimmer, sparkle after the word |
| 14.8 | At five sharp, it serves breakfast. All by itself. | Screen flashes 5:00, kibble pours, Miso's "!", she dashes with speed lines | ding, drumroll, zip, whoosh |
| 19.3 | Miso gets breakfast on time. | Miso eats, hearts | nom |
| 21.4 | Priya gets her mornings back. | Sunrise: the room warms, the clock spins to 7:30, Priya smiles asleep | warm music, birds |
| 23.7 | Well. Mostly. | Miso hops up and curls on Priya; she peeks, smiles; hearts | boing, heart |
| 26.7 | Brekko. Breakfast on time, humans asleep. | End card wipes in: logo, tagline | swoosh, triumph music |
| 30.7 | Tap to get twenty percent off. | CTA button pulses; "Demo ad · fictional product" | pop, sting |

## Post copy (example)
- **Meta primary text:** Her cat has three ways to wake her at 5 a.m. Brekko serves breakfast at five sharp, so she doesn't have to.
- **Meta headline:** Breakfast on time. Humans asleep.
- **TikTok text:** POV: your alarm clock has whiskers. Brekko feeds her at 5 so you don't have to.
- **Hashtags (≤5):** #catsoftiktok #catmom #petcare #sleep

## Test plan
- One variable: the hook (A vs B vs C), same body and end card, same budget and audience.
- Hook metric: 3-second view rate. Then hold to 15 s (the escalation), then CTR on "Get 20% off".
- Send `render_hooks.sh`'s reel for approval first. Then test: A (absurd image) vs B (suspense
  and eye contact) vs C (countdown), judged on 3-second views, then hold to 15 s.
