#!/usr/bin/env python3
"""A table read for a script, before any voice is paid for or any frame is drawn.

usage (inside the project):
  python3 script_check.py [script.json | narration.txt] [--kind ad|story|film] [--brand "Name|how the voice says it"]
                          [--title "A=Snooze button: not found"]... [--beats beats.json] [--wps 2.4] [--json]

Reads script.json ({"lines": [{"k", "text", "pause", "variant"?, "who"?}]}) or a text file with one line per
row ("[[slnc 500]]" marks a pause in milliseconds). It also reads, when they exist next to the script:
  src/timeline.json   the script was voiced: times are the real ones, otherwise they are estimated
  beats.json          voice_start_s, tail_s and the beats: the time of the hook's first payoff (name that
                      beat "hit": the crash, the laugh, the reveal) and the film's running time
  src/story.ts        HOOK_TITLES, unless --title gives them (or beats.json has "hook_titles": {"A": "..."})
It measures what can be measured and prints notes, worst first:
  P0 = fix before voicing · P1 = fix or defend in one sentence · info = read it and decide
  each as:  P · where · problem → change
It can't tell whether the story is good. Do the cold read as well: give ONLY the script to a fresh reader,
ask for the story back in two sentences and where they got bored. Exit code 1 when a P0 is left.
"""
import argparse, json, os, re, sys

ap = argparse.ArgumentParser()
ap.add_argument("script", nargs="?", default="script.json")
ap.add_argument("--kind", choices=["ad", "story", "film"], default=None)
ap.add_argument("--brand", default="")
ap.add_argument("--title", action="append", default=[], help='the hook title, "A=text" per variant or just "text"')
ap.add_argument("--beats", default=None)
ap.add_argument("--wps", type=float, default=0, help="words per second to assume when the script is not voiced yet")
ap.add_argument("--json", action="store_true", help="print one JSON object instead of text")
a = ap.parse_args()
here = os.path.dirname(os.path.abspath(a.script))
say = (lambda *x: None) if a.json else print

SLNC = re.compile(r"\[\[\s*slnc\s+(\d+)\s*\]\]")
if a.script.endswith(".json"):
    cfg = json.load(open(a.script)); lines = cfg["lines"]
else:
    cfg, lines = {}, []
    for i, raw in enumerate(t for t in open(a.script) if t.strip()):
        raw = raw.strip()
        end = re.search(r"(\[\[\s*slnc\s+(\d+)\s*\]\]\s*)$", raw)
        inner = sum(int(m) for m in SLNC.findall(raw[:end.start()] if end else raw)) / 1000
        lines.append({"k": f"l{i + 1}", "text": raw, "pause": int(end.group(2)) / 1000 if end else 0.4, "_inner": inner})
if not lines:
    sys.exit("The script has no lines.")
# an ad has hook variants, a brand, or an Ad.tsx beside it; anything else is read as a story
kind = a.kind or ("ad" if any("variant" in l for l in lines) or a.brand or os.path.exists(os.path.join(here, "src", "Ad.tsx")) else "story")
wps = a.wps or {"ad": 2.6, "story": 2.2, "film": 2.4}[kind]
strip = lambda s: re.sub(r"\[\[?[^\]]*\]\]?", " ", s).replace("।", ". ").replace("॥", ". ")
WORD = re.compile(r"[A-Za-z0-9₹$%'’\u0600-\u06FF\u0900-\u0DFF\u200c\u200d]+")  # Latin, Urdu and the Indic scripts with their vowel signs
words = lambda s: WORD.findall(strip(s))
for l in lines:
    l["_t"] = re.sub(r"\s+", " ", strip(l["text"])).strip()

# which language the wording checks can read
everything = " ".join(l["_t"] for l in lines)
latin, deva, indic = len(re.findall(r"[A-Za-z]", everything)), len(re.findall(r"[\u0900-\u097F]", everything)), len(re.findall(r"[\u0600-\u06FF\u0980-\u0DFF]", everything))
lang = "en" if latin >= deva + indic else "hi" if deva >= indic else "other"

beats_path = a.beats or os.path.join(here, "beats.json")
beats = json.load(open(beats_path)) if os.path.exists(beats_path) else {}
vstart = float(beats.get("voice_start_s", 0.1 if kind == "ad" or beats else 0.5))  # src/timeline.ts: 0.1 when beats.json does not say
tail = float(beats.get("tail_s", 1.5 if kind == "ad" or beats else 2.5))

timeline = {}
tl = os.path.join(here, "src", "timeline.json")
if os.path.exists(tl):
    timeline = json.load(open(tl))

titles = {}
for t in a.title:
    m = re.match(r"^([A-Za-z0-9_]{1,12})=(.+)$", t)
    titles[m.group(1) if m else "*"] = m.group(2) if m else t
if not titles:
    titles = dict(beats.get("hook_titles") or beats.get("titles") or {})
story_ts = os.path.join(here, "src", "story.ts")
if not titles and os.path.exists(story_ts):
    m = re.search(r"HOOK_TITLES[^{]*\{([^}]*)\}", open(story_ts).read(), re.S)
    titles = dict(re.findall(r'([A-Za-z0-9_]+)\s*:\s*"([^"]*)"', m.group(1))) if m else {}

notes = []  # (priority, where, variant tag, problem, change)
def note(p, where, problem, change, v=""): notes.append((p, where, v, problem, change))

STOP = set("a an the and or but so of to in on at for with from by as is are was were be been it its it's this that these those i you he she we they me my your his her our their not no yes do does did don't "
           "has have had will can just very too up out off over then than there here what who how why when where all one two three get got gets every any some more most much many again still now ever never always single".split())
stem = lambda w: re.sub(r"('s|’s|s|ed|ing)$", "", w.lower()) if len(w) > 4 else w.lower()
content = lambda s: {stem(w) for w in words(s.replace("*", "")) if w.lower() not in STOP and len(w) > 2}
HI = {"turn": {"लेकिन", "मगर", "पर", "परंतु", "किंतु", "तभी", "अचानक"}, "so": {"इसलिए", "तो", "क्योंकि", "अब"}, "then": {"फिर"}}


def resolver(rows_by_key, film_frames):
    """beats.json time expressions for this variant, in seconds (the same rules as src/timeline.ts)."""
    fr = lambda sec: round(vstart * 30) + round(sec * 30)
    allk = {l["k"] for l in lines}
    def res(expr, v, depth=0):
        if isinstance(expr, (int, float)): return round(expr * 30)  # a beat given in seconds
        m = re.match(r"^([A-Za-z0-9_]+)(\.e)?([+-]\d*\.?\d+)?$", str(expr).strip())
        if not m: return None
        name, is_end, off = m.groups()
        if name == "start": base = 0
        elif name == "end": base = film_frames
        elif name in rows_by_key: base = fr(rows_by_key[name][1] if is_end else rows_by_key[name][0])
        elif name in allk: return None
        elif name in beats.get("beats", {}) and depth < 8 and not is_end:
            d = beats["beats"][name]; e = d.get(v) if isinstance(d, dict) else d
            base = None if e is None else res(e, v, depth + 1)
        else: return None
        return None if base is None else base + round(float(off or 0) * 30)
    return res


report = []
variants = sorted({l["variant"] for l in lines if "variant" in l}) or ["main"]
for v in variants:
    cut = [l for l in lines if l.get("variant", v) == v]
    real = {r["k"]: (r["s"], r["e"]) for r in timeline.get(v, timeline.get("main", []))}
    timed = bool(real) and all(l["k"] in real for l in cut)
    t, rows = 0.0, []
    for l in cut:
        n = len(words(l["text"]))
        if timed: s, e = real[l["k"]]
        else: s, e = t, t + n / wps + l.get("_inner", 0)
        rows.append((l, n, s, e)); t = max(0.0, e + float(l.get("pause", 0.3)))
    total = max(r[3] for r in rows)
    spoken = sum(r[3] - r[2] - r[0].get("_inner", 0) for r in rows)
    nw = sum(r[1] for r in rows)
    film = vstart + total + tail
    quiet = 1 - spoken / max(film, 0.1)
    tag = "" if v == "main" else v
    say(f"\n{kind}{' [' + v + ']' if tag else ''}: {len(rows)} lines, {nw} words, {total:.1f} s of narration, film about {film:.1f} s "
        f"({'measured' if timed else 'estimated at %.1f words/s' % wps}); no voice in {quiet * 100:.0f}% of it")
    for l, n, s, e in rows: say(f"  {s:5.1f}-{e:5.1f}  {l['k']:<10} {n:>2}w  {l['_t']}")
    info = {"name": v, "lines": [{"k": l["k"], "words": n, "s": round(s, 2), "e": round(e, 2), "text": l["_t"]} for l, n, s, e in rows],
            "words": nw, "narration_s": round(total, 2), "film_s": round(film, 2), "no_voice_share": round(quiet, 3), "timed": "measured" if timed else "estimated"}

    # pace and room
    rate = nw / max(spoken, 0.1)
    info["pace_wps"] = round(rate, 2)
    lo, hi = {"ad": (2.2, 3.1), "story": (1.8, 2.6), "film": (1.8, 3.0)}[kind]
    if timed and lang == "en" and not lo <= rate <= hi: note("P1", "whole script", f"spoken pace is {rate:.1f} words/s (aim {lo}-{hi})", "change the voice's pace, or cut words", tag)
    if kind == "story":
        if quiet < (0.15 if timed else 0.10): note("P1", "whole script", f"the voice runs over {100 - quiet * 100:.0f}% of the film", "about a quarter of a story has no voice: give the turn and the last image 1-2 s each, and cut lines the picture already says", tag)
    elif quiet < 0.12: note("P1", "whole script", f"only {quiet * 100:.0f}% of the time has no voice", "pictures need room: give the gags and the turn a pause of 0.6-1.2 s", tag)
    if kind == "ad" and film > 40: note("P1", "whole script", f"about {film:.0f} s long", "an in-feed ad works best at 21-34 s: cut a whole beat, not words from every line", tag)
    elif kind == "ad" and film > 36: note("info", "whole script", f"about {film:.0f} s long", "in-feed ads work best at 21-34 s; say why this one needs more", tag)

    # the opening
    first, n0 = rows[0][0], rows[0][1]
    if kind == "ad":
        if n0 > 9: note("P0", first["k"], f"the first line is {n0} words", "7 or fewer, starting in the first 0.1 s; the picture carries the rest", tag)
        elif n0 > 7: note("P1", first["k"], f"the first line is {n0} words", "7 or fewer; cut the words the picture already shows", tag)
        if lang == "en":
            if re.match(r"\s*(meet\b|once upon|every (single )?(day|morning|night|week|time)|have you ever|imagine\b|introducing|are you tired|did you know|in today'?s|we all know|let me tell you|(hi|hello|hey)\b|welcome|what if i told you|stop scrolling|wait for it)", first["_t"], re.I):
                note("P0", first["k"], "the opening is setup, not the peak", "open on the moment the story is biggest (mid-crash, mid-argument), then explain", tag)
            elif re.match(r"\s*(this is|here is|here'?s|there (is|are|was|were)|in (a|an|the)\b)", first["_t"], re.I):
                note("info", first["k"], "the opening words name the scene", "fine only as a dry line over a picture that is already at its peak; otherwise start inside the moment", tag)
        early = sum(n * max(0.0, min(e, 3.0 - vstart) - s) / max(e - s, 0.1) for l, n, s, e in rows if s < 3.0 - vstart)
        if early > 9.5: note("P1", "0-3 s", f"about {early:.0f} words are spoken before 3 s", "the proposition must land by 3 s: one short line, then a reaction", tag)
    elif kind == "story" and lang == "en":
        # an opening that only says who exists and where. A routine that shows the want ("Every night, Miso jumped for the moon.") is not one.
        t0 = first["_t"]
        if re.match(r"\s*(once upon|once,? there|there (once )?(was|were|lived)|this is|long ago|far,? far away|it was a)", t0, re.I) or (
                re.match(r"\s*(in (a|an|the)\b|deep in|high (up|above)|far away)", t0, re.I) and re.search(r"\b(lived|there (was|were|is|stood|lived)|stood an?|was an?|sat an?)\b", t0, re.I)):
            note("P1", first["k"], "the first line sets the scene", "open on the disturbance (what goes wrong, what arrives, what is lost); the picture can show the place and who lives there", tag)

    # one picture per line; say what the picture cannot
    for l, n, s, e in rows:
        if n > (14 if kind == "story" else 12): note("P1", l["k"], f"{n} words in one line", "one picture per line: split it, or cut the half that can't be drawn", tag)
        if len(re.findall(r"[.!?](\s|$)", l["_t"])) > 2: note("info", l["k"], "three or more sentences in one line", "each sentence that changes the picture gets its own line and key", tag)
        if lang != "en": continue
        m = re.search(r"\b(felt|feels|feeling|was (so )?(happy|sad|scared|afraid|brave|angry|tired|lonely|excited|nervous|proud)|realis?ed|knew that|couldn'?t believe|decided to)\b", l["_t"], re.I)
        if m: note("P1", l["k"], f'tells a feeling or a thought ("{m.group(0)}")', "say what they DID; the face shows the feeling", tag)
        m = (re.search(r"\b(we (can |could )?(see|watch)|you (can |could )?see|the camera|in this (scene|shot)|on (the )?screen)\b", l["_t"], re.I)
             or re.search(r"\bthere (is|are|was|were|stands?|stood|sits?|sat|lies|lay) (a|an|the|one|two|three|some|many|no)\b", l["_t"], re.I)
             or re.search(r"\b(stands?|stood|sits?|sat|lies|lay|hangs?|hung) an? (?!while|moment|bit|little|long|second|minute|lot)", l["_t"], re.I))
        if m and not (l is first and kind != "film"): note("P1", l["k"], f'describes the picture ("{m.group(0).strip()}")', "the viewer can already see it: say what the picture can't show (a name, a reason, what happens next), or leave the line out", tag)

    # causality: the turn needs a "but", the payoff a "so"
    body = " ".join(r[0]["_t"] for r in rows).lower()
    if lang == "hi":
        toks = words(body)
        turn, so, then = (sum(w in HI[k] for w in toks) for k in ("turn", "so", "then"))
    else:
        turn = len(re.findall(r"\b(but|until|except|instead|suddenly|only|yet|still|then one (day|night|morning))\b", body))
        so = len(re.findall(r"\b(so|because|that'?s why|which is why|now)\b", body))
        then = len(re.findall(r"\b(and then|then|next|after that)\b", body))
    info["joins"] = {"but": turn, "so": so, "then": then}
    if lang != "other":
        say(f"  joins: but/until ×{turn}, so/because/now ×{so}, then ×{then}")
        talk = len({l.get("who") for l in cut if l.get("who")}) > 1 or kind == "ad"  # dialogue and ads: the reversal may be the picture or the product
        if turn == 0 and len(rows) > 3:
            note("info" if talk else "P1", "whole script", 'no "but / until / instead" anywhere',
                 "name the beat where things reverse; if it is only in the picture, check it reads with the sound off" if talk else "without a reversal it is a list of events: find the beat where the plan fails and say it", tag)
        if then > turn + so and then >= 3: note("P1", "whole script", f'"then" joins {then} beats', 'each beat should happen BECAUSE of the last one ("so") or AGAINST it ("but"); cut beats that only come next', tag)

    # the end
    last, nl = rows[-1][0], rows[-1][1]
    if kind == "ad":
        if nl > 8: note("P1", last["k"], f"the last line is {nl} words", "one call to action: verb + what they get, 8 words or fewer", tag)
        if lang == "en" and len(rows) > 2 and not re.match(r"\s*(tap|get|try|start|book|message|call|download|visit|order|join|see|watch|shop|sign|scan|ask|send|open|find|claim|learn|search|whatsapp|dm|text|grab|pick|buy|save|install)\b", last["_t"], re.I):
            note("info", last["k"], "the last line does not start with an action", "end on the one thing to do, starting with the verb", tag)
    elif kind == "story" and lang == "en":
        m = re.search(r"\b(and so,? (he|she|they|it|we|you)? ?(learn\w*|knew|understood|realis?ed)|learn(ed|t) that|the (lesson|moral)|remember,|always remember|never forget|(which|that) (just )?goes to show|and that(’|')?s (why|how|when)|it (taught|teaches)|teaches us|from that day (on|forward)|ever after)", last["_t"], re.I)
        if m: note("P1", last["k"], f'the last line explains the story ("{m.group(0)}")', "end on an image (the last thing we SEE, with the token in it) and stop one beat early; the viewer draws the lesson", tag)
        half = [r for r in rows[len(rows) // 2:]]
        for l, n, s, e in half:
            m = re.search(r"\b(luckily|by (pure )?(chance|luck)|as luck would have it|out of nowhere|just in time|fortunately|by coincidence|happened to (be|pass|find))\b", l["_t"], re.I)
            if m: note("info", l["k"], f'luck arrives after the turn ("{m.group(0)}")', "a coincidence may cause the trouble, never end it: let the character's own choice (and the token) solve it", tag)

    # brand
    if a.brand:
        said = [r for r in rows if any(b.strip().lower() in r[0]["_t"].lower() for b in a.brand.split("|"))]
        if not said: note("P1", "whole script", f'"{a.brand}" is never spoken', "say the name at the turn and on the end card", tag)
        else:
            say(f"  brand first spoken at {vstart + said[0][2]:.1f} s ({(vstart + said[0][2]) / max(film, .1) * 100:.0f}% in), {len(said)} times")
            info["brand_first_s"] = round(vstart + said[0][2], 2)
            if kind == "ad" and vstart + said[0][2] > 5: note("info", said[0][0]["k"], "the brand is first spoken after 5 s", "fine for a story ad IF the brand is SEEN before 5 s (its colour, product or mascot inside the scene, never a bare logo)", tag)
            if kind == "ad" and len(said) > max(2, len(rows) // 3): note("P1", "whole script", f"the brand is spoken {len(said)} times", "twice is enough: at the turn and at the end", tag)

    # the hook title: short, and not a copy of the voice
    title = titles.get(v, titles.get("*"))
    if title:
        tw = words(title.replace("*", ""))
        info["title"] = {"text": title, "words": len(tw)}
        hook = [r for r in rows if r[0].get("variant") == v] or rows[:1]
        both = content(title) & set().union(*[content(r[0]["_t"]) for r in hook])
        if len(tw) > 5: note("P1", "hook title", f'{len(tw)} words ("{title}")', "5 or fewer: it is read in one glance on frame 0", tag)
        if both: note("P1", "hook title", f'repeats the spoken hook ("{", ".join(sorted(both))}")', "picture, voice and title say three different things: give the title what the other two can't show", tag)
        if re.match(r"\s*(pov\b|stop scrolling|wait for it|watch (this|till)|you won'?t believe|here'?s what nobody)", title.replace("*", ""), re.I):
            note("P1", "hook title", f'a stock opener ("{title}")', "say the one specific thing only this ad can say", tag)

    # the first payoff, from the beat sheet
    if beats.get("beats") and kind == "ad":
        res = resolver({l["k"]: (s, e) for l, n, s, e in rows}, round(film * 30))
        got = {b: res(b, v) for b in beats["beats"]}
        got = {b: f / 30 for b, f in got.items() if f is not None}
        like = sorted((t_, b) for b, t_ in got.items() if re.match(r"^(punch|crash|land|bang|boom|smash|pounce|freeze)", b, re.I) and 0.3 <= t_ <= 8)
        b = "hit" if "hit" in got else like[0][1] if like else None
        if b:
            info["first_payoff_s"], info["first_payoff_beat"] = round(got[b], 2), b
            say(f"  first payoff ≈ {got[b]:.1f} s (beat \"{b}\")")
            if got[b] > 3.5: note("P1", "0-5 s", f'the first payoff (beat "{b}") lands at {got[b]:.1f} s', "the crash, laugh or reveal of the hook lands by 3 s: shorten the first line or its pause, or start later in the action", tag)
        else:
            later = sorted((t_, b) for b, t_ in got.items() if t_ >= 0.3)
            if later: say(f"  first beat after frame 0 ≈ {later[0][0]:.1f} s (\"{later[0][1]}\"); name the hook's payoff beat \"hit\" in beats.json to have it checked")
    report.append(info)

# the same for every variant: wording
TELLS = ["it's not just", "not just", "more than just", "say goodbye to", "unlock the", "unleash", "reimagined", "next level", "transform the way", "you deserve", "the future of",
         "all-in-one", "effortless", "a few clicks", "game-changer", "game changer", "in today's", "fast-paced", "imagine a world", "whether you're", "here's the thing", "let's dive",
         "at the end of the day", "changes everything", "seamless", "powerful", "revolutionary", "cutting-edge", "robust", "supercharge", "elevate", "empower", "delve", "tapestry",
         "testament", "realm", "embark", "beacon", "paradigm", "synergy", "myriad", "plethora", "meticulous", "utilize", "leverage", "streamline", "harness", "journey", "the result?", "the catch?",
         "little did", "and so,", "magical", "heartwarming"]
seen_start = {}
for l in lines:
    low = l["_t"].lower()
    if lang == "en":
        for w in TELLS:
            if re.search(r"(?<![a-z])" + re.escape(w) + r"(?![a-z])", low): note("P1", l["k"], f'"{w}" could be in anybody\'s video', "replace it with the detail only this story has")
        if re.search(r"\b\w+\. \w+\. \w+\.", l["_t"]) and len(words(l["text"])) <= 4: note("info", l["k"], "a drumbeat of one-word sentences", "once in a script at most")
    if "—" in l["_t"] or " - " in l["_t"] or " – " in l["_t"]: note("info", l["k"], "a dash in spoken copy", "voices read dashes badly: use a full stop or a comma")
    for m in re.finditer(r"([₹$€£]\s?\d[\d,.]*|\d[\d,.]*\s?(%|percent|x\b|times|lakh|crore|k\b|million|billion|hours?|minutes?|days?|weeks?|rupees|customers|users|stars?)|\b(best|fastest|cheapest|guarantee\w*|free|#1|number one|award[- ]winning)\b)", l["_t"], re.I):
        if m.group(0).strip() and not (kind == "story" and not re.search(r"\d", m.group(0))): note("info", l["k"], f'claim to verify: "{m.group(0).strip()}"', "true, provable and allowed by the brand? If not: [NEED: proof]")
    w0 = (words(l["text"]) or [""])[0].lower(); seen_start[w0] = seen_start.get(w0, 0) + 1
for w, c in seen_start.items():
    if c >= 3 and w not in ("", "the", "a", "and"): note("info", "whole script", f'{c} lines start with "{w}"', "fine as a deliberate rule of three, otherwise vary it")
if lang == "other": note("info", "whole script", "the wording checks read English and Hindi only", "lengths, pace, pauses and titles were checked; read the lines aloud for the rest")

# one note per problem: the same note from several variants is printed once, with the variants it applies to
merged, order = {}, {"P0": 0, "P1": 1, "info": 2}
for p, where, v, problem, change in notes:
    merged.setdefault((p, where, problem, change), []).append(v)
final = []
for (p, where, problem, change), vs in merged.items():
    vs = sorted({x for x in vs if x})
    final.append((p, where + (f" [{', '.join(vs)}]" if vs and len(vs) < len(variants) else ""), problem, change))
final.sort(key=lambda n: order[n[0]])
count = {p: sum(n[0] == p for n in final) for p in order}
if a.json:
    print(json.dumps({"kind": kind, "language": lang, "variants": report, "notes": [dict(zip(("p", "where", "problem", "change"), n)) for n in final],
                      "p0": count["P0"], "p1": count["P1"], "info": count["info"]}, ensure_ascii=False, indent=1))
else:
    print()
    for p, where, problem, change in final: print(f"{p:<4} · {where} · {problem} → {change}")
    print(f"\n{count['P0']} P0, {count['P1']} P1, {count['info']} info." + (" Fix the P0s before voicing." if count["P0"] else ""))
sys.exit(1 if count["P0"] else 0)
