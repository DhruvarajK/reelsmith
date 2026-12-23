#!/usr/bin/env python3
"""Film sound made in code: places, weather, machines and small touches, mixed to a cue sheet.

Usage (inside the project):   python3 foley.py sound.json      (--list shows every sound)

sound.json
{
  "seconds": 27.2,                           # leave out when the project has a voice timeline or marks: "end" is used
  "cues": [                                  # times: seconds of the finished film, or time words (see below)
    {"s": "wind",  "at": 0, "for": 24, "db": -20, "in": 2, "out": 3},
    {"s": "pass",  "at": 8.0, "for": 4, "db": -8, "pan": [0.9, -0.9]},   # moves right to left
    {"s": "clink", "at": 9.6, "db": -22, "pan": 0.2, "room": 0.2},
    {"file": "public/audio/narration.mp3", "at": 0.5, "db": -3}          # any recording of yours
  ],
  "out": "public/audio/mix.wav"
}
Beds (loop for any length): wind gust room night rain sea fire crowd hum engine idle
Events: pass brake reverse step snowstep clink creak door thump impact rise braam tick cloth breath
Notes:  {"s": "note", "hz": 220, "for": 4} a felt piano-like tone; {"s": "pad", "hz": 110, "for": 8} a slow string-like one.
The mix is levelled to -16 LUFS with peaks under -1 dB, leaving quiet parts quiet.
Time words, so no time is typed twice: "at": "slam", "to": "card-0.2" ("to" sets the length). They are the voiced lines
(<line>, <line>.e), the beats in beats.json, "start", "end", and any mark in out/marks.json, each with +s/-s.
"voice_db": -3 at the top adds public/audio/narration.wav where the film's clock puts it.
Only needs ffmpeg. Nothing is downloaded, so there is nothing to license.
"""
import json, os, re, subprocess, sys, tempfile

SR = 48000
N = "anoisesrc=r=48000:a=0.9:c="


def bed(colour, chain):
    # two different noises, left and right, so it surrounds you instead of sitting in the middle
    return lambda d, c: (f"{N}{colour}:d={d}:seed=11[l];{N}{colour}:d={d}:seed=29[r];[l][r]join=inputs=2:channel_layout=stereo[n];[n]{chain}")


def ev(expr, dur, chain="anull"):
    return lambda d, c: f"aevalsrc='{expr}':s=48000:d={c.get('for', dur)},{chain},aformat=channel_layouts=stereo"


def nz(colour, dur, chain):
    return lambda d, c: f"{N}{colour}:d={c.get('for', dur)}:seed=7,{chain},aformat=channel_layouts=stereo"


def slow(a, b, f1, f2):  # a gain that wanders between a and b
    return f"volume='{a}+{b - a}*(0.5+0.28*sin({f1}*2*PI*t)+0.22*sin({f2}*2*PI*t+1.7))':eval=frame"


S = {
    "wind": bed("pink", f"highpass=f=140,lowpass=f=900,equalizer=f=420:t=q:w=1.4:g=9,{slow(0.35, 1, 0.11, 0.27)}"),
    "gust": bed("pink", f"highpass=f=250,lowpass=f=2200,equalizer=f=800:t=q:w=1:g=8,{slow(0.15, 1, 0.21, 0.53)}"),
    "room": bed("brown", "highpass=f=50,lowpass=f=400,volume=0.6"),
    "night": bed("brown", "highpass=f=90,lowpass=f=700,volume=0.5"),
    "rain": bed("white", f"highpass=f=900,lowpass=f=9000,equalizer=f=3500:t=q:w=1:g=4,volume=0.4,{slow(0.8, 1, 0.07, 0.19)}"),
    "sea": bed("pink", "lowpass=f=1400,volume='0.15+0.85*pow(0.5+0.5*sin(2*PI*t/7.5),3)':eval=frame"),
    "fire": bed("brown", "highpass=f=80,lowpass=f=1800,volume='0.5+0.5*abs(sin(t*9.1)*sin(t*23.7)*sin(t*5.3))':eval=frame"),
    "crowd": bed("pink", f"highpass=f=280,lowpass=f=1500,equalizer=f=600:t=q:w=1.2:g=8,{slow(0.6, 1, 0.9, 2.3)}"),
    "hum": ev("0.35*sin(2*PI*50*t)+0.16*sin(2*PI*100*t)+0.05*sin(2*PI*150*t)", 4),
    "engine": ev("(0.5*sin(2*PI*46*t+1.6*sin(2*PI*23*t))+0.3*sin(2*PI*92*t+sin(2*PI*11.5*t))+0.2*(random(0)-0.5))*(0.8+0.2*sin(2*PI*23*t))", 4, "lowpass=f=650,acrusher=bits=12:mix=0.15"),
    "idle": ev("(0.5*sin(2*PI*27*t+1.8*sin(2*PI*13.5*t))+0.3*sin(2*PI*54*t)+0.25*(random(0)-0.5))*(0.65+0.35*sin(2*PI*13.5*t))", 4, "lowpass=f=420"),
    # a vehicle going by: builds, peaks at the middle, drops in pitch, trails off longer than it came
    "pass": ev("(0.55*(random(0)-0.5)*2+0.4*sin(2*PI*(62*t-3.2*log(cosh((t-1.6)*3))))+0.22*sin(2*PI*(124*t-6.4*log(cosh((t-1.6)*3)))))*(if(lt(t,1.6),exp((t-1.6)*2.6),exp((1.6-t)*1.15)))", 5, "lowpass=f=2600,highpass=f=40"),
    "brake": ev("(0.12*sin(2*PI*(2100-260*t)*t)*sin(2*PI*31*t)+0.35*(random(0)-0.5))*exp(-t*1.7)*min(1,t*14)", 1.6, "highpass=f=300,lowpass=f=3800"),
    "reverse": ev("0.45*sin(2*PI*(150+26*min(1,t/2))*t)*(0.6+0.4*sin(2*PI*37*t))+0.22*(random(0)-0.5)", 4, "lowpass=f=900"),
    "step": ev("(0.8*sin(2*PI*(95-60*t)*t)*exp(-t*38)+0.4*(random(0)-0.5)*exp(-t*60))", 0.3, "lowpass=f=1600"),
    "snowstep": ev("(random(0)-0.5)*(exp(-pow((t-0.06)*26,2))+0.7*exp(-pow((t-0.2)*20,2)))*(0.55+0.45*sin(2*PI*64*t))", 0.45, "highpass=f=700,lowpass=f=6500"),
    "clink": ev("0.4*sin(2*PI*2630*t)*exp(-t*13)+0.28*sin(2*PI*4170*t)*exp(-t*19)+0.2*sin(2*PI*6890*t)*exp(-t*28)+0.2*sin(2*PI*1480*t)*exp(-t*9)", 0.9),
    "creak": ev("0.3*sin(2*PI*(310+90*sin(2*PI*1.3*t))*t)*pow(0.5+0.5*sin(2*PI*(24+12*t)*t),6)*sin(PI*min(1,t/0.8))", 0.8, "highpass=f=250,lowpass=f=3500"),
    "door": ev("(0.9*sin(2*PI*(78-40*t)*t)*exp(-t*16)+0.7*(random(0)-0.5)*exp(-t*34)+0.25*(random(1)-0.5)*exp(-abs(t-0.09)*70))", 0.6, "lowpass=f=2400"),
    "thump": ev("sin(2*PI*(70*t+6*(1-exp(-t*20))))*exp(-t*8)", 0.8),
    "impact": ev("0.9*sin(2*PI*(42*t+5*(1-exp(-t*9))))*exp(-t*1.9)+0.5*(random(0)-0.5)*exp(-t*16)", 3, "lowpass=f=1800"),
    "rise": lambda d, c: f"{N}pink:d={c.get('for', 3)}:seed=5,highpass=f=300,lowpass=f=5000,volume='pow(t/{c.get('for', 3)},2.6)':eval=frame,aformat=channel_layouts=stereo",
    "braam": ev("tanh(2.4*(sin(2*PI*55*t)+0.7*sin(2*PI*55.4*t)+0.5*sin(2*PI*82.5*t)+0.35*sin(2*PI*110.6*t)))*0.5*min(1,t*9)*exp(-t*0.8)", 4, "lowpass=f=900"),
    "tick": ev("0.6*sin(2*PI*3100*t)*exp(-t*210)+0.3*sin(2*PI*900*t)*exp(-t*90)", 0.12),
    "cloth": nz("pink", 0.5, "highpass=f=900,lowpass=f=5200,afade=t=in:d=0.12,afade=t=out:st=0.18:d=0.3"),
    "breath": nz("pink", 1.3, "highpass=f=500,lowpass=f=2600,equalizer=f=1100:t=q:w=1:g=7,afade=t=in:d=0.35,afade=t=out:st=0.5:d=0.75"),
    "note": lambda d, c: (lambda f, l: f"aevalsrc='(0.6*sin(2*PI*{f}*t)+0.2*sin(2*PI*{2 * f}*t)*exp(-t*1.6)+0.07*sin(2*PI*{3.01 * f}*t)*exp(-t*3)+0.05*(random(0)-0.5)*exp(-t*60))*exp(-t*{3.2 / l})*min(1,t*180)':s=48000:d={l},lowpass=f={max(900, f * 5)},aformat=channel_layouts=stereo")(float(c.get("hz", 220)), float(c.get("for", 4))),
    "pad": lambda d, c: (lambda f, l: f"aevalsrc='0.22*(sin(2*PI*{f}*t)+sin(2*PI*{f * 1.003}*t+1)+0.5*sin(2*PI*{f * 2.001}*t+0.35*sin(2*PI*4.7*t))+0.25*sin(2*PI*{f * 3}*t))|0.22*(sin(2*PI*{f * 0.998}*t+2)+sin(2*PI*{f * 1.002}*t)+0.5*sin(2*PI*{f * 1.999}*t+0.35*sin(2*PI*5.1*t))+0.25*sin(2*PI*{f * 3.003}*t))':s=48000:d={l},lowpass=f={max(700, f * 5)},afade=t=in:d={l * 0.35},afade=t=out:st={l * 0.55}:d={l * 0.45}")(float(c.get("hz", 110)), float(c.get("for", 8))),
}


# ── extra sounds for the Elevator 360 films ──
S.update({
    "ring": ev("0.5*(sin(2*PI*1180*t)+0.7*sin(2*PI*1480*t))*(0.5+0.5*sin(2*PI*22*t))*lt(mod(t,1.5),0.75)*(1-0.6*mod(t,1.5))", 1.4, "highpass=f=500"),
    "buzz": ev("tanh(3*sin(2*PI*152*t))*0.6*(0.7+0.3*sin(2*PI*31*t))*lt(mod(t,1.2),0.62)", 1.1, "lowpass=f=1100"),
    "alarm": ev("0.5*sin(2*PI*(520+120*gt(mod(t,1),0.5))*t)+0.12*sin(2*PI*(1560+360*gt(mod(t,1),0.5))*t)", 3, "lowpass=f=2600"),
    "beep": ev("0.6*sin(2*PI*1870*t)*min(1,t*300)*lt(t,0.09)", 0.14),
    "ding": ev("(0.5*sin(2*PI*1318*t)+0.3*sin(2*PI*1975*t)+0.12*sin(2*PI*2637*t))*exp(-t*3.2)*min(1,t*300)", 1.6),
    "liftding": ev("(0.6*sin(2*PI*784*t)+0.25*sin(2*PI*1568*t))*exp(-t*2.1)*min(1,t*200)", 2.2),
    "click": ev("(0.6*(random(0)-0.5)*exp(-t*260)+0.5*sin(2*PI*1700*t)*exp(-t*190))", 0.08),
    "static": bed("white", "highpass=f=900,lowpass=f=5200,volume='0.35+0.65*abs(sin(t*13.1)*sin(t*37.3))':eval=frame"),
    "heart": ev("sin(2*PI*52*t)*(exp(-pow((mod(t,0.86)-0.07)*22,2))+0.7*exp(-pow((mod(t,0.86)-0.3)*22,2)))", 4, "lowpass=f=160"),
    "drone": ev("0.4*sin(2*PI*41*t)+0.3*sin(2*PI*41.6*t+0.6*sin(2*PI*0.13*t))+0.2*sin(2*PI*61.7*t)+0.08*sin(2*PI*123.1*t)", 8, "lowpass=f=420"),
    "stab": ev("tanh(3*(sin(2*PI*987*t)+sin(2*PI*1046*t)+0.8*sin(2*PI*1108*t)+0.5*sin(2*PI*494*t)))*0.4*exp(-t*2.6)*min(1,t*400)", 1.6, "highpass=f=300,lowpass=f=5200"),
    "paper": nz("white", 0.45, "highpass=f=1400,lowpass=f=8500,volume='abs(sin(t*61)*sin(t*23))':eval=frame"),
    "papers": bed("white", "highpass=f=700,lowpass=f=6500,volume='0.3+0.7*abs(sin(t*47)*sin(t*19.3))':eval=frame"),
    "rumble": bed("brown", "lowpass=f=130,volume='0.6+0.4*sin(t*7.7)*sin(t*3.1)':eval=frame"),
    "roll": bed("brown", "highpass=f=45,lowpass=f=420,volume='0.45+0.55*pow(abs(sin(t*8.6)),2)':eval=frame"),
    "whoosh": lambda d, c: f"{N}pink:d=0.7:seed=9,highpass=f=350,lowpass=f=4200,volume='exp(-pow((t-0.3)*7,2))':eval=frame,aformat=channel_layouts=stereo",
    "cheer": bed("pink", "highpass=f=500,lowpass=f=3400,equalizer=f=1300:t=q:w=0.9:g=9,tremolo=f=9:d=0.45,volume='0.6+0.4*sin(t*5.1)':eval=frame"),
    "clap": ev("(random(0)-0.5)*(exp(-mod(t,0.171)*70)+0.8*exp(-mod(t+0.06,0.213)*75)+0.7*exp(-mod(t+0.11,0.187)*70))", 3, "highpass=f=700,lowpass=f=5200"),
    "motor": ev("0.4*sin(2*PI*(60+26*min(1,t/1.2))*t)+0.15*sin(2*PI*(180+78*min(1,t/1.2))*t)+0.08*(random(0)-0.5)", 3, "lowpass=f=900"),
    "bass": lambda d, c: (lambda f, l: f"aevalsrc='(sin(2*PI*{f}*t)+0.35*sin(2*PI*{2*f}*t)+0.12*sin(2*PI*{3*f}*t))*exp(-t*{2.4/l})*min(1,t*120)':s=48000:d={l},lowpass=f=700,aformat=channel_layouts=stereo")(float(c.get("hz", 55)), float(c.get("for", 1))),
    "brass": lambda d, c: (lambda f, l: f"aevalsrc='0.3*tanh(2.2*(sin(2*PI*{f}*t)+0.6*sin(2*PI*{2*f}*t+0.3)+0.45*sin(2*PI*{3*f}*t)+0.3*sin(2*PI*{4.01*f}*t)))*min(1,t*14)*min(1,({l}-t)*5)':s=48000:d={l},lowpass=f={f*7},aformat=channel_layouts=stereo")(float(c.get("hz", 220)), float(c.get("for", 1.2))),
    "string": lambda d, c: (lambda f, l: f"aevalsrc='0.2*(sin(2*PI*{f}*t+0.5*sin(2*PI*5.6*t))+0.5*sin(2*PI*{2*f}*t)+0.33*sin(2*PI*{3*f}*t)+0.2*sin(2*PI*{4*f}*t))*(0.55+0.45*pow(sin(PI*{c.get('trem', 0)}*t),2))*min(1,t*6)*min(1,({l}-t)*4)':s=48000:d={l},lowpass=f={min(6000, f*8)},aformat=channel_layouts=stereo")(float(c.get("hz", 220)), float(c.get("for", 2))),
})


def run(graph_or_args, out):
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", *graph_or_args, out], capture_output=True, text=True)
    if p.returncode:
        sys.exit(f"ffmpeg failed for {out}:\n{p.stderr[-1500:]}")


VOICE = next((f for f in ("public/audio/narration.wav", "public/audio/narration.mp3") if os.path.exists(f)), "")


def clock():
    """Every time word of this project, in seconds: voiced lines and beats (src/timeline.json + beats.json) and the
    marks a film publishes (out/marks.json, written by `stills.mjs --marks`)."""
    T = {"start": 0.0}
    if os.path.exists("out/marks.json"):
        T.update(json.load(open("out/marks.json"))["marks"])
    if os.path.exists("src/timeline.json") and os.path.exists("beats.json"):
        tl, B = json.load(open("src/timeline.json")), json.load(open("beats.json"))
        rows, off = tl.get("main") or next(iter(tl.values())), B.get("voice_start_s", 0.1)
        for r in rows: T[r["k"]] = off + r["s"]; T[r["k"] + ".e"] = off + r["e"]
        T["voice"] = off; T["end"] = off + rows[-1]["e"] + B.get("tail_s", 3)
        T.update({k: v for k, v in B.get("beats", {}).items() if isinstance(v, (str, int, float))})
    return T


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        sys.exit(__doc__)
    if sys.argv[1] == "--list":
        print(" ".join(S)); return
    plan = json.load(open(sys.argv[1]))
    T = clock()
    def at(x, d=0):
        if isinstance(x, (int, float)): return float(x)
        m = re.match(r"^([A-Za-z0-9_]+(?:\.[A-Za-z]+)?)([+-]\d*\.?\d+)?$", x.strip())
        if not m or d > 9: sys.exit(f"Bad time '{x}'")
        if m.group(1) not in T: sys.exit(f"Unknown time '{x}'. Known: {' '.join(sorted(T, key=T.get))}" + ("" if T else "  (no voice timeline or out/marks.json here: use seconds)"))
        v = T[m.group(1)]
        return (at(v, d + 1) if isinstance(v, str) else v) + float(m.group(2) or 0)
    total, tmp = float(plan["seconds"]) if "seconds" in plan else at("end"), tempfile.mkdtemp()
    cues = []
    for c in plan["cues"]:
        c = dict(c); c["at"] = max(0, at(c["at"]))
        if "to" in c: c["for"] = max(0.05, at(c.pop("to")) - c["at"])
        if c["at"] < total: cues.append(c)
    if "voice_db" in plan:  # the narration, where the film's clock puts it
        if VOICE: cues.append({"file": VOICE, "at": T.get("voice", 0), "db": plan["voice_db"]})
        else: print("NOTE: sound.json asks for the voice (voice_db) but public/audio/narration.wav is not there yet: mixed without it.")
    files = []
    for i, c in enumerate(cues):
        f = os.path.join(tmp, f"{i}.wav")
        if "file" in c:
            run(["-i", c["file"], "-ar", str(SR), "-ac", "2"], f)
        elif c["s"] in S:
            run(["-filter_complex", S[c["s"]](float(c.get("for", 4)), c), "-ar", str(SR), "-ac", "2"], f)
        else:
            sys.exit(f"Unknown sound '{c['s']}'. Known: {' '.join(S)}")
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
        # level every source first, so "db" means the same thing for all of them
        pk = re.search(r"max_volume: (-?[\d.]+)", subprocess.run(["ffmpeg", "-i", f, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr)
        chain = [f"volume={-float(pk.group(1)) + c.get('db', -12)}dB"]
        fi, fo = c.get("in", 0.005), c.get("out", 0.02)
        chain += [f"afade=t=in:d={fi}", f"afade=t=out:st={max(0, d - fo)}:d={fo}"]
        pan = c.get("pan", 0)
        a, b = (pan if isinstance(pan, list) else (pan, pan))
        if a or b:
            p = f"({a}+({b - a})*t/{d})"
            chain.append(f"aeval='val(0)*min(1,1-{p})|val(1)*min(1,1+{p})':c=same")
        if c.get("room"):
            w = c["room"]
            chain.append(f"aecho=0.9:0.9:37|61|113|179:{w}|{w * 0.75}|{w * 0.5}|{w * 0.3}")
        chain.append(f"adelay={int(float(c['at']) * 1000)}:all=1")
        files.append((f, ",".join(chain)))
    out = plan.get("out", "public/audio/mix.wav")
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    args = sum((["-i", f] for f, _ in files), [])
    g = ";".join(f"[{i}]{ch}[c{i}]" for i, (_, ch) in enumerate(files))
    g += f";aevalsrc=0|0:s={SR}:d={total}[z];" + "".join(f"[c{i}]" for i in range(len(files))) + f"[z]amix=inputs={len(files) + 1}:normalize=0:duration=longest,atrim=0:{total},highpass=f=28[m]"
    raw = os.path.join(tmp, "raw.wav")
    run([*args, "-filter_complex", g, "-map", "[m]", "-ar", str(SR), "-c:a", "pcm_f32le"], raw)

    def measure(path):
        e = subprocess.run(["ffmpeg", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
        return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)[-1])

    lufs, _ = measure(raw)
    gain = plan.get("lufs", -16) - lufs
    run(["-i", raw, "-af", f"volume={gain}dB,alimiter=limit=0.84:attack=3:release=120:level=false", "-ar", str(SR), "-c:a", "pcm_s16le"], out)
    l2, p2 = measure(out)
    print(f"{len(files)} cues -> {out}  {total:.1f} s, {l2:.1f} LUFS, true peak {p2:.1f} dB")


main()
