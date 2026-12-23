import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { C, STORY } from "./story";
import { timeline } from "./timeline";
import { arc, pose } from "./kit/acting";
import { pan, push, shots, to } from "./kit/camera";
import { Cat, CatPose, catBox } from "./kit/cast";
import { Air, CastShadow, Cel, FilmFrame, Plane, Pool, World, ell } from "./kit/cinema";
import { EASE, ramp, rnd } from "./kit/helpers";
import { Glow, Mood } from "./kit/parts";
import { Subtitles } from "./kit/Subtitles";

// THE STARTER FILM: 14 seconds, and the pattern every film keeps. Read it top to bottom, then replace
// the story. Nothing here is a frame number: every time is a voiced line (t.L.miss) or a beat from
// beats.json (t.B.sulk). The cast is drawn and lit already; you write poses, shots and the world.
const t = timeline();
const { width: W, height: H } = STORY, GROUND = 850, HOME = 1120, PUDDLE = 890, SIZE = 1.8, MOON: [number, number] = [1470, 230];

// 1. POSES: what Miso does on each beat. pose() moves the eyes first, then the head, the body and the
// tail, with a small move the other way before each change and one settle after it.
type Act = CatPose & { facing: number; look: [number, number]; mood: Mood };
const LEAP: Act = { facing: 0.8, look: [0.6, -0.8], mood: "o", sit: 1, paw: 1, squash: -0.16, lean: -16, tailUp: -0.6, earFlat: 0, headY: 0 };
const MISS: Act = { ...LEAP, mood: "sad", paw: 0, squash: 0, lean: 0, tailUp: -0.5, look: [0.5, -0.7] };
const SULK: Act = { ...MISS, facing: -0.7, look: [-0.2, 0.6], earFlat: 0.8, headY: 14 };
const WET: Act = { ...SULK, look: [0.1, -0.9], mood: "worried", earFlat: 1, headY: 6 };
const SEE: Act = { ...SULK, look: [-0.8, 0.7], mood: "o", earFlat: 0, headY: 8 };
const PAT: Act = { ...SEE, mood: "happy", paw: 0.3, tailUp: 1, lean: -12, headY: 16 };
const act = (f: number) => pose<Act>(f, [[0, LEAP], [t.B.land - 6, MISS, { antic: 0, dur: 8 }], [t.B.sulk, SULK, { dur: 14 }], [t.B.rain, WET], [t.B.see, SEE, { hold: 5 }], [t.B.pat, PAT, { dur: 7 }]]);

// 2. SHOTS: where each one starts, what it frames, at most one move. They cut hard. "face" is asked from
// the cast, so the close-up frames her face wherever she stands.
const S = shots([
  { at: 0, frame: [1250, 470, 1.55], move: to([1200, 600, 1.3], 16, t.B.land - 8) }, // frame 0 is the peak: mid-leap, a paw at the moon; then follow her down
  { at: "miss", frame: "face", fill: 0.4 }, // the feeling, close
  { at: "rain", frame: [960, 560, 1], move: pan(-50) }, // the world answers, wide
  { at: "see", frame: [930, 690, 1.6], move: push(1.06) }, // what she sees
], { at: t.at, frames: { face: catBox({ x: HOME, y: GROUND, scale: SIZE, pose: MISS }).face }, width: W, height: H, end: t.durationFrames });

const STARS = Array.from({ length: 70 }, (_, k) => ({ x: rnd(`sx${k}`) * 2300 - 190, y: rnd(`sy${k}`) * 560 - 40, r: 1 + rnd(`sr${k}`) * 2.2 }));
const BUSHES = Array.from({ length: 9 }, (_, k) => ({ x: -200 + k * 290 + rnd(`bx${k}`) * 120, r: 90 + rnd(`br${k}`) * 90 }));
const BLADES = Array.from({ length: 46 }, (_, k) => ({ x: rnd(`gx${k}`) * 2300 - 190, h: 70 + rnd(`gh${k}`) * 110, b: (rnd(`gb${k}`) - 0.5) * 70 }));
const DROPS = Array.from({ length: 54 }, (_, k) => ({ x: rnd(`rx${k}`) * 2500 - 200, y: rnd(`ry${k}`) * 1300, v: 30 + rnd(`rv${k}`) * 14 }));

export const Film: React.FC = () => {
  const f = useCurrentFrame(), a = act(f);
  const hop = arc(f, -t.B.land, t.B.land, [HOME - 110, GROUND], [HOME, GROUND], 260); // frame 0 is the top of the jump
  const rain = ramp(f, t.B.rain, t.B.rain + 10), wet = EASE.arrive(t.span(f, "rain", "see")), ripple = ramp(f, t.B.pat + 4, t.B.pat + 30);
  // lines with "who": "miso" in script.json would open her mouth: t.talk follows the real recording
  const miso = <Cat f={f} x={hop.x} y={GROUND} scale={SIZE} facing={a.facing} look={a.look} mood={a.mood} mouth={t.talk(f, "miso")} pose={{ ...a, lift: hop.lift }} blink={[t.B.sulk, t.B.see]} />;
  return (
    <AbsoluteFill style={{ backgroundColor: C.skyTop }}>
      <FilmFrame f={f} grain={0.4}>
        {/* 3. THE WORLD: one light for everything, then planes from far to near */}
        <World cam={S.cam(f)} light={{ from: [0.7, -0.7], color: C.moon, ambient: C.night, depth: 0.5 }}>
          <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.skyTop} /><stop offset="0.8" stopColor={C.skyLow} /></linearGradient></defs>
          <rect width={W} height={H} fill="url(#sky)" />
          <Plane depth={8}>
            {STARS.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.r} fill={C.moon} opacity={0.75 - rain * 0.5} />)}
            <Glow x={MOON[0]} y={MOON[1]} r={330} color={C.moon} opacity={0.8} />
            <Cel d={ell(MOON[0], MOON[1], 84)} fill={C.moon} offset={16} depth={0.1} rim={0} />
          </Plane>
          <Plane depth={3}><Cel d="M -500,690 C 150,540 650,650 1050,630 C 1500,610 1900,540 2500,670 L 2500,1400 L -500,1400 Z" fill={C.hillFar} offset={34} /></Plane>
          <Air color={C.air} amount={0.4} />
          <Plane depth={1.7}>{BUSHES.map((b, k) => <Cel key={k} d={ell(b.x, 850, b.r * 1.5, b.r)} fill={C.bush} offset={30} rim={4} />)}</Plane>
          <Air color={C.air} amount={0.14} />
          <Plane depth={1}>
            <Cel d="M -500,838 C 300,812 900,846 1300,832 C 1700,820 2000,846 2500,834 L 2500,1500 L -500,1500 Z" fill={C.ground} offset={22} />
            <Pool x={HOME + 60} y={GROUND + 24} rx={520} ry={90} opacity={0.3} />
            <g opacity={wet}>
              <ellipse cx={PUDDLE} cy={GROUND + 26} rx={210 * wet} ry={32 * wet} fill={C.water} />
              <ellipse cx={PUDDLE - 50} cy={GROUND + 26} rx={50} ry={13} fill={C.moon} />
              {ripple > 0 && ripple < 1 && [0, 0.35].map((d) => <ellipse key={d} cx={HOME - 100} cy={GROUND + 28} rx={30 + 150 * Math.max(0, ripple - d)} ry={5 + 22 * Math.max(0, ripple - d)} fill="none" stroke={C.moon} strokeWidth={4} opacity={1 - ripple} />)}
            </g>
            <CastShadow x={hop.x} y={GROUND + 4} length={0.3}>{miso}</CastShadow>
            {miso}
          </Plane>
          <Plane depth={0.6}>
            {BLADES.map((g, k) => <path key={k} d={`M ${g.x},1100 q ${g.b * 0.3},${-g.h * 0.6} ${g.b},${-g.h} q ${-g.b * 0.5},${g.h * 0.5} ${14 - g.b},${g.h} Z`} fill={C.grass} />)}
            {rain > 0 && DROPS.map((d, k) => { const y = ((d.y + f * d.v) % 1400) - 150; return <line key={k} x1={d.x} y1={y} x2={d.x - 12} y2={y + 54} stroke="#dfe6ff" strokeWidth={3} strokeLinecap="round" opacity={0.55 * rain} />; })}
          </Plane>
        </World>
      </FilmFrame>
      {/* 4. TEXT AND SOUND sit outside the film frame: no grain on type */}
      <Subtitles f={f} words={t.words} width={W} height={H} />
      {STORY.audio && <Audio src={staticFile(STORY.audio)} />}
    </AbsoluteFill>
  );
};
