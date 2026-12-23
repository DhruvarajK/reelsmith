#!/usr/bin/env python3
"""Voice a script line by line, so every line's start and end in the film is known exactly,
and write how far the mouth is open for every thirtieth of a second of every line.

usage:  python3 voice.py script.json [--provider sarvam|say|elevenlabs] [--project .] [--voice-start 0.5]

Providers
  sarvam      the default. SARVAM_API_KEY from the environment or a .env file in or above the project.
              Bulbul personas (aditi_en_stories, varun_en_ads ...), Indian English and Indian languages.
  say         free macOS voices (Samantha, Daniel, Rishi ...). Use it for every draft and animatic.
  elevenlabs  optional. ELEVENLABS_API_KEY, "voice" is a voice_id, model eleven_v3.

script.json, one narrator:
{
  "provider": "sarvam",
  "voice": "aditi_en_stories",          # Sarvam speaker / macOS voice / ElevenLabs voice_id
  "model": "bulbul:v4-flash",           # optional; Sarvam default bulbul:v4-flash, ElevenLabs eleven_v3
  "language": "en-IN",                  # Sarvam language_code (hi-IN, ta-IN, ml-IN ...)
  "pace": 0.95,                         # Sarvam 0.5-2.0; for `say` it scales 125 words a minute
  "say": "Samantha",                    # optional: the macOS voice for --provider say drafts
  "lines": [
    {"k": "hookA", "text": "Miso. Don't you dare.", "pause": 1.5, "variant": "A"},
    {"k": "mon",   "text": "Monday: the paw.",      "pause": 0.9}
  ]
}
script.json, a cast (each character has a voice; a line names who speaks):
{
  "cast": {"doc":   {"sarvam": "neha_en_latenight", "say": "Tara", "pace": 1.0},
           "owner": {"sarvam": "sunny_en_social", "say": "Daniel", "say_pace": 1.1, "temperature": 0.7, "fx": "phone"}},
  "lines": [{"k": "clear", "who": "doc", "text": "Clear!", "pause": 0.75},
            {"k": "tue", "who": "owner", "text": "Tuesday.", "pause": -0.1, "fx": "phone", "caption": "Tuesday."}]
}
  pause    silence AFTER the line in seconds; negative = the next line cuts in early
  variant  the line belongs only to that variant; lines without one are in every variant
  who      a name from "cast"; pace / temperature / pitch on a line override the cast
  fx       phone | radio | hall | monster (a line's fx overrides the cast's)
  caption  the text for captions when it differs from what the voice must read ("What A I" / "whtai")

writes:
  public/audio/narration_<V>.mp3   one narration per variant (narration.mp3 when there is only "main")
  src/timeline.json                {"<V>": [{"k", "text", "s", "e", "who"?}]}  seconds inside the narration
  src/lips.json                    {"hz": 30, "k": {"<line k>": [0..1, ...]}}  mouth opening, 30 values a
                                   second from the start of that line; 0 outside speech
  public/audio/lines/<hash>.wav    the takes: re-running only pays for lines whose text or voice changed

Each line is trimmed, faded at both ends (no clicks) and set to the same loudness, so a quiet take
and a loud one sit together. The film places the narration at voice_start_s (beats.json) or at
--voice-start; with neither, only seconds are printed. Never prints the API key.
"""
import argparse, array, base64, hashlib, json, math, os, re, subprocess, sys, urllib.request, urllib.error, wave

ap = argparse.ArgumentParser()
ap.add_argument("script")
ap.add_argument("--provider", choices=["sarvam", "say", "elevenlabs"])
ap.add_argument("--project", default=".")
ap.add_argument("--voice-start", type=float, default=None, help="seconds into the film where the narration starts (default: beats.json voice_start_s)")
a = ap.parse_args()
cfg = json.load(open(a.script))
P = lambda *p: os.path.join(a.project, *p)
provider = a.provider or cfg.get("provider", "sarvam")
cast = cfg.get("cast", {})
lines = cfg["lines"]
SR, HZ, FPS = 44100, 30, 30
LINE_DB, PEAK_DB = -18.0, -1.5  # every line: speech level (dBFS RMS while speaking) and the highest peak allowed
PROC = "p3"                     # bump when the processing below changes; the paid takes stay valid
SAY_WPM = 125                   # macOS voices at their default 175 run a third faster than the real voice; slowed, a draft is about as long
FX = {"": "anull",
      "phone": "highpass=f=380,lowpass=f=3200,acompressor=threshold=-20dB:ratio=6",
      "radio": "highpass=f=500,lowpass=f=2600,acrusher=bits=9:mix=0.25,acompressor=threshold=-22dB:ratio=8",
      "hall": "apad=pad_dur=0.45,aecho=0.85:0.8:55|110|190:0.28|0.18|0.1",
      "monster": "asetrate=44100*0.72,aresample=44100,atempo=1.12,bass=g=7:f=110,apad=pad_dur=0.3,aecho=0.8:0.7:60|130:0.35|0.22"}
WORD = re.compile(r"[A-Za-z0-9₹$%'’\u0600-\u06FF\u0900-\u0963\u0966-\u0DFF\u200c\u200d]+")
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"\[\[?[^\]]*\]\]?", " ", s)).strip()  # drop [softly] and [[slnc 300]]

seen = set()
for ln in lines:
    if "k" not in ln or "text" not in ln:
        sys.exit(f"Every line needs \"k\" and \"text\": {ln}")
    if ln["k"] in seen:
        sys.exit(f"Two lines share the key \"{ln['k']}\"; keys must be unique.")
    seen.add(ln["k"])
    if ln.get("who") and ln["who"] not in cast:
        sys.exit(f"Line \"{ln['k']}\" is spoken by \"{ln['who']}\", who is not in \"cast\".")
    if ln.get("fx", "") not in FX:
        sys.exit(f"Line \"{ln['k']}\": unknown fx \"{ln['fx']}\" (have: {', '.join(k for k in FX if k)}).")
os.makedirs(P("public", "audio", "lines"), exist_ok=True)
os.makedirs(P("src"), exist_ok=True)


def run(*cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{cmd[0]} failed:\n{r.stderr[-800:]}")
    return r.stdout


def find_key(name):
    """The environment first, then a .env file in or above the project or this script. Never printed."""
    if os.environ.get(name):
        return os.environ[name]
    for start in (os.path.abspath(a.project), os.path.dirname(os.path.realpath(__file__))):
        d = start
        while True:
            f = os.path.join(d, ".env")
            if os.path.isfile(f):
                m = re.search(r"^(?:export )?" + name + r"=[\"']?([^\"'\s]+)", open(f).read(), re.M)
                if m:
                    return m.group(1)
            if os.path.dirname(d) == d:
                break
            d = os.path.dirname(d)
    return None


def post(url, body, headers):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={**headers, "Content-Type": "application/json"})
    for attempt in (1, 2):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            sys.exit(f"{provider} said HTTP {e.code}: {e.read().decode(errors='replace')[:600]}")
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt == 2:
                sys.exit(f"{provider} could not be reached: {e}")


KEY = None
if provider == "sarvam":
    KEY = find_key("SARVAM_API_KEY") or sys.exit("No SARVAM_API_KEY in the environment or a .env file. For a free draft: --provider say")
elif provider == "elevenlabs":
    KEY = find_key("ELEVENLABS_API_KEY") or sys.exit("No ELEVENLABS_API_KEY in the environment or a .env file. For a free draft: --provider say")
MAC = []
if provider == "say":
    # "Samantha (English (US)) en_US  # Hello..." -> Samantha; `say -v Samantha` accepts the short name
    MAC = [m.group(1).strip() for m in re.finditer(r"^(.+?)(?:\s+\(.*\))?\s+[a-z]{2}_[A-Z]{2}\b", run("say", "-v", "?"), re.M)]


def setup(ln):
    """The voice settings of one line: the script's own, then the cast member's, then the line's."""
    c = cast.get(ln.get("who"), {})
    pick = lambda k, d=None: ln.get(k, c.get(k, cfg.get(k, d)))
    own = cfg.get("provider", "sarvam") == provider
    voice = c.get(provider) or (cfg.get(provider) if isinstance(cfg.get(provider), str) else None) or (cfg.get("voice") if own or not cast else None)
    pace = float(pick("pace", 1.0))
    if provider == "say":
        pace = float(ln.get("say_pace", c.get("say_pace", cfg.get("say_pace", pace))))
        if voice not in MAC:
            voice = next((v for v in ("Samantha", "Daniel", "Karen", "Rishi") if v in MAC), "Samantha")
    return {"voice": voice, "pace": pace, "model": cfg.get("model"), "language": cfg.get("language"),
            "pitch": pick("pitch"), "loudness": pick("loudness"), "temperature": pick("temperature"), "fx": ln.get("fx", c.get("fx", ""))}


def synth(text, s, raw):
    if provider == "sarvam":
        body = {"text": text, "language_code": s["language"] or "en-IN", "model": s["model"] or "bulbul:v4-flash",
                "pace": s["pace"], "speech_sample_rate": 44100}
        if s["voice"]:
            body["speaker"] = s["voice"]
        for k in ("pitch", "loudness", "temperature"):
            if s[k] is not None:
                body[k] = s[k]
        res = json.loads(post("https://api.sarvam.ai/text-to-speech", body, {"api-subscription-key": KEY}))
        open(raw, "wb").write(base64.b64decode(res["audios"][0]))
    elif provider == "elevenlabs":
        s["voice"] or sys.exit("ElevenLabs needs a voice_id: \"voice\" in script.json, or \"elevenlabs\" on the cast member.")
        audio = post(f"https://api.elevenlabs.io/v1/text-to-speech/{s['voice']}?output_format=mp3_44100_128",
                     {"text": text, "model_id": s["model"] or "eleven_v3"}, {"xi-api-key": KEY})
        open(raw, "wb").write(audio)
    else:
        run("say", "-v", s["voice"], "-r", str(int(SAY_WPM * s["pace"])), "-o", raw + ".aiff", text)
        os.replace(raw + ".aiff", raw)


def read_wav(path):
    with wave.open(path) as w:
        x = array.array("h")
        x.frombytes(w.readframes(w.getnframes()))
    return x


def level(x):
    """Speech level: the RMS of the 20 ms windows that carry speech (within 26 dB of the loudest one), and the peak."""
    n = SR // 50
    rms = [math.sqrt(sum(v * v for v in x[i:i + n:2]) / max(1, len(x[i:i + n:2]))) for i in range(0, len(x), n)]
    top = max(rms) if rms else 0.0
    act = [r for r in rms if r >= top * 0.05] or [1.0]
    return math.sqrt(sum(r * r for r in act) / len(act)) / 32768, max((abs(v) for v in x), default=1) / 32768


def finish(src, dst):
    """One loudness for every line, a 6 ms fade in and a 25 ms fade out, so lines never click or jump in level."""
    x = read_wav(src)
    if len(x) < SR // 50:
        sys.exit(f"A voiced line came back empty or shorter than 20 ms ({src}). Check the text and the voice.")
    act, peak = level(x)
    g = min(10 ** (LINE_DB / 20) / max(act, 1e-6), 10 ** (PEAK_DB / 20) / max(peak, 1e-6))
    y = [v * g for v in x]
    fi, fo = int(SR * 0.006), min(int(SR * 0.025), len(y) // 3)
    for i in range(min(fi, len(y))):
        y[i] *= i / fi
    for i in range(fo):
        y[-1 - i] *= i / fo
    with wave.open(dst, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", (int(max(-32767, min(32767, v))) for v in y)).tobytes())
    return y


def mouth(y):
    """Mouth opening per 1/30 s: the loudness envelope against its own 92nd percentile, a small floor removed."""
    n = SR // HZ
    env = [math.sqrt(sum(v * v for v in y[i:i + n:3]) / max(1, len(y[i:i + n:3]))) for i in range(0, len(y), n)]
    pk = sorted(env)[int(len(env) * 0.92)] or 1.0
    return [round(min(1.0, max(0.0, e / pk - 0.08)) ** 0.8, 2) for e in env] + [0]


TRIM = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.012,areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse")
clips, lips, paid_chars, cached = {}, {}, 0, 0
for ln in lines:
    s = setup(ln)
    tag = f"{provider}|{s['voice']}|{s['pace']}|{s['model']}|{s['language']}|{s['pitch']}|{s['loudness']}|{s['temperature']}"
    if provider == "say":
        tag += f"|{SAY_WPM}"  # free takes: a new rate makes new files (the paid takes keep their old names)
    h = hashlib.sha1(f"{tag}|{ln['text']}".encode()).hexdigest()[:16]
    take = P("public", "audio", "lines", f"{h}.wav")  # the take as the provider made it: the only part that costs money
    if not os.path.exists(take):
        raw = take + ".raw"
        synth(ln["text"], s, raw)
        paid_chars += len(ln["text"])
        run("ffmpeg", "-v", "error", "-y", "-i", raw, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", take)
        os.remove(raw)
    else:
        cached += 1
    done = P("public", "audio", "lines", f"{h}.{s['fx'] or 'dry'}.{PROC}.wav")
    tmp = done + ".tmp.wav"
    run("ffmpeg", "-v", "error", "-y", "-i", take, "-af", f"{TRIM},{FX[s['fx']]},aresample={SR}", "-ac", "1", "-c:a", "pcm_s16le", tmp)
    y = finish(tmp, done)
    os.remove(tmp)
    lips[ln["k"]] = mouth(y)
    clips[ln["k"]] = (done, len(y) / SR, s)

beats_path = P("beats.json")
vstart = a.voice_start
if vstart is None and os.path.exists(beats_path):
    vstart = json.load(open(beats_path)).get("voice_start_s", 0.1)
fr = None if vstart is None else (lambda sec: round(vstart * FPS) + round(sec * FPS))

variants = sorted({ln["variant"] for ln in lines if ln.get("variant")}) or ["main"]
timeline = {}
for v in variants:
    seq = [ln for ln in lines if ln.get("variant") in (None, v)]
    t, rows, parts = 0.0, [], []
    for i, ln in enumerate(seq):
        wav, dur, s = clips[ln["k"]]
        pause = float(ln.get("pause", 0.35)) if i < len(seq) - 1 else 0.0
        row = {"k": ln["k"], "text": ln.get("caption") or clean(ln["text"]), "s": round(t, 3), "e": round(t + dur, 3)}
        if ln.get("who"):
            row["who"] = ln["who"]
        rows.append(row)
        parts.append((wav, t))
        t = max(0.0, t + dur + pause)
    end = max(r["e"] for r in rows)
    out = P("public", "audio", "narration.mp3" if v == "main" else f"narration_{v}.mp3")
    graph = ";".join(f"[{i}]adelay={int(round(s0 * 1000))}:all=1[a{i}]" for i, (_, s0) in enumerate(parts))
    graph += ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0:duration=longest[m]"
    run("ffmpeg", "-v", "error", "-y", *sum((["-i", p] for p, _ in parts), []), "-filter_complex", graph, "-map", "[m]",
        "-ar", str(SR), "-ac", "1", "-b:a", "192k", out)
    timeline[v] = rows
    nw = [len(WORD.findall(clean(ln["text"]))) for ln in seq]
    spoken = sum(r["e"] - r["s"] for r in rows)
    print(f"\n── variant {v}: {end:.2f} s → {os.path.relpath(out, a.project)}"
          + (f"   (frames at 30 fps, narration starts at {vstart:g} s)" if fr else "   (seconds inside the narration)"))
    for r, ln, n in zip(rows, seq, nw):
        where = f"f{fr(r['s']):>5}-f{fr(r['e']):>5}" if fr else ""
        who = f"{ln['who']:<8} " if ln.get("who") else ""
        print(f"  {r['k']:<12} {r['s']:6.2f}-{r['e']:6.2f} s  {where}  {n / max(0.2, r['e'] - r['s']):3.1f} w/s  {who}{r['text']}")
    print(f"  {sum(nw)} words in {spoken:.1f} s of speech = {sum(nw) / max(0.1, spoken):.2f} words/s; "
          f"{sum(nw) / max(0.1, end):.2f} with the pauses; {100 * (1 - spoken / max(0.1, end)):.0f}% of the narration is pause")

json.dump(timeline, open(P("src", "timeline.json"), "w"), indent=1)
json.dump({"hz": HZ, "k": lips}, open(P("src", "lips.json"), "w"))
used = sorted({str(c[2]["voice"]) for c in clips.values()})
print(f"\nprovider {provider}, voice{'s' if len(used) > 1 else ''} {', '.join(used)}: {paid_chars} characters generated, {cached} lines reused from the cache")
print("timings → src/timeline.json   mouths → src/lips.json")
if provider == "say":
    print("This is a free draft voice: good for timing and animatics, not for the final film.")
