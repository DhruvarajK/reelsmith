---
name: motion-design
description: Make professional motion graphics videos in code (Remotion): kinetic typography, logo reveals and end cards, animated numbers and charts, product and app demos from screenshots, launch and promo videos, explainers, event and title cards, social posts. Designed from the subject instead of a template look. Use whenever someone asks for motion design, motion graphics, animated text, a logo animation, an intro or outro, an animated chart or infographic video, a product, app or feature demo video, an explainer, a launch video, a lyric or quote video, or a title sequence.
---

# Motion Design

A whole video is one file, `src/board.ts`: the style, then a short list of scenes. The kit holds the craft
(curves, masked type, odometers, wipes, camera). Your job is the two things a kit can't do: **what to say**
and **what this particular thing looks like**.

Story with characters: use **story-animator** (2D) or **cinematic-film** (3D). Ad with a story: **story-ads**.

## Step 1: Say it in words first
Ask only what is missing, in one message with defaults: what it is for, who watches and where, length (10-25 s),
shape (16:9, 9:16, 4:5, 1:1), their logo, colours, font, screenshots and **real** numbers. Then write the script as
scenes: one idea per scene, 6 words or fewer, in an order where each scene causes the next. Cut every word
that could appear in another company's video ("seamless", "powerful", "the future of", "reimagined").
Never invent a number, customer, quote or feature. A gap is `[NEED: ...]` and a question.

## Step 2: Design it from the subject (`references/design.md`)
Decide four things and tell the user in four lines: the **ground** and colours, the **typeface** and its one
special behaviour, the **one idea** (a shape or movement taken from the subject and used all the way
through), and the **tempo**. If the same answers would suit a different subject, they are wrong.

## Step 3: Set up
Copy `template/` to `./<name>/`, `npm install`. If an earlier film from these skills is on this computer, also
`cp -R <older film>/node_modules/.remotion node_modules/`: it saves a 180 MB download.

## Step 4: Fill in the board
```ts
export const SCENES: Scene[] = [
  { kind: "type", seconds: 2.7, text: "An old man waits for the post." },
  { kind: "clip", seconds: 4, src: "img/film.mp4", open: "caret" },          // opens out of the typing caret
  { kind: "count", seconds: 3, enter: "up", to: 581, label: "frames", times: [{ n: 64, label: "exposures" }] },
  { kind: "mark", seconds: 3, enter: "plate", ground: "#d4301c", word: "Reelsmith", url: "..." },
];
```
| kind | For | Main fields |
|---|---|---|
| `say` | a statement, as big as it fits | `lines`, `hot` (words in the accent), `stretch`, `place`, `align`, `fill` |
| `type` | something a person writes | `text`, `label`, `cps` |
| `clip` | film or photo | `src`, `from`, `ratio`, `open: "caret" or "full"`, `caption` |
| `count` | one number, multiplied on screen | `to`, `label`, `times: [{ n, label }]`, `note` |
| `strip` | parts of a whole, true to scale | `title`, `items: [{ name, value, image }]`, `unit` |
| `bars` | a comparison | `title`, `items`, `unit`, `hot`, `source` |
| `demo` | a screenshot, filmed | `image`, `ratio`, `steps: [{ at, x, y, zoom, click, note }]` (x, y 0-1) |
| `mark` | the end | `word`, `line`, `url`, `logo` |
| `own` | **the scene only this video could have** | `render: ({ f, style, W, H }) => ...` |

All scenes take `seconds`, `enter` (`cut` default, `left`, `up`, `plate`), `ground`, `ink`.
**Every piece has at least one `own` scene or one subject-specific link between scenes** (like the caret that
opens into the film). Without it, it is a template, and people can tell. Build it from `kit/time.ts` and
`kit/type.tsx` (`track`, `EASE`, `Reveal`, `Odometer`, `fit`).

## Step 5: Look, then time
`bash <cinematic-film skill>/scripts/stills.sh 1 <frames>`: for each scene one frame mid-move and one settled.
Then check, per scene: can it be read in the time it is settled (0.5 s + 0.3 s a word)? Is anything important
off the grid or cropped? Is there one focal point?

## Step 6: Sound
Motion without sound feels unfinished. `python3 <cinematic-film skill>/scripts/foley.py sound.json` has `tick`,
`cloth`, `thump`, `impact`, `rise`, `note`, `pad`, `room`. Put hits on the frame where a move **lands**, not where
it starts. Six to twelve sounds in 15 s is plenty. Never a whoosh on every move. With music, set scene
lengths to whole beats (`clock(bpm, fps)`).

## Step 7: Render and check
`npm run render`, then `python3 <film-finish skill>/scripts/slop_check.py out/film.mp4 --kind motion` and look at the
sheet. Tell the user what each scene says, where every number came from, and what you could not check (you
can't hear it or watch it move).
