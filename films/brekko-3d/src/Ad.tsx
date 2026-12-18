import React, { useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Shot } from "./cine/film";
import { AdCaptions, adFont, HookTitle } from "./kit/ad";
import { shots } from "./shots";
import { AUDIO, BRAND, CUTS, HOOK_TITLES, LOOK } from "./story";
import { FPS, timeline } from "./timeline";
import type { Events } from "./world";

// One variant of the ad: its hook, then the shared body, then the end card over the last shot.
export const Ad: React.FC<{ variant: string }> = ({ variant }) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const t = useMemo(() => timeline(variant), [variant]);
  const E = useMemo(() => {
    const out: Events = {};
    for (const [k, l] of Object.entries(t.L)) out[k] = l.s / FPS; // line starts ("then"), beats win on a clash
    for (const [k, v] of Object.entries(t.B)) out[k] = v === null ? null : v / FPS;
    return out;
  }, [t]);
  const S = useMemo(() => shots(E, variant), [E, variant]);
  const cuts = [...CUTS[variant], ...CUTS.body].map(([shot, beat]) => ({ shot, from: (t.B[beat] ?? t.at(beat)) as number })); // a beat wins over a line of the same name, as in the world
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {cuts.map((c, i) => {
        const to = i + 1 < cuts.length ? cuts[i + 1].from : t.durationFrames;
        return (
          <Sequence key={c.shot} from={c.from} durationInFrames={Math.max(1, to - c.from)} name={c.shot}>
            <Shot build={S[c.shot]} look={LOOK} start={c.from / FPS} />
          </Sequence>
        );
      })}
      <HookTitle f={f} text={HOOK_TITLES[variant] ?? ""} from={0} to={t.hookEnd + 6} width={width} height={height} accent={BRAND.accent} />
      <AdCaptions f={f} words={t.words.filter((w) => w.s < (t.B.end as number))} width={width} height={height} per={3} accent={BRAND.accent} y={variant === "C" && f < ((t.B.five ?? t.at("five")) as number) ? 1185 : undefined} />
      <EndCard3D f={f} from={t.B.end as number} />
      {AUDIO && <Audio src={staticFile(`audio/mix_${variant}.wav`)} />}
    </AbsoluteFill>
  );
};

// The end card for a film: the room stays visible; the brand sits in the top of the safe area.
const EndCard3D: React.FC<{ f: number; from: number }> = ({ f, from }) => {
  if (f < from) return null;
  const u = f - from, { width: w } = useVideoConfig();
  const a = (s: number, d = 10) => interpolate(u, [s, s + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pulse = 1 + 0.035 * Math.sin(Math.max(0, u - 40) * 0.2);
  const [l, r] = BRAND.tagline.split("*").filter(Boolean);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, opacity: a(0, 14), background: "linear-gradient(180deg, rgba(6,24,23,0.9) 0%, rgba(6,24,23,0.72) 38%, rgba(6,24,23,0) 58%)" }} />
      <div style={{ position: "absolute", left: 160, right: 160, top: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, fontFamily: adFont, textAlign: "center" }}>
        <div style={{ opacity: a(2), transform: `translateY(${(1 - a(2, 14)) * 24}px)`, fontWeight: 700, fontSize: w * 0.17, color: "#fff", letterSpacing: -2, lineHeight: 1 }}>
          brekko<span style={{ color: BRAND.color }}>.</span>
        </div>
        <div style={{ opacity: a(10), fontWeight: 600, fontSize: w * 0.056, color: "#fff", lineHeight: 1.18 }}>
          {l}<br /><span style={{ color: BRAND.accent }}>{r}</span>
        </div>
        <div style={{ opacity: a(18), transform: `scale(${(0.85 + 0.15 * a(18, 8)) * pulse})`, marginTop: 14, background: BRAND.accent, color: BRAND.ink, fontWeight: 700, fontSize: w * 0.054, padding: "22px 64px", borderRadius: 999 }}>
          {BRAND.cta}
        </div>
        <div style={{ opacity: a(24) * 0.8, fontWeight: 500, fontSize: w * 0.026, color: "#fff" }}>{BRAND.note}</div>
      </div>
    </AbsoluteFill>
  );
};
