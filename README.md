<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/reelsmith-logo-dark.svg">
    <img src="assets/logo/reelsmith-logo-light.svg" alt="Reelsmith" height="110">
  </picture>
</h1>

Reelsmith teaches your AI coding agent to make videos. You describe one in a sentence:

> *Make a short film about an old man waiting for the last post of the year.*

It writes the plan, shows you still frames to approve, then renders an MP4. Every frame is drawn in code
with [Remotion](https://www.remotion.dev) and three.js, with no AI image or video generation.

It can't do real people, real places or live action. The 3D films look like handmade miniatures, closer to
stop-motion than to a camera on a street.

## Install

Paste this into your agent:

```
install this skill: https://github.com/DhruvarajK/reelsmith
```

Or add it as a plugin:

```
/plugin marketplace add DhruvarajK/reelsmith
/plugin install reelsmith@reelsmith
```

Or copy the files yourself:

```bash
git clone https://github.com/DhruvarajK/reelsmith.git
cp -R reelsmith/skills/* <your-skills-folder>/
```

Then start a new agent session.

## Make something

Open a folder for your videos and ask:

```
Use video-director. I need a video for my bakery's Instagram.
```

If you already know what you want, go straight to the right skill:

| Skill | Makes |
|---|---|
| [video-director](skills/video-director/SKILL.md) | A plan, when you're not sure what kind of video you need |
| [cinematic-film](skills/cinematic-film/SKILL.md) | Short films and movie-style ads with 3D characters who act and talk, real lenses and film colour |
| [motion-design](skills/motion-design/SKILL.md) | Promos, launches and explainers built from type, charts and app screens |
| [story-animator](skills/story-animator/SKILL.md) | Narrated 2D stories, such as fables, kids' stories and festival greetings |
| [story-ads](skills/story-ads/SKILL.md) | 20-45 second ads, with 2-3 different openings to test |
| [film-finish](skills/film-finish/SKILL.md) | A check for what makes a video look AI-made, plus film colour and grain |

Videos come out in 16:9, 9:16, 4:5 or 2.39 widescreen.

A few finished examples, with full source: [a short film](skills/cinematic-film/examples/last-post),
[narrated stories](skills/story-animator/examples) and [an ad](skills/story-ads/examples/brekko).

## What you need

- An AI coding agent that supports skills
- Node.js 18+, Python 3 and ffmpeg
- For narration, a [Sarvam](https://www.sarvam.ai) API key (`SARVAM_API_KEY`) or ElevenLabs connected to your agent
- For 3D films, a computer with a graphics chip. 30 seconds of film takes about 3-6 minutes to render on an Apple M5
- Optional: [Sculta](https://www.npmjs.com/package/sculta-3d), a separate GPL tool for modelling 3D props

The agent checks for these when it starts and tells you what's missing.

Sarvam costs about ₹1-2 for a 60-second story. ElevenLabs has a free plan, but it needs attribution and
doesn't allow commercial use, so get a paid plan if you'll earn from the videos. Remotion is free for
individuals and small companies ([licence](https://www.remotion.dev/license)).

Posting for kids on YouTube? Mark the video as **Made for kids**.

## Credits

Made by [DhruvarajK](https://github.com/DhruvarajK). The ad writing builds on
[marketingskills](https://github.com/coreyhaines31/marketingskills) by Corey Haines, and story-animator
borrows from HyperFrames (HeyGen) and animate (cth9191). Details are in the
[story-ads](skills/story-ads/NOTICE.md) and [story-animator](skills/story-animator/NOTICE.md) notices.

[MIT licence](LICENSE).
