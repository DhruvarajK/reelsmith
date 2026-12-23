import * as THREE from "three";
import { ball, block, cable, lumpMesh, post, turned } from "../cine/clay";
import type { person } from "../cine/cast";
import { MAT } from "../cine/surface";
import type { V3 } from "../cine/math";

// The costume department. Call on a finished person(): const a = person({...}); shirt(a, "#dfe4ea"); tie(a, "#7a2222").
// Everything hangs on the right bone, so it follows the acting. `belly` must match the person's belly option.
type P = ReturnType<typeof person>;
const torsoZ = (y: number, belly: number) => 0.112 + belly * 0.07 * (y < 0.92 ? 1.15 : 0.55) + (y > 1.04 ? -0.022 : 0);
const hang = (p: P, bone: string, m: THREE.Object3D, at: V3) => p.rig.hang(bone as never, m as never, at);

/** Collar, placket and buttons: turns the plain knitted body into a shirt. */
export const shirt = (p: P, color: string, belly = 0.35) => {
  const m = MAT.felt(color, { bump: 0.0004 });
  for (const s of [1, -1]) { const c = lumpMesh([{ at: [0, 0, 0], to: [s * 0.055, -0.052, 0.012], r: 0.026, r1: 0.012 }, { at: [0, 0, 0], to: [s * 0.075, 0.018, -0.07], r: 0.024, r1: 0.022 }], m, 0.006); hang(p, "chest", c, [s * 0.018, 1.112, 0.09]); }
  for (const y of [1.02, 0.94, 0.86, 0.78]) { const b = ball(0.0085, MAT.paint("#e9e4d8")); b.scale.z = 0.5; hang(p, y > 0.8 ? "chest" : "hips", b, [0, y, torsoZ(y, belly) + 0.012]); }
};
export const tie = (p: P, color: string, belly = 0.35, loose = 0) => {
  const m = MAT.felt(color, { sheen: 0.9 }), z = torsoZ(0.9, belly) + 0.02;
  hang(p, "chest", lumpMesh([{ at: [0, 0, 0], r: [0.02, 0.018, 0.014] }, { at: [0, -0.02, 0.006], to: [loose * 0.03, -0.2, z - 0.1], r: 0.014, r1: 0.026, blend: 0.01 }, { at: [loose * 0.03, -0.2, z - 0.1], to: [loose * 0.03, -0.235, z - 0.1], r: 0.024, r1: 0.006 }].map((l) => ({ ...l })) as never, m, 0.006), [0, 1.085 - loose * 0.03, 0.112]);
};
/** Construction helmet. */
export const hardhat = (p: P, color = "#ffd02e", H = 1) => {
  const g = new THREE.Group(), m = MAT.paint(color, { rough: 0.3 }), hy = 1.16 + 0.17 * H;
  const prof: [number, number][] = []; for (let i = 0; i <= 22; i++) { const a = (i / 22) * (Math.PI / 2); prof.push([Math.max(0.0005, Math.sin(a) * 0.196) * H, Math.cos(a) * 0.158 * H]); }
  prof.push([0.218 * H, -0.006 * H], [0.219 * H, -0.013 * H], [0.194 * H, -0.012 * H]);
  const dome = turned(prof, m);
  (m as THREE.Material).side = THREE.DoubleSide;
  const peak = lumpMesh([{ at: [0, -0.008 * H, 0.185 * H], r: [0.12 * H, 0.01 * H, 0.075 * H] }], m, 0.008), ridge = lumpMesh([{ at: [0, 0.142 * H, -0.08 * H], to: [0, 0.142 * H, 0.08 * H], r: 0.018 * H, r1: 0.018 * H }], m, 0.008);
  g.add(dome, peak, ridge); g.rotation.x = -0.06; hang(p, "head", g, [0, hy + 0.098 * H, -0.012]);
};
/** Round or square spectacles. */
export const glasses = (p: P, color = "#1a1411", H = 1) => {
  const m = MAT.paint(color), hy = 1.16 + 0.17 * H, g = new THREE.Group();
  for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.049 * H, 0.0048 * H, 10, 40), m); r.position.set(s * 0.063 * H, 0, 0); r.castShadow = true; g.add(r, cable([[s * 0.112 * H, 0.006, 0], [s * 0.158 * H, 0.012, -0.06 * H], [s * 0.172 * H, 0.008, -0.16 * H]], 0.004 * H, m, 20)); }
  g.add(cable([[-0.016 * H, 0.004, 0], [0, 0.013 * H, 0.006], [0.016 * H, 0.004, 0]], 0.0045 * H, m, 12)); hang(p, "head", g, [0, hy + 0.012 * H, 0.182 * H]);
};
/** Flight-director headset with a boom microphone. */
export const headset = (p: P, H = 1) => {
  const m = MAT.paint("#16181b"), hy = 1.16 + 0.17 * H, g = new THREE.Group(), pts: V3[] = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push([Math.cos(a) * 0.198 * H, Math.sin(a) * 0.225 * H, 0]); }
  g.add(cable(pts, 0.009 * H, m)); for (const s of [1, -1]) { const e = post(0.045 * H, 0.03 * H, m); e.rotation.z = Math.PI / 2; e.position.set(s * 0.196 * H, -0.005, 0); g.add(e); }
  g.add(cable([[0.19 * H, -0.03 * H, 0.02], [0.165 * H, -0.095 * H, 0.12 * H], [0.07 * H, -0.118 * H, 0.2 * H]], 0.0045 * H, m, 24), ball(0.014 * H, MAT.felt("#0b0b0c"), [0.066 * H, -0.118 * H, 0.203 * H])); hang(p, "head", g, [0, hy, -0.01]);
};
/** Hi-vis stripes round the body (give the person a "#ff7a1a" or "#c8e02a" jumper). */
export const hivis = (p: P, belly = 0.35) => {
  const m = MAT.paint("#e9ecec", { rough: 0.25 });
  for (const [y, bone] of [[0.93, "chest"], [0.8, "chest"]] as const) { const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 8, 64), m); t.rotation.x = Math.PI / 2; t.scale.set(0.15 + belly * 0.045, 0.118 + belly * 0.07 * (y < 0.9 ? 1 : 0.6), 0.42); t.castShadow = true; hang(p, bone, t, [0, y, 0.006 + belly * 0.02]); }
};
/** Something pinned or slung: an ID badge on a lanyard. */
export const badge = (p: P, belly = 0.35, card = "#f2f4f8", cord = "#1d6fb8") => {
  const z = torsoZ(0.88, belly) + 0.02, m = MAT.felt(cord);
  for (const s of [1, -1]) hang(p, "chest", cable([[0, 0, 0], [s * 0.05, 0.12, -0.02], [s * 0.075, 0.23, -0.07]], 0.0045, m, 20), [0, 0.9, z]);
  hang(p, "chest", block([0.055, 0.075, 0.005], MAT.paper(card), [0, 0, 0], 0.004), [0, 0.865, z + 0.004]);
};
