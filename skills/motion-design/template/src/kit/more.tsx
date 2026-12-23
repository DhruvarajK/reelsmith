import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, Img, staticFile } from "remotion";
import { C, ex, head, Head, loud, media, mid, P, Sc, sub, When } from "./base";
import { Drift } from "./parts";
import type { Box, Style, Word } from "./plan";
import { DUR, EASE, fr, lerp, ramp, rest, stagger } from "./time";
import { balance, bare, css, Face, fit, letters, Lines, para, Rise, widthOf, wrap } from "./type";

const LEAVE = () => Math.round(fr(18) * 0.62);
const gone = (f: number, out: number, i = 0) => (Number.isFinite(out) ? EASE.leave(ramp(f, out + i, out + i + LEAVE())) : 0);

// A logo. An SVG made of shapes is drawn on, line by line, then filled. Anything else rises from behind an
// edge. It never just appears.
const Logo: React.FC<{ src: string; f: number; at: number; out: number; height: number; color: string }> = ({ src, f, at, out, height, color }) => {
  const svg = /\.svg(\?.*)?$/i.test(src), [code, set] = useState<string | null>(null), [h] = useState(() => (svg ? delayRender(`Loading ${src}`) : null)), ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (h === null) return;
    fetch(staticFile(src)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`Logo not found: public/${src}`)))).then((t) => { set(/<(path|line|polyline|polygon|circle|ellipse|rect)\b/.test(t) ? t.slice(t.indexOf("<svg")) : ""); continueRender(h); }).catch((e) => cancelRender(e));
  }, []);
  const a = EASE.move(ramp(f, at, at + fr(30))), fill = ramp(f, at + fr(22), at + fr(34)), o = gone(f, out);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector("svg");
    if (!el) return;
    el.setAttribute("height", String(height)); el.removeAttribute("width"); (el as SVGSVGElement).style.overflow = "visible"; (el as SVGSVGElement).style.display = "block";
    el.querySelectorAll<SVGGeometryElement>("path,line,polyline,polygon,circle,ellipse,rect").forEach((p) => {
      const cs = getComputedStyle(p), len = p.getTotalLength?.() || 1, paint = p.dataset.paint ?? (p.dataset.paint = cs.fill !== "none" ? cs.fill : cs.stroke !== "none" ? cs.stroke : color), wide = p.dataset.wide ?? (p.dataset.wide = cs.stroke !== "none" ? cs.strokeWidth : "");
      p.style.stroke = paint; p.style.strokeWidth = wide || `${Math.max(1, ((el as SVGSVGElement).viewBox.baseVal.height || 100) * 0.012)}px`; p.style.strokeDasharray = `${len}`; p.style.strokeDashoffset = `${len * (1 - a)}`; p.style.fillOpacity = `${fill}`; p.style.strokeOpacity = wide ? "1" : `${1 - fill}`;
    });
  });
  if (svg && code === null) return null;
  return (
    <div style={{ overflow: "hidden", height }}>
      <div style={{ transform: `translateY(${((code ? 0 : 1 - EASE.arrive(ramp(f, at, at + fr(18)))) + o) * 102}%)` }}>
        {code ? <div ref={ref} dangerouslySetInnerHTML={{ __html: code }} /> : <Img src={staticFile(src)} style={{ height, display: "block" }} />}
      </div>
    </div>
  );
};

// The end. The name is set once, large, and then it stays still.
export const markW = (s: Sc<"mark">): When & { g: number } => { const n = letters(s.word).length, g = stagger(n, 1.2, 12), last = (n - 1) * g; return { g, land: Math.round(last + rest(EASE.arrive, fr(18))), settled: Math.max(fr(26), s.url ? fr(34) : s.line ? fr(26) : 0) }; };
export const Mark: React.FC<P<"mark">> = ({ s, st, f, W, H, m, out }) => {
  const k = markW(s), size = Math.min(fit([s.word], st.display, W - 2 * m), H * 0.5), wd = st.display.wdth ?? 100, lh = H * 0.13;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: m }}>
        <div>{s.line && <Lines f={f} at={fr(14)} out={ex(out)} text={s.line} face={sub(st)} size={H * 0.056} width={W - 2 * m - (s.logo ? lh * 2.5 + m : 0)} max={2} />}</div>
        {s.logo && <Logo src={s.logo} f={f} at={fr(8)} out={out} height={lh} color={st.ink} />}
      </div>
      <div>
        {s.url && <div style={{ marginBottom: H * 0.03 }}><Lines f={f} at={fr(22)} out={ex(out)} text={s.url} face={st.text} size={H * 0.032} width={W - 2 * m} max={1} /></div>}
        <div style={{ height: size * 0.8, display: "flex", alignItems: "center" }}><Rise f={f} at={0} out={ex(out)} text={s.word} face={{ ...st.display, wdth: Math.round(lerp(62, wd, EASE.arrive(ramp(f, fr(2), fr(30)))) * 2) / 2 }} size={size} by="letter" gap={k.g} /></div>
      </div>
    </div>
  );
};

// An opening or a chapter: a small line above, the headline, one line under it.
const heads = (s: Sc<"title">) => (Array.isArray(s.head) ? s.head : [s.head]);
export const titleW = (s: Sc<"title">): When & { g: number; at: number; under: number } => {
  const n = heads(s).join(" ").split(" ").length, g = stagger(n), at = s.kicker ? fr(6) : fr(2), last = at + (n - 1) * g, under = Math.round(last + fr(8));
  return { g, at, under, land: Math.round(last + rest(EASE.arrive, fr(18))), settled: s.sub ? under + fr(12) : Math.round(last + fr(12)) };
};
export const Title: React.FC<P<"title">> = ({ s, st, f, W, H, m, out }) => {
  const k = titleW(s), w = W - 2 * m, v = s.place ?? "bottom", ks = Math.min(W, H) * 0.03, ss = Math.min(W, H) * 0.04, hot = Object.fromEntries((s.hot ?? []).map((x) => [x, st.accent]));
  const L = useMemo(() => {
    const room = H - 2 * m - (s.kicker ? ks * 2.6 : 0) - (s.sub ? ss * 3.4 : 0), tries = Array.isArray(s.head) ? [s.head] : [1, 2, 3].map((n) => balance(s.head as string, n));
    return tries.map((lines) => ({ lines, size: Math.min(fit(lines, st.display, w, room, 0.96), H * 0.26) })).sort((a, b) => b.size - a.size)[0];
  }, [s, st, W, H, m]);
  let seen = 0;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: v === "top" ? "flex-start" : v === "middle" ? "center" : "flex-end" }}>
      {s.kicker && <div style={{ display: "flex", alignItems: "center", gap: ks * 0.6, height: ks * 1.4, marginBottom: ks * 1.2 }}>
        <div style={{ width: ks * 1.6 * EASE.snap(ramp(f, fr(1), fr(1) + DUR.s)) * (1 - gone(f, out)), height: Math.max(2, ks * 0.14), background: s.hot ? st.ink : st.accent }} />
        <Rise f={f} at={fr(3)} out={ex(out)} text={s.kicker} face={{ ...st.text, tracking: 0.06, caps: true, weight: Math.max(st.text.weight ?? 500, 500) }} size={ks} by="line" dur={fr(14)} />
      </div>}
      {L.lines.map((l, i) => { const at = k.at + seen * k.g; seen += l.split(" ").length; return <div key={i} style={{ height: L.size * 0.96, display: "flex", alignItems: "center" }}><Rise f={f} at={at} out={ex(out)} gap={k.g} text={l} face={st.display} size={L.size} hot={hot} mark={st.hot} over={st.ground} how={st.reveal} /></div>; })}
      {s.sub && <div style={{ marginTop: ss * 0.9, opacity: 0.78 }}><Lines f={f} at={k.under} out={ex(out)} text={s.sub} face={st.text} size={ss} width={w * (W > H ? 0.7 : 1)} max={2} /></div>}
    </div>
  );
};

// Steps or reasons, one at a time. The one being said is in ink, the ones already said step back.
export const listW = (s: Sc<"list">, c: C): When & { t0: number; step: number } => {
  const n = Math.max(1, s.items.length), t0 = s.title ? fr(14) : fr(4), stop = Math.min(c.end, Number.isFinite(c.out) ? c.out : c.end) - fr(4), step = Math.max(fr(10), (stop - t0) / n);
  return { t0, step, land: Math.round(t0 + rest(EASE.arrive, fr(16))), settled: Math.round(t0 + (n - 1) * step + fr(12)), ev: Object.fromEntries(s.items.map((_, i) => [`item${i + 1}`, Math.round(t0 + i * step + rest(EASE.arrive, fr(16)))])) };
};
export const List: React.FC<P<"list">> = ({ s, st, f, W, H, m, end, out, fps }) => {
  const k = listW(s, { end, out, fps }), w = W - 2 * m, n = s.items.length, face = mid(st), num = s.numbered !== false;
  const L = useMemo(() => {
    const hd = s.title ? head(s.title, st.display, w, H * 0.1) : { h: 0 }, room = H - 2 * m - (hd.h ? hd.h + H * 0.05 : 0), row = Math.min(H * 0.15, room / n), big = Math.min(row * 0.7, Math.min(W, H) * 0.1), nw = num ? big * 1.5 : 0;
    const size = Math.max(Math.min(big, fit(s.items, face, w - nw)), Math.min(big, Math.min(W, H) * 0.04)); // long items wrap instead of shrinking away
    const items = s.items.map((t) => para(t, face, size, w - nw, 2, 0.8));
    return { row: Math.max(row, Math.max(...items.map((p) => p.lines.length)) * size * 1.08), size, nw, items };
  }, [s, st, W, H, m]);
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div>{s.title && <Head f={f} out={ex(out)} text={s.title} face={st.display} width={w} size={H * 0.1} />}</div>
      <div>
        {s.items.map((_, i) => {
          const at = Math.round(k.t0 + i * k.step), next = Math.round(k.t0 + (i + 1) * k.step), now = f >= at && (i === n - 1 || f < next), dim = i < n - 1 ? lerp(1, 0.3, ramp(f, next - fr(2), next + fr(6))) : 1, p = L.items[i];
          return (
            <div key={i} style={{ height: L.row, display: "flex", alignItems: "center", opacity: dim }}>
              {num && <div style={{ width: L.nw, color: now ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}><Rise f={f} at={at} out={ex(out)} text={String(i + 1).padStart(2, "0")} face={st.text} size={L.size * 0.42} by="line" dur={fr(14)} optical={false} /></div>}
              <div>{p.lines.map((l, j) => <div key={j} style={{ height: p.size * 1.08, display: "flex", alignItems: "center" }}><Rise f={f} at={at + j * fr(2)} out={ex(out)} text={l} face={face} size={p.size} dur={fr(16)} /></div>)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Something a real person said, and who. The opening mark hangs outside the edge the lines share.
export const quoteW = (s: Sc<"quote">): When & { by: number } => ({ by: fr(24), land: fr(14) + rest(EASE.arrive, fr(18)), settled: fr(36) });
export const Quote: React.FC<P<"quote">> = ({ s, st, f, W, H, m, out }) => {
  const k = quoteW(s), face = sub(st), text = s.text.trim().replace(/^["\u201c]|["\u201d]$/g, ""), hot = Object.fromEntries((s.hot ?? []).map((x) => [x, st.accent])), bs = Math.min(W, H) * 0.036;
  const L = useMemo(() => {
    const hang = (z: number) => widthOf("\u201c", face, z), room = H - 2 * m - bs * 4.6;
    let size = Math.min(H * 0.16, Math.min(W, H) * 0.14), lines = wrap(`${text}\u201d`, face, size, W - 2 * m - hang(size));
    while (lines.length * size * 1.1 > room && size > 16) { size *= 0.94; lines = wrap(`${text}\u201d`, face, size, W - 2 * m - hang(size)); }
    return { size, lines, hang: hang(size) };
  }, [s, st, W, H, m]);
  const g = stagger(text.split(/\s+/).length, 2, 12);
  let seen = 0;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ paddingLeft: L.hang, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: L.size * 1.1, display: "flex", alignItems: "center" }}><Rise f={f} at={fr(2)} out={ex(out)} text={"\u201c"} face={face} size={L.size} by="line" color={s.hot ? undefined : st.accent} optical={false} /></div>
        {L.lines.map((l, i) => { const at = fr(2) + seen * g; seen += l.split(" ").length; return <div key={i} style={{ height: L.size * 1.1, display: "flex", alignItems: "center" }}><Rise f={f} at={at} out={ex(out)} gap={g} text={l} face={face} size={L.size} hot={hot} mark={st.hot} over={st.ground} optical={false} /></div>; })}
        <div style={{ marginTop: bs * 1.4, display: "flex", alignItems: "center", gap: bs * 0.7 }}>
          <div style={{ width: bs * 2 * EASE.snap(ramp(f, k.by - fr(4), k.by + fr(6))) * (1 - gone(f, out)), height: Math.max(2, bs * 0.1), background: st.ink }} />
          <Rise f={f} at={k.by} out={ex(out)} text={s.by} face={mid(st)} size={bs} by="line" dur={fr(14)} optical={false} />
          {s.role && <span style={{ opacity: 0.66, display: "inline-flex" }}><Rise f={f} at={k.by + fr(3)} out={ex(out)} text={s.role} face={st.text} size={Math.min(bs * 0.9, fit([s.role], st.text, Math.max(40, W - 2 * m - L.hang - bs * 3.5 - widthOf(s.by, mid(st), bs))))} by="line" dur={fr(14)} optical={false} /></span>}
        </div>
      </div>
    </div>
  );
};

// Two things in the same frame, set the same way, so the only thing that differs is the difference.
export const versusW = (s: Sc<"versus">): When & { a: number; b: number; d: number } => { const a = s.title ? fr(10) : fr(3), b = a + fr(16), d = b + fr(14); return { a, b, d, land: b + rest(EASE.arrive, fr(18)), settled: (s.diff ? d : b) + fr(14), ev: { a: a + rest(EASE.arrive, fr(18)), b: b + rest(EASE.arrive, fr(18)) } }; };
export const Versus: React.FC<P<"versus">> = ({ s, st, f, W, H, m, end, out }) => {
  const k = versusW(s), w = W - 2 * m, cols = W > H * 1.05, hot = s.hot ?? "b", gap = Math.min(W, H) * 0.05, ns = Math.min(W, H) * 0.032;
  const hd = s.title ? head(s.title, st.display, w, H * 0.1).h + H * 0.04 : 0, cw = cols ? (w - gap) / 2 : w, chh = cols ? H - 2 * m - hd : (H - 2 * m - hd - gap) / 2, pic = s.a.image || s.b.image ? chh * (cols ? 0.5 : 0.42) : 0;
  const size = Math.min(fit([s.a.value], st.display, cw), fit([s.b.value], st.display, cw), (chh - pic - ns * 4.4) * 0.9, H * 0.28), mute = lerp(1, 0.42, ramp(f, k.b + fr(4), k.b + fr(14)));
  const side = (x: "a" | "b") => {
    const v = s[x], at = k[x], on = x === hot, i = x === "a" ? 0 : 1;
    return (
      <div key={x} style={{ position: "absolute", left: cols ? i * (cw + gap) : 0, top: hd + (cols ? 0 : i * (chh + gap)), width: cw, height: chh, display: "flex", flexDirection: "column", justifyContent: "flex-end", opacity: on ? 1 : mute }}>
        {v.image && <div style={{ height: pic, marginBottom: ns, overflow: "hidden", clipPath: `inset(0 ${(1 - EASE.heavy(ramp(f, at, at + DUR.l))) * 100}% 0 ${gone(f, out) * 100}%)` }}><Drift f={f} end={end} by={0.03}>{media(v.image, { width: "100%", height: "100%", objectFit: "cover" })}</Drift></div>}
        <div style={{ height: ns * 1.5, display: "flex", alignItems: "center" }}><Rise f={f} at={at} out={ex(out)} text={v.name} face={st.text} size={Math.min(ns, fit([v.name], st.text, cw))} by="line" dur={fr(14)} /></div>
        <div style={{ height: size * 0.96, display: "flex", alignItems: "center", color: on ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}><Rise f={f} at={at + fr(2)} out={ex(out)} text={v.value} face={st.display} size={size} /></div>
        <div style={{ height: ns * 2.2, display: "flex", alignItems: "flex-end" }}>{on && s.diff && <Rise f={f} at={k.d} out={ex(out)} text={s.diff} face={mid(st)} size={Math.min(ns * 1.25, fit([s.diff], mid(st), cw))} by="line" dur={fr(14)} hot={{ [bare(s.diff)]: st.accent }} mark="under" />}</div>
      </div>
    );
  };
  return (
    <>
      {s.title && <div style={{ position: "absolute", left: m, top: m }}><Head f={f} out={ex(out)} text={s.title} face={st.display} width={w} size={H * 0.1} /></div>}
      <div style={{ position: "absolute", left: m, top: m, width: w, height: H - 2 * m }}>
        {side("a")}{side("b")}
        <div style={cols ? { position: "absolute", left: cw + gap / 2 - 1, top: hd, width: 2, height: chh * EASE.heavy(ramp(f, k.a, k.a + DUR.l)) * (1 - gone(f, out)), background: st.ink, opacity: 0.16 } : { position: "absolute", left: 0, top: hd + chh + gap / 2 - 1, height: 2, width: w * EASE.heavy(ramp(f, k.a, k.a + DUR.l)) * (1 - gone(f, out)), background: st.ink, opacity: 0.16 }} />
      </div>
    </>
  );
};

// Captions timed to the words: a few words a page, the one being spoken in the accent. No fades, no bounce:
// a page is simply there when its first word is said.
const pages = (words: Word[], max: number) => {
  const out: Word[][] = [];
  words.forEach((w, i) => { const p = out[out.length - 1], prev = words[i - 1]; if (!p || p.length >= max || p.map((x) => x.text).join(" ").length + w.text.length > 16 || w.s - prev.e > 0.35 || /[.?!,;:]$/.test(prev.text)) out.push([w]); else p.push(w); });
  return out;
};
export const Caps: React.FC<{ words: Word[]; t: number; fps: number; face: Face; size: number; width: number; color: string; accent: string; max?: number; edge?: boolean }> = ({ words, t, fps, face, size, width, color, accent, max = 3, edge }) => {
  const ps = useMemo(() => pages(words, max), [words, max]), i = ps.findIndex((p, j) => t >= p[0].s && t < Math.min(ps[j + 1]?.[0].s ?? Infinity, p[p.length - 1].e + 0.4));
  if (i < 0) return null;
  const p = ps[i], z = Math.min(size, fit(p.map((w) => w.text), face, width)), pop = lerp(0.94, 1, EASE.snap(ramp((t - p[0].s) * fps, 0, fr(4))));
  return (
    <div style={{ width, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: z * 0.26, rowGap: z * 0.08, transform: `scale(${pop})`, ...css(face, z), lineHeight: 1.08, color, ...(edge ? { WebkitTextStroke: `${z * 0.1}px rgba(0,0,0,0.82)`, paintOrder: "stroke fill", textShadow: `0 ${z * 0.05}px ${z * 0.16}px rgba(0,0,0,0.5)` } : {}) }}>
      {p.map((w, j) => <span key={j} style={{ color: t >= w.s && t < (p[j + 1]?.s ?? w.e + 0.4) ? accent : undefined }}>{w.text}</span>)}
    </div>
  );
};
export const capSize = (W: number, H: number) => (H > W * 1.5 ? W * 0.078 : Math.min(W, H) * 0.074);
export const captionsW = (s: Sc<"captions">, c: C): When => { const a = Math.round((s.words[0]?.s ?? 0) * c.fps); return { land: a, settled: a }; };
export const Captions: React.FC<P<"captions">> = ({ s, st, f, W, H, end, box, fps }) => (
  <>
    {s.src && <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}><Drift f={f} end={end}>{media(s.src, { width: "100%", height: "100%", objectFit: "cover" }, s.from)}</Drift></div>}
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", alignItems: s.src ? "flex-end" : "center" }}><Caps words={s.words} t={f / fps} fps={fps} face={loud(st)} size={capSize(W, H) * (s.src ? 1 : 1.5)} width={box.w} color={s.src ? "#fff" : st.ink} accent={st.accent} max={s.max} edge={!!s.src} /></div>
  </>
);
// The same captions over a whole film (the board's CAPTIONS, timed on the film's clock).
export const CapsOver: React.FC<{ words: Word[]; f: number; fps: number; st: Style; W: number; H: number; box: Box }> = ({ words, f, fps, st, W, H, box }) => (
  <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", alignItems: "flex-end" }}><Caps words={words} t={f / fps} fps={fps} face={loud(st)} size={capSize(W, H)} width={box.w} color="#fff" accent={st.accent} edge /></div>
);
