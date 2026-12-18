#!/usr/bin/env python3
"""Build the sound for every variant of a story ad: music from a mood plan, comic effects on the
beats, the voice on top. Uses the SAME beat sheet as the picture (beats.json), so the effects land
on the frames the animation uses, for every hook variant.

usage (inside the ad project):  python3 <story-ads>/scripts/ad_audio.py [beats.json]
needs: src/timeline.json (from voice.py) and public/audio/narration_<V>.mp3
writes: public/audio/music_<V>.wav, public/audio/audio_cues_<V>.json, public/audio/mix_<V>.wav
        (and the effect library in public/audio/sfx/ the first time)

beats.json:
{
  "tail_s": 1.6,                                    # seconds after the last word (the end card hold)
  "beats": {"crash": "tue.e+0.85", "clock": {"A": "hookA+0.05"}, ...},
  "music": {"bpm": 108, "key": "D", "seed": 4, "gain_db": -6,
            "sections": [{"from": "start", "to": "mon", "mood": "curious", "variants": {"C": "warm"}}, ...]},
  "sfx": [{"file": "crash", "at": "crash", "gain_db": 0}, ...],    # names from sfx.py --list, or a path
  "sfx_bus_db": -7
}
Set "voice_start_s" (default 0.1) to move the narration's start; src/timeline.ts reads the same value.
Time expressions: start | end | <line> | <line>.e | <beat>, each with an optional +s / -s offset.
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SA = os.path.normpath(os.path.join(HERE, "..", "..", "story-animator", "scripts"))
FPS = 30
beats_path = sys.argv[1] if len(sys.argv) > 1 else "beats.json"
cfg = json.load(open(beats_path))
# The voice starts this many seconds in (ads: 0.1 s, so the first word lands at once). Same rule as src/timeline.ts.
OFFSET = round(cfg.get("voice_start_s", 0.1) * FPS)
T = json.load(open("src/timeline.json"))
os.makedirs("public/audio", exist_ok=True)

if not os.path.isdir(SA):
    sys.exit(f"Can't find the story-animator scripts at {SA}. Install both skills side by side.")
if not os.path.exists("public/audio/sfx/pop.wav"):
    subprocess.run([sys.executable, os.path.join(SA, "sfx.py"), "public/audio/sfx"], check=True)

fr = lambda sec: OFFSET + round(sec * FPS)
all_keys = {r["k"] for rows in T.values() for r in rows}


def make_resolver(v):
    rows = T[v]
    L = {r["k"]: (fr(r["s"]), fr(r["e"])) for r in rows}
    dur = fr(rows[-1]["e"]) + round(cfg.get("tail_s", 1.5) * FPS)

    def resolve(expr, depth=0):
        m = re.match(r"^([A-Za-z0-9_]+)(\.e)?([+-]\d+(?:\.\d+)?)?$", expr.strip())
        if not m:
            sys.exit(f'Bad time expression "{expr}"')
        name, is_end, off = m.groups()
        if name == "start":
            base = 0
        elif name == "end":
            base = dur
        elif name in L:
            base = L[name][1] if is_end else L[name][0]
        elif name in cfg.get("beats", {}) and depth < 8:
            d = cfg["beats"][name]
            e = d if isinstance(d, str) else d.get(v)
            base = None if e is None else resolve(e, depth + 1)
        elif name in all_keys:
            return None
        else:
            sys.exit(f'Unknown line or beat "{name}" in "{expr}"')
        return None if base is None else base + round(float(off or 0) * FPS)
    return resolve, dur


for v in T:
    resolve, dur = make_resolver(v)
    sec = lambda frames: round(frames / FPS, 3)
    length = sec(dur)
    # music
    music = cfg.get("music")
    cues = {"duration": length, "voice": {"file": f"narration_{v}.mp3" if v != "main" else "narration.mp3", "start": OFFSET / FPS}}
    if music:
        sections = []
        for s in music["sections"]:
            a, b = resolve(s["from"]), resolve(s["to"])
            if a is None or b is None or b <= a:
                continue
            sections.append({"from": sec(a), "to": sec(b), "mood": s.get("variants", {}).get(v, s["mood"])})
        plan = {"length": length, "bpm": music.get("bpm", 100), "key": music.get("key", "C"), "seed": music.get("seed", 1), "sections": sections}
        pp = f"public/audio/music_plan_{v}.json"
        json.dump(plan, open(pp, "w"), indent=1)
        subprocess.run([sys.executable, os.path.join(SA, "music.py"), pp, "--out", f"public/audio/music_{v}.wav"], check=True, capture_output=True)
        cues["music"] = {"file": f"music_{v}.wav", "gain_db": music.get("gain_db", -8)}
    # effects
    fx = []
    for s in cfg.get("sfx", []):
        at = resolve(s["at"])
        if at is None:
            continue
        name = s["file"]
        path = name if name.endswith((".wav", ".mp3")) else f"sfx/{name}.wav"
        fx.append({"file": path, "at": sec(at), "gain_db": s.get("gain_db", 0)})
    if fx:
        cues["sfx"] = fx
        cues["sfx_bus_db"] = cfg.get("sfx_bus_db", -8)
    cp = f"public/audio/audio_cues_{v}.json"
    json.dump(cues, open(cp, "w"), indent=1)
    r = subprocess.run([sys.executable, os.path.join(SA, "mix.py"), cp, "--out", f"public/audio/mix_{v}.wav"], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stdout + r.stderr)
    print(f"variant {v}: {length:.1f}s, {len(fx)} effects | " + " ".join(l.strip() for l in r.stdout.splitlines() if l.strip()))
