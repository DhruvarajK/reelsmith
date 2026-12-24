import { faces } from "./base";
import { Enter, Opt, PUSH, Scene, Style } from "./plan";
import { KIND_NAMES, timeline } from "./play";
import { ENERGY, fr } from "./time";
import { bare } from "./type";

// Every moment of the film by name, in seconds, so nothing is typed twice. Scene 3 gives "3" (it starts),
// "3.in" (its push or plate has arrived), "3.land" (its main thing comes to rest: put the sound here),
// "3.settled" (everything is in), "3.out" (its text starts to leave), "3.end", and its own moments:
// "4.stepA" a count's first multiplication, "2.typed" the last letter, "5.clickA" a demo's first click,
// "6.itemB" a list's second item. A scene with id "price" also gives "price", "price.land", ...
// Numbered moments are published twice, as "step2" and "stepB": the stills and sound tools read letters after the dot.
const abc = (k: string) => k.replace(/\d+$/, (d) => String.fromCharCode(64 + Math.min(26, Number(d))));
export const marks = (scenes: Scene[], fps: number, opt: Opt = {}): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const o of timeline(scenes, fps, opt)) for (const name of [String(o.n), ...(o.s.id ? [o.s.id] : [])]) {
    const put = (k: string, frame: number) => { out[k ? `${name}.${k}` : name] = Math.round((frame / fps) * 1000) / 1000; };
    put("", o.from); put("land", o.from + o.c0 + o.land); put("settled", o.from + o.c0 + o.settled); put("end", o.from + o.len);
    if (o.T) put("in", o.from + o.T);
    if (Number.isFinite(o.out)) put("out", o.from + o.c0 + o.out);
    for (const [k, x] of Object.entries(o.ev)) { put(k, o.from + o.c0 + x); put(abc(k), o.from + o.c0 + x); }
  }
  return out;
};

// The frames worth looking at before rendering: each scene mid-entrance and settled, each of its moments,
// each exit half-way, and two frames inside every push or plate.
export const sheet = (scenes: Scene[], fps: number, opt: Opt = {}): number[] => {
  const tl = timeline(scenes, fps, opt), total = tl.reduce((a, o) => a + o.len, 0), out: number[] = [];
  for (const o of tl) {
    const at = (x: number) => out.push(Math.max(0, Math.min(total - 1, Math.round(o.from + x))));
    if (o.T) { at(o.T * 0.3); at(o.T * 0.62); }
    at(o.c0 + Math.max(fr(4), o.land * 0.45));
    Object.values(o.ev).filter((x) => Math.abs(x - o.land) > fr(6) && Math.abs(x - o.settled) > fr(6)).forEach((x) => at(o.c0 + x + fr(2)));
    at(o.c0 + Math.min(o.settled + fr(3), Number.isFinite(o.out) ? o.out - 1 : o.end - 1));
    if (Number.isFinite(o.out)) at(o.c0 + o.out + fr(9));
  }
  return [...new Set(out)].sort((a, b) => a - b);
};

// Stops the render with every problem in the board, named by scene. Things that only look wrong (too many
// words for the time) are warnings in the console instead.
const ENTERS: Enter[] = ["cut", ...PUSH, "plate"];
const count = (t: string | undefined) => (t ? t.trim().split(/\s+/).length : 0);
export const check = (scenes: Scene[], style: Style, size: { width: number; height: number }, fps: number, opt: Opt = {}) => {
  const bad: string[] = [], warn: string[] = [], ids = new Set<string>(), sec = (x: number) => `${Math.round(x * 10) / 10} s`;
  if (!Array.isArray(scenes) || !scenes.length) bad.push("SCENES is empty.");
  if (!(fps >= 12 && fps <= 120)) bad.push(`FPS ${fps} is not a frame rate (use 24, 25, 30, 50 or 60).`);
  if (size.width % 2 || size.height % 2) bad.push(`SIZE ${size.width}x${size.height}: both must be even numbers, or the video cannot be encoded.`);
  for (const k of ["ground", "ink", "accent"] as const) if (typeof style[k] !== "string") bad.push(`STYLE.${k} is missing.`);
  for (const k of ["display", "text"] as const) if (!style[k]?.family) bad.push(`STYLE.${k}.family is missing.`);
  if (style.energy !== undefined && !(style.energy in ENERGY)) bad.push(`STYLE.energy '${style.energy}' is not one of ${Object.keys(ENERGY).join("|")}.`);
  let t = 0;
  (scenes ?? []).forEach((s, i) => {
    const n = `Scene ${i + 1}${s.id ? ` "${s.id}"` : ""}`, no = (m: string) => bad.push(`${n}: ${m}`), list = (x: unknown, what: string) => (Array.isArray(x) && x.length ? true : (no(`${what} is empty`), false));
    if (!KIND_NAMES.includes(s.kind)) return no(`kind '${s.kind}' is not one of ${KIND_NAMES.join("|")}`);
    if (s.seconds === undefined && s.beats === undefined && s.until === undefined) no("no length: give seconds (or beats with BPM, or until)");
    if (s.beats !== undefined && !opt.bpm) no("has beats, but the board has no BPM");
    if ((s.seconds ?? 1) <= 0 || (s.beats ?? 1) <= 0) no("its length must be more than 0");
    if (s.until !== undefined && s.until <= t) no(`until ${s.until} s is before it starts (${sec(t)})`);
    if (s.enter && !ENTERS.includes(s.enter)) no(`enter '${s.enter}' is not one of ${ENTERS.join("|")}`);
    if (s.exit && !["none", "drop"].includes(s.exit)) no(`exit '${s.exit}' is not one of none|drop`);
    if (s.id !== undefined) { if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(s.id)) no(`id '${s.id}' must start with a letter and use only letters, digits and _`); else if (ids.has(s.id)) no(`id '${s.id}' is used twice`); ids.add(s.id); }
    const hot = (words: string[] | undefined, text: string[]) => { const have = new Set(text.join(" ").split(/\s+/).map(bare)); for (const h of words ?? []) if (!have.has(h)) no(`hot word '${h}' is not in its lines (case matters, and it must be one whole word)`); };
    const pic = (src: unknown, what: string) => { if (typeof src !== "string" || !src) no(`${what} is missing`); else if (/^(\/|public\/|https?:)/.test(src)) no(`${what} '${src}' must be a path inside public/, written without "public/"`); };
    if (s.kind === "say") { if (list(s.lines, "lines")) hot(s.hot, s.lines); }
    if (s.kind === "title") { if (!s.head || !s.head.length) no("head is missing"); else hot(s.hot, Array.isArray(s.head) ? s.head : [s.head]); }
    if (s.kind === "type" && !s.text) no("text is missing");
    if (s.kind === "clip") pic(s.src, "src");
    if (s.kind === "count") { if (!Number.isFinite(s.to)) no("to must be a number"); for (const x of s.times ?? []) if (!Number.isFinite(x.n)) no("times: every n must be a number"); }
    if (s.kind === "strip" || s.kind === "bars") { if (list(s.items, "items")) { if (s.items.some((x) => !Number.isFinite(x.value) || x.value < 0)) no("every item needs a value of 0 or more"); if (s.hot !== undefined && !(Number.isInteger(s.hot) && s.hot >= 0 && s.hot < s.items.length)) no(`hot ${s.hot} is not an item (it is the index, 0 to ${s.items.length - 1})`); if (s.kind === "bars" && s.items.length > 8) warn.push(`${n}: ${s.items.length} bars is too many to read; show the 5 that matter.`); } }
    if (s.kind === "demo") { pic(s.image, "image"); if (!(s.ratio > 0)) no("ratio (width / height of the screenshot) is missing"); if (list(s.steps, "steps")) s.steps.forEach((q, j) => { if (!(q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1)) no(`step ${j + 1}: x and y run from 0 to 1 across the screenshot`); const p = s.steps[j - 1]; if (p && q.at < p.at) no(`step ${j + 1} (at ${q.at} s) is before step ${j} (at ${p.at} s)`); else if (p && q.at - p.at < 0.55) warn.push(`${n}: step ${j + 1} comes ${sec(q.at - p.at)} after step ${j}; the cursor needs 0.6 s to travel and be seen.`); }); }
    if (s.kind === "mark" && !s.word) no("word is missing");
    if (s.kind === "list") list(s.items, "items");
    if (s.kind === "quote") { if (!s.text) no("text is missing"); if (!s.by) no("a quote needs who said it (by)"); else hot(s.hot, [s.text]); }
    if (s.kind === "versus" && !(s.a?.value && s.b?.value && s.a?.name && s.b?.name)) no("a and b each need a name and a value");
    if (s.kind === "captions") { if (list(s.words, "words")) s.words.forEach((w, j) => { if (!(w.e >= w.s) || (j && w.s < s.words[j - 1].s)) no(`word ${j + 1} '${w.text}': times must be in order, in seconds from the start of the scene`); }); }
    if (s.kind === "own" && typeof s.render !== "function") no("render must be a component");
    t += s.until !== undefined ? Math.max(0, s.until - t) : s.beats !== undefined && opt.bpm ? (s.beats * 60) / opt.bpm : s.seconds ?? 0;
  });
  if (bad.length) throw new Error(`The board has ${bad.length === 1 ? "a problem" : `${bad.length} problems`}:\n${bad.map((b) => `  ${b}`).join("\n")}`);
  // can it be read? 0.5 s and 0.3 s a word, counted from when it lands to when it starts to leave
  for (const o of timeline(scenes, fps, opt)) {
    const s = o.s, n = `Scene ${o.n}`, held = ((Number.isFinite(o.out) ? o.out + fr(4) : o.end) - o.land) / fps, said = (words: number, have: number, what = "words") => { const need = 0.5 + 0.3 * words; if (words && have < need - 0.05) warn.push(`${n}: ${words} ${what} readable for ${sec(Math.max(0, have))}; needs at least ${sec(need)} (0.5 s + 0.3 s a word). Add ${sec(need - have)} or cut words.`); };
    if (s.kind === "say") said(count(s.lines.join(" ")), held);
    if (s.kind === "title") said(count([...(Array.isArray(s.head) ? s.head : [s.head]), s.sub ?? ""].join(" ")), held);
    if (s.kind === "quote") said(count(s.text), held);
    if (s.kind === "mark") said(count(`${s.word} ${s.line ?? ""}`), held);
    if (s.kind === "count") said(count(s.times?.length ? s.times[s.times.length - 1].label : s.label) + 1, held, "words and a number");
    if (s.kind === "list") { const step = (Math.min(o.end, Number.isFinite(o.out) ? o.out : o.end) - fr(18)) / Math.max(1, s.items.length) / fps; said(Math.max(...s.items.map(count)), step, "words an item"); }
    if (o.T && o.len < o.T * 3) warn.push(`${n}: ${sec(o.len / fps)} is too short for a scene that enters with a move; give it at least ${sec((o.T * 3) / fps)} or let it cut.`);
  }
  if (warn.length && typeof console !== "undefined") console.warn(`Board warnings:\n${warn.map((w) => `  ${w}`).join("\n")}`);
  return warn;
};
export const allFaces = faces;
