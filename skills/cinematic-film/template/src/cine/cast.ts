import * as THREE from "three";
import { ball, Bones, eye, Lump, Rig } from "./clay";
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
  const N = o.nose ?? 0.5, er = 0.037 * H * (o.eyeSize ?? 1), ex = 0.062 * H, ey = hy + 0.012 * H, ez = R * 0.71;
  const p = (x: number, y: number, z: number): V3 => [x * H, hy + y * H, z * H];
  rig.sculpt([
    { bone: "chest", at: [0, 1.06, 0], to: [0, 1.2, 0.0], r: 0.056, color: c },
    { bone: "head", at: p(0, 0.03, -0.01), r: [R, R * 1.04, R * 0.98], color: c, blend: 0.05 },
    { bone: "head", at: p(0, -0.078, 0.022), r: [R * 0.86, R * 0.62, R * 0.8], color: c, blend: 0.07 },
    { bone: "head", at: p(0, -0.13 - 0.01 * (o.chin ?? 0.5), 0.075), r: [0.045 * H, 0.032 * H, 0.04 * H], color: c, blend: 0.05 },
    ...both((s) => [
      { bone: "head", at: p(s * 0.085, -0.058, 0.09), r: (0.036 + 0.02 * (o.cheeks ?? 0.5)) * H, color: red, blend: 0.05 },
      { bone: "head", at: p(s * 0.062, 0.06, 0.13), r: [0.048 * H, 0.015 * H, 0.022 * H], color: c, blend: 0.035 },
      { bone: "head", at: p(s * 0.168, -0.005, -0.01), r: [0.02 * H, (0.036 + 0.02 * (o.ears ?? 0.5)) * H, (0.026 + 0.01 * (o.ears ?? 0.5)) * H], color: red, blend: 0.02, tilt: [0, s * 20, s * -8] },
      { bone: "head", at: [s * ex, ey, ez + er * 0.35], r: er * 0.98, cut: true, blend: 0.012 },
      ...(age > 0.3 ? ([
        { bone: "head", at: p(s * 0.066, -0.036, 0.137), r: [0.028 * H, 0.009 * H, 0.012 * H], color: dark, blend: 0.014 },
        { bone: "head", at: p(s * 0.1, -0.115, 0.06), r: 0.03 * H * age, color: c, blend: 0.05 },
      ] as Lump[]) : []),
    ]),
    { bone: "head", at: p(0, 0.03, 0.14), to: p(0, -0.028, 0.165 + N * 0.02), r: (0.012 + N * 0.006) * H, r1: (0.02 + N * 0.017) * H, color: c, blend: 0.025 },
    { bone: "head", at: p(0, -0.034, 0.168 + N * 0.022), r: (0.021 + N * 0.018) * H, color: red, blend: 0.018 },
    ...both((s) => [{ bone: "head", at: p(s * (0.02 + N * 0.014), -0.038, 0.155 + N * 0.012), r: (0.012 + N * 0.008) * H, color: red, blend: 0.016 }]),
  ], MAT.skin("#ffffff", { vertexColors: true }), 0.0062 * H);
  const lid = MAT.skin(new THREE.Color(skin).lerp(new THREE.Color("#8a4434"), 0.16).getStyle(), { bump: 0.0005 });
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

  // mouth: a lip line that can smile, frown and open
  const NP = 28, lip = new THREE.Mesh(new THREE.BufferGeometry(), MAT.skin(dark.getStyle(), { rough: 0.4 })), gap = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: "#1a0606", roughness: 0.6, side: THREE.DoubleSide }));
  lip.receiveShadow = gap.receiveShadow = true;
  rig.bones.head.add(lip, gap);
  let key = "";
  const mouth = (smile: number, open: number) => {
    const k = `${smile.toFixed(3)}|${open.toFixed(3)}`;
    if (k === key) return;
    key = k;
    const w = (0.046 + 0.012 * Math.abs(smile) - 0.014 * open) * H, pts = Array.from({ length: NP }, (_, i) => {
      const a = (i / NP) * Math.PI * 2, x = Math.cos(a) * w, y = -0.098 * H + smile * 0.02 * H * ((x / w) ** 2 - 0.4) + Math.sin(a) * (0.0012 + open * 0.028) * H - open * 0.012 * H;
      const q = x / (R * 0.86), v = (y + 0.078 * H) / (R * 0.62);
      return new THREE.Vector3(x, hy + y - 1.14, 0.022 * H + R * 0.8 * Math.sqrt(Math.max(0.1, 1 - q * q * 0.86 - v * v)) + 0.0025 * H + open * 0.004 * H);
    });
    lip.geometry.dispose(); gap.geometry.dispose();
    lip.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 56, 0.0036 * H, 8, true);
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setIndex(Array.from({ length: NP - 2 }, (_, i) => [0, i + 1, i + 2]).flat());
    g.computeVertexNormals();
    gap.geometry = g;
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
