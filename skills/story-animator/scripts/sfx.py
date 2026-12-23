#!/usr/bin/env python3
"""Sound effects made in code (no downloads, no credits): pops, boings, hits, whooshes, risers, dings.

usage:  python3 sfx.py [out_dir]        write every effect (default public/audio/sfx) and index.json
        python3 sfx.py --list           name, length, where the peak is, what it is for
        python3 sfx.py --names          the names only

Every effect starts and ends at zero (no clicks) and peaks at -1.4 dBFS. Put them in audio_cues.json
(mix.py) or in the "sfx" list of beats.json (ad_audio.py):
  {"file": "sfx/thud.wav", "at": 3.40}              the file STARTS at 3.40 s
  {"file": "sfx/whoosh_in.wav", "peak_at": 7.20}    the file's PEAK lands on 7.20 s (reads index.json)
  optional per cue: "gain_db" (a trim, default 0), "pan" (-1 left .. 1 right), "loop_for" (seconds)

Where the peak is decides how you place an effect:
  - hits (thud, bonk, crash, sub_hit, pop, ding): the peak is in the first 10 ms, so "at" = the landing
    frame. Never early; up to 3 frames late is invisible.
  - builds (whoosh_in, riser, drumroll): the peak is near the END, so use "peak_at" = the cut or the
    landing and the file starts early by itself.
  - moves (whoosh, swoosh_up, slide_up, slide_down, zip): "at" = the frame the move starts.
  --list prints the measured peak of every effect; index.json holds the same numbers.
All effects go through ONE bus level, mix.py's "sfx_bus_db" (default -12, the same for stories and
ads); use a cue's "gain_db" to trim one effect. Never land an effect on a key spoken word; put it
just before or after.
"""
import array, json, math, os, random, sys, wave

SR = 44100
rng = random.Random(11)


def env_ad(t, a, d):
    return min(1.0, t / a) * math.exp(-t / d) if a > 0 else math.exp(-t / d)


def edge(p, dur=0.008):
    """Bring the last few milliseconds to zero, so a part that stops inside a longer effect cannot click."""
    n = min(int(SR * dur), len(p))
    for i in range(n):
        p[-1 - i] *= i / n
    return p


def tone(f0, f1, dur, a=0.004, d=0.2, wave_="sine", vib=0.0):
    out, ph = [], 0.0
    n = int(SR * dur)
    for i in range(n):
        t = i / SR
        f = f0 * (f1 / f0) ** (t / dur) if f1 != f0 else f0
        f *= 1 + vib * math.sin(2 * math.pi * 7 * t)
        ph += 2 * math.pi * f / SR
        s = math.sin(ph)
        if wave_ == "tri":
            s = 2 / math.pi * math.asin(s)
        elif wave_ == "soft_sq":
            s = math.tanh(3 * s)
        out.append(s * env_ad(t, a, d))
    return edge(out)


def noise(dur, a=0.002, d=0.1, lp=0.2, hp=0.0, sweep=None):
    """Filtered noise. lp/hp are one-pole coefficients (0..1); sweep=(lp0, lp1) glides the low-pass."""
    out, y, yh, prev = [], 0.0, 0.0, 0.0
    n = int(SR * dur)
    for i in range(n):
        t = i / SR
        k = lp if not sweep else sweep[0] + (sweep[1] - sweep[0]) * (i / n)
        x = rng.uniform(-1, 1)
        y += k * (x - y)
        s = y
        if hp:
            yh = hp * (yh + s - prev); prev = s; s = yh
        out.append(s * env_ad(t, a, d))
    return edge(out)


def mix(*parts, offsets=None):
    offsets = offsets or [0] * len(parts)
    n = max(int(o * SR) + len(p) for p, o in zip(parts, offsets))
    out = [0.0] * n
    for p, o in zip(parts, offsets):
        s = int(o * SR)
        for i, v in enumerate(p):
            out[s + i] += v
    return out


def gain(p, g):
    return [v * g for v in p]


def swell(p, peak, power=2.0, tail=0.05):
    """Shape a steady sound so it grows to its loudest at `peak` seconds, then dies in `tail` seconds."""
    for i in range(len(p)):
        t = i / SR
        p[i] *= (t / peak) ** power if t < peak else math.exp(-(t - peak) / (tail / 3))
    return edge(p)


FLAT = 1e9  # a decay this long means "no decay": the shape comes from swell()
EFFECTS = {
    # tiny accents
    "pop": (lambda: tone(520, 1400, 0.09, a=0.001, d=0.03, wave_="tri"), "a bubble pop: a label, a badge, a small thing appearing"),
    "boop": (lambda: tone(700, 520, 0.12, a=0.002, d=0.05), "a soft nose-boop or a button press"),
    "tick": (lambda: mix(noise(0.03, d=0.006, lp=0.9, hp=0.6), tone(2400, 2400, 0.03, d=0.008)), "one clock tick; a countdown, a nudge"),
    "ding": (lambda: mix(tone(1568, 1568, 1.2, d=0.45), gain(tone(3136, 3136, 0.8, d=0.2), 0.3), gain(tone(4700, 4700, 0.4, d=0.08), 0.15)), "a desk bell: done, served, the answer"),
    "ping": (lambda: mix(tone(1320, 1320, 0.5, d=0.15), gain(tone(1980, 1980, 0.5, d=0.12), 0.5), offsets=[0, 0.07]), "a short two-note ping: a message sent"),
    "notify": (lambda: mix(tone(1175, 1175, 0.5, a=0.003, d=0.16), gain(tone(2350, 2350, 0.3, d=0.06), 0.2),
                           tone(1568, 1568, 0.8, a=0.003, d=0.26), gain(tone(3136, 3136, 0.4, d=0.08), 0.2), offsets=[0, 0, 0.11, 0.11]), "a phone notification, two rising notes: a message arrives"),
    "chime": (lambda: mix(*[gain(tone(f, f, 1.0, d=0.35), 0.5) for f in (1047, 1319, 1568, 2093, 2637)], offsets=[0, 0.06, 0.12, 0.18, 0.24]), "five notes going up: a reveal, a good idea"),
    "sparkle": (lambda: mix(*[gain(tone(f, f * 1.01, 0.5, d=0.09), 0.35) for f in (2637, 3136, 3520, 4186, 3951, 4699, 5274)],
                            offsets=[0, 0.04, 0.09, 0.13, 0.18, 0.22, 0.27]), "glitter: the product lights up, something becomes clean or new"),
    "kaching": (lambda: mix(gain(noise(0.25, d=0.06, lp=0.7, hp=0.5), 0.5), tone(2093, 2093, 1.0, d=0.35), gain(tone(2637, 2637, 0.9, d=0.3), 0.6), offsets=[0, 0.08, 0.08]), "coins and a bell: money in"),
    # movement
    "whoosh": (lambda: noise(0.45, a=0.15, d=0.12, sweep=(0.02, 0.35)), "air passing; loudest a third of the way in, so start it 4-5 frames before the move's fastest frame"),
    "whoosh_in": (lambda: swell(noise(0.42, a=0.001, d=FLAT, sweep=(0.02, 0.5)), 0.34, power=2.4, tail=0.08), "a whoosh that grows and peaks just before it ends: place it with peak_at on a cut or a landing"),
    "riser": (lambda: swell(mix(noise(1.6, a=0.001, d=FLAT, sweep=(0.01, 0.55)), gain(tone(220, 880, 1.6, a=0.001, d=FLAT, wave_="tri", vib=0.01), 0.3)), 1.5, power=2.6, tail=0.1),
              "1.5 s of rising tension that peaks at its end: peak_at the reveal, with silence or a hit right after"),
    "swoosh_up": (lambda: mix(noise(0.3, a=0.08, d=0.1, sweep=(0.05, 0.5)), gain(tone(300, 1200, 0.3, d=0.15), 0.25)), "a quick upward sweep: a card or a title flying in"),
    "slide_up": (lambda: tone(400, 1600, 0.45, a=0.02, d=0.6, vib=0.012), "a slide whistle going up: something rising, a jump"),
    "slide_down": (lambda: tone(1500, 350, 0.55, a=0.02, d=0.7, vib=0.012), "a slide whistle going down: something falling; a hit should follow it"),
    "zip": (lambda: tone(300, 2500, 0.12, a=0.002, d=0.08, wave_="tri"), "a fast zip: a dash, a quick exit"),
    # impacts and comedy
    "boing": (lambda: tone(140, 220, 0.6, a=0.003, d=0.25, vib=0.18, wave_="tri"), "a spring: a bounce, a wobble"),
    "thud": (lambda: mix(tone(110, 50, 0.3, a=0.002, d=0.08), gain(noise(0.12, d=0.03, lp=0.08), 0.8)), "a soft heavy landing: a body, a bag, a sit"),
    "sub_hit": (lambda: mix(tone(62, 36, 0.9, a=0.003, d=0.26), gain(noise(0.16, d=0.04, lp=0.06), 0.9), gain(noise(0.02, d=0.004, lp=0.5), 0.35)),
                "a deep trailer hit: the hook's frame 0, the reveal, the title landing"),
    "bonk": (lambda: mix(tone(520, 380, 0.2, a=0.001, d=0.05, wave_="tri"), gain(noise(0.05, d=0.01, lp=0.5), 0.5)), "a hollow knock on the head"),
    "crash": (lambda: mix(gain(noise(0.6, d=0.18, lp=0.75, hp=0.4), 0.9), *[gain(tone(f, f, 0.35, d=0.07), 0.25) for f in (2900, 3700, 4400, 3300)],
                          offsets=[0, 0.02, 0.09, 0.15, 0.24]), "something breaks: a cup, a plate, glass"),
    "squeak": (lambda: tone(1800, 2600, 0.14, a=0.005, d=0.1, vib=0.04), "a small squeak: a push, a toy, a shoe"),
    "honk": (lambda: tone(330, 300, 0.35, a=0.01, d=0.5, wave_="soft_sq"), "a clown horn: a wrong answer, a silly shout"),
    "scratch": (lambda: mix(noise(0.35, a=0.01, d=0.15, sweep=(0.6, 0.05)), gain(tone(900, 200, 0.35, d=0.2, wave_="soft_sq"), 0.25)), "a short rip downward: a soft stop"),
    "record_scratch": (lambda: mix(tone(1500, 170, 0.17, a=0.004, d=0.4, wave_="soft_sq", vib=0.03), gain(noise(0.17, a=0.004, d=0.3, sweep=(0.7, 0.08)), 0.7),
                                   gain(tone(240, 1000, 0.11, a=0.006, d=0.3, wave_="soft_sq", vib=0.03), 0.7), gain(noise(0.11, a=0.006, d=0.3, sweep=(0.1, 0.6)), 0.5),
                                   offsets=[0, 0, 0.19, 0.19]), "a record scratch, down then back: the freeze frame, 'wait, what?'; the music should stop with it"),
    "drumroll": (lambda: mix(*[gain(noise(0.06, d=0.02, lp=0.25), 0.5 + 0.5 * (i / 30)) for i in range(30)], offsets=[i * 0.045 for i in range(30)]), "1.4 s of building snare: before a reveal"),
    "nom": (lambda: mix(*[gain(mix(noise(0.07, d=0.02, lp=0.15), tone(240, 180, 0.07, d=0.03)), 0.8) for _ in range(3)], offsets=[0, 0.16, 0.32]), "three bites"),
    "snore": (lambda: mix(gain(noise(1.0, a=0.35, d=0.6, lp=0.04), 1.4), gain(tone(90, 80, 1.0, a=0.3, d=0.6, wave_="soft_sq"), 0.25)), "one snore"),
    "tweet": (lambda: mix(*[gain(tone(3000, 4200, 0.08, d=0.05), 0.6) for _ in range(3)], offsets=[0, 0.11, 0.2]), "a bird: morning, calm after the storm"),
    "heart": (lambda: mix(tone(880, 1320, 0.25, d=0.12), gain(tone(1320, 1760, 0.25, d=0.12), 0.6), offsets=[0, 0.1]), "two warm rising notes: affection"),
    "tada": (lambda: mix(*[gain(tone(f, f, 1.2, d=0.5, wave_="tri"), 0.35) for f in (523, 659, 784, 1047)], offsets=[0, 0.07, 0.14, 0.21]), "a fanfare chord: success"),
    "wah": (lambda: mix(*[gain(tone(f, f * 0.94, 0.44, a=0.03, d=0.6, wave_="soft_sq", vib=0.02), 0.4) for f in (392, 370, 349, 311)], offsets=[0, 0.42, 0.84, 1.26]), "the sad trombone: a plan fails"),
}


def render(name):
    """The effect as samples peaking at 0.85, with its length and the time of its loudest 10 ms."""
    p = EFFECTS[name][0]()
    top = max(1e-9, max(abs(v) for v in p))
    p = edge([v / top * 0.85 for v in p], min(0.03, len(p) / SR / 4))
    w, best, at = int(SR * 0.01), -1.0, 0
    for i in range(0, max(1, len(p) - w), w // 2):
        e = sum(v * v for v in p[i:i + w])
        if e > best:
            best, at = e, i
    return p, len(p) / SR, (at + w / 2) / SR


def write(path, samples):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", (int(v * 32767) for v in samples)).tobytes())


if __name__ == "__main__":
    if "-h" in sys.argv or "--help" in sys.argv:
        print(__doc__)
        sys.exit(0)
    if "--names" in sys.argv:
        print(" ".join(EFFECTS)); sys.exit()
    if "--list" in sys.argv:
        print(f"{'name':<15}{'length':>7}{'peak at':>9}   use")
        for name in EFFECTS:
            _, length, peak = render(name)
            print(f"{name:<15}{length:>6.2f}s{peak:>8.2f}s   {EFFECTS[name][1]}")
        sys.exit()
    out = sys.argv[1] if len(sys.argv) > 1 else "public/audio/sfx"
    os.makedirs(out, exist_ok=True)
    index = {}
    for name in EFFECTS:
        samples, length, peak = render(name)
        write(os.path.join(out, f"{name}.wav"), samples)
        index[name] = {"len": round(length, 3), "peak": round(peak, 3), "use": EFFECTS[name][1]}
    json.dump(index, open(os.path.join(out, "index.json"), "w"), indent=1)
    print(f"{len(EFFECTS)} effects → {out} (peaks in index.json): " + " ".join(EFFECTS))
