import type React from "react";
import { Energy, fr, stage } from "./time";
import type { Face } from "./type";

// The house style of ONE piece. Decide it from the subject, not from habit (references/design.md).
export type Style = {
  ground: string; ink: string; accent: string; second?: string; display: Face; text: Face;
  margin?: number; // of the short side, default 0.07 (ignored on 9:16, where the apps decide)
  hot?: "ink" | "bar" | "under"; // how a hot word is marked: accent ink (default), a bar wiped behind it, a rule drawn under it
  reveal?: "rise" | "track"; // how display lines arrive: from behind an edge (default), or tracking in
  energy?: Energy; // calm | sharp (default) | playful | hype: every duration, stagger and curve in the kit follows it
};
export type Enter = "cut" | "left" | "right" | "up" | "down" | "plate";
export type Box = { x: number; y: number; w: number; h: number };
export type Word = { text: string; s: number; e: number };
export type Own = { f: number; style: Style; W: number; H: number; m: number; end: number; out: number; box: Box; fps: number };
type Side = { name: string; value: string; image?: string };
type Common = {
  seconds?: number; beats?: number; until?: number; // how long: seconds, or beats of the board's BPM, or the film time it ends at
  id?: string; // names its marks: id "price" gives "price", "price.land" beside "4", "4.land"
  enter?: Enter; // cut (default). left/right/up/down: the way it TRAVELS, pushing the last scene out. plate: wipes over it
  exit?: "none" | "drop"; // drop (default before a hard cut): the text leaves, so the cut lands on an empty frame
  ground?: string; ink?: string;
  marks?: Record<string, number>; // an `own` scene's moments, seconds from its start: { land: 0.4, hit: 1.2 }
};
export type Scene = Common & (
  | { kind: "say"; lines: string[]; hot?: string[]; fill?: number; align?: "left" | "right"; place?: "top" | "middle" | "bottom"; stretch?: boolean; by?: "word" | "line" | "letter" }
  | { kind: "type"; text: string; label?: string; cps?: number }
  | { kind: "clip"; src: string; from?: number; ratio?: number; caption?: string; open?: "caret" | "full" }
  | { kind: "count"; to: number; label: string; note?: string; times?: { n: number; label: string }[]; prefix?: string; suffix?: string; decimals?: number }
  | { kind: "strip"; title: string; items: { name: string; value: number; image?: string }[]; unit: string; hot?: number }
  | { kind: "bars"; title: string; items: { name: string; value: number }[]; unit?: string; hot?: number; source?: string }
  | { kind: "demo"; image: string; ratio: number; frame?: "card" | "browser" | "phone" | "none"; steps: { at: number; x: number; y: number; zoom?: number; click?: boolean; note?: string; image?: string }[] }
  | { kind: "mark"; word: string; line?: string; url?: string; logo?: string }
  | { kind: "title"; head: string | string[]; kicker?: string; sub?: string; hot?: string[]; place?: "top" | "middle" | "bottom" }
  | { kind: "list"; items: string[]; title?: string; numbered?: boolean }
  | { kind: "quote"; text: string; by: string; role?: string; hot?: string[] }
  | { kind: "versus"; a: Side; b: Side; hot?: "a" | "b"; diff?: string; title?: string }
  | { kind: "captions"; words: Word[]; src?: string; from?: number; max?: number }
  | { kind: "own"; render: React.FC<Own> }
);
export type Kind = Scene["kind"];
export type Opt = { bpm?: number; snap?: boolean; energy?: Energy };

// Where things may be read, as fractions of the frame. 9:16 is what the apps leave free: their header on top,
// the caption and buttons over the bottom 35% and down the right side. Grounds and full clips still fill the frame.
export const SAFE = {
  "16:9": { t: 0.084, r: 0.04725, b: 0.084, l: 0.04725 },
  "1:1": { t: 0.07, r: 0.07, b: 0.07, l: 0.07 },
  "4:5": { t: 0.056, r: 0.07, b: 0.056, l: 0.07 },
  "9:16": { t: 0.135, r: 0.125, b: 0.35, l: 0.083 },
};
export const shape = (W: number, H: number): keyof typeof SAFE => (W / H > 1.2 ? "16:9" : W / H > 0.9 ? "1:1" : W / H > 0.65 ? "4:5" : "9:16");
export const safe = (W: number, H: number, margin = 0.07): Box => {
  const k = shape(W, H), s = SAFE[k], q = k === "9:16" ? 1 : margin / 0.07;
  return { x: W * s.l * q, y: H * s.t * q, w: W * (1 - (s.l + s.r) * q), h: H * (1 - (s.t + s.b) * q) };
};

export const PUSH: Enter[] = ["left", "right", "up", "down"];
// One scene's place in the film, in frames. `f` inside a scene counts from c0, when its content starts.
export type Slot = { n: number; s: Scene; from: number; len: number; enter: Enter; T: number; c0: number; exit: "none" | "drop"; out: number; end: number; tail: number };
export const XD = () => fr(11); // an exit takes about 70% of the entrance it undoes
export const slots = (scenes: Scene[], fps: number, opt: Opt = {}): Slot[] => {
  stage(fps, undefined, opt.energy);
  const beat = opt.bpm ? 60 / opt.bpm : 0, out: Slot[] = [];
  let t = 0, from = 0;
  scenes.forEach((s, i) => {
    let secs = s.until !== undefined ? s.until - t : s.beats !== undefined && beat ? s.beats * beat : s.seconds ?? 2;
    if (opt.snap && beat) secs = Math.max(1, Math.round(secs / beat)) * beat;
    const exact = s.until !== undefined || (beat > 0 && (s.beats !== undefined || !!opt.snap));
    const len = Math.max(2, exact ? Math.round((t + secs) * fps) - from : Math.round(secs * fps));
    t = exact ? t + secs : (from + len) / fps;
    const enter = i === 0 ? "cut" : s.enter ?? "cut", T = enter === "cut" ? 0 : Math.min(fr(enter === "plate" ? 20 : 18), Math.floor(len / 2)), c0 = Math.round(T * 0.4);
    out.push({ n: i + 1, s, from, len, enter, T, c0, exit: "none", out: Infinity, end: len - c0, tail: 0 });
    from += len;
  });
  out.forEach((o, i) => {
    const nx = out[i + 1], joined = !!nx && nx.s.kind === "clip" && nx.s.open === "caret" && o.s.kind === "type";
    o.tail = nx && nx.T ? nx.T : 0;
    o.exit = o.s.exit ?? (nx && nx.enter === "cut" && !joined ? "drop" : "none");
    if (o.exit === "drop") o.out = Math.max(0, o.end - 1 - XD() - fr(3));
  });
  return out;
};
