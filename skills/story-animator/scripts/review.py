#!/usr/bin/env python3
"""Measure a rendered film or ad and write review sheets, so "done" is measured, not eyeballed.

Usage (inside the project):
    python3 review.py out/ad_A.mp4 [--kind ad|story] [--project .] [--hold-end 4] [--dead 1.5] [--voice-start 0.5]

--kind: "ad" when src/timeline.json has hook variants (or src/Ad.tsx exists), otherwise "story". It sets the limits:
    ad      nothing new for 1.5 s is a dead stretch; the hook must cut and pay off fast (see below)
    story   nothing new for 3 s is a dead stretch

It writes review/<video name>/:
    frame0.png        the first frame (the thumbnail people scroll past)
    phone_<n>.jpg     the film at phone size, 8 frames a page (one frame a second; every 2 s for long films)
    safe_<n>.jpg      the key frames, 8 a page, with the platform's zones shaded (9:16 only)
    measured.md       the numbers below, plus suggested P0/P1 notes
    review.json       the same numbers for a script
A file under 12 s is read as a hook clip (out/hook_A.mp4): no end card is excused and its loudness
is not judged. It prints a summary. You write REVIEW.md yourself (see the skill's qa.md) using these numbers.

What it measures (all with ffmpeg; no extra installs):
- size, frame rate, length, whether there is sound
- frame 0: brightness and detail (an empty or dark first frame loses the scroll)
- dead stretches: the picture is blurred first, so film grain does not count as motion; a quarter
  second counts as "something new" when at least 0.4% of the picture visibly changed. The last
  --hold-end seconds (the end card) may hold
- cuts: where they are, the shot lengths and their spread; a rhythm where over 60% of the shots are
  within 15% of one length is flagged (it reads as a slideshow)
- ads: the shots in the first 5 s (more than two), the first shot (2.5 s at most), and the hook's
  first payoff from beats.json (the beat named "hit": by 3.5 s)
- sound: loudness against -14 LUFS, true peak against -1 dB, sound in the first 0.3 s, when the
  first sound starts, the loudest moment and how far the sound drops in the 2 s before it
- hook titles (story-ads): on screen long enough to read (0.5 s + 0.3 s a word), 5 words or fewer
Key frames: frame 0 plus each narration line's start + 0.4 s, from src/timeline.json (voice.py).

Zones on safe_<n>.jpg come from the kit's ONE table (SAFE in src/kit/text.tsx; the copy below is used
when the project has no kit). 9:16, in 1080 x 1920 pixels:
  red    the apps draw here: above y 288, below y 1248 (the bottom 35%), and right of x 960 from
         y 840 down. Nothing to read, no face and no product in red.
  amber  the side margins: left of x 90 and right of x 990 (x 120-960 from y 840 down). No text there.
Other shapes have margins only (amber). Re-check the numbers when the apps change.
"""
import json, os, re, subprocess, sys

args = sys.argv[1:]
if not args or args[0] in ("-h", "--help"):
    print(__doc__)
    sys.exit(0 if len(sys.argv) > 1 else 1)
video = os.path.abspath(args[0])
opt = lambda name, default: args[args.index(name) + 1] if name in args else default
project = opt("--project", ".")
beats_path = os.path.join(project, "beats.json")
beats = json.load(open(beats_path)) if os.path.exists(beats_path) else {}
tl_path = os.path.join(project, "src", "timeline.json")
T = json.load(open(tl_path)) if os.path.exists(tl_path) else {}
# an ad has hook variants (or an Ad.tsx); a story has one narration, "main"
kind = opt("--kind", "ad" if len(T) > 1 or (T and "main" not in T) or os.path.exists(os.path.join(project, "src", "Ad.tsx")) else "story")
if kind not in ("ad", "story"):
    sys.exit('--kind is "ad" or "story"')
hold_end = float(opt("--hold-end", "4"))
dead_s = float(opt("--dead", "1.5" if kind == "ad" else "3"))
name = os.path.splitext(os.path.basename(video))[0]
out = os.path.abspath(os.path.join(project, "review", name))
os.makedirs(out, exist_ok=True)
TARGET_I, TARGET_TP = -14.0, -1.0
# The same table as SAFE in the kit's src/kit/text.tsx, which wins when the project has one.
SAFE = {"9:16": {"w": 1080, "top": 288, "bottom": 1248, "left": 90, "right": 990, "lowFrom": 840, "lowLeft": 120, "lowRight": 960},
        "4:5": {"w": 1080, "top": 96, "bottom": 1160, "left": 76, "right": 1004, "lowFrom": 1350, "lowLeft": 76, "lowRight": 1004},
        "1:1": {"w": 1080, "top": 76, "bottom": 940, "left": 76, "right": 1004, "lowFrom": 1080, "lowLeft": 76, "lowRight": 1004},
        "16:9": {"w": 1920, "top": 64, "bottom": 994, "left": 116, "right": 1804, "lowFrom": 1080, "lowLeft": 116, "lowRight": 1804}}
kit_text = os.path.join(project, "src", "kit", "text.tsx")
if os.path.exists(kit_text):
    for shape_, body_ in re.findall(r'"(9:16|4:5|1:1|16:9)":\s*\{([^}]*)\}', open(kit_text).read()):
        nums = {k: float(v) for k, v in re.findall(r"(\w+):\s*(-?\d+(?:\.\d+)?)\b", body_)}
        if all(k in nums for k in SAFE[shape_]):
            SAFE[shape_] = {k: nums[k] for k in SAFE[shape_]}


def run(cmd, cwd=None):
    return subprocess.run(cmd, capture_output=True, text=True, cwd=cwd)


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
clip = dur < 12  # a hook clip, not a whole film: no end card to excuse, and its loudness is a fragment of the master
if clip and "--hold-end" not in args:
    hold_end = 0.0
ratio = W / H
shape = "9:16" if ratio < 0.7 else "4:5" if ratio < 0.9 else "1:1" if ratio < 1.2 else "16:9"
vertical = shape == "9:16"
notes = []  # (priority, text)

# ── key frames: frame 0 + each narration line start (src/timeline.json, written by voice.py) ──
times = [0.0]
variant = None
m = re.search(r"_([A-Za-z0-9]+)$", name)
voice_start = float(opt("--voice-start", beats.get("voice_start_s", 0.1 if kind == "ad" or beats else 0.5)))  # src/timeline.ts: 0.1 by default
rows = []
if T:
    variant = m.group(1) if m and m.group(1) in T else ("main" if "main" in T else next(iter(T)))
    rows = T[variant]
    times += [voice_start + r["s"] + 0.4 for r in rows]
times = sorted({round(t, 2) for t in times if t < dur - 0.05})
if len(times) > 24:
    times = [times[round(i * (len(times) - 1) / 23)] for i in range(24)]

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

# ── motion and cuts, in one pass over the film ──
# motion: a small blurred grey frame every 0.25 s (grain and codec noise vanish), then the share of pixels that changed by 7 levels or more
# cuts: ffmpeg's scene score on every frame
run(["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", video, "-an", "-filter_complex",
     "[0:v]scale=192:-2:flags=area,split[a][b];"
     "[a]fps=4,format=gray,gblur=sigma=1.5,tblend=all_mode=difference,lut=y='if(gte(val,7),255,0)',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=_motion.txt[o1];"
     "[b]select='gte(scene,0)',metadata=print:key=lavfi.scene_score:file=_scene.txt[o2]",
     "-map", "[o1]", "-f", "null", "-", "-map", "[o2]", "-f", "null", "-"], cwd=out)
read = lambda f: open(os.path.join(out, f)).read() if os.path.exists(os.path.join(out, f)) else ""
diffs = meta_series(read("_motion.txt"), "lavfi.signalstats.YAVG")
scores = meta_series(read("_scene.txt"), "lavfi.scene_score")
for f in ("_motion.txt", "_scene.txt"):
    if os.path.exists(os.path.join(out, f)):
        os.remove(os.path.join(out, f))
STILL = 1.0  # of 255: under 0.4% of the picture changed in a quarter second = nothing new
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
    notes.append(("P1", f"t={a:.1f}s · {b - a:.1f} s with nothing new on screen → a reaction, an action or a cut with a reason; a slow zoom does not count"))
moving = sum(1 for _, d in diffs if d >= STILL) / max(1, len(diffs))

CUT = 0.15  # scene score of a hard cut; drawn films cut at 0.2-0.7, moves inside a shot stay under 0.06
cuts = []
for t, s in scores:
    if s >= CUT and t > 0.1 and (not cuts or t - cuts[-1] >= 0.25):
        cuts.append(round(t, 2))
edges = [0.0] + cuts + [dur]
shots = [round(b - a, 2) for a, b in zip(edges, edges[1:])]
body = [s for a, s in zip(edges, shots) if a < dur - hold_end] or shots
mean = sum(body) / len(body)
spread = (sum((s - mean) ** 2 for s in body) / len(body)) ** 0.5 / mean if mean else 0.0
med = sorted(body)[len(body) // 2]
same = sum(1 for s in body if abs(s - med) <= 0.15 * med) / len(body)
rhythm = {"cuts_s": cuts, "shots": len(shots), "shot_lengths_s": shots, "mean_s": round(mean, 2), "longest_s": max(shots), "shortest_s": min(shots),
          "spread": round(spread, 2), "same_length_share": round(same, 2), "shots_per_minute": round(len(shots) / dur * 60, 1)}
if len(body) >= 5 and same > 0.6:
    notes.append(("P1", f"cut rhythm · {same * 100:.0f}% of the shots are within 15% of {med:.1f} s → let the length follow the story: quick cuts in the build-up, one long hold at the turn"))
hook = {}
if kind == "ad":
    first5 = 1 + sum(1 for c in cuts if c < 5.0)
    hook = {"shots_in_first_5s": first5, "first_shot_s": shots[0]}
    if first5 <= 2:
        notes.append(("P1", f"t=0-5s · hook · {first5} shot{'s' if first5 > 1 else ''} in the first 5 s (hard cuts at {', '.join(f'{c:.1f}' for c in cuts if c < 5) or 'none'}) → more than two: cut to the reaction, a closer angle or the thing about to fall"))
    if shots[0] > 2.5:
        notes.append(("P1", f"t=0.0s · hook · the first shot runs {shots[0]:.1f} s → cut by 2.5 s"))
    # the hook's first payoff, from the beat sheet (the same time rules as src/timeline.ts)
    if rows and beats.get("beats"):
        fr = lambda sec: round(voice_start * 30) + round(sec * 30)
        L = {r_["k"]: (fr(r_["s"]), fr(r_["e"])) for r_ in rows}
        end_f = fr(rows[-1]["e"]) + round(beats.get("tail_s", 1.5) * 30)

        def resolve(expr, depth=0):
            if isinstance(expr, (int, float)):
                return round(expr * 30)  # a beat given in seconds
            mm = re.match(r"^([A-Za-z0-9_]+)(\.e)?([+-]\d*\.?\d+)?$", str(expr).strip())
            if not mm:
                return None
            nm, is_end, off = mm.groups()
            if nm == "start":
                base = 0
            elif nm == "end":
                base = end_f
            elif nm in L:
                base = L[nm][1] if is_end else L[nm][0]
            elif nm in beats["beats"] and depth < 8:
                d = beats["beats"][nm]
                e = d.get(variant) if isinstance(d, dict) else d
                base = None if e is None else resolve(e, depth + 1)
            else:
                return None
            return None if base is None else base + round(float(off or 0) * 30)
        pay = next(((b, resolve(b)) for b in ("hit",) if b in beats["beats"] and b not in L and resolve(b) is not None), None)
        if pay:
            hook["first_payoff_s"], hook["first_payoff_beat"] = round(pay[1] / 30, 2), pay[0]
            if pay[1] / 30 > 3.5:
                notes.append(("P1", f"t={pay[1] / 30:.1f}s · hook · the first payoff (beat \"{pay[0]}\") lands after 3.5 s → the crash, laugh or reveal by 3 s: shorten the first line or its pause"))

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
        snd["peak_first_0_3s"] = round(float(p0[-1]), 1)
    except (ValueError, IndexError):
        snd["peak_first_0_3s"] = -120.0
    # momentary loudness uses a 0.4 s window, so values lag the sound by ~0.2-0.4 s
    real = [(t, v) for t, v in mom if v > -70]
    first = next((t for t, v in real if v > -45), None)
    snd["first_sound_s"] = None if first is None else round(max(0.0, first - 0.4), 2)
    # the loudest moment of the story (after the first 2.5 s, before the end card) and the dip before it
    body_snd = [(t, v) for t, v in mom if 2.5 <= t < dur - hold_end]
    if body_snd:
        lt, lv = max(body_snd, key=lambda x: x[1])
        before = [v for t, v in mom if lt - 2.0 <= t < lt - 0.3 and v > -70]
        snd["loudest_s"] = round(lt - 0.3, 1)
        snd["loudest_lufs"] = round(lv, 1)
        snd["drop_before_loudest_db"] = round(lv - min(before), 1) if before else None
    if snd["peak_first_0_3s"] < -45:
        notes.append(("P1", "t=0.0s · sound · silent first 0.3 s → put a hit or a tick on frame 0" + (" and start the voice at 0.1 s" if kind == "ad" else "")))
    if snd.get("lufs") is not None and abs(snd["lufs"] - TARGET_I) > 1.0 and not clip:
        notes.append(("P1", f"sound · loudness {snd['lufs']} LUFS → {TARGET_I:g} (the render must use the file mix.py wrote, not the raw narration)"))
    if snd.get("true_peak") is not None and snd["true_peak"] > TARGET_TP + 0.3:
        notes.append(("P1", f"sound · true peak {snd['true_peak']} dBTP → at or under {TARGET_TP:g} (mix.py holds it there; do not add gain after the mix)"))
else:
    notes.append(("P0", "sound · the file has no audio stream → render with the mix"))

# ── hook titles held long enough to read (story-ads) ──
story_ts = os.path.join(project, "src", "story.ts")
titles = dict(beats.get("hook_titles") or {})
if not titles and os.path.exists(story_ts):
    mt = re.search(r"HOOK_TITLES[^{]*\{([^}]*)\}", open(story_ts).read(), re.S)
    titles = dict(re.findall(r'([A-Za-z0-9_]+)\s*:\s*"([^"]*)"', mt.group(1))) if mt else {}
if rows and variant in titles:
    keys_all = [set(r_["k"] for r_ in rs) for rs in T.values()]
    shared = set.intersection(*keys_all) if keys_all else set()
    first_body = next((r_ for r_ in rows if r_["k"] in shared), None)
    if first_body:
        on = voice_start + first_body["s"] + 0.2
        words = len(titles[variant].replace("*", "").split())
        need = 0.5 + 0.3 * words
        hook["title"] = {"text": titles[variant], "on_screen_s": round(on, 2), "needs_s": round(need, 2)}
        if on < need:
            notes.append(("P0", f"t=0.0s · hook title · on screen {on:.1f} s, needs {need:.1f} s for {words} words → cut words or hold it longer"))
        if words > 5:
            notes.append(("P1", f"t=0.0s · hook title · {words} words → 5 or fewer read in one glance"))

# ── sheets, 8 frames a page so each frame is seen at phone size ──
for fn in os.listdir(out):
    if re.match(r"^(phone|safe)(_\d+)?\.jpg$", fn):
        os.remove(os.path.join(out, fn))
cols, rows_n, wide = (4, 2, 360) if W <= H else (2, 4, 640)
step = 1 if dur <= 48 else 2 if dur <= 96 else int(-(-dur // 48))


def sheet(vf, pattern):
    """Tile the chosen frames 8 to a page; every page is one output image (no frame may be repeated or dropped)."""
    for sync in (["-fps_mode", "passthrough"], ["-vsync", "0"]):  # the second spelling is for older ffmpeg
        if run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"{vf},scale={wide}:-2,tile={cols}x{rows_n}:padding=6:color=white", *sync, "-q:v", "3", os.path.join(out, pattern)]).returncode == 0:
            return


sheet(f"fps=1/{step}", "phone_%d.jpg")
phone = sorted((f for f in os.listdir(out) if re.match(r"^phone_\d+\.jpg$", f)), key=lambda f: int(f[6:-4]))
Z = SAFE[shape]
k = W / Z["w"]
top, bottom, left, right, low, lowl, lowr = (Z[n] * k for n in ("top", "bottom", "left", "right", "lowFrom", "lowLeft", "lowRight"))
low = min(low, bottom)
bands = [(0, 0, W, top), (0, bottom, W, H - bottom)]                                                  # above and below
sides = [(0, top, left, low - top), (right, top, W - right, low - top),                                # the margins
         (0, low, lowl, bottom - low), (lowr, low, W - lowr, bottom - low)]
red = bands + ([sides.pop()] if vertical else [])  # 9:16: the apps cover the top, the bottom and the lower right
amber = sides if vertical else sides + bands
box = lambda zone, colour: [f"drawbox=x={x:.0f}:y={y:.0f}:w={w:.0f}:h={h:.0f}:color={colour}:t=fill" for x, y, w, h in zone if w >= 1 and h >= 1]
# shade in 4:4:4 so the tint is even and the picture under it stays visible
draw = "format=yuv444p," + ",".join(box(red if vertical else [], "red@0.28") + box(amber, "orange@0.22"))
pick = "+".join(f"eq(n\\,{round(t * fps)})" for t in times)
sheet(f"select='{pick}',{draw}", "safe_%d.jpg")
safe = sorted((f for f in os.listdir(out) if re.match(r"^safe_\d+\.jpg$", f)), key=lambda f: int(f[5:-4]))

# ── report ──
order = {"P0": 0, "P1": 1, "P2": 2}
notes.sort(key=lambda x: order[x[0]])
result = {
    "video": video, "kind": kind, "size": [W, H], "fps": round(fps, 2), "length_s": round(dur, 2), "audio": has_audio,
    "frame0": {"brightness": round(bright, 1), "detail": round(detail, 1)},
    "moving_share": round(moving, 2), "dead_limit_s": dead_s, "dead_stretches": [[round(a, 2), round(b, 2)] for a, b in dead],
    "cuts": rhythm, "hook": hook, "sound": snd, "key_frames_s": times, "sheets": {"phone": phone, "phone_step_s": step, "safe": safe},
    "safe_area": {"shape": shape, **Z}, "notes": [f"{p_} {t_}" for p_, t_ in notes],
}
json.dump(result, open(os.path.join(out, "review.json"), "w"), indent=1)
md = [f"# Measured: {name} ({kind})", "",
      f"- {W} × {H}, {fps:g} fps, {dur:.2f} s, sound: {'yes' if has_audio else 'NO'}",
      f"- Frame 0: brightness {bright:.0f}/255, detail {detail:.1f} (under 2 reads as empty)",
      f"- Something new in {moving * 100:.0f}% of quarter-seconds (grain ignored); dead stretches over {dead_s:g} s: {len(dead)}",
      f"- Cuts: {len(shots)} shots ({rhythm['shots_per_minute']:g} a minute), {min(shots):.1f}-{max(shots):.1f} s, mean {mean:.1f} s, spread {spread:.2f}; "
      f"{same * 100:.0f}% within 15% of {med:.1f} s. Hard cuts at: {', '.join(f'{c:.1f}' for c in cuts) or 'none'}"]
if kind == "ad":
    md.append(f"- Hook: {hook['shots_in_first_5s']} shots in the first 5 s (needs more than 2), first shot {hook['first_shot_s']:.1f} s (2.5 at most)"
              + (f", first payoff at {hook['first_payoff_s']} s, beat \"{hook['first_payoff_beat']}\" (3.5 at most)" if "first_payoff_s" in hook
                 else ", first payoff: not measured (name the beat \"hit\" in beats.json)"))
if "title" in hook:
    h = hook["title"]
    md.append(f"- Hook title \"{h['text']}\": on screen {h['on_screen_s']} s (needs {h['needs_s']} s)")
if snd:
    md.append(f"- Sound: {snd.get('lufs')} LUFS ({'a clip: loudness is judged on the whole film' if clip else f'target {TARGET_I:g}'}), true peak {snd.get('true_peak')} dBTP (limit {TARGET_TP:g}), first-0.3 s peak {snd.get('peak_first_0_3s')} dB, "
              f"first sound ≈ {snd.get('first_sound_s')} s, loudest at ≈ {snd.get('loudest_s')} s ({snd.get('loudest_lufs')} LUFS), "
              f"drop in the 2 s before it: {snd.get('drop_before_loudest_db')} dB")
md += ["", f"Sheets: `frame0.png`; {', '.join('`' + f + '`' for f in phone) or 'no phone sheet'} (8 frames a page, one every {step} s, at phone size); "
       f"{', '.join('`' + f + '`' for f in safe) or 'no safe sheet'} (key frames at {', '.join(f'{t:g}' for t in times)} s"
       + ("; red = the apps draw here, amber = side margins, no text" if vertical else "; amber = margins, no text") + ").",
       "", "## Suggested notes (measured)", ""] + ([f"- **{p_}** {t_}" for p_, t_ in notes] or ["- none from the measurements; now look at the sheets"])
open(os.path.join(out, "measured.md"), "w").write("\n".join(md) + "\n")
print("\n".join(md))
print(f"\n-> {out}/")
