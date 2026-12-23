import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { BRAND, C, HOOK_TITLES, STORY } from "./story";
import { timeline } from "./timeline";
import { arc, pose, walk } from "./kit/acting";
import { AdCaptions, EndCard, Exclaim, HookTitle, Impact } from "./kit/ad";
import { push, shots } from "./kit/camera";
import { Blob, Person, PersonPose, personBox } from "./kit/cast";
import { Air, Cel, FilmFrame, Plane, World, ell, rrect } from "./kit/cinema";
import { EASE, lerp, mix, ramp, rnd } from "./kit/helpers";
import { Face, Mood } from "./kit/parts";

// THE STARTER AD: 15 seconds, two hooks, and the pattern every story ad keeps:
// hook (frame 0 is the peak, big and close) → problem → turn (the product does its job) → payoff → end card.
// Nothing here is a frame number: every time is a voiced line (t.L.problem) or a beat from beats.json
// (t.B.reveal), so each hook variant re-times itself. Replace the story, keep the structure.
const { width: W, height: H } = STORY, GROUND = 1330, SIZE = 1.8, PLANT = 190, SPOT = 850;

// 1. POSES: what Bean does on each beat (pose() adds the order of parts, the anticipation, the settle).
type Act = PersonPose & { facing: number; look: [number, number]; mood: Mood; mouth: number };
const SOAKED: Act = { facing: 0.25, look: [0.1, -0.9], mood: "angry", mouth: 0, armL: 7, armR: 7, bendL: 8, bendR: 8, lean: 0, headTilt: -5, lift: 0 };
const SHOUT: Act = { ...SOAKED, mouth: 0.9, armR: 158, bendR: 18, lean: -5, headTilt: -10 };
const TRUDGE: Act = { ...SOAKED, facing: 0.8, look: [0.4, 0.3], mood: "sad", armR: 38, bendR: 86, headTilt: 5, lean: 4 };
const NOTICE: Act = { ...TRUDGE, look: [0.9, 0.3], mood: "o", lean: -4, headTilt: 0 };
const CHEER: Act = { ...NOTICE, facing: 0.1, look: [-0.5, -0.6], mood: "happy", armL: 152, armR: 150, bendL: 16, bendR: 14, lean: 0 };

export const Ad: React.FC<{ variant: string }> = ({ variant }) => {
  const f = useCurrentFrame(), t = timeline(variant), body = t.L.problem.s;
  const a = pose<Act>(f, [[0, variant === "B" ? SHOUT : SOAKED], [body, TRUDGE, { antic: 0 }], [t.B.reveal, NOTICE, { hold: 3 }], [t.B.sun, CHEER, { dur: 8 }]]);
  // 2. SHOTS: they cut hard, each has at most one move. Faces stay in the band between title and captions.
  const S = shots([
    { at: 0, frame: [540, 750, 1.5], move: push(1.03) }, // the hook: inside the problem, close
    { at: "problem", frame: [500, 960, 1.04], move: push(1.04) }, // the problem, whole body
    { at: "reveal-0.4", frame: [670, 1150, 1.3] }, // the turn: Bean and the product
    { at: "sun", frame: [540, 1110, 1.04], move: push(1.04) }, // the payoff, wide
  ], { at: t.at, width: W, height: H, end: t.B.end });
  const sun = EASE.move(ramp(f, t.B.sun, t.B.sun + 20)), K = (k: keyof typeof C.rain) => mix(C.rain[k], C.sun[k], sun);
  const step = walk(f, { at: body, from: 380, to: 540, stride: 56, step: 14 }), beanX = f < body ? 540 : step.x, cheer = arc(f, t.B.sun + 6, t.B.sun + 20, [0, 0], [0, 0], 60);
  const hop = arc(f, t.at("reveal-0.35"), t.B.reveal, [1250, GROUND], [SPOT, GROUND], 220), on = ramp(f, t.B.sun - 8, t.B.sun);
  const who = personBox({ x: beanX, y: GROUND, scale: SIZE, pose: a }), cloudX = lerp(beanX + 10, PLANT + 40, sun), cloudY = lerp(who.head.y - 20, GROUND - 600, sun);
  return (
    <AbsoluteFill style={{ backgroundColor: K("sky") }}>
      <FilmFrame f={f} grain={0.35} vignette={0.22}>
        {/* 3. THE WORLD: one light for everything, then planes from far to near */}
        <World cam={S.cam(f)} light={{ from: [-0.6, -0.8], color: K("light"), ambient: K("shade"), depth: lerp(0.46, 0.34, sun) }}>
          <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor={K("sky")} /><stop offset="0.75" stopColor={K("low")} /></linearGradient></defs>
          <rect width={W} height={H} fill="url(#sky)" />
          <Plane depth={4}>{[-80, 190, 420, 700, 930].map((x, k) => <Cel key={k} d={rrect(x, 760 - rnd(`h${k}`) * 300, 250, 900, 14)} fill={K("far")} offset={26} rim={5}>{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={x + 44 + (i % 2) * 96} y={820 - rnd(`h${k}`) * 300 + Math.floor(i / 2) * 110} width={62} height={70} rx={8} fill={K("low")} opacity={0.55} />)}</Cel>)}</Plane>
          <Air color={K("low")} amount={0.5} horizon={0.62} />
          <Plane depth={1.8}>{[-60, 330, 760, 1100].map((x, k) => <Cel key={k} d={ell(x, GROUND - 60, 210, 150 + rnd(`b${k}`) * 70)} fill={K("mid")} offset={34} rim={5} />)}</Plane>
          <Plane depth={1}>
            <Cel d={rrect(-600, GROUND - 14, 2400, 900, 0)} fill={K("ground")} offset={10} rim={4} />
            <rect x={-600} y={GROUND + 120} width={2400} height={800} fill={mix(K("ground"), K("shade"), 0.3)} />
            {[0, 1, 2, 3].map((k) => <rect key={k} x={-200 + k * 420} y={GROUND + 250} width={220} height={22} rx={11} fill={K("low")} opacity={0.7} />)}
            <g transform={`translate(${PLANT} ${GROUND})`}>
              <Cel d={rrect(-46, -70, 92, 74, 12)} fill="#c8704a" offset={12} />
              <g transform={`translate(0 -66) scale(${0.35 + 0.65 * EASE.back(ramp(f, t.B.sun + 14, t.B.sun + 30))})`}>
                <path d="M 0,0 C -8,-60 6,-110 0,-150" stroke={C.leaf} strokeWidth={10} fill="none" strokeLinecap="round" />
                <Cel d={ell(-26, -70, 28, 13)} fill={C.leaf} offset={5} /><Cel d={ell(0, -160, 34)} fill={C.petal} offset={9}><circle cx={0} cy={-160} r={13} fill={BRAND.accent} /></Cel>
              </g>
            </g>
            <Person f={f} x={beanX} y={GROUND} scale={SIZE} facing={a.facing} look={a.look} mood={a.mood} mouth={a.mouth} feet={step} pose={{ ...a, lift: step.moving ? -step.bob : cheer.lift }} blink={[t.B.reveal - 6]} style={{ top: C.coat, hairStyle: "short" }}
              hold={f >= body && f < t.B.sun ? <Cel d={rrect(-19, -40, 38, 50, 8)} fill="#f4ede2" offset={8}><rect x={-19} y={-22} width={38} height={15} fill="#b9825a" /></Cel> : undefined} />
            {/* the product is a character in the brand's colour: it arrives, lights up, and the weather obeys */}
            {f >= t.at("reveal-0.35") && (
              <Blob f={f} x={hop.x} y={GROUND} scale={2.3} facing={-0.5} look={[-0.6, -0.5 * on]} mood={on > 0 ? "happy" : "smile"} pose={{ lift: hop.lift, squash: 0.2 * (1 - ramp(f, t.B.reveal, t.B.reveal + 8)) * (f >= t.B.reveal ? 1 : 0), armL: lerp(22, 150, EASE.arrive(on)) }} style={{ shape: "box", color: BRAND.color, w: 84, h: 190, limb: BRAND.ink, ink: BRAND.ink, faceY: 0.68, blush: false }}>
                <rect x={-44} y={-18} width={88} height={46} rx={12} fill={BRAND.ink} /><circle cx={0} cy={5} r={13} fill={on > 0.5 ? BRAND.accent : "#565a8a"} />
              </Blob>
            )}
            {/* the cloud: Bean's own weather, then the plant's */}
            <g transform={`translate(${cloudX} ${cloudY})`}>
              {Array.from({ length: 9 }, (_, k) => { const p = (f * 0.07 + k * 0.37) % 1; return <line key={k} x1={-96 + k * 24} y1={50 + p * 330} x2={-104 + k * 24} y2={86 + p * 330} stroke="#dbe8ff" strokeWidth={6} strokeLinecap="round" opacity={(1 - p * 0.6) * (sun > 0 ? (sun > 0.9 ? 0.9 : 0) : 1)} />; })}
              <Cel d="M -150,40 C -190,40 -190,-30 -130,-34 C -120,-96 -30,-104 -4,-62 C 30,-110 130,-90 124,-28 C 184,-26 184,40 140,40 Z" fill={mix(C.cloud, "#ffffff", sun)} offset={22} rim={5} />
              <g transform="translate(-6 -22)"><Face f={f} seed={9} size={10} gap={70} mood={sun > 0.5 ? "happy" : "smug"} look={[0, 0.8]} ink="#1d2440" blush={sun > 0.5 ? "#ff9fb0" : false} /></g>
            </g>
            <Impact f={f} at={t.B.rain1} x={who.handR[0]} y={who.handR[1] - 40} r={46} color="#dbe8ff" />
            <Exclaim f={f} at={t.B.shout} x={who.head.x + who.head.w + 40} y={who.head.y + 90} s={1.5} />
          </Plane>
          <Plane depth={0.6}>{[-40, 1120].map((x, k) => <Cel key={k} d={ell(x, 1900, 260, 330)} fill={mix(K("mid"), "#101636", 0.45)} offset={40} rim={0} />)}</Plane>
        </World>
      </FilmFrame>
      {/* 4. TEXT AND SOUND: the hook title is complete on frame 0; captions stop where the end card starts */}
      <HookTitle f={f} text={HOOK_TITLES[variant] ?? ""} from={0} to={t.hookEnd} width={W} height={H} accent={BRAND.accent} />
      <AdCaptions f={f} words={t.words.filter((w) => w.s < t.B.end)} width={W} height={H} accent={BRAND.accent} />
      <EndCard f={f} from={t.B.end} width={W} height={H} brand={BRAND} />
      {STORY.audio && <Audio src={staticFile(`audio/mix_${variant}.wav`)} />}
    </AbsoluteFill>
  );
};
