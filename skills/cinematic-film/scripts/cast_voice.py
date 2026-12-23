#!/usr/bin/env python3
"""Voices script.json with a cast (one voice per character), writes narration, timings and lip movement.
   cast_voice.py                   uses Sarvam if SARVAM_API_KEY is set, else free macOS voices
   cast_voice.py --say             force the free temporary voices
script.json: {"cast": {"owner": {"sarvam": "ashwin_en_sports", "say": "Rishi", "pace": 1.0, "say_pace": 1.1, "fx": "", "temperature": 0.7}},
              "lines": [{"k": "where", "who": "owner", "text": "Where is it?", "pause": 0.4, "fx": "phone", "caption": "optional"}]}
pause = silence AFTER the line (negative = the next line overlaps/cuts in). fx: phone | radio | monster | hall
Writes public/audio/narration.wav, src/timeline.json ({"main":[{k,who,text,s,e}]}), src/lips.json ({"hz": 24, "k": {line: [mouth 0..1]}}).
   Run it in the film folder. Sarvam costs money per character: use --say until the words are approved.
Clips are cached by voice+text, so re-running only pays for changed lines. Never prints the key."""
import base64, hashlib, json, math, os, re, struct, subprocess, sys, urllib.request, urllib.error, wave
def env_key():  # the environment, else story-animator/.env (never printed)
    if os.environ.get("SARVAM_API_KEY"): return os.environ["SARVAM_API_KEY"]
    d = os.path.dirname(os.path.realpath(__file__))
    while d != "/":
        f = os.path.join(d, ".env")
        if os.path.exists(f):
            m = re.search(r"^(?:export )?SARVAM_API_KEY=[\"']?([^\"'\s]+)", open(f).read(), re.M)
            if m: return m.group(1)
        d = os.path.dirname(d)
cfg = json.load(open("script.json")); key = env_key()
use = "say" if "--say" in sys.argv or not key else "sarvam"
D = "public/audio/lines"; os.makedirs(D, exist_ok=True)
FX = {"": "anull", "phone": "highpass=f=380,lowpass=f=3200,acompressor=threshold=-20dB:ratio=6,volume=1.3",
      "radio": "highpass=f=500,lowpass=f=2600,acrusher=bits=9:mix=0.25,acompressor=threshold=-22dB:ratio=8,volume=1.4",
      "monster": "asetrate=44100*0.72,aresample=44100,atempo=1.12,bass=g=7:f=110,aecho=0.8:0.7:60|130:0.35|0.22",
      "hall": "aecho=0.85:0.8:55|110|190:0.28|0.18|0.1"}
def run(*c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: sys.exit(f"{c[0]} failed:\n{r.stderr[-800:]}")
    return r.stdout
def sarvam(text, c, raw):
    body = {"text": text, "language_code": "en-IN", "model": "bulbul:v4-flash", "speaker": c["sarvam"], "pace": c.get("pace", 1.0),
            "temperature": c.get("temperature", 0.7), "speech_sample_rate": 44100}
    if "pitch" in c: body["pitch"] = c["pitch"]
    req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=json.dumps(body).encode(), headers={"api-subscription-key": key, "Content-Type": "application/json"})
    try: res = json.loads(urllib.request.urlopen(req, timeout=90).read())
    except urllib.error.HTTPError as e: sys.exit(f"Sarvam HTTP {e.code}: {e.read().decode(errors='replace')[:500]}")
    open(raw, "wb").write(base64.b64decode(res["audios"][0]))
t, rows, lips, parts, paid = 0.0, [], {}, [], 0
for ln in cfg["lines"]:
    c = {**cfg["cast"][ln["who"]], **{k: v for k, v in ln.items() if k in ("pace", "temperature", "say_pace")}}
    fx = ln.get("fx", c.get("fx", ""))
    h = hashlib.sha1(json.dumps([use, c.get(use), c.get("pace"), c.get("say_pace"), c.get("temperature"), c.get("pitch"), fx, ln["text"]]).encode()).hexdigest()[:16]
    w = f"{D}/{h}.wav"
    if not os.path.exists(w):
        raw = w + ".raw"
        if use == "sarvam": sarvam(ln["text"], c, raw); paid += len(ln["text"])
        else: run("say", "-v", c.get("say", "Daniel"), "-r", str(int(180 * c.get("say_pace", 1.0))), "-o", raw + ".aiff", ln["text"]); os.replace(raw + ".aiff", raw)
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
        run("ffmpeg", "-v", "error", "-y", "-i", raw, "-ar", "44100", "-ac", "1", "-af", f"{trim},{FX[fx]},loudnorm=I=-17:TP=-2,aresample=44100,afade=t=in:d=0.006", "-c:a", "pcm_s16le", w); os.remove(raw)
    f = wave.open(w); n = f.getnframes(); s = struct.unpack(f"<{n}h", f.readframes(n)); dur = n / 44100
    env = [math.sqrt(sum(x * x for x in s[i:i + 1838:3]) / 613) for i in range(0, n, 1838)]; pk = sorted(env)[int(len(env) * .92)] or 1
    lips[ln["k"]] = [round(min(1, max(0, e / pk - .08)) ** .8, 2) for e in env]
    rows.append({"k": ln["k"], "who": ln["who"], "text": ln.get("caption", re.sub(r"\s*\[[^\]]*\]\s*", " ", ln["text"]).strip()), "s": round(t, 3), "e": round(t + dur, 3)}); parts.append((w, t)); t += dur + ln.get("pause", .3)
end = rows[-1]["e"]
g = ";".join(f"[{i}]adelay={int(max(0, s) * 1000)}:all=1[a{i}]" for i, (_, s) in enumerate(parts)) + ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0:duration=longest[m]"
run("ffmpeg", "-v", "error", "-y", *sum((["-i", p] for p, _ in parts), []), "-filter_complex", g, "-map", "[m]", "-ar", "48000", "-ac", "2", "public/audio/narration.wav")
json.dump({"main": rows}, open("src/timeline.json", "w"), indent=1); json.dump({"hz": 24, "k": lips}, open("src/lips.json", "w"))
for r in rows: print(f"  {r['s']:6.2f}-{r['e']:6.2f}  {r['who']:<10} {r['text']}")
print(f"{use}: {end:.2f} s of speech, {paid} paid characters")
