#!/usr/bin/env python3
"""A light score made in code (music box, ukulele-style plucks, soft pads), shaped by a mood plan.
No samples, no credits, no licence questions. It is simple on purpose: it should sit under a voice.

usage:  python3 music.py plan.json [--out public/audio/music.wav]

plan.json:
{
  "length": 31.0,             # seconds (the film's length)
  "bpm": 104,
  "key": "C",                 # C, D, Eb, F, G, A ... (major keys; minor moods use the relative minor)
  "seed": 3,
  "sections": [               # times in film seconds; gaps are silent
    {"from": 0.0,  "to": 3.2,  "mood": "curious"},
    {"from": 3.2,  "to": 12.0, "mood": "mischief"},
    {"from": 12.0, "to": 13.0, "mood": "stop"},      # a comic stop: silence for the punchline
    {"from": 13.0, "to": 22.0, "mood": "playful"},
    {"from": 22.0, "to": 27.0, "mood": "warm"},
    {"from": 27.0, "to": 31.0, "mood": "sting"}      # a short happy ending flourish for the end card
  ]
}
moods: warm, playful, mischief (sneaky staccato), curious, tense, sad, magic (rising shimmer),
       triumph, lullaby, sting (ending flourish), stop (silence)
"""
import argparse, array, json, math, random, wave

SR = 22050
ap = argparse.ArgumentParser()
ap.add_argument("plan")
ap.add_argument("--out", default="public/audio/music.wav")
a = ap.parse_args()
plan = json.load(open(a.plan))
LEN = float(plan["length"])
BEAT = 60.0 / float(plan.get("bpm", 100))
KEYS = {"C": 0, "C#": 1, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
SHIFT = KEYS[plan.get("key", "C")]
rng = random.Random(plan.get("seed", 1))
N = int(SR * (LEN + 2))
buf = [0.0] * N


def hz(semi):  # semitones from C4
    return 261.63 * 2 ** ((semi + SHIFT) / 12)


def add(freq, t0, dur, amp, kind):
    i0 = int(t0 * SR)
    if kind == "pluck":  # Karplus-Strong string: ukulele / pizzicato feel
        period = max(2, int(SR / freq))
        ring = [rng.uniform(-1, 1) for _ in range(period)]
        n = int(dur * SR)
        for j in range(n):
            i = i0 + j
            if i >= N:
                break
            k = j % period
            nxt = ring[(j + 1) % period]
            ring[k] = 0.996 * 0.5 * (ring[k] + nxt)
            buf[i] += amp * ring[k] * min(1, (n - j) / (0.03 * SR))
        return
    n = int(dur * SR)
    for j in range(n):
        i = i0 + j
        if i >= N:
            break
        t = j / SR
        if kind == "box":
            env = min(1, t / 0.004) * math.exp(-t / 0.5)
            v = math.sin(2 * math.pi * freq * t) + 0.28 * math.sin(4 * math.pi * freq * t) + 0.08 * math.sin(8.14 * math.pi * freq * t) * math.exp(-t / 0.08)
        elif kind == "pad":
            env = min(1, t / 0.5) * min(1, (dur - t) / 0.5) * (1 + 0.07 * math.sin(2 * math.pi * 4.5 * t))
            v = math.sin(2 * math.pi * freq * t) + 0.15 * math.sin(6 * math.pi * freq * t)
        elif kind == "bass":
            env = min(1, t / 0.008) * math.exp(-t / 0.35)
            v = math.sin(2 * math.pi * freq * t) + 0.2 * math.sin(4 * math.pi * freq * t)
        else:  # "tick": a soft woodblock for tense/mischief
            env = math.exp(-t / 0.015)
            v = math.sin(2 * math.pi * 1800 * t)
        buf[i] += amp * env * v


# chords as semitones from C4
CH = {"I": [0, 4, 7], "ii": [2, 5, 9], "iii": [4, 7, 11], "IV": [-7, -3, 0], "V": [-5, -1, 2], "vi": [-3, 0, 4],
      "i": [-3, 0, 4], "iv": [2, 5, 9], "v": [4, 7, 11], "VI": [-7, -3, 0], "VII": [-5, -1, 2], "III": [0, 4, 7], "E": [-8, -4, -1]}
MAJ_P = [12, 14, 16, 19, 21, 24]           # C major pentatonic, C5-C6
MIN_P = [9, 12, 14, 16, 19, 21]            # A minor pentatonic, A4-A5
MOODS = {
    #           chords                       beats/chord  melody step (beats)  scale  inst    rest  pad  bass rhythm
    "warm":     (["I", "vi", "IV", "V"],     4, 1.0,  MAJ_P, "box",   0.25, 0.05, "1"),
    "playful":  (["I", "V", "vi", "IV"],     4, 0.5,  MAJ_P, "pluck", 0.2,  0.0,  "1+3"),
    "mischief": (["i", "iv", "i", "E"],      4, 0.5,  MIN_P, "pluck", 0.45, 0.0,  "walk"),
    "curious":  (["I", "IV"],                4, 0.75, MAJ_P, "box",   0.4,  0.03, "1"),
    "tense":    (["i", "VI", "i", "E"],      4, 1.0,  MIN_P, "box",   0.6,  0.04, "pulse"),
    "sad":      (["i", "iv", "VI", "E"],     4, 1.5,  MIN_P, "box",   0.4,  0.05, "1"),
    "triumph":  (["I", "IV", "V", "I"],      2, 0.5,  MAJ_P, "pluck", 0.1,  0.05, "1+3"),
    "lullaby":  (["IV", "I", "V", "I"],      6, 1.5,  MAJ_P, "box",   0.3,  0.05, "1"),
}


def section(t0, t1, mood):
    if mood == "stop":
        return
    if mood == "magic":
        arp = [12, 16, 19, 24, 28, 31, 36]
        steps = int((t1 - t0) / 0.16)
        for i in range(steps):
            add(hz(arp[i % len(arp)]), t0 + i * 0.16, 1.4, 0.05 + 0.07 * i / max(1, steps), "box")
        for s in CH["I"]:
            add(hz(s), t0, t1 - t0 + 0.4, 0.05, "pad")
        return
    if mood == "sting":
        for k, s in enumerate([12, 16, 19, 24]):
            add(hz(s), t0 + k * 0.09, 1.6, 0.13, "pluck")
        add(hz(24), t0 + 0.45, 2.2, 0.16, "box")
        for s in CH["I"] + [12]:
            add(hz(s), t0, min(3.0, t1 - t0), 0.06, "pad")
        add(hz(-12), t0, 1.2, 0.16, "bass")
        return
    chords, per, step, scale, inst, rest, pad, rhythm = MOODS[mood]
    t, ci = t0, 0
    while t < t1 - 0.1:
        ch = CH[chords[ci % len(chords)]]
        d = min(per * BEAT, t1 - t)
        if pad:
            for s in ch:
                add(hz(s), t, d + 0.4, pad, "pad")
        root = ch[0] - 12
        beats = int(round(d / BEAT))
        for b in range(beats):
            bt = t + b * BEAT
            if rhythm == "1" and b % 4 == 0:
                add(hz(root), bt, 1.2, 0.13, "bass")
            elif rhythm == "1+3" and b % 2 == 0:
                add(hz(root if b % 4 == 0 else root + 7), bt, 0.6, 0.12, "bass")
            elif rhythm == "walk":
                add(hz(root + [0, 7, 12, 7][b % 4]), bt, 0.25, 0.12, "pluck")
            elif rhythm == "pulse":
                add(hz(root), bt, 0.4, 0.09, "bass"); add(0, bt + BEAT / 2, 0.05, 0.03, "tick")
            if inst == "pluck" and mood in ("playful", "triumph"):
                add(hz(ch[1]), bt + BEAT / 2, 0.4, 0.05, "pluck"); add(hz(ch[2]), bt + BEAT / 2, 0.4, 0.04, "pluck")
        t += per * BEAT; ci += 1
    t, idx = t0 + 0.05, rng.randrange(len(scale))
    while t < t1 - 0.2:
        if rng.random() > rest:
            idx = max(0, min(len(scale) - 1, idx + rng.choice([-1, -1, 1, 1, 2, -2, 0])))
            add(hz(scale[idx]), t, 1.4 if inst == "box" else 0.5, 0.15 if inst == "box" else 0.2, inst)
        t += step * BEAT


for s in plan["sections"]:
    section(float(s["from"]), float(s["to"]), s["mood"])

# gentle fade at the very end
fade = int(0.8 * SR)
end = int(LEN * SR)
for i in range(max(0, end - fade), N):
    buf[i] *= max(0.0, (end - i) / fade)
peak = max(1e-9, max(abs(v) for v in buf))
with wave.open(a.out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(array.array("h", (int(max(-1, min(1, v / peak * 0.8)) * 32767) for v in buf[:end + 1])).tobytes())
print(f"{a.out}: {LEN:.1f}s, {plan.get('bpm', 100)} bpm in {plan.get('key', 'C')}, sections: " +
      ", ".join(f"{s['mood']} {s['from']}-{s['to']}" for s in plan["sections"]))
