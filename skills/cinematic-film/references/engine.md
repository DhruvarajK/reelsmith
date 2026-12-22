# The engine on one page

Units: metres, seconds, degrees. y is up; `person()` faces +z with feet at y = 0 and is about 1.5 m tall.
Everything must be a pure function of `t`: the camera samples time *between* frames (that is the motion blur).

## A shot
```ts
export const close: Build = async () => ({
  ...(await world({ radius: 3 })),
  lens: (t) => operate(t, [{ t: 0, pos: [1.1, 1.36, -1.7], look: [0, 1.3, 0], mm: 75, focus: [0, 1.34, .14], fstop: 2.2 }]),
});
```
`operate(t, keys)`: add a second key `{ t, pos, ... }` to move; each key states only what changes.
`handheld(lens, t, amount)`. Beside `lens` a shot may set `samples: 64` (default 24): only for big bright blur or fast action. `focus` is a point or a distance; a second key with another focus is a rack focus.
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
Motion: `keys(t, [[sec, value], ...])` · `drift` / `gust` living noise · `settle(t, hz, damping)` · `ring` · `dropTo`.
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
