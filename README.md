# Reelsmith: films, motion design and story ads, made in code

Skills for an AI agent that turn one line into a finished video:

> *Make a short film about an old man waiting for the last post of the year.*

| Skill | What you get |
|---|---|
| **video-director** | Start here if you're not sure. It picks the right kind of video and writes the plan |
| **cinematic-film** | A short film with sculpted 3D characters, real lenses, depth of field, motion blur, haze and film colour |
| **motion-design** | Type, numbers, charts, app demos and logos that move with intent: promos, launches, explainers |
| **story-animator** | A narrated 2D story, timed to the voice (kids' stories, fables, festival greetings) |
| **story-ads** | A 20-45 second story ad with 2-3 hooks to test |
| **film-finish** | Measures what makes a video look AI-made, and grades a finished video like film |

Everything is drawn by code in [Remotion](https://www.remotion.dev) and three.js. No AI image or video
generation. You get an MP4 for YouTube (16:9), cinema (2.39), Reels/Shorts (9:16) or a post (4:5).

**What it can't do:** real people, real places or live action. The 3D look is a handmade miniature, like
stop-motion, because that is the look code does convincingly.

Made by [DhruvarajK](https://github.com/DhruvarajK).

---

## Install (one time)

### The easy way
Open your AI coding agent (any agent that supports skills) and paste:

```
install this skill: https://github.com/DhruvarajK/reelsmith
```

The agent downloads it and puts it in its skills folder.

### As a plugin
```
/plugin marketplace add DhruvarajK/reelsmith
/plugin install reelsmith@reelsmith
```

### By hand
```bash
git clone https://github.com/DhruvarajK/reelsmith.git
# copy into your agent's skills folder
cp -R reelsmith/skills/* <your-skills-folder>/
```

Start a new agent session after installing.

## What you need
| Thing | Why | Cost |
|---|---|---|
| An AI coding agent that supports skills | Runs everything | Depends on the agent's plan |
| For narrated videos: ElevenLabs, connected to your agent (as a connector or an API key) | The narrator voice, music, sound effects | The free plan is enough to start (see the note below) |
| Node.js 18+ | Runs Remotion, the animation engine | Free for individuals and small companies; check [Remotion's licence](https://www.remotion.dev/license) |
| ffmpeg | Mixes the audio | Free |
| Python 3 | The timing and mixing helper scripts | Free |
| Or: a Sarvam API key (`SARVAM_API_KEY`) | Narration with Bulbul v4 voices, Indian English and 10 Indian languages | Pay per character, about ₹1–2 for a 60-second story |

| For 3D films: a computer with a graphics chip | About 0.3 seconds per frame on an Apple M5 (more in shots with heavy blur), so 30 seconds of film takes about 3-6 minutes | Free |
| Optional: [Sculta](https://www.npmjs.com/package/sculta-3d) | Models props and vehicles for 3D films. A separate GPL tool, not included here | Free |

The skill checks these at the start and tells you exactly what's missing.

> **About the ElevenLabs free plan:** about 10,000 credits a month, enough to try a few stories. It has
> **no commercial licence** and needs attribution. If you're going to make money from the videos (a
> monetised channel, client work), use a paid ElevenLabs plan. Check their pricing page for current terms.

## Use it
In your agent, open a folder for your videos and type something like:

```
Use video-director. I need a video for my bakery's Instagram.
```
```
Use cinematic-film to make a 25-second film about a night watchman and a stray dog. No words.
```
```
Use motion-design to make a 15-second launch video for my invoicing app. Here are three screenshots.
```
```
Use story-animator to make a 60-second kids' story about a little lantern
that is scared of the dark. Vertical 9:16, with music.
```
```
Use film-finish to check why my video looks AI-made: promo.mp4
```

It asks what's missing in one message, shows you the plan and then still frames to approve, and
renders once at the end. You get `out/film.mp4`.

## How it keeps the cost down
- **One world, many cameras.** A film's place, people and light are written once. Each shot is then one line.
- **Characters from options** (age, nose, coat, hat), not from modelling each one again.
- **Stills before video.** Problems are fixed on a sheet of frames, so the slow render happens once.
- **One-page guides** to each engine, so the agent doesn't have to read the engine's code.

## What's inside
```
skills/video-director/     picks the form, writes the treatment, combines skills

skills/cinematic-film/
  SKILL.md, references/    the workflow, directing (shots, lenses, light, acting), the engine in one page
  template/                the film camera, digital clay, the cast, materials and a starter scene
  scripts/stills.sh        one sheet with a frame from every shot
  scripts/foley.py         film sound made in code (wind, steps, doors, engines, rooms, music notes)
  examples/last-post/      a complete 27-second film, full source

skills/motion-design/
  SKILL.md, references/    the workflow and the design rules
  template/                a board of scenes (words, typing, film clips, counts, charts, app demos, end mark)

skills/film-finish/
  scripts/slop_check.py    measures shots, flat colour, tone, framing, repeats and sound
  scripts/finish.py        film colour, glow and grain for a finished video

skills/story-animator/
  SKILL.md                 the step-by-step workflow the agent follows
  references/              story craft, timing pipeline, visual style, motion and acting, the spec
                           (numbers instead of adjectives, banned defaults), voice and sound, QA
  NOTICE.md                credits HyperFrames (HeyGen, Apache-2.0) and animate (cth9191, MIT)
  template/                a ready Remotion project (camera, faces, glows, subtitles, starter scene)
  scripts/voice.py         narration line by line (Sarvam, ElevenLabs or Mac voices) with exact timings
  scripts/music.py         a small music score made in code from a mood plan (no licence needed)
  scripts/sfx.py           27 cartoon sound effects made in code (pop, boing, crash, whoosh...)
  scripts/transcribe.py    word timestamps → film frames
  scripts/mix.py           voice + music + sound effects, with the voice always on top
  scripts/review.py        measures the finished video (first frame, dead stretches, loudness, safe zones)
                           and makes phone-size and safe-zone sheets for a P0/P1/P2 review
  scripts/contact_sheet.sh render a few frames to check the film by eye
  examples/                two complete films (a Diwali story and a robot story), full source

skills/story-ads/
  SKILL.md                 brief → strategy → script with hook variants → animate → render → test plan
  references/              brief, story structures, hooks, comedy, persuasion and copy, platforms, production, QA
  template/                the ad overlay: one composition per hook variant, beats.json clock, render_all.sh
  scripts/ad_audio.py      music + sound effects + voice per variant, from beats.json
  examples/brekko/         a complete 3-variant demo ad (fictional product)
  NOTICE.md                credits marketingskills by Corey Haines (MIT)
```

## Story ads: hooked animated ads for your product
```
Use the story-ads skill to make a funny 30-second Reel ad for my invoicing app.
```
It asks for a short brief (who it's for, their #1 pain in their own words, the offer), pitches
three story concepts, writes the script with 2–3 hooks (each a visual + a spoken line + a title), and
animates it in code: a relatable character, a problem that escalates in threes, the product as the
turn, a callback ending and an end card with one call to action. You get one MP4 per hook, post copy
and a plan for which metric decides the winner. It never invents numbers, reviews or customers.

The marketing craft is adapted from [marketingskills](https://github.com/coreyhaines31/marketingskills)
by Corey Haines (MIT); both read the same `.agents/product-marketing.md` file, so they work together.

## Ideas for what to make
- A kids' bedtime story channel
- Festival greetings for brands, starring their mascot
- Picture-book trailers for authors
- Story-based lessons for teachers
- Personalised birthday stories with a child's name

If you post kids' content on YouTube, set the video as **Made for kids**, and follow each platform's
rules for AI-assisted content.

## Licence
MIT. See [LICENSE](LICENSE). Use it, change it, build on it.
