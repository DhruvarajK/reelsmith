# The look: a picture book, lit like a film, drawn in SVG

Simple shapes with real light on them: a lit side, a shade side, a shadow on the ground, depth and air.
Flat, evenly coloured shapes are the look of stock clip art and of generated video; never stop there.
How to light, layer and shoot it: `cinematography.md`.

## World
- **Build in planes, far to near:** sky → far shapes (hills, a skyline) → mid world (bushes, houses,
  trees) → the ground and the actors → a dark foreground cut by the frame. `Air` between the far ones.
- **One light for the scene** (the moon, a lamp, the sun, a flame), set on `<World light>`. Every shape
  is a `Cel`, so everything is lit from the same side. The shade is the colour of the sky or the room.
- **A glow is a light that lights something.** `Glow` goes on a real source (the moon, a lamp, a screen)
  and comes with a `Pool` on the ground or the wall it reaches. No glow as decoration.
- **Colour tells the story.** Three or four colours a mood, changed when the story turns: grey rain →
  a sunny street; a dusk sky → night. One accent (the token, the product) draws the eye.
- **Detail where the eye goes.** Windows on the far buildings, a kerb and a road, stripes, a flower:
  a few specific things beat a field of repeated domes. Seed anything random with `rnd()`.
- Skies and walls get a gentle gradient; no flat full-screen single colour, no black.

## Characters
- **Start from the cast** (`kit/cast.tsx`): `Cat`, `Person` (adult or child, hair, clothes, a held
  prop), `Blob` (a mascot or a product with a face, in any colour and four shapes). They are lit,
  they turn in 3/4, blink, breathe, talk and stand on a shadow. Restyle them with `style`.
- **Your own character** is one React component built the same way: `Cel` shapes, a `Face`, a
  `ContactShadow`, props for pose, mood and facing. The same component in every shot.
- **Silhouette first.** It must read as a black shape. Round, soft forms; a big head; big eyes.
- **Eyes carry the feeling.** Change the mood on the beat, with a pose change.
- **On the ground:** a contact shadow under the feet, a cast shadow away from the light, feet that
  stay planted (`walk`).
- The token gets extra care: the one warm or bright colour in the frame, lit, never covered.

## Motion
The rules and helpers are in `motion-and-acting.md`. In short: poses on beats, eyes first, one hero
move a shot, hard cuts, a landed title stays still, and something new at least every 3 s.
Effects that sell a story: rain, wind streaks and petals, a 3 or 4 frame flash for lightning, ripples
in a puddle, sprouts popping up one by one.

## Subtitles
Patrick Hand, warm white with a soft dark halo and no box behind it, bottom centre inside the safe
area, two rows at most. Exactly the spoken words, in whole clauses. Keep faces and the token out of
the bottom fifth of the frame in shots where a line is spoken.

## The look frame: check before animating
- Would a picture-book illustrator sign this frame?
- Can you tell where the light comes from? Does the character have a lit side, a shade side and a shadow?
- Does the main character read at once, even at phone size, and fill at least 40% of the frame's
  height in the shots that matter?
- Is there depth: something near, something far, the far things paler?
- Is the token visible and lit?
- Nothing ugly: no stretched shapes, no pure black, no text off-screen, no shapes cutting through
  each other by accident, no subtitle over a face.
