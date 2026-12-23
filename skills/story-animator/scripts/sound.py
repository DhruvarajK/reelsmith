#!/usr/bin/env python3
"""Build the sound of a film from its beat sheet: music from a mood plan, effects on the beats, the
voice on top, mastered. It reads the SAME beats.json as the picture, so an effect lands on the frame
the animation uses, for a story and for every hook variant of an ad.

usage (inside the project):  python3 sound.py [beats.json] [--gap 15]
needs:  src/timeline.json and public/audio/narration.mp3 (narration_<V>.mp3 per variant), from voice.py
writes: public/audio/mix.wav, music.wav, audio_cues.json   (mix_<V>.wav ... when there are variants)
        and the effect library with its index.json in public/audio/sfx/ the first time

beats.json:
{
  "voice_start_s": 0.1,                             # when the narration starts; the picture reads the same value
  "tail_s": 1.8,                                    # seconds after the last word
  "beats": {"crash": "tue.e+0.85", "clock": {"A": "hookA+0.05"}, "open": 0.4, ...},
  "music": {"bpm": 96, "key": "D", "seed": 4,
            "sections": [{"from": "start", "to": "turn-0.3", "mood": "curious", "variants": {"C": "warm"}},
                         {"from": "turn-0.3", "to": "turn+0.9", "mood": "stop"}, ...],
            "hits": ["crash", "reveal"]},           # beats the music must land on: a bar line, a chord change, an accent
  "sfx": [{"file": "crash", "at": "crash"},                 # a name from sfx.py --list, or a path; the file starts there
          {"file": "whoosh_in", "peak_at": "reveal"},       # the file's loudest moment lands there
          {"file": "pop", "at": "pat", "gain_db": -4, "pan": 0.3}]
}
Time words, the same as in the picture: start | end | <line> | <line>.e | <beat>, each with an
optional +s / -s offset. A beat may also be a number of seconds.
Levels are solved, not typed: music and effects end up "gap_db" under the voice (15 for a story,
13 for an ad; --gap or a "gap_db" key changes it), the effects bus sits at mix.py's one default, the
master is -14 LUFS / -1 dB true peak. Optional keys passed to the mix: "sfx_bus_db", "duck_db",
"room_tone_db". A finished music file can replace the plan: "music": {"file": "audio/track.mp3"}.
"""
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
argv = sys.argv[1:]
if "-h" in argv or "--help" in argv:
    print(__doc__)
    sys.exit(0 if len(sys.argv) > 1 else 1)
gap = 15.0
if "--gap" in argv:
    i = argv.index("--gap")
    gap = float(argv[i + 1])
    del argv[i:i + 2]
beats_path = argv[0] if argv else "beats.json"
if not os.path.exists(beats_path):
    sys.exit(f"No {beats_path}. Write the beat sheet first (voice_start_s, tail_s, beats, music, sfx).")
cfg = json.load(open(beats_path))
OFFSET = round(cfg.get("voice_start_s", 0.1) * FPS)  # the same rule as src/timeline.ts
if not os.path.exists("src/timeline.json"):
    sys.exit("No src/timeline.json. Voice the script first: python3 voice.py script.json --provider say")
T = json.load(open("src/timeline.json"))
os.makedirs("public/audio", exist_ok=True)
if not os.path.exists("public/audio/sfx/index.json"):
    subprocess.run([sys.executable, os.path.join(HERE, "sfx.py"), "public/audio/sfx"], check=True, stdout=subprocess.DEVNULL)

fr = lambda sec: OFFSET + round(sec * FPS)
all_keys = {r["k"] for rows in T.values() for r in rows}
DEFS = cfg.get("beats", {})


def tool(name, *args):
    r = subprocess.run([sys.executable, os.path.join(HERE, name), *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit((r.stdout + r.stderr).strip() or f"{name} failed")
    return r.stdout


def make_resolver(v):
    rows = T[v]
    L = {r["k"]: (fr(r["s"]), fr(r["e"])) for r in rows}
    dur = fr(rows[-1]["e"]) + round(cfg.get("tail_s", 1.5) * FPS)

    def beat(name, depth):
        d = DEFS[name]
        e = d.get(v) if isinstance(d, dict) else d
        if e is None:
            return None  # this variant does not have the beat
        return round(e * FPS) if isinstance(e, (int, float)) else resolve(e, depth)

    def resolve(expr, depth=0):
        m = re.match(r"^([A-Za-z0-9_]+)(\.e)?([+-]\d*\.?\d+)?$", str(expr).strip())
        if not m:
            sys.exit(f'Bad time "{expr}". Write a name with an optional offset in seconds, like "turn+0.4" or "mon.e-0.2"')
        name, is_end, off = m.groups()
        if name == "start":
            base = 0
        elif name == "end":
            base = dur
        elif name in L:
            base = L[name][1] if is_end else L[name][0]
        elif name in all_keys:
            return None  # a line of another variant
        elif name in DEFS and depth < 8 and not is_end:
            base = beat(name, depth + 1)
        else:
            sys.exit(f'Unknown time "{name}" in "{expr}". Known: start, end, lines: {", ".join(sorted(all_keys))}; beats: {", ".join(DEFS)}')
        return None if base is None else base + round(float(off or 0) * FPS)
    return resolve, dur


for v in T:
    resolve, dur = make_resolver(v)
    tag = "" if v == "main" else f"_{v}"
    sec = lambda frames: round(frames / FPS, 3)
    length = sec(dur)
    cues = {"duration": length, "voice": {"file": f"narration{tag}.mp3", "start": OFFSET / FPS}, "gap_db": cfg.get("gap_db", gap)}
    for k in ("sfx_bus_db", "duck_db", "room_tone_db"):
        if k in cfg:
            cues[k] = cfg[k]
    # music
    music = cfg.get("music")
    nhits = 0
    if music and music.get("file"):
        cues["music"] = {"file": os.path.relpath(music["file"], "public/audio") if os.path.exists(music["file"]) else music["file"]}
    elif music:
        sections = []
        for s in music["sections"]:
            a, b = resolve(s["from"]), resolve(s["to"])
            if a is None or b is None or b <= a:
                continue
            sections.append({"from": sec(a), "to": sec(b), "mood": s.get("variants", {}).get(v, s["mood"])})
        hits = sorted({sec(h) for h in (resolve(x) for x in music.get("hits", [])) if h is not None and 0 <= h < dur})
        nhits = len(hits)
        plan = {"length": length, "bpm": music.get("bpm", 100), "key": music.get("key", "C"), "seed": music.get("seed", 1), "sections": sections, "hits": hits}
        pp = f"public/audio/music_plan{tag}.json"
        json.dump(plan, open(pp, "w"), indent=1)
        tool("music.py", pp, "--out", f"public/audio/music{tag}.wav")
        cues["music"] = {"file": f"music{tag}.wav"}
    # effects
    fx = []
    for s in cfg.get("sfx", []):
        key = "peak_at" if "peak_at" in s else "at"
        at = resolve(s[key])
        if at is None:
            continue
        name = s["file"]
        cue = {"file": name if name.endswith((".wav", ".mp3")) else f"sfx/{name}.wav", key: sec(at), "gain_db": s.get("gain_db", 0)}
        for k in ("pan", "loop_for", "peak"):
            if k in s:
                cue[k] = s[k]
        fx.append(cue)
    if fx:
        cues["sfx"] = fx
    cp = f"public/audio/audio_cues{tag}.json"
    json.dump(cues, open(cp, "w"), indent=1)
    out = tool("mix.py", cp, "--out", f"public/audio/mix{tag}.wav")
    print(("the film" if v == "main" else f"variant {v}") + f": {length:.1f} s, {len(fx)} effects, {nhits} music hits")
    for line in out.splitlines():
        if line.strip():
            print("  " + line.strip())
