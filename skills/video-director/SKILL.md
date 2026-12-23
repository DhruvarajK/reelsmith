---
name: video-director
description: The front door for making any video. Turns a loose request ("make me a video", "I need something for Instagram", "promo for my shop", "a short film") into the right kind of video, a clear treatment, and the right skill to make it, and combines skills when a piece needs several. Use when someone wants a video and has not said which kind, is unsure what they need, asks for options or ideas, or wants a mix such as a film with a motion-graphics ending.
---

# Video Director

Find out what the video has to **do**, choose the form, then hand over to the skill that makes it. Do not start drawing here.

## 1. Choose the form
| They want | Skill | Typical |
|---|---|---|
| A film feeling, 3D characters, a mood, a trailer | **cinematic-film** | 20-40 s, scope or 9:16 |
| A narrated story, kids, a fable, a festival greeting | **story-animator** (2D) | 30-90 s |
| To sell something through a funny or touching story | **story-ads** (2D) | 20-45 s, 9:16, hooks to test |
| The same, as a small movie: 3D people who talk, a genre (heist, western, thriller) | **story-ads** for the script, then **cinematic-film** `references/ads.md` to shoot it | 20-40 s, 9:16 |
| Text, logo, numbers, a chart, an app demo, a launch, an explainer | **motion-design** | 10-25 s |
| To check, grade or repair a video that exists | **film-finish** | |

If two fit, pick by the moment people should remember: a **face** means cinematic-film or story-animator, a **sentence**
or a **number** means motion-design, a **laugh** means story-ads.

**What these skills can't make:** real people, real places as photographed, live action. Everything is made in code. Say so
at once if that is what they need. If they have their own footage or photos, motion-design can use them as `clip`.

## 2. Ask once
One message, only what is missing, each with a default, ending with "reply 'go' to use the defaults": what should people
feel or do after it, where it will be seen (sets shape and length), what they already have (logo, colours, photos,
numbers, voice), words or no words and in which language, and the deadline.

## 3. Give a treatment, not a menu
Half a page: the idea in two sentences, **the one image people will remember**, the look in real-world terms ("a snowy road
at dusk, one lantern", never "cinematic and modern"), the sound, the length, which skill makes it, what it costs (time,
and voice credits if any). Offer one alternative only if it is a truly different idea. Wait for a yes.

**The anybody test:** if the treatment would still work with a different company's name on it, it is not finished. Find the
detail only they have.

## 4. Make it cheaply
- Every kind of video goes through the same five gates, cheapest first, and never skips one:
  **words** (the script passes story-animator's `scripts/script_check.py`: free) → **scratch voice** (free voices, real timings) →
  **stills** (one contact sheet, under a minute) → **draft** (low resolution, with sound) → **one render**.
  A full render is never how you find out about a problem. Paid voices come only after the words are approved.
- An ad: the opening three seconds are approved first, as stills or a three-second render, before the body is built.
- Reuse: one world for every shot, one person for every film in a series, one board for every size. Keep finished characters
  and worlds in the user's own `library/` folder and look there first.
- Read only the chosen skill's SKILL.md, and its references when a step says so. Do not read engine source.
- In each new project run `npm pkg set config.skills="<the folder that holds the skills>"` once; the projects'
  `npm run` commands use it to find the shared tools.
- More than one format: make the main one, then re-frame the same project (`FRAME` or `SIZE`). Never crop a finished file.

## 5. Combine
Render each part with its own skill at the same size and frame rate, then join. Film with a graphic ending: export the
film, use it as a `clip` in motion-design, end on `mark`. Match the colours: take the graphic's ground from a colour in the
film's last shot. Give the whole thing one sound mix, made last.

## 6. Before it goes out
Run film-finish's check on the final file. Deliver: the file, one line on the story, what was measured, the weakest moment,
and a request to watch it once with sound. Never say it is perfect, and never give it a score.
