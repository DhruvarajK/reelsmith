# Design from the subject

## The four decisions
1. **Ground and colour.** Take them from something real in the subject: its packaging, its tools, its place, its
   paperwork. One ground, one ink, one accent, at most one more. The accent appears on one thing per scene.
   Change the ground between scenes to mark a turn; do not add gradients to make a ground interesting.
2. **Type.** One family, used with conviction. Pick for the subject's voice: a grotesque with a width axis
   (Archivo, Roboto Flex) for machines and sport; a sharp serif for law, food, books; a mono only for actual code
   or ledgers. Install with `npm i @fontsource-variable/<name>` (or `@fontsource/<name>`) and set `STYLE`.
   Give it **one behaviour** and repeat it: width opens, letters roll, lines are typed, a word is underlined by hand.
3. **One idea.** A shape or motion that belongs to this subject and links the scenes: perforations for a
   stamp or film, a ruler for a tailor, a queue for a ticket app, a caret for a writing tool.
4. **Tempo.** Uneven. Short, short, long. One scene holds still long enough to feel brave.

## Layout
- Type is either big (it fills the width) or small (2-3% of the height). The middle sizes look like a web page.
- Align to one edge and stay there. Centre only a single mark or number.
- Leave whole areas empty on purpose. A margin of 7% of the short side, and nothing crosses it by accident.
- One focal point per scene. If two things move, the second starts later and travels half as far.

## Motion
| Role | Curve | Frames at 30 fps |
|---|---|---|
| Arrive | `EASE.arrive`, most of the distance at once, long settle | 14-22 |
| Leave | `EASE.leave`, accelerating, never slowing | 6-10 |
| Move inside the frame, camera | `EASE.move` | 18-30 |
| Big plates | `EASE.heavy` | 14-22 |
| Counters in use, playheads, scrolls | `EASE.even` | any |

- Things come **from** somewhere: from behind an edge, out of another object, through the side of the frame. A
  fade is what you use when you have no idea where it came from.
- Join scenes: the end position of one thing is the start position of the next (a caret becomes a frame, a bar
  becomes a floor, a full stop becomes a ball). One such join is worth ten transitions.
- After it lands, type is still. Life comes from the next thing happening.
- 9:16: the kit already keeps scenes between 11% and 80% of the height, clear of the app's buttons. In an `own` scene, do it yourself.

## Data
To scale or not at all. Bars start at zero. Labels sit on the things, not in a legend. One series in the accent: the one
the sentence is about. Say the source on screen. The title states the finding ("Six shots. No two the same
length."), not the topic ("Shot lengths").

## What makes motion graphics look generated
Cut each of these on sight unless the brand itself uses it:
- dark navy or black with a purple-blue glow; mesh gradients; glass cards; grid lines fading into the distance;
- everything centred, everything fading and sliding up 20 px with the same timing;
- particles, orbs, sparkles, light sweeps across a logo, lens flares;
- three cards with an icon each; icons from a stock set; emoji as illustration;
- numbers that flicker through random digits; counters on numbers nobody asked about;
- gradient text, outlined text duplicated behind the headline, letters that wiggle one by one for no reason;
- cream paper with a serif and terracotta, when the subject has nothing to do with that;
- "Introducing", "Meet", "Say goodbye to", "All in one place", a rhetorical question as an opening.
