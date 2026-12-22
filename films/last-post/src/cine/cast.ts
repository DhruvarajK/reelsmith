import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ball, Bones, crowd, eye, Lump, Rig, skinOf } from "./clay";
import { drift, lerp, V3 } from "./math";
import { MAT } from "./surface";

// THE CAST. person({...}) returns a finished stop-motion puppet: one sculpted body, real eyes with lids,
// brows, mouth, two-bone arms and legs. Faces +z, feet at y = 0. Design with the options, then act.
export type PersonSpec = {
  height?: number; // metres, default 1.5
  head?: number; // head size, 1 = stylised default, 0.8 more real, 1.2 more cartoon
  belly?: number; // 0 slim .. 1 round
  skin?: string; nose?: number; ears?: number; cheeks?: number; chin?: number; age?: number; // 0..1 adds bags and jowls
  iris?: string; eyeSize?: number;
  hair?: { color: string; style: "short" | "bob" | "bun" | "bald" | "curly" };
  brow?: string; moustache?: string; beard?: string;
  top?: { color: string; kind?: "coat" | "jumper"; second?: string };
  legs?: string; shoes?: string;
  hat?: { color: string; style: "cap" | "beanie" };
  scarf?: string; gloves?: string;
  settle?: { color: string; amount: number }; // snow or dust on the shoulders and hat
};

export type Pose = {
  turn?: number; nod?: number; tilt?: number; // head, degrees. turn + = to the character's left
  eyes?: [number, number]; open?: number; squint?: number; // gaze -1..1, lids 0..1
  brow?: number; worry?: number; // brow height -1..1; worry lifts the inner ends (sadness), negative = anger
  smile?: number; mouth?: number; // -1..1 ; 0 shut .. 1 wide open
  lean?: number; twist?: number; slump?: number; // body. slump 0..1 drops chest, head and shoulders
  armL?: [number, number, number]; armR?: [number, number, number]; // [raise forward, out to the side, elbow bend] degrees
  walk?: number; // steps taken so far (1 = one step). Move the root by `stride` metres per step.
  wind?: number; // pushes the scarf and coat, 0..1
};

export const person = (o: PersonSpec = {}) => {
  const H = o.head ?? 1, belly = o.belly ?? 0.35, age = o.age ?? 0.2, skin = o.skin ?? "#c98f6c", set = o.settle;
  const coat = (o.top?.kind ?? "coat") === "coat";
  const hy = 1.16 + 0.17 * H; // centre of the head
  const R = 0.165 * H;
  // arms are sculpted held out (so they don't melt into the body) and act() lowers them
  const OUT = 48, so = Math.sin((OUT * Math.PI) / 180), co = Math.cos((OUT * Math.PI) / 180);
  const along = (s: number, d: number, f = 0): V3 => [s * (0.15 + so * d), 1.04 - co * d, f];
  const EL = (s: number) => along(s, 0.22), WR = (s: number) => along(s, 0.39);
  const bones: Bones = {
    hips: { at: [0, 0.56, 0] }, chest: { at: [0, 0.84, 0], parent: "hips" }, head: { at: [0, 1.14, 0.0], parent: "chest" },
    browL: { at: [0.062 * H, hy + 0.066 * H, R * 0.9], parent: "head" }, browR: { at: [-0.062 * H, hy + 0.066 * H, R * 0.9], parent: "head" },
    armL: { at: [0.15, 1.04, 0], parent: "chest" }, foreL: { at: EL(1), parent: "armL" }, handL: { at: WR(1), parent: "foreL" },
    armR: { at: [-0.15, 1.04, 0], parent: "chest" }, foreR: { at: EL(-1), parent: "armR" }, handR: { at: WR(-1), parent: "foreR" },
    legL: { at: [0.085, 0.52, 0], parent: "hips" }, shinL: { at: [0.088, 0.29, 0.01], parent: "legL" }, footL: { at: [0.088, 0.08, 0], parent: "shinL" },
    legR: { at: [-0.085, 0.52, 0], parent: "hips" }, shinR: { at: [-0.088, 0.29, 0.01], parent: "legR" }, footR: { at: [-0.088, 0.08, 0], parent: "shinR" },
    skirt: { at: [0, 0.58, 0], parent: "hips" }, scarf1: { at: [0.07, 1.1, 0.13], parent: "chest" }, scarf2: { at: [0.085, 0.95, 0.175], parent: "scarf1" },
  };
  const rig = new Rig(bones);
  const both = (f: (s: 1 | -1, S: "L" | "R") => Lump[]) => [...f(1, "L"), ...f(-1, "R")];

  // legs and shoes
  rig.sculpt(both((s, S) => [
    { bone: `leg${S}`, at: [s * 0.085, 0.54, 0], to: [s * 0.088, 0.29, 0.01], r: 0.07, r1: 0.056 },
    { bone: `shin${S}`, at: [s * 0.088, 0.29, 0.01], to: [s * 0.088, 0.1, 0], r: 0.056, r1: 0.052 },
  ]), MAT.wool(o.legs ?? "#2c2a2b"), 0.014);
  rig.sculpt(both((s, S) => [
    { bone: `foot${S}`, at: [s * 0.088, 0.13, 0], to: [s * 0.088, 0.07, 0], r: 0.058, blend: 0.03 },
    { bone: `foot${S}`, at: [s * 0.092, 0.05, 0.055], r: [0.058, 0.05, 0.115], blend: 0.04 },
  ]), MAT.paint(o.shoes ?? "#2a1c14", { rough: 0.5, mottle: 0.5, settle: set && { ...set, amount: set.amount * 0.6 } }), 0.012);

  // body
  const b = belly * 0.07, topC = o.top?.color ?? "#40506a";
  rig.sculpt([
    { bone: "chest", at: [0, 1.0, 0], r: [0.165, 0.13, 0.115] },
    { bone: "chest", at: [0, 0.86, 0.012 + b * 0.3], r: [0.16 + b * 0.7, 0.16, 0.12 + b], blend: 0.08 },
    { bone: "hips", at: [0, 0.68, 0.01 + b * 0.35], r: [0.165 + b * 0.8, 0.15, 0.125 + b], blend: 0.08 },
    ...(coat ? ([{ bone: "skirt", at: [0, 0.62, 0.005], to: [0, 0.36, 0.005], r: 0.15 + b * 0.5, r1: 0.19 + b * 0.4, blend: 0.09 }, { bone: "skirt", at: [0, 0.13, 0], r: [0.6, 0.18, 0.6], cut: true, blend: 0.015 }] as Lump[]) : []),
    ...both((s, S) => [
      { bone: `arm${S}`, at: along(s, 0), to: EL(s), r: 0.07, r1: 0.055, blend: 0.05 },
      { bone: `fore${S}`, at: EL(s), to: along(s, 0.36), r: 0.055, r1: 0.056, blend: 0.03 },
    ]),
    { bone: "chest", at: [0, 1.11, 0], r: [0.1, 0.05, 0.09], blend: 0.04 },
  ], MAT.wool(topC, { second: o.top?.second, settle: set }), 0.014);
  if (coat) for (const y of [0.98, 0.84, 0.7]) {
    const z = 0.118 + b * (y < 0.9 ? 1.25 : 0.55) + (y < 0.75 ? 0.012 : y < 0.9 ? 0.012 : 0.002);
    const bt = rig.hang(y > 0.75 ? "chest" : "hips", ball(0.016, MAT.paint("#1d140f")), [0.035, y, z]);
    bt.scale.z = 0.5;
  }
  rig.sculpt(both((s, S) => [
    { bone: `hand${S}`, at: along(s, 0.405, 0.005), r: [0.036, 0.046, 0.038], blend: 0.03, tilt: [0, 0, s * OUT] },
    { bone: `hand${S}`, at: along(s, 0.45, 0.012), r: [0.031, 0.036, 0.028], blend: 0.03, tilt: [0, 0, s * OUT] },
    { bone: `hand${S}`, at: along(s, 0.4, 0.035), to: along(s, 0.435, 0.048), r: 0.015, r1: 0.013, blend: 0.02 },
  ]), o.gloves ? MAT.wool(o.gloves) : MAT.skin(skin), 0.009);

  // head: one piece of clay
  const c = new THREE.Color(skin), red = c.clone().lerp(new THREE.Color("#b23a2a"), 0.38), dark = c.clone().lerp(new THREE.Color("#4a1f18"), 0.3);
  const lidC = c.clone().lerp(new THREE.Color("#8a4434"), 0.14);
  const N = o.nose ?? 0.5, er = 0.037 * H * (o.eyeSize ?? 1), ex = 0.062 * H, ey = hy + 0.012 * H, ez = R * 0.8;
  const p = (x: number, y: number, z: number): V3 => [x * H, hy + y * H, z * H];
  const skinM = MAT.skin("#ffffff", { vertexColors: true });
  const face = rig.sculpt([
    { bone: "chest", at: [0, 1.06, 0], to: [0, 1.2, 0.0], r: 0.056, color: c, grip: 0.011 }, // the neck must not pull the chin
    { bone: "head", at: p(0, 0.03, -0.01), r: [R, R * 1.04, R * 0.98], color: c, blend: 0.05 },
    { bone: "head", at: p(0, -0.078, 0.022), r: [R * 0.86, R * 0.62, R * 0.8], color: c, blend: 0.07 },
    { bone: "head", at: p(0, -0.13 - 0.01 * (o.chin ?? 0.5), 0.075), r: [0.045 * H, 0.032 * H, 0.04 * H], color: c, blend: 0.05 },
    ...both((s) => [
      { bone: "head", at: p(s * 0.085, -0.058, 0.09), r: (0.036 + 0.02 * (o.cheeks ?? 0.5)) * H, color: red, blend: 0.05 },
      { bone: "head", at: p(s * 0.062, 0.06, 0.13), r: [0.048 * H, 0.015 * H, 0.022 * H], color: c, blend: 0.035 },
      { bone: "head", at: p(s * 0.168, -0.005, -0.01), r: [0.02 * H, (0.036 + 0.02 * (o.ears ?? 0.5)) * H, (0.026 + 0.01 * (o.ears ?? 0.5)) * H], color: red, blend: 0.02, tilt: [0, s * 20, s * -8] },
      { bone: "head", at: [s * ex, ey, ez - er * 0.32], r: [er * 1.35, er * 1.22, er * 1.05], color: lidC, blend: 0.02 }, // the flesh round the eye; the lids come out of it
      ...(age > 0.3 ? ([
        { bone: "head", at: p(s * 0.066, -0.036, 0.137), r: [0.028 * H, 0.009 * H, 0.012 * H], color: dark, blend: 0.014 },
        { bone: "head", at: p(s * 0.1, -0.115, 0.06), r: 0.03 * H * age, color: c, blend: 0.05 },
      ] as Lump[]) : []),
    ]),
    { bone: "head", at: p(0, 0.03, 0.14), to: p(0, -0.028, 0.165 + N * 0.02), r: (0.012 + N * 0.006) * H, r1: (0.02 + N * 0.017) * H, color: c, blend: 0.025 },
    { bone: "head", at: p(0, -0.034, 0.168 + N * 0.022), r: (0.021 + N * 0.018) * H, color: red, blend: 0.018 },
    ...both((s) => [{ bone: "head", at: p(s * (0.02 + N * 0.014), -0.038, 0.155 + N * 0.012), r: (0.012 + N * 0.008) * H, color: red, blend: 0.016 }]),
    { bone: "head", at: p(0, -0.112, 0.14), r: [0.047 * H, 0.025 * H, 0.034 * H], color: "#160403", cut: true, hole: true, blend: 0.004 }, // the inside of the mouth
  ], skinM, 0.0062 * H);
  const lid = MAT.skin(lidC.getStyle(), { bump: 0.0003 });
  const eyes = [1, -1].map((s) => rig.hang("head", eye(er, o.iris ?? "#4a3322", lid), [s * ex, ey, ez]));

  // hair, brows, beard
  const hairM = (col: string) => MAT.wool(col, { bump: 0.0026, size: [0.006, 0.035, 0.006], sheen: 0.4, mottle: 0.4 });
  const bc = o.brow ?? o.hair?.color ?? "#2b1d16";
  const brows = [1, -1].map((s) => rig.sculpt([
    { bone: s > 0 ? "browL" : "browR", at: p(s * 0.028, 0.067, 0.158), to: p(s * 0.064, 0.075, 0.15), r: (0.007 + 0.006 * age) * H, r1: (0.008 + 0.006 * age) * H, blend: 0.01 },
    { bone: s > 0 ? "browL" : "browR", at: p(s * 0.064, 0.075, 0.15), to: p(s * 0.1, 0.058, 0.126), r: (0.008 + 0.006 * age) * H, r1: 0.004 * H, blend: 0.01 },
  ], hairM(bc), 0.0042 * H));
  void brows;
  const hs = o.hair?.style ?? "short";
  if (o.hair && hs !== "bald") {
    const L: Lump[] = [{ bone: "head", at: p(0, 0.062, -0.03), r: [R * 1.05, R * 0.97, R * 1.03], blend: 0.04 },
      // locks swept from a side parting, so the hairline is drawn by hair and not by a cap
      ...[-0.13, -0.085, -0.035, 0.02, 0.07, 0.115, 0.145].map((x, i): Lump => ({ bone: "head", at: p(0.045 + (x - 0.045) * 0.25, 0.2 - Math.abs(x) * 0.12, 0.045), to: p(x * 1.08, 0.118 - 0.34 * x * x * 10 * 0.3 - (i % 2) * 0.008, 0.125 - Math.abs(x) * 0.5), r: 0.03 * H, r1: 0.017 * H, blend: 0.014 })),
      { bone: "head", at: p(0, -0.085, 0.16), r: [0.15 * H, 0.18 * H, 0.15 * H], cut: true, blend: 0.02 }];
    if (hs === "bob") L.splice(1, 0, ...both((s) => [{ bone: "head", at: p(s * 0.13, 0.02, -0.02), to: p(s * 0.135, -0.1, 0.0), r: 0.055 * H, r1: 0.045 * H }]), { bone: "head", at: p(0, -0.04, -0.09), r: [0.14 * H, 0.12 * H, 0.08 * H] });
    if (hs === "bun") L.splice(1, 0, { bone: "head", at: p(0, 0.2, -0.07), r: 0.062 * H, blend: 0.02 });
    if (hs === "curly") for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.2 - (i / 26) * 0.2, rr = Math.sqrt(Math.max(0, 1 - ((y - 0.03) / 0.2) ** 2)) * 0.165; L.splice(1, 0, { bone: "head", at: p(Math.cos(a) * rr, y, Math.sin(a) * rr - 0.03), r: 0.042 * H, blend: 0.015 }); }
    rig.sculpt(L, hairM(o.hair.color), 0.009 * H);
  } else if (o.hair) rig.sculpt(both((s) => [{ bone: "head", at: p(s * 0.148, 0.025, -0.045), to: p(s * 0.1, -0.02, -0.125), r: 0.022 * H, r1: 0.028 * H, blend: 0.03 }, { bone: "head", at: p(s * 0.1, -0.02, -0.125), to: p(0, -0.03, -0.155), r: 0.028 * H, r1: 0.026 * H, blend: 0.03 }]), hairM(o.hair.color), 0.008 * H);
  if (o.moustache) rig.sculpt(both((s) => [
    { bone: "head", at: p(s * 0.012, -0.066, 0.168), to: p(s * 0.055, -0.08, 0.152), r: 0.018 * H, r1: 0.016 * H, blend: 0.015 },
    { bone: "head", at: p(s * 0.055, -0.08, 0.152), to: p(s * 0.092, -0.102, 0.12), r: 0.016 * H, r1: 0.006 * H, blend: 0.015 },
  ]), hairM(o.moustache), 0.005 * H);
  if (o.beard) rig.sculpt([{ bone: "head", at: p(0, -0.14, 0.07), r: [0.115 * H, 0.085 * H, 0.085 * H] }, { bone: "head", at: p(0, -0.2, 0.08), r: [0.06 * H, 0.06 * H, 0.05 * H], blend: 0.06 }, { bone: "head", at: p(0, -0.06, 0.17), r: [0.075 * H, 0.05 * H, 0.05 * H], cut: true, blend: 0.02 }], hairM(o.beard), 0.007 * H);

  // hat, scarf
  if (o.hat?.style === "cap") rig.sculpt([
    { bone: "head", at: p(0, 0.125, -0.012), r: [0.19 * H, 0.072 * H, 0.2 * H], blend: 0.03, tilt: [8, 0, 0] },
    { bone: "head", at: p(0, 0.16, 0.0), r: [0.15 * H, 0.055 * H, 0.16 * H], blend: 0.05 },
    { bone: "head", at: p(0, 0.104, 0.155), r: [0.12 * H, 0.013 * H, 0.085 * H], blend: 0.025, tilt: [14, 0, 0] },
  ], MAT.wool(o.hat.color, { size: 0.014, settle: set }), 0.0085 * H);
  if (o.hat?.style === "beanie") rig.sculpt([
    { bone: "head", at: p(0, 0.09, -0.015), r: [0.185 * H, 0.165 * H, 0.185 * H] }, { bone: "head", at: p(0, -0.05, 0.02), r: [0.25 * H, 0.12 * H, 0.25 * H], cut: true, blend: 0.01 },
    { bone: "head", at: p(0, 0.265, -0.02), r: 0.04 * H, blend: 0.01 },
  ], MAT.wool(o.hat.color, { size: [0.01, 0.06, 0.01], bump: 0.003, settle: set }), 0.009 * H);
  if (o.scarf) {
    const ring: Lump[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, a2 = ((i + 1) / 10) * Math.PI * 2; return { bone: "chest", at: [Math.sin(a) * 0.092, 1.12 + 0.012 * Math.cos(a * 2), Math.cos(a) * 0.086] as V3, to: [Math.sin(a2) * 0.092, 1.12 + 0.012 * Math.cos(a2 * 2), Math.cos(a2) * 0.086] as V3, r: 0.04, r1: 0.04, blend: 0.02 }; });
    rig.sculpt([...ring, { bone: "scarf1", at: [0.07, 1.1, 0.13], to: [0.085, 0.95, 0.172 + b * 0.6], r: 0.034, r1: 0.032 }, { bone: "scarf2", at: [0.085, 0.95, 0.172 + b * 0.6], to: [0.09, 0.82, 0.18 + b], r: 0.032, r1: 0.036 }], MAT.wool(o.scarf, { size: [0.03, 0.01, 0.03], bump: 0.003, mottle: 0.5, settle: set && { ...set, amount: set.amount * 0.6 } }), 0.011);
  }

  // mouth: lips that are part of the face. A patch of skin starts flush on the cheeks and chin, swells into two
  // lips and turns inward, covering a hollow with teeth and a tongue. It is re-bent for every smile and word.
  const skinAt = skinOf(face), GX = 40, GY = 30, X0 = -0.09 * H, Y0 = -0.158 * H, DX = (0.18 * H) / (GX - 1), DY = (0.1 * H) / (GY - 1);
  const map = Array.from({ length: GX * GY }, (_, n) => { // the face round the mouth: depth, normal, colour
    const x = X0 + (n % GX) * DX, y = hy + Y0 + Math.floor(n / GX) * DY;
    let a = 0.06 * H, b = a;
    while (b < 0.24 * H && skinAt.dist(x, y, b) < 0) { a = b; b += 0.005 * H; }
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (skinAt.dist(x, y, m) < 0) a = m; else b = m; }
    const e = 0.003, d = (i: number, j: number, k: number) => skinAt.dist(x + i * e, y + j * e, a + k * e) - skinAt.dist(x - i * e, y - j * e, a - k * e);
    const nn = new THREE.Vector3(d(1, 0, 0), d(0, 1, 0), d(0, 0, 1)).normalize();
    return [a, nn.x, nn.y, nn.z, ...skinAt.tint(x, y, a)];
  });
  const on = (x: number, y: number) => {
    const u = Math.max(0, Math.min(GX - 1.001, (x - X0) / DX)), w = Math.max(0, Math.min(GY - 1.001, (y - Y0) / DY)), i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, n = i + j * GX;
    return map[n].map((v, k) => (v * (1 - f) + map[n + 1][k] * f) * (1 - g) + (map[n + GX][k] * (1 - f) + map[n + GX + 1][k] * f) * g);
  };
  const NA = 64, NR = 14, lipC = c.clone().lerp(new THREE.Color("#8f332c"), 0.55), wet = new THREE.Color("#3a0e0c");
  const lips = new THREE.BufferGeometry(), LP = new Float32Array(NA * NR * 3), LC = new Float32Array(NA * NR * 3), li: number[] = [];
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NA; i++) { const i2 = (i + 1) % NA, a = j * NA + i, b = j * NA + i2; li.push(a, b, b + NA, a, b + NA, a + NA); }
  lips.setAttribute("position", new THREE.BufferAttribute(LP, 3));
  lips.setAttribute("color", new THREE.BufferAttribute(LC, 3));
  lips.setIndex(li);
  const lipM = new THREE.Mesh(lips, skinM);
  lipM.position.y = -1.14; // built in the same space as the face, so the skin's pattern lines up
  lipM.castShadow = lipM.receiveShadow = true;
  lipM.frustumCulled = false;
  const front = on(0, -0.1 * H)[0], enamel = MAT.paint("#ddd2bf", { rough: 0.35, coat: 0.5, bump: 0, mottle: 0.1 });
  const row = (n: number, w: number, h: number, z: number) => crowd(new RoundedBoxGeometry(1, 1, 1, 3, 0.28), enamel, n, (i, q) => {
    const a = ((i - (n - 1) / 2) * w * 1.03) / 0.036, big = 1 - 0.12 * Math.abs(a);
    q.position.set(Math.sin(a) * 0.036 * H, 0, front - (z + 0.036 * (1 - Math.cos(a))) * H);
    q.rotation.y = a;
    q.scale.set(w * H, h * big * H, 0.006 * H);
  });
  const upper = row(8, 0.0098, 0.013, 0.014), lower = row(8, 0.0082, 0.011, 0.017), tongue = ball(1, MAT.skin("#a8453f", { rough: 0.3 }));
  tongue.scale.set(0.024 * H, 0.008 * H, 0.024 * H);
  upper.receiveShadow = lower.receiveShadow = true;
  rig.bones.head.add(lipM, upper, lower, tongue);
  let key = "";
  const mouth = (smile: number, open: number) => {
    const k = `${smile.toFixed(3)}|${open.toFixed(3)}`;
    if (k === key) return;
    key = k;
    const w = (0.043 + (smile > 0 ? 0.014 : -0.004) * smile - 0.01 * open) * H, yc = -0.099 * H;
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), up = sa >= 0, m = Math.abs(sa), sg = up ? 1 : -1;
      const ix = ca * w, iy = yc + smile * 0.02 * H * (ca * ca - 0.4) + sg * Math.pow(m, 0.85) * (open * (up ? 0.009 : 0.03) - 0.0008 * (1 - Math.min(1, open * 12))) * H; // where the lips part (shut, they press together)
      const bow = up ? 0.0018 * H * (Math.exp(-(((Math.abs(ix) / H - 0.011) / 0.007) ** 2)) - 0.8 * Math.exp(-((ix / H / 0.005) ** 2))) : 0;
      const bx = ix * 1.05, by = iy + sg * (up ? 0.0085 : 0.0115) * H * Math.pow(m, 0.6) * (1 - 0.2 * open) + bow; // where the lip ends
      const ox = ca * 0.082 * H, oy = yc + sa * (up ? 0.03 : 0.047) * H; // where the patch meets the face
      const full = (up ? 0.0042 : 0.006) * H * Math.pow(m, 0.5);
      for (let j = 0; j < NR; j++) {
        const s = j <= 6 ? Math.max(0, (j - 1) / 5) : 1, q = j <= 6 ? 0 : Math.min(1, (j - 6) / 4); // face → lip border, then across the lip
        const x = j <= 6 ? ox + (bx - ox) * s : bx + (ix - bx) * q, y = (j <= 6 ? oy + (by - oy) * s : by + (iy - by) * q) + (j > 11 ? sg * 0.003 * H : 0), f = on(x, y);
        const lift = j === 0 ? -0.004 * H : j <= 6 ? (0.0004 + 0.001 * s * s) * H : j <= 10 ? 0.0014 * H + full * [0.7, 1, 0.92, 0.45][j - 7] : [-0.004, -0.013, -0.024][j - 11] * H;
        const n = (j * NA + i) * 3, col = new THREE.Color(f[4], f[5], f[6]);
        if (j >= 5) col.lerp(lipC, [0.12, 0.6, 0.95, 1][Math.min(3, j - 5)]);
        if (j >= 10) col.lerp(wet, [0.45, 0.9, 1, 1][j - 10]);
        const nx = j <= 6 ? f[1] : 0, ny = j <= 6 ? f[2] : 0, nz = j <= 6 ? f[3] : 1; // the face part lies along the skin, the lips push forward
        LP.set([x + nx * lift, hy + y + ny * lift, f[0] + nz * lift], n);
        LC.set([col.r, col.g, col.b], n);
      }
    }
    lips.computeVertexNormals();
    const N3 = lips.attributes.normal as THREE.BufferAttribute;
    for (let j = 0; j < 5; j++) for (let i = 0; i < NA; i++) { // flush with the face where they meet
      const n = j * NA + i, f = on(LP[n * 3], LP[n * 3 + 1] - hy), b = [1, 1, 1, 0.8, 0.4][j];
      N3.setXYZ(n, f[1] * b + N3.getX(n) * (1 - b), f[2] * b + N3.getY(n) * (1 - b), f[3] * b + N3.getZ(n) * (1 - b));
    }
    lips.attributes.position.needsUpdate = lips.attributes.color.needsUpdate = N3.needsUpdate = true;
    const at = hy - 1.14;
    upper.position.y = at - 0.0925 * H;
    lower.position.y = at + yc - (0.03 * open + 0.0015) * H;
    tongue.position.set(0, at + yc - (0.028 * open + 0.004) * H, front - 0.045 * H);
    upper.visible = lower.visible = tongue.visible = open > 0.02;
  };

  const scale = (o.height ?? 1.5) / 1.5;
  rig.root.scale.setScalar(scale);
  const act = (t: number, q: Pose = {}, seed = 1) => {
    const breath = Math.sin(t * 1.5 + seed), sl = q.slump ?? 0, live = (s: number) => drift(t * 0.6, seed * 10 + s);
    const step = q.walk ?? 0, sw = q.walk === undefined ? 0 : 1, ph = step * Math.PI, wind = q.wind ?? 0;
    rig.pose("hips", (q.lean ?? 0) * 0.5, 0, live(1) * 0.5 + sw * Math.sin(ph) * 2.5, [0, sw * Math.abs(Math.cos(ph)) * 0.018 - 0.01 * sl, 0]);
    rig.pose("chest", (q.lean ?? 0) * 0.5 + breath * 0.7 + sl * 9, (q.twist ?? 0) + sw * Math.sin(ph) * 5, live(2) * 0.5);
    rig.pose("head", (q.nod ?? 0) - breath * 0.5 + sl * 11 + live(3) * 0.8, (q.turn ?? 0) + live(4) * 0.9, (q.tilt ?? 0) + live(5) * 0.6);
    const w = (q.worry ?? 0) * 16, up = ((q.brow ?? 0) * 0.011 - (o.hat?.style === "cap" ? 0.006 : 0)) * H;
    rig.pose("browL", 0, 0, -w, [0, up + Math.max(0, q.worry ?? 0) * 0.004, 0]);
    rig.pose("browR", 0, 0, w, [0, up + Math.max(0, q.worry ?? 0) * 0.004, 0]);
    // eyes never sit perfectly still: tiny jumps every second or so
    const j = Math.floor(t * 1.3 + seed), jx = (Math.sin(j * 12.9) * 0.5) * 0.08, jy = Math.sin(j * 7.3) * 0.04;
    eyes.forEach((e, i) => e.set((q.eyes?.[0] ?? 0) + jx, (q.eyes?.[1] ?? 0) + jy, q.open ?? 0.75, q.squint ?? Math.max(0, q.smile ?? 0) * 0.6, (i ? 1 : -1) * (q.worry ?? 0) * 20));
    mouth(q.smile ?? 0, q.mouth ?? 0);
    for (const [S, s, a] of [["L", 1, q.armL], ["R", -1, q.armR]] as const) {
      const sg = sw * Math.sin(ph) * 22 * s, A = a ?? [0, 0, 8];
      rig.pose(`arm${S}`, -A[0] + sg + sl * 4 - breath * 0.4, 0, s * (A[1] - sl * 3 - OUT + 4));
      rig.bend(`fore${S}`, [co, s * so, 0], -A[2] - Math.max(0, -sg) * 0.6);
      rig.pose(`hand${S}`, -4 + live(6 + s), 0, 0);
      const f = Math.sin(ph) * s; // legs
      rig.pose(`leg${S}`, sw * (-f * 24) - (q.lean ?? 0) * 0.5, 0, 0);
      rig.pose(`shin${S}`, sw * Math.max(0, Math.cos(ph) * s) * 34, 0, 0);
      rig.pose(`foot${S}`, sw * (f * 14 - Math.max(0, Math.cos(ph) * s) * 10), 0, 0);
    }
    const g = (s: number) => lerp(0.15, 1, wind) * (0.6 * drift(t * (1 + wind * 2.5), seed * 20 + s) + 0.4 * drift(t * (2.2 + wind * 4), seed * 30 + s));
    rig.pose("skirt", -wind * 5 + g(1) * 4, 0, wind * 5 + g(2) * 4);
    rig.pose("scarf1", -wind * 16 - 6 * Math.abs(g(3)), 0, wind * 34 + g(4) * 12);
    rig.pose("scarf2", -wind * 12 - 8 * Math.abs(g(5)), 0, wind * 34 + g(6) * 22);
  };
  act(0);
  return { root: rig.root, rig, act, stride: 0.36 * scale, headAt: hy * scale, eyeAt: ey * scale };
};
