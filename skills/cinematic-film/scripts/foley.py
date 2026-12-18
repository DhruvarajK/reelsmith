#!/usr/bin/env python3
"""Film sound made in code: places, weather, machines and small touches, mixed to a cue sheet.

Usage (inside the project):   python3 foley.py sound.json      (--list shows every sound)

sound.json
{
  "seconds": 27.2,
  "cues": [                                  # every time is in seconds of the finished film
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


def run(graph_or_args, out):
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", *graph_or_args, out], capture_output=True, text=True)
    if p.returncode:
        sys.exit(f"ffmpeg failed for {out}:\n{p.stderr[-1500:]}")


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        sys.exit(__doc__)
    if sys.argv[1] == "--list":
        print(" ".join(S)); return
    plan = json.load(open(sys.argv[1]))
    total, tmp = float(plan["seconds"]), tempfile.mkdtemp()
    files = []
    for i, c in enumerate(plan["cues"]):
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
    g += ";" + "".join(f"[c{i}]" for i in range(len(files))) + f"amix=inputs={len(files)}:normalize=0:duration=longest,apad,atrim=0:{total},highpass=f=28[m]"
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
