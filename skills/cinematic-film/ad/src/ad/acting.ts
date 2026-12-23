import * as THREE from "three";
import type { person, Pose } from "../cine/cast";
import { ball, lumpMesh, skinOf } from "../cine/clay";
import { lerp, V3 } from "../cine/math";
import { MAT } from "../cine/surface";

// Acting helpers: hands that reach, arms on a clock, a close-up hand, sweat.
export type P = ReturnType<typeof person>;
const wet = () => new THREE.MeshPhysicalMaterial({ color: "#d9a884", transparent: true, opacity: 0.5, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 });

// where the skin is, looking from outside toward the middle of the head
const onHead = (p: P, H: number) => {
  const face = p.rig.root.children.find((m) => (m as THREE.SkinnedMesh).isSkinnedMesh && ((m as THREE.Mesh).material as THREE.MeshPhysicalMaterial).vertexColors) as THREE.Mesh;
  const s = skinOf(face), hy = 1.16 + 0.17 * H;
  return (yaw: number, up: number): V3 => {
    const a = (yaw * Math.PI) / 180, b = (up * Math.PI) / 180, d: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    let r = 0.32; while (r > 0.05 && s.dist(d[0] * r, hy + d[1] * r, d[2] * r) > 0) r -= 0.0012;
    return [d[0] * r, hy + d[1] * r, d[2] * r];
  };
};


/** Sweat on the forehead and temples. H = the person's `head` size (default 1). Returns the drops, so you can hide them later. */
export const sweat = (p: P, H = 1) => {
  const hy = 1.16 + 0.17 * H, glint = MAT.light("#fff3e0", 0.85), at = onHead(p, H), m = wet(), drops: THREE.Object3D[] = [];
  const spots: [number, number, number][] = [[-24, 42, 7], [12, 45, 8], [30, 38, 6.5], [-38, 30, 7], [2, 36, 5], [-52, 14, 6], [-15, 33, 4.5], [-47, -12, 5.5], [18, 34, 4.5]];
  for (const [y, u, r] of spots) { const b = ball(r / 1350, m); b.scale.set(1, 1.25, 0.8); const w = at(y, u), out = new THREE.Vector3(w[0], w[1] - hy, w[2]).normalize().multiplyScalar(r / 2100); b.add(ball(r / 4200, glint, [out.x, out.y + r / 3400, out.z])); p.rig.hang("head", b, w); drops.push(b); }
  return drops;
};

/** A proper close-up hand, palm down on y = 0, fingers toward -x, arm going back to +x and up. */
export const heroHand = (skin: string, sleeve: string, o: { cuff?: string; up?: number; spread?: number; left?: boolean } = {}) => {
  const g = new THREE.Group(), k = o.spread ?? 1, up = o.up ?? 0.3, L = o.left ? -1 : 1;
  const F: [number, number, number, number][] = [[-0.04, -0.034, -0.088, -0.05 * k], [-0.047, -0.012, -0.112, -0.02 * k], [-0.047, 0.011, -0.116, 0.014 * k], [-0.041, 0.033, -0.102, 0.046 * k]];
  const lumps = [
    { at: [0, 0.021, 0] as V3, r: [0.05, 0.019, 0.044] as V3 }, { at: [0.02, 0.024, 0.0] as V3, to: [0.085, 0.036, 0] as V3, r: 0.03, r1: 0.026 },
    ...F.flatMap(([x, z, x2, z2]) => { const mx = lerp(x, x2, 0.5), mz = lerp(z, z2, 0.5); return [{ at: [x, 0.021, z] as V3, to: [mx, 0.022, mz] as V3, r: 0.0125, r1: 0.0115, blend: 0.012 }, { at: [mx, 0.022, mz] as V3, to: [x2, 0.0105, z2] as V3, r: 0.0115, r1: 0.0095, blend: 0.006 }, { at: [x + 0.004, 0.032, z] as V3, r: 0.0095, blend: 0.014 }]; }),
    { at: [0.018, 0.02, 0.036] as V3, to: [-0.018, 0.017, 0.068] as V3, r: 0.0155, r1: 0.013, blend: 0.02 }, { at: [-0.018, 0.017, 0.068] as V3, to: [-0.052, 0.012, 0.074] as V3, r: 0.013, r1: 0.01, blend: 0.006 },
  ];
  const hand = lumpMesh(lumps, MAT.skin(skin, { scatter: false }), 0.0032), nail = MAT.skin(new THREE.Color(skin).lerp(new THREE.Color("#f0c9b0"), 0.45).getStyle(), { rough: 0.25 });
  g.add(hand);
  for (const [, , x, z] of F) { const n = ball(0.0068, nail, [x - 0.002, 0.0175, z]); n.scale.set(1.15, 0.4, 0.95); g.add(n); }
  const wool = MAT.wool(sleeve, { second: new THREE.Color(sleeve).multiplyScalar(0.6).getStyle() });
  if (o.cuff) g.add(lumpMesh([{ at: [0.085, 0.037, 0], to: [0.115, 0.046, 0], r: 0.036, r1: 0.038 }], MAT.felt(o.cuff), 0.005));
  g.add(lumpMesh([{ at: [0.11, 0.046, 0], to: [0.32, 0.05 + up * 0.55, 0], r: 0.045, r1: 0.058 }, { at: [0.32, 0.05 + up * 0.55, 0], to: [0.62, 0.05 + up * 1.4, 0.0], r: 0.058, r1: 0.075 }], wool, 0.009));
  g.scale.z = L;
  return g;
};

export type Arm = [number, number, number];
/** Finds the arm angles that put a hand on a world point, for a given body pose. */
export const reach = (p: P, pose: Pose, S: "L" | "R", to: V3, t = 0, seed = 1): Arm => {
  const v = new THREE.Vector3(), T = new THREE.Vector3(...to), key = S === "L" ? "armL" : "armR";
  const cost = (a: Arm) => { p.act(t, { ...pose, [key]: a }, seed); p.root.updateMatrixWorld(true); p.rig.bones[`hand${S}`].getWorldPosition(v); return v.distanceTo(T) + Math.max(0, -a[2]) * 0.01 + Math.max(0, a[2] - 140) * 0.01 + Math.max(0, Math.abs(a[1]) - 75) * 0.002; };
  let best: Arm = [40, 10, 40], c = cost(best);
  for (const r of [0, 40, 80, 110]) for (const u of [-25, 10, 45]) for (const e of [10, 50, 95]) { const a: Arm = [r, u, e], k = cost(a); if (k < c) { c = k; best = a; } }
  for (let st = 16; st > 0.4; st *= 0.6) for (let n = 0; n < 4; n++) for (let i = 0; i < 3; i++) for (const s of [st, -st]) { const a = [...best] as Arm; a[i] += s; const k = cost(a); if (k < c) { c = k; best = a; } }
  return best;
};
export const armKeys = (t: number, ks: [number, Arm][]): Arm => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const u = (t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]), e = u * u * (3 - 2 * u); return [0, 1, 2].map((j) => lerp(ks[i - 1][1][j], ks[i][1][j], e)) as Arm; }
  return ks[ks.length - 1][1];
};
