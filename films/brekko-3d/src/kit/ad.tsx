import React from "react";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { clamp01, eback, eio, eout, ramp } from "./helpers";

// Parts for story ADS (the story-ads skill): safe areas, a hook title, word-highlighted captions,
// an end card with a call to action, a phone frame, and comic effects (impact stars, speed lines,
// sweat drops, "!" pops, speech bubbles). All drawn in code. Works in any shape (9:16, 4:5, 1:1, 16:9).

export const { fontFamily: adFont } = loadFont("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });

// ───────────── Safe areas ─────────────
// Where text and the product may sit without being covered by the app's own UI.
// 9:16 uses the area TikTok, Instagram Reels and YouTube Shorts all leave clear on 1080 × 1920
// (from HyperFrames' vertical guide): y 288–1248, x up to 888 (the action rail is to the right),
// narrowing to x ≤ 780 below y 840 where TikTok's rail widens. Kept symmetric so centred text stays
// centred: x 192–888 above y 840, x 300–780 below it. These drift with app updates; re-check them.
export type SafeArea = { top: number; bottom: number; left: number; right: number; lowFrom: number; lowLeft: number; lowRight: number };
export const safeArea = (width: number, height: number): SafeArea => {
  const r = width / height;
  if (r < 0.7) {
    const s = width / 1080;
    return { top: 288 * s, bottom: 1248 * s, left: 192 * s, right: 888 * s, lowFrom: 840 * s, lowLeft: 300 * s, lowRight: 780 * s };
  }
  const box = r < 1.2
    ? { top: height * 0.07, bottom: height * 0.86, left: width * 0.07, right: width * 0.93 } // 4:5, 1:1
    : { top: height * 0.06, bottom: height * 0.9, left: width * 0.06, right: width * 0.94 }; // 16:9
  return { ...box, lowFrom: box.bottom, lowLeft: box.left, lowRight: box.right };
};
// The horizontal limits of the safe area at a given height (narrower low in a 9:16 frame).
export const safeX = (sa: SafeArea, y: number) => (y >= sa.lowFrom ? [sa.lowLeft, sa.lowRight] : [sa.left, sa.right]);

// A camera for worlds drawn in the film's own pixel space (an ad drawn for 1080 × 1920 directly).
export const frameTransform = (cam: { cx: number; cy: number; z: number }, width: number, height: number, shake: [number, number] = [0, 0]) =>
  `translate(${width / 2 + shake[0]} ${height / 2 + shake[1]}) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;

// Screen shake for impacts: returns an [x, y] offset that dies out over `dur` frames.
export const shake = (f: number, at: number, dur = 12, amp = 14): [number, number] => {
  if (f < at || f > at + dur) return [0, 0];
  const k = 1 - (f - at) / dur;
  return [Math.sin((f - at) * 2.7) * amp * k, Math.cos((f - at) * 3.3) * amp * 0.7 * k];
};

// ───────────── Text ─────────────
// Classic short-form caption style: white fill, black outline, bold rounded font, no pill.
const strokeStyle = (px: number, fill = "#ffffff", stroke = "#111111"): React.CSSProperties => ({
  color: fill,
  WebkitTextStroke: `${px}px ${stroke}`,
  paintOrder: "stroke fill",
  textShadow: `0 ${px * 0.6}px 0 ${stroke}`,
});

// Words wrapped in *stars* get the accent colour: "POV: your alarm clock has *whiskers*".
const accentWords = (text: string, accent: string) =>
  text.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("*") ? <span key={i} style={{ color: accent }}>{part.slice(1, -1)}</span> : <span key={i}>{part}</span>,
  );

// The hook title: big text at the top of the safe area for the first seconds (the sound-off hook).
// It must NOT repeat the spoken line; it names the situation or the stakes.
export const HookTitle: React.FC<{ f: number; text: string; from: number; to: number; width: number; height: number; accent?: string; size?: number }> = ({ f, text, from, to, width, height, accent = "#ffd23f", size }) => {
  if (f < from || f >= to) return null;
  const sa = safeArea(width, height);
  // A title that starts the ad is fully readable on frame 0 (the frame people see while scrolling) and
  // breathes a little so the frame never looks still; a later title pops in.
  const pop = from <= 0 ? 1 : eback(ramp(f, from, from + 8));
  const pulse = from <= 0 ? 1 + 0.025 * Math.sin(f * 0.3) * (1 - ramp(f, 45, 60)) : 1;
  const out = 1 - ramp(f, to - 6, to);
  const px = size ?? Math.round(Math.min(width, height) * 0.078);
  return (
    <div style={{ position: "absolute", left: sa.left, right: width - sa.right, top: sa.top + 10, display: "flex", justifyContent: "center", opacity: out }}>
      <div style={{ fontFamily: adFont, fontWeight: 700, fontSize: px, lineHeight: 1.08, textAlign: "center", transform: `scale(${(0.6 + 0.4 * pop) * pulse}) rotate(${(1 - pop) * -4}deg)`, ...strokeStyle(px * 0.11) }}>
        {accentWords(text, accent)}
      </div>
    </div>
  );
};

// Word timings estimated from line timings (each word gets time in proportion to its length).
// Good enough for TTS narration; use transcribe.py word stamps when you need exact ones.
export type TimedLine = [number, number, string]; // [startFrame, endFrame, text]
export type TimedWord = { w: string; s: number; e: number; line: number };
export const wordsOf = (lines: TimedLine[]): TimedWord[] =>
  lines.flatMap(([s, e, text], li) => {
    const ws = text.split(/\s+/).filter(Boolean);
    const weights = ws.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 2);
    const total = weights.reduce((x, y) => x + y, 0);
    let t = s;
    return ws.map((w, i) => {
      const d = ((e - s) * weights[i]) / total;
      const word = { w, s: Math.round(t), e: Math.round(t + d), line: li };
      t += d;
      return word;
    });
  });

// Captions in groups of a few words, the spoken word highlighted. Static (no bounce): it reads as
// native, not as a brand template. Sits at ~62% of the frame height on vertical, inside the safe band.
export const AdCaptions: React.FC<{ f: number; words: TimedWord[]; width: number; height: number; per?: number; maxChars?: number; accent?: string; y?: number; hideUntil?: number }> = ({ f, words, width, height, per = 3, maxChars, accent = "#ffd23f", y, hideUntil = -1 }) => {
  if (f < hideUntil) return null;
  const cur = words.findIndex((w) => f >= w.s && f < w.e + 4);
  if (cur < 0) return null;
  // groups of up to `per` words and `maxChars` letters (so a group never needs more than two lines),
  // never crossing a narration line
  const vertical = height > width;
  const limit = maxChars ?? (vertical ? 16 : 28);
  const lineWords = words.map((w, i) => ({ w, i })).filter((x) => x.w.line === words[cur].line);
  const groups: number[][] = [];
  for (const { w, i } of lineWords) {
    const g = groups[groups.length - 1];
    const len = g ? g.reduce((n, j) => n + words[j].w.length + 1, 0) + w.w.length : 0;
    if (!g || g.length >= per || len > limit) groups.push([i]);
    else g.push(i);
  }
  const gi = groups.find((g) => g.includes(cur)) ?? [cur];
  const gs = gi[0];
  const group = gi.map((j) => words[j]);
  const sa = safeArea(width, height);
  const px = Math.round(Math.min(width, height) * (vertical ? 0.064 : 0.058));
  // default: a box of two lines that ends at the bottom of the safe area; text sits on its bottom
  // edge, so one line sits low and two lines grow upward (captions stay under the action)
  const boxH = px * 2.35;
  const top = y ?? sa.bottom - boxH;
  const [l, r] = safeX(sa, top);
  return (
    <div style={{ position: "absolute", left: l, right: width - r, top, height: boxH, display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
      <div style={{ fontFamily: adFont, fontWeight: 700, fontSize: px, lineHeight: 1.1, textAlign: "center", textTransform: "uppercase", letterSpacing: 1 }}>
        {group.map((w, i) => (
          <span key={i} style={{ ...strokeStyle(px * 0.1, gs + i === cur ? accent : "#ffffff"), margin: `0 ${px * 0.14}px`, display: "inline-block" }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

// ───────────── End card ─────────────
export type Brand = { name: string; color: string; ink: string; accent: string; tagline: string; cta: string; note?: string };

// The brand moment: wordmark (or your own logo node) pops, the tagline rises, the CTA button pulses.
// Hold it at least 2.5 s. One CTA only. `logo` can be an SVG node drawn in code or the brand's own SVG.
export const EndCard: React.FC<{ f: number; from: number; width: number; height: number; brand: Brand; logo?: React.ReactNode }> = ({ f, from, width, height, brand, logo }) => {
  if (f < from) return null;
  const sa = safeArea(width, height);
  const t = f - from;
  const wipe = eout(ramp(t, 0, 12));
  const pop = eback(ramp(t, 4, 16));
  const tag = eout(ramp(t, 12, 24));
  const cta = eback(ramp(t, 20, 32));
  const pulse = 1 + 0.045 * Math.sin(Math.max(0, t - 32) * 0.22);
  const unit = Math.min(width, height);
  const cy = (sa.top + sa.bottom) / 2;
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: `circle(${wipe * 150}% at 50% ${(cy / height) * 100}%)`, background: `radial-gradient(circle at 50% ${(cy / height) * 100}%, ${brand.color} 0%, ${brand.color} 45%, ${brand.ink} 140%)` }}>
      <div style={{ position: "absolute", left: sa.lowLeft, right: width - sa.lowRight, top: sa.top, bottom: height - sa.bottom, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: unit * 0.04, fontFamily: adFont, textAlign: "center" }}>
        <div style={{ transform: `scale(${pop})` }}>
          {logo ?? <div style={{ fontWeight: 700, fontSize: unit * 0.15, color: "#fff", letterSpacing: -1, ...strokeStyle(unit * 0.008, "#fff", brand.ink) }}>{brand.name}</div>}
        </div>
        <div style={{ fontWeight: 600, fontSize: unit * 0.058, color: "#fff", opacity: tag, transform: `translateY(${(1 - tag) * 30}px)`, lineHeight: 1.15, maxWidth: (sa.lowRight - sa.lowLeft) * 0.98 }}>
          {accentWords(brand.tagline, brand.accent)}
        </div>
        <div style={{ transform: `scale(${cta * pulse})`, marginTop: unit * 0.02, background: brand.accent, color: brand.ink, fontWeight: 700, fontSize: unit * 0.055, padding: `${unit * 0.025}px ${unit * 0.06}px`, borderRadius: 999, boxShadow: `0 ${unit * 0.012}px 0 ${brand.ink}` }}>
          {brand.cta}
        </div>
        {brand.note && <div style={{ fontWeight: 500, fontSize: unit * 0.03, color: "#ffffffcc", opacity: tag, lineHeight: 1.25 }}>{brand.note}</div>}
      </div>
    </div>
  );
};

// ───────────── Product helpers (SVG, inside the world) ─────────────
// A phone with a screen you draw into (an app UI rebuilt in code, or the brand's own screenshot).
export const PhoneFrame: React.FC<{ x: number; y: number; w?: number; rot?: number; children?: React.ReactNode; glow?: number }> = ({ x, y, w = 220, rot = 0, children, glow = 0 }) => {
  const h = w * 2.05, r = w * 0.16;
  const id = `phone-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {glow > 0 && <rect x={-w / 2 - 30} y={-h / 2 - 30} width={w + 60} height={h + 60} rx={r + 30} fill="#fff6c8" opacity={0.35 * glow} style={{ filter: "blur(18px)" }} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill="#1c1c24" />
      <clipPath id={id}><rect x={-w / 2 + w * 0.05} y={-h / 2 + w * 0.05} width={w * 0.9} height={h - w * 0.1} rx={r * 0.75} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#ffffff" />
        <g transform={`translate(${-w * 0.45} ${-h / 2 + w * 0.05})`}>{children}</g>
      </g>
      <rect x={-w * 0.14} y={-h / 2 + w * 0.08} width={w * 0.28} height={w * 0.07} rx={w * 0.035} fill="#1c1c24" />
    </g>
  );
};

// ───────────── Comic effects (SVG) ─────────────
// Impact star with radiating lines, for bumps, crashes and "aha" moments.
export const Impact: React.FC<{ f: number; at: number; x: number; y: number; r?: number; color?: string; dur?: number }> = ({ f, at, x, y, r = 70, color = "#ffd23f", dur = 14 }) => {
  const t = ramp(f, at, at + dur);
  if (t <= 0 || t >= 1) return null;
  const s = eback(clamp01(t * 2.5));
  const o = 1 - ramp(t, 0.55, 1);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r;
    return `${Math.cos(a) * rr},${Math.sin(a) * rr}`;
  }).join(" ");
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <polygon points={pts} fill={color} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return <line key={i} x1={Math.cos(a) * r * 1.15} y1={Math.sin(a) * r * 1.15} x2={Math.cos(a) * r * (1.4 + t * 0.5)} y2={Math.sin(a) * r * (1.4 + t * 0.5)} stroke="#111" strokeWidth={6} strokeLinecap="round" />;
      })}
    </g>
  );
};

// Speed lines trailing behind something moving fast (dir = -1 means it moves left).
export const SpeedLines: React.FC<{ x: number; y: number; dir?: number; len?: number; o?: number; f: number }> = ({ x, y, dir = 1, len = 160, o = 1, f }) => (
  <g opacity={o}>
    {[-40, -14, 12, 38].map((dy, i) => {
      const l = len * (0.6 + 0.4 * Math.abs(Math.sin(f * 0.5 + i)));
      return <line key={i} x1={x - dir * 30} y1={y + dy} x2={x - dir * (30 + l)} y2={y + dy} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.85} />;
    })}
  </g>
);

export const SweatDrop: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0,-22 C 10,-6 14,2 14,8 C 14,16 7,22 0,22 C -7,22 -14,16 -14,8 C -14,2 -10,-6 0,-22 Z" fill="#8fd3ff" stroke="#1b4f72" strokeWidth={3} opacity={o} />
);

export const Exclaim: React.FC<{ f: number; at: number; x: number; y: number; s?: number; color?: string }> = ({ f, at, x, y, s = 1, color = "#ff4d4d" }) => {
  const t = f - at;
  if (t < 0 || t > 40) return null;
  const k = eback(ramp(t, 0, 8)) * s;
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${Math.sin(t * 0.6) * 6})`} opacity={1 - ramp(t, 30, 40)}>
      <path d="M -9,-60 L 9,-60 L 5,-12 L -5,-12 Z" fill={color} stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <circle cx={0} cy={4} r={8} fill={color} stroke="#111" strokeWidth={4} />
    </g>
  );
};

// A speech or thought bubble with text, anchored at its tail point (tx, ty).
export const Bubble: React.FC<{ x: number; y: number; w: number; h: number; tx: number; ty: number; text: string; size?: number; thought?: boolean; o?: number; s?: number }> = ({ x, y, w, h, tx, ty, text, size = 40, thought = false, o = 1, s = 1 }) => (
  <g opacity={o} transform={`translate(${tx} ${ty}) scale(${s}) translate(${-tx} ${-ty})`}>
    {thought ? (
      <>
        <circle cx={tx} cy={ty} r={8} fill="#fff" stroke="#111" strokeWidth={4} />
        <circle cx={(tx * 2 + x) / 3} cy={(ty * 2 + y + h / 2) / 3} r={14} fill="#fff" stroke="#111" strokeWidth={4} />
      </>
    ) : (
      <path d={`M ${x - w * 0.12},${y + h / 2 - 8} L ${tx},${ty} L ${x + w * 0.08},${y + h / 2 - 8} Z`} fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
    )}
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.45} fill="#fff" stroke="#111" strokeWidth={5} />
    {!thought && <path d={`M ${x - w * 0.1},${y + h / 2 - 3} L ${x + w * 0.06},${y + h / 2 - 3}`} stroke="#fff" strokeWidth={8} />}
    <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={size} fill="#111">{text}</text>
  </g>
);

// A floating "z z z" for sleepers.
export const Zzz: React.FC<{ f: number; x: number; y: number; s?: number; o?: number; color?: string }> = ({ f, x, y, s = 1, o = 1, color = "#ffffff" }) => (
  <g opacity={o}>
    {[0, 1, 2].map((i) => {
      const p = ((f + i * 22) % 66) / 66;
      return (
        <text key={i} x={x + p * 60 * s} y={y - p * 110 * s} fontFamily={adFont} fontWeight={700} fontSize={(28 + p * 26) * s} fill={color} stroke="#111" strokeWidth={3 * s} paintOrder="stroke" opacity={Math.sin(p * Math.PI)}>z</text>
      );
    })}
  </g>
);

// Re-export easing so ad films can import everything from one place.
export { eio, eout, eback, ramp };
