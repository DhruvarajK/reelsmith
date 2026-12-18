# Cinematography for drawn films

Our first films measured 81% perfectly even colour and played as one unbroken 61-second shot from the side. That is what
"looks AI-made" means in practice. These rules, with `src/kit/cinema.tsx`, fix it.

## Light falls ON things
One light per scene, with a direction. Define it once and put it on every drawing that belongs to the scene:
```tsx
<defs><Light id="lamp" from={[-1, -0.6]} color="#ffd9a0" shade="#2a2c5a" round={26} rim={5} depth={0.7} /></defs>
<CastShadow x={860} y={812} from={[-1, -0.6]}><Miso f={f} /></CastShadow>
<g filter="url(#lamp)"><Miso f={f} /></g>
```
- `from` is where the light is, seen from the subject. When the light moves or changes in the story, change it on the beat.
- `round` is about 1/6 of the subject's width: 25 for a character, 60 for a hill. `shade` comes from the sky or the room,
  never black. Land and props: lower `rimPower` (0.3).
- Put the filter on the whole character, once. Filters are slow: not on 200 flowers one by one, but on the group.
- A glow alone is not light. If the lamp glows and nothing near it gets brighter, it is a sticker.

## Depth: four to six planes
```tsx
<Plane {...P} depth={8}>sky, moon</Plane>
<Plane {...P} depth={3.2}>far hills</Plane>  <Air color="#7f92bd" amount={0.5} ... />
<Plane {...P} depth={1.8}>trees</Plane>      <Air color="#7f92bd" amount={0.2} ... />
<Plane {...P} depth={1}>ground and actors</Plane>
<Plane {...P} depth={0.55} aperture={9}>grass, a branch, a door frame, dark and soft</Plane>
```
`P = { cam, width, height }`. Planes slide at their own speed, so a camera move shows depth. In a close-up raise
`aperture` (8-12) and the background melts. **Every shot has something in front of the subject or behind it, out of focus.**

## Shots, not one long view
- Cut. 8-16 shots for 60 seconds, **with uneven lengths**. A cut is two `CAM` keys one frame apart.
- Jump at least two sizes: wide (zoom 1), medium (1.8), close (3), detail (5). At least three real close-ups of the
  face, one on the turn. Draw the face with enough detail to survive it.
- Change the side or the height, not only the zoom: from behind the character toward what they see, low from the
  ground, from above. Draw at least one background that is not the same straight-on view.
- Subject on a third, looking into the space. Centre is for being alone or trapped.
- At most a third of the shots move. The others hold, and the acting moves.

## Film
Wrap the picture, not the subtitles, in `<FilmFrame f={f} width height grain={0.5}>`. Never add black bars.

## When 2D is not enough
"Like a movie", "3D", "stop-motion", "realistic light": use the **cinematic-film** skill instead.
