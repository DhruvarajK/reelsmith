import { handheld, operate } from "./cine/camera";
import type { Build, Stage } from "./cine/film";
import type { V3 } from "./cine/math";
import { EASE } from "./cine/perform";
import { at } from "./timeline";
import { PHONE, world } from "./world";

type W = Awaited<ReturnType<typeof world>>;
// A shot = the SAME world through a lens. `around` / `radius`: the ball of space the shot looks at, where the soft
// shadows are computed (0.9 for a face, 2.4 for the room). `more`: what a crew would cheat for this one setup.
const shot = (around: V3, radius: number, lens: Stage["lens"], more: (w: W) => Partial<Stage> = () => ({})): Build => async () => {
  const w = await world();
  return { ...w, sky: { ...w.sky, center: around, radius }, lens, ...more(w) };
};
const FACE: V3 = [0, 1.3, 0.1];

// Times inside a shot are film seconds, so use at(). Ask of each one: what does it show that the last did not?
export const shots: Record<string, Build> = {
  // frame 0: big, close, already in trouble. The phone lights him from below. Eyes on the upper third.
  face: shot(FACE, 0.9, (t) => handheld(operate(t, [{ t: 0, pos: [0.26, 1.14, 1.72], look: [0, 1.22, 0.05], mm: 70, focus: [0, 1.34, 0.13], fstop: 2 }, { t: at("wide"), pos: [0.24, 1.15, 1.6], ease: EASE.even }]), t, 1.2, 2)),
  // the place and how alone he is. Locked off: the stillness is the point.
  wide: shot([0, 1.1, 0.2], 2.4, (t) => operate(t, [{ t: 0, pos: [-1.2, 1.5, 3.0], look: [0, 1.0, 0.2], mm: 35, focus: [0, 1.3, 0.1], fstop: 2.8 }])),
  // the product moment: the screen, readable, long enough to read twice. Shot without him and a stop darker, as a crew would.
  phone: shot(PHONE, 0.5, (t) => operate(t, [{ t: at("read"), pos: [0.14, 1.34, 0.19], look: [0.14, 0.965, 0.41], mm: 50, fstop: 5.6 }, { t: at("relief"), pos: [0.14, 1.28, 0.2], ease: EASE.arrive }]),
    (w) => ({ look: { exposure: -0.9 }, update: (t) => { w.update(t); w.owner.root.visible = false; } })),
  // the feeling the product buys: he looks at us. The other side of his face from shot one, and a slow push.
  relief: shot(FACE, 0.9, (t) => operate(t, [{ t: at("relief"), pos: [-0.35, 1.3, 2.05], look: [0, 1.24, 0.05], mm: 80, focus: [0, 1.34, 0.13], fstop: 2 }, { t: at("card"), pos: [-0.32, 1.3, 1.85], ease: EASE.arrive }])),
};
