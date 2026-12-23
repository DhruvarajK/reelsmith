// THE CLOCK. Do not edit per film. It reads src/timeline.json and src/lips.json (written by voice.py)
// and beats.json (your beat sheet) and turns them into frames, so nobody types a frame number and a
// re-voiced line re-times the whole film. A story has one variant, "main"; an ad has one per hook.
// The sound tools read the same files, so picture and sound cannot drift apart.
import TIMELINE from "./timeline.json";
import LIPS_FILE from "./lips.json";
import BEATS_FILE from "../beats.json";
import { TimedLine, TimedWord, wordsOf } from "./kit/text";

export const FPS = 30;
type Row = { k: string; text: string; s: number; e: number; who?: string };
type BeatDef = string | number | Record<string, string | number>;
const T = TIMELINE as unknown as Record<string, Row[]>;
const BEATS = BEATS_FILE as unknown as { tail_s?: number; voice_start_s?: number; beats?: Record<string, BeatDef> };
const LIPS = LIPS_FILE as unknown as { hz?: number; k?: Record<string, number[]> };
const DEFS = BEATS.beats ?? {};
// The narration starts this far in (beats.json "voice_start_s", default 0.1 s).
export const OFFSET = Math.round((BEATS.voice_start_s ?? 0.1) * FPS);
export const VARIANTS = Object.keys(T);
const fr = (sec: number) => OFFSET + Math.round(sec * FPS);

export type { TimedLine, TimedWord };
export type Line = { s: number; e: number; text: string; who?: string };

// A name that is not there throws at once with the names that are, instead of becoming `undefined`
// (and `f >= undefined` quietly being false for the whole film).
const strict = <V,>(kind: string, obj: Record<string, V>): Record<string, V> =>
  new Proxy(obj, {
    get: (o, key) => {
      if (typeof key !== "string" || key in o || key === "then" || key === "toJSON" || key === "$$typeof" || key === "constructor") return (o as Record<string | symbol, V>)[key as string];
      throw new Error(`No ${kind} "${key}". Known ${kind}s: ${Object.keys(o).join(", ")}`);
    },
  });
const NEVER = Infinity; // a beat or a line this variant does not have: it never happens

const cache: Record<string, Timeline> = {};
export type Timeline = ReturnType<typeof build>;
// timeline()        the story (variant "main", or the only one there is)
// timeline("B")     hook variant B of an ad
export const timeline = (variant?: string): Timeline => {
  const v = variant ?? (T.main ? "main" : VARIANTS[0]);
  return (cache[v] ??= build(v));
};

const build = (variant: string) => {
  const rows = T[variant];
  if (!rows) throw new Error(`No variant "${variant}" in timeline.json (have: ${VARIANTS.join(", ")})`);
  const everyLine = new Set(Object.values(T).flatMap((rs) => rs.map((r) => r.k)));
  const own: Record<string, Line> = {};
  rows.forEach((r) => (own[r.k] = { s: fr(r.s), e: fr(r.e), text: r.text, who: r.who }));
  const lines: Record<string, Line> = { ...own };
  everyLine.forEach((k) => { if (!lines[k]) lines[k] = { s: NEVER, e: NEVER, text: "" }; });
  const durationFrames = fr(rows[rows.length - 1].e) + Math.round((BEATS.tail_s ?? 1.5) * FPS);
  const known = () => `start, end, lines: ${[...everyLine].join(", ")}; beats: ${Object.keys(DEFS).join(", ")}`;

  // "start", "end", "<line>", "<line>.e" (its end), "<beat>", each with an optional "+1.2" / "-0.3" (seconds)
  const resolve = (expr: string, depth = 0): number => {
    const m = String(expr).trim().match(/^([A-Za-z0-9_]+)(\.e)?([+-]\d*\.?\d+)?$/);
    if (!m) throw new Error(`Bad time "${expr}". Write a name with an optional offset in seconds, like "turn+0.4" or "mon.e-0.2"`);
    const [, name, isEnd, off] = m;
    let base: number;
    if (name === "start") base = 0;
    else if (name === "end") base = durationFrames;
    else if (lines[name]) base = isEnd ? lines[name].e : lines[name].s;
    else if (DEFS[name] !== undefined && depth < 8 && !isEnd) base = beatOf(name, depth + 1);
    else throw new Error(`Unknown time "${name}" in "${expr}". Known: ${known()}`);
    return base + Math.round(parseFloat(off ?? "0") * FPS);
  };
  const beatOf = (name: string, depth = 0): number => {
    const def = DEFS[name];
    const expr = typeof def === "object" ? def[variant] : def;
    return expr === undefined ? NEVER : typeof expr === "number" ? Math.round(expr * FPS) : resolve(expr, depth);
  };
  const beats: Record<string, number> = {};
  Object.keys(DEFS).forEach((k) => (beats[k] = beatOf(k)));

  const subs: TimedLine[] = rows.map((r) => [fr(r.s), fr(r.e), r.text]);
  const words = wordsOf(subs);
  // the hook is everything before the first line that every variant shares
  const firstBody = rows.find((r) => VARIANTS.every((w) => T[w].some((x) => x.k === r.k)));
  const hookEnd = firstBody && VARIANTS.length > 1 ? own[firstBody.k].s : 0;
  const has = (name: string) => Number.isFinite(lines[name]?.s ?? beats[name] ?? NEVER);

  // ── the voice as acting ──
  const HZ = LIPS.hz ?? 30;
  const rawOpen = (f: number, who?: string) => {
    const r = rows.find((x) => (who === undefined || x.who === who) && f >= own[x.k].s && f <= own[x.k].e);
    if (!r) return 0;
    const env = LIPS.k?.[r.k], sec = (f - own[r.k].s) / FPS;
    if (env && env.length) { const p = sec * HZ, i = Math.floor(p), a = env[i] ?? 0, b = env[i + 1] ?? 0; return a + (b - a) * (p - i); }
    // not voiced yet: a stand-in that opens once per word
    const w = words.find((x) => f >= x.s && f < x.e);
    return w ? 0.25 + 0.75 * Math.abs(Math.sin((Math.PI * (f - w.s)) / Math.max(3, w.e - w.s))) * (w.e - w.s > 3 ? 1 : 0.5) : 0;
  };
  // How open the mouth is, 0..1, from the real recording. It leads the sound by 2 frames, and once the
  // mouth closes it stays closed for 2 frames (so m, b and p read). `who` picks one speaker's lines.
  const talk = (f: number, who?: string) => {
    const at = (g: number) => 0.25 * rawOpen(g - 1, who) + 0.5 * rawOpen(g, who) + 0.25 * rawOpen(g + 1, who);
    const now = at(f + 2);
    return now < 0.12 || at(f + 1) < 0.12 ? 0 : Math.min(1, now);
  };
  // 0..1, soft: rises just before this speaker's line and falls after it. For gestures and attention.
  const speaking = (f: number, who?: string) =>
    rows.reduce((m, x) => ((who === undefined || x.who === who) ? Math.max(m, Math.min((f - own[x.k].s + 6) / 6, (own[x.k].e + 8 - f) / 8, 1)) : m), 0);

  return {
    variant, durationFrames, hookEnd, subs, words,
    L: strict("line", lines), // t.L.turn.s / .e / .text  (frames)
    B: strict("beat", beats), // t.B.reveal              (frame; Infinity when this variant has no such beat)
    at: (expr: string) => resolve(expr), // t.at("turn+0.4")
    has, // t.has("shout"): this variant has that line or beat
    after: (f: number, name: string) => f >= resolve(name), // true once it has happened
    // 0..1 progress from one time to another ("reveal", "reveal+0.5"); b can also be a length in frames
    span: (f: number, a: string, b: string | number) => {
      const fa = resolve(a), fb = typeof b === "number" ? fa + b : resolve(b);
      return Number.isFinite(fa) && Number.isFinite(fb) ? Math.max(0, Math.min(1, (f - fa) / Math.max(1, fb - fa))) : 0;
    },
    talk, speaking,
  };
};
