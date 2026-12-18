#!/usr/bin/env python3
"""Cartoon sound effects made in code (no downloads, no credits): pops, boings, whooshes, dings.

usage:  python3 sfx.py [out_dir]        (default public/audio/sfx)
        python3 sfx.py --list

Every effect is short, soft-edged and mixed for comedy timing. Put them in audio_cues.json:
  "sfx": [{"file": "sfx/boing.wav", "at": 3.4, "gain_db": -4}, ...]
and set "sfx_bus_db" to about -6 for ads (comic effects are part of the joke), -14 to -18 for quiet stories.
Never land an effect on a key spoken word; put it just before or after.
"""
import math, os, random, sys, wave, array

SR = 44100
rng = random.Random(11)


def env_ad(t, a, d):
    return min(1.0, t / a) * math.exp(-t / d) if a > 0 else math.exp(-t / d)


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
    return out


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
    return out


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


def fade_out(p, dur=0.03):
    n = int(SR * dur)
    for i in range(min(n, len(p))):
        p[-1 - i] *= i / n
    return p


EFFECTS = {
    # tiny UI/cartoon accents
    "pop": lambda: tone(520, 1400, 0.09, a=0.001, d=0.03, wave_="tri"),
    "boop": lambda: tone(700, 520, 0.12, a=0.002, d=0.05),
    "tick": lambda: mix(noise(0.03, d=0.006, lp=0.9, hp=0.6), tone(2400, 2400, 0.03, d=0.008)),
    "ding": lambda: mix(tone(1568, 1568, 1.2, d=0.45), gain(tone(3136, 3136, 0.8, d=0.2), 0.3), gain(tone(4700, 4700, 0.4, d=0.08), 0.15)),
    "ping": lambda: mix(tone(1320, 1320, 0.5, d=0.15), gain(tone(1980, 1980, 0.5, d=0.12), 0.5), offsets=[0, 0.07]),
    "chime": lambda: mix(*[gain(tone(f, f, 1.0, d=0.35), 0.5) for f in (1047, 1319, 1568, 2093, 2637)], offsets=[0, 0.06, 0.12, 0.18, 0.24]),
    "sparkle": lambda: mix(*[gain(tone(f, f * 1.01, 0.5, d=0.09), 0.35) for f in (2637, 3136, 3520, 4186, 3951, 4699, 5274)],
                           offsets=[0, 0.04, 0.09, 0.13, 0.18, 0.22, 0.27]),
    "kaching": lambda: mix(gain(noise(0.25, d=0.06, lp=0.7, hp=0.5), 0.5), tone(2093, 2093, 1.0, d=0.35), gain(tone(2637, 2637, 0.9, d=0.3), 0.6), offsets=[0, 0.08, 0.08]),
    # movement
    "whoosh": lambda: noise(0.45, a=0.15, d=0.12, sweep=(0.02, 0.35)),
    "swoosh_up": lambda: mix(noise(0.3, a=0.08, d=0.1, sweep=(0.05, 0.5)), gain(tone(300, 1200, 0.3, d=0.15), 0.25)),
    "slide_up": lambda: tone(400, 1600, 0.45, a=0.02, d=0.6, vib=0.012),
    "slide_down": lambda: tone(1500, 350, 0.55, a=0.02, d=0.7, vib=0.012),
    "zip": lambda: tone(300, 2500, 0.12, a=0.002, d=0.08, wave_="tri"),
    # impacts and comedy
    "boing": lambda: tone(140, 220, 0.6, a=0.003, d=0.25, vib=0.18, wave_="tri"),
    "thud": lambda: mix(tone(110, 50, 0.3, a=0.002, d=0.08), gain(noise(0.12, d=0.03, lp=0.08), 0.8)),
    "bonk": lambda: mix(tone(520, 380, 0.2, a=0.001, d=0.05, wave_="tri"), gain(noise(0.05, d=0.01, lp=0.5), 0.5)),
    "crash": lambda: mix(gain(noise(0.6, d=0.18, lp=0.75, hp=0.4), 0.9), *[gain(tone(f, f, 0.35, d=0.07), 0.25) for f in (2900, 3700, 4400, 3300)],
                         offsets=[0, 0.02, 0.09, 0.15, 0.24]),
    "squeak": lambda: tone(1800, 2600, 0.14, a=0.005, d=0.1, vib=0.04),
    "honk": lambda: tone(330, 300, 0.35, a=0.01, d=0.5, wave_="soft_sq"),
    "scratch": lambda: mix(noise(0.35, a=0.01, d=0.15, sweep=(0.6, 0.05)), gain(tone(900, 200, 0.35, d=0.2, wave_="soft_sq"), 0.25)),
    "drumroll": lambda: mix(*[gain(noise(0.06, d=0.02, lp=0.25), 0.5 + 0.5 * (i / 30)) for i in range(30)], offsets=[i * 0.045 for i in range(30)]),
    "nom": lambda: mix(*[gain(mix(noise(0.07, d=0.02, lp=0.15), tone(240, 180, 0.07, d=0.03)), 0.8) for _ in range(3)], offsets=[0, 0.16, 0.32]),
    "snore": lambda: mix(gain(noise(1.0, a=0.35, d=0.6, lp=0.04), 1.4), gain(tone(90, 80, 1.0, a=0.3, d=0.6, wave_="soft_sq"), 0.25)),
    "tweet": lambda: mix(*[gain(tone(3000, 4200, 0.08, d=0.05), 0.6) for _ in range(3)], offsets=[0, 0.11, 0.2]),
    "heart": lambda: mix(tone(880, 1320, 0.25, d=0.12), gain(tone(1320, 1760, 0.25, d=0.12), 0.6), offsets=[0, 0.1]),
    "tada": lambda: mix(*[gain(tone(f, f, 1.2, d=0.5, wave_="tri"), 0.35) for f in (523, 659, 784, 1047)], offsets=[0, 0.07, 0.14, 0.21]),
    "wah": lambda: mix(*[gain(tone(f, f * 0.94, 0.42, a=0.03, d=0.6, wave_="soft_sq", vib=0.02), 0.4) for f in (392, 370, 349, 311)], offsets=[0, 0.42, 0.84, 1.26]),
}


def write(path, samples):
    peak = max(1e-9, max(abs(v) for v in samples))
    samples = fade_out([v / peak * 0.85 for v in samples])
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", (int(v * 32767) for v in samples)).tobytes())


if __name__ == "__main__":
    if "--list" in sys.argv:
        print(" ".join(EFFECTS)); sys.exit()
    out = sys.argv[1] if len(sys.argv) > 1 else "public/audio/sfx"
    os.makedirs(out, exist_ok=True)
    for name, fn in EFFECTS.items():
        write(os.path.join(out, f"{name}.wav"), fn())
    print(f"{len(EFFECTS)} effects → {out}: " + " ".join(EFFECTS))
