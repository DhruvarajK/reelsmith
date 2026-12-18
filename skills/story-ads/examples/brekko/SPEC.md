# SPEC: Brekko, the 5 a.m. alarm (demo ad, fictional product)

```text
GOAL:     a cat owner laughs at a morning they know too well, and remembers Brekko as the reason
          the cat stops waking them; taps "Get 20% off"
OUTPUT:   1080 × 1920, 30 fps, 34–35 s (≈ 1030 frames), Reels / TikTok / Shorts, three hook variants
VOICE:    Sarvam bulbul:v4-flash, aditi_en_stories, pace 1.0, en-IN; voice starts at 0.1 s
LOOK:     flat vector. Ground: night wall #2d3166 → #4c4a86 (lit pool on the hook subject, tint 12% in
          hooks, 30% in the body); day wall #ffd6a3 → #ffeccc. Ink #3a2418. Accent #ffd23f only on
          the spoken caption word, the title's key words, sparkles and the CTA. Brand teal #19b3a6
          only on Brekko and the end card.
          Hook title: Fredoka 700, 84 px, white with a 9 px black outline, 2 lines max.
          Captions: Fredoka 700, 69 px, uppercase, 3 words, white + 7 px outline, spoken word in accent.
          Contact shadows: #2a1a10 at 0.18–0.2. No outlines on characters.
LIGHT:    warm pools (Glow 0.55) on the hook subject; night shown by a navy tint, never by darkness
          on faces; sunrise warms everything over 30 frames.
OBJECTS:  alarm clock = round red body, cream face, two hands, two brass bells, two legs.
          Mug = red, a handle, dark coffee top. Calendar = tear-off pad, red header, day in 62 px caps.
          Brekko = cream body, mint hopper of kibble, a dark screen reading 5:00, teal base, "brekko".
CHARACTERS: Miso: orange cat, cream belly, scale 1.3, head ~120 px wide on screen in wides and
          280–300 px in close-ups; idle = breathing, tail wobble, blinks. Moods: smile, happy (eyes
          closed), o (surprised). Priya: big round head, bun, dark hair spread on the pillow; moods
          sleep, grumpy (one half-lid), shock (open eyes + round mouth + hair spikes), smile, peek.
MOTION:   arrivals: eback over 8–12 frames; camera: eio, hard cuts as keys one frame apart;
          takes on every mood change (4-frame anticipation, hit, spring settle ≈ 14 frames);
          landings: 8-frame squash; impacts: Impact star + 14-frame shake (once per variant + the crash);
          arms flail out of phase (2.2 rad apart).
SHOTS:    (variant A, seconds)
  0.0–2.0  hookA (345,1090,2.0): Miso sitting on Priya's face, arms flail, MMF!; thud on frame 0
  2.0–5.0  freeze frame: desaturate, white flash, record scratch; slow push to 2.24
  5.0–7.1  head (400,1170,1.6): MON flips; three boops; grumpy take; sweat drop
  7.2–10.0 stand (230,1290,1.5): Miso stares at us, pushes the mug; fall; CRASH + shake; shock jolt
  10.1–12.8 face (380,1160,1.7): hop onto her face; squash; MMF!; arms flail
  12.9–14.7 floor (740,1420,1.45): Brekko pops in with sparkles; Miso's take
  14.8–19.2 floor → dash (610,1380,1.15): 5:00 flash, kibble pours, "!", Miso dashes with speed lines
  19.3–23.6 morning (540,1250,1.0): nom + hearts; sunrise; clock to 7:30; Priya's smile take
  23.7–26.6 mostly (470,1210,1.4): Miso hops up and curls on Priya; peek take; hearts
  26.7–end end card: wipe, logo, tagline, CTA pulse, "Demo ad · fictional product"
BANNED:   a calm or setup opening; a dark first frame; the subject under 40% of the frame in a hook;
          "POV:" titles; a title that repeats the voice; faces under captions or titles; captions
          below y 1248 or right of x 780 (low); a face snapping between moods; both arms in unison;
          glow used as decoration (only lamp pools, the product's screen, the sunrise)
QA:       frame 0 of each variant (mid-action, lit, title readable); 2.0 s (A freeze), 2.4 s (B crash),
          2.6 s (C pounce); every line start + 0.4 s on safe.jpg; the crash; the reveal; the end card
```
