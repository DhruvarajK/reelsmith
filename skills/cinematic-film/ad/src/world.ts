import * as THREE from "three";
import { person } from "./cine/cast";
import { block } from "./cine/clay";
import { lamp, once } from "./cine/film";
import { V3 } from "./cine/math";
import { add, Cue, gaze, gesture, perform, POSES, twos } from "./cine/perform";
import { MAT } from "./cine/surface";
import { BRAND } from "./brand";
import { shirt } from "./ad/dress";
import { hangingLamp, phone, ui } from "./ad/props";
import { at, speaking, stress, talk } from "./timeline";

// STARTER WORLD: a showroom after closing. The owner is alone at the counter when a customer writes at 11:47 PM.
// ONE world for every shot, built ONCE (`once`): the same people, props and clock, so a cut never breaks the
// acting and the second shot costs nothing to set up. Replace all of it. Keep the shape: build, then `update(t)`
// poses everything as a pure function of seconds.
export const PHONE: V3 = [0.14, 0.965, 0.4];
export const world = once(async () => {
  const scene = new THREE.Scene();
  scene.add(block([5, 0.1, 5], MAT.stone("#2b2a2c", { rough: 0.6 }), [0, -0.05, 0]), block([5, 3, 0.1], MAT.plaster("#31403f"), [0, 1.5, -1.4]));
  scene.add(block([1.9, 0.9, 0.55], MAT.wood("#5a3d28"), [0, 0.45, 0.45], 0.01), block([2, 0.04, 0.62], MAT.stone("#8c867b", { rough: 0.4 }), [0, 0.92, 0.45], 0.008));
  // the shelf behind him: three sample doors, so the place is a kitchen showroom without a sign saying so
  ["#6d7f63", "#c9b79a", "#3c4a57"].forEach((c, i) => scene.add(block([0.5, 0.9, 0.04], MAT.paint(c), [-0.62 + i * 0.62, 1.45, -1.33], 0.01)));

  const owner = person({ skin: "#a9714d", belly: 0.55, age: 0.4, hair: { color: "#17120f", style: "short" }, top: { color: "#cfd6de", kind: "jumper" }, legs: "#2b2d36" });
  shirt(owner, "#dfe5ea", 0.55);
  scene.add(owner.root);

  const hang = hangingLamp(0.9, BRAND.deep, 30); hang.root.position.set(-0.7, 2.7, 0.7);
  const glow = lamp("#bfe3ff", 0, [PHONE[0], PHONE[1] + 0.02, PHONE[2]], [0, 1.3, 0.1], 70, 0.12); // the screen as a light on his face
  scene.add(hang.root, lamp("#ffd2a0", 16, [-0.7, 1.74, 0.7], [0, 1.1, 0.25], 64, 0.14), lamp("#6fa0b8", 14, [1.8, 2.2, -0.6], [0, 1.2, 0], 50, 0.4), glow, glow.target);

  const ph = await phone([
    (g) => { ui.chat(g, "Ravi", "online"); ui.bubble(g, "How much for a 10 by 8 kitchen?", 450, { time: "11:47 PM" }); },
    (g) => { ui.chat(g, "Ravi", "online"); const y = ui.bubble(g, "How much for a 10 by 8 kitchen?", 450, { time: "11:47 PM" }); ui.bubble(g, "It starts at ₹1.85 lakh. New flat or a renovation?", y, { mine: true, by: BRAND.name, time: "11:47 PM", ticks: true }); },
  ], 1.5);
  ph.root.position.set(...PHONE); ph.root.rotation.set((72 * Math.PI) / 180, Math.PI, 0); scene.add(ph.root); // lying on the counter, top away from him

  // THE ACTING. What he thinks and when; perform() adds the order (eyes, lids, head, body), the blinks and the settle.
  // a face looking down hides from the camera: the eyes do most of it (head share 0.3), the head only tips
  const head: V3 = [0, owner.eyeAt, 0], down = gaze(head, PHONE, 0, 0.3), lens = gaze(head, [0.2, 1.3, 3]);
  const cues: Cue[] = [
    [0, ["angry", { ...down, worry: -0.3, lean: 4 }]], // frame 0: already annoyed at the screen
    [at("ask") + 0.7, ["doubt", { ...lens, brow: 0.5 }], { take: 0.6 }], // up at us: "who does that?"
    [at("buzz"), ["shock", { ...down, mouth: 0.15 }], { take: 1, dur: 0.5, blink: false }], // the phone answers by itself
    [at("read") + 0.5, { ...POSES.hope, ...down, slump: 0, mouth: 0 }, { dur: 1.6 }],
    [at("done") - 0.35, ["happy", { ...lens, smile: 0.85, open: 0.8, brow: 0.45 }], { take: 0.4 }], // the look comes BEFORE the cut to it
    [at("done.e") + 0.3, ["proud", { ...lens, smile: 0.6, slump: 0.3, lean: -3 }], { dur: 2 }], // the shoulders come down
  ];
  return {
    scene, owner, // what a shot may want to hide or follow
    sky: { radiance: (): V3 => [0.02, 0.028, 0.035], center: [0, 1.1, 0.2] as V3, radius: 2.4, bounce: [0.03, 0.02, 0.015] as V3 },
    haze: { density: 0.015, far: 6 },
    update: (t: number) => {
      owner.root.visible = true;
      const a = twos(t); // the puppet moves on twos, the camera does not: the stop-motion look
      owner.act(a, add(perform(a, cues, POSES, 3), gesture(a, speaking(a, "owner"), 3, 1, stress(a, "owner")), { mouth: talk(a, "owner"), armL: [38, 6, 30], armR: [36, 4, 34] }));
      const on = t < at("buzz") ? 0.55 : 0.55 + 0.4 * Math.exp(-(t - at("buzz")) * 3);
      ph.show(t >= at("buzz") ? 1 : 0); ph.power(on); glow.intensity = 5 * on;
    },
  };
});
