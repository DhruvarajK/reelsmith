import type { Pose } from "./cast";
import { clamp01, hash, lerp, V3 } from "./math";

// ACTING ON A CLOCK.
// You write WHAT the character thinks and WHEN: [[time, pose], ...]. This file supplies what an animator
// would add by hand: the eyes go first, the lids and brows a frame later, the head after three frames, the
// body after five, the arms last; a blink where the thought changes; a small move the other way before a big
// one; a head and body that overshoot a little and settle, eyes that never do. Everything is a pure function
// of seconds, so the camera can still sample time between frames.

// ── curves by role (the same four in every Reelsmith kit) ──
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const p = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 22; i++) { const v = p(x1, x2, t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return p(y1, y2, t);
};
export const EASE = {
  arrive: bezier(0.16, 1, 0.3, 1), // coming to rest: most of the way at once, long settle (a hand landing, a push-in ending)
  leave: bezier(0.5, 0, 0.75, 0), // going: never slows on the way out
  move: bezier(0.76, 0, 0.24, 1), // A to B: a dolly, a pan, a rack focus
  snap: bezier(0.2, 0, 0, 1), // a quick decisive move: a whip, a head snap
  even: (t: number) => t, // constant: a drive-by, a clock hand
};
/** 0 → 1 with weight. `response` = seconds to get there; `bounce` 0 none · 0.15 a head · 0.3 a loose arm · 0.5 a toy. */
export const spring = (t: number, response = 0.4, bounce = 0.15) => {
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = Math.min(0.999, 1 - bounce), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
/** Stop-motion time: holds each pose for `hold` frames (2 = "on twos", how Aardman shoots). Act the PUPPET on
 *  this clock and leave the camera on the real one: `p.act(twos(t), perform(twos(t), cues))`. */
export const twos = (t: number, fps = 24, hold = 2) => (Math.floor((t * fps) / hold + 1e-6) * hold) / fps;

// ── a performance ──
export type Cue = [at: number, pose: Pose | string | [string, Pose], opts?: { take?: number; blink?: boolean; dur?: number }];
type Num = "turn" | "nod" | "tilt" | "open" | "squint" | "brow" | "worry" | "smile" | "mouth" | "lean" | "twist" | "slump" | "walk" | "wind";
type Vec = "eyes" | "armL" | "armR";
const REST: Required<Omit<Pose, "squint" | "walk" | "wind">> = { turn: 0, nod: 0, tilt: 0, eyes: [0, 0], open: 0.75, brow: 0, worry: 0, smile: 0, mouth: 0, lean: 0, twist: 0, slump: 0, armL: [0, 0, 8], armR: [0, 0, 8] };
// who moves when (seconds after the cue), how long it takes, and how much it overshoots
const PART: Record<string, { lag: number; dur: number; bounce: number; keys: (Num | Vec)[] }> = {
  eyes: { lag: 0, dur: 0.09, bounce: 0, keys: ["eyes"] }, // a saccade: 2 frames, never eased in
  face: { lag: 0.04, dur: 0.26, bounce: 0, keys: ["open", "squint", "brow", "worry", "smile", "mouth"] },
  head: { lag: 0.125, dur: 0.36, bounce: 0.16, keys: ["turn", "nod", "tilt"] },
  body: { lag: 0.21, dur: 0.52, bounce: 0.1, keys: ["lean", "twist", "slump"] },
  arms: { lag: 0.27, dur: 0.48, bounce: 0.2, keys: ["armL", "armR"] },
  free: { lag: 0, dur: 0.4, bounce: 0, keys: ["walk", "wind"] },
};
const blinkShape = (u: number) => (u < 0 || u > 0.3 ? 1 : u < 0.09 ? 1 - u / 0.09 : u < 0.13 ? 0 : (u - 0.13) / 0.17);

/**
 * The pose at time t. `cues` in time order; a pose is a name from `lib` (a whole pose: anything it leaves out
 * goes back to rest), an object (only what CHANGES; the rest stays), or [name, changes].
 *   take: 0..1  a visible reaction: the head and body first go the other way for 3 frames (anticipation).
 *   blink: false  no blink on this change (a stare, a shock). By default a blink marks every change of gaze or head.
 *   dur: scales how long this change takes (2 = slow and heavy, 0.5 = startled).
 * Idle blinks come by themselves every 2.5-5 s, never inside 0.7 s of a cue. `seed` keeps two people out of step.
 */
export const perform = (t: number, cues: Cue[], lib: Record<string, Pose> = {}, seed = 1): Pose => {
  if (!cues.length) return {};
  // resolve every cue to a full target
  const full: (Pose & typeof REST)[] = [];
  for (const [, p] of cues) {
    const prev = full[full.length - 1] ?? REST;
    const named = (n: string) => { if (!lib[n]) throw new Error(`perform(): no pose called "${n}"`); return lib[n]; };
    full.push(typeof p === "string" ? { ...REST, ...named(p) } : Array.isArray(p) ? { ...REST, ...named(p[0]), ...p[1] } : { ...prev, ...p });
  }
  const out: Record<string, unknown> = {};
  for (const part of Object.values(PART)) {
    for (const k of part.keys) {
      let v = full[0][k as Num] as number | number[] | undefined;
      for (let i = 1; i < cues.length; i++) {
        const [at, , o] = cues[i], to = full[i][k as Num] as number | number[] | undefined;
        if (to === undefined) continue;
        if (v === undefined) { if (t >= at) v = to; continue; }
        const dur = part.dur * (o?.dur ?? 1), u = t - at - part.lag;
        if (u <= -0.125) continue;
        const e = part.bounce ? spring(u, dur, part.bounce) : EASE.arrive(clamp01(u / dur));
        // anticipation: 3 frames the other way, only for the parts with weight
        const pre = o?.take && part.bounce ? -0.14 * o.take * Math.sin(Math.PI * clamp01((u + 0.125) / 0.125)) * (u < 0 ? 1 : 0) : 0;
        v = Array.isArray(v) ? v.map((a, j) => lerp(a, (to as number[])[j], e + pre)) : lerp(v, to as number, e + pre);
      }
      if (v !== undefined) out[k] = v;
    }
  }
  // blinks: at a change of thought, and now and then when nothing happens
  let lid = 1;
  for (let i = 1; i < cues.length; i++) {
    const [at, , o] = cues[i], a = full[i - 1], b = full[i];
    const looked = Math.abs(a.eyes[0] - b.eyes[0]) + Math.abs(a.eyes[1] - b.eyes[1]) > 0.25 || Math.abs(a.turn - b.turn) > 12;
    if (o?.blink ?? (looked && !(b.open > 0.95))) lid = Math.min(lid, blinkShape(t - at + 0.03));
  }
  for (let n = Math.floor(t / 2.5) - 1; n <= Math.floor(t / 2.5); n++) {
    if (n < 0) continue;
    const at = n * 2.5 + hash(n, seed, 41) * 2.3;
    if (!cues.some(([c]) => Math.abs(c - at) < 0.7)) lid = Math.min(lid, blinkShape(t - at));
  }
  out.open = ((out.open as number | undefined) ?? 0.75) * lid;
  return out as Pose;
};

/** Add small moves on top of a pose (numbers add, pairs add): `add(perform(...), gesture(...), { mouth: talk(t, "owner") })`. */
export const add = (...ps: Pose[]): Pose => {
  const o: Record<string, unknown> = {};
  for (const p of ps) for (const [k, v] of Object.entries(p)) {
    const a = o[k];
    o[k] = a === undefined ? v : Array.isArray(v) ? (a as number[]).map((x, i) => x + v[i]) : (a as number) + (v as number);
  }
  return o as Pose;
};

/**
 * Where to point the eyes and the head to look at something. `head` = where the head is in the world
 * (`[x, p.eyeAt, z]`), `facing` = the body's yaw in degrees (0 faces +z), `target` = the thing looked at.
 * The eyes take the small part, the head the rest, as people do. Use it as a cue: [at("look"), gaze(...)].
 */
export const gaze = (head: V3, target: V3, facing = 0, headShare = 0.6): Pose => {
  const dx = target[0] - head[0], dy = target[1] - head[1], dz = target[2] - head[2];
  let yaw = (Math.atan2(dx, dz) * 180) / Math.PI - facing; yaw = ((yaw + 540) % 360) - 180;
  const pitch = (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI;
  const hy = Math.max(-70, Math.min(70, yaw * headShare)), hp = pitch * 0.5;
  return { turn: hy, nod: -hp, eyes: [Math.max(-1, Math.min(1, (yaw - hy) / 34)), Math.max(-1, Math.min(1, (pitch - hp) / 26))] };
};

/**
 * What a head does while its owner talks: a small nod on the stressed beats, the brows lifting with them, a
 * slow tilt. `speaking` 0..1 (from `speaking(t, who)` in an ad, or your own ramp); `energy` 0.5 calm · 1 · 2 heated.
 * A listener: `gesture(t, 0.25 * speaking(t, other), seed)` gives the small nods of someone following along.
 */
export const gesture = (t: number, speaking: number, seed = 1, energy = 1, stress?: number): Pose => {
  if (speaking <= 0) return {};
  // with a real voice: pass `stress(t, who)` (0..1 on the loud syllables) and the nods land on the words
  if (stress !== undefined) { const k = speaking * energy; return { nod: 4 * k * stress, brow: 0.28 * k * stress, tilt: 2.2 * k * Math.sin(t * 0.9 + seed * 3), turn: 1.6 * k * Math.sin(t * 0.63 + seed), lean: 1.4 * k * stress }; }
  const beat = (hz: number, s: number) => { const i = Math.floor(t * hz + hash(seed, s) * 7), u = t * hz + hash(seed, s) * 7 - i, on = hash(i, seed, s) > 0.45 ? 1 : 0; return on * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2 * (0.5 + 0.5 * hash(i, seed, s + 1)); };
  const k = speaking * energy, b = beat(2.1, 3);
  return { nod: 3.2 * k * b, brow: 0.22 * k * beat(1.3, 5), tilt: 2.2 * k * Math.sin(t * 0.9 + seed * 3), turn: 1.6 * k * Math.sin(t * 0.63 + seed), lean: 1.2 * k * b };
};

/** A library of whole faces to start from. Half of each is usually enough: `["worried", { worry: 0.4 }]`. */
export const POSES: Record<string, Pose> = {
  rest: {},
  listen: { open: 0.8, brow: 0.1, lean: 2 },
  think: { eyes: [0.5, 0.35], open: 0.7, squint: 0.2, tilt: 4, brow: -0.1 },
  hope: { open: 0.95, brow: 0.45, lean: 3, smile: 0.12 },
  happy: { smile: 0.7, open: 0.7, brow: 0.3, tilt: 3 },
  proud: { smile: 0.4, open: 0.65, nod: -5, lean: -2, brow: 0.15 },
  worried: { worry: 0.7, open: 0.85, brow: 0.2, lean: 2, smile: -0.2 },
  sad: { worry: 0.8, open: 0.55, slump: 0.5, eyes: [0, -0.5], nod: 6, smile: -0.35 },
  tired: { open: 0.4, slump: 0.6, nod: 7, brow: -0.2 },
  shock: { open: 1.1, brow: 0.9, mouth: 0.45, lean: -6, nod: -4 },
  fear: { open: 1.1, worry: 0.9, brow: 0.5, mouth: 0.25, lean: -5, twist: 0 },
  angry: { worry: -0.7, open: 0.6, squint: 0.3, brow: -0.5, lean: 5, smile: -0.4, nod: 4 },
  doubt: { brow: 0.35, squint: 0.35, tilt: -6, open: 0.6, smile: -0.1, eyes: [0.25, 0] },
  smug: { smile: 0.35, squint: 0.4, open: 0.55, tilt: 5, nod: -3 },
  wince: { open: 0.15, squint: 0.9, worry: 0.6, smile: -0.3, nod: 5, lean: -3 },
};
