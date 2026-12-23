# Cinematography for drawn films

Flat, evenly coloured shapes seen from one side for a whole minute is what "looks generated" means in
practice. Light, depth and shots fix it. The parts are in `src/kit/cinema.tsx` and `src/kit/camera.ts`.

## Light falls ON things
One light per scene, set once. Everything drawn with `Cel` then has a lit side, a shade side and a rim.
```tsx
<World cam={S.cam(f)} light={{ from: [0.7, -0.7], color: "#fff1cf", ambient: "#262b74", depth: 0.5 }}>
  <Cel d={ell(0, -60, 50, 40)} fill="#f39a45" offset={14}>  a belly patch, stripes, a logo  </Cel>
```
- `from` is where the light is, seen from the subject: `[-1, -0.6]` is left and above. When the light
  changes in the story (the sun comes out, a lamp goes on), change it on the beat.
- `ambient` is the colour of the shade: the sky or the room, never black. `depth` is how dark the
  shade is. This is the key to fill ratio: 0.35 bright comedy, 0.5 drama, 0.7 night.
- `Cel` takes one closed outline as a path string. Build it with `ell`, `rrect`, `capsule` (a limb),
  `ribbon` (a tail, a scarf) or write your own `d`. `offset` is how far the shade reaches in, about a
  fifth of the shape's width: 6 a limb, 15 a head, 30 to 60 a hill. Children are drawn inside the shape
  and under the shade, so a patch or a logo is lit with it.
- Rotate or mirror a group with `<Tilt deg x y flip>`, not a bare transform: `Tilt` keeps the light
  where it is in the world.
- **Ground everyone.** `ContactShadow` under anything that stands (it shrinks with `lift` in a jump),
  `CastShadow` for the long shadow thrown away from the light. A character with no shadow floats.
- **A light source lights something.** A lamp, a window, a screen or the moon gets a `Pool` on the floor
  or wall next to it, and may get a `Glow`. A glow that lights nothing is decoration: leave it out.
- `Light` (the SVG filter) gives soft rounded shading but renders slower than `Cel`, and slower still
  as the lit shape fills more of the frame. Use it for at most ONE held hero shot a film. Same for a
  `Plane` with `aperture`.

## Depth: four to six planes
```tsx
<Plane depth={8}>sky, moon</Plane>
<Plane depth={3}>far hills</Plane>   <Air color="#b79ac8" amount={0.4} />
<Plane depth={1.7}>trees</Plane>     <Air color="#b79ac8" amount={0.14} />
<Plane depth={1}>ground and actors</Plane>
<Plane depth={0.6}>grass, a branch, a door frame: dark, big, cut by the frame</Plane>
```
Inside `<World>` a plane needs only its depth. Far planes slide and grow less than near ones, so every
camera move shows the depth. The world is drawn in the film's own pixels (1920 × 1080, or 1080 × 1920
for 9:16), so vertical films get the same depth.

Depth without blur, which is how it stays fast:
- **Overlap:** every shot has something in front of the subject or behind it, cut off by the frame.
- **Size:** the foreground plane is big and dark; the far plane is small and pale.
- **Value:** `Air` after each far plane pulls it toward the sky colour. Near is dark or saturated, far is pale.
- The subject has the strongest contrast and the one warm or bright colour in the frame.

## Shots, not one long view
```ts
const S = shots([
  { at: 0, frame: [1250, 470, 1.55], move: push(1.05) },   // frame 0: the peak
  { at: "miss", frame: "face", fill: 0.4 },                 // a close-up, framed from the cast
  { at: "rain", frame: [960, 560, 1], move: pan(-50) },
], { at: t.at, frames: { face: catBox({ x, y, scale, pose }).face }, width, height, end: t.durationFrames });
```
`S.cam(f)` goes to `<World cam>`. Shots cut hard. Times out of order or an unknown name stop the build.
- **Cut.** 8 to 16 shots a minute with **uneven lengths**; a shot averages 2.5 to 4 s. The hard cut on a
  word or an action is the default. One other kind of join in a film at most (a match cut: the subject
  keeps its place on screen).
- **Jump at least two sizes** between shots of the same subject: wide (zoom 1), medium (1.6), close
  (`frame: "face"`), detail. A small change of size reads as a mistake. At least three real close-ups a
  minute, one on the turn.
- **Stay on one side.** If she looks right at the moon in one shot, she looks right in the next.
- **At most one move a shot, and at most a third of the shots move.** `push(1.05)` and `pan(dx)` drift
  one way for the whole shot and never come back. `to(frame, 24)` travels to another framing. The other
  shots hold still and the acting moves. A slow push on every shot is a tell: use it where the feeling grows.
- **Subject on a third, looking into the space.** The centre is for being alone or trapped.
- **Why cut:** a new feeling, a new piece of story, the rhythm. Cut on the action, 3 to 5 frames into
  the move. Hold 3 or 4 frames on the eyes before cutting to what they see.

## Film
Wrap the picture, not the text, in `<FilmFrame f={f} grain={0.4}>`: grain that changes every second
frame and leaves the brightness alone, a soft fall-off at the edges. Never add black bars.

## When 2D is not enough
"Like a movie", "3D", "stop-motion", "realistic light": use the **cinematic-film** skill instead.
