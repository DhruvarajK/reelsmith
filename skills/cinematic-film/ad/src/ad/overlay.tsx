import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND } from "../brand";
import { EASE, spring } from "../cine/perform";
import { FPS, ROWS } from "../timeline";
import { FONT } from "./font";

// Everything that is typed over the film. Sizes are written for a 1080 x 1920 frame and scale to any other.
const shade = "0 2px 4px rgba(0,0,0,.85), 0 0 22px rgba(0,0,0,.65)";
const useUnit = () => { const { width: W, height: H } = useVideoConfig(), tall = H > W; return { W, H, tall, u: Math.min(W, H * 0.5625) / 1080 }; };
const marked = (text: string, color: string) => text.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith("*") ? <span key={i} style={{ color }}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>));

/** Where things may sit on a phone (fractions of the height). Faces, the product and the joke: 0.22-0.59.
 *  The hook title: 0.14-0.25. Subtitles end at 0.69 (0.65 for Reels ads: Meta keeps the bottom 35% for its own text).
 *  Nothing that must be read in the right 18% below 0.44, or anywhere below 0.73. */
export const SAFE = { title: 0.14, faces: [0.22, 0.59] as const, subs: 0.69, subsReels: 0.65, floor: 0.73, right: 0.18 };

/** Film subtitles: up to 2 short rows at a time, timed to the voice. y = bottom edge as a fraction of the height. */
export const Subtitles: React.FC<{ until: number; y?: number; max?: number }> = ({ until, y, max = 26 }) => {
  const t = useCurrentFrame() / FPS, { H, tall, u } = useUnit();
  const r = t >= until ? undefined : [...ROWS].reverse().find((x) => t >= x.s - 0.04 && t < x.e + 0.25); // the newest line wins when they overlap
  if (!r) return null;
  const pages: string[] = []; // whole words, up to two rows a page; a sentence end starts a new page when the page is already long enough
  for (const w of r.text.split(/\s+/)) { const c = pages[pages.length - 1]; if (c !== undefined && (c + " " + w).length <= max * 1.8 && !(/[.!?]$/.test(c) && c.length > max * 0.6)) pages[pages.length - 1] = c + " " + w; else pages.push(w); }
  const len = pages.map((p) => p.length + 4), sum = len.reduce((a, b) => a + b, 0); let acc = 0, page = pages[pages.length - 1];
  for (let i = 0; i < pages.length; i++) { acc += len[i]; if (t < r.s + ((r.e - r.s) * acc) / sum) { page = pages[i]; break; } }
  const bottom = (y ?? (tall ? SAFE.subs : 0.92)) * H;
  return (
    <div style={{ position: "absolute", left: 90 * u, right: 90 * u, bottom: H - bottom, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 62 * u, lineHeight: 1.16, color: "#fff", textShadow: shade }}>
      <div style={{ textWrap: "balance" } as React.CSSProperties}>{page}</div>
    </div>
  );
};

/** The sound-off hook: a film title at the top, there on frame 0 (it never fades or slides in). *word* = the brand's bright colour.
 *  5 words or fewer, and never the words being spoken. It holds, then cuts. */
export const Hook: React.FC<{ text: string; to: number; from?: number }> = ({ text, to, from = 0 }) => {
  const t = useCurrentFrame() / FPS, { H, tall, u } = useUnit();
  if (t < from || t >= to) return null;
  return <div style={{ position: "absolute", left: 90 * u, right: 90 * u, top: (tall ? SAFE.title : 0.07) * H, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 92 * u, lineHeight: 1.04, letterSpacing: -2 * u, color: "#fff", textShadow: shade, textWrap: "balance" } as React.CSSProperties}>{marked(text, BRAND.bright)}</div>;
};

/** A dateline: "02:47 AM" typed small at the top left, like a film. */
export const Slug: React.FC<{ text: string; from: number; to: number }> = ({ text, from, to }) => {
  const t = useCurrentFrame() / FPS, { H, tall, u } = useUnit();
  if (t < from || t >= to) return null;
  return <div style={{ position: "absolute", left: 90 * u, top: (tall ? 0.156 : 0.08) * H, fontFamily: FONT, fontWeight: 700, fontSize: 44 * u, letterSpacing: 4 * u, color: "#fff", textShadow: shade }}>{text.slice(0, Math.ceil((t - from) * 26))}</div>;
};

/** A small honest line at the bottom of the picture: where a number came from, "Sample data", "Dramatised". */
export const Source: React.FC<{ text: string; from: number; to: number }> = ({ text, from, to }) => {
  const t = useCurrentFrame() / FPS, { H, tall, u } = useUnit();
  if (t < from || t >= to) return null;
  return <div style={{ position: "absolute", left: 90 * u, right: 90 * u, top: (tall ? 0.705 : 0.94) * H, textAlign: "center", fontFamily: FONT, fontWeight: 500, fontSize: 30 * u, color: "#fff", opacity: 0.8, textShadow: shade }}>{text}</div>;
};

/** The end card over the last shot: the mark, one line, ONE button, where to find them, the honest note.
 *  Each part rises once and then stays still: only the button gets a single press, when it lands. */
export const EndCard: React.FC<{ from: number; line: string }> = ({ from, line }) => {
  const f = useCurrentFrame() - Math.round(from * FPS), { H, tall, u } = useUnit();
  if (f < 0) return null;
  const a = (s: number, d = 10) => EASE.arrive(Math.max(0, Math.min(1, (f - s) / d))), up = (s: number) => `translateY(${(1 - a(s, 14)) * 26 * u}px)`;
  const press = 0.94 + 0.06 * spring((f - 18) / FPS, 0.35, 0.3);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 8) * 0.94, background: `linear-gradient(180deg, ${BRAND.deep} 0%, ${BRAND.deep}f5 55%, ${BRAND.night}e0 100%)` }} />
      <div style={{ position: "absolute", left: 100 * u, right: 100 * u, top: (tall ? 0.27 : 0.16) * H, display: "flex", flexDirection: "column", alignItems: "center", gap: (tall ? 58 : 34) * u, fontFamily: FONT, textAlign: "center", color: BRAND.card }}>
        {BRAND.logo
          ? <Img src={staticFile(BRAND.logo)} style={{ width: 600 * u, opacity: a(2), transform: up(2) }} />
          : <div style={{ fontWeight: 800, fontSize: 124 * u, letterSpacing: -3 * u, lineHeight: 1, opacity: a(2), transform: up(2) }}>{BRAND.name}</div>}
        <div style={{ fontWeight: 700, fontSize: 80 * u, lineHeight: 1.1, letterSpacing: -1.6 * u, opacity: a(7), transform: up(7), textWrap: "balance" } as React.CSSProperties}>{marked(line, BRAND.bright)}</div>
        <div style={{ opacity: a(12), transform: `scale(${f < 18 ? 1 : press})`, background: BRAND.accent, color: BRAND.ink, fontWeight: 800, fontSize: 58 * u, padding: `${32 * u}px ${58 * u}px`, borderRadius: 999, whiteSpace: "nowrap" }}>{BRAND.cta}</div>
        {BRAND.contact.length > 0 && <div style={{ opacity: a(15), fontWeight: 700, fontSize: 50 * u, lineHeight: 1.35 }}>{BRAND.contact[0]}{BRAND.contact[1] && <><br /><span style={{ fontSize: 42 * u, fontWeight: 500, color: BRAND.soft }}>{BRAND.contact[1]}</span></>}</div>}
        {BRAND.note && <div style={{ opacity: a(18) * 0.6, fontWeight: 500, fontSize: 26 * u }}>{BRAND.note}</div>}
      </div>
    </AbsoluteFill>
  );
};
