import React from "react";
import { loadFont } from "@remotion/google-fonts/Nunito";
import { EASE, clamp01, eback, eio, eout, ramp } from "./helpers";
import { useUid } from "./cinema";
import { Captions, SafeArea, TimedLine, TimedWord, paginate, safeArea, safeX, wordsOf } from "./text";

// Parts for story ADS (the story-ads skill): a hook title, word-highlighted captions, an end card with
// one call to action, a phone frame, and comic marks (impact stars, speed lines, sweat drops, "!" pops,
// speech bubbles). All drawn in code, in any shape. Safe areas and caption paging live in kit/text.tsx.

// Explicit weights and subsets: loading every weight of a face is what times a render out.
// Other scripts: add the subset here ("latin-ext", "vietnamese", "cyrillic") or load a face that has yours.
export const { fontFamily: adFont } = loadFont("normal", { weights: ["800", "900"], subsets: ["latin"] });
export { safeArea, safeX, wordsOf };
export type { SafeArea, TimedLine, TimedWord };

// A camera for a world drawn without planes. With <World> and <Plane> you do not need it.
export const frameTransform = (cam: { cx: number; cy: number; z: number }, width: number, height: number, shake: [number, number] = [0, 0]) =>
  `translate(${width / 2 + shake[0]} ${height / 2 + shake[1]}) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;

// Screen shake for ONE big impact: an [x, y] offset that dies out over `dur` frames. Pass it to <World shake>.
export const shake = (f: number, at: number, dur = 12, amp = 14): [number, number] => {
  if (f < at || f > at + dur) return [0, 0];
  const k = 1 - (f - at) / dur;
  return [Math.sin((f - at) * 2.7) * amp * k, Math.cos((f - at) * 3.3) * amp * 0.7 * k];
};

// ───────────── Text ─────────────
// Short-form caption style: white fill, dark outline, heavy rounded face, no pill.
const strokeStyle = (px: number, fill = "#ffffff", stroke = "#111111"): React.CSSProperties => ({
  color: fill,
  WebkitTextStroke: `${px}px ${stroke}`,
  paintOrder: "stroke fill",
  textShadow: `0 ${px * 0.6}px 0 ${stroke}`,
});

// Words wrapped in *stars* get the accent colour: "When Monday has *weather*".
const accentWords = (text: string, accent: string) =>
  text.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("*") ? <span key={i} style={{ color: accent }}>{part.slice(1, -1)}</span> : <span key={i}>{part}</span>,
  );

// The hook title: big text at the top of the safe area for the first seconds (the sound-off hook).
// It names the situation or the stakes and never repeats the spoken line. A title that opens the ad is
// complete on frame 0 and then does not move; a later title lands in 6 frames. It leaves in 4.
export const HookTitle: React.FC<{ f: number; text: string; from: number; to: number; width: number; height: number; accent?: string; size?: number }> = ({ f, text, from, to, width, height, accent = "#ffd23f", size }) => {
  if (f < from || f >= to) return null;
  const sa = safeArea(width, height), px = size ?? Math.round(sa.title);
  const land = from <= 0 ? 1 : EASE.arrive(ramp(f, from, from + 6)), out = 1 - ramp(f, to - 4, to);
  return (
    <div style={{ position: "absolute", left: sa.left, right: width - sa.right, top: sa.top, display: "flex", justifyContent: "center", opacity: out }}>
      <div style={{ fontFamily: adFont, fontWeight: 900, fontSize: px, lineHeight: 1.06, textAlign: "center", transform: `scale(${0.82 + 0.18 * land})`, transformOrigin: "50% 0%", ...strokeStyle(px * 0.1) }}>
        {accentWords(text, accent)}
      </div>
    </div>
  );
};

// Captions: one to three words a page (two short rows at most), cut at punctuation, held through short
// pauses, the spoken word in the accent colour with a 3-frame pop. The block's bottom edge sits on the
// bottom of the safe area (65% of the height on 9:16) and grows upward, so it stays under the action.
// `words` is t.words (filter it to stop the captions at the end card). `y` moves the block: it is the top
// of a two-row box, as before.
export const AdCaptions: React.FC<{ f: number; words: TimedWord[]; width: number; height: number; per?: number; maxChars?: number; accent?: string; y?: number; hideUntil?: number; size?: number }> = ({ f, words, width, height, per = 3, maxChars, accent = "#ffd23f", y, hideUntil = -1, size }) => {
  if (f < hideUntil) return null;
  const sa = safeArea(width, height), px = Math.round(size ?? sa.caption), bottom = y === undefined ? sa.bottom : y + px * 2.35, [left, right] = safeX(sa, bottom - px);
  const pages = paginate(words, { chars: maxChars ?? Math.floor((right - left) / (px * 0.7)), rows: 2, words: per, clauses: true });
  return <Captions f={f} pages={pages} width={width} bottom={bottom} left={left} right={right} size={px} font={adFont} weight={900} accent={accent} upper />;
};

// ───────────── End card ─────────────
export type Brand = { name: string; color: string; ink: string; accent: string; tagline: string; cta: string; note?: string };

// The brand moment: the card wipes in, the wordmark (or your own logo node), the tagline and the button
// land two frames apart and then hold still. The button is pressed once (a dip and a settle) so the eye
// goes to it. Hold the card at least 2.5 s. One CTA only.
export const EndCard: React.FC<{ f: number; from: number; width: number; height: number; brand: Brand; logo?: React.ReactNode }> = ({ f, from, width, height, brand, logo }) => {
  if (f < from) return null;
  const sa = safeArea(width, height), t = f - from, unit = Math.min(width, height), cy = (sa.top + sa.bottom) / 2;
  const wipe = EASE.arrive(ramp(t, 0, 14)), rise = (at: number) => EASE.arrive(ramp(t, at, at + 14));
  const press = 1 - 0.07 * Math.sin(Math.PI * ramp(t, 34, 42)) + 0.03 * Math.sin(Math.PI * ramp(t, 42, 50));
  const row = (at: number): React.CSSProperties => ({ opacity: ramp(t, at, at + 5), transform: `translateY(${(1 - rise(at)) * unit * 0.045}px)` });
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: `circle(${wipe * 150}% at 50% ${(cy / height) * 100}%)`, background: `radial-gradient(circle at 50% ${(cy / height) * 100}%, ${brand.color} 0%, ${brand.color} 45%, ${brand.ink} 140%)` }}>
      <div style={{ position: "absolute", left: sa.lowLeft, right: width - sa.lowRight, top: sa.top, bottom: height - sa.bottom, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: unit * 0.04, fontFamily: adFont, textAlign: "center" }}>
        <div style={row(4)}>
          {logo ?? <div style={{ fontWeight: 900, fontSize: unit * 0.15, color: "#fff", letterSpacing: -1, ...strokeStyle(unit * 0.008, "#fff", brand.ink) }}>{brand.name}</div>}
        </div>
        <div style={{ ...row(6), fontWeight: 800, fontSize: unit * 0.058, color: "#fff", lineHeight: 1.15, maxWidth: (sa.lowRight - sa.lowLeft) * 0.98 }}>
          {accentWords(brand.tagline, brand.accent)}
        </div>
        <div style={row(8)}>
          <div style={{ transform: `scale(${press})`, marginTop: unit * 0.02, background: brand.accent, color: brand.ink, fontWeight: 900, fontSize: unit * 0.055, padding: `${unit * 0.025}px ${unit * 0.06}px`, borderRadius: 999, boxShadow: `0 ${unit * 0.012 * (press < 0.99 ? 0.4 : 1)}px 0 ${brand.ink}` }}>
            {brand.cta}
          </div>
        </div>
        {brand.note && <div style={{ ...row(10), fontWeight: 800, fontSize: unit * 0.03, color: "#ffffffcc", lineHeight: 1.25 }}>{brand.note}</div>}
      </div>
    </div>
  );
};

// ───────────── Product helpers (SVG, inside the world) ─────────────
// A phone with a screen you draw into (an app UI rebuilt in code, or the brand's own screenshot).
// `glow` 0..1 is the light of the screen: use it when the screen turns on, and light the face near it too.
export const PhoneFrame: React.FC<{ x: number; y: number; w?: number; rot?: number; children?: React.ReactNode; glow?: number }> = ({ x, y, w = 220, rot = 0, children, glow = 0 }) => {
  const h = w * 2.05, r = w * 0.16;
  const id = useUid("ph");
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {glow > 0 && <><radialGradient id={id + "g"}><stop offset="0.55" stopColor="#fff6c8" stopOpacity={0.5 * glow} /><stop offset="1" stopColor="#fff6c8" stopOpacity={0} /></radialGradient><ellipse rx={w * 1.05} ry={h * 0.78} fill={`url(#${id}g)`} /></>}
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
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${Math.sin(t * 0.6) * 8 * Math.exp(-t / 7)})`} opacity={1 - ramp(t, 30, 40)}>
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

// Re-exported so older ad films still import from here.
export { eio, eout, eback, ramp };
