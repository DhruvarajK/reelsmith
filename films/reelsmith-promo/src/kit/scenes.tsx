import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, lerp, ramp, track } from "./time";
import { css, Face, fit, fitCount, Odometer, Reveal, widthOf } from "./type";

// The house style of ONE piece. Decide it from the subject, not from habit (references/design.md).
export type Style = { ground: string; ink: string; accent: string; second?: string; display: Face; text: Face; margin?: number };
type Common = { seconds: number; enter?: "cut" | "left" | "up" | "plate"; ground?: string; ink?: string };
export type Scene = Common & (
  | { kind: "say"; lines: string[]; hot?: string[]; fill?: number; align?: "left" | "right"; place?: "top" | "middle" | "bottom"; stretch?: boolean }
  | { kind: "type"; text: string; label?: string; cps?: number }
  | { kind: "clip"; src: string; from?: number; ratio?: number; caption?: string; open?: "caret" | "full" }
  | { kind: "count"; to: number; label: string; note?: string; times?: { n: number; label: string }[] }
  | { kind: "strip"; title: string; items: { name: string; value: number; image?: string }[]; unit: string; hot?: number }
  | { kind: "bars"; title: string; items: { name: string; value: number }[]; unit?: string; hot?: number; source?: string }
  | { kind: "demo"; image: string; ratio: number; steps: { at: number; x: number; y: number; zoom?: number; click?: boolean; note?: string }[] }
  | { kind: "mark"; word: string; line?: string; url?: string; logo?: string }
  | { kind: "own"; render: React.FC<{ f: number; style: Style; W: number; H: number }> }
);
type P<K extends Scene["kind"]> = { s: Extract<Scene, { kind: K }>; st: Style; f: number; W: number; H: number; m: number; end: number };

const Small: React.FC<{ st: Style; size: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ st, size, children, style }) => <div style={{ ...css(st.text, size), lineHeight: 1.3, whiteSpace: "normal", ...style }}>{children}</div>;
const media = (src: string, style: React.CSSProperties, from = 0) => (/\.(mp4|webm|mov)$/.test(src) ? <OffthreadVideo src={staticFile(src)} startFrom={from} muted style={style} /> : <Img src={staticFile(src)} style={style} />);

// A statement set as large as it will go. `stretch`: each line opens along the font's width axis.
const Say: React.FC<P<"say">> = ({ s, st, f, W, H, m }) => {
  const w = (W - 2 * m) * (s.fill ?? 1), size = fit(s.lines, st.display, w, H - 2 * m), hot = Object.fromEntries((s.hot ?? []).map((x) => [x, st.accent]));
  const v = s.place ?? "bottom";
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: v === "top" ? "flex-start" : v === "middle" ? "center" : "flex-end", alignItems: s.align === "right" ? "flex-end" : "flex-start" }}>
      {s.lines.map((l, i) => {
        const at = 2 + i * 7, wd = st.display.wdth ?? 100, face = s.stretch ? { ...st.display, wdth: lerp(62, wd, EASE.arrive(ramp(f, at, at + 26))) } : st.display;
        return <div key={i} style={{ height: size * 0.92, display: "flex", alignItems: "center" }}><Reveal f={f} at={at} text={l} face={face} size={size} by="word" hot={hot} /></div>;
      })}
    </div>
  );
};

// How typed words are set, and where the caret comes to rest (the next scene may open out of it).
const typeset = (s: Extract<Scene, { kind: "type" }>, st: Style, W: number, H: number, m: number) => {
  const lines: string[] = [""], size = Math.min(W, H * 1.2) * 0.088, face = { ...st.display, weight: 560 };
  for (const w of s.text.split(" ")) { const l = lines.length - 1; if (widthOf(`${lines[l]}${w}`, face, size) > W - 2 * m) lines.push(`${w} `); else lines[l] += `${w} `; }
  const small = Math.max(size * 0.24, Math.min(W, H) * 0.032), head = s.label ? small * 1.3 + size * 0.5 : 0, all = head + lines.length * size * 1.16;
  return { lines, size, small, face, caret: [m + widthOf(lines[lines.length - 1].trimEnd(), face, size) + size * 0.075, (H - all) / 2 + head + (lines.length - 0.5) * size * 1.16] as [number, number] };
};

// Words being typed, at the uneven speed of a person.
const Typed: React.FC<P<"type">> = ({ s, st, f, W, H, m }) => {
  const { fps } = useVideoConfig(), per = fps / (s.cps ?? 17);
  let t = 10, n = 0;
  for (; n < s.text.length; n++) { t += per * (0.55 + 0.9 * Math.abs(Math.sin(n * 2.7 + 1))) + (s.text[n - 1] === " " ? per * 0.5 : 0) + (/[.,]/.test(s.text[n - 1] ?? "") ? per * 4 : 0); if (t > f) break; }
  const { lines, size, small, face } = typeset(s, st, W, H, m);
  let left = n;
  const typing = f < t && n < s.text.length, on = typing || Math.floor(f / 16) % 2 === 0;
  return (
    <div style={{ position: "absolute", left: m, right: m, top: "50%", transform: "translateY(-50%)" }}>
      {s.label && <Small st={st} size={small} style={{ opacity: 0.62, marginBottom: size * 0.5 }}>{s.label}</Small>}
      {lines.map((l, i) => { const part = l.slice(0, Math.max(0, left)), here = left >= 0 && (left < l.length || i === lines.length - 1) && part.length >= 0; left -= l.length; const show = here && !(left >= 0 && i < lines.length - 1);
        return <div key={i} style={{ ...css(face, size), height: size * 1.16, display: "flex", alignItems: "center" }}>{part}{show && <span style={{ width: size * 0.07, height: size * 0.92, background: st.accent, opacity: on ? 1 : 0, marginLeft: size * 0.04 }} />}</div>; })}
    </div>
  );
};

// A picture or film. open "caret": it opens sideways out of the typing caret (a match cut from `type`).
const Clip: React.FC<P<"clip"> & { prev?: Scene }> = ({ s, st, f, W, H, m, prev }) => {
  const r = s.ratio ?? 16 / 9, full = s.open === "full", fw = full ? W : W - 2 * m, fh = full ? H : Math.min(H - 2 * m, fw / r);
  const a = s.open === "caret" ? EASE.heavy(ramp(f, 5, 27)) : 1, tall = s.open === "caret" ? EASE.arrive(ramp(f, 0, 12)) : 1, ch = Math.min(W, H * 1.2) * 0.081;
  const c = s.open === "caret" && prev?.kind === "type" ? typeset(prev, st, W, H, m).caret : [W / 2, H / 2], px = lerp(c[0], W / 2, a), py = lerp(c[1], H / 2, a);
  const w = lerp(Math.min(W, H * 1.2) * 0.0062, fw, a), h = lerp(ch, fh, s.open === "caret" ? Math.max(tall * 0.5, a) : 1);
  return (
    <>
      <div style={{ position: "absolute", left: px - w / 2, top: py - h / 2, width: w, height: h, overflow: "hidden", background: st.accent }}>
        <div style={{ position: "absolute", left: (w - fw) / 2, top: (h - fh) / 2, width: fw, height: fh, opacity: ramp(f, 5, 11) }}>{media(s.src, { width: "100%", height: "100%", objectFit: "cover" }, s.from)}</div>
      </div>
      {s.caption && <div style={{ position: "absolute", left: m, ...(full ? { bottom: H > W * 1.5 ? H * 0.2 : m } : { top: (H + fh) / 2 + m * 0.28 }) }}><Reveal f={f} at={26} text={s.caption} face={st.text} size={Math.min(W, H) * 0.032} by="line" /></div>}
    </>
  );
};

// One number, made physical. `times` multiplies it on screen, step by step.
const Count: React.FC<P<"count">> = ({ s, st, f, W, H, m }) => {
  const steps = s.times ?? [], each = 34, vals = steps.reduce((a, x) => [...a, a[a.length - 1] * x.n], [s.to]), last = vals[vals.length - 1];
  const digits = String(last).length, size = Math.min(fitCount(digits, st.display, W - 2 * m), H * 0.62);
  let v = track(f, [[0, 0], [24, s.to, EASE.arrive]]), k = 0;
  steps.forEach((_, i) => { const at = 40 + i * each; if (f >= at) { v = track(f, [[at, vals[i]], [at + 26, vals[i + 1], EASE.move]]); k = i + 1; } });
  const label = k === 0 ? s.label : steps[k - 1].label, at = k === 0 ? 4 : 40 + (k - 1) * each;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ height: H * 0.09 }}><Reveal key={k} f={f} at={at} text={label} face={{ ...st.display, weight: 560 }} size={Math.min(H * 0.062, fit([label], { ...st.display, weight: 560 }, W - 2 * m))} by="word" /></div>
      <div><Odometer value={Math.min(v, last)} digits={digits} face={st.display} size={size} color={k === steps.length && steps.length ? st.accent : undefined} />
        {s.note && <div style={{ marginTop: Math.max(H * 0.035, size * (last > 999 ? 0.24 : 0)) }}><Reveal f={f} at={12} text={s.note} face={st.text} size={Math.min(W, H) * 0.032} by="line" /></div>}</div>
    </div>
  );
};

// Parts of a whole, to scale, with a playhead. Widths are the true values.
const Strip: React.FC<P<"strip">> = ({ s, st, f, W, H, m, end }) => {
  const total = s.items.reduce((a, x) => a + x.value, 0), w = W - 2 * m, g = 6, h = H * 0.34, head = track(f, [[16, 0], [end - 8, 1, EASE.even]]);
  let x = 0;
  return (
    <>
      <div style={{ position: "absolute", left: m, top: m, maxWidth: w * 0.8 }}><Reveal f={f} at={2} text={s.title} face={st.display} size={fit([s.title], st.display, w * 0.72, H * 0.13)} /></div>
      <div style={{ position: "absolute", left: m, top: H * 0.5 - h * 0.28, width: w, height: h }}>
        {s.items.map((it, i) => {
          const iw = ((w - g * (s.items.length - 1)) * it.value) / total, a = EASE.heavy(ramp(f, 6 + i * 3, 26 + i * 3)), left = x, live = head * w >= left && head * w < left + iw;
          x += iw + g;
          return (
            <div key={i} style={{ position: "absolute", left, width: iw, top: 0, height: h }}>
              <div style={{ width: iw * a, height: h, overflow: "hidden", background: i === s.hot ? st.accent : st.second ?? st.ink, position: "relative" }}>{it.image && <div style={{ width: iw, height: h }}>{media(it.image, { width: "100%", height: "100%", objectFit: "cover", filter: live ? "none" : "grayscale(1) brightness(0.72)" })}</div>}</div>
              <div style={{ marginTop: h * 0.07, opacity: ramp(f, 16 + i * 3, 20 + i * 3), ...css({ ...st.display, weight: 640 }, H * 0.042), color: live ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}>{s.items.some((y) => y.value % 1) ? it.value.toFixed(1) : it.value}<span style={{ fontSize: "0.6em", opacity: 0.7 }}>{s.unit}</span></div>
              <div style={{ marginTop: h * 0.03, opacity: 0.75 * ramp(f, 18 + i * 3, 22 + i * 3), ...css(st.text, Math.min(W, H) * 0.029) }}>{widthOf(it.name, st.text, Math.min(W, H) * 0.029) < iw ? it.name : ""}</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: head * w - 2, top: -h * 0.09, width: 4, height: h * 1.18, background: st.accent, opacity: ramp(f, 14, 16) }} />
      </div>
    </>
  );
};

// Ranked bars: labels on the bars, no axis, one bar in colour, because one bar is the point.
const Bars: React.FC<P<"bars">> = ({ s, st, f, W, H, m }) => {
  const max = Math.max(...s.items.map((i) => i.value)), n = s.items.length, hot = s.hot ?? 0, th = H * 0.2, tall = H > W, rh = Math.min(H * (tall ? 0.2 : 0.13), (H - 2 * m - th) / n), fs = tall ? Math.min(W * 0.052, rh * 0.3) : rh * 0.42;
  const lw = tall ? 0 : Math.max(...s.items.map((i) => widthOf(i.name, st.text, fs))) + fs, vw = Math.max(...s.items.map((i) => widthOf(`${i.value}${s.unit ?? ""}`, st.display, fs * 1.15))) + fs, room = W - 2 * m - lw - vw;
  return (
    <>
      <div style={{ position: "absolute", left: m, top: m }}><Reveal f={f} at={2} text={s.title} face={st.display} size={fit([s.title], st.display, W - 2 * m, H * 0.11)} /></div>
      <div style={{ position: "absolute", left: m, bottom: m }}>
        {s.items.map((it, i) => { const at = 12 + i * 3, a = EASE.arrive(ramp(f, at, at + 26)); return (
          <div key={i} style={{ height: rh, display: "flex", alignItems: "center", flexWrap: tall ? "wrap" : undefined, alignContent: "center", rowGap: fs * 0.35 }}>
            <div style={{ ...css(st.text, fs), width: tall ? "100%" : lw, opacity: ramp(f, at - 4, at) }}>{it.name}</div>
            <div style={{ width: (room * it.value * a) / max, height: tall ? rh * 0.36 : rh * 0.7, background: i === hot ? st.accent : st.second ?? st.ink }} />
            <div style={{ ...css(st.display, fs * 1.15), marginLeft: fs * 0.5, opacity: ramp(f, at, at + 6), color: i === hot ? st.accent : undefined, fontVariantNumeric: "tabular-nums" }}>{Math.round(it.value * a * 10) / 10}{s.unit}</div>
          </div>); })}
      </div>
      {s.source && <div style={{ position: "absolute", right: m, bottom: m * 0.4, ...css(st.text, Math.min(W, H) * 0.024), opacity: 0.6 }}>{s.source}</div>}
    </>
  );
};

// A real screenshot, filmed: the camera goes where the cursor goes, and the cursor does the work.
const Demo: React.FC<P<"demo">> = ({ s, st, f, W, H, m }) => {
  const { fps } = useVideoConfig(), bw = Math.min(W - 2 * m, (H - 2 * m) * s.ratio), bh = bw / s.ratio, k = (i: "x" | "y" | "zoom"): [number, number][] => s.steps.flatMap((q): [number, number][] => [[q.at * fps - 18, NaN], [q.at * fps, q[i] ?? 1]]);
  const hold = (ks: [number, number][]) => { let v = ks[1][1]; return ks.map(([a, b]): [number, number] => { if (Number.isNaN(b)) return [a, v]; v = b; return [a, b]; }); };
  const x = track(f, hold(k("x"))), y = track(f, hold(k("y"))), z = track(f, hold(k("zoom"))), cx = lerp(0.5, x, Math.min(1, (z - 1) * 1.6)), cy = lerp(0.5, y, Math.min(1, (z - 1) * 1.6));
  const cur = [...s.steps].reverse().find((q) => f >= q.at * fps), c = cur?.click ? f - cur.at * fps : -1, press = c >= 0 && c < 8 ? 1 - 0.16 * Math.sin((c / 8) * Math.PI) : 1;
  return (
    <>
      <div style={{ position: "absolute", left: (W - bw) / 2, top: (H - bh) / 2, width: bw, height: bh, transform: `scale(${z}) translate(${(0.5 - cx) * 100 * (1 - 1 / z) * 1.0}%, ${(0.5 - cy) * 100 * (1 - 1 / z)}%)` }}>
        {media(s.image, { width: "100%", height: "100%", display: "block" })}
        <svg viewBox="0 0 24 24" style={{ position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, width: bw * 0.026, transform: `scale(${press / Math.sqrt(z)})`, transformOrigin: "15% 10%", overflow: "visible" }}><path d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.6 20 L10.7 13.6 L17 13.2 Z" fill="#111" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" /></svg>
      </div>
      {cur?.note && <div style={{ position: "absolute", left: m, bottom: m, background: st.ink, color: st.ground, padding: `${H * 0.012}px ${H * 0.022}px` }}><Reveal key={cur.at} f={f} at={cur.at * fps} text={cur.note} face={st.display} size={H * 0.05} /></div>}
    </>
  );
};

// The end. The name is set once, large, and then it stays still.
const Mark: React.FC<P<"mark">> = ({ s, st, f, W, H, m }) => {
  const size = Math.min(fit([s.word], st.display, W - 2 * m), H * 0.5), wd = st.display.wdth ?? 100;
  return (
    <div style={{ position: "absolute", inset: m, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>{s.line && <Reveal f={f} at={16} text={s.line} face={{ ...st.display, weight: 560 }} size={H * 0.056} />}</div>
        {s.logo && <Img src={staticFile(s.logo)} style={{ height: H * 0.13, opacity: ramp(f, 12, 14) }} />}
      </div>
      <div>
        {s.url && <div style={{ marginBottom: H * 0.03 }}><Reveal f={f} at={26} text={s.url} face={st.text} size={H * 0.032} by="line" /></div>}
        <div style={{ height: size * 0.8, display: "flex", alignItems: "center" }}><Reveal f={f} at={0} text={s.word} face={{ ...st.display, wdth: lerp(62, wd, EASE.arrive(ramp(f, 2, 30))) }} size={size} by="letter" gap={1} /></div>
      </div>
    </div>
  );
};

const KINDS: Record<Exclude<Scene["kind"], "own">, React.FC<any>> = { say: Say, type: Typed, clip: Clip, count: Count, strip: Strip, bars: Bars, demo: Demo, mark: Mark };

export const ENTER = 14; // frames a moving entrance overlaps the scene before it
// Two scenes are one space: when the next one pushes in, this one is pushed out by the same move.
export const Play: React.FC<{ scene: Scene; style: Style; prev?: Scene; next?: Scene["enter"]; length: number }> = ({ scene: s, style, prev, next, length }) => {
  const f = useCurrentFrame(), { width: W, height: H } = useVideoConfig();
  const st = { ...style, ground: s.ground ?? style.ground, ink: s.ink ?? style.ink }, e = s.enter ?? "cut";
  const a = e === "cut" ? 1 : EASE.heavy(ramp(f, 0, ENTER)), b = !next || next === "cut" || next === "plate" ? 0 : EASE.heavy(ramp(f, length, length + ENTER));
  const x = (e === "left" ? (1 - a) * W : 0) - (next === "left" ? b * W : 0), y = (e === "up" ? (1 - a) * H : 0) - (next === "up" ? b * H : 0);
  const local = e === "cut" ? f : f - Math.round(ENTER * 0.45), K = s.kind === "own" ? null : KINDS[s.kind];
  // On 9:16 the app covers the top and the bottom of the frame, so scenes are laid out in what is left. Full-frame clips still fill it.
  const phone = H > W * 1.5 && !(s.kind === "clip" && s.open === "full"), h = phone ? H * 0.69 : H;
  return (
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px)`, background: st.ground, color: st.ink, overflow: "hidden", clipPath: e === "plate" ? `inset(0 ${(1 - a) * 100}% 0 0)` : undefined }}>
      {s.kind === "own" ? <s.render f={local} style={st} W={W} H={H} /> : K && <div style={{ position: "absolute", left: 0, top: phone ? H * 0.11 : 0, width: W, height: h }}><K s={s} st={st} prev={prev} f={local} W={W} H={h} m={(style.margin ?? 0.07) * Math.min(W, H) * (W > H ? 1.2 : 1)} end={length} /></div>}
    </AbsoluteFill>
  );
};
