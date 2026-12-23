#!/usr/bin/env python3
"""Build the sound for every hook variant of a story ad: music from a mood plan, effects on the beats,
the voice on top, mastered. It reads the SAME beat sheet as the picture (beats.json), so the effects
land on the frames the animation uses.

usage (inside the ad project):  python3 <story-ads>/scripts/ad_audio.py [beats.json]
needs:  src/timeline.json and public/audio/narration_<V>.mp3, from voice.py
writes: public/audio/mix_<V>.wav, music_<V>.wav, audio_cues_<V>.json per variant

This is story-animator's sound.py with the ad level: music and effects sit 13 dB under the voice (a
story uses 15), because in an ad the comic effects are part of the joke. Everything else, the
beats.json format included, is documented in <story-animator>/scripts/sound.py:
  "music": {"bpm", "key", "seed", "sections": [{"from", "to", "mood", "variants"?}], "hits": [beats]}
  "sfx":   [{"file": "crash", "at": "crash"}, {"file": "whoosh_in", "peak_at": "reveal", "gain_db": -4}]
  optional "gap_db", "sfx_bus_db", "duck_db", "room_tone_db"
It prints, per variant, what the mix measured: the voice, the music and how far it ducks, the effects
bus, how far the background sits under the voice, and the master (-14 LUFS, true peak -1 dB).
"""
import os, subprocess, sys

GAP_DB = "13"
sound = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "story-animator", "scripts", "sound.py"))
if not os.path.exists(sound):
    sys.exit(f"Can't find {sound}. Install the story-animator skill beside story-ads.")
args = sys.argv[1:]
sys.exit(subprocess.run([sys.executable, sound, *args, *([] if "--gap" in args else ["--gap", GAP_DB])]).returncode)
