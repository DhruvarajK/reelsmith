import { handheld, operate } from "./cine/camera";
import type { Build } from "./cine/film";
import { T, world } from "./world";

// Six set-ups. Arthur is at the origin, eyes at 1.33 m, facing -z; the road is at z = -3.4.
// 1 · Wide. The place is enormous, he is small, and there is a light coming.
export const wide: Build = async () => ({ ...(await world({ haze: 0.012, radius: 7, cam: [-6.4, 1.15, 5.2] })), lens: (t) => operate(t, [{ t: 0, pos: [-6.4, 1.15, 5.2], look: [2.4, 1.75, -2.6], mm: 30, focus: [0, 1.2, 0], fstop: 4 }, { t: 6, pos: [-6.1, 1.15, 4.9], ease: (u) => u }]) });
// 2 · Close, three-quarter. Hope: the headlights climb his face. (64 samples: the blurred snow is big and bright)
export const hope: Build = async () => ({ samples: 64, ...(await world({ haze: 0.02, radius: 3, cam: [1.15, 1.36, -1.75] })), lens: (t) => operate(t, [{ t: 0, pos: [1.15, 1.36, -1.75], look: [-0.1, 1.31, 0], mm: 70, focus: [0.05, 1.34, -0.14], fstop: 2.2 }]) });
// 3 · Behind him, low. The van goes through the frame without slowing.
export const pass: Build = async () => ({ ...(await world({ haze: 0.03, radius: 5, cam: [0.95, 1.05, 2.7] })), lens: (t) => handheld(operate(t, [{ t: 0, pos: [0.95, 1.05, 2.7], look: [-0.15, 1.16, -1.6], mm: 35, focus: [0, 1.2, 0], fstop: 2.8 }]), t, 1.2) });
// 4 · Close, frontal. Nothing happens for a long time. Then red.
export const red: Build = async () => ({ ...(await world({ haze: 0.018, radius: 3, cam: [-0.55, 1.16, -1.75] })), lens: (t) => operate(t, [{ t: 0, pos: [-0.55, 1.16, -1.75], look: [0.07, 1.31, 0], mm: 75, focus: [0, 1.32, -0.15], fstop: 2 }]) });
// 5 · Down the road. What he sees.
export const stopped: Build = async () => ({ ...(await world({ haze: 0.02, radius: 7, center: [-19, 0.5, -3], cam: [2.2, 1.42, 0.84] })), lens: (t) => operate(t, [{ t: T.reverse - 2, pos: [2.2, 1.42, 0.84], look: [-20, 1.15, -3.2], mm: 70, focus: [-20, 1, -3.4], fstop: 2.8 }]) });
// 6 · The opening again, changed: same place, but now the light is coming back.
export const home: Build = async () => ({ ...(await world({ haze: 0.014, radius: 11, center: [-5, 0.8, -2], cam: [4.6, 1.2, 4.2] })), lens: (t) => operate(t, [{ t: T.wave - 0.6, pos: [4.6, 1.2, 4.2], look: [-2.6, 1.55, -2.7], mm: 32, focus: [0, 1.2, 0], fstop: 4 }]) });
