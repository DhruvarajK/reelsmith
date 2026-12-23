#!/usr/bin/env python3
"""Mix narration + music + sound effects into one mastered file, with the voice always on top.

usage:  python3 mix.py audio_cues.json [--out public/audio/mix.wav]
        (sound.py writes audio_cues.json from beats.json and runs this; use it directly for a manual mix)

audio_cues.json (paths are relative to the json file):
{
  "duration": 58.9,                                   # film length in seconds (durationFrames / fps)
  "voice":  {"file": "narration.mp3", "start": 0.5},  # start = the frame the narration starts on / fps
  "music":  {"file": "music.wav"},                    # optional; "fade_in" (0.05) and "fade_out" (1.5) seconds
  "sfx": [                                            # optional
    {"file": "sfx/thud.wav", "at": 26.35},            #   the file starts at 26.35 s
    {"file": "sfx/whoosh_in.wav", "peak_at": 31.2},   #   the file's loudest moment lands on 31.2 s (sfx/index.json)
    {"file": "rain.mp3", "at": 25.9, "gain_db": -3, "pan": -0.4, "loop_for": 7}
  ],
  "gap_db": 15,          # how far music + effects sit under the voice: 15 for stories, 13 for ads (sound.py / ad_audio.py)
  "sfx_bus_db": -12,     # the level of the effects bus; -12 is the one default for stories and ads
  "duck_db": 5,          # how far the music drops while the voice speaks (4-6)
  "room_tone_db": -46    # a quiet room under the whole film, relative to the voice; false = none
}

What it does, in one run:
  - voice: rumble removed, set to a reference level (-16 LUFS) so every other number means the same
    for every voice
  - music: a dip at 3 kHz where speech is read, ducked under the voice by a side-chain (attack 20 ms,
    release 300 ms), and its level SOLVED so that music + effects sit gap_db under the voice
    (their average level over the whole film, silence included, against the speech level).
    A "gain_db" on the music is ignored unless "gap_db" is null (then you set every level by hand)
  - effects: placed on their times at the bus level; if they alone are louder than the gap allows,
    the bus is lowered and the script says so
  - room tone: a very quiet noise floor, so the gaps between lines are never digital silence
  - master: measured, then one linear gain to -14 LUFS (two-pass loudnorm, so pauses do not pump),
    peaks held under -1 dB true peak
  - prints what it measured. It fails if the narration is longer than "duration".
Needs ffmpeg on PATH.
"""
import argparse, json, math, os, re, shutil, subprocess, sys, tempfile

SFX_BUS_DB = -12.0   # the ONE default for the effects bus (sfx.py and sound.py point here)
VOICE_REF = -16.0    # LUFS; the voice is set here before anything is balanced against it
TARGET_I, TARGET_TP = -14.0, -1.0

ap = argparse.ArgumentParser()
ap.add_argument("cues")
ap.add_argument("--out", default="public/audio/mix.wav")
a = ap.parse_args()
cfg = json.load(open(a.cues))
base = os.path.dirname(os.path.abspath(a.cues))
P = lambda f: os.path.join(base, f)
D = float(cfg["duration"])
GAP = cfg.get("gap_db", 15)
DUCK = float(cfg.get("duck_db", 5))
BUS = float(cfg.get("sfx_bus_db", SFX_BUS_DB))
ROOM = cfg.get("room_tone_db", -46)
tmp = tempfile.mkdtemp()
T = lambda f: os.path.join(tmp, f)
F32 = ["-c:a", "pcm_f32le"]


def ff(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        shutil.rmtree(tmp, ignore_errors=True)
        sys.exit("ffmpeg failed:\n" + r.stderr[-1800:])
    return r.stderr


def ebu(err):
    """(integrated LUFS, true peak dBFS) from an ebur128=peak=true summary; -70 when there is nothing to measure."""
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    p = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", err)
    return (float(i[-1]) if i else -70.0), (float(p[-1]) if p and p[-1] != "-inf" else -120.0)


def measure(path):
    return ebu(ff("-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"))


KW = "highpass=f=38,highshelf=g=4:f=1500"  # close to the weighting of a loudness meter


def level(path):
    """The average loudness of a stereo stem over its whole length, silence included (no gating), in about LUFS.
    A loudness meter drops the quiet parts, so a few loud effects would read as a loud background; this does not."""
    m = re.findall(r"mean_volume: (-?[\d.]+) dB", ff("-i", path, "-af", KW + ",volumedetect", "-f", "null", "-"))
    return float(m[-1]) + 2.32 if m else -91.0   # +3.01 for two channels, -0.69 as a loudness meter does


def length(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        sys.exit(f"Can't read {path}")


def fail(msg):
    shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(msg)


# ── voice ──
v = cfg["voice"]
vs = float(v.get("start", 0.5))
vlen = length(P(v["file"]))
if vs + vlen > D + 0.15:
    fail(f"The narration is longer than the film: it starts at {vs:.2f} s and runs {vlen:.2f} s, so it ends at {vs + vlen:.2f} s, "
         f"but \"duration\" is {D:.2f} s. Set the film to at least {vs + vlen + 1.5:.1f} s ({math.ceil((vs + vlen + 1.5) * 30)} frames at 30 fps), "
         "or cut a line. Nothing was mixed.")
voice = T("voice.wav")
vd = int(round(vs * 1000))
lv, _ = ebu(ff("-i", P(v["file"]), "-af", f"aformat=channel_layouts=mono,highpass=f=70,adelay={vd}:all=1,apad,atrim=0:{D},aresample=48000,"
               "pan=stereo|c0=c0|c1=c0,ebur128=peak=true", *F32, voice))
if lv < -60:
    fail(f"The narration ({v['file']}) is silent.")
gv = VOICE_REF - lv

# ── effects ──
sfx, lf = None, -70.0
if cfg.get("sfx"):
    ins, fl, index = [], [], {}
    for k, s in enumerate(cfg["sfx"]):
        path = P(s["file"])
        if not os.path.exists(path):
            fail(f"Effect not found: {s['file']}")
        if "peak_at" in s:
            folder = os.path.dirname(path)
            if folder not in index:
                ip = os.path.join(folder, "index.json")
                index[folder] = json.load(open(ip)) if os.path.exists(ip) else {}
            pk = s.get("peak", index[folder].get(os.path.splitext(os.path.basename(path))[0], {}).get("peak"))
            if pk is None:
                fail(f"\"peak_at\" needs the effect's peak time: {s['file']} is not in index.json (run sfx.py), so give \"at\" or \"peak\".")
            at = float(s["peak_at"]) - float(pk)
        else:
            at = float(s["at"])
        head = f"atrim=start={-at:.3f},asetpts=PTS-STARTPTS," if at < 0 else ""
        loop = ""
        if s.get("loop_for"):
            L = float(s["loop_for"])
            loop = f",aloop=loop=-1:size=2e9,atrim=0:{L},afade=t=in:d=0.6,afade=t=out:st={max(0, L - 1.4)}:d=1.4"
        pan = max(-1.0, min(1.0, float(s.get("pan", 0))))
        gl, gr = 1 - 0.8 * max(0.0, pan), 1 - 0.8 * max(0.0, -pan)
        ins += ["-i", path]
        fl.append(f"[{k}]{head}aresample=48000,aformat=channel_layouts=mono{loop},volume={float(s.get('gain_db', 0)) + BUS}dB,"
                  f"pan=stereo|c0={gl:.2f}*c0|c1={gr:.2f}*c0,adelay={int(round(max(0, at) * 1000))}:all=1[s{k}]")
    n = len(cfg["sfx"])
    fl.append("".join(f"[s{k}]" for k in range(n)) + f"amix=inputs={n}:normalize=0,apad,atrim=0:{D}[o]")
    sfx = T("sfx.wav")
    ff(*ins, "-filter_complex", ";".join(fl), "-map", "[o]", *F32, sfx)
    lf = level(sfx)

# ── music: carved, ducked under the voice, then its level solved ──
ducked, ld, duck_now, gm, gf, notes = None, -70.0, 0.0, 0.0, 0.0, []
if cfg.get("music"):
    m = cfg["music"]
    fi, fo = float(m.get("fade_in", 0.05)), float(m.get("fade_out", 1.5))
    music = T("music.wav")
    ff("-i", P(m["file"]), "-af", f"aformat=channel_layouts=stereo,aresample=48000,atrim=0:{D},apad,atrim=0:{D},afade=t=in:d={fi},"
       f"afade=t=out:st={max(0, D - fo)}:d={fo},highpass=f=40,equalizer=f=3000:t=q:w=1.0:g=-3,"
       "acompressor=threshold=-30dB:ratio=2:attack=200:release=1500", *F32, music)
    ducked = T("ducked.wav")
    ve = min(D, vs + vlen)

    def duck(ratio):
        err = ff("-i", music, "-i", voice, "-filter_complex",
                 f"[1]volume={gv:.2f}dB[sc];[0]asplit[m1][m2];[m1][sc]sidechaincompress=threshold=0.025:ratio={ratio:.3f}:attack=20:release=300:knee=4[d];"
                 f"[d]asplit[d1][d2];[m2]atrim={vs}:{ve},volumedetect[x1];[d2]atrim={vs}:{ve},volumedetect[x2]",
                 "-map", "[d1]", *F32, ducked, "-map", "[x1]", "-f", "null", "-", "-map", "[x2]", "-f", "null", "-")
        mv = {int(k): float(x) for k, x in re.findall(r"Parsed_volumedetect_(\d+).*?mean_volume: (-?[\d.]+) dB", err)}
        order = sorted(mv)
        depth = mv[order[0]] - mv[order[1]] if len(order) == 2 else 0.0
        return depth

    ratio = 1.45
    duck_now = duck(ratio)
    if DUCK > 0 and duck_now > 0.3 and abs(duck_now - DUCK) > 0.5:  # one correction: the depth grows with (1 - 1/ratio)
        k = duck_now / (1 - 1 / ratio)
        ratio = max(1.05, min(8.0, 1 / max(0.05, 1 - DUCK / k)))
        duck_now = duck(ratio)
    ld = level(ducked)
    if ld < -85:
        ducked = None

# ── background = ducked music + effects; solve the music so the background sits GAP under the voice ──
bg, lb = None, -70.0


def build(gm_, gf_):
    parts = [(p, g_) for p, g_ in ((ducked, gm_), (sfx, gf_)) if p]
    ins = sum((["-i", p] for p, _ in parts), [])
    fl = ";".join(f"[{i}]volume={g_:.2f}dB[b{i}]" for i, (_, g_) in enumerate(parts))
    fl += ";" + "".join(f"[b{i}]" for i in range(len(parts))) + (f"amix=inputs={len(parts)}:normalize=0[o]" if len(parts) > 1 else "anull[o]")
    ff(*ins, "-filter_complex", fl, "-map", "[o]", *F32, T("bg.wav"))
    return level(T("bg.wav"))


if ducked or sfx:
    bg = T("bg.wav")
    if ducked and GAP is None:                     # by hand
        gm = float(cfg["music"].get("gain_db", -11))
        lb = build(gm, 0.0)
    elif ducked:
        if "gain_db" in cfg["music"]:
            notes.append("the music's gain_db is ignored (its level is solved from gap_db)")
        target = VOICE_REF - float(GAP)
        e = lambda db: 10 ** (db / 10)
        room_for_music = e(target) - (e(lf) if sfx else 0.0)   # average levels add like energy, so this is solved, not searched
        floor = target - 8 - ld                    # never push the music more than 8 dB below the gap to make room for effects
        gm = 10 * math.log10(room_for_music) - ld if room_for_music > 0 else floor - 1
        if sfx and gm < floor:                     # the effects alone fill the gap: lower their bus as well
            gm = floor
            gf = 10 * math.log10(e(target) - e(target - 8)) - lf
            notes.append(f"the effects alone were louder than a {GAP:g} dB gap allows: their bus was lowered {-gf:.1f} dB (to {BUS + gf:.1f} dB). "
                         "Trim the loudest cues with gain_db to keep the others up")
        lb = build(gm, gf)
        if abs(lb - target) > 0.2:                 # sounds that play together do not add exactly: move the whole background by the rest
            step = target - lb
            gm, gf = gm + step, gf + (step if sfx else 0.0)
            lb = build(gm, gf)
    else:                                          # effects only: they stay at the bus level
        lb = build(0.0, 0.0)

# ── premix: voice + background + room tone; measure it ──
ins, fl, k = ["-i", voice], [f"[0]volume={gv:.2f}dB[v]"], 1
mixin = "[v]"
if bg:
    ins += ["-i", bg]; mixin += f"[{k}]"; k += 1
room_lufs = None
if ROOM not in (None, False):
    tone = ("anoisesrc=color=pink:seed={s}:sample_rate=48000:amplitude=0.5:duration={d}")
    rt = ebu(ff("-f", "lavfi", "-i", tone.format(s=3, d=4), "-af", "highpass=f=120,lowpass=f=2500,ebur128", "-f", "null", "-"))[0]
    room_lufs = VOICE_REF + float(ROOM)
    fl.append(f"{tone.format(s=3, d=D)},highpass=f=120,lowpass=f=2500[n1];{tone.format(s=8, d=D)},highpass=f=120,lowpass=f=2500[n2];"
              f"[n1][n2]join=inputs=2:channel_layout=stereo,volume={room_lufs - rt - 3:.2f}dB,afade=t=in:d=0.03,afade=t=out:st={max(0, D - 0.1)}:d=0.1[room]")
    mixin += "[room]"
nin = mixin.count("[")
fl.append(f"{mixin}amix=inputs={nin}:normalize=0:duration=first,atrim=0:{D},asplit[p1][p2];[p2]loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:print_format=json[an]"
          if nin > 1 else f"[v]atrim=0:{D},asplit[p1][p2];[p2]loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:print_format=json[an]")
premix = T("premix.wav")


def stats(err):
    j = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S)
    if not j:
        fail("Could not read the loudness measurement:\n" + err[-600:])
    return json.loads(j[-1])


st = stats(ff(*ins, "-filter_complex", ";".join(fl), "-map", "[p1]", *F32, premix, "-map", "[an]", "-f", "null", "-"))

# ── master: one linear gain to the target; peaks that would pass the ceiling are limited first ──
gain = TARGET_I - float(st["input_i"])
limited = None
if float(st["input_tp"]) + gain > TARGET_TP - 0.1:
    limited = TARGET_TP - 0.5 - gain                       # the ceiling, seen from before the gain
    lim = T("limited.wav")
    st = stats(ff("-i", premix, "-filter_complex",
                  f"[0]alimiter=limit={max(0.0625, min(1.0, 10 ** (limited / 20))):.4f}:attack=5:release=80:level=false,asplit[p1][p2];"
                  f"[p2]loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:print_format=json[an]", "-map", "[p1]", *F32, lim, "-map", "[an]", "-f", "null", "-"))
    premix = lim
    gain = TARGET_I - float(st["input_i"])
os.makedirs(os.path.dirname(os.path.abspath(a.out)) or ".", exist_ok=True)
lra = min(50.0, max(11.0, float(st["input_lra"]) + 1))
err = ff("-i", premix, "-af", f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={lra:.1f}:measured_I={st['input_i']}:measured_TP={st['input_tp']}:"
         f"measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}:offset=0:linear=true:print_format=json",
         "-ar", "48000", a.out)
kind = stats(err).get("normalization_type", "?")
fi, ftp = measure(a.out)
if kind != "linear" or abs(fi - TARGET_I) > 0.5 or ftp > TARGET_TP + 0.05:   # make it a plain gain; trim if a peak still passes
    trim = gain
    for _ in range(3):
        ff("-i", premix, "-af", f"volume={trim:.2f}dB", "-ar", "48000", a.out)
        fi, ftp = measure(a.out)
        if ftp <= TARGET_TP + 0.05:
            break
        trim -= ftp - TARGET_TP + 0.05
    kind = "linear"
    gain = trim
corr = TARGET_I - fi
if abs(corr) > 0.15 and ftp + corr <= TARGET_TP:           # the two meters disagree a little on short films: settle it with one plain gain
    ff("-i", premix, "-af", f"volume={gain + corr:.2f}dB", "-ar", "48000", a.out)
    gain += corr
    fi, ftp = measure(a.out)
    kind = "linear"

# ── report ──
line = [f"voice {VOICE_REF:g} LUFS (was {lv:.1f}, {gv:+.1f} dB)"]
if ducked:
    line.append(f"music {gm:+.1f} dB, ducks {duck_now:.1f} dB under speech")
if sfx:
    line.append(f"effects bus {BUS + gf:.1f} dB" if gf else f"effects bus {BUS:g} dB")
if bg and (ducked or lb > -85):
    line.append(f"background sits {VOICE_REF - lb:.1f} dB under the voice" + (f" (target {GAP:g})" if ducked and GAP is not None else " (effects only: not solved)" if not ducked else ""))
if room_lufs is not None:
    line.append(f"room tone {room_lufs:g} LUFS")
print(" | ".join(line))
print(f"master {fi:.1f} LUFS integrated (target {TARGET_I:g}), true peak {ftp:.1f} dBTP (limit {TARGET_TP:g}), {kind} gain {gain:+.1f} dB"
      + (f", peaks above {limited:.1f} dBFS limited" if limited is not None else "") + f" -> {a.out}")
for n_ in notes:
    print("note: " + n_)
if abs(fi - TARGET_I) > 0.5 or ftp > TARGET_TP + 0.1:
    print("WARNING: the master is off target. Check the inputs (a silent or clipped file?) and run again.")
if ducked and GAP is not None and abs((VOICE_REF - lb) - float(GAP)) > 1.0:
    print(f"WARNING: the background could not be brought to {GAP:g} dB under the voice (it is {VOICE_REF - lb:.1f}).")
shutil.rmtree(tmp, ignore_errors=True)
