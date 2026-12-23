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

// Life during a hold: one slow move in one direction, never back. For pictures, film, plates and charts.
// Type stays still.
export const Drift: React.FC<{ f: number; end: number; by?: number; origin?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ f, end, by = 0.015, origin = "50% 50%", style, children }) => (
  <div style={{ width: "100%", height: "100%", ...style, transform: `scale(${1 + by * ramp(f, 0, Math.max(1, end))})`, transformOrigin: origin }}>{children}</div>
);
