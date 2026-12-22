import { handheld, operate } from "./cine/camera";
import type { Build, Stage } from "./cine/film";
import { Events, world } from "./world";

// One line per set-up: a lens looking at the one world. Priya's face is at about (0, 0.95, -0.75),
// facing up; the nightstand is at x -1; Brekko is on the floor at (1.05, 0, 1.3).
// 9:16: faces and the product sit in the upper middle (y 450-1050 of 1920), so the look point sits
// a little below the subject. `samples: 64` is on the shots with fast, heavily blurred movement.
type Shots = Record<string, Build>;
const freeze = (b: Build, at: number): Build => async () => {
  const s = (await b()) as Stage;
  return { ...s, update: (t) => s.update(Math.min(t, at)) };
};

export const shots = (E: Events, v: string): Shots => {
  const e = (k: string) => E[k] ?? 0;
  const W = (o?: Parameters<typeof world>[2]) => world(E, v, o);
  const face = { center: [0, 0.95, -0.75] as [number, number, number], radius: 1.6 };
  const S: Shots = {
    // ── hooks ──
    // A: Miso already sitting on Priya's face, arms flailing. Low, from the foot of the bed, close.
    aFace: async () => ({ samples: 64, ...(await W(face)), lens: (t) => handheld(operate(t, [{ t: 0, pos: [0.42, 1.52, 0.02], look: [0.04, 1.03, -0.62], mm: 36, focus: [0, 1.05, -0.76], fstop: 2.4 }, { t: e("freeze"), pos: [0.4, 1.48, -0.04] }]), t, 1.6) }),
    // the freeze: the world stops, the camera keeps creeping in
    aFreeze: freeze(async () => ({ samples: 64, ...(await W(face)), lens: (t) => operate(t, [{ t: e("freeze"), pos: [0.4, 1.48, -0.04], look: [0.04, 1.03, -0.62], mm: 36, focus: [0, 1.05, -0.76], fstop: 2.4 }, { t: e("mon"), pos: [0.33, 1.4, -0.2], mm: 44, ease: (u) => u }]) }), e("freeze")),
    // B: extreme close-up, Miso staring into the lens, paw on the clock at the edge
    bStare: async () => ({ ...(await W({ center: [-0.95, 0.7, -0.8], radius: 1.4 })), lens: (t) => operate(t, [{ t: 0, pos: [-0.84, 0.86, -0.08], look: [-0.95, 0.9, -0.8], mm: 42, focus: [-0.99, 0.86, -0.8], fstop: 2 }, { t: e("tip"), pos: [-0.85, 0.85, -0.18], ease: (u) => u }]) }),
    // B: snap back to Priya, bolt upright
    bBolt: async () => ({ samples: 64, ...(await W(face)), look: { exposure: 0.6 }, lens: (t) => handheld(operate(t, [{ t: e("crashB"), pos: [-0.12, 1.3, 0.6], look: [0.0, 1.46, -0.3], mm: 40, focus: [0, 1.36, -0.28], fstop: 2.8 }]), t, 2) }),
    // C: the clock huge in front, Miso crouched on the headboard behind it; focus racks to her
    cCount: async () => ({ ...(await W({ center: [0, 1.2, -1.05], radius: 1.3 })), lens: (t) => operate(t, [{ t: 0, pos: [-0.44, 1.3, -0.66], look: [-0.07, 1.215, -1.12], mm: 28, focus: [-0.2, 1.22, -1.12], fstop: 2.8 }, { t: e("sec59") - 0.1, focus: [-0.2, 1.22, -1.12] }, { t: e("sec59") + 0.25, focus: [0.14, 1.38, -1.1] }]) }),
    // C: the pounce lands
    cLand: async () => ({ samples: 64, ...(await W(face)), lens: (t) => handheld(operate(t, [{ t: e("five"), pos: [0.62, 1.3, 0.0], look: [0, 1.02, -0.8], mm: 32, focus: [0, 1.05, -0.75], fstop: 2.8 }]), t, 2) }),

    // ── body ──
    // Monday: the paw. Two-shot from above, Miso on the left of frame booping her cheek.
    mon: async () => ({ ...(await W(face)), lens: (t) => operate(t, [{ t: e("mon"), pos: [0.02, 1.78, -0.22], look: [0.2, 0.72, -0.86], mm: 36, focus: [0.12, 0.95, -0.8], fstop: 2.8 }]) }),
    // Tuesday: the cup. Miso stares at us and pushes; Priya behind, out of focus, until the crash.
    tue: async () => ({ ...(await W({ center: [-0.7, 0.7, -0.8], radius: 1.8 })), lens: (t) => operate(t, [{ t: e("tue"), pos: [-0.9, 0.9, 0.12], look: [-0.97, 0.82, -0.8], mm: 45, focus: [-1.0, 0.82, -0.84], fstop: 2 }, { t: e("crash") + 0.05, focus: [-1.0, 0.82, -0.84] }, { t: e("crash") + 0.35, focus: [0, 0.98, -0.74] }]) }),
    // the crash wakes her
    jolt: async () => ({ ...(await W(face)), lens: (t) => operate(t, [{ t: e("crash"), pos: [0.08, 1.55, -0.42], look: [0.0, 0.9, -0.86], mm: 55, focus: [0, 1.0, -0.74], fstop: 2.2 }]) }),
    // Wednesday: the full sit. High and wide enough to see the leap.
    wed: async () => ({ ...(await W({ center: [0.1, 0.8, -0.6], radius: 2 })), lens: (t) => operate(t, [{ t: e("wed"), pos: [0.65, 1.95, 0.55], look: [0.1, 0.78, -0.72], mm: 35, focus: [0.1, 0.95, -0.72], fstop: 3.2 }]) }),
    // Then Priya got Brekko: low on the floor, slow push in, it wakes up
    then: async () => ({ ...(await W({ center: [1.0, 0.3, 1.3], radius: 1.4 })), lens: (t) => operate(t, [{ t: e("then"), pos: [0.6, 0.34, 2.25], look: [0.98, 0.2, 1.38], mm: 42, focus: [1.02, 0.22, 1.42], fstop: 2.2 }, { t: e("pour"), pos: [0.7, 0.32, 2.02], ease: (u) => u }]) }),
    // the kibble pours: close on the bowl
    pour: async () => ({ ...(await W({ center: [1.0, 0.15, 1.45], radius: 1 })), lens: (t) => operate(t, [{ t: e("pour"), pos: [0.82, 0.33, 1.83], look: [0.97, 0.1, 1.45], mm: 65, focus: [0.96, 0.06, 1.46], fstop: 2.4 }]) }),
    // Miso, asleep on Priya's feet, hears it
    perk: async () => ({ ...(await W({ center: [0.1, 0.8, 0.6], radius: 1.4 })), look: { exposure: 1.1 }, lens: (t) => operate(t, [{ t: e("perk"), pos: [0.55, 1.02, 1.4], look: [0.13, 0.8, 0.66], mm: 60, focus: [0.15, 0.95, 0.72], fstop: 2.2 }]) }),
    // the dash: from floor level, wide
    zoom: async () => ({ samples: 64, ...(await W({ center: [0.6, 0.4, 1.1], radius: 2.2 })), look: { exposure: 0.5 }, lens: (t) => operate(t, [{ t: e("zoom"), pos: [-0.2, 0.4, 2.3], look: [0.55, 0.38, 1.0], mm: 32, focus: [0.55, 0.45, 1.0], fstop: 4 }]) }),
    // breakfast at five
    nom: async () => ({ ...(await W({ center: [0.9, 0.2, 1.5], radius: 1.2 })), look: { exposure: 0.4 }, lens: (t) => operate(t, [{ t: e("nom"), pos: [1.32, 0.34, 2.0], look: [0.86, 0.12, 1.5], mm: 45, focus: [0.82, 0.18, 1.62], fstop: 2.4 }]) }),
    // sunrise on Priya, the clock in front showing 7:30
    sunrise: async () => ({ ...(await W(face)), lens: (t) => operate(t, [{ t: e("sunrise"), pos: [0.12, 1.58, -0.34], look: [-0.05, 0.86, -0.86], mm: 48, focus: [0, 0.98, -0.76], fstop: 2.4 }, { t: e("hop"), pos: [0.1, 1.54, -0.4], ease: (u) => u }]) }),
    // well, mostly: Miso hops up and curls beside her
    hop: async () => ({ ...(await W({ center: [0.15, 0.8, -0.3], radius: 1.8 })), lens: (t) => operate(t, [{ t: e("hop"), pos: [0.6, 1.5, 1.0], look: [0.06, 0.78, -0.38], mm: 35, focus: [0.08, 0.88, -0.2], fstop: 2.8 }]) }),
    // the end card sits over the room in sunlight
    end: async () => ({ ...(await W({ center: [0.7, 0.4, 1.0], radius: 2.4 })), look: { exposure: 0.3 }, lens: (t) => operate(t, [{ t: e("end"), pos: [0.5, 0.62, 2.6], look: [0.92, 0.42, 1.3], mm: 34, focus: [1.02, 0.2, 1.35], fstop: 3.2 }, { t: e("end") + 6, pos: [0.56, 0.6, 2.4], ease: (u) => u }]) }),
  };
  return S;
};
