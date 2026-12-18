# Production: files, voice, beats, sound, variants

## The project
```
<ad-name>/
  script.json        the narration, one entry per line, hook lines tagged by variant
  beats.json         every visual event + the music plan + the sound effects (one source of truth)
  render_all.sh      renders out/ad_<V>.mp4 and a cover frame per variant
  src/
    timeline.json    written by voice.py: each line's start/end per variant (don't edit)
    timeline.ts      the clock: lines + beats → frames per variant (don't edit)
    story.ts         shape, BRAND, HOOK_TITLES, camKeys(t)
    Ad.tsx           the drawing
    Root.tsx         one composition per variant: Ad-A, Ad-B, Ad-C
    kit/             story-animator's kit + ad.tsx (the ad parts)
  public/audio/      narration_<V>.mp3, sfx/, music_<V>.wav, mix_<V>.wav
```
Set up: copy `story-animator/template`, copy `story-ads/template` over it, remove `src/Film.tsx`,
`npm install`.

## script.json → voice.py
```json
{
  "provider": "sarvam",
  "voice": "aditi_en_stories",
  "model": "bulbul:v4-flash",
  "language": "en-IN",
  "pace": 1.0,
  "lines": [
    {"k": "hookA", "text": "Every morning at five, Priya's alarm goes off.", "pause": 0.3, "variant": "A"},
    {"k": "hookB", "text": "Priya's cat has three ways to wake her up.", "pause": 0.6, "variant": "B"},
    {"k": "mon", "text": "Monday: the paw.", "pause": 0.9},
    {"k": "cta", "text": "Tap to get twenty percent off.", "pause": 0}
  ]
}
```
- `pause` is the silence AFTER the line, in seconds: this is where gags play out (a crash, a reaction).
  Change pauses freely: re-running costs nothing because voiced lines are cached by text and voice.
- Hook lines carry `"variant"`; all other lines are shared. Variant names become `Ad-A`, `Ad-B`...
- `python3 <skills>/story-animator/scripts/voice.py script.json` prints every line's frames per variant.
- Providers:
  - **sarvam**: `SARVAM_API_KEY`. Bulbul v4 Flash personas (`aditi_en_stories`, `chandrika_en_stories`,
    `ishita_en_stories`, `nupur_en_kids`, `ritu_en_reels`, `simran_en_narration`... see
    docs.sarvam.ai → Text to speech → Voices). Languages via `language` (`en-IN`, `hi-IN`, `ta-IN`,
    `ml-IN`...). Pace 0.5–2.0. Pricing per character (check sarvam.ai/apis/text-to-speech).
  - **elevenlabs**: `ELEVENLABS_API_KEY`, `voice` = a voice_id, model default `eleven_v3`.
  - **say**: macOS voices (`Samantha`, `Daniel`, `Moira`...), free; good for animatics and timing.
- Names: spell them the way the voice should say them ("Priya", "Bree-ko" if needed) and keep the
  caption text in the real spelling by editing `src/timeline.json` text only if they differ.

## beats.json
```json
{
  "tail_s": 1.6,
  "beats": {
    "clock": {"A": "hookA+0.05"},
    "crash": "tue.e+0.5",
    "reveal": "then+0.85",
    "end": "brand-0.25"
  },
  "music": {"bpm": 108, "key": "D", "seed": 4, "gain_db": -18,
            "sections": [{"from": "start", "to": "mon-0.1", "mood": "curious", "variants": {"C": "warm"}},
                         {"from": "crash", "to": "wed-0.15", "mood": "stop"}]},
  "sfx": [{"file": "crash", "at": "crash", "gain_db": 0}],
  "sfx_bus_db": -16
}
```
- **Time expressions:** `start`, `end`, `<line>` (its start), `<line>.e` (its end), `<beat>`, each with
  an optional `+s`/`-s` offset in seconds. A beat that's a `{variant: expr}` map exists only in those
  variants (`t.B.clock` is `null` elsewhere).
- `tail_s`: how long the end card holds after the last word.
- `voice_start_s`: when the narration starts (default 0.1 s; the picture and the sound both read it).
  Ads never begin with a silent lead-in. Give each hook a sound at frame 0 with a per-variant beat,
  e.g. `"a0": {"A": "start"}` and `{"file": "thud", "at": "a0"}`.
- In `Ad.tsx`: `t.B.crash` (frame), `t.L.mon.s` / `t.L.mon.e`, `t.after(f, "crash")`, `t.span(f, "fall", "crash")`.
- Lead the word: a visual change starts 2–6 frames before its word; an impact can land on the word,
  its sound effect just after it.

## The ad kit (`src/kit/ad.tsx`)
| Part | Use |
|---|---|
| `safeArea(w, h)`, `safeX(sa, y)` | the platform-safe area for text and product (9:16: y 288–1248, x 192–888, x 300–780 below y 840) |
| `frameTransform(cam, w, h, shake)` | camera for a world drawn in the film's own pixels (1080 × 1920) |
| `shake(f, at, dur, amp)` | screen shake for one big impact |
| `HookTitle` | the sound-off hook at the top; `*word*` gets the accent colour |
| `AdCaptions` + `wordsOf` | word-highlighted captions from line timings (`t.words`) |
| `EndCard` + `Brand` | wipe-in brand card: logo or wordmark, tagline, pulsing CTA, note |
| `PhoneFrame` | a phone; draw the app screen as its children |
| `Impact`, `SpeedLines`, `SweatDrop`, `Exclaim`, `Bubble`, `Zzz` | comic marks |
Plus story-animator's kit: `camera()`, `ramp/eio/eout/eback/wobble/blink`, `Face`, `Glow`, and
`kit/acting.tsx`: `spring`, `keyed`, `take`, `lag`, `follow`, `windUp`, `BoilFilter`, `readFrames`.

**Characters:** one component per character with props (pose, mood, facing, squash), reused in
every shot. Copy Miso the cat from `examples/brekko/src/Ad.tsx` when a pet helps; draw people as a
big-headed, simple shape with expressive eyes (see `Priya` there).

**The product:** one component, drawn once, in brand colours, with its name visible, and an
"active" state (screen lights, pouring, a tick mark) for the turn.

## Sound
- `python3 <skills>/story-ads/scripts/ad_audio.py` resolves `beats.json` per variant, makes the music
  (`story-animator/scripts/music.py`, moods: warm, playful, mischief, curious, tense, sad, magic,
  triumph, lullaby, sting, stop), places effects (`sfx.py`: pop, boop, tick, ding, ping, chime,
  sparkle, kaching, whoosh, swoosh_up, slide_up, slide_down, zip, boing, thud, bonk, crash, squeak,
  honk, scratch, drumroll, nom, snore, tweet, heart, tada, wah), and mixes with `mix.py`.
- A `stop` section is silence for a punchline. A `sting` is the ending flourish.
- **Levels:** `ad_audio.py` prints how far the music and effects sit under the voice. Aim for 12–15 dB.
  Short ads with many effects need lower gains: start at music `gain_db` −18 to −20 and `sfx_bus_db`
  −16 to −18, then adjust by the printed number (Brekko, 36 s, ended at −9 / −9; the 16 s starter at −20 / −18).
  A quieter voice (macOS `say`) needs the background lower still.
- Prefer ElevenLabs music or SFX only when the user wants them and accepts the cost: put the files in
  `public/audio/` and reference them by path in `beats.json`.

## Rendering
- `./render_hooks.sh` → `out/hook_<V>.mp4` (each opening up to 1.2 s into the first body line) and
  `out/hooks_reel.mp4` (all of them back to back) for a quick yes/no on the hooks.
- `./render_all.sh` → `out/ad_<V>.mp4` + `out/ad_<V>_cover.png` (frame 20) per variant.
- One still while building: `npx remotion still src/index.ts Ad-A out/check.png --frame=300`.
- Other shapes: change `SHAPE` in `story.ts`, re-frame the camera keys (the visible world changes),
  check `safeArea` placement, render again. Never just crop a finished render.
