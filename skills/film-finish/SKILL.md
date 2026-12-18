---
name: film-finish
description: Check and finish any video file. Measures the tells of AI-generated or amateur video (equal shot lengths, flat colour, no real darks, default blue-violet, everything centred, repeated shots, dead sound) and gives any MP4 a film finish with colour grade, highlight glow, vignette and real film grain. Use when someone asks to review a video, make a video look more cinematic, professional or less AI, colour grade, add film grain, or check a render before publishing. Works on videos from the other skills, from phones, and from AI video tools.
---

# Film Finish

Two tools. The check comes first: a finish can't fix a problem the picture still has.

## 1. Check
```bash
python3 <skill>/scripts/slop_check.py film.mp4 [--kind motion] --out review/slop
```
It measures shots, flatness, tone, colour, framing, repeats and sound, and writes `shots.jpg` (one frame per shot) and
`report.json`. `--kind motion` is for graphics, where flat colour is right.

Then look at `shots.jpg` and answer these, which no measurement can:
1. With no sound and no text, does the order of pictures tell the story?
2. Where does the light come from in each shot? Does it fall on the people?
3. In each close-up, name the feeling. Is it the one the story needs?
4. Which shot could be in anybody's video? That one is the slop. Replace it with something only this film has.
5. Which shot would you cut? Cut it.

Write notes as `t=4.2s · where · problem → change`, worst first: **P0** breaks it, **P1** weakens it, **P2** polish. A flag is a
question: fix it, or say in one sentence why it was a decision.

**Fix things where they are made.** Equal shot lengths: in the edit. Flat light: in the scene. A wrong face: in the
acting. Only colour, grain and glow belong here.

## 2. Finish
```bash
python3 <skill>/scripts/finish.py film.mp4 --look winter --still 4.2     # before | after, look at it first
python3 <skill>/scripts/finish.py film.mp4 --look winter                 # -> film_finished.mp4
```
Looks: `natural` (safe default), `winter`, `amber`, `silver`, `sixteen`, `mono`. `--amount 0.6` for less. `--shape scope` crops to
cinema shape: check that no head or title is cut. `--lut file.cube` for the user's own grade. The original is never overwritten.

- **Never** on cinematic-film output (finished in camera) or on flat graphics and text (grain makes type look dirty).
- Be honest about what it does: it ties shots together and takes off the digital edge. It does not make flat art look
  like a film, and it does not repair AI artefacts such as melting hands or drifting faces. Cut around those.
- One look for the whole film. Match exposure between shots before grading, not with the grade.
