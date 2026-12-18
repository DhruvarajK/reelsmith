// The ad's clock. Do not edit per film: it reads src/timeline.json (written by voice.py) and
// beats.json (your beat sheet), and gives every variant its own frames, so a different hook
// length re-times the whole ad automatically. The same rules are used by ad_audio.py for sound.
import TIMELINE from "./timeline.json";
import BEATS_FILE from "../beats.json";
import { TimedLine, TimedWord, wordsOf } from "./kit/ad";

export const FPS = 30;
type Row = { k: string; text: string; s: number; e: number };
type BeatDef = string | Record<string, string>;
const T = TIMELINE as Record<string, Row[]>;
const BEATS = (BEATS_FILE as { tail_s?: number; voice_start_s?: number; beats: Record<string, BeatDef> });
// The narration starts this far in: 0.1 s by default, so the first word lands at once (no silent lead-in).
export const OFFSET = Math.round((BEATS.voice_start_s ?? 0.1) * FPS);
export const VARIANTS = Object.keys(T);
const fr = (sec: number) => OFFSET + Math.round(sec * FPS);

export type Timeline = ReturnType<typeof timeline>;

// Expressions: "start", "end", "<line>", "<line>.e" (line end), "<beat>", each with an optional
// "+1.2" / "-0.3" offset in seconds. A beat can be per variant: {"A": "hookA+0.1"} (absent elsewhere).
export const timeline = (variant: string) => {
  const rows = T[variant];
  if (!rows) throw new Error(`No variant "${variant}" in timeline.json (have: ${VARIANTS.join(", ")})`);
  const L: Record<string, { s: number; e: number; text: string }> = {};
  rows.forEach((r) => (L[r.k] = { s: fr(r.s), e: fr(r.e), text: r.text }));
  const durationFrames = fr(rows[rows.length - 1].e) + Math.round((BEATS.tail_s ?? 1.5) * FPS);

  const resolve = (expr: string, depth = 0): number | null => {
    const m = expr.trim().match(/^([A-Za-z0-9_]+)(\.e)?([+-]\d+(?:\.\d+)?)?$/);
    if (!m) throw new Error(`Bad time expression "${expr}"`);
    const [, name, isEnd, off] = m;
    let base: number | null;
    if (name === "start") base = 0;
    else if (name === "end") base = durationFrames;
    else if (L[name]) base = isEnd ? L[name].e : L[name].s;
    else if (BEATS.beats[name] !== undefined && depth < 8) base = beatOf(name, depth + 1);
    else if (Object.values(T).some((rs) => rs.some((r) => r.k === name))) return null; // a line of another variant
    else throw new Error(`Unknown line or beat "${name}" in "${expr}"`);
    return base === null ? null : base + Math.round(parseFloat(off ?? "0") * FPS);
  };
  const beatOf = (name: string, depth = 0): number | null => {
    const def = BEATS.beats[name];
    if (def === undefined) throw new Error(`Unknown beat "${name}"`);
    const expr = typeof def === "string" ? def : def[variant];
    return expr === undefined ? null : resolve(expr, depth);
  };
  const B: Record<string, number | null> = {};
  Object.keys(BEATS.beats).forEach((k) => (B[k] = beatOf(k)));

  const subs: TimedLine[] = rows.map((r) => [fr(r.s), fr(r.e), r.text]);
  const words: TimedWord[] = wordsOf(subs);
  // the hook is everything before the first line that every variant shares
  const firstBody = rows.find((r) => VARIANTS.every((v) => T[v].some((x) => x.k === r.k)));
  const hookEnd = firstBody ? L[firstBody.k].s : 0;
  return {
    variant, L, B, subs, words, durationFrames, hookEnd,
    at: (expr: string) => resolve(expr),
    // true once beat `name` has happened (false if this variant has no such beat)
    after: (f: number, name: string) => B[name] !== null && B[name] !== undefined && f >= (B[name] as number),
    // 0..1 progress from beat a (+da frames) to beat b (+db frames); 0 if missing
    span: (f: number, a: string, b: string | number) => {
      const fa = B[a];
      const fb = typeof b === "number" ? (fa ?? 0) + b : B[b];
      if (fa === null || fa === undefined || fb === null || fb === undefined) return 0;
      return Math.max(0, Math.min(1, (f - fa) / Math.max(1, fb - fa)));
    },
  };
};
