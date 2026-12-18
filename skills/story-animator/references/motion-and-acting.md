# Motion and acting

What separates a professional animated film from shapes that move: timing with numbers, characters
that act, and nothing that moves "because it can". Several numbers and rules here are adapted from
HeyGen's HyperFrames skills (Apache-2.0) and cth9191's animate skill (MIT); see `NOTICE.md`. The
helpers are in `src/kit/acting.tsx`.

## Easing by role (never one curve for everything)
| Move | Curve | Duration at 30 fps |
|---|---|---|
| An arrival (a thing lands, a title appears) | long-tailed ease-out (`eout`) or a spring | 9–18 frames |
| A camera move, a colour change | ease both ways (`eio`) | 20–45 frames |
| An exit, a zoom through | accelerate out | 40–50% of its entrance |
| Rotation, progress, constant speed | linear | — |
| Things with mass (a cat landing, a product popping in) | `spring(t, damping)` | settles in 10–20 frames |

**Springs by damping:** 1.0 never bounces; 0.7–0.85 premium; 0.4–0.6 playful; under 0.3 cartoon.
Position and size may bounce; **opacity and colour never do.**
- **Arrive slow, leave clean.** Landing takes longer than leaving. An exit is one smooth move, never
  slide, stop, leave.
- **Overlap.** The next element starts when the previous one is 30–50% done (`follow()`). Fully
  sequential looks robotic; all at once looks cheap. Stagger: words 2–4 frames apart, items 1–3.
- **One hero move per shot.** Secondary moves travel 50–70% as far and start 3–6 frames after it;
  everything else holds.

## Holds and reading
- A line the viewer must read stays **0.5 s + 0.3 s per word** (`readFrames()`); the film's last line at
  least 2 s. Cut words rather than shrinking type.
- **Hold 0.3–0.75 s before a payoff**, then play the payoff at normal speed. A held reaction sells the joke.
- A landed title is **still**. Move the next element, the camera or the world instead. Titles that keep
  drifting or pulsing after they land read as generated.
- **Something new every 2–4 s** across the film (a move, a reveal, a cut, a reaction); in vertical ads
  every 1.5–3 s. `review.py` flags more than 3 s with nothing changing.

## Cuts
- Every cut has a reason you can say out loud: a new line, a reaction, a match on action, a reveal.
- **Cut on the action** (at the fastest frame of a move), with the direction of travel matching on
  both sides. A camera cut is two keys one frame apart.
- Late shots call back to early framings, changed (the ending is the opening, transformed).
- Montages cut every 0.15–0.8 s; a story shot averages 1.8–3 s with motion inside it.

## Acting (characters, mascots, pets)
- **A mood change goes through a take**, never a snap: anticipation (a small squash), the hit (a stretch,
  the new face appears), a settle. `take(f, at)` returns the squash, lift and when to switch the face.
- **Keyed states.** Write each character's moods as keys, e.g. `keyed(f, [[0, "sleep"], [B.crash, "shock"],
  [B.crash + 32, "grumpy"]])`, and play a `take` at each change.
- **Offset the parts.** Code moves everything at once on one curve, which looks dead. The head leads, the
  body follows 2–4 frames later, the tail and ears 4–8 (`lag()`). Never move both arms, both eyes or a
  crowd in perfect unison: vary the amounts and phases.
- **Squash and stretch, anticipation, overshoot and follow-through** belong to characters, not to UI or titles.
- **Contact sells it:** feet on the floor, props held by a hand, eyes on what they look at. A shadow that
  shrinks when a character jumps.
- **Each action is one read:** lead the eye to where it will happen, play the action fast (4–8 frames),
  then hold the reaction longer than feels needed.
- **Small life in held frames:** a blink, a breath, an ear twitch, steam, a blinking light. Characters
  need 2–3 details of background life per shot.
- **Hand-drawn life (optional style):** `BoilFilter` redraws outlines 12 times a second with a seeded
  jitter, so even still characters feel drawn. Use 1–3 px; never on text.

## Defaults that make a film look generated (avoid)
- Breathing, floating or pulsing loops on titles and UI standing in for motion.
- Every element fading and sliding up; every scene entering the same way.
- The same `ease-out` at the same duration on everything.
- A slow creeping zoom on every shot.
- Bounce on UI elements; click rings.
- Both arms or both eyes moving identically.
Idle breathing, blinks and overshoot on a *character* are acting, not these.

## Seeing motion
Contact sheets show poses, not timing. To judge motion:
- render the hero move and the payoff as a short clip, or stills every 2–3 frames across them;
- render frames on both sides of every cut (−0.2 s, +0.2 s) to catch jumps;
- run `python3 <story-animator>/scripts/review.py out/<file>.mp4` for dead stretches and the phone sheet.
