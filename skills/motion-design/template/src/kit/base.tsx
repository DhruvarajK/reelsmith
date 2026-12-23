import React from "react";
import { Img, OffthreadVideo, staticFile } from "remotion";
import type { Box, Kind, Scene, Style } from "./plan";
import { stagger, fr } from "./time";
import { Face, fit, para, Rise, widthOf } from "./type";

export type Sc<K extends Kind> = Extract<Scene, { kind: K }>;
// What every scene is given. W, H: the area it lays out in. m: its margin. box: the part that is safe to read in.
// f counts from the moment its content starts. out: the frame its text must start leaving (Infinity: it stays).
export type P<K extends Kind> = { s: Sc<K>; st: Style; f: number; W: number; H: number; m: number; end: number; out: number; box: Box; fps: number; prev?: Scene };
export type C = { end: number; out: number; fps: number };
export type When = { land: number; settled: number; ev?: Record<string, number> };

export const ex = (out: number) => (Number.isFinite(out) ? out : undefined);
export const sub = (st: Style): Face => ({ ...st.display, weight: Math.min(st.display.weight ?? 700, 560) }); // the display face, spoken quietly
export const mid = (st: Style): Face => ({ ...st.display, weight: Math.min(st.display.weight ?? 700, 640) });
export const loud = (st: Style): Face => ({ ...st.display, weight: Math.max(st.display.weight ?? 700, 800) }); // captions
export const faces = (st: Style) => [st.display, st.text, sub(st), mid(st), loud(st)];
export const isFilm = (src: string) => /\.(mp4|webm|mov|m4v|mkv)(\?.*)?$/i.test(src);
export const media = (src: string, style: React.CSSProperties, from = 0) => (isFilm(src) ? <OffthreadVideo src={staticFile(src)} startFrom={from} muted style={style} /> : <Img src={staticFile(src)} style={style} />);
export const fmt = (values: number[]) => { const d = Math.min(2, Math.max(0, ...values.map((v) => (String(v).split(".")[1] ?? "").length))); return (v: number) => v.toFixed(d); };

// A heading: one line if it fits at a fair size, otherwise two. Never off the frame.
export const head = (text: string, face: Face, width: number, size: number) => {
  const one = fit([text], face, width);
  const p = one >= size * 0.6 ? { lines: [text], size: Math.min(size, one) } : para(text, face, size * 0.62, width, 2, 0.7);
  return { ...p, h: p.lines.length * p.size * 1.02 };
};
export const Head: React.FC<{ f: number; at?: number; out?: number; text: string; face: Face; width: number; size: number; color?: string }> = ({ f, at = fr(2), out, text, face, width, size, color }) => {
  const p = head(text, face, width, size), n = text.split(" ").length, g = stagger(n);
  let seen = 0;
  return <div>{p.lines.map((l, i) => { const a = at + seen * g; seen += l.split(" ").length; return <div key={i} style={{ height: p.size * 1.02, display: "flex", alignItems: "center" }}><Rise f={f} at={a} out={out} gap={g} text={l} face={face} size={p.size} color={color} /></div>; })}</div>;
};
export const widest = (texts: string[], face: Face, size: number) => Math.max(0, ...texts.map((t) => widthOf(t, face, size)));
