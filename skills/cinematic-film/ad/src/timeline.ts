// The film's clock. Reads src/timeline.json and src/lips.json (written by voice.py) and beats.json. Don't edit per film.
import TL from "./timeline.json";
import LIPS from "./lips.json";
import BEATS from "../beats.json";
export const FPS = 24;
export type Row = { k: string; who?: string; text: string; s: number; e: number };
const F = BEATS as unknown as { voice_start_s?: number; tail_s?: number; beats: Record<string, string | number> };
const OFF = F.voice_start_s ?? 0.1;
export const ROWS: Row[] = (TL as unknown as { main: Row[] }).main.map((r) => ({ ...r, s: r.s + OFF, e: r.e + OFF }));
const L = Object.fromEntries(ROWS.map((r) => [r.k, r]));
export const TOTAL = ROWS[ROWS.length - 1].e + (F.tail_s ?? 3); // seconds
export const FRAMES_TOTAL = Math.round(TOTAL * FPS);
const known = () => `start end ${ROWS.map((r) => r.k).join(" ")} ${Object.keys(F.beats).join(" ")}`;
/** Seconds for "start", "end", "<line>", "<line>.e" (its end), "<beat>", each with an optional +s/-s. A typo throws. */
const seen = new Map<string, number>(); // a world asks for the same times on every exposure
export const at = (x: string, depth = 0): number => {
  const hit = seen.get(x); if (hit !== undefined) return hit;
  const v = find(x, depth); seen.set(x, v); return v;
};
const find = (x: string, depth: number): number => {
  const m = x.trim().match(/^([A-Za-z0-9_]+)(\.e)?([+-]\d*\.?\d+)?$/);
  if (!m || depth > 9) throw new Error(`Bad time "${x}". Write a name with an optional +s/-s, e.g. "slam+0.4".`);
  const o = parseFloat(m[3] ?? "0");
  if (m[1] === "start") return Math.max(0, o);
  if (m[1] === "end") return TOTAL + o;
  if (L[m[1]]) return L[m[1]][m[2] ? "e" : "s"] + o;
  const b = F.beats[m[1]];
  if (b === undefined || m[2]) throw new Error(`Unknown line or beat "${x}". Known: ${known()}`);
  return (typeof b === "number" ? b : at(b, depth + 1)) + o;
};
// lips.json: {"hz": 30, "k": {line: [0..1, ...]}} (voice.py), or the older {line: [...]} at 24 a second
const LP = LIPS as unknown as { hz?: number; k?: Record<string, number[]> } & Record<string, number[]>;
const HZ = typeof LP.hz === "number" ? LP.hz : 24, OPEN: Record<string, number[]> = LP.k ?? LP;
const smp = (a: number[], i: number) => a[Math.max(0, Math.min(a.length - 1, i))] ?? 0;
/** How open the mouth of `who` is at time t (0..~0.8), from the real recording: `mouth: talk(t, "owner")`.
 *  The jaw leads the sound by about 2 frames, as it does on a face. */
export const talk = (t: number, who: string, amount = 0.75, lead = 0.07) => {
  const q = t + lead;
  for (const r of ROWS) if (r.who === who && q >= r.s && q <= r.e) {
    const a = OPEN[r.k] ?? [], u = (q - r.s) * HZ, i = Math.floor(u), f = u - i;
    return amount * (smp(a, i) * (1 - f) + smp(a, i + 1) * f);
  }
  return 0;
};
/** 1 while `who` is speaking (soft edges), for nods and gestures: `gesture(t, speaking(t, "owner"))`. */
export const speaking = (t: number, who: string) => ROWS.reduce((m, r) => (r.who === who ? Math.max(m, Math.min(1, Math.max(0, (t - r.s + 0.15) / 0.15)) * Math.min(1, Math.max(0, (r.e + 0.2 - t) / 0.2))) : m), 0);
/** 0..1 on the loud syllables of `who`: where a head nods. `gesture(t, speaking(t, who), seed, 1, stress(t, who))`. */
export const stress = (t: number, who: string) => {
  const now = talk(t, who, 1, 0.12), around = (talk(t - 0.3, who, 1, 0.12) + now + talk(t + 0.3, who, 1, 0.12)) / 3;
  return Math.max(0, Math.min(1, (now - around) * 2.2));
};
/** The line being spoken at t (for a listener's eyes: look at whoever talks). */
export const speaker = (t: number) => ROWS.find((r) => t >= r.s - 0.1 && t < r.e + 0.1)?.who;
