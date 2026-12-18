#!/usr/bin/env python3
"""Voice a script line by line, so every line's start and end in the film is known exactly.

usage:  python3 voice.py script.json [--provider sarvam|elevenlabs|say] [--project .]

script.json (in the film project):
{
  "provider": "sarvam",                 # sarvam (SARVAM_API_KEY), elevenlabs (ELEVENLABS_API_KEY) or say (macOS, free drafts)
  "voice": "aditi_en_stories",          # Sarvam persona / ElevenLabs voice_id / macOS voice name
  "model": "bulbul:v4-flash",           # optional; Sarvam default bulbul:v4-flash, ElevenLabs default eleven_v3
  "language": "en-IN",                  # Sarvam language_code
  "pace": 0.95,                         # Sarvam 0.5-2.0; for `say` it scales 175 words/min
  "lines": [
    {"k": "hookA", "text": "Her alarm clock has whiskers.", "pause": 0.3, "variant": "A"},
    {"k": "hookB", "text": "Priya's cat has a system.",    "pause": 0.3, "variant": "B"},
    {"k": "mon",   "text": "Monday: the paw.",             "pause": 0.4}
  ]
}
A line with "variant" belongs only to that variant; lines without one are in every variant.
With no variants at all, the film has one variant called "main".

writes:
  public/audio/narration_<V>.mp3   one narration per variant (narration.mp3 when there is only "main")
  src/timeline.json                {"<V>": [{"k", "text", "s", "e"}, ...]}  seconds inside the narration
  public/audio/lines/<hash>.wav    a cache: re-running only pays for lines whose text or voice changed

The film places the narration at 0.5 s (frame 15), so a line at s seconds is on frame 15 + round(s * 30).
Never prints the API key.
"""
import argparse, base64, hashlib, json, os, subprocess, sys, urllib.request, urllib.error

ap = argparse.ArgumentParser()
ap.add_argument("script")
ap.add_argument("--provider")
ap.add_argument("--project", default=".")
a = ap.parse_args()
cfg = json.load(open(a.script))
P = lambda *p: os.path.join(a.project, *p)
provider = a.provider or cfg.get("provider", "sarvam")
voice = cfg.get("voice")
pace = float(cfg.get("pace", 1.0))
lines = cfg["lines"]
os.makedirs(P("public", "audio", "lines"), exist_ok=True)
os.makedirs(P("src"), exist_ok=True)


def run(*cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{cmd[0]} failed:\n{r.stderr[-800:]}")
    return r.stdout


def post(url, body, headers):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={**headers, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"{provider} said HTTP {e.code}: {e.read().decode(errors='replace')[:600]}")


def synth(text, raw):
    if provider == "sarvam":
        key = os.environ.get("SARVAM_API_KEY") or sys.exit("Set SARVAM_API_KEY (Sarvam dashboard → API keys).")
        body = {"text": text, "language_code": cfg.get("language", "en-IN"), "model": cfg.get("model", "bulbul:v4-flash"),
                "pace": pace, "speech_sample_rate": 44100}
        if voice:
            body["speaker"] = voice
        for k in ("pitch", "loudness", "temperature"):
            if k in cfg:
                body[k] = cfg[k]
        res = json.loads(post("https://api.sarvam.ai/text-to-speech", body, {"api-subscription-key": key}))
        open(raw, "wb").write(base64.b64decode(res["audios"][0]))
    elif provider == "elevenlabs":
        key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("Set ELEVENLABS_API_KEY.")
        voice or sys.exit("ElevenLabs needs a voice_id in script.json 'voice'.")
        audio = post(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
                     {"text": text, "model_id": cfg.get("model", "eleven_v3")}, {"xi-api-key": key})
        open(raw, "wb").write(audio)
    elif provider == "say":
        run("say", "-v", voice or "Samantha", "-r", str(int(175 * pace)), "-o", raw + ".aiff", text)
        os.replace(raw + ".aiff", raw)
    else:
        sys.exit(f"Unknown provider {provider}")


tag = f"{provider}|{voice}|{pace}|{cfg.get('model')}|{cfg.get('language')}|{cfg.get('pitch')}|{cfg.get('loudness')}|{cfg.get('temperature')}"
clips, paid_chars, cached = {}, 0, 0
for ln in lines:
    h = hashlib.sha1(f"{tag}|{ln['text']}".encode()).hexdigest()[:16]
    wav = P("public", "audio", "lines", f"{h}.wav")
    if not os.path.exists(wav):
        raw = wav + ".raw"
        synth(ln["text"], raw)
        paid_chars += len(ln["text"])
        # trim the silence the voice leaves at both ends; the pauses are added per line below
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,afade=t=in:d=0.008"
        run("ffmpeg", "-v", "error", "-y", "-i", raw, "-af", trim, "-ar", "44100", "-ac", "1", wav)
        os.remove(raw)
    else:
        cached += 1
    dur = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav))
    clips[ln["k"]] = (wav, dur)

variants = sorted({ln["variant"] for ln in lines if ln.get("variant")}) or ["main"]
timeline, fr = {}, lambda s: 15 + round(s * 30)
for v in variants:
    seq = [ln for ln in lines if ln.get("variant") in (None, v)]
    t, rows, parts = 0.0, [], []
    for i, ln in enumerate(seq):
        wav, dur = clips[ln["k"]]
        pause = float(ln.get("pause", 0.35)) if i < len(seq) - 1 else 0.0
        rows.append({"k": ln["k"], "text": ln["text"], "s": round(t, 3), "e": round(t + dur, 3)})
        parts.append((wav, pause))
        t += dur + pause
    listfile = P("public", "audio", "lines", f"concat_{v}.txt")
    with open(listfile, "w") as fh:
        for k, (wav, pause) in enumerate(parts):
            fh.write(f"file '{os.path.abspath(wav)}'\n")
            if pause > 0:
                sil = P("public", "audio", "lines", f"sil_{int(pause * 1000)}.wav")
                if not os.path.exists(sil):
                    run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{pause}", sil)
                fh.write(f"file '{os.path.abspath(sil)}'\n")
    out = P("public", "audio", "narration.mp3" if v == "main" else f"narration_{v}.mp3")
    run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", listfile, "-b:a", "192k", out)
    timeline[v] = rows
    print(f"\n── variant {v}: {t:.2f} s → {os.path.relpath(out, a.project)}")
    for r in rows:
        print(f"  {r['k']:<12} f{fr(r['s']):>5}-f{fr(r['e']):>5}  {r['text']}")

json.dump(timeline, open(P("src", "timeline.json"), "w"), indent=1)
print(f"\nprovider {provider}, voice {voice}: {paid_chars} characters generated, {cached} lines reused from the cache")
print("timings → src/timeline.json")
