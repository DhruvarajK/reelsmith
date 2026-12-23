# Motion and acting

What separates a professional animated film from shapes that move: timing with numbers, characters
that act, and nothing that moves "because it can". Several numbers and rules here are adapted from
HeyGen's HyperFrames skills (Apache-2.0) and cth9191's animate skill (MIT); see `NOTICE.md`. The
helpers are in `src/kit/acting.tsx` and `src/kit/helpers.ts`.

## Curves by role (never one curve for everything)
`EASE.<role>(ramp(f, from, to))` gives 0 to 1.
| Move | Curve | Frames at 30 fps |
|---|---|---|
| An arrival: a thing lands, a title appears | `EASE.arrive` (fast start, long soft landing) | 9 to 18 |
| An exit | `EASE.leave` (speeds up and goes) | 65 to 85% of its entrance |
| A move on screen from A to B, a camera move | `EASE.move` (eases both ways) | 20 to 45 |
| A snap: a head turn, a hit, a cut-in | `EASE.snap` | 4 to 8 |
| A small overshoot on a prop or a sticker | `EASE.back` | 8 to 14 |
| Rotation, progress, a drift | `EASE.even` | any |
| Things with mass | `spring(f - at, 30, response, bounce)` | settles in 10 to 20 |

**Springs:** `response` is the time to arrive in seconds (0.25 quick, 0.4 normal, 0.6 heavy). `bounce`
0 never overshoots, 0.15 premium, 0.3 playful, 0.5 cartoon. Position and size may bounce; **opacity and
colour never do.**
- **Arrive slow, leave clean.** An exit is one move, never slide, stop, leave.
- **Stagger at most 2 frames** between items of a list or a row, and at most 5 items. Longer staggers
  read as a slideshow.
- **One hero move a shot.** Secondary moves travel half as far and start 3 to 6 frames later; the rest holds.

## Poses, not tweens
A character is a small set of poses played on beats. `pose()` does what an animator does by hand:
```ts
const SULK = { facing: -0.7, look: [-0.2, 0.6], mood: "sad", earFlat: 0.8, headY: 14, tailUp: -0.5 };
const a = pose(f, [[0, LEAP], [t.B.land, MISS, { antic: 0, dur: 8 }], [t.B.sulk, SULK, { dur: 14 }], [t.B.see, SEE, { hold: 5 }]]);
```
- The **eyes go first**, then the head (3 frames later), the body (5), then arms, ears and tail (8).
- Before each change there is a **small move the other way** (`antic`, 0 turns it off for a hit) and
  one **settle** after it (`bounce`). `hold` keeps the old pose a few frames longer: the beat before a reaction.
- Numbers blend; words (`mood`) switch at the fastest frame. A **turn** is `facing` from -1 to 1: the
  face slides round the head through a 3/4 view. Never flip a character with `scale(-1, 1)`.
- Make poses **different in silhouette**: change the lean, the head height and one limb, not only the face.

## Moving through space
- `arc(f, from, to, [x0, y0], [x1, y1], height)` is a jump or a throw: `{ x, y, lift, angle }`. Pass
  `lift` to the cast and the contact shadow shrinks.
- `walk(f, { at, from, to, stride })` plants each foot until the other lands, so nobody slides. Pass the
  result as `feet` and use its `x` and `bob`. A walk across a held wide shot is rarely the best choice: cut.
- `chain(f, n, lagFrames, drive)` drives a tail, hair or a scarf: each link repeats the first, later.
- `squash(s).transform` keeps volume: wider when shorter. Land at 0.15 to 0.25, for 2 or 3 frames.
- `smear(vx, vy, width)` stretches a thing along a fast move for one or two frames, instead of blur.
- `onTwos(f)` holds each drawing for two frames. Use it for the character on a hand-drawn look and for
  boiling lines; keep the camera and the text on ones.

## Faces
- **Eyes lead.** `look` takes a direction or a point in the world (`{ x, y }`): look at the thing, then turn.
- **Blinks** are 2 frames closing, 2 shut, 3 opening. The cast blinks on its own every few seconds;
  add `blink={[t.B.see]}` where a thought ends or the head turns. Two characters never blink together.
- **Mouths.** `mouth={t.talk(f, who)}` follows the real recording and leads the sound by 2 frames. Six
  shapes, held at least 2 frames. A narrator's line moves no mouth.
- **Moods:** smile, happy, o, sad, worried, angry, sleepy, smug. A mood change comes with a pose
  change, or it reads as a sticker swap.

## Holds and reading
- A line the viewer must read stays **0.5 s + 0.3 s per word** (`readFrames()`); the last line at least 2 s.
- **Hold 0.3 to 0.75 s before a payoff**, then play it at normal speed. A held reaction sells the joke.
- A landed title or caption is **still**. Move the character, the camera or the world instead.
- **No dead stretch:** something new at least every 3 s in a story, every 1.5 s in a vertical ad (a
  pose, a look, a cut, a reveal). `review.py` measures it.
- **Small life in held frames:** a blink, a breath (the cast breathes), an ear, steam, rain. Two or
  three details of background life a shot.

## Cuts
- Every cut has a reason you can say out loud: a new line, a reaction, a match on action, a reveal.
- **Cut on the action**, 3 to 5 frames into the move, with the direction of travel the same on both sides.
- Late shots call back to early framings, changed: the ending is the opening, transformed.

## What makes a film look generated (avoid)
- Breathing, floating or pulsing loops on titles and UI standing in for motion.
- Every element fading and sliding up; every scene entering the same way.
- One curve at one duration on everything; both arms or both eyes moving identically.
- A slow creeping zoom on every shot.
- Bounce on UI and type; click rings.
Breathing, blinks and overshoot on a *character* are acting, not these.

## Seeing motion
A contact sheet shows poses, not timing. To judge motion:
- `npm run sheet -- --pairs <beat>` shows the frame 0.2 s before and after each time: use it on every
  cut and every fast move;
- `npm run draft` renders the whole film small and fast, for timing only;
- `python3 <story-animator>/scripts/review.py out/<file>.mp4` finds dead stretches and makes the phone sheet.

Older helpers still work: `eio`, `eout`, `eback`, `keyed`, `take`, `lag`, `follow`, `windUp`, `BoilFilter`.
