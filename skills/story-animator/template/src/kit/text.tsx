import React from "react";
import { EASE, ramp } from "./helpers";

// TEXT ON THE PICTURE: where it may sit (SAFE), how spoken words are cut into pages, and the caption
// renderer that Subtitles (stories) and AdCaptions (ads) both use.

// ── safe areas: ONE table ──
// Pixels on the shape's own frame. Text and the product stay inside top..bottom and left..right; below
// `lowFrom` the sides are narrower (the app's buttons). On 9:16 nothing that must be read sits below
// 65% of the height (y 1248): the caption, the handle and the buttons of every app cover the rest.
// `face` is the band where faces and the product belong, clear of the title above and the captions below.
// caption / title / sub are type sizes in px. Apps move their buttons: check these once a year.
export type Shape = "9:16" | "4:5" | "1:1" | "16:9";
export const SAFE = {
  "9:16": { w: 1080, h: 1920, top: 288, bottom: 1248, left: 90, right: 990, lowFrom: 840, lowLeft: 120, lowRight: 960, face: [450, 1050], caption: 78, title: 92, sub: 62 },
  "4:5": { w: 1080, h: 1350, top: 96, bottom: 1160, left: 76, right: 1004, lowFrom: 1350, lowLeft: 76, lowRight: 1004, face: [300, 900], caption: 70, title: 84, sub: 56 },
  "1:1": { w: 1080, h: 1080, top: 76, bottom: 940, left: 76, right: 1004, lowFrom: 1080, lowLeft: 76, lowRight: 1004, face: [230, 740], caption: 64, title: 78, sub: 52 },
  "16:9": { w: 1920, h: 1080, top: 64, bottom: 994, left: 116, right: 1804, lowFrom: 1080, lowLeft: 116, lowRight: 1804, face: [190, 760], caption: 66, title: 86, sub: 52 },
} as const;
export const shapeOf = (width: number, height: number): Shape => { const r = width / height; return r < 0.7 ? "9:16" : r < 0.9 ? "4:5" : r < 1.2 ? "1:1" : "16:9"; };
export type SafeArea = { top: number; bottom: number; left: number; right: number; lowFrom: number; lowLeft: number; lowRight: number; face: [number, number]; caption: number; title: number; sub: number };
// The table scaled to this film's size.
export const safeArea = (width: number, height: number): SafeArea => {
  const S = SAFE[shapeOf(width, height)], k = width / S.w;
  return { top: S.top * k, bottom: S.bottom * k, left: S.left * k, right: S.right * k, lowFrom: S.lowFrom * k, lowLeft: S.lowLeft * k, lowRight: S.lowRight * k, face: [S.face[0] * k, S.face[1] * k], caption: S.caption * k, title: S.title * k, sub: S.sub * k };
};
// The horizontal limits of the safe area at a given height (narrower low in a 9:16 frame).
export const safeX = (sa: SafeArea, y: number) => (y >= sa.lowFrom ? [sa.lowLeft, sa.lowRight] : [sa.left, sa.right]);

// ── words and pages ──
export type TimedLine = [number, number, string]; // [startFrame, endFrame, text]
export type TimedWord = { w: string; s: number; e: number; line: number };
// Word timings from line timings: each word gets time in proportion to its length.
export const wordsOf = (lines: TimedLine[]): TimedWord[] =>
  lines.flatMap(([s, e, text], li) => {
    const ws = text.split(/\s+/).filter(Boolean), weights = ws.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 2), total = weights.reduce((x, y) => x + y, 0);
    let t = s;
    return ws.map((w, i) => { const d = ((e - s) * weights[i]) / total, word = { w, s: Math.round(t), e: Math.round(t + d), line: li }; t += d; return word; });
  });

export type Page = { words: TimedWord[]; rows: TimedWord[][]; from: number; to: number };
const len = (ws: TimedWord[]) => ws.reduce((n, w) => n + w.w.length + 1, -1);
const STRONG = /[.!?:;…]["')\]]?$/, SOFT = /[,–—-]["')\]]?$/;
// The most even place to cut a run of words in two; a cut after punctuation wins when it is close.
const cut = (ws: TimedWord[]) => {
  let best = 1, score = Infinity;
  for (let i = 1; i < ws.length; i++) {
    const s = Math.abs(len(ws.slice(0, i)) - len(ws.slice(i))) - (STRONG.test(ws[i - 1].w) ? 9 : SOFT.test(ws[i - 1].w) ? 6 : 0) + (i === 1 || i === ws.length - 1 ? 3 : 0);
    if (s < score) { score = s; best = i; }
  }
  return best;
};
// Cut spoken words into caption pages.
//   chars  the most letters in a row        rows   1 or 2 rows a page
//   words  the most words on a page (3 for ad captions; leave out for sentence subtitles)
//   clauses  true: a page never crosses . ! ? : ; (ad captions). false: a page is a whole line when it fits
//   hold   frames: a pause shorter than this keeps the page up instead of blanking (default 18)
// A page never crosses a narration line, never ends one word into the next sentence, and never leaves a
// single word behind when the words can be shared out evenly.
export const paginate = (words: TimedWord[], o: { chars: number; rows?: 1 | 2; words?: number; clauses?: boolean; hold?: number }): Page[] => {
  const { chars, rows = 2, words: maxWords = Infinity, clauses = true, hold = 18 } = o;
  const rowsOf = (ws: TimedWord[]): TimedWord[][] | null => {
    if (len(ws) <= chars) return [ws];
    if (rows < 2 || ws.length < 2) return ws.length < 2 ? [ws] : null;
    const i = cut(ws), a = ws.slice(0, i), b = ws.slice(i);
    return len(a) <= chars && len(b) <= chars ? [a, b] : null;
  };
  const fit = (ws: TimedWord[]): TimedWord[][] => (ws.length <= maxWords && rowsOf(ws) ? [ws] : ws.length < 2 ? [ws] : [...fit(ws.slice(0, cut(ws))), ...fit(ws.slice(cut(ws)))]);
  const chunks: TimedWord[][] = [];
  let run: TimedWord[] = [];
  words.forEach((w, i) => {
    run.push(w);
    const next = words[i + 1];
    if (!next || next.line !== w.line || (clauses && STRONG.test(w.w))) { chunks.push(...fit(run)); run = []; }
  });
  return chunks.map((ws, i) => {
    const next = chunks[i + 1], end = ws[ws.length - 1].e;
    return { words: ws, rows: rowsOf(ws) ?? [ws], from: ws[0].s, to: next && next[0].s - end <= hold ? next[0].s : end + Math.min(hold, 10) };
  });
};

// ── the renderer ──
// Pages of words, bottom edge on `bottom` (two rows grow upward). The spoken word takes `accent` and a
// 3-frame pop (scale only: it never moves the row). Pages cut in and out; nothing fades or bounces.
export const Captions: React.FC<{
  f: number;
  pages: Page[];
  width: number;
  bottom: number; // y of the block's bottom edge
  left: number;
  right: number;
  size: number;
  font: string;
  weight?: number;
  color?: string;
  accent?: string | null; // null: no word highlight (story subtitles)
  stroke?: string | null; // outline colour; null uses a soft halo instead
  upper?: boolean;
  lineHeight?: number;
}> = ({ f, pages, width, bottom, left, right, size, font, weight = 800, color = "#ffffff", accent = "#ffd23f", stroke = "#111111", upper = false, lineHeight = 1.12 }) => {
  const page = pages.find((p) => f >= p.from && f < p.to);
  if (!page) return null;
  const live = page.words.reduce((m, w, i) => (f >= w.s ? i : m), 0), sw = size * 0.1;
  const look: React.CSSProperties = stroke
    ? { WebkitTextStroke: `${sw}px ${stroke}`, paintOrder: "stroke fill", textShadow: `0 ${sw * 0.7}px 0 ${stroke}, 0 ${sw * 1.6}px ${sw * 2}px rgba(0,0,0,0.35)` }
    : { textShadow: "0 2px 0 rgba(10,14,40,0.85), 0 0 18px rgba(10,14,40,0.9), 0 0 5px rgba(10,14,40,1)" };
  let n = -1;
  return (
    <div style={{ position: "absolute", left, width: right - left, top: 0, height: bottom, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", fontFamily: font, fontWeight: weight, fontSize: size, lineHeight, textTransform: upper ? "uppercase" : undefined, letterSpacing: upper ? size * 0.01 : 0, maxWidth: width }}>
      {page.rows.map((row, r) => (
        <div key={r} style={{ whiteSpace: "nowrap" }}>
          {row.map((w) => {
            n++;
            const on = accent !== null && n === live, pop = on ? 1 + 0.08 * (1 - EASE.arrive(ramp(f, w.s, w.s + 3))) : 1;
            return <span key={n} style={{ ...look, display: "inline-block", margin: `0 ${size * 0.16}px`, color: on ? (accent as string) : color, transform: `scale(${pop})`, transformOrigin: "50% 80%" }}>{w.w}</span>;
          })}
        </div>
      ))}
    </div>
  );
};
