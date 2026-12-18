import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { CAM, CUES, STORY, SUBS } from "./story";
import { camera } from "./kit/camera";
import { Air, CastShadow, FilmFrame, Light, Plane } from "./kit/cinema";
import { eback, ramp, rnd, wobble } from "./kit/helpers";
import { Face, Glow, StoryDefs } from "./kit/parts";
import { Subtitles } from "./kit/Subtitles";

// STARTER SCENE. A tiny 6-second example that shows how a film is put together: a world drawn on
// PLANES (depth, focus and air), ONE light that really falls on everything (Light, CastShadow), a
// character with a face, a beat from CUES, subtitles from SUBS, film grain, and the audio mix.
// Replace the world and the characters for each story, and keep the structure.

const MOON: [number, number] = [0.8, -0.75]; // where the light is, seen from the ground
const STARS = Array.from({ length: 70 }, (_, k) => ({ x: rnd(`sx${k}`) * 2200 - 140, y: rnd(`sy${k}`) * 520 - 40, r: 0.7 + rnd(`sr${k}`) * 1.5, s: rnd(`ss${k}`) * 10 }));
const GRASS = Array.from({ length: 70 }, (_, k) => ({ x: rnd(`gx${k}`) * 2300 - 200, h: 60 + rnd(`gh${k}`) * 130, b: (rnd(`gb${k}`) - 0.5) * 60 }));
const PINES = Array.from({ length: 26 }, (_, k) => ({ x: rnd(`px${k}`) * 2600 - 340, h: 90 + rnd(`ph${k}`) * 130 }));

const Buddy: React.FC<{ f: number }> = ({ f }) => {
  const hop = f >= CUES.hop ? Math.sin(Math.min(Math.PI, ((f - CUES.hop) / 24) * Math.PI)) * 46 : 0, squash = 1 + 0.04 * wobble(f, 2);
  return (
    <g transform={`translate(860 ${812 - hop})`}>
      <g transform={`scale(${1 / squash} ${squash})`}>
        <path d="M -70,0 C -78,-90 -40,-140 0,-140 C 40,-140 78,-90 70,0 Z" fill="#e8bd8a" />
        <g transform="translate(8 -80)"><Face f={f} seed={3} look={[0.8, -0.8]} mood={f >= CUES.hop ? "happy" : "smile"} /></g>
      </g>
    </g>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = STORY;
  const cam = camera(f, CAM), P = { cam, width, height };
  const moonIn = eback(ramp(f, 10, 40));
  const fade = Math.max(1 - ramp(f, 0, 6), ramp(f, STORY.durationFrames - 20, STORY.durationFrames - 1));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1030" }}>
      <FilmFrame f={f} width={width} height={height}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <StoryDefs />
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10183c" /><stop offset="0.75" stopColor="#4a5a86" /></linearGradient>
            <Light id="moonlight" from={MOON} color="#e4ecff" shade="#1c2350" round={24} rim={6} depth={0.85} />
            <Light id="moonland" from={MOON} color="#b9c8f0" shade="#141a40" round={60} rim={3} rimPower={0.28} depth={0.7} texture={0.5} />
          </defs>
          <rect width={width} height={height} fill="url(#sky)" />
          <Plane {...P} depth={8} focus={1} aperture={1}>
            {STARS.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.r} fill="#fff8e0" opacity={0.35 + 0.35 * Math.sin(f * 0.08 + s.s)} />)}
            <g transform={`translate(1430 250) scale(${moonIn})`}><Glow x={0} y={0} r={230} warm={false} opacity={0.8} /><circle r={58} fill="#fbf1d4" /></g>
          </Plane>
          <Plane {...P} depth={3.2}><path filter="url(#moonland)" d="M -600,760 C 100,560 600,690 1050,700 C 1500,710 1900,600 2600,720 L 2600,1500 L -600,1500 Z" fill="#33447a" /></Plane>
          <Air width={width} height={height} color="#7f92bd" amount={0.5} />
          <Plane {...P} depth={1.8}>
            <g filter="url(#moonland)">{PINES.map((t, k) => <path key={k} d={`M ${t.x},${800 - t.h} l ${t.h * 0.2},${t.h * 1.1} h ${-t.h * 0.4} Z`} fill="#1d2c4c" />)}<path d="M -600,800 C 200,730 800,770 1300,790 C 1700,805 2100,770 2600,800 L 2600,1500 L -600,1500 Z" fill="#263963" /></g>
          </Plane>
          <Air width={width} height={height} color="#7f92bd" amount={0.22} />
          <Plane {...P} depth={1}>
            <path filter="url(#moonland)" d="M -600,850 C 300,770 800,800 1300,830 C 1700,850 2000,810 2600,840 L 2600,1500 L -600,1500 Z" fill="#2c4470" />
            <CastShadow x={860} y={812} from={MOON}><Buddy f={f} /></CastShadow>
            <g filter="url(#moonlight)"><Buddy f={f} /></g>
          </Plane>
          <Plane {...P} depth={0.55} aperture={9}>{GRASS.map((g, k) => <path key={k} d={`M ${g.x},1010 q ${g.b * 0.3},${-g.h * 0.6} ${g.b + 5 * wobble(f, k)},${-g.h} q ${-g.b * 0.5},${g.h * 0.5} ${12 - g.b},${g.h} Z`} fill="#0d1430" />)}</Plane>
        </svg>
      </FilmFrame>
      <Subtitles f={f} subs={SUBS} width={width} height={height} />
      {/* The mix from scripts/mix.py already starts the voice at OFFSET (0.5 s), so it plays from frame 0. */}
      {STORY.audio && <Audio src={staticFile(STORY.audio)} />}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};
