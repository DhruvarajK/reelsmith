import React from "react";
import { clamp01, ramp } from "./helpers";

// Acting helpers: the difference between shapes that move and characters that act.
// Every function is a pure function of the frame, so any frame renders on its own.
// See references/motion-and-acting.md for when to use each one.

// A damped spring from 0 to 1, `t` frames after it starts. damping: 1 never overshoots,
// 0.7–0.85 reads premium, 0.4–0.6 playful, under 0.3 cartoon. `freq` is how fast it moves.
export const spring = (t: number, damping = 0.6, freq = 0.32) => {
  if (t <= 0) return 0;
  const z = Math.min(damping, 0.999);
  const wd = freq * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * freq * t) * (Math.cos(wd * t) + ((z * freq) / wd) * Math.sin(wd * t));
};

// The state a character is in at frame f, from keyed states [[frame, state], ...] in time order,
// plus how many frames ago it changed (use it to play a take into the new state).
export function keyed<T>(f: number, keys: [number | null | undefined, T][]): { state: T; since: number; prev: T } {
  let state = keys[0][1], prev = keys[0][1], at = -1e9;
  for (const [k, s] of keys) {
    if (k === null || k === undefined || f < k) continue;
    if (k >= at) { prev = state; state = s; at = k; }
  }
  return { state, prev, since: f - at };
}

// A take: how a mood change or a reaction plays instead of snapping.
// anticipation (a small squash the other way) → the hit (a stretch, the new face appears) → a settle.
// Returns { squash, lift, faceSwitched }: squash > 0 squashes (wider, shorter), < 0 stretches;
// lift is a jump in pixels for the hit; faceSwitched turns true at the hit (show the new face then).
export const take = (f: number, at: number | null | undefined, amount = 1, opts: { antic?: number; settle?: number } = {}) => {
  if (at === null || at === undefined || f < at) return { squash: 0, lift: 0, faceSwitched: false };
  const antic = opts.antic ?? 4, settle = opts.settle ?? 14;
  const t = f - at;
  if (t < antic) return { squash: 0.35 * amount * Math.sin((Math.PI / 2) * (t / antic)), lift: 0, faceSwitched: false };
  const u = t - antic;
  const s = 1 - spring(u, 0.35, 0.45); // 1 → 0 with a wobble
  return { squash: -0.3 * amount * s, lift: 26 * amount * Math.max(0, s), faceSwitched: true };
};

// Offset a part's timing so it follows the lead (head leads, arms follow 2–4 frames later,
// the tail 4–8). Pass the result where you would pass f for that part.
export const lag = (f: number, frames: number) => f - frames;

// Overlapping action: a secondary move that starts when the hero move is part-way done.
// Returns 0..1 progress of the secondary move given the hero move's [a, b] and how far into it to start.
export const follow = (f: number, a: number, b: number, startAt = 0.4, stretch = 1.2) => {
  const s = a + (b - a) * startAt;
  return clamp01((f - s) / ((b - a) * stretch));
};

// Hold before a payoff: 0 until `at - hold`, then eases to 1 by `at` (wind-up), for anticipation poses.
export const windUp = (f: number, at: number, hold = 10) => ramp(f, at - hold, at);

// Hand-drawn line boil: the outlines redraw 12 times a second with a seeded jitter, so a held
// character still feels alive. Put <BoilFilter id="boil" f={f} /> in <defs> and
// filter="url(#boil)" on a group. `amount` 1–3 px at 1080 is enough; 0 turns it off.
export const BoilFilter: React.FC<{ id: string; f: number; fps?: number; amount?: number; scale?: number }> = ({ id, f, fps = 30, amount = 2, scale = 0.012 }) => {
  const step = Math.floor((f / fps) * 12);
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency={scale} numOctaves={2} seed={step % 97} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={amount * 2} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
};

// How long a line of text must stay on screen to be read: 0.5 s + 0.3 s per word (frames).
export const readFrames = (text: string, fps = 30) => Math.round((0.5 + 0.3 * text.split(/\s+/).filter(Boolean).length) * fps);
