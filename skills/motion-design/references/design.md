# Design from the subject

## The four decisions
1. **Ground and colour.** Take them from something real in the subject: its packaging, its tools, its place, its
   paperwork. One ground, one ink, one accent, at most one more. The accent appears on one thing per scene.
   Change the ground between scenes to mark a turn; do not add gradients to make a ground interesting.
   Ground and ink carry a trace of the accent's hue: a pure grey beside a colour looks like it came from another job.
2. **Type.** One family, used with conviction. Pick for the subject's voice: a grotesque with a width axis
   (Archivo, Roboto Flex) for machines and sport; a sharp serif for law, food, books; a mono only for actual code
   or ledgers. Install with `npm i @fontsource-variable/<name>` (or `@fontsource/<name>`, importing only the
   weights you set) and set `STYLE`. A font that is not loaded stops the render and says so.
   Give it **one behaviour** and repeat it: the width opens (`stretch`), a bar wipes behind the hot word
   (`STYLE.hot: "bar"`), a rule is drawn under it (`"under"`), lines track in (`STYLE.reveal: "track"`), lines are typed.
3. **One idea.** A shape or motion that belongs to this subject and links the scenes: perforations for a
   stamp or film, a ruler for a tailor, a queue for a ticket app, a caret for a writing tool. It lives in an
   `own` scene, or in the board's `OVER` layer when it must stay on screen from scene to scene.
4. **Tempo.** Uneven. Short, short, long. One scene holds still long enough to feel brave. With music, export
   `BPM` and give scenes `beats`, so every cut is on a beat (at 120 bpm a beat is half a second).
   Set `STYLE.energy` once, from the subject, and leave the kit's timings alone: it sets every duration,
   stagger and curve. `calm` (law, wellness, luxury: 30% slower, soft stops, nothing overshoots), `sharp` (the
   default: product, finance, tech), `playful` (food, kids, consumer: shapes overshoot a little), `hype` (sport,
   games, a sale: 30% faster, hard stops). One energy a piece; a calm piece needs longer scenes.

## Layout
- Type is either big (it fills the width) or small (2-3% of the height). The middle sizes look like a web page.
- Align to one edge and stay there. Centre only a single mark or number. Big type is set optically: the kit
  moves it left by the blank space inside its first letter, so it stands on the same edge as the small type.
- Leave whole areas empty on purpose. Nothing crosses the margin by accident: long text shrinks to a floor,
  then wraps. `balance("a long line of words", 2)` breaks a line evenly.
- One focal point per scene. If two things move, the second starts later and travels half as far.
- In an `own` scene, rank everything by size, then contrast, then colour, then position. Exactly one thing is first.

| Shape | Size | Where things may be read |
|---|---|---|
| 16:9 | 1920 x 1080 | 4.7% in from the sides, 8.4% from top and bottom |
| 1:1, 4:5 | 1080 x 1080, 1080 x 1350 | 7% of the width in from every side |
| 9:16 | 1080 x 1920 | from 13.5% to 65% of the height, 8% in from the left, 12.5% from the right |

On 9:16 the app's header, caption and buttons cover the rest. Grounds and full clips still fill the frame.
Kit scenes keep to this already. An `own` scene and `OVER` are given the same area as `box`.

## Motion
| Role | Curve | Frames at 30 fps |
|---|---|---|
| Arrive | `EASE.arrive`: most of the distance at once, long settle | `DUR.m` to `DUR.l` (16-24) |
| Leave | `EASE.leave`: accelerating, never slowing | 70% of the entrance it undoes |
| Move inside the frame, camera | `EASE.move` | 18-30 |
| Whole plates, wipes, a pushed scene | `EASE.heavy` | 18-22 |
| A highlight, a press, a swap | `EASE.snap` | `DUR.xs` to `DUR.s` (6-10) |
| A bar, a tile, a plate growing to its size | `EASE.shape`: as arrive; overshoots a little when playful or hype | `DUR.m` to `DUR.l` |
| A dot or a badge, nothing bigger | `EASE.back`, or `spring(f, fps, 0.4, 0.15)` | `DUR.s` |
| Counters in use, playheads, drift, opacity, colour | `EASE.even` | any |

- **Length follows distance.** `DUR.xs` 6, `s` 10, `m` 16, `l` 24, `xl` 36 frames, from a dot to the whole frame,
  or `dur(px)`. They are the same in seconds at any FPS. Too long is the commoner mistake.
- **Stagger overlaps.** At most 2 frames between things and 15 for the whole row (`stagger(n)`, `Stagger`).
  Nothing waits for the thing before it to finish.
- **A third at most.** With three or more things on screen, no more than a third are moving at any moment.
- **Follow-through.** The hero lands first. Its label, value or rule starts as it comes to rest (`landed(at)`)
  and settles after it; nothing attached stops on the hero's frame. `Follow` trails a part behind its hero.
- **One direction per piece.** Things leave the way they came. Paths do not cross.
- **Everything that comes in goes out.** Before a hard cut the text leaves and the cut lands on an empty
  ground. The kit does this (`exit: "drop"`); in an `own` scene pass `out` to every part.
- Things come **from** somewhere: from behind an edge, out of another object, through the side of the frame. A
  fade is what you use when you have no idea where it came from.
- Position and scale may overshoot a little. Text, opacity and colour never do: bounce 0.
- A colour changes through `mix(a, b, t)` (OKLab). An sRGB blend goes grey in the middle.
- **After it lands, type is still.** Film, pictures and charts get one slow drift, scale 1 to 1.015 over the
  scene, one way (`Drift`). Nothing floats up and down while it waits.
- **Transitions are a budget.** The hard cut, on a beat or a word, is the default. A 20 s piece has two or three
  kinds, and ONE hero join: the end position of one thing is the start position of the next (a caret
  becomes a frame, a bar becomes a floor, a full stop becomes a ball). That join is worth ten transitions.
- **Blur only what is fast.** The kit blurs a pushed scene along its travel and nothing else. In an `own` scene,
  anything crossing more than 4% of the frame width in a frame needs blur or a 1-3 frame stretch behind it.
- **Sound lands with the picture.** A hit goes on the frame the move lands (`3.land`), never before it; up to
  3 frames late cannot be seen. A whoosh peaks on the cut, so it starts before it (`"at": "5-0.7", "to": "5"`).

## Data
To scale or not at all. Bars start at zero. Labels sit on the things, not in a legend. One series in the accent: the one
the sentence is about. Say the source on screen. The title states the finding ("Six shots. No two the same
length."), not the topic ("Shot lengths"). Names come first, then the bars, then each value as its bar lands.
A number counts once, for about a second, easing out, in tabular figures, and takes the accent when it lands.

## What makes motion graphics look generated
Cut each of these on sight unless the brand itself uses it:
- dark navy or black with a purple-blue glow; mesh gradients; glass cards; grid lines fading into the distance;
- everything centred, everything fading and sliding up 20 px with the same timing;
- the same default ease on every move; everything entering at once; nothing ever leaving;
- a different transition at every cut, random directions, glitch and light-leak presets;
- bouncy springs on text; things that float or pulse while they wait;
- particles, orbs, sparkles, light sweeps across a logo, lens flares;
- three cards with an icon each; icons from a stock set; emoji as illustration;
- numbers that flicker through random digits; counters on numbers nobody asked about;
- gradient text, outlined text duplicated behind the headline, letters that wiggle one by one for no reason;
- cream paper with a serif and terracotta, when the subject has nothing to do with that;
- "Introducing", "Meet", "Say goodbye to", "All in one place", a rhetorical question as an opening.
