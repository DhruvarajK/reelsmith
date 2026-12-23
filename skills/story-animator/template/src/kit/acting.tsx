import React from "react";
import { EASE, clamp01, lerp, onTwos, ramp } from "./helpers";
import { useUid } from "./cinema";

// ACTING. You write WHAT the character does and WHEN (poses on beats); these helpers add what an
// animator adds by hand: the eyes go first and the arms last, a small move the other way before a big
// one, one settle, feet that stay planted, a tail that follows. Every function is a pure function of the
// frame, so any frame renders on its own. Rules and numbers: references/motion-and-acting.md.
export { EASE, onTwos };

// 0 → 1 with weight, `f` frames after it starts. `response` = seconds to get there. `bounce`: 0 for
// layout and type, 0.15 small things, 0.3 playful, above 0.4 only for a toy. Opacity and colour never bounce.
export const spring = (f: number, fps = 30, response = 0.4, bounce = 0) => {
  if (f <= 0) return 0;
  const t = f / fps, w = (2 * Math.PI) / response, z = Math.min(0.999, 1 - bounce), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

// ── poses on beats ──
// A pose is a plain object of numbers (and a mood, a look): whatever your character takes.
//   const p = pose(f, [[0, SIT], [t.B.see, { ...SIT, look: [1, -0.4], mood: "o" }, { antic: 4 }], [t.B.jump, LEAP, { dur: 8 }]]);
// At each key the parts leave in order: eyes, look and mood at once, the head 3 frames later, the body 5,
// arms, tail and everything loose 8. Each part first goes a little the other way (`antic` frames, default
// 3; 0 for none), can wait there (`hold` frames, the beat before a payoff), then moves in `dur` frames
// (default 10) and settles once. A key at a beat this variant does not have is skipped.
export type PoseOpts = { antic?: number; hold?: number; dur?: number; bounce?: number };
type PoseVal = number | string | boolean | number[] | undefined;
const partDelay = (key: string) => (/^(eye|look|lid|brow|blink|mood|mouth)/i.test(key) ? 0 : /^(head|neck|nod|tilt|turn|facing)/i.test(key) ? 3 : /^(body|lean|squash|lift|sit|crouch|x$|y$|hip|chest|twist)/i.test(key) ? 5 : 8);
export function pose<T extends Record<string, PoseVal>>(f: number, keys: [number | null | undefined, Partial<T>, PoseOpts?][], fps = 30): T {
  const ks = keys.filter((k): k is [number, Partial<T>, PoseOpts?] => typeof k[0] === "number" && Number.isFinite(k[0]));
  const out: Record<string, PoseVal> = {};
  const names = new Set<string>();
  ks.forEach(([, p]) => Object.keys(p).forEach((n) => names.add(n)));
  for (const name of names) {
    const lag = partDelay(name), eyes = lag === 0;
    // the value of this part at frame g, counting only the first n keys
    const at = (g: number, n: number): PoseVal => {
      let i = n - 1;
      while (i >= 0 && (ks[i][1][name] === undefined || ks[i][0] + lag > g)) i--;
      if (i < 0) { const first = ks.find(([, p]) => p[name] !== undefined); return first ? first[1][name] : undefined; }
      const [k0, p, o = {}] = ks[i], to = p[name], start = k0 + lag;
      if (i === 0 || typeof to === "string" || typeof to === "boolean") return to;
      const from = at(start, i), antic = eyes ? 0 : o.antic ?? 3, hold = eyes ? 0 : o.hold ?? 0, dur = eyes ? Math.min(3, o.dur ?? 3) : o.dur ?? 10, u = g - start;
      const prog = u < antic + hold ? -0.08 * Math.sin((Math.PI / 2) * Math.min(1, u / Math.max(1, antic))) * (antic ? 1 : 0) : lerp(antic ? -0.08 : 0, 1, eyes ? ramp(u, 0, dur) : spring(u - antic - hold, fps, (dur / fps) * 1.15, o.bounce ?? 0.22));
      const mixv = (a: number, b: number) => a + (b - a) * prog;
      if (typeof to === "number") return typeof from === "number" ? mixv(from, to) : to;
      if (Array.isArray(to)) return Array.isArray(from) ? to.map((v, j) => mixv(from[j] ?? v, v)) : to;
      return to;
    };
    out[name] = at(f, ks.length);
  }
  return out as T;
}

// ── paths through space ──
// A hop or a throw from `from` to `to` between frames a and b, `height` px above the straight line at the
// top. Returns where it is and the angle of travel (degrees) for leaning into the arc.
export const arc = (f: number, a: number, b: number, from: [number, number], to: [number, number], height: number) => {
  const u = ramp(f, a, b), x = lerp(from[0], to[0], u), y = lerp(from[1], to[1], u) - 4 * height * u * (1 - u);
  const vy = (to[1] - from[1]) - 4 * height * (1 - 2 * u), vx = to[0] - from[0];
  return { x, y, angle: u <= 0 || u >= 1 ? 0 : (Math.atan2(vy, Math.abs(vx) || 1) * 180) / Math.PI * (vx < 0 ? -1 : 1), u, lift: 4 * height * u * (1 - u) };
};

// A walk from x = `from` to x = `to` starting at frame `at`, with feet that stay planted.
// `step` = frames per step: 12 natural, 16 a stroll, 6-8 hurried, 4 a run. `stride` = px per step.
// Returns the body's x, its bob (px, up is negative: lowest with both feet down, highest as the legs
// pass), and each foot as an offset from the body with its lift. Pass `l` and `r` to the cast's feet.
export type Foot = { x: number; lift: number };
export const walk = (f: number, o: { at?: number; from: number; to: number; stride?: number; step?: number; bob?: number; lift?: number }) => {
  const { at = 0, from, to, stride = 70, step = 12 } = o, D = Math.abs(to - from), dir = to >= from ? 1 : -1;
  const steps = Math.max(2, Math.round(D / stride) + 1), s = D / (steps - 1), u = Math.max(0, Math.min(steps, (f - at) / step));
  // the body covers half a stride in the first and the last step, a whole one in between
  const body = (v: number) => (v <= 1 ? (v * s) / 2 : v >= steps - 1 ? D - ((steps - v) * s) / 2 : s / 2 + (v - 1) * s);
  const j = Math.min(steps - 1, Math.floor(u)), p = u - j, sw = EASE.move(p) * 0.6 + p * 0.4;
  // where a foot stands after n steps: the one that just swung is half a stride ahead of the body
  const stand = (n: number, swung: boolean) => (n <= 0 ? 0 : n >= steps ? D : body(n) + (swung ? s / 2 : -s / 2));
  const foot = (first: boolean): Foot => {
    const swings = (j % 2 === 0) === first, a = stand(j, !swings), b = stand(j + 1, swings);
    const w = swings ? lerp(a, b, sw) : a;
    return { x: (w - body(u)) * dir, lift: swings && u < steps ? Math.sin(Math.PI * p) * (o.lift ?? s * 0.22) : 0 };
  };
  const moving = f >= at && u < steps;
  return { x: from + dir * body(u), bob: moving ? -Math.sin(Math.PI * p) * (o.bob ?? s * 0.07) : 0, l: foot(true), r: foot(false), dir, moving, done: u >= steps, end: at + steps * step, phase: u };
};

// Things that follow: a tail, ears, a scarf, hair. Segment i does what the lead did `lag` frames earlier
// for each step along it. `drive` is the lead's motion as a function of the frame.
//   const sway = chain(f, 5, 3, (g) => 14 * Math.sin(g * 0.12));   // 5 values, root first
export const chain = (f: number, n: number, lagFrames: number, drive: (g: number) => number) => Array.from({ length: n }, (_, i) => drive(f - i * lagFrames));

// Squash (s > 0: shorter and wider) and stretch (s < 0) that keep the volume. Apply at the feet.
export const squash = (s: number) => {
  const sy = Math.max(0.4, 1 - s), sx = 1 / Math.sqrt(sy);
  return { sx, sy, transform: `scale(${sx.toFixed(4)} ${sy.toFixed(4)})` };
};

// A smear for a move too fast to read: above about 4% of the frame width per frame a shape strobes.
// Give the move per frame (px) and the frame width; put the transform on the moving thing, at its centre.
// It stretches along the travel and trails backward. `on` is false for slower moves.
export const smear = (vx: number, vy: number, frameWidth: number, size = 100) => {
  const v = Math.hypot(vx, vy), on = v > frameWidth * 0.04;
  if (!on) return { on, transform: "" };
  const k = 1 + Math.min(1.6, (v * 0.6) / size), a = (Math.atan2(vy, vx) * 180) / Math.PI, back = (-(k - 1) * size) / 2;
  return { on, transform: `rotate(${a.toFixed(1)}) translate(${back.toFixed(1)} 0) scale(${k.toFixed(3)} ${(1 / Math.sqrt(k)).toFixed(3)}) rotate(${(-a).toFixed(1)})` };
};

// ── older helpers, still good ──
// The state at frame f from keyed states [[frame, state], ...], and how many frames ago it changed.
export function keyed<T>(f: number, keys: [number | null | undefined, T][]): { state: T; since: number; prev: T } {
  let state = keys[0][1], prev = keys[0][1], at = -1e9;
  for (const [k, s] of keys) {
    if (k === null || k === undefined || f < k) continue;
    if (k >= at) { prev = state; state = s; at = k; }
  }
  return { state, prev, since: f - at };
}

// A take on one beat: anticipation (a small squash), the hit (a stretch, the new face), one settle.
// Returns { squash, lift, faceSwitched }; feed squash to squash(). pose() does this for whole poses.
export const take = (f: number, at: number | null | undefined, amount = 1, opts: { antic?: number; settle?: number } = {}) => {
  if (at === null || at === undefined || f < at) return { squash: 0, lift: 0, faceSwitched: false };
  const antic = opts.antic ?? 4, t = f - at;
  if (t < antic) return { squash: 0.3 * amount * Math.sin((Math.PI / 2) * (t / antic)), lift: 0, faceSwitched: false };
  const s = 1 - spring(t - antic, 30, 0.38, 0.4);
  return { squash: -0.26 * amount * s, lift: 26 * amount * Math.max(0, s), faceSwitched: true };
};

// Offset a part's timing so it follows the lead. Pass the result where you would pass f for that part.
export const lag = (f: number, frames: number) => f - frames;

// Overlapping action: 0..1 progress of a second move that starts when the hero move [a, b] is part-way done.
export const follow = (f: number, a: number, b: number, startAt = 0.4, stretch = 1.2) => {
  const s = a + (b - a) * startAt;
  return clamp01((f - s) / ((b - a) * stretch || 1));
};

// Hold before a payoff: 0 until `at - hold`, then rises to 1 by `at` (a wind-up pose).
export const windUp = (f: number, at: number, hold = 10) => ramp(f, at - hold, at);

// How long text must stay to be read: 0.5 s + 0.3 s per word (frames).
export const readFrames = (text: string, fps = 30) => Math.round((0.5 + 0.3 * text.split(/\s+/).filter(Boolean).length) * fps);

// Hand-drawn line boil (an optional look): outlines redraw 12 times a second. It is an SVG filter, so it
// is slow: one character in one shot, 1-2 px, never on text. <BoilFilter id="boil" f={f} /> in <defs>.
export const BoilFilter: React.FC<{ id?: string; f: number; fps?: number; amount?: number; scale?: number }> = ({ id, f, fps = 30, amount = 2, scale = 0.012 }) => {
  const own = useUid("b"), step = Math.floor((f / fps) * 12);
  return (
    <filter id={id ?? own} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency={scale} numOctaves={2} seed={step % 97} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={amount * 2} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
};
