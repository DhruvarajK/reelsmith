import React, { useLayoutEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { clamp01, DUR, EASE, fr, fx, lerp, ramp, rest, stagger } from "./time";

// Type is the main actor. `wdth` is the variable width axis (62 narrow .. 125 wide): animating it is
// how a word can push, stretch or brace without ever being scaled out of shape.
export type Face = { family: string; weight?: number; wdth?: number; tracking?: number; caps?: boolean };
export const css = (t: Face, size: number): React.CSSProperties => ({
  fontFamily: `"${t.family}"`, fontWeight: t.weight ?? 700, fontSize: size, letterSpacing: `${t.tracking ?? -0.02}em`, textTransform: t.caps ? "uppercase" : "none",
  fontVariationSettings: t.wdth ? `"wdth" ${t.wdth}` : undefined, fontKerning: "normal", whiteSpace: "pre", lineHeight: 1,
});

// Nothing is drawn before the fonts are in, so measuring is always right. Put it around the film.
// `text`: every character the film sets, so the right parts of the font load (Indic, Cyrillic, symbols).
export const Type: React.FC<{ faces: Face[]; text?: string; children: React.ReactNode }> = ({ faces, text, children }) => {
  const [ok, set] = useState(false), [h] = useState(() => delayRender("Loading type"));
  useLayoutEffect(() => {
    const asked = [...new Set(faces.map((t) => `${t.weight ?? 700} 40px "${t.family}"`))];
    Promise.all(asked.map((q) => document.fonts.load(q, `${text ?? ""} 0123456789,.`))).then((r) => {
      const gone = asked.filter((_, i) => !r[i].length).map((q) => q.replace(/^\d+ 40px /, ""));
      if (gone.length) return cancelRender(new Error(`Font not loaded: ${[...new Set(gone)].join(", ")}. Install it (npm i @fontsource-variable/<name> or @fontsource/<name>), import its css at the top of src/board.tsx, and use the family name written in that css.`));
      set(true);
      requestAnimationFrame(() => continueRender(h));
    }).catch((e) => cancelRender(e));
  }, []);
  return ok ? <>{children}</> : null;
};

let probe: HTMLSpanElement | null = null;
const seen = new Map<string, number>();
const key = (t: Face) => `${t.family}|${t.weight ?? 700}|${t.wdth ?? ""}|${t.tracking ?? ""}|${t.caps ? 1 : 0}`;
export const widthOf = (text: string, t: Face, size = 100) => {
  const k = `${text}|${key(t)}`;
  if (!text) return 0;
  if (!seen.has(k)) {
    probe ??= document.body.appendChild(document.createElement("span"));
    Object.assign(probe.style, css(t, 100), { position: "absolute", left: "-9999px", top: "0", fontSize: "100px", lineHeight: "1" });
    probe.style.fontVariationSettings = t.wdth ? `"wdth" ${t.wdth}` : "normal";
    probe.textContent = text;
    seen.set(k, probe.getBoundingClientRect().width / (probe.getBoundingClientRect().height / 100));
  }
  return (seen.get(k)! * size) / 100;
};
// The size at which the longest line exactly fills a width (and never exceeds a height).
export const fit = (lines: string[], t: Face, width: number, height = Infinity, leading = 0.92) => Math.min(width / Math.max(0.01, ...lines.map((l) => widthOf(l, t) / 100)), height / (lines.length * leading));

// Where the ink of some text really is, in em: `l` is the gap before the first glyph (large type set flush
// left looks indented without removing it), up/down its reach from the baseline, base the baseline in a 1 em line.
let pen: CanvasRenderingContext2D | null = null;
const inks = new Map<string, { l: number; up: number; down: number; base: number }>();
export const ink = (text: string, t: Face) => {
  const k = `${text}|${key(t)}`;
  if (!inks.has(k)) {
    pen ??= document.createElement("canvas").getContext("2d")!;
    pen.font = `${t.weight ?? 700} 100px "${t.family}"`;
    const wd = t.wdth ?? 100, more = pen as unknown as { letterSpacing: string; fontStretch: string }; // a canvas knows widths by name only
    more.letterSpacing = `${(t.tracking ?? -0.02) * 100}px`;
    more.fontStretch = wd < 56 ? "ultra-condensed" : wd < 69 ? "extra-condensed" : wd < 81 ? "condensed" : wd < 94 ? "semi-condensed" : wd < 106 ? "normal" : wd < 119 ? "semi-expanded" : "expanded";
    const m = pen.measureText(t.caps ? text.toUpperCase() : text), a = (m.fontBoundingBoxAscent ?? 92) / 100, d = (m.fontBoundingBoxDescent ?? 24) / 100;
    inks.set(k, { l: -m.actualBoundingBoxLeft / 100, up: m.actualBoundingBoxAscent / 100, down: m.actualBoundingBoxDescent / 100, base: 0.5 + (a - d) / 2 });
  }
  return inks.get(k)!;
};
// How far a mask must reach past a 1 em line so no accent, descender or swash is cut: [top, bottom] in em.
const pads = (text: string, t: Face): [number, number] => { const k = ink(text, t); return [Math.max(0, k.up - k.base) + 0.03, Math.max(0, k.base + k.down - 1) + 0.03]; };

// Letters as a reader counts them (a Hindi syllable or an emoji is one), and words.
const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
export const letters = (text: string) => (Seg ? [...new Seg(undefined, { granularity: "grapheme" }).segment(text)].map((x) => x.segment) : [...text]);
const words = (text: string) => text.split(/(?<= )/);
export const bare = (w: string) => w.trim().replace(/[.,!?:;]+$/, "");

// Line breaks. wrap: as many words as fit. Then the lines are evened out, so the last one is never a lone word.
const wraps = new Map<string, string[]>();
export const wrap = (text: string, t: Face, size: number, width: number, even = true): string[] => {
  const k = `${text}|${key(t)}|${Math.round(size * 10)}|${Math.round(width)}|${even}`;
  if (wraps.has(k)) return wraps.get(k)!;
  const cut = (w: number) => { const ls: string[] = [""]; for (const x of text.trim().split(/\s+/)) { const l = ls.length - 1, next = ls[l] ? `${ls[l]} ${x}` : x; if (ls[l] && widthOf(next, t, size) > w) ls.push(x); else ls[l] = next; } return ls; };
  let ls = cut(width);
  if (even && ls.length > 1) { let lo = width / ls.length, hi = width; for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; if (cut(mid).length > ls.length) lo = mid; else hi = mid; } ls = cut(hi); }
  wraps.set(k, ls);
  return ls;
};
// Text set in a width: wrapped, and shrunk (never below `floor` of the size) until it is at most `max` lines.
export const para = (text: string, t: Face, size: number, width: number, max = 3, floor = 0.62) => {
  let s = size, lines = wrap(text, t, s, width);
  while ((lines.length > max || lines.some((l) => widthOf(l, t, s) > width)) && s > size * floor) { s *= 0.94; lines = wrap(text, t, s, width); }
  if (lines.some((l) => widthOf(l, t, s) > width)) s = Math.min(s, fit(lines, t, width)); // one word wider than the room: it must still fit
  return { lines, size: s };
};
// Even line breaks for a board, before any font is known: balance("Six shots. No two the same length.", 2).
export const balance = (text: string, lines = 2): string[] => {
  const w = text.trim().split(/\s+/), best = { cost: Infinity, cut: [w.join(" ")] };
  const go = (i: number, left: number, acc: string[]) => {
    if (left === 1) { const all = [...acc, w.slice(i).join(" ")], cost = Math.max(...all.map((l) => l.length)); if (cost < best.cost) { best.cost = cost; best.cut = all; } return; }
    for (let j = i + 1; j <= w.length - (left - 1); j++) go(j, left - 1, [...acc, w.slice(i, j).join(" ")]);
  };
  go(0, Math.max(1, Math.min(lines, w.length)), []);
  return best.cut;
};

// A line that arrives from behind an edge, unit by unit, and leaves the same way at `out`. The edge is the
// point: type slides out from something, it does not fade in from nowhere.
//   by      line, word or letter (letters keep their kerning: each sits where the whole word would put it)
//   gap     frames between units; whatever you ask, a row never takes more than half a second to start
//   hot     { word: colour }; mark "bar" wipes a bar behind those words, "under" draws a rule under them
//   how     "track": the line opens from wide letter-spacing instead of rising
export type RiseProps = { f: number; at?: number; out?: number; text: string; face: Face; size: number; by?: "line" | "word" | "letter"; gap?: number; dur?: number; from?: "below" | "above"; color?: string; hot?: Record<string, string>; mark?: "ink" | "bar" | "under"; over?: string; how?: "rise" | "track"; optical?: boolean };
export const Rise: React.FC<RiseProps> = ({ f, at = 0, out, text, face, size, by = "word", gap, dur = fr(18), from = "below", color, hot, mark = "ink", over, how = "rise", optical }) => {
  const rtl = /[\u0590-\u08ff]/.test(text), mode = by === "letter" && rtl ? "word" : by;
  const track = how === "track", units = track || mode === "word" ? words(text) : mode === "line" ? [text] : letters(text), n = units.length;
  const g = Math.min(gap ?? fx(2), stagger(n, 2, 15)), xg = stagger(n, 1, 3), xd = Math.max(2, Math.round(dur * 0.62)), s = from === "below" ? 1 : -1;
  const [pt, pb] = pads(text, face), ps = 0.06, k = ink(text.trimStart().slice(0, 2) || "H", face), all = ink(text, face), pull = (optical ?? size > 64) && !rtl ? k.l * size : 0;
  const go = (i: number) => (track ? 0 : 1) * ((1 - EASE.arrive(ramp(f, at + i * g, at + i * g + dur))) + (out === undefined ? 0 : EASE.leave(ramp(f, out + i * xg, out + i * xg + xd)))) * s * size * (1 + pt + pb + 0.04);
  const box: React.CSSProperties = { display: "inline-block", overflow: track ? "visible" : "hidden", padding: `${size * pt}px ${size * ps}px ${size * pb}px`, margin: `${-size * pt}px ${-size * ps}px ${-size * pb}px` };
  // tracking in: the whole line opens from wide letter-spacing while an edge uncovers it; hot words are marked the same way
  const open: React.CSSProperties = track ? { letterSpacing: `${(face.tracking ?? -0.02) + (1 - EASE.arrive(ramp(f, at, at + dur * 1.5))) * 0.22}em`, clipPath: `inset(-20% ${(1 - EASE.arrive(ramp(f, at, at + dur))) * 100}% -20% ${(out === undefined ? 0 : EASE.leave(ramp(f, out, out + xd))) * 100}%)` } : {};
  if (mode === "letter" && !track) {
    // every letter is placed where the unbroken word puts it, so pairs like "AV" and "To" stay tight
    // (the width up to and including a letter, less the letter alone, is where it starts with its kerning applied)
    const xs = units.map((u, i) => widthOf(units.slice(0, i + 1).join(""), face, size) - widthOf(u, face, size)), w = widthOf(text, face, size);
    return (
      <span style={{ ...css(face, size), display: "inline-block", position: "relative", width: w, height: size, color, marginLeft: -pull }}>
        {units.map((u, i) => (
          <span key={i} style={{ ...box, position: "absolute", left: xs[i], top: 0, margin: 0, transform: `translate(${-size * ps}px, ${-size * pt}px)` }}>
            <span style={{ display: "inline-block", transform: `translateY(${go(i)}px)` }}>{u}</span>
          </span>
        ))}
      </span>
    );
  }
  return (
    <span style={{ ...css(face, size), display: "inline-flex", color, marginLeft: -pull, ...open }}>
      {units.map((u, i) => {
        const c = hot?.[bare(u)], t0 = track ? at + rest(EASE.arrive, dur * 1.5) : at + i * g + rest(EASE.arrive, dur), b = c && mark !== "ink" ? EASE.snap(ramp(f, t0, t0 + DUR.s)) * (out === undefined ? 1 : 1 - EASE.leave(ramp(f, out, out + xd * 0.6))) : 0, ww = c && mark !== "ink" ? widthOf(u.trimEnd(), face, size) : 0;
        return (
          <span key={i} style={{ ...box, position: "relative" }}>
            {c && mark === "bar" && <span style={{ position: "absolute", left: size * (ps - 0.05), top: size * (pt + k.base - all.up - 0.02), width: ww + size * 0.1, height: size * (all.up + all.down + 0.04), background: c, transform: `scaleX(${b})`, transformOrigin: "0 50%" }} />}
            <span style={{ display: "inline-block", position: "relative", transform: `translateY(${go(i)}px)`, color: c && mark === "bar" ? (b > 0.5 ? over : undefined) : c && mark === "ink" ? c : undefined }}>{u}</span>
            {c && mark === "under" && <span style={{ position: "absolute", left: size * ps, top: size * (pt + k.base + 0.07), width: ww, height: Math.max(2, size * 0.06), background: c, transform: `scaleX(${b})`, transformOrigin: "0 50%" }} />}
          </span>
        );
      })}
    </span>
  );
};
export const Reveal = Rise; // the old name

// The same mask for anything else set in type: `y` 0 is in place, 1 is fully behind the bottom edge.
export const Masked: React.FC<{ text: string; face: Face; size: number; y: number; children: React.ReactNode }> = ({ text, face, size, y, children }) => {
  const [pt, pb] = pads(text || "Hg", face);
  return <span style={{ display: "inline-block", overflow: "hidden", padding: `${size * pt}px ${size * 0.06}px ${size * pb}px`, margin: `${-size * pt}px ${-size * 0.06}px ${-size * pb}px` }}><span style={{ display: "inline-flex", alignItems: "center", transform: `translateY(${y * size * (1 + pt + pb + 0.04)}px)` }}>{children}</span></span>;
};

// Text that wraps inside a width, each line rising in turn. For labels, notes, captions and sources.
export const Lines: React.FC<Omit<RiseProps, "by" | "size"> & { size: number; width: number; max?: number; floor?: number; leading?: number; align?: "left" | "right" | "center" }> = ({ text, face, size, width, max = 3, floor, leading = 1.22, align = "left", at = 0, ...r }) => {
  const p = para(text, face, size, width, max, floor), g = stagger(p.lines.length, 3, 10);
  return (
    <div style={{ width: align === "left" ? undefined : width, maxWidth: width, display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center" }}>
      {p.lines.map((l, i) => <div key={i} style={{ height: p.size * leading, display: "flex", alignItems: "center" }}><Rise {...r} at={at + i * g} text={l} face={face} size={p.size} by="line" dur={r.dur ?? fr(14)} /></div>)}
    </div>
  );
};

// A bar that wipes in behind whatever it wraps. For one word, once.
export const Highlight: React.FC<{ f: number; at?: number; out?: number; color: string; children: React.ReactNode }> = ({ f, at = 0, out, color, children }) => (
  <span style={{ position: "relative", display: "inline-block" }}>
    <span style={{ position: "absolute", left: "-0.06em", right: "-0.06em", top: "0.02em", bottom: "-0.04em", background: color, transform: `scaleX(${EASE.snap(ramp(f, at, at + DUR.s)) * (out === undefined ? 1 : 1 - EASE.leave(ramp(f, out, out + DUR.xs)))})`, transformOrigin: "0 50%" }} />
    <span style={{ position: "relative" }}>{children}</span>
  </span>
);

// Digits that roll like an odometer. Never a number flickering through random values.
// Every wheel is as wide as the widest digit and the whole number keeps the room its largest value needs, so
// nothing jumps sideways when it gains a digit. A wheel turning too fast to read is drawn as a smear.
const wheel = (face: Face, size: number) => Math.max(...[..."0123456789"].map((d) => widthOf(d, face, size)));
const tail = (suffix: string | undefined) => (suffix && suffix.trim().length > 2 ? 0.4 : 1);
export const digitBox = (face: Face) => { const k = ink("0123456789", face); return { h: k.up + 0.12, top: 0.06 + k.up - k.base }; }; // a wheel's height and where a 1 em line sits in it, in em
export const countWidth = (digits: number, face: Face, size: number, o: { decimals?: number; prefix?: string; suffix?: string } = {}) =>
  digits * wheel(face, size) + Math.floor((digits - 1) / 3) * widthOf(",", face, size) + (o.decimals ? widthOf(".", face, size) + o.decimals * wheel(face, size) : 0) + (o.prefix ? widthOf(o.prefix, face, size) : 0) + (o.suffix ? widthOf(o.suffix, face, size * tail(o.suffix)) : 0);
export const fitCount = (digits: number, face: Face, width: number, o: { decimals?: number; prefix?: string; suffix?: string } = {}) => (width * 100) / countWidth(digits, face, 100, o);
export const Odometer: React.FC<{ value: number; speed?: number; digits?: number; decimals?: number; prefix?: string; suffix?: string; face: Face; size: number; color?: string; align?: "left" | "right" }> = ({ value, speed = 0, digits, decimals = 0, prefix, suffix, face, size, color, align = "left" }) => {
  const n = digits ?? Math.max(1, Math.floor(Math.log10(Math.max(1, value))) + 1), w = wheel(face, size), bx = digitBox(face), h = bx.h * size, top = bx.top * size;
  const V = Math.max(0, value) * 10 ** decimals, dV = Math.abs(speed) * 10 ** decimals, cells: React.ReactNode[] = [];
  const fixed = (t: string, k: string, s = 1, grow = 1) => <span key={k} style={{ display: "inline-block", height: h, clipPath: grow < 1 ? "inset(-60% 0 -60% 0)" : undefined, width: widthOf(t, face, size * s) * grow, position: "relative", fontSize: size * s }}><span style={{ position: "absolute", left: 0, top: top + size * (1 - s) * ink("0", face).base }}>{t}</span></span>;
  if (prefix) cells.push(fixed(prefix, "pre"));
  for (let q = n + decimals - 1; q >= 0; q--) {
    const unit = 10 ** q, whole = Math.floor(V / unit + 1e-9), below = (V % unit) / unit, lead = q > decimals && V < unit - 1e-9;
    const pos = q === 0 ? V % 10 : (whole % 10) + Math.max(0, (below - 0.9) * 10); // a wheel only turns while the one below passes 9
    const grow = lead ? EASE.snap(clamp01((below - 0.9) * 10)) : 1, turn = q === 0 ? dV : below > 0.9 ? (10 * dV) / unit : 0; // digits a frame
    const smear = turn > 0.9 ? Math.min(0.42, turn * 0.16) * h : 0, id = `odo${q}s${Math.round(smear)}`, i0 = Math.floor(pos + 1e-9), fracp = pos - i0;
    cells.push(
      <span key={q} style={{ display: "inline-block", width: w * grow, height: h, overflow: "hidden", position: "relative" }}>
        {smear > 0 && <svg width={0} height={0} style={{ position: "absolute" }}><filter id={id} x="-0.2" y="-1" width="1.4" height="3"><feGaussianBlur stdDeviation={`0 ${smear}`} /></filter></svg>}
        <span style={{ position: "absolute", left: 0, width: w, top: 0, height: h, filter: smear > 0 ? `url(#${id})` : undefined, opacity: smear > 0 ? lerp(1, 0.55, clamp01((turn - 0.9) / 3)) : 1 }}>
          {(smear > 0 ? [-1, 0, 1, 2] : [0, 1]).map((j) => <span key={j} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: top + (j - fracp) * h }}>{lead && j <= 0 ? "" : (((i0 + j) % 10) + 10) % 10}</span>)}
        </span>
      </span>,
    );
    const p = q - decimals;
    if (p > 0 && p % 3 === 0) cells.push(fixed(",", `c${q}`, 1, grow));
    if (p === 0 && decimals) cells.push(fixed(".", "pt"));
  }
  if (suffix) cells.push(fixed(suffix, "suf", tail(suffix)));
  return <span style={{ ...css(face, size), display: "inline-flex", justifyContent: align === "left" ? "flex-start" : "flex-end", width: countWidth(n, face, size, { decimals, prefix, suffix }), height: h, color, fontVariantNumeric: "tabular-nums" }}>{cells}</span>;
};
