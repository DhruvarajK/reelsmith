---
name: cinematic-film
description: Make a short film that looks shot on a film camera, with sculpted 3D characters who act, real lenses, light, haze, depth of field, motion blur, film colour, editing and designed sound, all made in code (three.js inside Remotion). No AI image or video generation. Use for anything described as a movie, short film, cinematic, trailer, teaser, film-like, 3D animation, 3D characters, stop-motion or claymation look, product film, mood film, a movie-style or 3D ad with talking characters, or "make it look professional, not AI".
---

# Cinematic Film

You are the director, cinematographer and editor. You get a film camera (`src/cine/film.tsx`), a cast you
can design in ten lines (`cast.ts`), an acting layer that animates like an animator (`perform.ts`), digital
clay (`clay.ts`), materials (`surface.ts`) and a sound department (`scripts/foley.py`). The look is **handmade miniature**: stop-motion people in a real-feeling
world. That is a choice, not a fallback. It is the look where code is convincing.

**Say this plainly if asked for photoreal humans or live action:** this skill can't do that, and nothing
drawn in code can. Offer the miniature look, or tell them they need a camera or a video generator.

Full worked film (27 s, six shots, no words): `examples/last-post/`. Read `world.ts` and `shots.ts` once
before your first film. They show the whole method.

## The method, which is also how you keep it cheap
1. **One world, one clock, many cameras.** Write one world: the place, the light, the people, and
   everything that happens, on one clock, built once (`once(world)`). A shot is then ONE line: a lens looking
   at that world. Never build a scene per shot. It costs seconds per shot and breaks continuity.
2. **Design people with options, not geometry.** `person({ age, nose, belly, hat, ... })`.
3. **Judge stills, not renders.** `npm run sheet -- --auto` gives one sheet with every shot in under a
   minute. Fix everything there. Then one quick draft for timing, then render the film once.
4. **Do not read the engine files.** `references/engine.md` has every function in one page.
5. **Write thoughts, not keyframes.** `perform(t, [[time, face], ...])` does the eye-head-body order, the
   blinks, the anticipation and the settle. Hand-keyed numbers are where it starts to look like software.

**An ad with voices** (a brand, a CTA, 9:16): read `references/ads.md` and start from `template/` + `ad/`.
The steps below still apply to its world, light and shots.

## Step 1: The film on paper (show it, wait for a yes)
Ask only what is missing, in one message with defaults: the idea, length (20-40 s is right for one scene),
shape (scope 2.39 default; 9:16 for phones), words or no words (default: none). Then write:
- **The story in three sentences**: someone wants something, something changes, and we see it on their face.
  One place, one evening, one or two people. Small stories look expensive; big ones look cheap.
- **The one image** people will remember, and where in the film it falls.
- **The shot list**, per `references/directing.md`: for each shot its size, lens in mm, where the light comes
  from, what changes during it, its length in seconds, and why we cut. Sizes must jump; lengths must differ.
- **The palette from the place**: what the light sources are, and what colour each one is.

## Step 2: Set up
Copy `template/` to `./<film-name>/`, then `npm install` and
`npm pkg set config.skills="<the folder that holds cinematic-film>"` (so `npm run sheet` and `npm run sound`
find the tools). If an older film exists, `ln -s ../<older film>/node_modules node_modules` instead: no install at all. Needs Node 18+, ffmpeg, Python 3 and a computer
with a graphics chip (Mac, or Windows/Linux with a GPU; without one it works but is very slow).

## Step 3: Build the world, light first
In `src/world.ts`, in this order, looking at a still after each:
1. Ground, sky (`radiance` is the sky, the soft light and the reflections, all at once) and ONE motivated light.
2. Big shapes near, middle and far. Haze. If it is not a good picture with nobody in it, stop and fix that.
3. The person, standing, at the hardest moment of the film. A close-up at 85 mm. Fix the design now.
4. The small things that make it a place: wire, fence, grass through snow, a cup. Nothing perfectly straight.
**Props and vehicles:** model them with Sculta (a small 3D modeller made for agents, `references/engine.md`)
or use files the user gives you. Characters are always sculpted here, never with Sculta.

## Step 4: Act and shoot
- Cues on the clock: `[time, "worried" | { smile: .5 } | ["shock", gaze(head, door)], { take, blink, dur }]`,
  played with `perform()` on `twos(t)` (engine.md → Acting). One thought at a time, the look before the cut
  to it, then hold it longer than is comfortable.
- `src/shots.ts`: one line per shot. `src/story.ts`: the edit.
- `npm run sheet -- --auto` and look at the sheet as a stranger would. `--pairs` to judge a cut or a move.
- Check the face in every close-up: would someone name the feeling correctly with no context? If not, change
  the lids, brows and mouth before touching anything else.

## Step 5: Sound
Half of "it feels like a film" is here. Write `sound.json` (format in `scripts/foley.py`; worked example in
`examples/last-post/`): a place that never stops, the few sounds the story needs, sound that starts **before**
its picture, one near-silence. Music late, sparse, or not at all. Then
`npm run sheet -- --marks` (publishes the cut times), `npm run sound -- sound.json`, and set `AUDIO` in
`story.ts`. Write cue times as words (`"at": "close+0.2"`), so a recut moves the sound with it. Characters
who speak: use the ad starter's clock and `scripts/cast_voice.py` (references/ads.md) even if it is not an ad.

## Step 6: Render and check
1. `npm run draft` (6 exposures a frame instead of 24: about 3x faster) and watch it once with the
   sound. Then `npm run render`: about 0.3 seconds per frame on an Apple M5 (twice that in shots with
   `samples: 64`), so 30 s of film is roughly 3-6 minutes. Run it in the background; if another film is
   rendering, put `python3 <skill>/scripts/gpu.py` in front so they queue instead of fighting.
2. `python3 <film-finish skill>/scripts/slop_check.py out/film.mp4`, then look at `review/slop/shots.jpg`.
   Every flag is fixed or defended in one sentence. Do not run `finish.py`: this film is already finished in camera.
3. Tell the user where it is, the story in one line, what you measured, the weakest shot, and that nobody
   has *listened* to it yet: ask them to watch once with headphones.

## Never
- Fake black bars, fake lens flares, scratches or light leaks. Deliver the true frame shape.
- Hand-keyed easing on every number, the same ease everywhere, a reaction with no anticipation, a blink on a timer.
- A camera that is always drifting. Most shots are on a tripod. A move needs a reason you can say.
- Even, shadowless light. Faces lit from the camera's side. Everything in focus.
- Titles with a glow, a gradient or a whoosh. Small, still, plain.
- Stock characters doing stock things: a lonely robot, a glowing orb, a child gazing at stars, a hooded figure.
