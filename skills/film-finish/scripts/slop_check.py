#!/usr/bin/env python3
"""Measure the tells of generated video in any MP4, and lay the shots side by side to look at.

Usage:  python3 slop_check.py film.mp4 [--kind film|motion] [--out review/slop]

Measured, because the maker of a film is the worst judge of it:
  shots     how many, how long, and whether they are all the same length (real editing is uneven)
  flatness  how much of the picture is perfectly even colour (fine in graphic design, a tell in a film)
  tone      whether the picture has real darks and real lights, or a grey middle
  colour    how much is the blue-violet range that generators default to
  framing   whether every shot puts its weight dead centre
  repeats   shots that are nearly the same picture as the one before
  sound     missing, digitally silent, or one flat level from start to end
Writes shots.jpg (one frame per shot, in order) and report.json. A flag is a question, not a verdict: if it
was a decision, say why in REVIEW.md; if nobody decided it, fix it. Only needs ffmpeg.
"""
import argparse, json, os, re, statistics as st, subprocess, sys

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("video")
ap.add_argument("--kind", default="film", choices=["film", "motion"])
ap.add_argument("--out", default="review/slop")
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)


def sh(*c, raw=False):
    p = subprocess.run(c, capture_output=True)
    return p.stdout if raw else (p.stdout + p.stderr).decode("utf8", "replace")


info = json.loads(sh("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-show_entries", "format=duration", "-of", "json", a.video) or "{}")
vs = next((s for s in info.get("streams", []) if s["codec_type"] == "video"), None)
if not vs:
    sys.exit(f"No video stream in {a.video}")
W, H, dur = vs["width"], vs["height"], float(info["format"]["duration"])
flags, ok = [], []
flag = lambda name, text, fix: flags.append((name, text, fix))

# shots
t = [float(x) for x in re.findall(r"pts_time:([\d.]+)", sh("ffmpeg", "-i", a.video, "-vf", "scale=320:-2,select='gt(scene,0.22)',showinfo", "-an", "-f", "null", "-"))]
cuts = [0.0]
for x in t:
    if x - cuts[-1] > 0.3 and dur - x > 0.2:
        cuts.append(x)
L = [b - c for c, b in zip(cuts, cuts[1:] + [dur])]
mids = [c + l * 0.5 for c, l in zip(cuts, L)]
cv = st.pstdev(L) / st.mean(L) if len(L) > 1 else 0
if len(L) == 1 and dur > 12:
    flag("shots", f"one unbroken {dur:.0f} s shot", "cut to a closer or wider view when the thought changes, unless the single take is the idea")
elif len(L) >= 4 and cv < 0.22:
    flag("shots", f"{len(L)} shots, all about {st.mean(L):.1f} s (variation {cv:.0%})", "hold the shot that matters twice as long; cut the ones around it shorter")
else:
    ok.append(f"shots: {len(L)}, {min(L):.1f}-{max(L):.1f} s, variation {cv:.0%}")


def grab(ts, vf, fmt, w, h):
    n = w * h * (3 if fmt == "rgb24" else 1)
    d = sh("ffmpeg", "-v", "error", "-ss", f"{ts:.3f}", "-i", a.video, "-frames:v", "1", "-vf", vf, "-f", "rawvideo", "-pix_fmt", fmt, "-", raw=True)
    return d if len(d) == n else None


flat, lo, hi, violet, centre, small = [], [], [], [], [], []
bw, bh = min(W, 960) // 8 * 8, min(H, 540) // 8 * 8
for m in mids[:24]:
    g = grab(m, f"crop={bw}:{bh}", "gray", bw, bh)  # at full size: scaling down would hide the grain
    if g:
        even = tot = 0
        for y in range(0, bh, 16):
            for x in range(0, bw, 16):
                b = b"".join(g[(y + j) * bw + x:(y + j) * bw + x + 8] for j in range(8))
                tot += 1
                even += max(b) - min(b) <= 2
        flat.append(even / tot)
    c = grab(m, "scale=96:54", "rgb24", 96, 54)
    if not c:
        continue
    Y, v, wx, ws = [], 0, 0.0, 0.0
    for i in range(0, len(c), 3):
        r, gr, b = c[i], c[i + 1], c[i + 2]
        Y.append(0.2126 * r + 0.7152 * gr + 0.0722 * b)
        mx, mn = max(r, gr, b), min(r, gr, b)
        if mx > 50 and mx - mn > 0.38 * mx and b == mx and r > gr:  # blue-to-violet, and strong
            v += 1
    for y in range(1, 53):
        for x in range(1, 95):
            e = abs(Y[y * 96 + x + 1] - Y[y * 96 + x - 1]) + abs(Y[(y + 1) * 96 + x] - Y[(y - 1) * 96 + x])
            wx += e * x
            ws += e
    s = sorted(Y)
    lo.append(s[int(len(s) * 0.02)]); hi.append(s[int(len(s) * 0.985)])
    violet.append(v / len(Y)); centre.append(abs(wx / max(ws, 1e-6) / 95 - 0.5) if ws > 400 else None)
    small.append(Y)

f = st.mean(flat) if flat else 0
if a.kind == "film" and f > 0.35:
    flag("flatness", f"{f:.0%} of the picture is perfectly even colour", "light the surfaces, give them texture, add grain (cinematic-film does all three; cinema.tsx for 2D)")
else:
    ok.append(f"flatness: {f:.0%} perfectly even")
spread = [h - l for l, h in zip(lo, hi)]
if spread and st.median(spread) < 85:
    flag("tone", f"the middle shot only uses {st.median(spread):.0f} of 255 levels", "decide what is nearly black and what is nearly white in every shot")
elif spread:
    ok.append(f"tone: {st.median(spread):.0f}/255 levels in use, darkest {min(lo):.0f}, lightest {max(hi):.0f}")
vi = st.mean(violet) if violet else 0
(flag("colour", f"{vi:.0%} strong blue-violet", "take the palette from the subject (its materials, its place, its time of day)") if vi > 0.2 else ok.append(f"colour: {vi:.0%} strong blue-violet"))
cc = [c for c in centre if c is not None]
share = sum(c < 0.035 for c in cc) / len(cc) if cc else 0
(flag("framing", f"{share:.0%} of shots put their weight dead centre", "move the subject to a third and let the space it looks into do some work") if len(cc) >= 4 and share > 0.6 else ok.append(f"framing: {share:.0%} of shots dead centre"))
rep = []
for i in range(1, len(small)):
    A, B = small[i - 1], small[i]
    d = sum(abs(x - y) for x, y in zip(A, B)) / len(A)
    if d < 7:
        rep.append(i + 1)
(flag("repeats", f"shot {', '.join(map(str, rep))} is nearly the same picture as the one before", "change size by at least two steps (wide to close), or the angle by 30 degrees or more") if rep else ok.append("repeats: none"))

if not any(s["codec_type"] == "audio" for s in info["streams"]):
    flag("sound", "no sound at all", "add a place (room, wind), then the few sounds the story needs")
else:
    e = sh("ffmpeg", "-i", a.video, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-")
    I, R = re.findall(r"I:\s+(-?[\d.]+) LUFS", e), re.findall(r"LRA:\s+([\d.]+) LU", e)
    sil = re.findall(r"silence_duration: ([\d.]+)", sh("ffmpeg", "-i", a.video, "-af", "silencedetect=n=-75dB:d=0.7", "-vn", "-f", "null", "-"))
    loud, rng = float(I[-1]), float(R[-1])
    if loud < -50:
        flag("sound", "the sound track is silent", "check that the mix is connected")
    elif sil and a.kind == "film":
        flag("sound", f"{len(sil)} stretch(es) of digital silence, {max(map(float, sil)):.1f} s the longest", "even silence has a sound: put a quiet room or wind under it")
    elif rng < 3 and dur > 15:
        flag("sound", f"one flat level throughout (range {rng} LU)", "let a quiet moment be quiet so the loud one lands")
    else:
        ok.append(f"sound: {loud} LUFS, range {rng} LU")

# one frame per shot
tmp = os.path.join(a.out, "_s")
os.makedirs(tmp, exist_ok=True)
use = mids[:24]
for i, m in enumerate(use):
    sh("ffmpeg", "-v", "error", "-y", "-ss", f"{m:.3f}", "-i", a.video, "-frames:v", "1", "-vf", "scale=640:-2", os.path.join(tmp, f"{i:02d}.png"))
cols = 3 if W >= H else 6
sh("ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(tmp, "%02d.png"), "-vf", f"tile={cols}x{-(-len(use) // cols)}:padding=8:color=white", "-frames:v", "1", "-q:v", "3", os.path.join(a.out, "shots.jpg"))
for x in os.listdir(tmp):
    os.remove(os.path.join(tmp, x))
os.rmdir(tmp)
json.dump({"video": a.video, "seconds": round(dur, 2), "shots": [round(x, 2) for x in L], "flags": [dict(zip(("what", "found", "try"), x)) for x in flags], "fine": ok}, open(os.path.join(a.out, "report.json"), "w"), indent=1)
print(f"{a.video}: {len(flags)} flag(s)")
for n, x, fix in flags:
    print(f"  FLAG {n}: {x}\n       -> {fix}")
for x in ok:
    print(f"  ok   {x}")
print(f"  look at {a.out}/shots.jpg")
