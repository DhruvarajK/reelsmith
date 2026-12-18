import * as THREE from "three";
import { person, Pose } from "./cine/cast";
import { ball, blinkAt, block, cable, crowd, falling, ground, post, prop } from "./cine/clay";
import { lamp, sized, Stage } from "./cine/film";
import { hash, keys, lerp, ramp, ring, settle, smooth, V3 } from "./cine/math";
import { MAT } from "./cine/surface";

// LAST POST. One road, one evening, one clock. Every shot is the same 30 seconds of the same world
// seen from a different place, so light, snow and acting stay in continuity across the cuts.
//
// The road runs along x. Arthur stands by his mailbox on the near verge, facing the road (-z).
// The van comes from +x with its headlights on him, passes, stops at -x, and reverses.
export const T = { glow: 1.5, lookUp: 4.2, pass: 9.6, gone: 11.2, sink: 12.6, brake: 16.4, turn: 17.4, reverse: 19.4, wave: 22.4 };

const SNOW = { color: "#e6ecf6", amount: 0.34 };
const roll = (x: number, z: number) => Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17) * 0.5 + Math.sin(x * 0.07 - z * 0.05) * 1.1;
const land = (x: number, z: number) => {
  const d = Math.abs(z + 3.4); // metres from the middle of the road
  const bank = smooth(ramp(d, 1.7, 2.7)) * 0.2 - 0.2 + smooth(ramp(d, 6, 30)) * (1.1 + roll(x, z));
  const ruts = d < 1.7 ? -0.035 * (Math.exp(-(((d - 0.8) / 0.17) ** 2)) + 0.3) : 0;
  return bank + ruts + (hash(Math.round(x * 2), Math.round(z * 2)) - 0.5) * 0.012;
};

// where the van's middle is at time t
export const vanX = (t: number) =>
  t < T.pass + 2 ? 4 - (t - T.pass) * 11.5 : t < T.reverse ? lerp(-19, -24.5, 1 - (1 - ramp(t, T.pass + 2, T.brake + 0.9)) ** 2) : lerp(-24.5, -4.6, smooth(ramp(t, T.reverse, T.reverse + 7)));

export const arthur = (t: number): Pose => {
  const near = ramp(t, T.lookUp, T.pass), past = ramp(t, T.pass, T.pass + 0.5) * (1 - ramp(t, T.pass + 1, T.pass + 2.6));
  return {
    turn: keys(t, [[T.glow + 0.6, 0], [T.lookUp, -52], [T.pass - 0.3, -40], [T.pass + 0.5, 42], [T.gone + 0.8, 44], [T.sink + 1.4, 8], [T.turn, 8], [T.turn + 1.1, 46]]),
    nod: keys(t, [[0, 9], [T.glow + 0.7, 9], [T.lookUp, -5], [T.gone, -3], [T.sink + 1.6, 2], [T.turn, 2], [T.turn + 0.9, -4]]),
    tilt: keys(t, [[T.sink, 0], [T.sink + 1.5, 4], [T.turn, 4], [T.turn + 1, 0]]),
    eyes: [keys(t, [[T.glow, 0], [T.glow + 0.15, -0.7], [T.lookUp, -0.3], [T.pass, 0], [T.gone + 1, 0.4], [T.sink + 0.6, 0], [T.brake + 0.5, 0], [T.brake + 0.65, 0.9], [T.turn + 1, 0.35]]), keys(t, [[0, -0.5], [T.glow, -0.3], [T.lookUp, 0.1], [T.sink, 0], [T.sink + 1, -0.75], [T.brake + 0.5, -0.75], [T.brake + 0.65, 0.05]])],
    open: keys(t, [[0, 0.58], [T.lookUp, 0.7], [T.sink, 0.68], [T.sink + 1.2, 0.56], [T.brake + 0.5, 0.56], [T.brake + 0.75, 1]]) * blinkAt(t, [0.9, 3.1, 6.7, 12.4, 14.9, T.turn + 1.0, 22]),
    brow: keys(t, [[T.lookUp - 0.5, 0], [T.lookUp + 0.4, 0.7], [T.gone, 0.5], [T.sink + 1, -0.1], [T.brake + 0.5, -0.1], [T.brake + 0.8, 0.95]]),
    worry: keys(t, [[T.gone, 0.25], [T.sink + 1, 0.95], [T.brake + 0.6, 0.95], [T.turn + 1, 0.45]]),
    smile: keys(t, [[T.lookUp, -0.1], [T.lookUp + 1.5, 0.35], [T.gone, 0.2], [T.sink + 0.8, -0.5], [T.turn + 0.8, -0.3], [T.turn + 2.4, 0.7]]),
    slump: keys(t, [[T.lookUp - 1, 0.35], [T.lookUp + 0.5, 0], [T.sink, 0], [T.sink + 1.6, 0.7], [T.turn, 0.7], [T.turn + 1.3, 0.05]]),
    lean: keys(t, [[T.lookUp, 0], [T.lookUp + 2, 4], [T.pass, 4], [T.pass + 0.3, -5], [T.pass + 1.6, 1]]),
    twist: keys(t, [[T.lookUp, 0], [T.lookUp + 1, -12], [T.pass, -10], [T.pass + 0.8, 14], [T.sink + 1, 4], [T.turn + 0.3, 4], [T.turn + 1.6, 26]]),
    armL: [keys(t, [[T.wave, 6], [T.wave + 0.8, 128]]), keys(t, [[T.wave, 8], [T.wave + 0.8, 26]]), keys(t, [[T.wave, 24], [T.wave + 0.8, 34]])],
    armR: [34 + near * 6 - 12 * keys(t, [[T.sink, 0], [T.sink + 1.5, 1], [T.turn, 1], [T.turn + 1, 0]]), 14, 58],
    wind: Math.min(1, 0.14 + 0.9 * past),
  };
};

export const world = async (o: { haze?: number; center?: V3; radius?: number; cam?: V3 } = {}): Promise<Omit<Stage, "lens">> => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#5c6f94", 0.0085);
  scene.add(ground(420, MAT.snow(), land, [0, 0, 0], 300));

  // Arthur
  const a = person({ height: 1.5, belly: 0.75, skin: "#d09a7c", nose: 0.95, ears: 0.9, cheeks: 0.8, age: 0.85, iris: "#5f7f8c", brow: "#d9d6cf", moustache: "#dedad2", hair: { color: "#cfcbc3", style: "bald" },
    top: { color: "#4b4234", second: "#2c2720" }, legs: "#2a2c33", shoes: "#2a1a12", hat: { color: "#5a4a38", style: "cap" }, scarf: "#8c2f22", gloves: "#3a3f3a", settle: SNOW });
  a.root.position.set(0, land(0, 0), 0);
  a.root.rotation.y = Math.PI; // faces the road
  scene.add(a.root);

  // his lantern, hanging from the right hand
  const L = new THREE.Group(), brass = MAT.metal("#8a6a3a", { rough: 0.5, mottle: 0.6 });
  L.add(post(0.045, 0.02, brass, [0, -0.2, 0], 0.05), post(0.05, 0.03, brass, [0, -0.085, 0], 0.02), ball(0.02, MAT.light("#ffb35a", 22), [0, -0.15, 0]), cable([[-0.045, -0.09, 0], [-0.04, -0.02, 0], [0, 0, 0], [0.04, -0.02, 0], [0.045, -0.09, 0]], 0.003, brass, 24));
  for (let i = 0; i < 4; i++) L.add(post(0.003, 0.1, brass, [Math.cos(i * 1.571 + 0.78) * 0.043, -0.145, Math.sin(i * 1.571 + 0.78) * 0.043]));
  const flame = sized(new THREE.PointLight("#ff9c45", 1.5, 0, 2), 0.02);
  flame.castShadow = true;
  flame.shadow.mapSize.set(512, 512);
  flame.shadow.bias = -0.002;
  flame.shadow.camera.near = 0.06;
  scene.add(L, flame);

  // the mailbox
  const M = new THREE.Group(), wood = MAT.wood("#5b4a3a", { settle: SNOW }), tin = MAT.rust("#51636a", { settle: { ...SNOW, amount: 0.55 }, mottle: 0.45 });
    const shape = new THREE.Shape();
  shape.moveTo(-0.1, 0); shape.lineTo(0.1, 0); shape.lineTo(0.1, 0.12); shape.absarc(0, 0.12, 0.1, 0, Math.PI, false); shape.lineTo(-0.1, 0);
  const hood = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 24 }), tin);
  hood.castShadow = hood.receiveShadow = true;
  hood.position.set(0, 0.98, -0.21);
  const flag = new THREE.Group(), red = MAT.paint("#a8271b", { settle: { ...SNOW, amount: 0.3 }, mottle: 0.4 });
  flag.add(block([0.012, 0.2, 0.02], red, [0, 0.1, 0], 0.003), block([0.012, 0.06, 0.09], red, [0, 0.18, -0.045], 0.004));
  flag.position.set(0.118, 1.07, 0.08);
  M.add(post(0.045, 1.1, wood, [0, 0.45, 0], 0.04), block([0.18, 0.03, 0.4], wood, [0, 0.965, 0]), hood, flag);
  M.position.set(0.62, land(0.62, -0.25), -0.25);
  M.rotation.set(0.02, 0.06, -0.035);
  scene.add(M);

  // telegraph poles down the road, with sagging wire
  const pole = MAT.wood("#3b3029", { settle: SNOW });
  const px = [-64, -46, -28, -10, 8, 26, 44, 62];
  for (const x of px) {
    const y = land(x, -7.4), lean = (hash(x, 3) - 0.5) * 0.06, g = new THREE.Group();
    g.add(post(0.11, 6.4, pole, [0, 3.2, 0], 0.08), block([0.09, 0.1, 1.5], pole, [0, 5.9, 0]), ...[-0.62, -0.2, 0.62].map((z) => post(0.025, 0.12, MAT.paint("#6d7f7c"), [0, 6.0, z])));
    g.position.set(x, y, -7.4); g.rotation.z = lean; scene.add(g);
  }
  for (let i = 0; i < px.length - 1; i++) for (const z of [-0.62, -0.2, 0.62]) {
    const A = px[i], B = px[i + 1], ya = land(A, -7.4) + 6.05, yb = land(B, -7.4) + 6.05;
    scene.add(cable([0, 0.25, 0.5, 0.75, 1].map((u): V3 => [lerp(A, B, u), lerp(ya, yb, u) - 0.75 * 4 * u * (1 - u), -7.4 + z]), 0.009, MAT.felt("#15171c"), 40));
  }
  // fence, grass through the snow, a dark wood on the far side
  const fx = Array.from({ length: 26 }, (_, i) => -31 + i * 2.4);
  for (const x of fx) { const p = post(0.045, 1.0, pole, [x, land(x, 2.6) + 0.35, 2.6]); p.rotation.set((hash(x, 1) - 0.5) * 0.2, 0, (hash(x, 2) - 0.5) * 0.2); scene.add(p); }
  scene.add(crowd(new THREE.ConeGeometry(0.004, 0.32, 4), MAT.felt("#8a7350"), 900, (i, q) => { const c = Math.floor(i / 9), x = (hash(c, 11) - 0.5) * 34, z = hash(c, 12) < 0.5 ? -0.55 + hash(c, 13) * 2.6 : -6.6 - hash(c, 13) * 5; const X = x + (hash(i, 14) - 0.5) * 0.22, Z = z + (hash(i, 15) - 0.5) * 0.22; q.position.set(X, land(X, Z) + 0.08, Z); q.rotation.set((hash(i, 16) - 0.5) * 0.9, 0, (hash(i, 17) - 0.5) * 0.9); q.scale.setScalar(0.5 + hash(i, 18) * 0.7); }));
  const bough = new THREE.ConeGeometry(1, 1, 9, 3, true), dark = MAT.felt("#17211f", { settle: { color: "#93a5c2", amount: 0.34 }, size: 0.3, bump: 0.02, mottle: 0.5 });
  const trees = Array.from({ length: 210 }, (_, i) => ({ x: (hash(i, 21) - 0.5) * 230, z: -24 - hash(i, 22) ** 0.7 * 55, h: 5 + hash(i, 23) * 8 }));
  scene.add(crowd(bough, dark, trees.length * 5, (i, q) => { const k = trees[Math.floor(i / 5)], u = (i % 5) / 5; q.position.set(k.x, land(k.x, k.z) + k.h * (0.2 + u * 0.72), k.z); q.rotation.y = i; q.scale.set(k.h * 0.21 * (1.05 - u), k.h * 0.36 * (1 - u * 0.4), k.h * 0.21 * (1.05 - u)); }));

  // the van (made with Sculta, models/van.sculta)
  const tailGlow = MAT.light("#ff0a02", 4), head = MAT.light("#ffe2b0", 60);
  const van = new THREE.Group(), body = await prop("van.glb", { paint: MAT.paint("#274a3f", { settle: { ...SNOW, amount: 0.2 }, mottle: 0.35, size: 0.4 }), cream: MAT.paint("#b9ac8a", { settle: { ...SNOW, amount: 0.8 } }), glass: MAT.glass(), chrome: MAT.metal("#9a9a98", { rough: 0.3 }), rubber: MAT.felt("#0d0d0e"), headlight: head, taillight: tailGlow });
  van.add(body);
  van.rotation.y = Math.PI; // nose toward -x
  scene.add(van);
  const beams = [-0.6, 0.6].map((s) => lamp("#ffdca6", 1500, [0, 0.8, -3.4 + s], [-20, 0.3, -3.4 + s], 24, 0.1, 90));
  const stop = [-0.68, 0.68].map((s) => lamp("#ff1404", 0, [0, 0.85, -3.4 + s], [20, 0.4, -3.4 + s], 70, 0.07, 40));
  beams.forEach((b) => { b.penumbra = 1; });
  scene.add(...beams, ...stop);

  const flakes = falling(2600, MAT.snow("#f4f7ff", { bump: 0, mottle: 0, glow: "#7f92b8", glowPower: 0.12 }), { center: [0, 2.2, -1], size: [14, 5.5, 13] }, { size: 0.0075, speed: 0.75, wind: [-0.55, 0, 0.15] });
  const far = falling(2200, MAT.snow("#f4f7ff", { bump: 0, mottle: 0, glow: "#7f92b8", glowPower: 0.12 }), { center: [-8, 4, -9], size: [60, 10, 30] }, { size: 0.016, speed: 0.8, wind: [-0.7, 0, 0.1] });
  scene.add(flakes, far);

  const grip = new THREE.Vector3();
  return {
    scene,
    sky: {
      // dusk just gone: a last band of warmth low on the left, blue overhead
      radiance: ([x, y, z]) => {
        const h = Math.max(0, y), band = Math.exp(-h * 5.5), west = Math.max(0, -x * 0.85 - z * 0.5) ** 2, cl = 0.5 + 0.5 * Math.sin(x * 5 + y * 17 + Math.sin(z * 4 + y * 9) * 1.6);
        const k = y < 0 ? 0.35 : 1, g = band * (0.35 + 0.65 * west), b = 1 - 0.22 * cl * Math.exp(-h * 2.5);
        return [k * b * (0.036 + 0.05 * band + 0.3 * g * west), k * b * (0.062 + 0.07 * band + 0.14 * g * west), k * b * (0.125 + 0.1 * band + 0.035 * g * west)];
      },
      center: o.center ?? [0.2, 0.9, -1], radius: o.radius ?? 5, bounce: [0.035, 0.045, 0.07],
    },
    haze: { density: o.haze ?? 0.02, far: 34, forward: 0.6 },
    update: (t) => {
      const p = arthur(t), near = Math.exp(-(((t - T.pass - 0.35) / 0.5) ** 2));
      a.act(t, p, 3);
      a.root.updateMatrixWorld(true);
      a.rig.bones.handR.getWorldPosition(grip);
      grip.y -= 0.055;
      L.position.copy(grip);
      L.rotation.set(0.1 * Math.sin(t * 2.3) + 0.5 * ring(t - T.pass - 0.15, 0.9, 1.1), 0, 0.07 * Math.sin(t * 1.9 + 1) + 0.55 * ring(t - T.pass - 0.1, 0.8, 1));
      flame.userData.at = new THREE.Vector3(0, -0.15, 0).applyEuler(L.rotation).add(grip);
      flame.intensity = 1.15 * (1 + 0.1 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23.7) - 0.5 * near);
      flag.rotation.x = 0.05 * ring(t - T.pass - 0.15, 7, 1.6) + 0.012 * Math.sin(t * 11);
      const x = vanX(t);
      van.position.set(x, land(x, -3.4) - 0.03 + 0.012 * Math.sin(t * 13), -3.4);
      const pitch = t < T.reverse ? 0.03 * settle(t - T.brake, 1.1, 0.35) * (1 - ramp(t, T.brake + 1, T.brake + 1.6)) : 0;
      van.rotation.z = pitch;
      beams.forEach((b, i) => { const s = i ? 0.6 : -0.6; b.userData.at = new THREE.Vector3(x - 2.2, 0.83, -3.4 + s); b.target.position.set(x - 22, 0.15, -3.4 + s + 0.6); });
      const on = ramp(t, T.brake, T.brake + 0.09), rest = 0.07;
      stop.forEach((b, i) => { const s = i ? 0.68 : -0.68; b.intensity = 62 * (rest + (1 - rest) * on); b.userData.at = new THREE.Vector3(x + 2.15, 0.88, -3.4 + s); b.target.position.set(x + 22, 0.5, -3.4 + s * 0.6 + 0.8); });
      tailGlow.emissiveIntensity = 2 + 12 * on;
      flakes.fall(t, o.cam); far.fall(t, o.cam);
    },
  };
};
