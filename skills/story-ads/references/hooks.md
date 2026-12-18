# Hooks

The first three seconds decide whether the rest of the ad exists. In a cartoon you have an unfair
advantage: you can show anything, instantly, with no shoot. Use it. (Adapted from marketingskills'
`ad-creative` hook system.)

## A hook is three parts, not a line
| Part | What it is | Job |
|---|---|---|
| **Visual action** (0–1 s) | Something happening: a paw tapping a face, a clock snapping to 5:00, a cup sliding to the edge | Stop the thumb |
| **Spoken line** | The narrator's first words | Open a question |
| **Hook title** | Big text at the top (`HookTitle`) | Carry the hook with the sound off |

**The no-duplication rule:** the three parts complement each other and never repeat. If the narrator
says "Her alarm is a cat", the title says "POV: your alarm clock has *whiskers*" and the picture
shows a paw on a sleeping face. Three slots saying one thing wastes two of them.

The captions (`AdCaptions`) are a transcript of the voice for sound-off viewers. They are not the hook
title, and they start low in the frame so the two never collide.

## The scroll-stop rules (frame 0 to second 3)
People decide in well under a second, often with the sound off. A hook that *explains* the situation
loses them; a hook that *drops them into it* keeps them. Brekko's first hooks failed this way: a
small clock on a dark wall, the voice starting at 0.5 s with "Every morning at five...", and the first
laugh at 3–8 s. Each rule below fixes one of those.

1. **Start at the peak, not the setup.** Frame 0 is the most charged moment of the story: mid-crash,
   mid-pounce, the cat already sitting on her face. Explain later ("It wasn't always this bad.").
   A flash-forward to the worst moment, then "rewind", is the most reliable cartoon cold open.
2. **Big and close.** The subject (a face, the problem) fills at least 40% of the frame: camera zoom
   2–2.5 on the action. No wide establishing shots in the first 3 seconds.
3. **A face, ideally looking at the viewer.** Eyes to camera stop thumbs. A character staring at
   *you* while doing something it shouldn't is a pattern people know and wait out.
4. **Tension the eye can see.** Something about to happen: a thing at the edge, a countdown, a
   crouch before a pounce. The viewer stays to see it resolve.
5. **Pay it off within about 3 seconds, then open the next loop.** The crash or pounce lands by
   2.5–3 s, then a bridge line ("She has a new trick every morning.") opens the escalation.
6. **Motion and sound from frame 0.** Something moves on the first frame (wobble, wiggle, flailing)
   and a sound plays at frame 0 (thud, tick). The voice starts at 0.1 s (`voice_start_s` in
   `beats.json`), never after a silent lead-in.
7. **The first spoken words are about the conflict, in 7 words or fewer.** "Miso. Don't you dare."
   beats "Every morning at five, Priya's alarm goes off."
8. **The title is readable on frame 0**, 5 words or fewer, high contrast, and says something the
   picture and voice don't ("She's staring at *you.*").
9. **Light the subject.** Night and dark scenes get a warm pool of light on the hook's subject and a
   lighter tint than the rest of the ad. A dark, flat first frame looks like nothing in the feed.
10. **Never calm.** Peaceful openings (a happy result, a sunrise, a sleeping room) read as
    "nothing is happening". A proof-first hook still needs action in frame 0.

### Score every hook before you build it
Score each candidate 0–2 on each line; build only hooks scoring **12+ of 14**, and never one with a 0
on the first two lines.

| Test | 0 | 1 | 2 |
|---|---|---|---|
| Frame 0, muted, as a still: is something happening? | Setup or calm | Something is about to happen | Mid-action, absurd or tense |
| Subject size in frame 0 | Under 20% of frame | 20–40% | Over 40%, a face |
| Time to the first payoff (laugh, crash, reveal) | Over 5 s | 3–5 s | Under 3 s |
| First spoken words | Scene-setting | About the problem | A line from inside the moment, ≤ 7 words |
| Title | Repeats the voice or is generic ("POV:") | Adds context | Adds a twist the picture doesn't show |
| Sound at frame 0 | Silence | Music only | A hit or tick plus music |
| Bridge into the body | Needs explaining | Works | Opens a new question |

### The hook lab (do this before building the body)
1. Write **8–10 hooks** across different opening moves (table below), each as visual / spoken /
   title, all ending on the same first body line.
2. Score them; pick the best **three different moves** (never three versions of one idea).
3. Build the hooks first and render `./render_hooks.sh`: a reel of only the openings (about 20 s).
   Get the user's (or their boss's) OK on that reel before polishing the body. It is the cheapest
   moment to change course, and the hooks decide whether anyone sees the rest.

## First-frame rules
- Frame 0 already shows something specific (a face, an object, a situation). No logo, no black, no
  fade-in, no establishing shot of a sky.
- Motion starts by frame 10.
- The character's face or the key prop is large: close shots (zoom 1.6–2.2) for hooks.
- The brand is NOT in the hook (unless product-aware). Earn attention first.

## Opening moves (rotate them; don't cluster on a favourite)
| Move | Cartoon version | Watch out |
|---|---|---|
| **POV / relatable** | "POV: it's 5 a.m. and your alarm has whiskers" over the exact moment | Only works hyper-specific |
| **Curiosity gap** | "Why is Dad hiding in the fridge?": show it, explain later | Must pay off in the ad |
| **Countdown / list** | "Her cat has three ways to wake her up" + 1-2-3 icons | The list must be delivered in order |
| **Proof-first** | Open on the happy ending, then rewind | The result must be honest |
| **Contrast / before-after** | Split screen: two neighbours, two mornings | Compare things the viewer really weighs |
| **Fake-out** | A nature-documentary voice about an office printer | Turn within 4 s or it feels like bait |
| **Bold, specific claim** | "This feeder ended 700 days of 5 a.m. wake-ups" | Needs real proof (`[NEED: proof]`) |
| **Question in their words** | "Does your cat think you're the breakfast button?" | Use their phrasing from reviews and comments |
| **Confession** | "I was the person who answered client emails at 2 a.m." | Needs lived-in detail |
| **Choice** | "Earplugs or a lock on the door?" | Both options must be real ones |
| **False assumption** | "You don't need a bigger inbox." | Fair to any named product; legal review before naming a competitor |
| **Old vs new** | Grandma's ledger vs the app, same task, side by side | Answer the question from real expertise |

Avoid hook slop: a generic "POV:", "Stop scrolling", "Here's what nobody tells you about X",
"Wait for it". Earn the next second with something specific.

## The hook matrix
Work top-down: **segment → motivation (their words) → format → hook**. Write it as a table so coverage
shows; ten hooks for ten cells beat thirty rewordings of one.

| # | Segment | Motivation (verbatim, source) | Opening move | Visual action | Spoken line | Hook title |
|---|---|---|---|---|---|---|
| A | Cat owners, dawn wake-ups | "She sits on my face at 5 a.m." (pet forum) | Flash-forward cold open | Frame 0: the cat already sitting on her face, arms flailing, "MMF!"; freeze frame + record scratch at 2 s | "This is Priya's alarm clock." → "It wasn't always this bad." | Snooze button: *not found* |
| B | same | "She knocks things off the nightstand until I get up" | Suspense stare | Extreme close-up: cat staring into the lens, paw on an alarm clock at the edge; nudge, nudge, CRASH at 2.4 s | "Miso. Don't you dare." → "She has a new trick every morning." | She's staring at *you.* |
| C | same | "She knows exactly when it's five" | Countdown | A huge clock ticks 4:59:57 → 5:00:00 over the cat crouched to pounce; she launches at 2.6 s | "Priya has three seconds of sleep left." → "Every single morning." | Cats can *tell time.* |

## The on-ramp rule
Seconds ~3–15 must extend the hook's premise. Every hook variant must flow naturally into the SAME
first body line, or the test is unfair. Read each hook aloud followed by the first body line; if one
needs a bridge, give it a bridge line (Brekko's C hook adds "It used to go like this.").

## Testing the variants
- **One variable per test.** Variants differ ONLY in the hook (first 2–5 s). Same body, same end card.
- What decides a hook: **3-second view rate** (thumbstop). What decides the body: **hold rate** (to 15 s
  or 50%). Then CTR, then conversion.

| If this is weak... | The problem is... | Change... |
|---|---|---|
| 3-second views | The hook's visual action / title | A new opening move, same body |
| Hold to 15 s | The on-ramp (s 3–15) | The escalation's first beat; faster cuts |
| Clicks | The promise, offer or CTA | End card wording, offer, the turn's clarity |
| Conversion after the click | The landing page doesn't continue the ad | The page (same words, same picture) |

- A high thumbstop with a collapsed hold or conversion is a clickbait hook: kill it.
- Judge on sign-ups/sales, not views. Keep a log in `.agents/product-marketing.md` under Learnings:
  date, what was tested, the result, the sample size.
- Cheap first: test new angles as `say`-voiced animatics or fewer polish passes; spend full production
  on angles that already showed a signal.
