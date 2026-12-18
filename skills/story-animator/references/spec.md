# The spec: numbers instead of adjectives

Adjectives are where the generic look lives. Told "fun, premium, clean", a model fills every gap with
the same defaults every time: a dark void, a glow, small things floating in the middle, everything
fading in. Every adjective you turn into a number is a decision taken back from those defaults.
(Approach adapted from HeyGen's HyperFrames skills, Apache-2.0; see `NOTICE.md`.)

So before drawing, write **`SPEC.md`** at the project root: the film as a director's brief to yourself.
Build from it, check the review against it, and update it when the user changes the film.

## The template
```text
GOAL:     what the viewer feels or does at the end, in one sentence
OUTPUT:   W × H, fps, length in seconds (and frames), platform
VOICE:    provider, voice, pace; where the voice starts (s)
LOOK:     ground (hex + texture), ink (hex), ONE accent (hex) and where it may appear;
          title face + weight + size in px; caption size in px;
          the medium (flat vector, cut paper, sketchbook, riso...) and its numbers
          (line weight px, grain %, shadow offset / blur / opacity, boil px)
LIGHT:    key light direction, how night is shown (tint %, lit pools), contrast floor
OBJECTS:  every thing the viewer must recognise, with the details that make it read without a label
          (an alarm clock = twin bells + a hammer + a round face with two hands)
CHARACTERS: each one's shape, colours, size on screen in its key shots, idle life, moods
MOTION:   eases by role (arrive / move / exit / camera), spring damping, take lengths in frames,
          stagger in frames
SHOTS:    one line per shot: seconds, framing (cx, cy, zoom), the ONE hero move, what is read and
          for how long, the sound, how it hands off to the next shot
BANNED:   the defaults below that this film must avoid, plus its own
QA:       the frames to check and what each must show
```

## Turning words into numbers
| The word | Becomes |
|---|---|
| fun, playful | springs at damping 0.45–0.6 on position and scale; poses exaggerated 10–30%; a take on every mood change |
| premium | damping 0.75–0.85; one accent colour on one thing per shot; 2% paper grain; soft contact shadows at 0.25 opacity |
| bold | the hero fills 50–70% of the frame; title 7–9% of the frame height; hard cuts on the action |
| cosy, warm | warm key light from the upper left; lamp pools at 0.5 opacity; a palette of 3 warm + 1 cool |
| clean | a 3-colour palette plus ink; 96 px margins; one hero move per shot, everything else still |
| energetic | a new beat every 1.5–2 s; cuts on the beat; speed lines and impacts on the hits |
| cinematic | a key light and a rim light; a 6% vignette; camera moves that ease both ways over 30–45 frames |

## Composition numbers
- **The hero of a shot fills at least 40% of the frame's height or width.** A small subject in the
  middle of an empty frame is never a shot: push in, crop, or give it a world.
- **One hero move per shot.** Secondary moves travel 50–70% as far, start 3–6 frames later; the rest holds.
- **Every shot moves the story:** something happens that causes the next shot.
- **Text that must be read:** at least 28 px at 1080 wide (2.6% of the short side), captions 60–70 px
  in 9:16, held 0.5 s + 0.3 s per word. Too many words: cut words, never shrink type.
- **9:16:** words and the product inside y 288–1248, x 192–888 (x 300–780 below y 840); faces and the
  product in y 450–1050 in the shots that matter (`references/platforms.md` in story-ads).
- **Vary scale:** at least one extreme close-up and one wide in every film.

## BANNED by default
Generated video lands on these when nothing else is decided. Each is banned unless the brand's own
material or the user's reference uses it:
- a black or dark navy void as the ground with small elements floating in the middle;
- a dark, flat first frame; an establishing shot or a calm scene as the opening of an ad;
- glow, bloom, lens flares, glowing orbs and floating particles as decoration (a lamp's light pool or
  a product's screen glow that the story needs is fine);
- purple or blue gradients, mesh gradients, glass cards;
- everything centred; everything fading in at once; every element fading and sliding up;
- titles that keep pulsing, drifting or scaling after they land; text that moves while it is read;
- a generic title ("POV:", "Wait for it", "You won't believe"); a title that repeats the voice;
- both arms, both eyes or a crowd moving in unison; a face that snaps between moods;
- flat, evenly coloured shapes with no lit side and no shadow; a glow that lights nothing near it;
- the whole film from one side at one distance; shots of equal length; no true close-up;
- corner labels, frame borders, HUD readouts as decoration; the logo docked in a corner;
- a logo sting as the only ending; three feature cards in a row.

**After the first render, name every default it used anyway** (from this list or a new one), add it
to the film's BANNED line, and fix it before anything else. The list grows with every film.

## A look built from a medium
A look holds together when it follows the rules of one medium, not a palette:
- **Lit storybook (default):** simple shapes with a lit side, a shadow side, a rim and a cast shadow
  (`Light`, `CastShadow`), 4–6 planes, film grain. Motion: springs and takes.
- **Flat vector:** only when the brand is flat. Solid fills, one ink weight, contact shadows, one
  accent. Motion: springs and takes.
- **Cut paper:** every shape has a slightly irregular edge and a 4–6 px drop shadow; things slide and
  are lifted, never fade; 2% fibre texture.
- **Sketchbook:** a graphite line of 3–4 px that boils (`BoilFilter`, 1.5 px); flat washes that don't
  quite fill the line; paper-white ground.
- **Riso print:** two inks + paper; overlaps make a third colour; one plate 3 px off register; every
  gradient is dots.
Motion comes from the same medium: paper is cut and lifted, ink is printed, a pencil draws on.

## Example
See `skills/story-ads/examples/brekko/SPEC.md` for a filled-in spec.
