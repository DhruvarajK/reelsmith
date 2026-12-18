// Curves and clocks. Motion design is mostly this file used with restraint.
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (f: number, a: number, b: number) => clamp01((f - a) / (b - a || 1));

// The same curves as After Effects / CSS cubic-bezier(x1, y1, x2, y2).
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const p = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 22; i++) { const v = p(x1, x2, t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return p(y1, y2, t);
};
export const EASE = {
  arrive: bezier(0.12, 0.9, 0.2, 1), // things coming in: nearly all the distance at once, then a long settle
  leave: bezier(0.7, 0, 0.9, 0.3), // things going out: never slow down on the way out
  move: bezier(0.76, 0, 0.18, 1), // A to B inside the frame, the camera
  heavy: bezier(0.5, 0, 0.08, 1), // big plates, wipes
  even: (t: number) => t, // counters, scrolls, playheads
};
type Ease = (t: number) => number;
// Keyframes: [[frame, value, ease into it], ...]
export const track = (f: number, ks: [number, number, Ease?][]) => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (f <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? EASE.move)(ramp(f, ks[i - 1][0], ks[i][0])));
  return ks[ks.length - 1][1];
};
// Everything lands on a beat. beat(4) = the frame of the 4th beat.
export const clock = (bpm: number, fps: number) => (beat: number) => Math.round((beat * 60 * fps) / bpm);
export const hash = (n: number, s = 0) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
