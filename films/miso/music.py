"""A gentle music-box score made in code (no samples), timed to the story's beats.
usage: python3 music.py  ->  public/audio/music.wav"""
import json, math, random, wave, array
SR = 22050
L = {l["k"]: l for l in json.load(open("public/audio/narration.lines.json"))}
T = lambda k: 0.5 + L[k]["s"]                      # film seconds of a line
END = 0.5 + L["loved"]["e"] + 2.5
N = int(SR * (END + 1))
buf = [0.0] * N
NOTE = lambda name: 440 * 2 ** ((("C C# D D# E F F# G G# A A# B".split().index(name[:-1])) + 12 * (int(name[-1]) - 4) - 9) / 12)

def add(freq, t0, dur, amp, kind):
    i0 = int(t0 * SR); n = int(dur * SR)
    for j in range(n):
        i = i0 + j
        if i >= N: break
        t = j / SR
        if kind == "box":     # music box: bright attack, long ring
            env = min(1, t / 0.004) * math.exp(-t / 0.55)
            v = math.sin(2 * math.pi * freq * t) + 0.28 * math.sin(4 * math.pi * freq * t) + 0.08 * math.sin(2 * math.pi * 4.07 * freq * t) * math.exp(-t / 0.08)
        elif kind == "pad":   # soft warm pad: slow swell
            env = min(1, t / 0.7) * min(1, (dur - t) / 0.8) * (1 + 0.08 * math.sin(2 * math.pi * 4.5 * t))
            v = math.sin(2 * math.pi * freq * t) + 0.15 * math.sin(6 * math.pi * freq * t)
        else:                 # bass: round pluck
            env = min(1, t / 0.01) * math.exp(-t / 0.9)
            v = math.sin(2 * math.pi * freq * t)
        buf[i] += amp * env * v

CH = {"C": ["C4", "E4", "G4"], "Am": ["A3", "C4", "E4"], "F": ["F3", "A3", "C4"], "G": ["G3", "B3", "D4"],
      "Em": ["E3", "G3", "B3"], "E": ["E3", "G#3", "B3"], "Dm": ["D4", "F4", "A4"]}
BASS = {"C": "C3", "Am": "A2", "F": "F2", "G": "G2", "Em": "E2", "E": "E2", "Dm": "D3"}
PENTA = ["C5", "D5", "E5", "G5", "A5", "C6"]
MINOR = ["A4", "C5", "E5", "D5", "B4"]
rng = random.Random(7)

def section(t0, t1, chords, chord_len, note_step, scale, box_amp=0.16, pad_amp=0.05, rest=0.2):
    t, ci = t0, 0
    while t < t1 - 0.2:
        c = chords[ci % len(chords)]; d = min(chord_len, t1 - t)
        for nm in CH[c]: add(NOTE(nm), t, d + 0.6, pad_amp, "pad")
        add(NOTE(BASS[c]), t, min(2.5, d + 0.5), 0.10, "bass")
        t += chord_len; ci += 1
    t, idx = t0 + 0.1, rng.randrange(len(scale))
    while t < t1 - 0.3:
        if rng.random() > rest:
            idx = max(0, min(len(scale) - 1, idx + rng.choice([-1, -1, 1, 1, 2, -2, 0])))
            add(NOTE(scale[idx]), t, 1.8, box_amp, "box")
        t += note_step

s_chase, s_hug, s_dark, s_moon, s_thread, s_night = T("chase"), T("found"), T("dark"), T("moon"), T("thread"), T("night") - 0.6
section(0.3, s_chase, ["C", "Am", "F", "G"], 2.4, 0.6, PENTA)                          # warm evening
section(s_chase, s_hug, ["C", "G"], 1.2, 0.3, PENTA, box_amp=0.14, rest=0.1)         # playful chase
section(s_hug, s_dark, ["F", "C"], 2.0, 0.6, PENTA, rest=0.3)                          # the hug
section(s_dark, s_moon, ["Am", "Em", "F", "E"], 1.6, 1.2, MINOR, box_amp=0.12, pad_amp=0.045, rest=0.35)  # lost in the dark
# the moon: a shimmering rise
arp = ["C5", "E5", "G5", "C6", "E6", "G6", "C7"]
for i in range(int((s_thread - s_moon) / 0.18)):
    add(NOTE(arp[i % len(arp)]), s_moon + i * 0.18, 1.6, 0.06 + 0.06 * (i / 20), "box")
for nm in CH["C"]: add(NOTE(nm), s_moon, s_thread - s_moon + 0.6, 0.05, "pad")
section(s_thread, s_night, ["C", "G", "Am", "F"], 2.4, 0.6, PENTA, box_amp=0.15, rest=0.15)  # the thread home
section(s_night, END - 3.0, ["F", "C", "G", "C"], 3.0, 1.0, PENTA, box_amp=0.13, rest=0.25)  # lullaby
for nm in CH["C"] + ["C5", "E5"]: add(NOTE(nm), END - 3.0, 3.2, 0.06, "pad")
add(NOTE("C5"), END - 3.0, 2.5, 0.14, "box"); add(NOTE("G5"), END - 2.6, 2.5, 0.10, "box"); add(NOTE("C6"), END - 2.2, 2.5, 0.09, "box")

peak = max(abs(v) for v in buf) or 1
out = array.array("h", (int(max(-1, min(1, v / peak * 0.8)) * 32767) for v in buf))
with wave.open("public/audio/music.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print(f"music.wav {len(buf)/SR:.1f}s; sections: chase {s_chase:.1f}, dark {s_dark:.1f}, moon {s_moon:.1f}, thread {s_thread:.1f}, night {s_night:.1f}")
