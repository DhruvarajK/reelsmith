# Production: files, voice, beats, sound, variants

## The project
```
<ad-name>/
  script.json        the narration, one entry per line, hook lines tagged by variant
  beats.json         every visual event + the music plan + the sound effects (one source of truth)
  render_all.sh      one bundle, then out/ad_<V>.mp4 and a cover frame per variant (--draft: small and fast)
  render_hooks.sh    one bundle, then the hooks only and a reel of them
  src/
    timeline.json    written by voice.py: each line's start/end per variant (don't edit)
    lips.json        written by voice.py: the mouth for each line (don't edit)
    timeline.ts      the clock: lines + beats → frames per variant (from story-animator; don't edit)
    story.ts         shape, BRAND, HOOK_TITLES, the palette
    Ad.tsx           the ad: poses, shots, the world, the text
    Root.tsx         one composition per variant: Ad-A, Ad-B, Ad-C
    kit/             story-animator's kit: cast, cinema, camera, acting, text, ad
  public/audio/      narration_<V>.mp3, sfx/, music_<V>.wav, mix_<V>.wav
```
Set up: copy `story-animator/template`, copy `story-ads/template` over it, remove `src/Film.tsx`,
`npm install`, `npm pkg set config.skills="<skills>"`.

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
- A line a character says carries `"who": "bean"`; `t.talk(f, "bean")` then moves that mouth from the
  recording. Lines without `who` are the narrator.
- `python3 <skills>/story-animator/scripts/voice.py script.json` prints every line's times per variant.
  Add `--provider say` for a free draft without touching the file.
- Providers:
  - **sarvam**: `SARVAM_API_KEY`. Bulbul v4 Flash personas (`aditi_en_stories`, `chandrika_en_stories`,
    `ishita_en_stories`, `nupur_en_kids`, `ritu_en_reels`, `simran_en_narration`... see
    docs.sarvam.ai → Text to speech → Voices). Languages via `language` (`en-IN`, `hi-IN`, `ta-IN`,
    `ml-IN`...). Pace 0.5–2.0. Pricing per character (check sarvam.ai/apis/text-to-speech).
  - **say**: macOS voices (`Samantha`, `Daniel`, `Moira`...), free; good for animatics and timing.
  - **elevenlabs** (an option): `ELEVENLABS_API_KEY`, `voice` = a voice_id.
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
  "music": {"bpm": 108, "key": "D", "seed": 4, "hits": ["crash", "reveal"],
            "sections": [{"from": "start", "to": "mon-0.1", "mood": "curious", "variants": {"C": "warm"}},
                         {"from": "crash", "to": "wed-0.15", "mood": "stop"}]},
  "sfx": [{"file": "crash", "at": "crash"}, {"file": "whoosh_in", "peak_at": "reveal"}]
}
```
- **Time expressions:** `start`, `end`, `<line>` (its start), `<line>.e` (its end), `<beat>`, each with
  an optional `+s`/`-s` offset in seconds. A beat that's a `{variant: expr}` map exists only in those
  variants. Elsewhere it never happens: `t.B.clock` is `Infinity`, so `f >= t.B.clock` is false and
  `ramp(f, t.B.clock, ...)` stays 0. Ask with `t.has("clock")`. A misspelled name stops the build.
- `tail_s`: how long the end card holds after the last word.
- `voice_start_s`: when the narration starts (default 0.1 s; the picture and the sound both read it).
  Ads never begin with a silent lead-in. Give each hook a sound at frame 0 with a per-variant beat,
  e.g. `"a0": {"A": "start"}` and `{"file": "thud", "at": "a0"}`.
- In `Ad.tsx`: `t.B.crash` (frame), `t.L.mon.s` / `t.L.mon.e`, `t.at("crash+0.3")`, `t.after(f, "crash")`,
  `t.span(f, "fall", "crash")`, `t.hookEnd` (where the shared body starts), `t.talk(f, who)`.
- Lead the word: a visual change starts 2–6 frames before its word; an impact can land on the word,
  its sound effect just after it.

## The kit
| Part | Use |
|---|---|
| `Person`, `Cat`, `Blob` (`kit/cast.tsx`) | lit characters that turn, blink, talk and stand on a shadow; `personBox()` etc. give the face and the hands for framing and props |
| `pose`, `walk`, `arc`, `spring`, `EASE` (`kit/acting.tsx`) | poses on beats, planted feet, hops, weight, curves by role |
| `World`, `Plane`, `Cel`, `ContactShadow`, `CastShadow`, `Pool`, `FilmFrame` (`kit/cinema.tsx`) | one light, planes, lit shapes, shadows, grain |
| `shots`, `push`, `pan`, `to` (`kit/camera.ts`) | hard-cut shots with at most one move each, in the film's own pixels |
| `SAFE`, `safeArea(w, h)`, `safeX(sa, y)` (`kit/text.tsx`) | where text and the product may sit (9:16: y 288–1248, x 90–990, x 120–960 below y 840) |
| `HookTitle` | the sound-off hook at the top; `*word*` gets the accent colour; still once it lands |
| `AdCaptions` | word-highlighted captions from `t.words`, paged by clause, Nunito 800 |
| `EndCard` + `Brand` | the brand card: logo or wordmark, tagline, one CTA pressed once, a note |
| `PhoneFrame` | a phone; draw the app screen as its children |
| `Impact`, `SpeedLines`, `SweatDrop`, `Exclaim`, `Bubble`, `Zzz`, `shake()` | comic marks and one screen shake for the big hit |

**Characters:** start from the cast and restyle it (`style={{ top: "#f5b82e", hairStyle: "bob" }}`,
`age="child"`, `hold={<a cup>}`). A character of your own is one component built from `Cel` shapes
and a `Face`, reused in every shot. Size the hero so the face is at least 250 px wide in the close shots.

**The product:** one component, drawn once, in brand colours, with an "active" state for the turn
(a screen lights, a tick appears, an arm goes up). A `Blob` with the product's one recognisable
detail on its front is the quick way; its name is on the end card and in the captions.

## Sound
- `python3 <skills>/story-ads/scripts/ad_audio.py` resolves `beats.json` per variant, makes the music
  (`story-animator/scripts/music.py`, moods: warm, playful, mischief, curious, tense, sad, magic,
  triumph, lullaby, sting, stop), places effects (`sfx.py`: pop, boop, tick, ding, ping, chime,
  sparkle, kaching, whoosh, swoosh_up, slide_up, slide_down, zip, boing, thud, bonk, crash, squeak,
  honk, scratch, drumroll, nom, snore, tweet, heart, tada, wah), and mixes with `mix.py`.
- A `stop` section is silence for a punchline. A `sting` is the ending flourish.
- **Levels:** you do not set them. `ad_audio.py` solves the music and effects to 13 dB under the voice, ducks
  them while someone speaks, and masters to -14 LUFS, true peak -1 dB; it prints what it measured. Use a
  cue's own `gain_db` only to make one effect stand out. `hits` are beats the music must land on;
  `peak_at` puts a sound's loudest moment on a beat. New effects: `notify`, `whoosh_in`, `riser`, `sub_hit`,
  `record_scratch` (`sfx.py --list`).
- Prefer ElevenLabs music or SFX only when the user wants them and accepts the cost: put the files in
  `public/audio/` and reference them by path in `beats.json`.

## Rendering
- `./render_hooks.sh` → `out/hook_<V>.mp4` (each opening up to 1.2 s into the first body line) and
  `out/hooks_reel.mp4` (all of them back to back) for a quick yes/no on the hooks. `--draft` renders
  them small for your own check.
- `./render_all.sh --draft` → `out/draft_<V>.mp4`: a third of the size, for timing and acting only.
  Never deliver a draft.
- `./render_all.sh` → `out/ad_<V>.mp4` + `out/ad_<V>_cover.png` (frame 0) per variant, from one bundle.
- Stills while building: `npm run sheet -- --comp Ad-A start reveal+0.3 end-1` → `out/sheet.jpg`. It
  reuses the last bundle until a source file changes.
- Other shapes: change `SHAPE` in `story.ts`, lay the shots out again (the world is in the film's own
  pixels), check the safe area, render again. Never just crop a finished render.
