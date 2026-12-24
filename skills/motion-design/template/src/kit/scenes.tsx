import React, { useMemo } from "react";
import { C, ex, fmt, head, Head, media, mid, P, Sc, sub, When, widest } from "./base";
import { Drift, mix } from "./parts";
import type { Style } from "./plan";
import { bezier, DUR, EASE, fr, lerp, over, ramp, rest, stagger, track } from "./time";
import { css, digitBox, fit, fitCount, ink, letters, Lines, Masked, Odometer, Rise, widthOf, wrap } from "./type";

export type { Scene, Style } from "./plan";
const LEAVE = () => Math.round(fr(18) * 0.62); // how long a line takes to go
const gone = (f: number, out: number, i = 0) => (Number.isFinite(out) ? EASE.leave(ramp(f, out + i, out + i + LEAVE())) : 0);

// A statement set as large as it will go. `stretch`: each line opens along the font's width axis.
const units = (s: Sc<"say">, l: string) => ((s.by ?? "word") === "line" ? 1 : s.by === "letter" ? letters(l).length : l.split(" ").length);
export const sayW = (s: Sc<"say">): When & { g: number; d: number } => {
  const n = s.lines.reduce((a, l) => a + units(s, l), 0), g = stagger(n), d = fr(18), last = fr(2) + Math.max(0, n - 1) * g;
  return { g, d, land: Math.round(last + rest(EASE.arrive, d)), settled: Math.round(last + d * 0.7) + (s.stretch ? fr(6) : 0) };
};
const Say: React.FC<P<"say">> = ({ s, st, f, W, H, m, out }) => {
  const k = sayW(s), w = (W - 2 * m) * (s.fill ?? 1), hot = Object.fromEntries((s.hot ?? []).map((x) => [x, st.accent])), v = s.place ?? "bottom";
  const L = useMemo(() => {
    let lines = s.lines, size = fit(lines, st.display, w, H - 2 * m);
    const floor = Math.min(W, H) * 0.075;
    if (size < floor) { lines = s.lines.flatMap((l) => wrap(l, st.display, floor * 1.3, w)); size = fit(lines, st.display, w, H - 2 * m); } // too long for one line: break it, don't shrink it to nothing
    return { lines, size };
  }, [s, st, w, H, m]);
  let seen = 0;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: v === "top" ? "flex-start" : v === "middle" ? "center" : "flex-end", alignItems: s.align === "right" ? "flex-end" : "flex-start" }}>
      {L.lines.map((l, i) => {
        const at = fr(2) + seen * k.g, wd = st.display.wdth ?? 100, face = s.stretch ? { ...st.display, wdth: Math.round(lerp(62, wd, EASE.arrive(ramp(f, at, at + fr(26)))) * 2) / 2 } : st.display;
        seen += units(s, l);
        return <div key={i} style={{ height: L.size * 0.92, display: "flex", alignItems: "center" }}><Rise f={f} at={at} out={ex(out)} gap={k.g} dur={k.d} text={l} face={face} size={L.size} by={s.by ?? "word"} hot={hot} mark={st.hot} over={st.ground} how={s.by ? "rise" : st.reveal} optical={s.align !== "right"} /></div>;
      })}
    </div>
  );
};

// How typed words are set, and where the caret comes to rest (the next scene may open out of it).
const typeset = (s: Sc<"type">, st: Style, W: number, H: number, m: number) => {
  const face = { ...st.display, weight: Math.min(st.display.weight ?? 700, 560) }, lay = (size: number) => { const lines: string[] = [""]; for (const w of s.text.split(" ")) { const l = lines.length - 1; if (lines[l] && widthOf(`${lines[l]}${w}`, face, size) > W - 2 * m) lines.push(`${w} `); else lines[l] += `${w} `; } return lines; };
  let size = Math.min(W, H * 1.2) * 0.088, lines = lay(size);
  const small = Math.max(size * 0.24, Math.min(W, H) * 0.032), tall = (z: number, n: number) => (s.label ? small * 1.3 + z * 0.5 : 0) + n * z * 1.16;
  while ((tall(size, lines.length) > H - 2 * m || lines.some((l) => widthOf(l.trimEnd(), face, size) > W - 2 * m)) && size > 18) { size *= 0.93; lines = lay(size); }
  const headH = s.label ? small * 1.3 + size * 0.5 : 0, all = tall(size, lines.length);
  return { lines, size, small, face, top: (H - all) / 2, headH, caret: [m + widthOf(lines[lines.length - 1].trimEnd(), face, size) + size * 0.075, (H - all) / 2 + headH + (lines.length - 0.5) * size * 1.16] as [number, number] };
};
// When each letter is struck: the uneven speed of a person, a breath after a comma.
const strikes = (s: Sc<"type">, fps: number) => { const per = fps / (s.cps ?? 17), ls = letters(s.text), ts: number[] = []; let t = fr(8); ls.forEach((_, n) => { t += per * (0.55 + 0.9 * Math.abs(Math.sin(n * 2.7 + 1))) + (ls[n - 1] === " " ? per * 0.5 : 0) + (/[.,]/.test(ls[n - 1] ?? "") ? per * 4 : 0); ts.push(t); }); return ts; };
export const typeW = (s: Sc<"type">, c: C): When => { const ts = strikes(s, c.fps), typed = Math.ceil(ts[ts.length - 1] ?? 0); return { land: typed, settled: typed + fr(6), ev: { typed } }; };
const Typed: React.FC<P<"type">> = ({ s, st, f, W, H, m, out, fps }) => {
  const ts = useMemo(() => strikes(s, fps), [s, fps]), T = useMemo(() => typeset(s, st, W, H, m), [s, st, W, H, m]);
  const n = ts.filter((t) => t <= f).length, typing = n < ts.length, on = (typing || Math.floor(f / fr(16)) % 2 === 0) && !(Number.isFinite(out) && f >= out);
  let from = 0;
  return (
    <div style={{ position: "absolute", left: m, right: m, top: T.top }}>
      {s.label && <div style={{ height: T.headH, opacity: 0.62 }}><Lines f={f} at={fr(1)} out={ex(out)} text={s.label} face={st.text} size={T.small} width={W - 2 * m} max={1} color={st.ink} /></div>}
      {T.lines.map((l, i) => {
        const ls = letters(l), shown = Math.max(0, Math.min(ls.length, n - from)), here = i === T.lines.length - 1 ? n >= from : n >= from && n < from + ls.length;
        from += ls.length;
        return <div key={i} style={{ ...css(T.face, T.size), height: T.size * 1.16, display: "flex", alignItems: "center" }}><Masked text={l} face={T.face} size={T.size} y={gone(f, out, i)}>{ls.slice(0, shown).join("")}{here && <span style={{ width: T.size * 0.07, height: T.size * 0.92, background: st.accent, opacity: on ? 1 : 0, marginLeft: T.size * 0.04 }} />}</Masked></div>;
      })}
    </div>
  );
};

// A picture or film. open "caret": it opens sideways out of the typing caret (a match cut from `type`).
export const clipW = (s: Sc<"clip">): When => (s.open === "caret" ? { land: fr(5) + rest(EASE.heavy, fr(22)), settled: fr(27) + (s.caption ? fr(10) : 0) } : { land: 0, settled: s.caption ? fr(18) : fr(2) });
const Clip: React.FC<P<"clip">> = ({ s, st, f, W, H, m, end, out, box, prev }) => {
  const r = s.ratio ?? 16 / 9, full = s.open === "full", caret = s.open === "caret", fw = full ? W : W - 2 * m, fh = full ? H : Math.min(H - 2 * m - (s.caption ? Math.min(W, H) * 0.07 : 0), fw / r);
  const a = caret ? EASE.heavy(ramp(f, fr(5), fr(27))) : 1, tall = caret ? EASE.arrive(ramp(f, 0, fr(12))) : 1, ch = Math.min(W, H * 1.2) * 0.081;
  const c = caret && prev?.kind === "type" ? typeset(prev, st, W, H, m).caret : [W / 2, H / 2], px = lerp(c[0], W / 2, a), py = lerp(c[1], H / 2, a);
  const w = lerp(Math.min(W, H * 1.2) * 0.0062, fw, a), h = lerp(ch, fh, caret ? Math.max(tall * 0.5, a) : 1), cs = Math.min(W, H) * 0.032;
  return (
    <>
      <div style={{ position: "absolute", left: px - w / 2, top: py - h / 2, width: w, height: h, overflow: "hidden", background: st.accent }}>
        <div style={{ position: "absolute", left: (w - fw) / 2, top: (h - fh) / 2, width: fw, height: fh, opacity: caret ? ramp(f, fr(5), fr(11)) : 1 }}><Drift f={f} end={end}>{media(s.src, { width: "100%", height: "100%", objectFit: "cover" }, s.from)}</Drift></div>
      </div>
      {s.caption && <div style={{ position: "absolute", left: full ? box.x : m, ...(full ? { bottom: H - box.y - box.h } : { top: (H + fh) / 2 + m * 0.28 }) }}><Lines f={f} at={caret ? fr(26) : fr(8)} out={ex(out)} text={s.caption} face={st.text} size={cs} width={full ? box.w : W - 2 * m} max={2} /></div>}
    </>
  );
};

// One number, made physical. `times` multiplies it on screen, step by step.
const COUNT = bezier(0.22, 1, 0.36, 1); // a count eases out: fast, then the last digits settle
export const countW = (s: Sc<"count">, c: C): When & { a: number; b: number; steps: { a: number; b: number }[] } => {
  // a short scene counts a little faster, so the finished number is still held for a moment before it leaves
  const n = (s.times ?? []).length, room = Math.min(c.end, Number.isFinite(c.out) ? c.out : c.end) - fr(18), q = Math.max(0.6, Math.min(1, room / (fr(30) + (n ? fr(30) + (n - 1) * fr(32) : 0)))), z = (x: number) => Math.max(2, Math.round(fr(x) * q));
  const a = fr(2), b = a + z(28), steps = (s.times ?? []).map((_, i) => { const x = b + z(8) + i * z(32); return { a: x, b: x + z(22) }; }), land = steps.length ? steps[steps.length - 1].b : b;
  return { a, b, steps, land, settled: land + fr(2), ev: Object.fromEntries(steps.map((x, i) => [`step${i + 1}`, x.b])) };
};
const Count: React.FC<P<"count">> = ({ s, st, f, W, H, m, end, out, fps }) => {
  const k = countW(s, { end, out, fps }), steps = s.times ?? [], vals = steps.reduce((a, x) => [...a, a[a.length - 1] * x.n], [s.to]), last = vals[vals.length - 1], dec = s.decimals ?? 0, o = { decimals: dec, prefix: s.prefix, suffix: s.suffix };
  const digits = String(Math.floor(Math.max(...vals.map(Math.abs)))).length, size = Math.min(fitCount(digits, st.display, W - 2 * m, o), (H * 0.5) / digitBox(st.display).h), bx = digitBox(st.display);
  const val = (t: number) => { let v = lerp(0, s.to, COUNT(ramp(t, k.a, k.b))); k.steps.forEach((x, i) => { if (t >= x.a) v = lerp(vals[i], vals[i + 1], EASE.move(ramp(t, x.a, x.b))); }); return v; };
  const labels = [s.label, ...steps.map((x) => x.label)], lf = sub(st), ls = Math.min(H * 0.062, Math.min(W, H) * 0.09), hit = ramp(f, k.land - 1, k.land + fr(3));
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ position: "relative", height: ls * 2.5 }}>
        {labels.map((l, i) => { const at = i ? k.steps[i - 1].a + fr(5) : fr(2), away = i < steps.length ? k.steps[i].a - fr(4) : ex(out); return f >= at - 1 && (away === undefined || f <= away + LEAVE() + 4) ? <div key={i} style={{ position: "absolute", left: 0, top: 0 }}><Lines f={f} at={at} out={away} text={l} face={lf} size={ls} width={W - 2 * m} max={2} /></div> : null; })}
      </div>
      <div>
        <div style={{ overflow: "hidden", height: bx.h * size, margin: `0 ${-size * 0.1}px ${-size * 0.22}px`, padding: `0 ${size * 0.1}px ${size * 0.22}px`, boxSizing: "content-box" }}>
          <div style={{ transform: `translateY(${gone(f, out) * 150}%)` }}><Odometer value={val(f)} speed={val(f + 0.5) - val(f - 0.5)} digits={digits} {...o} face={st.display} size={size} color={hit > 0 ? mix(st.ink, st.accent, hit) : undefined} /></div>
        </div>
        {s.note && <div style={{ marginTop: Math.max(H * 0.035, size * (last > 999 ? 0.24 : 0.04)) }}><Lines f={f} at={fr(12)} out={ex(out)} text={s.note} face={st.text} size={Math.min(W, H) * 0.032} width={W - 2 * m} max={3} /></div>}
      </div>
    </div>
  );
};

// Parts of a whole, to scale, with a playhead. Widths are the true values.
export const stripW = (s: Sc<"strip">): When & { g: number; d: number } => { const g = stagger(s.items.length), d = fr(20), last = fr(6) + (s.items.length - 1) * g; return { g, d, land: Math.round(last + rest(EASE.heavy, d)), settled: Math.round(last + d + fr(4)) }; };
const Strip: React.FC<P<"strip">> = ({ s, st, f, W, H, m, end, out }) => {
  const k = stripW(s), w = W - 2 * m, gap = 6, total = s.items.reduce((a, x) => a + x.value, 0) || 1, show = fmt(s.items.map((x) => x.value)), vf = mid(st);
  const L = useMemo(() => {
    const hd = head(s.title, st.display, w * 0.8, H * 0.12), vs0 = H * 0.042, ns0 = Math.min(W, H) * 0.029, iw = s.items.map((it) => ((w - gap * (s.items.length - 1)) * it.value) / total);
    const need = s.items.map((it) => Math.max(widthOf(`${show(it.value)}`, vf, vs0) + widthOf(s.unit, vf, vs0 * 0.6), widthOf(it.name, st.text, ns0)) + vs0 * 0.4);
    const z = Math.min(1, ...iw.map((x, i) => (x + gap) / need[i])), stack = z < 0.72, q = stack ? 0.8 : z, rowH = (vs0 * 1.1 + ns0 * 1.45) * q + H * 0.012, ends: number[] = [];
    let x = 0;
    const tiles = s.items.map((_, i) => {
      const left = x, lw = need[i] * q, lx = Math.min(left, Math.max(0, w - lw)); // a label never leaves the strip
      let row = 0; // a label too wide for its tile steps down a row, on a leader, so the rows above stay clear
      if (stack && lw > iw[i] + gap) { row = 1; while (row < 3 && (ends[row] ?? -1) > lx) row++; ends[row] = lx + lw; }
      x += iw[i] + gap;
      return { left, iw: iw[i], lx, row };
    });
    const rows = Math.max(...tiles.map((t) => t.row)) + 1, labels = rows * rowH + H * 0.02, top0 = m + hd.h + H * 0.04, h = Math.max(H * 0.1, Math.min(H * 0.34, H - m - top0 - labels));
    return { tiles, q, rowH, vs: vs0 * q, ns: ns0 * q, h, top: Math.max(top0, Math.min(H * 0.5 - h * 0.28, H - m - labels - h)) };
  }, [s, st, W, H, m]);
  const stop = Math.min(Number.isFinite(out) ? out : Infinity, end - fr(8)), ph = track(f, [[k.settled - fr(4), 0], [Math.max(k.settled, stop), 1, EASE.even]]);
  return (
    <>
      <div style={{ position: "absolute", left: m, top: m }}><Head f={f} out={ex(out)} text={s.title} face={st.display} width={w * 0.8} size={H * 0.12} /></div>
      <div style={{ position: "absolute", left: m, top: L.top, width: w, height: L.h }}>
        {s.items.map((it, i) => {
          const t = L.tiles[i], at = fr(6) + i * k.g, a = EASE.heavy(ramp(f, at, at + k.d)) * (1 - gone(f, out, i * 0.5)), live = ph * w >= t.left && ph * w < t.left + t.iw + gap, on = at + rest(EASE.heavy, k.d);
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: t.left, top: 0, width: t.iw * a, height: L.h, overflow: "hidden", background: i === s.hot ? st.accent : st.second ?? st.ink }}>{it.image && <div style={{ width: t.iw, height: L.h }}><Drift f={f} end={end} by={0.04}>{media(it.image, { width: "100%", height: "100%", objectFit: "cover", filter: live ? "none" : "grayscale(1) brightness(0.72)" })}</Drift></div>}</div>
              {t.row > 0 && <div style={{ position: "absolute", left: t.lx + 1, top: L.h + 4, width: 2, height: (t.row * L.rowH + H * 0.02 - 8) * EASE.arrive(ramp(f, on, on + DUR.s)) * (1 - gone(f, out)), background: st.ink, opacity: 0.3 }} />}
              <div style={{ position: "absolute", left: t.lx + (t.row ? L.vs * 0.3 : 0), top: L.h + H * 0.02 + t.row * L.rowH }}>
                <div style={{ height: L.vs * 1.1, display: "flex", alignItems: "flex-end", color: live ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}><Rise f={f} at={on} out={ex(out)} text={show(it.value)} face={vf} size={L.vs} by="line" dur={fr(14)} optical={false} /><span style={{ ...css(vf, L.vs * 0.6), marginBottom: (1 - ink("0", vf).base) * 0.4 * L.vs, opacity: 0.7 * ramp(f, on + fr(4), on + fr(8)) * (1 - gone(f, out)) }}>{s.unit}</span></div>
                <div style={{ height: L.ns * 1.45, display: "flex", alignItems: "center", opacity: 0.75 }}><Rise f={f} at={on + fr(2)} out={ex(out)} text={it.name} face={st.text} size={L.ns} by="line" dur={fr(14)} /></div>
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ position: "absolute", left: ph * w - 2, top: -L.h * 0.09, width: 4, height: L.h * 1.18 * EASE.arrive(ramp(f, k.settled - fr(8), k.settled)) * (1 - gone(f, out)), background: st.accent }} />
      </div>
    </>
  );
};

// Ranked bars: names first, then the bars, then each value as its bar lands. One bar in colour: the point.
// A bar is a shape: in a playful or hype piece it overshoots, its value rides it, and the longest still fits.
export const barsW = (s: Sc<"bars">): When & { g: number; d: number; at: number } => { const g = stagger(s.items.length), d = fr(24), at = fr(12), last = at + (s.items.length - 1) * g; return { g, d, at, land: Math.round(last + rest(EASE.shape, d)), settled: Math.round(last + rest(EASE.shape, d) + fr(12)) }; };
const Bars: React.FC<P<"bars">> = ({ s, st, f, W, H, m, end, out }) => {
  const k = barsW(s), n = s.items.length, hot = s.hot ?? 0, w = W - 2 * m, show = fmt(s.items.map((x) => x.value)), max = Math.max(...s.items.map((i) => i.value), 1e-9);
  const L = useMemo(() => {
    const hd = head(s.title, st.display, w, H * 0.12), th = Math.max(H * 0.2, hd.h + H * 0.05), wide = (fs: number) => widest(s.items.map((i) => i.name), st.text, fs) + fs;
    let rh = Math.min(H * 0.13, (H - 2 * m - th) / n), fs = rh * 0.42;
    const tall = H > W || wide(fs) > w * 0.36; // long names go above their bars instead of squeezing them
    if (tall) { rh = Math.min(H * 0.2, (H - 2 * m - th) / n); fs = Math.min(Math.min(W, H) * 0.052, rh * 0.3); }
    const lw = tall ? 0 : wide(fs), vw = widest(s.items.map((i) => `${show(i.value)}${s.unit ?? ""}`), st.display, fs * 1.15) + fs;
    return { tall, rh, fs, lw, room: Math.max(w * 0.1, w - lw - vw) };
  }, [s, st, W, H, m]);
  return (
    <>
      <div style={{ position: "absolute", left: m, top: m }}><Head f={f} out={ex(out)} text={s.title} face={st.display} width={w} size={H * 0.12} /></div>
      <div style={{ position: "absolute", left: m, bottom: m, width: w }}>
        <Drift f={f} end={end} origin="0% 100%" style={{ height: "auto" }}>
          {s.items.map((it, i) => { const at = k.at + i * k.g, a = EASE.shape(ramp(f, at, at + k.d)) * (1 - gone(f, out, i * 0.5)), on = at + rest(EASE.shape, k.d) - fr(2); return (
            <div key={i} style={{ height: L.rh, display: "flex", alignItems: "center", flexWrap: L.tall ? "wrap" : undefined, alignContent: "center", rowGap: L.fs * 0.35 }}>
              <div style={{ width: L.tall ? "100%" : L.lw, height: L.fs * 1.1, display: "flex", alignItems: "center" }}><Rise f={f} at={fr(5) + i * k.g} out={ex(out)} text={it.name} face={st.text} size={Math.min(L.fs, fit([it.name], st.text, L.tall ? w : L.lw))} by="line" dur={fr(14)} /></div>
              <div style={{ width: (L.room * it.value * a) / (max * over()), height: L.tall ? L.rh * 0.36 : L.rh * 0.7, background: i === hot ? st.accent : st.second ?? st.ink }} />
              <div style={{ marginLeft: L.fs * 0.5, color: i === hot ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}><Rise f={f} at={on} out={ex(out)} text={`${show(it.value)}${s.unit ?? ""}`} face={st.display} size={L.fs * 1.15} by="line" dur={fr(14)} optical={false} /></div>
            </div>); })}
        </Drift>
      </div>
      {s.source && <div style={{ position: "absolute", right: m, bottom: m * 0.3, opacity: 0.6 }}><Lines f={f} at={k.settled - fr(8)} out={ex(out)} text={s.source} face={st.text} size={Math.min(W, H) * 0.024} width={w} max={1} align="right" /></div>}
    </>
  );
};

// A real screenshot, filmed: the camera goes where the cursor goes, and the cursor does the work.
export const demoW = (s: Sc<"demo">, c: C): When & { pts: { at: number; a: number }[] } => {
  const pts = s.steps.map((q, i) => { const at = Math.round(q.at * c.fps); return { at, a: Math.min(at, Math.max(i ? Math.round(s.steps[i - 1].at * c.fps) : 0, at - fr(18))) }; }), ev: Record<string, number> = {};
  let n = 0;
  s.steps.forEach((q, i) => { if (q.click) ev[`click${++n}`] = pts[i].at; });
  return { pts, ev, land: pts[0]?.at ?? 0, settled: (pts[pts.length - 1]?.at ?? 0) + fr(8) };
};
const Demo: React.FC<P<"demo">> = ({ s, st, f, W, H, m, out, fps }) => {
  const k = demoW(s, { end: 0, out, fps }), kind = s.frame ?? "card", bar = kind === "browser" ? 0.034 : 0, edge = kind === "phone" ? 0.024 : 0;
  const bw = Math.min(W - 2 * m, (H - 2 * m) / (1 / s.ratio + bar)) / (1 + 2 * edge), bh = bw / s.ratio, cw = bw * (1 + 2 * edge), chh = bh + bar * bw + 2 * edge * bw;
  // the camera eases the whole way; the cursor gets there a few frames earlier, on a slight arc
  const seg = (key: "x" | "y" | "zoom", early = 0) => { let v = s.steps[0][key] ?? 1; k.pts.forEach((p, i) => { if (i && f > p.a) v = lerp(s.steps[i - 1][key] ?? 1, s.steps[i][key] ?? 1, EASE.move(ramp(f, p.a, Math.max(p.a + 2, p.at - early)))); }); return v; };
  const z = seg("zoom"), tx = seg("x"), ty = seg("y"), i = k.pts.reduce((a, p, j) => (f > p.a ? j : a), 0), q = i ? ramp(f, k.pts[i].a, Math.max(k.pts[i].a + 2, k.pts[i].at - fr(4))) : 1;
  const dx = i ? s.steps[i].x - s.steps[i - 1].x : 0, dy = i ? s.steps[i].y - s.steps[i - 1].y : 0, arc = Math.sin(EASE.move(q) * Math.PI) * 0.1, x = seg("x", fr(4)) + dy * arc * (bh / bw), y = seg("y", fr(4)) - dx * arc * (bw / bh);
  const cx = lerp(0.5, tx, Math.min(1, (z - 1) * 1.6)), cy = lerp(0.5, ty, Math.min(1, (z - 1) * 1.6)), now = [...s.steps].reverse().find((p) => f >= Math.round(p.at * fps)), c = now?.click ? f - Math.round(now.at * fps) : -1;
  const shot = [...s.steps].reverse().find((p) => p.image && f >= Math.round(p.at * fps) + (p.click ? fr(3) : 0))?.image ?? s.image, shots = [...new Set([s.image, ...s.steps.map((p) => p.image).filter((p): p is string => !!p)])];
  const note = [...s.steps].reverse().find((p) => p.note && f >= Math.round(p.at * fps));
  return (
    <>
      <div style={{ position: "absolute", left: (W - cw) / 2, top: (H - chh) / 2, width: cw, height: chh, transform: `scale(${z}) translate(${(0.5 - cx) * 100 * (1 - 1 / z)}%, ${(0.5 - cy) * 100 * (1 - 1 / z)}%)` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: kind === "none" ? 0 : kind === "phone" ? bw * 0.13 : bw * 0.012, overflow: "hidden", background: kind === "phone" ? "#0c0c0e" : "#fff", boxShadow: kind === "none" ? undefined : `0 ${bw * 0.022}px ${bw * 0.06}px rgba(0,0,0,0.2), 0 ${bw * 0.003}px ${bw * 0.008}px rgba(0,0,0,0.22)` }}>
          {bar > 0 && <div style={{ height: bar * bw, background: "#ebebeb", display: "flex", alignItems: "center", gap: bw * 0.007, paddingLeft: bw * 0.014 }}>{[0, 1, 2].map((d) => <div key={d} style={{ width: bw * 0.009, height: bw * 0.009, borderRadius: "50%", background: "rgba(0,0,0,0.2)" }} />)}</div>}
          <div style={{ position: "absolute", left: edge * bw, top: (bar + edge) * bw, width: bw, height: bh, borderRadius: kind === "phone" ? bw * 0.105 : 0, overflow: "hidden" }}>{shots.map((src) => <div key={src} style={{ position: "absolute", inset: 0, opacity: src === shot ? 1 : 0 }}>{media(src, { width: "100%", height: "100%", display: "block" })}</div>)}</div>
        </div>
        <div style={{ position: "absolute", left: edge * bw + x * bw, top: (bar + edge) * bw + y * bh, width: 0, height: 0 }}>
          {c >= 0 && c < fr(12) && <div style={{ position: "absolute", left: 0, top: 0, width: bw * 0.05, height: bw * 0.05, marginLeft: -bw * 0.025, marginTop: -bw * 0.025, borderRadius: "50%", border: `${Math.max(1.5, bw * 0.0025)}px solid ${st.accent}`, transform: `scale(${lerp(0.3, 1, EASE.arrive(c / fr(12))) / Math.sqrt(z)})`, opacity: 1 - c / fr(12) }} />}
          <svg viewBox="0 0 24 24" style={{ position: "absolute", left: -bw * 0.004, top: -bw * 0.0026, width: bw * 0.026, transform: `scale(${(c >= 0 && c < fr(3) ? 0.94 : 1) / Math.sqrt(z)})`, transformOrigin: "15% 10%", overflow: "visible" }}><path d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.6 20 L10.7 13.6 L17 13.2 Z" fill="#111" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" /></svg>
        </div>
      </div>
      {note?.note && <div style={{ position: "absolute", left: m, bottom: m, background: st.ink, color: st.ground, padding: `${H * 0.012}px ${H * 0.022}px`, clipPath: `inset(0 ${(1 - EASE.snap(ramp(f, Math.round(note.at * fps), Math.round(note.at * fps) + DUR.s))) * 100}% 0 ${gone(f, out) * 100}%)` }}><Lines key={note.at} f={f} at={Math.round(note.at * fps) + fr(2)} out={ex(out)} text={note.note} face={st.display} size={H * 0.05} width={W - 2 * m - H * 0.05} max={2} /></div>}
    </>
  );
};

export { Say, Typed, Clip, Count, Strip, Bars, Demo };
