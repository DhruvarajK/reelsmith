#!/usr/bin/env python3
"""Measure a rendered film or ad and write review sheets, so "done" is measured, not eyeballed.

Usage (inside the project):
    python3 review.py out/ad_A.mp4 [--project .] [--hold-end 4] [--dead 3]

It writes review/<video name>/:
    frame0.png     the first frame (the thumbnail people scroll past)
    phone.jpg      one frame a second at 360 px wide: can everything be read on a phone?
    safe.jpg       the key frames with the platform's UI zones shaded red (9:16 only): nothing
                   that must be read or the product may sit in red
    measured.md    the numbers below, plus suggested P0/P1 notes
and prints a summary. You write REVIEW.md yourself (see the skill's qa.md) using these numbers.

What it measures (all with ffmpeg; no extra installs):
- size, frame rate, length, whether there is sound
- frame 0: brightness and detail (an empty or dark first frame loses the scroll)
- dead stretches: more than --dead seconds where nothing visibly changes (compared every 0.25 s);
  the last --hold-end seconds (the end card) are allowed to hold
- sound: loudness (LUFS), true peak, whether there is sound in the first 0.3 s, when the first
  sound starts, the loudest moment and how far the sound drops in the 2 s before it
- hook titles (story-ads projects): whether each is on screen long enough to read (0.5 s + 0.3 s a word)
The key frames come from src/timeline.json (story-ads) or public/audio/narration.lines.json
(story-animator) when present: frame 0 plus each narration line's start + 0.4 s.

Safe zone (9:16 at 1080 x 1920): y 288-1248, x 120-888, and x <= 780 below y 840 (TikTok, Reels and
Shorts together; from HeyGen's HyperFrames vertical guide). Re-check these when the apps change.
"""
import json, os, re, subprocess, sys

args = sys.argv[1:]
if not args or args[0] in ("-h", "--help"):
    sys.exit(__doc__)
video = args[0]
opt = lambda name, default: args[args.index(name) + 1] if name in args else default
project = opt("--project", ".")
hold_end = float(opt("--hold-end", "4"))
dead_s = float(opt("--dead", "3"))
name = os.path.splitext(os.path.basename(video))[0]
out = os.path.join(project, "review", name)
os.makedirs(out, exist_ok=True)


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def ff(vf_or_af, audio=False, extra=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", video] + (extra or [])
    cmd += (["-vn", "-af", vf_or_af] if audio else ["-an", "-vf", vf_or_af]) + ["-f", "null", "-"]
    return run(cmd)


def meta_series(text, key):
    """Parse ffmpeg metadata=print output into [(time, value)]."""
    rows, t = [], None
    for line in text.splitlines():
        m = re.search(r"pts_time:([\d.]+)", line)
        if m:
            t = float(m.group(1))
        elif line.startswith(key + "=") and t is not None:
            try:
                rows.append((t, float(line.split("=", 1)[1])))
            except ValueError:
                pass
    return rows


# ── basics ──
p = run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate", "-show_entries", "format=duration", "-of", "json", video])
info = json.loads(p.stdout or "{}")
streams = info.get("streams", [])
vs = next((s for s in streams if s.get("codec_type") == "video"), None)
if not vs:
    sys.exit(f"No video stream in {video}")
W, H = int(vs["width"]), int(vs["height"])
num, den = (int(x) for x in vs["r_frame_rate"].split("/"))
fps = num / den
dur = float(info["format"]["duration"])
has_audio = any(s.get("codec_type") == "audio" for s in streams)
vertical = W / H < 0.7
notes = []  # (priority, text)

# ── key frames: frame 0 + each narration line start ──
times = [0.0]
variant = None
m = re.search(r"_([A-Z])$", name)
tl_path = os.path.join(project, "src", "timeline.json")
beats_path = os.path.join(project, "beats.json")
voice_start = 0.1
if os.path.exists(beats_path):
    voice_start = json.load(open(beats_path)).get("voice_start_s", 0.1)
rows = []
if os.path.exists(tl_path):
    T = json.load(open(tl_path))
    variant = m.group(1) if m and m.group(1) in T else ("main" if "main" in T else next(iter(T)))
    rows = T[variant]
    times += [voice_start + r["s"] + 0.4 for r in rows]
else:
    nl = os.path.join(project, "public", "audio", "narration.lines.json")
    if os.path.exists(nl):
        L = json.load(open(nl))
        items = L.values() if isinstance(L, dict) else L
        for it in items:
            s = it.get("s") if isinstance(it, dict) else None
            if isinstance(s, (int, float)):
                times.append(0.5 + s + 0.4)
times = sorted({round(t, 2) for t in times if t < dur - 0.05})

# ── frame 0 ──
run(["ffmpeg", "-v", "error", "-y", "-i", video, "-frames:v", "1", os.path.join(out, "frame0.png")])
r = run(["ffmpeg", "-hide_banner", "-i", video, "-frames:v", "1", "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"])
f0 = {k: v for k, v in re.findall(r"lavfi\.signalstats\.(YAVG|SATAVG)=([\d.]+)", r.stdout)}
r = run(["ffmpeg", "-hide_banner", "-i", video, "-frames:v", "1", "-vf", "scale=540:-2,edgedetect=low=0.08:high=0.2,signalstats,metadata=print:file=-", "-f", "null", "-"])
edge = re.findall(r"lavfi\.signalstats\.YAVG=([\d.]+)", r.stdout)
bright = float(f0.get("YAVG", 0))
detail = float(edge[0]) if edge else 0.0
if detail < 2:
    notes.append(("P0", f"t=0.0s · frame 0 · almost empty (detail {detail:.1f}) → open on the action, big and close"))
if bright < 50:
    notes.append(("P1", f"t=0.0s · frame 0 · dark (brightness {bright:.0f}/255) → light the subject, lift the background"))

# ── motion: what changes every 0.25 s ──
r = ff("fps=4,scale=270:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-")
diffs = meta_series(r.stdout, "lavfi.signalstats.YAVG")
STILL = 0.35  # mean pixel change (0-255) under which a quarter second reads as "nothing new"
dead = []
start = None
for t, d in diffs:
    if d < STILL:
        start = t if start is None else start
    else:
        if start is not None and t - start >= dead_s:
            dead.append((start, t))
        start = None
if start is not None and diffs and diffs[-1][0] - start >= dead_s:
    dead.append((start, diffs[-1][0]))
dead = [(a, b) for a, b in dead if a < dur - hold_end]
for a, b in dead:
    notes.append(("P1", f"t={a:.1f}s · {b - a:.1f} s with nothing new on screen → add a move, a reaction or a cut"))
moving = sum(1 for _, d in diffs if d >= STILL) / max(1, len(diffs))

# ── sound ──
snd = {}
if has_audio:
    r = ff("ebur128=peak=true:metadata=1,ametadata=print:key=lavfi.r128.M:file=-", audio=True)
    mom = meta_series(r.stdout, "lavfi.r128.M")
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    pk = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    snd["lufs"] = float(i[-1]) if i else None
    snd["true_peak"] = float(pk[-1]) if pk else None
    r = run(["ffmpeg", "-hide_banner", "-i", video, "-t", "0.3", "-vn", "-af", "astats=metadata=0", "-f", "null", "-"])
    p0 = re.findall(r"Peak level dB:\s+(-?[\d.inf]+)", r.stderr)
    try:
        snd["peak_first_0_3s"] = float(p0[-1])
    except (ValueError, IndexError):
        snd["peak_first_0_3s"] = -120.0
    # momentary loudness uses a 0.4 s window, so values lag the sound by ~0.2-0.4 s
    real = [(t, v) for t, v in mom if v > -70]
    first = next((t for t, v in real if v > -45), None)
    snd["first_sound_s"] = None if first is None else round(max(0.0, first - 0.4), 2)
    # the loudest moment of the story (after the first 2.5 s, before the end card) and the dip before it
    body = [(t, v) for t, v in mom if 2.5 <= t < dur - hold_end]
    if body:
        lt, lv = max(body, key=lambda x: x[1])
        before = [v for t, v in mom if lt - 2.0 <= t < lt - 0.3 and v > -70]
        snd["loudest_s"] = round(lt - 0.3, 1)
        snd["loudest_lufs"] = round(lv, 1)
        snd["drop_before_loudest_db"] = round(lv - min(before), 1) if before else None
    if snd["peak_first_0_3s"] < -45:
        notes.append(("P1", "t=0.0s · sound · silent first 0.3 s → put a hit or a tick on frame 0 and start the voice at 0.1 s"))
    if snd.get("lufs") is not None and not (-16.5 <= snd["lufs"] <= -12.5):
        notes.append(("P1", f"sound · loudness {snd['lufs']} LUFS → aim for about -14 (mix.py normalises)"))
    if snd.get("true_peak") is not None and snd["true_peak"] > -0.5:
        notes.append(("P1", f"sound · true peak {snd['true_peak']} dBFS → keep it at or under -1"))
else:
    notes.append(("P0", "sound · the file has no audio stream → render with the mix"))

# ── hook titles held long enough to read (story-ads) ──
story_ts = os.path.join(project, "src", "story.ts")
if rows and os.path.exists(story_ts) and variant:
    src = open(story_ts).read()
    mt = re.search(r"HOOK_TITLES[^{]*\{([^}]*)\}", src, re.S)
    titles = dict(re.findall(r'([A-Z])\s*:\s*"([^"]*)"', mt.group(1))) if mt else {}
    keys_all = [set(r_["k"] for r_ in rs) for rs in T.values()]
    shared = set.intersection(*keys_all) if keys_all else set()
    first_body = next((r_ for r_ in rows if r_["k"] in shared), None)
    if variant in titles and first_body:
        on = voice_start + first_body["s"] + 0.2
        words = len(titles[variant].replace("*", "").split())
        need = 0.5 + 0.3 * words
        snd["hook_title"] = {"text": titles[variant], "on_screen_s": round(on, 2), "needs_s": round(need, 2)}
        if on < need:
            notes.append(("P0", f"t=0.0s · hook title · on screen {on:.1f} s, needs {need:.1f} s for {words} words → cut words or hold it longer"))
        if words > 6:
            notes.append(("P1", f"t=0.0s · hook title · {words} words → 5 or fewer read in one glance"))

# ── sheets ──
cols = 6
n = max(1, int(dur))
run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"fps=1,scale=360:-2,tile={cols}x{(n + cols - 1) // cols}:padding=6:color=white", "-frames:v", "1", os.path.join(out, "phone.jpg")])
if vertical:
    s = W / 1080
    boxes = [(0, 0, W, 288 * s), (0, 1248 * s, W, H - 1248 * s), (0, 0, 120 * s, H), (888 * s, 0, W - 888 * s, 840 * s), (780 * s, 840 * s, W - 780 * s, 408 * s)]
    draw = ",".join(f"drawbox=x={x:.0f}:y={y:.0f}:w={w:.0f}:h={h:.0f}:color=red@0.28:t=fill" for x, y, w, h in boxes)
else:
    draw = "null"
tmp = os.path.join(out, "_k")
os.makedirs(tmp, exist_ok=True)
for i, t in enumerate(times[:24]):
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1", "-vf", f"{draw},scale=300:-2", os.path.join(tmp, f"k{i:02d}.png")])
k = len(times[:24])
run(["ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(tmp, "k%02d.png"), "-vf", f"tile={cols}x{(k + cols - 1) // cols}:padding=6:color=white", "-frames:v", "1", os.path.join(out, "safe.jpg")])
for fn in os.listdir(tmp):
    os.remove(os.path.join(tmp, fn))
os.rmdir(tmp)

# ── report ──
order = {"P0": 0, "P1": 1, "P2": 2}
notes.sort(key=lambda x: order[x[0]])
result = {
    "video": video, "size": [W, H], "fps": round(fps, 2), "length_s": round(dur, 2), "audio": has_audio,
    "frame0": {"brightness": round(bright, 1), "detail": round(detail, 1)},
    "moving_share": round(moving, 2), "dead_stretches": [[round(a, 2), round(b, 2)] for a, b in dead],
    "sound": snd, "key_frames_s": times[:24], "notes": [f"{p_} {t_}" for p_, t_ in notes],
}
json.dump(result, open(os.path.join(out, "review.json"), "w"), indent=1)
md = [f"# Measured: {name}", "",
      f"- {W} × {H}, {fps:g} fps, {dur:.2f} s, sound: {'yes' if has_audio else 'NO'}",
      f"- Frame 0: brightness {bright:.0f}/255, detail {detail:.1f} (under 2 reads as empty)",
      f"- Something changes in {moving * 100:.0f}% of quarter-seconds; dead stretches over {dead_s:g} s: {len(dead)}"]
if snd:
    md.append(f"- Sound: {snd.get('lufs')} LUFS, true peak {snd.get('true_peak')} dBFS, first-0.3 s peak {snd.get('peak_first_0_3s')} dB, "
              f"first sound ≈ {snd.get('first_sound_s')} s, loudest at ≈ {snd.get('loudest_s')} s ({snd.get('loudest_lufs')} LUFS), "
              f"drop in the 2 s before it: {snd.get('drop_before_loudest_db')} dB")
    if "hook_title" in snd:
        h = snd["hook_title"]
        md.append(f"- Hook title \"{h['text']}\": on screen {h['on_screen_s']} s (needs {h['needs_s']} s)")
md += ["", "Sheets: `frame0.png`, `phone.jpg` (one frame a second at phone width), `safe.jpg` (key frames, platform UI in red).",
       "", "## Suggested notes (measured)", ""] + ([f"- **{p_}** {t_}" for p_, t_ in notes] or ["- none from the measurements; now look at the sheets"])
open(os.path.join(out, "measured.md"), "w").write("\n".join(md) + "\n")
print("\n".join(md))
print(f"\n-> {out}/")
