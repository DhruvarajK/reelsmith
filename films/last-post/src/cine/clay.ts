import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { hash, V3 } from "./math";

// SCULPTING. Describe a character as a short list of soft lumps. They melt into ONE continuous skin
// (like pressing clay together), coloured per lump, and bend with a skeleton. No seams, no visible spheres.

export type Lump = {
  bone: string;
  at: V3; // centre, in metres, in the rest pose (world space, feet at y = 0)
  r: number | V3; // radius, or three radii for an egg
  to?: V3; // makes it a limb from `at` to `to`
  r1?: number; // the limb's radius at `to`
  color?: THREE.ColorRepresentation;
  blend?: number; // how far it melts into its neighbours, in metres (default 0.04)
  cut?: boolean; // press it IN instead (eye sockets, mouth). With a color, the hollow is that color
  hole?: boolean; // a cut that something else covers (the mouth), so skinAt() ignores it
  tilt?: V3; // rotate an egg, degrees
  grip?: number; // how far away it still drags the skin when its bone moves, in metres (default about 0.03)
};
export type Bones = Record<string, { at: V3; parent?: string }>;

export class Rig {
  root = new THREE.Group();
  bones: Record<string, THREE.Bone> = {};
  private list: THREE.Bone[] = [];
  private rest: Record<string, THREE.Vector3> = {};
  private skeleton: THREE.Skeleton;
  constructor(private spec: Bones) {
    for (const [name, b] of Object.entries(spec)) {
      const bone = new THREE.Bone();
      bone.rotation.order = "YXZ";
      const p = b.parent ? spec[b.parent].at : ([0, 0, 0] as V3);
      bone.position.set(b.at[0] - p[0], b.at[1] - p[1], b.at[2] - p[2]);
      (b.parent ? this.bones[b.parent] : this.root).add(bone);
      this.bones[name] = bone;
      this.rest[name] = bone.position.clone();
      this.list.push(bone);
    }
    this.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.list);
  }
  // Rotate a bone, in degrees: x nods, y turns, z tips to the side. Optional shift in metres.
  pose(name: string, x = 0, y = 0, z = 0, shift?: V3) {
    const b = this.bones[name], d = Math.PI / 180, r = this.rest[name];
    b.rotation.set(x * d, y * d, z * d);
    b.position.set(r.x + (shift?.[0] ?? 0), r.y + (shift?.[1] ?? 0), r.z + (shift?.[2] ?? 0));
  }
  // Bend a hinge (elbow) around any axis, in degrees.
  bend(name: string, axis: V3, deg: number) {
    this.bones[name].quaternion.setFromAxisAngle(new THREE.Vector3(...axis).normalize(), (deg * Math.PI) / 180);
  }
  // Hang a rigid thing (eye, button, lantern) on a bone, positioned in the rest pose.
  hang<T extends THREE.Object3D>(bone: string, o: T, at: V3): T {
    const p = this.spec[bone].at;
    o.position.set(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
    this.bones[bone].add(o);
    return o;
  }
  // Sculpt lumps and bind them to this skeleton. Call once per material (coat, skin, hair).
  // cell = detail size in metres: 0.02 a coat, 0.008 a face.
  sculpt(lumps: Lump[], material: THREE.Material, cell = 0.015) {
    const g = carve(lumps, cell, this.list.map((b) => Object.keys(this.bones).find((k) => this.bones[k] === b)!));
    const m = new THREE.SkinnedMesh(g, material);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    this.root.add(m);
    m.bind(this.skeleton, new THREE.Matrix4());
    return m;
  }
}

// The same sculpting without a skeleton: rocks, bread, clouds, pillows.
export const lumpMesh = (lumps: Omit<Lump, "bone">[], material: THREE.Material, cell = 0.02) => {
  const m = new THREE.Mesh(carve(lumps.map((l) => ({ ...l, bone: "" })), cell, [""]), material);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * h * k) / 6;
};

// The skin of a sculpted mesh as numbers: how far (x, y, z) is outside it (negative = inside), and its colour.
export type Skin = { dist: (x: number, y: number, z: number) => number; tint: (x: number, y: number, z: number) => V3 };
export const skinOf = (m: THREE.Mesh) => m.geometry.userData.skin as Skin;

const carve = (lumps: Lump[], cell: number, boneNames: string[]) => {
  const L = lumps.map((l) => {
    const r: V3 = typeof l.r === "number" ? [l.r, l.r, l.r] : l.r;
    const q = l.tilt ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...(l.tilt.map((d) => (d * Math.PI) / 180) as V3))).invert() : null;
    return { ...l, r, q, k: l.blend ?? 0.04, r1: l.r1 ?? r[0], c: new THREE.Color(l.color ?? 0xffffff), b: Math.max(0, boneNames.indexOf(l.bone)) };
  });
  const v = new THREE.Vector3();
  const dist = (l: (typeof L)[number], x: number, y: number, z: number) => {
    const [ax, ay, az] = l.at;
    if (l.to) {
      const bx = l.to[0] - ax, by = l.to[1] - ay, bz = l.to[2] - az, px = x - ax, py = y - ay, pz = z - az;
      const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
      return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (l.r[0] + (l.r1 - l.r[0]) * h);
    }
    v.set(x - ax, y - ay, z - az);
    if (l.q) v.applyQuaternion(l.q);
    const [rx, ry, rz] = l.r, k0 = Math.hypot(v.x / rx, v.y / ry, v.z / rz), k1 = Math.hypot(v.x / (rx * rx), v.y / (ry * ry), v.z / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
  const solid = L.filter((l) => !l.cut), cuts = L.filter((l) => l.cut), whole = cuts.filter((l) => !l.hole);
  const field = (x: number, y: number, z: number, press = cuts) => {
    let d = 1e9;
    for (const l of solid) d = d === 1e9 ? dist(l, x, y, z) : smin(d, dist(l, x, y, z), l.k);
    for (const l of press) d = -smin(-d, dist(l, x, y, z), l.k);
    return d;
  };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const l of solid) for (const p of l.to ? [l.at, l.to] : [l.at]) for (let a = 0; a < 3; a++) {
    const R = Math.max(...l.r, l.to ? l.r1 : 0) + cell * 2 + l.k * 0.4;
    lo[a] = Math.min(lo[a], p[a] - R); hi[a] = Math.max(hi[a], p[a] + R);
  }
  const n = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / cell) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const B = cuts.length ? new Float32Array(F.length) : F; // the body before anything was pressed in
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell, n = id(i, j, k);
    let d = (B[n] = field(x, y, z, []));
    for (const l of cuts) d = -smin(-d, dist(l, x, y, z), l.k);
    F[n] = d;
  }
  // surface nets: one point in every cell the skin passes through, joined up into quads
  const at = new Int32Array(F.length).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let cnt = 0, sx = 0, sy = 0, sz = 0;
    const c = (a: number) => F[id(i + (a & 1), j + ((a >> 1) & 1), k + ((a >> 2) & 1))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const f0 = c(a), f1 = c(a | bit);
      if (f0 < 0 === f1 < 0) continue;
      const u = f0 / (f0 - f1);
      sx += (a & 1) + (bit === 1 ? u : 0); sy += ((a >> 1) & 1) + (bit === 2 ? u : 0); sz += ((a >> 2) & 1) + (bit === 4 ? u : 0); cnt++;
    }
    if (cnt) { at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / cnt) * cell, lo[1] + (j + sy / cnt) * cell, lo[2] + (k + sz / cnt) * cell); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f0 = F[id(i, j, k)] < 0;
    for (const [di, dj, dk, a, b, c] of [[1, 0, 0, id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j - 1, k)], [0, 1, 0, id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k - 1)], [0, 0, 1, id(i - 1, j - 1, k), id(i, j - 1, k), id(i - 1, j, k)]]) {
      if (f0 === F[id(i + di, j + dj, k + dk)] < 0) continue;
      const A = at[a], B = at[b], C = at[c], D = at[id(i, j, k)];
      if (f0) idx.push(A, B, D, A, D, C); else idx.push(A, D, B, A, C, D);
    }
  }
  const V = pos.length / 3, nor = new Float32Array(V * 3), col = new Float32Array(V * 3), si = new Uint16Array(V * 4), sw = new Float32Array(V * 4);
  const e = cell * 0.5, soft = Math.max(0.02, cell * 1.5);
  const thin = new Float32Array(V * 2);
  const tint = (x: number, y: number, z: number, press = cuts): V3 => {
    let w0 = 0;
    const rgb: V3 = [0, 0, 0];
    for (const l of solid) { const w = Math.exp(-Math.max(0, dist(l, x, y, z)) / (soft * 0.35)); w0 += w; rgb[0] += l.c.r * w; rgb[1] += l.c.g * w; rgb[2] += l.c.b * w; }
    for (let a = 0; a < 3; a++) rgb[a] /= w0 || 1;
    for (const l of press) if (l.color !== undefined) { const w = Math.exp(-Math.max(0, Math.abs(dist(l, x, y, z)) - cell * 0.25) / (cell * 0.15)); rgb[0] += (l.c.r - rgb[0]) * w; rgb[1] += (l.c.g - rgb[1]) * w; rgb[2] += (l.c.b - rgb[2]) * w; }
    return rgb;
  };
  for (let q = 0; q < V; q++) {
    const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
    v.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    nor.set([v.x, v.y, v.z], q * 3);
    // how thick the body is under this point: walk inward until out the other side
    let deep = cell * 1.5;
    for (; deep < 0.06; deep += cell) {
      const i = Math.round((x - v.x * deep - lo[0]) / cell), j = Math.round((y - v.y * deep - lo[1]) / cell), k = Math.round((z - v.z * deep - lo[2]) / cell);
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz || B[id(i, j, k)] > 0) break;
    }
    const s = Math.max(0, Math.min(1, (deep - 0.014) / 0.034));
    thin.set([1 - s * s * (3 - 2 * s), deep], q * 2);
    const best = new Map<number, number>();
    for (const l of solid) {
      const d = dist(l, x, y, z);
      best.set(l.b, Math.max(best.get(l.b) ?? 0, Math.exp(-Math.max(0, d) / (l.grip ?? soft * 1.6))));
    }
    col.set(tint(x, y, z), q * 3);
    const top = [...best].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0);
    top.forEach(([b, w], a) => { si[q * 4 + a] = b; sw[q * 4 + a] = w / sum; });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  g.setAttribute("thin", new THREE.BufferAttribute(thin, 2));
  g.setIndex(idx);
  g.userData.skin = { dist: (x, y, z) => field(x, y, z, whole), tint: (x, y, z) => tint(x, y, z, whole) } satisfies Skin;
  return g;
};

// An eye that looks and blinks. look(x, y): -1..1 (x to the character's left, y up). open: 0..1.
export const eye = (r: number, iris: THREE.ColorRepresentation, lid: THREE.Material, white: THREE.ColorRepresentation = "#e9e2d6") => {
  const g = new THREE.Group(), ball = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: white, roughness: 0.32, specularIntensity: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }), I = { value: new THREE.Color(iris) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uIris = I;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvE = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vE; uniform vec3 uIris;").replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 e = normalize(vE); float a = acos(clamp(e.z, -1., 1.)), th = atan(e.y, e.x);
        float fib = .82 + .18 * sin(th * 23. + sin(th * 7.) * 2.) * smoothstep(.28, .45, a);          // fibres
        vec3 ir = uIris * fib * mix(.75, 1.35, smoothstep(.26, .52, a)) * mix(1., .22, smoothstep(.5, .62, a)); // dark ring
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.95, .8, .74), smoothstep(.75, 1.4, a)), ir, 1. - smoothstep(.6, .65, a));
        diffuseColor.rgb = mix(vec3(.004), diffuseColor.rgb, smoothstep(.26, .29, a)); }`);
  };
  m.customProgramCacheKey = () => "eye-v1";
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m));
  lid.side = THREE.DoubleSide;
  // Lids are bent skins with a real edge. They meet in two corners, so the opening is an almond, not a circle.
  const CORNER = 1.13, NA = 36, ROWS = 12, SEAM = -0.06;
  const half = (up: boolean) => {
    const geo = new THREE.BufferGeometry(), P = new Float32Array((NA + 1) * ROWS * 3), N = new Float32Array(P.length), idx: number[] = [], sg = up ? 1 : -1, R = r * (up ? 1.09 : 1.075);
    for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < NA; i++) {
      const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1;
      if (up) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    geo.setIndex(idx);
    const h = new THREE.Mesh(geo, lid);
    h.castShadow = up; // light from below must still reach the eye: that glint is what keeps a face alive
    h.frustumCulled = false;
    let was = "";
    // edge: how high the middle of the lid's edge sits (radians above the eye's centre)
    return Object.assign(h, { bend(edge: number, slant: number) {
      const k = `${edge.toFixed(4)}|${slant.toFixed(4)}`;
      if (k === was) return;
      was = k;
      for (let i = 0; i <= NA; i++) {
        const f = (i / NA - 0.5) * 4, open = Math.pow(Math.max(0, Math.cos((Math.min(Math.abs(f), CORNER) / CORNER) * (Math.PI / 2))), 0.75);
        const e = SEAM - sg * 0.03 + (edge - SEAM) * open + slant * Math.sin(f) * open;
        for (let j = 0; j < ROWS; j++) {
          const u = Math.max(0, j - 2) / (ROWS - 3), el = e + sg * (j < 2 ? 0.015 * (1 - j) : 0.05 + (1.45 - sg * e) * u), rr = j === 0 ? r * 0.99 : j === 1 ? (r + R) / 2 + r * 0.01 : R;
          const x = Math.sin(f) * Math.cos(el), y = Math.sin(el), z = Math.cos(f) * Math.cos(el), q = (j * (NA + 1) + i) * 3;
          P.set([x * rr, y * rr, z * rr], q);
          // the edge faces the other lid, the rest faces out
          const w = [1.4, 0.9, 0.25][j] ?? 0, tx = -Math.sin(f) * Math.sin(el), ty = Math.cos(el), tz = -Math.cos(f) * Math.sin(el), o = j === 0 ? 0.3 : 1;
          const nx = x * o - sg * tx * w, ny = y * o - sg * ty * w, nz = z * o - sg * tz * w, l = Math.hypot(nx, ny, nz);
          N.set([nx / l, ny / l, nz / l], q);
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    } });
  };
  const top = half(true), bot = half(false);
  g.add(ball, top, bot);
  g.traverse((o) => { o.receiveShadow = true; });
  return Object.assign(g, {
    // slant: tips the upper lid, degrees. Sadness drops the outer corner, anger the inner one.
    set(lookX: number, lookY: number, open = 0.75, squint = 0, slant = 0) {
      ball.rotation.set(-lookY * 0.45, lookX * 0.6, 0);
      // the upper lid rides with the gaze, as a real one does
      top.bend(open * 0.95 + lookY * 0.2 * open - 0.12, (slant * Math.PI) / 180);
      bot.bend(-0.05 - 0.57 * Math.min(1, open * 1.3) + squint * 0.4, 0);
    },
  });
};
// Blinks: 1 open, 0 shut. People blink when the eyes jump or a thought ends; pass those moments.
export const blinkAt = (t: number, moments: number[]) => Math.min(1, ...moments.map((m) => { const u = t - m; return u < 0 || u > 0.3 ? 1 : u < 0.09 ? 1 - u / 0.09 : u < 0.13 ? 0 : (u - 0.13) / 0.17; }));

// ── set building ──
const solid = <M extends THREE.Mesh>(m: M, at: V3 = [0, 0, 0]): M => { m.position.set(...at); m.castShadow = m.receiveShadow = true; return m; };
// Nothing real has a razor edge, so boxes come with a small bevel that catches the light.
export const block = (size: V3, mat: THREE.Material, at?: V3, edge = 0.01) => solid(new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.min(edge, Math.min(...size) * 0.45)), mat), at);
export const post = (r: number, h: number, mat: THREE.Material, at?: V3, top = r) => solid(new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, 32, 4), mat), at);
export const ball = (r: number, mat: THREE.Material, at?: V3) => solid(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), mat), at);
export const turned = (profile: [number, number][], mat: THREE.Material, at?: V3) => solid(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64), mat), at); // bowls, bottles, lamps
export const cable = (pts: V3[], r: number, mat: THREE.Material, seg = 64) => solid(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10), mat));
export const ground = (size: number, mat: THREE.Material, height: (x: number, z: number) => number, center: V3 = [0, 0, 0], seg = 220) => {
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // finer near the centre, coarser toward the horizon
    const s = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) / (size / 2), 2.2) * (size / 2);
    const x = s(p.getX(i)) + center[0], z = s(p.getZ(i)) + center[2];
    p.setXYZ(i, x, height(x, z) + center[1], z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
};
// Copies of one shape. place(i, o) sets position/rotation/scale of copy i; call again in update() to move them.
export const crowd = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, place: (i: number, o: THREE.Object3D) => void) => {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  m.frustumCulled = false;
  const set = (fn: (i: number, o: THREE.Object3D) => void) => {
    for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(i, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  };
  set(place);
  return Object.assign(m, { set });
};
// Falling snow, rain, dust, ash or petals in a box of air around the action.
export const falling = (n: number, mat: THREE.Material, box: { center: V3; size: V3 }, o: { size?: number; speed?: number; wind?: V3; sway?: number; stretch?: number } = {}) => {
  const { size = 0.012, speed = 0.9, wind = [0.5, 0, 0.1], sway = 0.15, stretch = 1 } = o, [sx, sy, sz] = box.size;
  const m = crowd(new THREE.IcosahedronGeometry(1, 1), mat, n, () => {});
  const wrap = (v: number, s: number) => ((v % s) + s) % s - s / 2;
  return Object.assign(m, {
    // keepOff: the camera's position, so no flake lands on the lens
    fall(t: number, keepOff?: V3, clear = 1.1) {
      m.set((i, q) => {
        const v = 0.6 + 0.8 * hash(i, 4), s = size * (0.4 + 0.9 * hash(i, 5) ** 2), ph = hash(i, 6) * 9;
        q.position.set(box.center[0] + wrap(hash(i, 1) * sx + wind[0] * v * t + sway * Math.sin(t * 1.3 * v + ph), sx), box.center[1] + wrap(hash(i, 2) * sy - speed * v * t, sy), box.center[2] + wrap(hash(i, 3) * sz + wind[2] * v * t + sway * Math.cos(t * 1.1 * v + ph), sz));
        const k = keepOff ? Math.min(1, Math.max(0, Math.hypot(q.position.x - keepOff[0], q.position.y - keepOff[1], q.position.z - keepOff[2]) / clear - 1) * 4) : 1;
        q.scale.set(s * k, s * stretch * k, s * k);
      });
    },
  });
};

// A model from public/models (made with Sculta or by the user). `dress` swaps materials by name.
export const prop = async (file: string, dress: Record<string, THREE.Material> = {}) => {
  const g = (await new GLTFLoader().loadAsync(staticFile(`models/${file}`))).scene;
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    const name = (m.material as THREE.Material).name;
    if (dress[name]) m.material = dress[name];
  });
  return g;
};
