# Voice, music and sound effects

`scripts/voice.py` makes the voice. `scripts/sound.py` then builds everything else from `beats.json`:
a score and effects made in code (`music.py`, `sfx.py`), mixed and mastered (`mix.py`). Nothing here
needs a licence or a credit.
```bash
python3 <skill>/scripts/voice.py script.json --provider say   # draft; drop the flag for the real voice
python3 <skill>/scripts/sound.py                               # reads beats.json, writes public/audio/mix.wav
```
Then set `audio: "audio/mix.wav"` in `src/story.ts` (`STORY.audio`). `<skill>` is the story-animator
folder inside the one you set with `npm pkg set config.skills="<folder holding the skills>"`.

## Voices
| Provider | Use it for | Needs |
|---|---|---|
| `sarvam` (default) | The real voice. Indian English and ten Indian languages, personas made for stories and ads | `SARVAM_API_KEY` in the environment or a `.env` in or above the project |
| `say` | Every draft and animatic. Free, instant, on any Mac | nothing |
| `elevenlabs` | Optional: a voice the user already owns there | `ELEVENLABS_API_KEY`, a `voice_id` |

**Draft with `say`, pay once.** `python3 voice.py script.json --provider say` gives line times close
to the real voice's (the Mac voice is slowed to match), so you can cut stills against it and fix the
script before the real take. The real voice re-times everything by itself: no frame number is typed.
Takes are cached per line (`public/audio/lines/`): changing one line pays for one line.

### Sarvam
- Model `bulbul:v4-flash` (the default here). Personas are named `<name>_<language>_<style>`:
  `aditi_en_stories`, `varun_en_ads`, `neha_en_latenight`, `sunny_en_social`. `language` is a code
  such as `en-IN`, `hi-IN`, `ta-IN`, `ml-IN`. A persona from another model is refused with the list
  of valid ones. Check docs.sarvam.ai (Text to Speech → Voices) for the catalog and for a newer Bulbul.
- `pace` 0.5–2.0 (stories 0.9–1.0, ads 1.0–1.1), `temperature` 0.01–1.0 (higher = more acting),
  `pitch` −0.5–0.5. One line is at most 2,500 characters.
- It reads everything aloud: no `[softly]` tags, no stage directions. Write a hard name the way it
  sounds ("What A I") and put the real spelling in `"caption"`.
- Tell the user the cost before the real take: Sarvam bills by characters (see their pricing page).

### ElevenLabs (optional)
`"provider": "elevenlabs"`, `"voice": "<voice_id>"`, model `eleven_v3` (set `"model"` if a newer one
exists). Direction tags like `[warm]` work here only. The free plan has no commercial licence.

## A cast
One narrator is `"voice"` at the top of `script.json`. For characters who speak, name a cast and tag
the lines:
```json
{"cast": {"narr": {"sarvam": "aditi_en_stories", "say": "Samantha", "pace": 0.95},
          "boss": {"sarvam": "varun_en_ads", "say": "Daniel", "fx": "phone"}},
 "lines": [{"k": "ring", "who": "boss", "text": "Where is the report?", "pause": 0.4},
           {"k": "sigh", "who": "narr", "text": "It was in the cat.", "pause": 0.9}]}
```
`fx` is `phone`, `radio`, `hall` or `monster`. A negative `pause` lets the next line cut in early.
A line needs `"who"` for that character's mouth to move (`t.talk(f, who)`).
Two or three voices at most; each must sound different in the first word.

## What `voice.py` writes and prints
- `public/audio/narration.mp3` (or `narration_<V>.mp3` per hook variant): every line trimmed, faded
  at both ends and set to the same loudness.
- `src/timeline.json`: `{"main": [{"k", "text", "s", "e", "who"}]}`, seconds inside the narration.
  Every picture time comes from here.
- `src/lips.json`: `{"hz": 30, "k": {"<line>": [0..1, ...]}}`, how open the mouth is, 30 values a
  second from the start of each line. Drive the speaker's jaw with it, one or two frames early.
- It prints each line's seconds, frames and words per second, the overall pace and the share of
  pauses. Aim for 1.8–2.6 words/s. A line far slower than the rest usually has a comma to cut.

## Music (the `music` part of `beats.json`)
```json
"music": {"bpm": 84, "key": "D", "seed": 3,
          "sections": [{"from": "start", "to": "rain", "mood": "curious"},
                       {"from": "rain", "to": "see-0.4", "mood": "sad"},
                       {"from": "see-0.4", "to": "see", "mood": "stop"},
                       {"from": "see", "to": "end", "mood": "magic"}],
          "hits": ["see"]}
```
- Moods: `warm`, `playful`, `mischief`, `curious`, `tense`, `sad`, `magic`, `triumph`, `lullaby`,
  `sting` (an ending flourish), `stop` (silence for the turn or a punchline).
- Each section plays a two-bar tune that repeats and varies, is stretched a few percent to end on a
  whole bar, and resolves when silence follows. On every beat named in `"hits"` a bar line, a chord
  change and an accent land together.
- Change the mood where the story changes, not on a timer. Another `seed` gives another tune.
- A finished track works too: `"music": {"file": "public/audio/track.mp3"}`.

## Sound effects (the `sfx` part of `beats.json`)
`"sfx": [{"file": "thud", "at": "land"}, {"file": "whoosh_in", "peak_at": "see", "gain_db": -4}]`
- `python3 sfx.py --list` prints every effect, its length, where its peak is and what it is for.
- One per story moment. A hit (`thud`, `crash`, `sub_hit`, `pop`) peaks at its start: place it with
  `"at"`. A build (`whoosh_in`, `riser`, `drumroll`) peaks near its end: place it with `"peak_at"`, and
  it starts early so the peak lands on the cut. On the frame, never more than one frame early; up to 3 late is fine.
- **Never land an effect on a key word.** Move it just before or after.
- The effects bus sits at ONE default level (−12 dB against the voice) in every script. Use a cue's
  `gain_db` for one effect; change `sfx_bus_db` only if every effect is wrong.

## The mix
`sound.py` writes `public/audio/audio_cues.json` and runs `mix.py` on it (edit that file and run
`python3 mix.py public/audio/audio_cues.json` for a manual mix). It measures instead of guessing:
- music and effects together are set **15 dB under the voice** for a story (`gap_db`; ads use 13);
- the music dips about 5 dB while the voice speaks and comes back in a third of a second;
- a very quiet room tone fills the gaps, so silence is not digital black;
- the master is **−14 LUFS, true peak −1 dB**, made in two passes so the level is set, not squashed.

It prints what it measured:
```
voice -16 LUFS (was -17.2, +1.2 dB) | music -10.0 dB, ducks 4.5 dB under speech | effects bus -12 dB | background sits 15.0 dB under the voice (target 15) | room tone -62 LUFS
master -14.0 LUFS integrated (target -14), true peak -1.5 dBTP (limit -1), linear gain +2.1 dB -> public/audio/mix.wav
```
"Background" is the average level of music and effects over the whole film, against the speech level.
A `note:` line says what the script changed to hit the gap (for example, the effects bus lowered
because the effects alone were too loud: trim the loudest cue's `gain_db` instead).
A `WARNING` line means a target was missed and says why. If the narration is longer than `duration`,
it stops and tells you the length the film needs. The film plays the mix, never the raw narration.
You can't hear the result: report these numbers and ask the user to listen once on a phone speaker.
