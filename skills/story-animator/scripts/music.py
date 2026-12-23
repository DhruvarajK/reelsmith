#!/usr/bin/env python3
"""A small score made in code, shaped by a mood plan. No samples, no credits, no licence questions.
It is written to sit under a voice: a two-bar tune that repeats and varies, chords that resolve
where a section ends, a soft bass and a light pulse, in a small room. 44.1 kHz stereo.

usage:  python3 music.py plan.json [--out public/audio/music.wav]

plan.json:
{
  "length": 31.0,             # seconds (the film's length)
  "bpm": 104,
  "key": "C",                 # C, D, Eb, F, G, A ... (major keys; minor moods use the relative minor)
  "seed": 3,                  # another seed gives another tune
  "sections": [               # times in film seconds; gaps are silent
    {"from": 0.0,  "to": 3.2,  "mood": "curious"},
    {"from": 3.2,  "to": 12.0, "mood": "mischief"},
    {"from": 12.0, "to": 13.0, "mood": "stop"},      # a comic stop: silence for the punchline
    {"from": 13.0, "to": 22.0, "mood": "playful"},
    {"from": 22.0, "to": 27.0, "mood": "warm"},
    {"from": 27.0, "to": 31.0, "mood": "sting"}      # a short happy ending flourish for the end card
  ],
  "hits": [8.4, 17.25]        # optional: story beats (seconds). A bar line, a chord change and an
                              # accent land ON each one: the chord before it leans, the hit resolves.
}
moods: warm, playful, mischief (sneaky staccato), curious, tense, sad, magic (rising shimmer),
       triumph, lullaby (a music box, on purpose), sting (ending flourish), stop (silence)

How it keeps time with the film: every section starts exactly on its "from" and is stretched by a
few percent so it ends on a whole bar exactly on its "to". A section that runs into more music ends
on the dominant (it leans forward); the last one before silence resolves to the home chord.
Needs Python 3 and ffmpeg (ffmpeg adds the room and the stereo).
"""
import argparse, array, json, math, os, random, re, shutil, subprocess, sys, tempfile, wave

SR = 44100
ap = argparse.ArgumentParser()
ap.add_argument("plan")
ap.add_argument("--out", default="public/audio/music.wav")
a = ap.parse_args()
plan = json.load(open(a.plan))
LEN = float(plan["length"])
BPM = float(plan.get("bpm", 100))
BEAT = 60.0 / BPM
KEYS = {"C": 0, "C#": 1, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
SHIFT = KEYS[plan.get("key", "C")]
if SHIFT > 6:
    SHIFT -= 12  # keep the tune in a comfortable register: G, A, B go down, not up
SEED = plan.get("seed", 1)
rng = random.Random(SEED)
N = int(SR * (LEN + 3))
BUSES = ("lead", "comp", "bass", "pad", "perc")
bus = {b: array.array("f", bytes(4 * N)) for b in BUSES}


def hz(semi):  # semitones from C4
    return 261.63 * 2 ** ((semi + SHIFT) / 12)


# ── instruments ──
def ring(freq, dur, partials):
    """Struck or plucked tones as decaying partials (ratio, level, decay seconds), each a two-pole resonator."""
    n = int(dur * SR)
    out = [0.0] * n
    for ratio, amp, dec in partials:
        f = freq * ratio
        if f > SR * 0.42:
            continue
        w = 2 * math.pi * f / SR
        r = math.exp(-1.0 / (dec * SR))
        k, r2 = 2 * r * math.cos(w), r * r
        y1, y2 = 0.0, -amp * math.sin(w) / r
        for j in range(min(n, int(7 * dec * SR))):
            out[j] += y1
            y1, y2 = k * y1 - r2 * y2, y1
    return out


def release(out, sec=0.02):
    n = min(len(out), int(sec * SR))
    for i in range(n):
        out[-1 - i] *= i / n
    return out


def pluck(freq, dur):
    """A nylon string (Karplus-Strong), tuned with an all-pass so high notes are not flat or sharp."""
    period = SR / freq
    L = int(period - 0.5)
    frac = period - 0.5 - L
    if frac < 0.1:
        L, frac = L - 1, frac + 1
    C = (1 - frac) / (1 + frac)
    r = random.Random(int(freq * 7))
    buf, lp = [], 0.0
    for _ in range(L):
        lp += 0.45 * (r.uniform(-1, 1) - lp)
        buf.append(lp)
    m = sum(buf) / L
    buf = [v - m for v in buf]
    top = max(abs(v) for v in buf) or 1.0
    buf = [v / top for v in buf]
    n = int(dur * SR)
    out = [0.0] * n
    ax = ay = 0.0
    i = 0
    for j in range(n):
        nxt = i + 1 if i + 1 < L else 0
        x = 0.4975 * (buf[i] + buf[nxt])
        ay = C * (x - ay) + ax
        ax = x
        out[j] = buf[i]
        buf[i] = ay
        i = nxt
    return out


def pad(freq, dur):
    """A soft held tone: two slightly detuned sines and a quiet third harmonic, slow in and out."""
    n = int(dur * SR)
    out = [0.0] * n
    for f, amp in ((freq * 0.9985, 0.5), (freq * 1.0015, 0.5), (freq * 3, 0.06)):
        w = 2 * math.pi * f / SR
        k = 2 * math.cos(w)
        y1, y2 = 0.0, -amp * math.sin(w)
        for j in range(n):
            out[j] += y1
            y1, y2 = k * y1 - y2, y1
    na, nr = min(n // 2, int(0.4 * SR)), min(n // 2, int(0.6 * SR))
    for j in range(na):
        out[j] *= 0.5 - 0.5 * math.cos(math.pi * j / na)
    for j in range(nr):
        out[-1 - j] *= 0.5 - 0.5 * math.cos(math.pi * j / nr)
    return out


def noise_hit(dur, decay, lp, hp, seed):
    r = random.Random(seed)
    n = int(dur * SR)
    out, y, yh, prev = [0.0] * n, 0.0, 0.0, 0.0
    for j in range(n):
        t = j / SR
        y += lp * (r.uniform(-1, 1) - y)
        yh = hp * (yh + y - prev)
        prev = y
        out[j] = yh * min(1.0, t / 0.003) * math.exp(-t / decay)
    return out


def kick(dur=0.3):
    n = int(dur * SR)
    out, ph = [0.0] * n, 0.0
    for j in range(n):
        t = j / SR
        ph += 2 * math.pi * (46 + 60 * math.exp(-t / 0.03)) / SR
        out[j] = math.sin(ph) * math.exp(-t / 0.11)
    return out


INSTR = {
    "box": [(1, 1.0, 0.55), (2, 0.28, 0.33), (4.07, 0.10, 0.07)],                     # music box / celesta
    "mallet": [(1, 1.0, 0.32), (4, 0.22, 0.07), (9.2, 0.05, 0.02)],                   # marimba
    "keys": [(1, 1.0, 0.9), (2, 0.32, 0.6), (3, 0.10, 0.35), (7, 0.04, 0.05)],        # a soft electric piano
    "bass": [(1, 1.0, 0.5), (2, 0.25, 0.3), (3, 0.07, 0.15)],
    "tick": [(1, 1.0, 0.014), (2.7, 0.3, 0.008)],                                     # a woodblock
}
_notes = {}


def note(kind, freq, dur):
    key = (kind, round(freq, 1), round(dur, 2))
    if key not in _notes:
        if kind == "pluck":
            x = pluck(freq, dur)
        elif kind == "pad":
            x = pad(freq, dur)
        elif kind == "shaker":
            x = noise_hit(0.09, 0.022, 0.9, 0.75, int(freq))
        elif kind == "brush":
            x = noise_hit(0.16, 0.05, 0.5, 0.6, int(freq))
        elif kind == "kick":
            x = kick()
        else:
            x = ring(freq, dur, INSTR[kind])
        _notes[key] = array.array("f", release(x) if kind != "pad" else x)
    return _notes[key]


def put(where, kind, freq, t0, dur, amp, human=0.0):
    amp *= trim
    if human:
        t0 += rng.uniform(-0.004, 0.004)
        amp *= 1 + rng.uniform(-human, human)
    i0 = int(t0 * SR)
    if i0 < 0 or i0 >= N or dur <= 0.01:
        return
    x = note(kind, freq, dur)
    b = bus[where]
    n = min(len(x), N - i0)
    b[i0:i0 + n] = array.array("f", [p + amp * q for p, q in zip(b[i0:i0 + n], x)])


def choke(t0, t1):
    """Stop everything that is still ringing: a short fade at t0, then nothing until t1."""
    i0, i1 = max(0, int(t0 * SR)), min(N, int(t1 * SR))
    nf = min(int(0.09 * SR), max(0, i1 - i0))
    for b in bus.values():
        for i in range(nf):
            b[i0 + i] *= 1 - i / nf
        if i1 > i0 + nf:
            b[i0 + nf:i1] = array.array("f", bytes(4 * (i1 - i0 - nf)))


# ── harmony ── chords as semitones from C4; the pitch classes a tune may rest on over each chord
CH = {"I": [0, 4, 7], "ii": [2, 5, 9], "iii": [4, 7, 11], "IV": [-7, -3, 0], "V": [-5, -1, 2], "vi": [-3, 0, 4],
      "i": [-3, 0, 4], "iv": [2, 5, 9], "v": [4, 7, 11], "VI": [-7, -3, 0], "VII": [-5, -1, 2], "III": [0, 4, 7], "E": [-8, -4, -1]}
REST_ON = {k: {s % 12 for s in v} for k, v in CH.items()}
REST_ON["E"] |= {2}
PENT = [0, 2, 4, 7, 9]  # C major pentatonic = A minor pentatonic
SCALE = [o * 12 + s for o in range(0, 4) for s in PENT]  # C4 .. A7
MOODS = {
    #            chords                    beats/chord bar  minor  lead      range     grid  rest  short  pad   bass     comp       pulse
    "warm":     (["I", "vi", "IV", "V"],   4, 4, False, "keys",   (7, 24),  1.0, 0.25, False, 0.05, "1",     "arp",     "brush"),
    "playful":  (["I", "V", "vi", "IV"],   4, 4, False, "pluck",  (7, 26),  0.5, 0.25, False, 0.0,  "1+3",   "offbeat", "shaker"),
    "mischief": (["i", "iv", "i", "E"],    4, 4, True,  "pluck",  (4, 21),  0.5, 0.45, True,  0.0,  "walk",  None,      "tick"),
    "curious":  (["I", "IV"],              4, 4, False, "mallet", (7, 26),  0.5, 0.5,  False, 0.03, "1",     None,      "tick"),
    "tense":    (["i", "VI", "i", "E"],    4, 4, True,  "keys",   (4, 19),  1.0, 0.5,  False, 0.045, "pulse", None,     "tick"),
    "sad":      (["i", "iv", "VI", "E"],   4, 4, True,  "keys",   (4, 21),  1.0, 0.4,  False, 0.055, "1",     "arp",    None),
    "triumph":  (["I", "IV", "V", "I"],    2, 4, False, "keys",   (12, 28), 0.5, 0.15, False, 0.045, "1+3",   "offbeat", "drive"),
    "lullaby":  (["IV", "I", "V", "I"],    6, 3, False, "box",    (12, 28), 1.0, 0.3,  False, 0.04, "1",     None,      None),
}
LEVEL = {"box": 0.15, "keys": 0.15, "mallet": 0.19, "pluck": 0.36}
# short notes read quieter than held ones: these trims (dB) put every mood at about the same loudness
TRIM = {"warm": 0.0, "playful": 3.0, "mischief": 4.0, "curious": 1.5, "tense": -2.5, "sad": -2.0, "triumph": -4.0, "lullaby": 0.0}
trim = 1.0
_motifs = {}


def motif(mood):
    """Two bars of tune for a mood: where the notes fall and how they move (steps along the scale)."""
    if mood in _motifs:
        return _motifs[mood]
    _, _, bar, _, _, _, grid, rest, _, _, _, _, _ = MOODS[mood]
    r = random.Random(f"{SEED}-{mood}")
    slots = [i * grid for i in range(int(bar / grid))]
    while True:
        one = [p for p in slots if p == 0 or r.random() > rest]
        if len(one) >= (3 if grid < 1 else 2):
            break
    two = [p for p in one if p < bar - 1] or [0.0]  # the second bar ends on a longer note: the phrase breathes
    onsets = one + [bar + p for p in two]
    steps, pos = [], 0
    for i in range(len(onsets)):
        rise = i < len(one)  # an arch: up through the first bar, back down through the second
        d = r.choice([1, 1, 2, 0, -1] if rise else [-1, -1, -2, 0, 1])
        pos = max(-2, min(5, pos + d)) if i else 0
        steps.append(pos)
    _motifs[mood] = (onsets, steps)
    return _motifs[mood]


def near(idx, pcs):
    """The scale note closest to idx that belongs to the chord."""
    for d in (0, 1, -1, 2, -2, 3, -3):
        j = idx + d
        if 0 <= j < len(SCALE) and SCALE[j] % 12 in pcs:
            return j
    return idx


def fit(length, bar):
    """Beats in the section and the beat length that makes it end on a bar (or half bar, or beat)."""
    want = length / BEAT
    for unit, tol in ((bar, 0.07), (bar / 2 if bar % 2 == 0 else bar, 0.07), (1, 0.09)):
        nb = max(1, round(want / unit)) * unit
        if abs(nb * BEAT - length) / length <= tol:
            return int(nb), length / nb
    nb = max(1, round(want))
    return nb, length / nb


def accent(t0, chord, lead):
    """What lands on a story beat: a low thump, the root, and the chord struck once."""
    put("perc", "kick", 60, t0, 0.3, 0.2)
    put("bass", "bass", hz(chord[0] - 12), t0, 1.4, 0.17)
    for s in chord:
        put("comp", lead, hz(s + 12), t0, 0.9, LEVEL[lead] * 0.45, 0.06)


def section(t0, t1, mood, runs_on, hit):
    global trim
    trim = 10 ** (TRIM.get(mood, 0.0) / 20)
    if mood == "magic":
        nb, beat = fit(t1 - t0, 4)
        arp, step = [12, 16, 19, 24, 28, 31, 36], beat / 2
        steps = max(1, int((t1 - t0) / step))
        for i in range(steps):
            put("lead", "box", hz(arp[i % len(arp)]), t0 + i * step, 1.4, 0.05 + 0.08 * i / steps, 0.05)
        for s in CH["I"]:
            put("pad", "pad", hz(s), t0, t1 - t0 + 0.5, 0.06)
        put("bass", "bass", hz(-12), t0, 1.6, 0.1)
        return
    if mood == "sting":
        for k, s in enumerate([12, 16, 19, 24]):
            put("lead", "pluck", hz(s), t0 + k * 0.09, 1.6, 0.14, 0.05)
        put("lead", "box", hz(24), t0 + 0.45, 2.2, 0.16)
        for s in CH["I"] + [12]:
            put("pad", "pad", hz(s), t0, min(3.2, max(1.2, t1 - t0)), 0.06)
        put("bass", "bass", hz(-12), t0, 1.6, 0.17)
        put("perc", "kick", 60, t0, 0.3, 0.16)
        return
    chords, per, bar, minor, lead, (lo, hi), grid, rest, short, padlvl, bassr, comp, pulse = MOODS[mood]
    nb, beat = fit(t1 - t0, bar)
    home, dom = ("i", "E") if minor else ("I", "V")
    nslots = int(math.ceil(nb / per))
    prog = [chords[i % len(chords)] for i in range(nslots)]
    if runs_on:                      # more music follows: lean on the dominant, the next downbeat resolves it
        if nslots >= 2:
            prog[-1] = dom
    else:                            # silence follows: come home
        prog[-1] = home
        if nslots >= 2:
            prog[-2] = dom
    chord_at = lambda b: prog[min(nslots - 1, int(b // per))]
    if hit:
        accent(t0, CH[prog[0]], lead)
    # chords, bass, pulse
    for si, name in enumerate(prog):
        ch = CH[name]
        b0 = si * per
        beats = min(per, nb - b0)
        ts = t0 + b0 * beat
        if padlvl:
            for s in ch:
                put("pad", "pad", hz(s), ts, beats * beat + 0.5, padlvl)
        root = ch[0] - 12
        for b in range(int(beats)):
            bt = ts + b * beat
            inbar = (b0 + b) % bar
            if bassr == "1" and b % per == 0:
                put("bass", "bass", hz(root), bt, 1.6, 0.14)
            elif bassr == "1+3" and b % 2 == 0:
                put("bass", "bass", hz(root if b % 4 == 0 else root + 7), bt, 0.9, 0.10)
            elif bassr == "walk":
                put("bass", "pluck", hz(root + [0, 7, 12, 7][b % 4]), bt, 0.28, 0.13, 0.05)
            elif bassr == "pulse":
                put("bass", "bass", hz(root), bt, 0.5, 0.1)
                put("bass", "bass", hz(root), bt + beat / 2, 0.4, 0.06)
            if comp == "offbeat":
                put("comp", "pluck", hz(ch[1]), bt + beat / 2, 0.4, 0.05, 0.08)
                put("comp", "pluck", hz(ch[2]), bt + beat / 2, 0.4, 0.04, 0.08)
            elif comp == "arp":
                put("comp", "mallet", hz([ch[0], ch[2], ch[1] + 12, ch[2]][b % 4]), bt, 0.6, 0.045, 0.1)
                put("comp", "mallet", hz([ch[2], ch[1] + 12, ch[2], ch[1]][b % 4]), bt + beat / 2, 0.5, 0.03, 0.1)
            if pulse == "tick":
                put("perc", "tick", 1800, bt + beat / 2, 0.08, 0.035, 0.15)
            elif pulse == "brush" and inbar in (1, 3):
                put("perc", "brush", 3 + inbar, bt, 0.16, 0.05, 0.15)
            elif pulse in ("shaker", "drive"):
                put("perc", "shaker", 1 + b % 3, bt, 0.09, 0.03, 0.15)
                put("perc", "shaker", 4 + b % 3, bt + beat / 2, 0.09, 0.055, 0.15)
                if pulse == "drive" and inbar in (0, 2):
                    put("perc", "kick", 60, bt, 0.3, 0.13)
    # the tune: the motif, a question, the motif moved up, an answer; then again
    onsets, steps = motif(mood)
    span = 2 * bar
    start = near(next(i for i, s in enumerate(SCALE) if s >= (lo + hi) // 2 - 3), {9} if minor else {0})
    tail = per if nslots >= 2 else 0  # the last chord gets one long note instead of the motif
    events = []
    for rep in range(int(math.ceil(nb / span))):
        kind = rep % 4
        for j, (on, st) in enumerate(zip(onsets, steps)):
            b = rep * span + on
            if b >= nb - tail:
                break
            if kind == 2:
                st += 2
            if j == len(onsets) - 1:
                st += {0: 0, 1: 1, 2: 0, 3: -st}[kind]
            nxt = onsets[j + 1] if j + 1 < len(onsets) else span
            idx = max(0, min(len(SCALE) - 1, start + st))
            strong = on % 2 == 0 or nxt - on > 1
            name = chord_at(b)
            if strong or (name == "E" and SCALE[idx] % 12 == 7):
                idx = near(idx, REST_ON[name])
            while SCALE[idx] > hi and idx >= 5:
                idx -= 5
            while SCALE[idx] < lo and idx + 5 < len(SCALE):
                idx += 5
            events.append([b, min(nxt - on, nb - tail - b), idx, 1.12 if on % bar == 0 else 0.92 if on % 1 else 1.0])
    if tail:
        last = events[-1][2] if events else start
        b = nb - tail if nb % per == 0 else (nslots - 1) * per
        events.append([b, nb - b, near(last, {4, 8} if runs_on and minor else {2, 7} if runs_on else {9} if minor else {0}), 1.1])
    ring_s = {"box": 1.6, "keys": 1.5, "mallet": 0.9, "pluck": 0.8}[lead]
    for b, d, idx, vel in events:
        dur = min(ring_s, d * beat * 0.45) if short else min(ring_s, max(0.35, d * beat + 0.25))
        if b + d >= nb and not short:
            dur = ring_s
        put("lead", lead, hz(SCALE[idx]), t0 + b * beat, dur, LEVEL[lead] * vel, 0.08)


# ── lay the sections out: split at the hits, so each hit starts a bar ──
hits = sorted(float(h) for h in plan.get("hits", []) if 0 <= float(h) < LEN)
parts = []
for s in sorted(plan["sections"], key=lambda s: float(s["from"])):
    t0, t1, mood = float(s["from"]), min(LEN, float(s["to"])), s["mood"]
    if mood != "stop" and mood not in MOODS and mood not in ("magic", "sting"):
        sys.exit(f'Unknown mood "{mood}". Use: {", ".join(MOODS)}, magic, sting, stop')
    if t1 - t0 < 0.25:
        continue
    cuts = [t0] + [h for h in hits if t0 + 0.6 < h < t1 - 0.6 and mood in MOODS] + [t1]
    for x, y in zip(cuts, cuts[1:]):
        parts.append([x, y, mood, any(abs(x - h) < 0.05 for h in hits)])
for i, (t0, t1, mood, hit) in enumerate(parts):
    if mood == "stop":
        choke(t0, t1)
        continue
    nxt = parts[i + 1] if i + 1 < len(parts) else None
    joined = nxt is not None and nxt[0] - t1 < 0.2
    section(t0, t1, mood, joined, hit)
    if not joined:
        choke(t1 + (2.4 if nxt is None else 0.5), nxt[0] if nxt else LEN + 3)

# ── the room: a short impulse response (early reflections, then a 0.6 s tail), different left and right ──
tmp = tempfile.mkdtemp()


def impulse(path):
    n = int(0.75 * SR)
    chans = []
    for seed in (5, 9):
        r = random.Random(seed)
        x, lp = [0.0] * n, 0.0
        for j in range(int(0.012 * SR), n):
            t = j / SR
            lp += (0.5 - 0.35 * min(1, t / 0.5)) * (r.uniform(-1, 1) - lp)  # the tail gets darker
            x[j] = lp * math.exp(-t / 0.085)
        for ms, g in ((7, 0.5), (13, -0.4), (19, 0.35), (29, -0.25), (41, 0.2)):
            x[int((ms + r.uniform(-2, 2)) / 1000 * SR)] += g * 0.25
        e = math.sqrt(sum(v * v for v in x))
        chans.append([v / e for v in x])
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", (int(max(-1, min(1, v)) * 32767) for pair in zip(*chans) for v in pair)).tobytes())


def ff(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg failed:\n" + r.stderr[-1500:])
    return r.stderr


end = int(LEN * SR)
fade = int(0.8 * SR)
ins = []
for name in BUSES:
    b = bus[name]
    for i in range(max(0, end - fade), end):
        b[i] *= (end - i) / fade
    p = os.path.join(tmp, name + ".f32")
    with open(p, "wb") as fh:
        b[:end].tofile(fh)
    ins += ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", p]
impulse(os.path.join(tmp, "room.wav"))
PAN = {"lead": (0.80, 0.60), "comp": (0.55, 0.83), "bass": (0.71, 0.71), "perc": (0.62, 0.78)}
SEND = {"lead": 0.30, "comp": 0.26, "pad": 0.40, "perc": 0.14, "bass": 0.0}
g = []
for i, name in enumerate(BUSES):
    g.append(f"[{i}]asplit[d{i}][s{i}]")
    if name == "pad":  # the pad breathes at a different rate in each ear: wide, and still fine on one speaker
        g.append(f"[d{i}]asplit[pl][pr];[pl]tremolo=f=0.23:d=0.3[pl2];[pr]tremolo=f=0.31:d=0.3[pr2];[pl2][pr2]join=inputs=2:channel_layout=stereo[m{i}]")
    else:
        g.append(f"[d{i}]pan=stereo|c0={PAN[name][0]}*c0|c1={PAN[name][1]}*c0[m{i}]")
    g.append(f"[s{i}]volume={SEND[name]}[w{i}]")
n = len(BUSES)
g.append("".join(f"[w{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0,pan=stereo|c0=c0|c1=c0[send]")
dry = "".join(f"[m{i}]" for i in range(n))
out_mix = f"{dry}[wet]amix=inputs={n + 1}:normalize=0,highpass=f=35[o]"
raw = os.path.join(tmp, "raw.wav")
# afir's "dry" is its input gain. The room is used as written (no auto gain); older ffmpeg spells that gtype.
for room in (f"[send][{n}]afir=dry=1:wet=1:irnorm=-1[wet]", f"[send][{n}]afir=dry=1:wet=1:gtype=-1[wet]", None):
    if room is None:  # an ffmpeg without the convolution filter: a simpler room from a few echoes
        ff(*ins, "-filter_complex", ";".join(g + ["[send]aecho=0.8:0.5:23|37|53|71:0.3|0.22|0.16|0.1[wet]", out_mix]), "-map", "[o]", "-c:a", "pcm_f32le", raw)
        break
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-i", os.path.join(tmp, "room.wav"), "-filter_complex", ";".join(g + [room, out_mix]),
                        "-map", "[o]", "-c:a", "pcm_f32le", raw], capture_output=True, text=True)
    if not r.returncode:
        break


def measure(path):
    err = ff("-i", path, "-af", "ebur128=peak=true", "-f", "null", "-")
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
    return (float(i[-1]) if i else -70.0), (float(p[-1]) if p else 0.0)


# one level for every score: -20 LUFS, never above -2 dBFS true peak (mix.py sets the level under the voice)
lufs, peak = measure(raw)
gain = min(-20.0 - lufs, -2.0 - peak) if lufs > -69 else 0.0
os.makedirs(os.path.dirname(os.path.abspath(a.out)) or ".", exist_ok=True)
ff("-i", raw, "-af", f"volume={gain:.2f}dB", "-ar", str(SR), "-c:a", "pcm_s16le", a.out)
lufs, peak = measure(a.out)
shutil.rmtree(tmp, ignore_errors=True)
print(f"{a.out}: {LEN:.1f} s, {BPM:g} bpm in {plan.get('key', 'C')}, {lufs:.1f} LUFS, true peak {peak:.1f} dBFS"
      + (" (CLIPPING: lower the plan's density)" if peak > -0.3 else "") + f", {len(hits)} hits; sections: "
      + ", ".join(f"{m} {x:g}-{y:g}" for x, y, m, _ in parts))
