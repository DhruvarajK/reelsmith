# The engine on one page

Units: metres, seconds, degrees. y is up; `person()` faces +z with feet at y = 0 and is about 1.5 m tall.
Everything must be a pure function of `t`: the camera samples time *between* frames (that is the motion blur).

## A shot
```ts
const set = once(world);                       // the world is built ONCE; every shot films the same one
export const close: Build = async () => ({
  ...(await set()),
  lens: (t) => operate(t, [{ t: 0, pos: [1.1, 1.36, -1.7], look: [0, 1.3, 0], mm: 75, focus: [0, 1.34, .14], fstop: 2.2 }]),
});
```
`operate(t, keys)`: add a second key `{ t, pos, ... }` to move; each key states only what changes.
`handheld(lens, t, amount)`. A key may carry `ease`: `EASE.arrive` (a push-in coming to rest), `EASE.move` (A to B), `EASE.snap` (a whip), `EASE.even` (a drift that must not stop at the cut). Beside `lens` a shot may set `samples: 64` (default 24): only for big bright blur or fast action. `focus` is a point or a distance; a second key with another focus is a rack focus.
In `story.ts`: `CUTS = [{ name, seconds, shot, start, over }]`, `FRAME` (scope, flat, 16:9, 4:5, 9:16), `LOOK`
(natural, winter, amber, silver, sixteen, mono; override any value, e.g. `{ ...LOOKS.winter, exposure: 0.5 }`).

## A world returns
`scene` · `update(t)` poses everything · `sky: { radiance: ([x,y,z]) => [r,g,b], center, radius, bounce }` ·
`haze: { density, far, forward }`.
- `radiance` is the light per direction: overcast noon about 1, dusk 0.05-0.15, dark room 0.02-0.05.
- `center` / `radius`: the ball of space where soft contact shadows are computed. **Put it round what the shot
  looks at** (2.5-3 for a face, 7-11 for a wide), or things seem to float.

## Light
`lamp(color, watts, at, to, angle, size, reach)` spot with soft shadow: lantern 2-10, window sun 500-1500,
headlight 1500. `sun(color, strength, from, size, center, radius)`. `sized(light, metres)` makes any three.js light
soft. To move a light in `update`, set `light.userData.at = new THREE.Vector3(...)`, **not** `light.position`.
A light needs something visible as its source: `MAT.light(color, power)` on a small shape.

## People
`person({ height, head, belly, age, skin, nose, ears, cheeks, chin, eyeSize, iris, brow, hair: { color, style:
short|bob|bun|curly|bald }, moustache, beard, top: { color, second, kind: coat|jumper }, legs, shoes, hat: { color,
style: cap|beanie }, scarf, gloves, settle: { color, amount } })` returns `{ root, rig, act, stride }`.
`settle` is snow or dust on upward faces. The mouth is real: `mouth` above 0 shows teeth and tongue, `smile` bends the lips.
Skin scatters light (soft red shadow edges, a slight warmth through the ears when lit from behind).
`act(t, { turn, nod, tilt, eyes: [x, y], open, squint, brow, worry, smile, mouth, lean, twist, slump, armL, armR:
[forward, out, elbow], walk, wind }, seed)`. Breathing, tiny eye jumps and cloth are automatic.
Walking: `walk` = steps so far, and move `root` by `stride` per step. Hold a prop: read
`rig.bones.handR.getWorldPosition(v)` after `act` and `root.updateMatrixWorld(true)`, or `rig.hang("handR", mesh, at)`.
Design for silhouette first: exaggerate two features, leave the rest plain. Never two people with the same numbers.

## Acting on a clock (`cine/perform.ts`)
You write what the character thinks and when. `perform` adds what an animator adds by hand: eyes first, lids a
frame later, head after 3 frames, body after 5, arms last; a blink where the thought changes; a small move the
other way before a big one (`take`); head and body overshoot a little and settle, eyes never do.
```ts
const head: V3 = [0, ana.eyeAt, 0], cup = gaze(head, [0, .8, .5]), door = gaze(head, [-2, 1.5, 1.6]);
const cues: Cue[] = [
  [0, ["think", cup]],                                   // a named face from POSES + changes
  [1.1, ["shock", door], { take: 1, blink: false }],     // a real reaction: 3 frames of anticipation, no blink
  [3.8, { smile: .5 }, { dur: 2 }],                      // only what changes; twice as slow
];
update: (t) => { const a = twos(t); ana.act(a, add(perform(a, cues, POSES), gesture(a, speaking), { mouth, armR })); }
```
- `POSES`: rest listen think hope happy proud worried sad tired shock fear angry doubt smug wince. Use half of one: `["sad", { slump: .2 }]`.
- `gaze(head, target, facing, headShare)` = the `turn / nod / eyes` that look at a point. Share 0.6 normally; 0.3 when the face must stay visible to the camera.
- `gesture(t, speaking, seed, energy, stress)`: the small nods and brow lifts of someone talking (or, at 0.25,
  listening). With a recorded voice pass `stress(t, who)` from `timeline.ts`: the nods land on the loud syllables.
- `add(...poses)` sums layers. `twos(t)` holds each pose for 2 frames: act the puppet on it, never the camera. That is the stop-motion look.
- `spring(t, response, bounce)` and `EASE.arrive / leave / move / snap / even` for props and cameras.
- Old way still works: `keys(t, [[sec, value], ...])` per number and `blinkAt`. Use it for arms that must hit marks (`reach` in an ad).

## Looking before rendering
- `npm run sheet -- --auto` one frame per shot on one sheet. `npm run sheet -- close+0.5 2.5s 96` any times:
  a frame number, seconds (`2.5s`), or a cut's name from `story.ts` with `+s/-s`. `--pairs` adds the frame 0.2 s
  before and after each (to judge a cut or a move). `--full` keeps full-size PNGs. One bundle and one browser
  for the whole sheet; unchanged sources skip the bundle.
- Stills and drafts take `samples` (exposures per frame: the real cost, 6 is about 3x faster than 24) and `res`
  (`0.5` = a quarter of the pixels; a small extra saving). Defaults: sheet 12 / 0.5, `npm run draft` 6 / 0.5.
  Judge framing, acting and timing there; judge focus, grain and skin only at full size
  (`--full --samples 24` on two or three frames).
- What costs time: building the world (seconds per person, so `once`), the first frame of every shot (shaders),
  then every lamp's shadow on every exposure. Fewer shadow-casting lamps and fewer separate objects render faster
  than fewer pixels.
- More than one film rendering on the machine: put `python3 <skill>/scripts/gpu.py` in front of the render.

## Other creatures and soft shapes
```ts
const rig = new Rig({ body: { at: [0,.3,0] }, head: { at: [0,.5,.2], parent: "body" } });
rig.sculpt([{ bone: "body", at: [0,.3,0], r: [.15,.14,.25] }, { bone: "head", at: [0,.52,.25], r: .11, color: "#a65" },
  { bone: "body", at: [.08,.2,.15], to: [.08,.02,.15], r: .04, r1: .03 }], MAT.felt("#b87"), .012);
```
Lumps melt together (`blend` metres), `to` makes a limb, `cut: true` presses in (with a `color`, the hollow is that color), `grip` limits how far a bone drags the skin around it. One `sculpt` per material. Add
`eye(r, iris, lidMaterial)` with `rig.hang`. `rig.pose(bone, x, y, z)`. `lumpMesh` is the same without bones.

## Things
`block(size, mat, at)` (bevelled) · `post(r, h, mat, at, topR)` · `ball` · `turned([[r, y], ...], mat)` lathe ·
`cable(points, r, mat)` · `ground(size, mat, (x, z) => height)` · `crowd(geometry, mat, n, place)` ·
`falling(n, mat, { center, size }, { size, speed, wind })` then `.fall(t, cameraPos)` in update.
Materials: `MAT.skin clay wool felt wood paint metal rust stone plaster paper snow glass light` `(color, { second, mottle,
rough, bump, size, settle })`.
Motion: `spring(t, response, bounce)` · `EASE.*` · `keys(t, [[sec, value], ...])` · `drift` / `gust` living noise · `settle(t, hz, damping)` · `ring` · `dropTo`.
Fonts: `npm i @fontsource/<name>`, import its css, `face("Name", 400)`.

## Props with Sculta (optional)
A tiny modelling language; about 12 lines make a van (`examples/last-post/van.sculta`). It is GPL-3.0 software used as a
separate tool; the models you make with it are yours. Ask before the first use, since it downloads an npm package.
```bash
npx -y sculta-3d@0.4.7 spec                       # the language, 500 words
npx -y sculta-3d@0.4.7 eval --strict --scene --out public/models/van.glb --render out/van.png models/van.sculta
```
Give every part a `mat("name", ...)`, then `await prop("van.glb", { name: MAT.paint("#274a3f") })` swaps in real
materials. It is z-up and nose to +x there; +x stays +x here. Use it for hard things: vehicles, furniture, machines, buildings.

## When it goes wrong
| You see | Do this |
|---|---|
| Too dark or bright | `exposure` in `LOOK` (stops), not the lamps one by one |
| Out-of-focus lights or snow turn into dots, or fast limbs show steps | `samples: 64` in that shot's object (default 24; time grows with it) |
| Something floats | move the sky `center` to it, or it really is above the ground |
| Flakes or dust look like dirt | pass the camera position to `.fall(t, pos)`; smaller `size` |
| A coloured light goes pink or white | less power; let it fall on darker things |
| Render crashes or stalls | `Config.setConcurrency(1)`; on Linux without a GPU use `swangle` |
| Face reads wrong | lids and brows first (see directing.md → Act) |
| Acting looks floaty or robotic | it is on `keys`: move it to `perform` cues, and act on `twos(t)` |
| The sheet shows an old picture | `npm run sheet -- --fresh ...` |
| A sound is early or late after a recut | give its `at` a cut name (`"close+0.2"`), run `npm run sheet -- --marks`, mix again |
