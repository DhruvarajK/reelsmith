# From voice to frames: the clock

One clock runs the film: `src/timeline.ts`. You never edit it and you never type a frame number.

## The three files it reads
| File | Who writes it | What it holds |
|---|---|---|
| `src/timeline.json` | `voice.py` | each voiced line's start and end in seconds |
| `src/lips.json` | `voice.py` | how open the mouth is, 30 times a second, for each line |
| `beats.json` | you | the visual events, the tail, the music plan and the sound effects |

Voice a line again and the whole film re-times itself: picture, captions, mouths and sound.

## Beats
```json
{ "voice_start_s": 0.3, "tail_s": 1.8,
  "beats": { "land": "start+0.4", "sulk": "miss+0.5", "see": "down-0.2", "pat": "down+1.4" } }
```
A beat is a **time word**: `start`, `end`, a line (`miss`), a line's end (`miss.e`) or another beat,
with an offset in seconds (`+0.5`, `-0.2`). Name a beat for what happens, not for when.
- **Lead the word.** A change starts 2 to 6 frames before its word (`-0.1` to `-0.2`). An impact, a
  lightning flash or a reveal lands on the word.
- `voice_start_s` is where the narration starts. Keep it at 0.3 or less: the picture opens at its
  peak and the voice follows at once.
- `tail_s` is the hold after the last word: at least 1.5 s, 2 s when the last line must sink in.
- The film's length is the last word plus the tail. For an exact length, change the script or the
  pauses, not the picture.

## In code
```ts
const t = timeline();          // timeline("B") is hook variant B of an ad
t.L.miss.s  t.L.miss.e         // a line's first and last frame
t.B.sulk                       // a beat's frame
t.at("see+0.4")                // any time word
t.span(f, "rain", "see")       // 0..1 across a stretch        t.after(f, "see")  frames since a time
t.talk(f, "miso")              // 0..1 mouth for that speaker   t.speaking(f, "miso")  true while they speak
t.words  t.subs                // for Subtitles and captions    t.durationFrames  for Root.tsx
```
- A name that does not exist stops the build and lists the names that do. Fix the name.
- In an ad with several hooks, a beat or a line that one variant does not have is `Infinity`: it never
  happens there, so `f >= t.B.shout` is simply false. Ask with `t.has("shout")` when the picture
  must differ.
- `shots()` takes the same words: `{ at: "see-0.2", frame: ... }` with `at: t.at` in its options.
- Tie a frame-0 pose to the clock too: `arc(f, -t.B.land, t.B.land, ...)` puts the top of a jump on frame 0.

## Speakers
A line a character says gets `"who": "miso"` in `script.json`. `t.talk(f, "miso")` then opens only that
mouth, from the real recording. Lines without `who` are the narrator: no mouth moves.

## Subtitles
`<Subtitles f={f} words={t.words} width={W} height={H} />`. It pages the exact spoken words into
lines of at most 42 characters, two rows at most, and holds a page through a short pause. Never
type subtitle text or times by hand.

## The world's size
The world is drawn in the film's own pixels: 1920 × 1080 for 16:9, 1080 × 1920 for 9:16, 1080 × 1350
for 4:5. A framing is `[centreX, centreY, zoom]` in those pixels, or a box from the cast
(`catBox(...).face`). At zoom `z` you see `width / z` by `height / z` of the world. To make the same
story in another shape, lay the world out again for that shape: a vertical frame wants the subject
bigger and things stacked, not a crop of the wide one.

## Looking at times
`npm run sheet -- start land miss+0.3 see pat+0.4 end-0.5` renders those frames into `out/sheet.jpg`
from one bundle and one browser. The same words work everywhere: in `beats.json`, in `shots()`, in the
sheet and in the sound plan. `--pairs` adds the frame 0.2 s before and after each time; `--comp Ad-B`
picks a composition; a file name first (`out/turn.jpg`) names the sheet.
