// Time and motion as pure functions of seconds. The camera samples time BETWEEN frames (that is what
// motion blur is), so nothing here may depend on the frame number, on state, or on Math.random().

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const smoother = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

export type V3 = [number, number, number];
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Seeded random 0..1 from any number of integers. Same inputs, same value, on every machine.
export const hash = (...n: number[]) => {
  let h = 2166136261;
  for (const v of n) {
    h ^= Math.floor(v * 1000) | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 1274126177);
  }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Smooth noise over time, about -1..1. Use it for wind, hands, flames: anything alive.
export const drift = (t: number, seed = 0) => {
  const i = Math.floor(t), f = smoother(t - i);
  return lerp(hash(i, seed, 7), hash(i + 1, seed, 7), f) * 2 - 1;
};
// Two octaves, for something that should feel physical instead of wavy.
export const gust = (t: number, seed = 0) => 0.72 * drift(t, seed) + 0.28 * drift(t * 2.7, seed + 31);

// Keyframes: [[seconds, value, ease?], ...]. The ease belongs to the move INTO that key.
type Ease = (t: number) => number;
export const keys = (t: number, ks: [number, number, Ease?][]) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? smoother)(ramp(t, ks[i - 1][0], ks[i][0])));
  }
  return ks[ks.length - 1][1];
};

// Something with mass that is let go at t = 0: goes 0 → 1, swings past, settles.
// hz = swings per second, damping 0..1 (0.1 rings like metal, 0.5 heavy door, 1 no overshoot).
export const settle = (t: number, hz = 2, damping = 0.3) => {
  if (t <= 0) return 0;
  const w = hz * Math.PI * 2, z = Math.min(damping, 0.999), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
// A knock at t = 0 that rings out around 0 (a struck sign, a flag after a car passes).
export const ring = (t: number, hz = 6, decay = 2.5) => (t <= 0 ? 0 : Math.sin(t * hz * Math.PI * 2) * Math.exp(-t * decay));
// Something dropped: falls under gravity from 1 to 0, with bounces. `fall` = seconds to first impact.
export const dropTo = (t: number, fall = 0.4, bounce = 0.3) => {
  if (t <= 0) return 1;
  if (t < fall) return 1 - (t / fall) ** 2;
  let at = fall, v = bounce;
  for (let i = 0; i < 4; i++) {
    const dur = 2 * fall * v, u = (t - at) / dur;
    if (u < 1) return 4 * u * (1 - u) * v * v;
    at += dur;
    v *= bounce;
  }
  return 0;
};
