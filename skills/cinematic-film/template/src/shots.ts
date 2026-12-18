import * as THREE from "three";
import { operate } from "./cine/camera";
import { person } from "./cine/cast";
import { blinkAt, block, post } from "./cine/clay";
import { Build, lamp, Stage } from "./cine/film";
import { keys, V3 } from "./cine/math";
import { MAT } from "./cine/surface";

// STARTER: one person at a table by a window, one lamp of sun, two shots of the same moment.
// She looks up from the cup to the window (-x, so `turn` is negative). The camera stays on the shadow side.
// One set() shared by every shot keeps the world, the clock and the acting in continuity.
const set = (): Omit<Stage, "lens"> => {
  const scene = new THREE.Scene();
  const wall = MAT.plaster("#8d8f80"), wood = MAT.wood("#6b4428");
  scene.add(block([8, 0.1, 6], MAT.wood("#4a3122", { size: [0.5, 0.05, 0.05] }), [0, -0.05, 0]), block([8, 3, 0.1], wall, [0, 1.5, -1.6]));
  // the window wall, with a hole for the light
  scene.add(block([0.12, 0.9, 6], wall, [-1.9, 0.45, 0]), block([0.12, 0.9, 6], wall, [-1.9, 2.55, 0]), block([0.12, 1.3, 2.4], wall, [-1.9, 1.5, -2]), block([0.12, 1.3, 2.4], wall, [-1.9, 1.5, 1.7]), block([0.06, 1.3, 0.05], MAT.paint("#d9d4c4"), [-1.9, 1.5, -0.15]));
  scene.add(block([1.5, 0.05, 0.8], wood, [0.1, 0.72, 0.55]), post(0.03, 0.7, wood, [-0.5, 0.35, 0.8]), post(0.03, 0.7, wood, [0.75, 0.35, 0.8]), post(0.035, 0.09, MAT.paint("#b9a78a"), [0.03, 0.79, 0.36], 0.042));
  const ana = person({ skin: "#8a5a3c", iris: "#2e180d", hair: { color: "#0a0605", style: "bun" }, top: { color: "#9a4b2c", kind: "jumper" }, nose: 0.35, eyeSize: 1.08, cheeks: 0.6 });
  scene.add(ana.root, lamp("#ffc58a", 900, [-5.6, 2.5, 0.75], [0, 1.12, 0.1], 24, 0.2));
  return {
    scene,
    sky: { radiance: (d: V3): V3 => (d[0] < -0.2 ? [0.5, 0.6, 0.75] : [0.05, 0.045, 0.04]), center: [0, 1, 0], radius: 4, bounce: [0.05, 0.03, 0.02] },
    haze: { density: 0.02, far: 8 },
    update: (t) => ana.act(t, {
      turn: keys(t, [[1.2, 0], [2.2, -30]]), nod: keys(t, [[0, 14], [1.1, 14], [2.1, -2]]), eyes: [keys(t, [[1, 0], [1.2, -0.7], [2.2, -0.3]]), keys(t, [[1, -0.5], [1.3, 0.1]])],
      worry: 0.2, open: 0.78 * blinkAt(t, [1.05, 4.4]), smile: keys(t, [[3.8, 0], [5, 0.55]]), brow: keys(t, [[1.1, 0], [1.6, 0.35]]), armL: [42, 5, 8], armR: [44, 4, 10],
    }),
  };
};

export const wide: Build = () => ({ ...set(), lens: (t) => operate(t, [{ t: 0, pos: [1.5, 1.25, 3.4], look: [-0.15, 1.12, 0], mm: 40, fstop: 2.8 }]) });
export const close: Build = () => ({ ...set(), lens: (t) => operate(t, [{ t: 3.5, pos: [0.3, 1.34, 1.9], look: [0.1, 1.31, 0.05], mm: 68, focus: [0, 1.35, 0.14], fstop: 2 }]) });
