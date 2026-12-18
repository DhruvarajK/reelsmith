import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { BRAND, HOOK_TITLES, STORY, camKeys } from "./story";
import { timeline } from "./timeline";
import { camera } from "./kit/camera";
import { eback, eio, lerp, ramp } from "./kit/helpers";
import { Face, Glow, StoryDefs } from "./kit/parts";
import { AdCaptions, EndCard, Exclaim, HookTitle, Impact, frameTransform } from "./kit/ad";

// STARTER AD. Bean walks under a personal rain cloud (the problem), tries YourProduct (the turn,
// shown doing its job), and the cloud turns friendly (the payoff), then the end card.
// It shows the structure every story ad keeps: hook → problem → turn → payoff → end card, every time
// from t.B / t.L, the hook title per variant, word captions and one CTA. Replace the drawing.

const Bean: React.FC<{ f: number; x: number; y: number; mood: "sad" | "o" | "happy" | "smile"; jump: number }> = ({ f, x, y, mood, jump }) => (
  <g transform={`translate(${x} ${y - jump})`}>
    <ellipse cx={0} cy={jump + 4} rx={90} ry={14} fill="#000" opacity={0.18} />
    <path d="M -86,0 C -96,-150 -50,-210 0,-210 C 50,-210 96,-150 86,0 Z" fill="#ffd9a8" />
    <g transform="translate(0 -120)"><Face f={f} seed={2} size={11} gap={46} mood={mood} look={[0, mood === "o" ? -1 : 0]} /></g>
  </g>
);

const Product: React.FC<{ s: number; on: number }> = ({ s, on }) => (
  <g transform={`translate(760 1180) scale(${s})`}>
    <rect x={-80} y={-150} width={160} height={150} rx={28} fill={BRAND.color} />
    <rect x={-56} y={-122} width={112} height={56} rx={12} fill={BRAND.ink} />
    <circle cx={0} cy={-94} r={16} fill={on > 0 ? BRAND.accent : "#555"} />
    <text x={0} y={-26} textAnchor="middle" fontFamily="sans-serif" fontWeight={700} fontSize={22} fill="#fff">YourProduct</text>
  </g>
);

export const Ad: React.FC<{ variant: string }> = ({ variant }) => {
  const f = useCurrentFrame();
  const t = timeline(variant);
  const B = t.B as Record<string, number>;
  const { width, height } = STORY;
  const cam = camera(f, camKeys(t));
  const sun = eio(ramp(f, B.sun, B.sun + 24));
  const rain = 1 - sun; // raining from frame 0: the hook starts inside the problem
  const mood = f >= B.sun ? "happy" : f >= B.reveal ? "o" : "sad";
  const jump = f >= B.sun ? Math.abs(Math.sin((f - B.sun) * 0.2)) * 30 * (1 - ramp(f, B.sun + 40, B.sun + 60)) : 0;
  const beanX = f >= t.L.problem.s ? lerp(380, 460, ramp(f, t.L.problem.s, B.reveal)) : 540;

  return (
    <AbsoluteFill style={{ backgroundColor: "#202a52" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <StoryDefs />
        <rect width={width} height={height} fill="#3b4a7a" />
        <rect width={width} height={height} fill="#9bd4ff" opacity={sun} />
        <g transform={frameTransform(cam, width, height)}>
          <rect x={-500} y={1190} width={2100} height={900} fill={sun > 0.5 ? "#7cc46b" : "#56705a"} />
          {/* the cloud: grey and raining, then white and watering a flower */}
          <g transform={`translate(${beanX + sun * 260} ${700 - sun * 80})`}>
            {[[-60, 0, 70], [10, -30, 85], [80, 0, 65]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill={sun > 0.5 ? "#ffffff" : "#8a94a8"} />)}
            {Array.from({ length: 10 }, (_, i) => {
              const p = ((f * 0.09 + i * 0.37) % 1);
              return <line key={i} x1={-90 + i * 20} y1={60 + p * 380} x2={-96 + i * 20} y2={86 + p * 380} stroke="#bfe3ff" strokeWidth={5} strokeLinecap="round" opacity={rain} />;
            })}
          </g>
          {sun > 0 && <g transform={`translate(610 1190) scale(${eback(sun)})`}><path d="M 0,0 L 0,-90" stroke="#3c8a3c" strokeWidth={8} /><circle cx={0} cy={-100} r={26} fill="#ff7aa2" /><circle cx={0} cy={-100} r={10} fill="#ffd23f" /></g>}
          <Bean f={f} x={beanX} y={1190} mood={mood as "sad"} jump={jump} />
          {f >= B.reveal && <Product s={eback(ramp(f, B.reveal, B.reveal + 12))} on={sun} />}
          {f >= B.reveal && <Glow x={760} y={1090} r={200} opacity={0.6 * (1 - ramp(f, B.reveal + 10, B.reveal + 40))} />}
          <Impact f={f} at={B.rain1} x={beanX + 60} y={1000} r={50} color="#bfe3ff" />
          {B.shout !== null && <Exclaim f={f} at={B.shout} x={beanX + 110} y={900} s={1.4} />}
        </g>
      </svg>
      <HookTitle f={f} text={HOOK_TITLES[variant] ?? ""} from={0} to={t.hookEnd + 6} width={width} height={height} accent={BRAND.accent} />
      <AdCaptions f={f} words={t.words.filter((w) => w.s < B.end)} width={width} height={height} accent={BRAND.accent} y={height * 0.665} />
      <EndCard f={f} from={B.end} width={width} height={height} brand={BRAND} />
      {STORY.audio && <Audio src={staticFile(`audio/mix_${variant}.wav`)} />}
    </AbsoluteFill>
  );
};
