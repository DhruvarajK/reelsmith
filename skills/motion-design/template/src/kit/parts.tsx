import React from "react";
import { DUR, Ease, EASE, fr, ramp, stagger } from "./time";

// Small pieces for an `own` scene. Each takes the scene's `f`, a start frame `at`, and (to leave) `out`.

// Shows its children from one side, like a card pulled from a sleeve. `from` is the side it grows from.
export const Wipe: React.FC<{ f: number; at?: number; out?: number; dur?: number; from?: "left" | "right" | "top" | "bottom"; ease?: Ease; style?: React.CSSProperties; children?: React.ReactNode }> = ({ f, at = 0, out, dur = DUR.m, from = "left", ease = EASE.heavy, style, children }) => {
  const hid = (1 - ease(ramp(f, at, at + dur))) * 100, gone = out === undefined ? 0 : EASE.leave(ramp(f, out, out + Math.round(dur * 0.7))) * 100;
  const side = (s: string, o: string) => (from === s ? hid : from === o ? gone : 0);
  return <div style={{ ...style, clipPath: `inset(${side("bottom", "top")}% ${side("left", "right")}% ${side("top", "bottom")}% ${side("right", "left")}%)` }}>{children}</div>;
};

// A line that draws itself. Put it inside your own <svg>: <Draw f={f} at={10} d="M0 0 L100 0" stroke={style.accent} />.
export const Draw: React.FC<{ f: number; at?: number; out?: number; dur?: number; d: string; stroke: string; width?: number; ease?: Ease; cap?: "round" | "butt" | "square" }> = ({ f, at = 0, out, dur = DUR.l, d, stroke, width = 4, ease = EASE.move, cap = "round" }) => {
  const a = ease(ramp(f, at, at + dur)), o = out === undefined ? 0 : EASE.leave(ramp(f, out, out + Math.round(dur * 0.7)));
  return a <= 0 || o >= 1 ? null : <path d={d} pathLength={1} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap={cap} strokeLinejoin="round" strokeDasharray={`${a - o} 1`} strokeDashoffset={-o} />;
};

// Children arrive one after another from behind their own bottom edge. The row never takes more than half a
// second to start, however many there are.
export const Stagger: React.FC<{ f: number; at?: number; out?: number; dur?: number; each?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ f, at = 0, out, dur = fr(18), each = 2, style, children }) => {
  const kids = React.Children.toArray(children), g = stagger(kids.length, each), xg = stagger(kids.length, 1, 3);
  return (
    <div style={style}>
      {kids.map((c, i) => {
        const y = (1 - EASE.arrive(ramp(f, at + i * g, at + i * g + dur))) + (out === undefined ? 0 : EASE.leave(ramp(f, out + i * xg, out + i * xg + Math.round(dur * 0.62))));
        return <div key={i} style={{ overflow: "hidden" }}><div style={{ transform: `translateY(${y * 101}%)` }}>{c}</div></div>;
      })}
    </div>
  );
};

// Follow-through. What is attached to the hero (its label, value, rule, badge) does not stop on the hero's frame.
// Wrap it: it is not there until `lag` frames after `at` (the frame the hero starts, or `landed(at)`), then comes
// the last `by` px from the side the hero came from and settles after the hero has. Text inside keeps its own
// entrance (a Rise at at + lag). `shape`: a tile or a badge, with no entrance of its own: it grows out of that
// side, and overshoots when the piece is playful or hype. Never set it on text.
export const Follow: React.FC<{ f: number; at?: number; lag?: number; dur?: number; by?: number; from?: "left" | "right" | "top" | "bottom"; shape?: boolean; style?: React.CSSProperties; children?: React.ReactNode }> = ({ f, at = 0, lag = fr(2), dur = DUR.m, by = 24, from = "left", shape, style, children }) => {
  const p = (shape ? EASE.shape : EASE.arrive)(ramp(f, at + lag, at + lag + dur)), k = (1 - p) * by, x = from === "left" ? -k : from === "right" ? k : 0, y = from === "top" ? -k : from === "bottom" ? k : 0;
  const origin = from === "left" ? "0% 50%" : from === "right" ? "100% 50%" : from === "top" ? "50% 0%" : "50% 100%";
  return <div style={{ ...style, visibility: f < at + lag ? "hidden" : undefined, transform: p === 1 ? undefined : `translate(${x}px, ${y}px)${shape ? ` scale(${p})` : ""}`, transformOrigin: origin }}>{children}</div>;
};

// Between two colours, through OKLab: the middle keeps its strength instead of going grey (sRGB), and the hue
// does not swing on the way (OKLCH, when one end is nearly neutral). t 0 is `a`, 1 is `b`.
export const mix = (a: string, b: string, t: number) => (t <= 0 ? a : t >= 1 ? b : `color-mix(in oklab, ${b} ${Math.round(t * 1000) / 10}%, ${a})`);

// Life during a hold: one slow move in one direction, never back. For pictures, film, plates and charts.
// Type stays still.
export const Drift: React.FC<{ f: number; end: number; by?: number; origin?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ f, end, by = 0.015, origin = "50% 50%", style, children }) => (
  <div style={{ width: "100%", height: "100%", ...style, transform: `scale(${1 + by * ramp(f, 0, Math.max(1, end))})`, transformOrigin: origin }}>{children}</div>
);
