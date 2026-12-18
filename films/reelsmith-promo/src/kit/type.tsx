import React, { useLayoutEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import { EASE, ramp } from "./time";

// Type is the main actor. `wdth` is the variable width axis (62 narrow .. 125 wide): animating it is
// how a word can push, stretch or brace without ever being scaled out of shape.
export type Face = { family: string; weight?: number; wdth?: number; tracking?: number; caps?: boolean };
export const css = (t: Face, size: number): React.CSSProperties => ({
  fontFamily: `"${t.family}"`, fontWeight: t.weight ?? 700, fontSize: size, letterSpacing: `${t.tracking ?? -0.02}em`, textTransform: t.caps ? "uppercase" : "none",
  fontVariationSettings: t.wdth ? `"wdth" ${t.wdth}` : undefined, fontKerning: "normal", whiteSpace: "pre", lineHeight: 1,
});

// Nothing is drawn before the fonts are in, so measuring is always right. Put it around the film.
export const Type: React.FC<{ faces: Face[]; children: React.ReactNode }> = ({ faces, children }) => {
  const [ok, set] = useState(false);
  useLayoutEffect(() => {
    const h = delayRender("Loading type");
    Promise.all(faces.map((t) => document.fonts.load(`${t.weight ?? 700} 40px "${t.family}"`))).then((r) => {
      if (r.some((x) => !x.length)) throw new Error(`A font is missing. Install it from npm (@fontsource...) and import its css: ${faces.map((t) => t.family).join(", ")}`);
      set(true);
      requestAnimationFrame(() => continueRender(h));
    });
  }, []);
  return ok ? <>{children}</> : null;
};

let probe: HTMLSpanElement | null = null;
const seen = new Map<string, number>();
export const widthOf = (text: string, t: Face, size = 100) => {
  const k = `${text}|${JSON.stringify(t)}`;
  if (!seen.has(k)) {
    probe ??= document.body.appendChild(document.createElement("span"));
    Object.assign(probe.style, css(t, 100), { position: "absolute", left: "-9999px", top: "0", fontSize: "100px", lineHeight: "1" });
    probe.textContent = text;
    seen.set(k, probe.getBoundingClientRect().width / (probe.getBoundingClientRect().height / 100));
  }
  return (seen.get(k)! * size) / 100;
};
// The size at which the longest line exactly fills a width (and never exceeds a height).
export const fit = (lines: string[], t: Face, width: number, height = Infinity, leading = 0.92) => Math.min(width / Math.max(...lines.map((l) => widthOf(l, t) / 100)), height / (lines.length * leading));

// A line that arrives from behind an edge, unit by unit. The edge is the point: type slides out from
// something, it does not fade in from nowhere.
export const Reveal: React.FC<{ f: number; at: number; text: string; face: Face; size: number; by?: "line" | "word" | "letter"; gap?: number; dur?: number; from?: "below" | "above"; out?: number; color?: string; hot?: Record<string, string> }> = ({ f, at, text, face, size, by = "word", gap = 2, dur = 16, from = "below", out, color, hot }) => {
  const units = by === "line" ? [text] : by === "word" ? text.split(/(?<= )/) : [...text];
  const s = from === "below" ? 1 : -1;
  return (
    <span style={{ ...css(face, size), display: "inline-flex", color }}>
      {units.map((u, i) => {
        const a = EASE.arrive(ramp(f, at + i * gap, at + i * gap + dur)), o = out === undefined ? 0 : EASE.leave(ramp(f, out + i, out + i + dur * 0.5));
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: `${size * 0.14}px ${size * 0.04}px`, margin: `${-size * 0.14}px ${-size * 0.04}px` }}>
            <span style={{ display: "inline-block", transform: `translateY(${((1 - a) * s - o * s) * 118}%)`, color: hot?.[u.trim().replace(/[.,!?]$/, "")] }}>{u}</span>
          </span>
        );
      })}
    </span>
  );
};

// Digits that roll like an odometer. Never a number flickering through random values.
// Every wheel is as wide as the widest digit, so a counter needs a little more room than the plain number.
const wheel = (face: Face, size: number) => Math.max(...[..."0123456789"].map((d) => widthOf(d, face, size)));
export const fitCount = (digits: number, face: Face, width: number) => width / ((digits * wheel(face, 100) + Math.floor((digits - 1) / 3) * widthOf(",", face, 100)) / 100);
export const Odometer: React.FC<{ value: number; digits?: number; face: Face; size: number; color?: string }> = ({ value, digits, face, size, color }) => {
  const n = digits ?? Math.max(1, Math.floor(Math.log10(Math.max(1, value))) + 1), w = wheel(face, size);
  const cells: React.ReactNode[] = [];
  for (let p = n - 1; p >= 0; p--) {
    const unit = 10 ** p, whole = Math.floor(value / unit), below = (value % unit) / unit;
    const pos = p === 0 ? value % 10 : (whole % 10) + Math.max(0, (below - 0.9) * 10); // a wheel only turns while the one below passes 9
    if (value < unit && p > 0) continue; // no leading zeros
    cells.push(
      <span key={p} style={{ display: "inline-block", width: w, height: size * 0.8, overflow: "hidden", position: "relative" }}>
        {[0, 1].map((k) => <span key={k} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: -size * 0.1 + (k - (pos % 1)) * size * 0.95 }}>{(Math.floor(pos) + k) % 10}</span>)}
      </span>,
    );
    if (p && p % 3 === 0) cells.push(<span key={`c${p}`} style={{ position: "relative", top: -size * 0.1 }}>,</span>);
  }
  return <span style={{ ...css(face, size), display: "inline-flex", alignItems: "flex-start", height: size * 0.8, color }}>{cells}</span>;
};
