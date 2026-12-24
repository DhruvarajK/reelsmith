---
name: motion-design
description: Make professional motion graphics videos in code (Remotion): kinetic typography, logo reveals and end cards, animated numbers and charts, product and app demos from screenshots, launch and promo videos, explainers, event and title cards, social posts. Designed from the subject instead of a template look. Use whenever someone asks for motion design, motion graphics, animated text, a logo animation, an intro or outro, an animated chart or infographic video, a product, app or feature demo video, an explainer, a launch video, a lyric or quote video, or a title sequence.
---

# Motion Design

A whole video is one file, `src/board.tsx`: the style, then a short list of scenes. The kit holds the craft
(curves, entrances and exits, masked type, odometers, wipes, camera, safe areas). Your job is the two things
a kit can't do: **what to say** and **what this particular thing looks like**. Four gates, each passed before the
next: the script, the style in four lines, the stills, the sound. Then one render.
Story with characters: use **story-animator** (2D) or **cinematic-film** (3D). Ad with a story: **story-ads**.

## Step 1: Say it in words first
Ask only what is missing, in one message with defaults: what it is for, who watches and where, length (10-25 s),
shape (16:9, 9:16, 4:5, 1:1), their logo, colours, font, screenshots and **real** numbers. Then write the script as
scenes: one idea per scene, 6 words or fewer, in an order where each scene causes the next. Cut every word
that could appear in another company's video ("seamless", "powerful", "the future of", "reimagined").
Never invent a number, customer, quote or feature. A gap is `[NEED: ...]` and a question.
Give each scene 1.5 s plus 0.3 s a word: it arrives, is read, and leaves. Show the script and wait for a yes.

## Step 2: Design it from the subject (`references/design.md`)
Decide four things and tell the user in four lines: the **ground** and colours, the **typeface** and its one
special behaviour, the **one idea** (a shape or movement taken from the subject and used all the way
through), and the **tempo** with its `energy`. If the same answers would suit a different subject, they are wrong.

## Step 3: Set up
Copy `template/` to `./<name>/`, `npm install`, `npm pkg set config.skills="<the folder that holds the skills>"`
(the full path: `sheet`, `marks`, `sound` find their tools in `cinematic-film/scripts` there). If an older film from these skills is on this computer, also
`cp -R <older film>/node_modules/.remotion node_modules/`: it saves a 180 MB download.

## Step 4: Fill in the board
`SCENES` is a list like `{ kind: "count", id: "frames", seconds: 3.4, enter: "up", to: 581, label: "film frames" }`.
| kind | For | Main fields |
|---|---|---|
| `title` | an opening or a chapter | `head` (text, or lines), `kicker`, `sub`, `hot`, `place` |
| `say` | a statement, as big as it fits | `lines`, `hot`, `stretch`, `by`, `place`, `align`, `fill` |
| `type` | something a person writes | `text`, `label`, `cps` (letters a second, 17) |
| `clip` | film or photo | `src`, `from` (frames), `ratio`, `caption`, `open: "full"`, or `"caret"`: it opens out of the caret of the `type` scene before it |
| `count` | one number, multiplied on screen | `to`, `label`, `times: [{ n, label }]`, `note`, `prefix`, `suffix`, `decimals` |
| `strip` | parts of a whole, true to scale | `title`, `items: [{ name, value, image }]`, `unit`, `hot` |
| `bars` | a comparison | `title`, `items: [{ name, value }]`, `unit`, `hot`, `source` |
| `list` | steps or reasons, one at a time | `items`, `title`, `numbered` |
| `versus` | two things, the difference marked | `a`, `b`: `{ name, value, image }`, `hot: "a" or "b"`, `diff`, `title` |
| `quote` | what a real person said | `text`, `by`, `role`, `hot` |
| `demo` | a screenshot, filmed | `image`, `ratio`, `frame`, `steps: [{ at, x, y, zoom, click, note, image }]` |
| `captions` | words as they are spoken | `words: [{ text, s, e }]`, `src` (film behind), `max` (words a page, 3) |
| `mark` | the end | `word`, `line`, `url`, `logo` (an SVG is drawn on) |
| `own` | **the scene only this video could have** | `render`, `marks: { land: 0.5 }` |

Every scene also takes `ground`, `ink`, `id` (names its marks: `frames.land`), a length (`seconds`, or `beats`
when the board exports `BPM`, or `until`: the film time it ends, for a voice), and:
- `enter`: `cut` (default); `left` `right` `up` `down` push the last scene out, named by the way the scene
  **travels** (`left` comes in from the right); `plate` wipes over it behind an edge of colour;
- `exit`: `drop` (default before a cut: the text leaves and the cut lands on an empty ground) or `none`.

Units: `demo.at`, caption `s` and `e`, and `marks` are seconds from the scene's start; `clip.from` is frames;
`x`, `y` run 0-1 across the screenshot. `hot` is words (case matters) in `say`, `title`, `quote`, but an index
from 0 in `bars`, `strip`. Files are paths inside `public/`. A demo step's `image` swaps the screenshot. `STYLE`
also takes `hot: "ink" | "bar" | "under"`, `reveal: "rise" | "track"` and `energy: "calm" | "sharp" | "playful" | "hype"`. The board may export `BPM`, `SNAP = true`
(scenes round to whole beats), `CAPTIONS` (words on the film's clock, over everything) and `OVER` (one layer
above every scene: `({ f, scene, sf, W, H, box, at }) => ...`, where `at("3.land")` is a frame).

**Every piece has at least one `own` scene or one subject-specific link between scenes** (like the caret that
opens into the film). Without it, it is a template, and people can tell. Write it in the board. `f` is 0 when its
content starts, `box` is where it is safe to read, and every part given `out` leaves on time:
```tsx
import { Draw, Own, Rise } from "./kit"; // also Wipe, Stagger, Drift, Follow, Highlight, Lines, Odometer, EASE, DUR, dur, landed, mix, spring, track, fit
const Route: React.FC<Own> = ({ f, style, box, out, H }) => (
  <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h }}>
    <svg viewBox={`0 0 ${box.w} ${box.h}`} style={{ position: "absolute", inset: 0 }}><Draw f={f} at={4} out={out} d={`M0 ${box.h * 0.7} L${box.w} ${box.h * 0.3}`} stroke={style.accent} width={10} /></svg>
    <div style={{ position: "absolute", left: 0, bottom: 0 }}><Rise f={f} at={14} out={out} text="412 km, one charge" face={style.display} size={H * 0.12} /></div>
  </div>
); // in SCENES: { kind: "own", seconds: 3, render: Route, marks: { land: 0.6 } }
```

## Step 5: Look, then time
`npm run sheet` makes `out/sheet.jpg` without a render: every scene mid-entrance, settled and leaving, and two
frames inside each push or plate. A wrong board stops with the scene and the reason; scenes too short to read
are warnings: fix both. Close up: `node <skills>/cinematic-film/scripts/stills.mjs --full 3.land 4.settled+0.2`. Per scene:
is anything cropped or off its edge? Is there one focal point? Is the frame before a cut empty? Show the sheet.

## Step 6: Sound
Motion without sound feels unfinished. `npm run marks` names every moment: `3` (scene 3 starts), `3.in` (its
push has arrived), `3.land` (its main thing comes to rest), `3.settled`, `3.out`, `3.end`, `2.typed`, and by letter
`4.stepA` (a count's first multiplication), `5.clickB`, `6.itemC`. Write `sound.json` with the names, so a change
of timing moves the sound with it: `{"cues": [{"s": "thump", "at": "frames.land"}, {"s": "rise", "at": "5-0.7", "to": "5"}]}`,
then `npm run sound` and `AUDIO = "audio/mix.wav"` (after a change of timing, run both again). Sounds: `tick`, `cloth`,
`thump`, `impact`, `rise`, `note`, `pad`, `room`. Hits go on `.land`, never before it. Six to twelve in 15 s. No whoosh on every move.

## Step 7: Render and check
Timing in doubt: `npm run draft` (half size), or one scene: `npx remotion render src/index.ts Film out/s4.mp4 --frames=<from>-<to>`
(mark seconds x FPS). Then `npm run render`, once, and `python3 <film-finish skill>/scripts/slop_check.py out/film.mp4 --kind motion`.
Tell the user what each scene says, where every number came from, and what you could not check (you can't hear it or watch it move).
