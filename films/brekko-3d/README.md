# Brekko 3D: the 5 a.m. alarm

The Brekko demo story ad (a fictional smart cat feeder) remade as a 3D film with the
cinematic-film skill, keeping story-ads' script, three hooks, voice and sound.

- Same script, beats and Sarvam voice as `films/brekko` (the voice lines come from its cache: 0 characters billed).
- One world (`src/world.ts`): a bedroom before dawn, Priya, Miso, the Brekko feeder, a wall lamp, blue window
  light, and a sunrise that warms the room at "Priya gets her mornings back".
- One line per shot (`src/shots.ts`), the edit per variant in `src/story.ts` (`CUTS`), overlays in `src/Ad.tsx`
  (hook title, word captions, an end card over the last shot).

## Make it
```bash
python3 ../../skills/story-animator/scripts/voice.py script.json   # timings (cached voice)
python3 ../../skills/story-ads/scripts/ad_audio.py                 # public/audio/mix_<V>.wav
bash stills.sh Ad-A 12 175 250 420                                 # look at frames first
HOOKS_ONLY=1 ./render_all.sh                                       # out/hooks_reel.mp4, for approval
./render_all.sh                                                    # out/ad_A.mp4, ad_B.mp4, ad_C.mp4
```
`render_all.sh` renders each hook once and the shared body once (it is identical in every variant
after "Monday: the paw."), then joins them and lays each variant's mix under it.
