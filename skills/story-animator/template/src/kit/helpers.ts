import { random } from "remotion";

// Small maths helpers used by every film. Everything is a pure function of the frame number,
// so any frame renders the same on any machine (no Math.random, no Date).

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// 0 before frame a, 1 after frame b, linear in between. A beat that never happens (Infinity) gives 0.
export const ramp = (f: number, a: number, b: number) => (b > a ? clamp01((f - a) / (b - a)) : f >= a ? 1 : 0);

// ── curves by role: the same names in every Reelsmith kit ──
// The same numbers as CSS cubic-bezier(x1, y1, x2, y2). Input and output 0..1.
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const p = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 22; i++) { const v = p(x1, x2, t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return p(y1, y2, t);
};
export const EASE = {
  arrive: bezier(0.16, 1, 0.3, 1), // anything coming to rest: most of the way at once, a long settle
  leave: bezier(0.5, 0, 0.75, 0), // anything going: never slows on the way out
  move: bezier(0.76, 0, 0.24, 1), // A to B inside the frame, the camera
  snap: bezier(0.2, 0, 0, 1), // short decisive moves
  back: bezier(0.34, 1.56, 0.64, 1), // a small accent (a badge, a dot). Never text, never opacity
  even: (t: number) => t, // rotation, playheads, opacity, colour
};
export type Ease = (t: number) => number;

// The older names. New code uses EASE.
export const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eout = (t: number) => 1 - Math.pow(1 - t, 3);
export const eback = (t: number) => {
  const c1 = 1.9, c3 = c1 + 1;
  return t >= 1 ? 1 : t <= 0 ? 0 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// Seeded random in 0..1. Same seed → same number on every frame.
export const rnd = (seed: string) => random(seed);

// Gentle repeating motion for life in a held CHARACTER (breathing, a tail tip, a flame). Never on type.
export const wobble = (f: number, seed: number, speed = 1) =>
  0.6 * Math.sin(f * 0.11 * speed + seed) + 0.4 * Math.sin(f * 0.23 * speed + seed * 1.7);

// Stop-motion time: hold each pose for two frames. Act the character on onTwos(f), leave the camera on f.
export const onTwos = (f: number, hold = 2) => Math.floor(f / hold) * hold;

// ── blinks ──
// One blink: closes in 2 frames, shut for 2, opens in 3.
const BLINK = [0.55, 0.12, 0, 0, 0.35, 0.7, 0.92];
const one = (p: number) => (p < 0 || p >= BLINK.length ? 1 : BLINK[Math.floor(p)]);
// Eye openness 0..1. Blinks you place go where a thought ends or changes (`at`: frames); between them
// the eyes blink about 16 times a minute at uneven moments, sometimes twice, never near a placed blink.
export const blinks = (f: number, seed: number, at: number[] = []) => {
  let o = 1;
  for (const a of at) if (Number.isFinite(a)) o = Math.min(o, one(f - a));
  const W = 104, n = Math.floor(f / W);
  for (const w of [n - 1, n]) {
    if (w < 0 || rnd(`bs${seed}-${w}`) < 0.18) continue;
    const b = w * W + Math.floor(rnd(`bo${seed}-${w}`) * (W - 24));
    if (at.some((a) => Math.abs(a - b) < 26)) continue;
    o = Math.min(o, one(f - b));
    if (rnd(`bd${seed}-${w}`) < 0.14) o = Math.min(o, one(f - b - 10));
  }
  return o;
};
// The old metronome blink. New code uses blinks().
export const blink = (f: number, seed: number) => {
  const period = 95 + Math.floor(rnd(`blink-${seed}`) * 60);
  const p = (f + Math.floor(rnd(`blinko-${seed}`) * period)) % period;
  return p < 3 ? 1 - p / 3 : p < 6 ? (p - 3) / 3 : 1;
};

// ── colour ──
const rgb = (hex: string): [number, number, number] | null => {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const hex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
// Mix two hex colours (t = 0 gives a). Anything that is not a hex colour comes back unchanged.
export const mix = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b);
  return A && B ? hex(A.map((v, i) => lerp(v, B[i], t))) : a;
};
// A colour seen in shade: multiplied by the colour of the air (the sky, the room), never by black.
export const shadeOf = (fill: string, ambient: string, depth = 0.6) => {
  const A = rgb(fill), B = rgb(ambient);
  return A && B ? hex(A.map((v, i) => lerp(v, (v * B[i]) / 255, depth))) : fill;
};
