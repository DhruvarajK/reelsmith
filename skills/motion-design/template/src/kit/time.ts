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
// One curve per role. Using the same symmetric ease on everything is the first thing that looks amateur.
export const EASE = {
  arrive: bezier(0.16, 1, 0.3, 1), // coming to rest: nearly all the distance at once, then a long settle
  leave: bezier(0.5, 0, 0.75, 0), // going: it never slows down on the way out
  move: bezier(0.76, 0, 0.24, 1), // A to B inside the frame, the camera
  heavy: bezier(0.5, 0, 0.08, 1), // big plates, wipes, a whole scene pushed
  snap: bezier(0.2, 0, 0, 1), // short decisive moves: a highlight, a press, a swap
  shape: bezier(0.16, 1, 0.3, 1), // a bar, a tile, a badge growing to its size: as `arrive`, and it overshoots a little in a playful or hype piece. Never text
  back: bezier(0.34, 1.56, 0.64, 1), // overshoot, for a dot or a badge only. Never text, never opacity
  even: (t: number) => t, // counters in use, playheads, drift, opacity, colour
};
export type Ease = (t: number) => number;

// The energy of the whole piece, from STYLE.energy. One decision for the film, not a dial per scene: how long
// everything takes (pace: every duration and stagger in the kit), how hard things start and stop (the curves),
// and whether shapes overshoot (pop). `sharp` is the kit as it has always been.
export type Energy = "calm" | "sharp" | "playful" | "hype";
type B4 = [number, number, number, number];
export const ENERGY: Record<Energy, { pace: number; arrive: B4; move: B4; heavy: B4; pop: number }> = {
  calm: { pace: 1.3, arrive: [0.22, 1, 0.36, 1], move: [0.65, 0, 0.35, 1], heavy: [0.6, 0, 0.2, 1], pop: 0 }, // law, wellness, luxury, editorial
  sharp: { pace: 1, arrive: [0.16, 1, 0.3, 1], move: [0.76, 0, 0.24, 1], heavy: [0.5, 0, 0.08, 1], pop: 0 }, // product, finance, tech
  playful: { pace: 0.95, arrive: [0.16, 1, 0.3, 1], move: [0.76, 0, 0.24, 1], heavy: [0.5, 0, 0.08, 1], pop: 1 }, // food, kids, consumer
  hype: { pace: 0.72, arrive: [0.12, 1, 0.2, 1], move: [0.85, 0, 0.15, 1], heavy: [0.65, 0, 0.05, 1], pop: 0.6 }, // sport, games, a launch, a sale
};
let PACE = 1, OVER = 1;
export const feel = (energy: Energy = "sharp") => {
  const k = ENERGY[energy] ?? ENERGY.sharp;
  PACE = k.pace;
  EASE.arrive = bezier(...k.arrive); EASE.move = bezier(...k.move); EASE.heavy = bezier(...k.heavy);
  EASE.shape = k.pop ? bezier(0.3, 1 + 0.36 * k.pop, 0.5, 1) : EASE.arrive;
  EASE.back = energy === "calm" ? EASE.arrive : bezier(0.34, 1.56 + 0.2 * k.pop, 0.64, 1);
  OVER = Math.max(1, ...Array.from({ length: 101 }, (_, i) => EASE.shape(i / 100)));
};
// How far past 1 `EASE.shape` goes at its furthest (1 when it does not overshoot). Divide a size by it and the
// overshoot stays inside the room the size was given.
export const over = () => OVER;

// A spring described the way a designer says it: how long it takes (response, seconds) and how much it
// bounces (0 none: text and layout, 0.15 small things, 0.3 playful). Pure: the same frame gives the same value.
export const spring = (f: number, fps: number, response = 0.5, bounce = 0) => {
  const t = Math.max(0, f / fps), w = (2 * Math.PI) / Math.max(0.01, response), z = 1 - Math.max(0, Math.min(0.5, bounce));
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

// The board's frame rate and width. Root.tsx sets them once, so every duration below is the same in
// seconds at 24, 30 or 60 fps.
let RATE = 30, SPAN = 1920;
export const stage = (fps: number, width = SPAN, energy?: Energy) => { RATE = fps; SPAN = width; if (energy !== undefined) feel(energy); };
// fr(18) = 18 frames at 30 fps, as whole frames of this board, at the pace of its energy. fx() keeps the fraction (for stagger).
export const fx = (frames30: number) => (frames30 * RATE * PACE) / 30;
export const fr = (frames30: number) => Math.max(1, Math.round(fx(frames30)));
// Durations by size of the thing: xs a dot, s a label, m a line of type, l a plate, xl the whole frame.
export const DUR = { get xs() { return fr(6); }, get s() { return fr(10); }, get m() { return fr(16); }, get l() { return fr(24); }, get xl() { return fr(36); } };
// A duration that grows with the distance travelled, in px. Long trips take longer, not faster.
export const dur = (px: number) => fr(6 + 30 * clamp01(Math.abs(px) / SPAN) ** 0.6);
// Frames between n things arriving in a row: at most 2 each and 15 for the whole row, so they overlap.
export const stagger = (n: number, each = 2, total = 15) => (n > 1 ? fx(Math.min(each, total / (n - 1))) : 0);
// The first frame at which a move looks arrived (96% there). Sound hits go here, not on the last frame.
export const rest = (ease: Ease, frames: number) => { for (let i = 0; i <= frames; i++) if (ease(i / (frames || 1)) >= 0.96) return i; return frames; };

// The frame a thing that starts at `at` looks arrived. What is attached to it (its label, value, rule) starts
// here and settles after it: nothing attached stops on the hero's own frame.
export const landed = (at: number, frames = DUR.m, ease: Ease = EASE.arrive) => at + rest(ease, frames);

// Keyframes: [[frame, value, ease into it], ...]
export const track = (f: number, ks: [number, number, Ease?][]) => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (f <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? EASE.move)(ramp(f, ks[i - 1][0], ks[i][0])));
  return ks[ks.length - 1][1];
};
// Everything lands on a beat. beat(4) = the frame of the 4th beat.
export const clock = (bpm: number, fps: number) => (beat: number) => Math.round((beat * 60 * fps) / bpm);
export const hash = (n: number, s = 0) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
