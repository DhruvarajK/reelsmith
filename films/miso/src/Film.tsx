import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/PatrickHand";
import { CAM, CUES, STORY, SUBS } from "./story";
import { camera, worldTransform } from "./kit/camera";
import { clamp01, eback, eio, eout, lerp, ramp, rnd, wobble } from "./kit/helpers";
import { Face, Glow, StoryDefs } from "./kit/parts";
import { Subtitles } from "./kit/Subtitles";

// MISO AND THE RED THREAD
// A little orange cat bats her red ball of yarn out of the door, chases it to the old oak, gets lost
// in the dark, and finds her way home by the thread it left behind, shining in the moonlight.

const { fontFamily } = loadFont();
const C = CUES;

// Palette
const ORANGE = "#f39a45", ORANGE_D = "#d97a2c", CREAM = "#ffe6c7", PINK = "#ffadb5", INK = "#3a2418";
const RED = "#d72f45", RED_D = "#a51c31", RED_L = "#ef5a6c";

const sstep = (t: number) => t * t * (3 - 2 * t);
// Walking surface: porch deck (y 800) → step (y 830) → garden (y 860)
const groundY = (x: number) => 800 + 30 * sstep(ramp(x, 705, 735)) + 30 * sstep(ramp(x, 752, 782));

// ───────────────────────── Miso's state per frame ─────────────────────────
const HOME_X = 560, OAK_X = 2500, HUG_X = 2545, DOOR_X = 600;

const misoX = (f: number) => {
  if (f < C.chase) return HOME_X;
  if (f < C.arrive) return lerp(HOME_X, OAK_X, eio(ramp(f, C.chase, C.arrive)));
  if (f < C.follow) return lerp(OAK_X, HUG_X, eout(ramp(f, C.found, C.found + 20)));
  return lerp(HUG_X, DOOR_X, eio(ramp(f, C.follow, C.home)));
};

const misoState = (f: number) => {
  const x = misoX(f);
  const speed = Math.abs(misoX(f + 1) - misoX(f - 1)) / 2;
  const moving = clamp01(speed / 5);
  const phase = (f < C.follow ? x - HOME_X : HUG_X - x + 40) / 14;
  const pounce = f >= C.found && f < C.found + 20 ? Math.sin(Math.PI * ramp(f, C.found, C.found + 20)) * 46 : 0;
  const bob = Math.abs(Math.sin(phase)) * 7 * moving;
  const y = groundY(x) - pounce - bob;

  let sit = 1;
  if (f >= C.chase - 6) sit = 1 - ramp(f, C.chase - 6, C.chase + 2);
  if (f >= C.found + 20) sit = ramp(f, C.found + 20, C.found + 30);
  if (f >= C.follow - 6) sit = 1 - ramp(f, C.follow - 6, C.follow + 2);
  if (f >= C.home) sit = ramp(f, C.home, C.home + 10);

  let facing = 1;
  if (f >= C.look + 8 && f < C.look + 30) facing = -1;
  if (f >= C.dark - 4) facing = -1;

  type Mood = "smile" | "happy" | "o" | "sad" | "none";
  let mood: Mood = "smile";
  let look: [number, number] = [0.4, -0.3];
  if (f >= C.yarn) { mood = "happy"; look = [0.9, 0.7]; }
  if (f >= C.swat - 8) { mood = "o"; look = [1, 0.4]; }
  if (f >= C.chase) { mood = "happy"; look = [1, 0]; }
  if (f >= C.hug) { mood = "happy"; look = [0, 0.3]; }
  if (f >= C.look) { mood = "smile"; look = [1, 0]; }
  if (f >= C.dark) { mood = "o"; look = [1, -0.2]; }
  if (f >= C.ears) { mood = "sad"; look = [0.2, 0.6]; }
  if (f >= C.moon) { mood = "o"; look = [0.2, -1]; }
  if (f >= C.saw) { mood = "o"; look = [1, 0.4]; }
  if (f >= C.thread + 20) { mood = "happy"; look = [1, 0.3]; }
  if (f >= C.follow) { mood = "smile"; look = [1, 0]; }

  const flat = ramp(f, C.ears - 4, C.ears + 8) * (1 - ramp(f, C.saw, C.saw + 10));
  const swat = f >= C.swat - 12 && f < C.swat + 12 ? Math.sin(Math.PI * ramp(f, C.swat - 12, C.swat + 12)) : 0;
  const hold = f >= C.hug ? eio(ramp(f, C.hug, C.hug + 10)) : -1;
  return { x, y, facing, sit, phase, moving, mood, look, flat, swat, hold };
};

// ───────────────────────── The yarn (the token) ─────────────────────────
const yarnR = (f: number) => lerp(26, 19, ramp(f, C.swat, C.rollEnd));

const yarnState = (f: number) => {
  const r = yarnR(f);
  let x = 650, hop = 0;
  if (f >= C.swat && f < C.bump) x = lerp(650, 715, eout(ramp(f, C.swat, C.bump)));
  else if (f >= C.bump && f < C.bumpEnd) {
    const u = ramp(f, C.bump, C.bumpEnd);
    x = lerp(715, 990, u);
    hop = Math.abs(Math.sin(u * 3 * Math.PI)) * 55 * (1 - 0.45 * u);
  } else if (f >= C.bumpEnd) x = lerp(990, 2600, eout(ramp(f, C.bumpEnd, C.rollEnd)));
  const settle = f >= C.rollEnd ? Math.sin((f - C.rollEnd) * 0.35) * 6 * Math.exp(-(f - C.rollEnd) / 18) : 0;
  return { x, y: groundY(x) - r - hop, r, rot: ((x - 650) / r) * 57.3 + settle };
};

const Yarn: React.FC<{ r: number; rot: number }> = ({ r, rot }) => (
  <g>
    <circle r={r} fill={RED} />
    <g transform={`rotate(${rot})`} fill="none" strokeLinecap="round">
      <path d={`M ${-r * 0.8},${-r * 0.3} Q 0,${-r * 0.95} ${r * 0.8},${-r * 0.2}`} stroke={RED_D} strokeWidth={r * 0.13} />
      <path d={`M ${-r * 0.88},${r * 0.2} Q 0,${-r * 0.3} ${r * 0.88},${r * 0.3}`} stroke={RED_D} strokeWidth={r * 0.13} />
      <path d={`M ${-r * 0.55},${r * 0.75} Q 0,${r * 0.3} ${r * 0.62},${r * 0.72}`} stroke={RED_D} strokeWidth={r * 0.13} />
      <path d={`M ${-r * 0.3},${-r * 0.92} Q ${r * 0.3},0 ${-r * 0.1},${r * 0.96}`} stroke={RED_L} strokeWidth={r * 0.11} />
    </g>
    <ellipse cx={-r * 0.38} cy={-r * 0.42} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity={0.35} transform={`rotate(-30 ${-r * 0.38} ${-r * 0.42})`} />
  </g>
);

// The thread on the ground: from the front door to wherever the yarn is (then left by the oak).
const THREAD_START = 470;
const threadEnd = (f: number) => (f < C.hug ? yarnState(f).x - yarnState(f).r * 0.3 : 2590);
const threadPath = (from: number, to: number) => {
  if (to <= from + 2) return "";
  const pts: string[] = [];
  for (let x = from; x < to; x += 10) pts.push(`${x.toFixed(1)},${(groundY(x) - 2 + 2.5 * Math.sin(x * 0.031) + 1.5 * Math.sin(x * 0.07)).toFixed(1)}`);
  pts.push(`${to.toFixed(1)},${(groundY(to) - 2).toFixed(1)}`);
  return "M " + pts.join(" L ");
};

// ───────────────────────── Miso ─────────────────────────
const Leg: React.FC<{ x: number; hip: number; angle: number; fill: string }> = ({ x, hip, angle, fill }) => (
  <g transform={`translate(${x} ${hip}) rotate(${angle})`}>
    <rect x={-9} y={-4} width={18} height={-hip + 2} rx={9} fill={fill} />
    <ellipse cx={3} cy={-hip - 4} rx={12} ry={7} fill={fill} />
  </g>
);

const Ear: React.FC<{ side: number; flat: number }> = ({ side, flat }) => (
  <g transform={`translate(${side * 24} ${-24 + flat * 8}) rotate(${side * (12 + 64 * flat)})`}>
    <path d="M -16,6 L 0,-30 L 16,6 Z" fill={ORANGE} stroke={ORANGE} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -8,3 L 0,-17 L 8,3 Z" fill={PINK} />
  </g>
);

const CatHead: React.FC<{ f: number; mood: "smile" | "happy" | "o" | "sad" | "none"; look: [number, number]; flat: number; open?: number }> = ({ f, mood, look, flat, open }) => (
  <g>
    <Ear side={-1} flat={flat} />
    <Ear side={1} flat={flat} />
    <ellipse rx={47} ry={40} fill={ORANGE} />
    <path d="M -9,-38 l 2,13 M 0,-40 l 0,14 M 9,-38 l -2,13" stroke={ORANGE_D} strokeWidth={5} strokeLinecap="round" fill="none" />
    <ellipse cx={0} cy={15} rx={21} ry={13} fill={CREAM} />
    <g transform="translate(0 -5)">
      <Face f={f} seed={7} size={7.5} gap={38} look={look} mood={mood} ink={INK} open={open} />
    </g>
    <ellipse cx={0} cy={5.5} rx={5} ry={3.4} fill="#e07a86" />
    {[-1, 1].map((s) => (
      <g key={s} stroke={INK} strokeWidth={1.6} opacity={0.55} strokeLinecap="round">
        <line x1={s * 20} y1={10} x2={s * 50} y2={5} />
        <line x1={s * 20} y1={15} x2={s * 50} y2={17} />
      </g>
    ))}
  </g>
);

const Cat: React.FC<{ f: number; s: ReturnType<typeof misoState> }> = ({ f, s }) => {
  const k = s.sit;
  const breathe = 1 + 0.025 * Math.sin(f * 0.12);
  const bx = lerp(0, -10, k), by = lerp(-50, -56, k), brx = lerp(62, 44, k), bry = lerp(34, 50, k);
  const hx = lerp(60, 6, k), hy = lerp(-90, -122, k) + Math.sin(s.phase * 2) * 3 * s.moving;
  const tb = [lerp(-56, -46, k), lerp(-58, -18, k)];
  const w = wobble(f, 5, 0.6);
  const droop = s.flat;
  const tail = `M ${tb[0]},${tb[1]} C ${tb[0] - 38},${tb[1] - 6 + droop * 30} ${tb[0] - 58 + w * 14},${tb[1] - 60 + droop * 74} ${tb[0] - 34 + w * 26},${tb[1] - 96 + droop * 112}`;
  const sw = 28 * s.moving;
  const P = s.phase;
  const holding = s.hold >= 0;
  // held yarn: from where it lay on the ground to Miso's chest
  const yarnLocal: [number, number] = holding ? (k > 0.5 ? [lerp(55, 34, s.hold), lerp(-19, -46, s.hold)] : [96, -40]) : [0, 0];

  return (
    <g transform={`scale(${s.facing} 1)`}>
      <ellipse cx={0} cy={2} rx={lerp(78, 58, k)} ry={9} fill="#2a1a10" opacity={0.18} />
      <path d={tail} stroke={ORANGE} strokeWidth={16} strokeLinecap="round" fill="none" />
      <path d={tail} stroke={ORANGE_D} strokeWidth={16} strokeLinecap="round" fill="none" strokeDasharray="0 60 10 200" />
      {k < 0.5 ? (
        <>
          <Leg x={26} hip={-40} angle={Math.sin(P + Math.PI) * sw} fill={ORANGE_D} />
          <Leg x={-28} hip={-42} angle={Math.sin(P) * sw} fill={ORANGE_D} />
        </>
      ) : (
        <ellipse cx={-30} cy={-24} rx={34} ry={26} fill={ORANGE_D} />
      )}
      <g transform={`translate(${bx} ${by}) scale(1 ${breathe}) translate(${-bx} ${-by})`}>
        <ellipse cx={bx} cy={by} rx={brx} ry={bry} fill={ORANGE} />
        <ellipse cx={bx + lerp(10, 16, k)} cy={by + lerp(14, 8, k)} rx={lerp(36, 24, k)} ry={lerp(16, 34, k)} fill={CREAM} opacity={0.92} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${bx - 26 + i * 17},${by - bry + 3} q 6,11 0,21`} stroke={ORANGE_D} strokeWidth={6} strokeLinecap="round" fill="none" />
        ))}
      </g>
      {k < 0.5 ? (
        <>
          <Leg x={40} hip={-40} angle={Math.sin(P) * sw} fill={ORANGE} />
          <Leg x={-40} hip={-42} angle={Math.sin(P + Math.PI) * sw} fill={ORANGE} />
        </>
      ) : (
        <>
          <ellipse cx={-14} cy={-5} rx={18} ry={8} fill={ORANGE} />
          <Leg x={12} hip={-62} angle={0} fill={ORANGE_D} />
        </>
      )}
      {holding && (
        <g transform={`translate(${yarnLocal[0]} ${yarnLocal[1]})`}>
          <Yarn r={19} rot={f * 0.4} />
        </g>
      )}
      {k >= 0.5 && <Leg x={28} hip={-62} angle={holding ? -28 * s.hold : -s.swat * 85} fill={ORANGE} />}
      <g transform={`translate(${hx} ${hy})`}>
        <g transform={`scale(${s.facing} 1)`}>
          <CatHead f={f} mood={s.mood} look={[s.look[0] * s.facing, s.look[1]]} flat={s.flat} />
        </g>
      </g>
    </g>
  );
};

// ───────────────────────── Scenery ─────────────────────────
const FLOWER_COLS = ["#ff8fb1", "#ffd45c", "#ffffff", "#b48cff", "#ff9a6b"];
const FLOWERS = Array.from({ length: 64 }, (_, k) => {
  const front = k % 3 === 0;
  return {
    x: 790 + rnd(`fx${k}`) * 1650,
    y: front ? 890 + rnd(`fy${k}`) * 70 : 852 + rnd(`fy${k}`) * 10,
    h: front ? 26 + rnd(`fh${k}`) * 22 : 30 + rnd(`fh${k}`) * 34,
    c: FLOWER_COLS[Math.floor(rnd(`fc${k}`) * FLOWER_COLS.length)],
    s: rnd(`fs${k}`) * 6,
    sc: front ? 1.05 : 0.85,
    front,
  };
}).sort((a, b) => a.y - b.y);

const Flower: React.FC<{ f: number; fl: (typeof FLOWERS)[number] }> = ({ f, fl }) => (
  <g transform={`translate(${fl.x} ${fl.y}) rotate(${Math.sin(f * 0.05 + fl.s) * 5}) scale(${fl.sc})`}>
    <path d={`M 0,0 Q 4,${-fl.h / 2} 0,${-fl.h}`} stroke="#4c8a3c" strokeWidth={3} fill="none" />
    <ellipse cx={6} cy={-fl.h * 0.4} rx={7} ry={3} fill="#5c9a48" transform={`rotate(-30 6 ${-fl.h * 0.4})`} />
    {[0, 1, 2, 3, 4].map((i) => (
      <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * 7} cy={-fl.h + Math.sin((i / 5) * Math.PI * 2) * 7} r={6.5} fill={fl.c} />
    ))}
    <circle cx={0} cy={-fl.h} r={4.5} fill={fl.c === "#ffd45c" ? "#e98b2a" : "#ffd45c"} />
  </g>
);

const STARS = Array.from({ length: 170 }, (_, k) => ({ x: rnd(`sx${k}`) * 4400 - 600, y: rnd(`sy${k}`) * 900 - 450, r: 0.9 + rnd(`sr${k}`) * 2, s: rnd(`ss${k}`) * 10 }));
const FIREFLIES = Array.from({ length: 14 }, (_, k) => ({ x: 1700 + rnd(`ffx${k}`) * 1300, y: 620 + rnd(`ffy${k}`) * 220, s: rnd(`ffs${k}`) * 10 }));

const hillPath = (base: number, a: number, b: number, seed: number) => {
  let d = `M -2600,1600 L -2600,${base}`;
  for (let x = -2600; x <= 5200; x += 100) d += ` L ${x},${(base + a * Math.sin(x * 0.0035 + seed) + b * Math.sin(x * 0.011 + seed * 2)).toFixed(1)}`;
  return d + " L 5200,1600 Z";
};
const HILL_FAR = hillPath(690, 55, 25, 1);
const HILL_NEAR = hillPath(770, 40, 18, 4);

const House: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {/* chimney + smoke */}
    <rect x={560} y={300} width={62} height={130} fill="#8f4632" />
    <rect x={552} y={292} width={78} height={18} rx={4} fill="#7a3b2a" />
    {[0, 1, 2].map((i) => {
      const t = ((f * 0.6 + i * 40) % 120) / 120;
      return <circle key={i} cx={591 + Math.sin(t * 6 + i) * 14 + t * 30} cy={280 - t * 150} r={14 + t * 22} fill="#e9e4ee" opacity={0.45 * (1 - t)} />;
    })}
    {/* wall */}
    <rect x={140} y={470} width={580} height={390} fill="url(#wall)" />
    <rect x={140} y={820} width={580} height={40} fill="#d9c09c" />
    {/* roof */}
    <path d="M 95,490 L 430,245 L 765,490 Z" fill="#b4543d" stroke="#b4543d" strokeWidth={10} strokeLinejoin="round" />
    <path d="M 95,490 L 765,490" stroke="#8c3d2b" strokeWidth={14} strokeLinecap="round" />
    <circle cx={430} cy={380} r={34} fill="#f4e3c8" stroke="#8c3d2b" strokeWidth={8} />
    <path d="M 430,348 L 430,412 M 398,380 L 462,380" stroke="#8c3d2b" strokeWidth={6} />
    {/* window frame (the warm panes are drawn in the light layer) */}
    <rect x={160} y={555} width={150} height={135} rx={10} fill="#7b4a2e" />
    <rect x={150} y={688} width={170} height={16} rx={4} fill="#8a5636" />
    {/* door frame + open door */}
    <rect x={372} y={604} width={116} height={200} rx={8} fill="#7b4a2e" />
    <path d="M 380,612 L 344,626 L 344,808 L 380,800 Z" fill="#9a5f3a" />
    <circle cx={354} cy={720} r={4} fill="#ffd27a" />
    {/* lantern by the door */}
    <path d="M 512,632 l 0,-14" stroke="#4b3426" strokeWidth={4} />
    <rect x={500} y={632} width={24} height={34} rx={5} fill="#4b3426" />
    {/* porch deck and step */}
    <rect x={340} y={800} width={385} height={60} fill="#a8754a" />
    <rect x={340} y={796} width={385} height={10} rx={3} fill="#c18b5a" />
    {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={360 + i * 66} y1={812} x2={360 + i * 66} y2={858} stroke="#8a5d38" strokeWidth={3} />)}
    <rect x={722} y={828} width={58} height={32} fill="#a8754a" />
    <rect x={722} y={826} width={58} height={8} rx={3} fill="#c18b5a" />
    {/* bush */}
    <circle cx={120} cy={830} r={48} fill="#4f8f45" />
    <circle cx={170} cy={840} r={38} fill="#5fa252" />
    <circle cx={80} cy={848} r={34} fill="#5fa252" />
  </g>
);

const Oak: React.FC<{ f: number }> = ({ f }) => {
  const sway = Math.sin(f * 0.03) * 5;
  return (
    <g>
      <path d="M 2680,870 C 2712,770 2706,600 2722,470 L 2802,470 C 2812,600 2808,770 2846,870 Z" fill="#7a5236" />
      <path d="M 2650,872 C 2690,850 2700,840 2712,820 L 2720,872 Z M 2876,872 C 2840,850 2830,840 2820,820 L 2810,872 Z" fill="#6a4630" />
      <path d="M 2740,800 q 10,-40 0,-90 M 2780,760 q -8,-30 4,-70" stroke="#5e3e2a" strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={2758} cy={690} rx={14} ry={20} fill="#4a2f20" />
      <g transform={`translate(${sway} 0)`}>
        {[[2600, 420, 150], [2930, 420, 140], [2760, 300, 190], [2640, 260, 130], [2900, 270, 130], [2770, 470, 150]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#3f7a3f" : "#468a44"} />
        ))}
        {[[2700, 230, 70], [2860, 330, 60], [2620, 380, 50]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#5aa152" opacity={0.7} />
        ))}
      </g>
    </g>
  );
};

const Heart: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0,8 C -16,-6 -12,-20 0,-11 C 12,-20 16,-6 0,8 Z" fill="#ff6b8b" opacity={o} />
);

const Sparkle: React.FC<{ x: number; y: number; s: number; o: number; rot?: number; fill?: string }> = ({ x, y, s, o, rot = 0, fill = "#fff6d6" }) => (
  <path transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} d="M 0,-14 Q 2,-2 14,0 Q 2,2 0,14 Q -2,2 -14,0 Q -2,-2 0,-14 Z" fill={fill} opacity={o} />
);

// ───────────────────────── Outdoor scene ─────────────────────────
const Outdoors: React.FC<{ f: number }> = ({ f }) => {
  const { width, height } = STORY;
  const cam = camera(f, CAM);
  const n = eio(ramp(f, C.chase - 40, C.dark + 10)); // nightfall
  const m = eio(ramp(f, C.moon, C.moon + 40)); // moonlight
  const k = n * (1 - 0.38 * m);
  const g = eio(ramp(f, C.thread - 6, C.thread + 30)); // the thread shines
  const miso = misoState(f);
  const yarn = yarnState(f);
  const tEnd = threadEnd(f);
  const thread = threadPath(THREAD_START, tEnd);
  const revealFrom = lerp(2590, THREAD_START, eout(ramp(f, C.thread - 4, C.back + 30)));
  const glowPath = threadPath(Math.max(THREAD_START, revealFrom), 2590);
  const parallax = `translate(${cam.cx * 0.42} ${(cam.cy - 600) * 0.3})`;
  const sunY = 600 + 420 * eio(ramp(f, C.bump, C.dark));

  const ks = k * 0.6;
  const nightSoft = `${1 - 0.62 * ks} 0 0 0 0  0 ${1 - 0.52 * ks} 0 0 0  0 0 ${1 - 0.26 * ks} 0 ${0.03 * ks}  0 0 0 1 0`;
  const night = `${1 - 0.62 * k} 0 0 0 0  0 ${1 - 0.52 * k} 0 0 0  0 0 ${1 - 0.26 * k} 0 ${0.03 * k}  0 0 0 1 0`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <StoryDefs />
      <defs>
        <linearGradient id="skyEve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d8fd6" /><stop offset="0.55" stopColor="#f5ae92" /><stop offset="1" stopColor="#ffd9a0" /></linearGradient>
        <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1238" /><stop offset="0.7" stopColor="#24306a" /><stop offset="1" stopColor="#3b4580" /></linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7e8cf" /><stop offset="1" stopColor="#ecd4b0" /></linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#78b45f" /><stop offset="1" stopColor="#4c8a40" /></linearGradient>
        <filter id="night" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={night} /></filter>
        <filter id="nightSoft" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={nightSoft} /></filter>
        <filter id="blur6" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect width={width} height={height} fill="url(#skyEve)" />
      <rect width={width} height={height} fill="url(#skyNight)" opacity={n} />

      <g transform={worldTransform(cam, width, height)}>
        {/* far layer: stars, sun, hills (parallax) */}
        <g transform={parallax}>
          {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff8e0" opacity={n * (0.45 + 0.45 * Math.sin(f * 0.08 + s.s))} />)}
          <g opacity={1 - n}>
            <Glow x={1250} y={sunY} r={420} opacity={0.9} />
            <circle cx={1250} cy={sunY} r={70} fill="#ffd27a" />
          </g>
          <g filter="url(#night)">
            <path d={HILL_FAR} fill="#a6b5dc" />
            <path d={HILL_NEAR} fill="#86ad7c" />
          </g>
        </g>

        {/* the moon behind its cloud */}
        <g opacity={n}>
          <Glow x={2420} y={150} r={420 * (0.4 + 0.6 * m)} warm={false} opacity={0.55 + 0.4 * m} />
          <circle cx={2420} cy={150} r={66} fill="#fff3c8" />
          <circle cx={2398} cy={136} r={12} fill="#efe0b0" opacity={0.7} />
          <circle cx={2440} cy={172} r={8} fill="#efe0b0" opacity={0.7} />
          <g transform={`translate(${-60 + 520 * eio(ramp(f, C.moon, C.moon + 42))} 0)`} opacity={1 - 0.5 * m}>
            {[[2400, 160, 90], [2490, 140, 80], [2320, 180, 70], [2560, 180, 60], [2440, 205, 75]].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="#3b4675" />
            ))}
          </g>
        </g>

        {/* the world, darkened at night */}
        <g filter="url(#night)">
          <rect x={-2600} y={856} width={7800} height={900} fill="url(#grass)" />
          {Array.from({ length: 90 }, (_, i) => -300 + i * 42).map((x, i) => (
            <path key={i} d={`M ${x},858 l 6,-12 l 4,12 l 5,-9 l 4,9`} fill="#78b45f" />
          ))}
          <House f={f} />
          <Oak f={f} />
          {FLOWERS.filter((fl) => !fl.front).map((fl, i) => <Flower key={i} f={f} fl={fl} />)}
          {thread && <path d={thread} stroke={RED} strokeWidth={3.2} fill="none" strokeLinecap="round" />}
        </g>
        {/* Miso and her yarn darken less, so she always reads */}
        <g filter="url(#nightSoft)">
          {miso.hold < 0 && (
            <g transform={`translate(${yarn.x} ${yarn.y})`}>
              <Yarn r={yarn.r} rot={yarn.rot} />
            </g>
          )}
          <g transform={`translate(${miso.x} ${miso.y})`}>
            <Cat f={f} s={miso} />
          </g>
        </g>
        <g filter="url(#night)">
          {FLOWERS.filter((fl) => fl.front).map((fl, i) => <Flower key={i} f={f} fl={fl} />)}
        </g>

        {/* lights: window, door, lantern, moonlit thread */}
        <rect x={172} y={567} width={126} height={111} rx={4} fill="#ffd88a" />
        <path d="M 235,567 L 235,678 M 172,622 L 298,622" stroke="#7b4a2e" strokeWidth={8} />
        <rect x={380} y={612} width={100} height={188} rx={4} fill="#ffcf7a" />
        <rect x={380} y={770} width={100} height={30} fill="#f2b45e" />
        <circle cx={512} cy={649} r={9} fill="#ffe7a8" />
        <Glow x={235} y={622} r={240} opacity={0.35 + 0.55 * n} />
        <Glow x={430} y={710} r={260} opacity={0.3 + 0.6 * n} />
        <Glow x={512} y={649} r={120} opacity={0.3 + 0.7 * n} />

        {g > 0 && glowPath && (
          <g>
            <path d={glowPath} stroke="#ff6b81" strokeWidth={12} fill="none" filter="url(#blur6)" opacity={g * (0.7 + 0.2 * Math.sin(f * 0.2))} style={{ mixBlendMode: "screen" }} />
            <path d={glowPath} stroke="#ff8fa0" strokeWidth={4.5} fill="none" opacity={g} strokeLinecap="round" />
            <path d={glowPath} stroke="#ffe0e6" strokeWidth={1.6} fill="none" opacity={g} strokeLinecap="round" />
            {Array.from({ length: 22 }, (_, i) => THREAD_START + 30 + i * 95).filter((x) => x > revealFrom).map((x, i) => {
              const tw = 0.5 + 0.5 * Math.sin(f * 0.15 + i * 1.7);
              return <Sparkle key={i} x={x} y={groundY(x) - 10 - tw * 6} s={0.45 + tw * 0.4} o={g * tw} rot={f * 2 + i * 30} fill="#ffe3ea" />;
            })}
          </g>
        )}
        {/* fireflies at night */}
        {FIREFLIES.map((ff, i) => {
          const o = n * (0.3 + 0.7 * Math.max(0, Math.sin(f * 0.07 + ff.s)));
          return <circle key={i} cx={ff.x + Math.sin(f * 0.02 + ff.s) * 40} cy={ff.y + Math.cos(f * 0.025 + ff.s) * 24} r={3.5} fill="#f8ffa8" opacity={o} />;
        })}
        {/* moonlight wash */}
        <Glow x={2420} y={300} r={1300} warm={false} opacity={0.22 * m} />

        {/* story marks: sparkle on the yarn, bump puffs, hearts, question mark */}
        {f >= C.yarn && f < C.yarn + 70 && (
          <g>
            <Sparkle x={676} y={746} s={1.4 * eback(ramp(f, C.yarn, C.yarn + 12))} o={1 - ramp(f, C.yarn + 45, C.yarn + 70)} rot={f * 3} />
            <Sparkle x={628} y={732} s={0.8 * eback(ramp(f, C.yarn + 6, C.yarn + 18))} o={1 - ramp(f, C.yarn + 45, C.yarn + 70)} rot={-f * 3} />
          </g>
        )}
        {[1, 2, 3].map((j) => {
          const at = C.bump + ((C.bumpEnd - C.bump) * j) / 3;
          const t = ramp(f, at - 1, at + 16);
          if (t <= 0 || t >= 1) return null;
          const x = lerp(715, 990, j / 3), y = groundY(x) - 2;
          return (
            <g key={j} opacity={1 - t}>
              {[-1, 0, 1].map((d) => <circle key={d} cx={x + d * (14 + t * 26)} cy={y - 6 - t * 10} r={6 + t * 6} fill="#f3e6d0" />)}
            </g>
          );
        })}
        {f >= C.hug && f < C.hug + 80 &&
          [0, 1, 2].map((i) => {
            const t = ramp(f, C.hug + i * 9, C.hug + 50 + i * 9);
            return <Heart key={i} x={miso.x + (i - 1) * 34 + Math.sin(f * 0.1 + i) * 6} y={miso.y - 175 - t * 70} s={eback(ramp(f, C.hug + i * 9, C.hug + i * 9 + 10)) * 1.4} o={1 - ramp(t, 0.6, 1)} />;
          })}
        {f >= C.which - 2 && f < C.ears + 6 && (
          <text x={miso.x + 4} y={miso.y - 182} fontFamily={fontFamily} fontSize={64} fill="#fff7e6" textAnchor="middle"
            transform={`rotate(${Math.sin(f * 0.15) * 6} ${miso.x} ${miso.y - 200}) translate(${miso.x} ${miso.y - 200}) scale(${eback(ramp(f, C.which - 2, C.which + 10))}) translate(${-miso.x} ${-(miso.y - 200)})`}
            opacity={1 - ramp(f, C.ears - 4, C.ears + 6)} style={{ textShadow: "0 0 8px #0b1238" }}>?</text>
        )}
      </g>
      <rect width={width} height={height} fill="url(#vignette)" />
    </svg>
  );
};

// ───────────────────────── Bedroom ending ─────────────────────────
const ROOM_STARS = Array.from({ length: 26 }, (_, k) => ({ x: 670 + rnd(`rx${k}`) * 460, y: 180 + rnd(`ry${k}`) * 220, s: rnd(`rs${k}`) * 10 }));

const Bedroom: React.FC<{ f: number }> = ({ f }) => {
  const { width, height } = STORY;
  const t = ramp(f, C.night, STORY.durationFrames);
  const z = lerp(1.0, 1.12, eio(t));
  const breathe = 1 + 0.03 * Math.sin(f * 0.09);
  const loved = eback(ramp(f, C.loved + 8, C.loved + 22));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <StoryDefs />
      <defs>
        <linearGradient id="roomWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2f5e" /><stop offset="1" stopColor="#4c4070" /></linearGradient>
        <linearGradient id="roomSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1846" /><stop offset="1" stopColor="#2f4384" /></linearGradient>
      </defs>
      <g transform={`translate(900 760) scale(${z}) translate(-900 -760)`}>
        <rect x={-100} y={-100} width={2200} height={1300} fill="url(#roomWall)" />
        {/* window */}
        <path d="M 600,120 C 640,300 600,500 650,650 L 560,650 C 540,450 560,250 560,120 Z" fill="#a85f6e" />
        <path d="M 1200,120 C 1160,300 1200,500 1150,650 L 1240,650 C 1260,450 1240,250 1240,120 Z" fill="#a85f6e" />
        <rect x={640} y={150} width={520} height={440} rx={18} fill="#e8d3b0" />
        <rect x={664} y={174} width={472} height={392} rx={8} fill="url(#roomSky)" />
        {ROOM_STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={1.8} fill="#fff8e0" opacity={0.4 + 0.5 * Math.sin(f * 0.08 + s.s)} />)}
        <Glow x={1040} y={270} r={170} warm={false} opacity={0.8} />
        <circle cx={1040} cy={270} r={44} fill="#fff3c8" />
        <path d="M 664,566 L 664,470 C 700,430 740,420 780,440 C 820,380 900,380 930,440 C 980,470 1040,500 1136,480 L 1136,566 Z" fill="#1a2550" />
        <rect x={894} y={174} width={12} height={392} fill="#e8d3b0" />
        <rect x={664} y={364} width={472} height={12} fill="#e8d3b0" />
        <rect x={620} y={586} width={560} height={22} rx={6} fill="#d9c19a" />
        {/* moonbeam */}
        <path d="M 670,600 L 1140,600 L 1350,880 L 520,880 Z" fill="#cfe0ff" opacity={0.07} />
        {/* floor and rug */}
        <rect x={-100} y={800} width={2200} height={400} fill="#6b4a3a" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={-100} y1={840 + i * 70} x2={2100} y2={840 + i * 70} stroke="#5c3f31" strokeWidth={3} />)}
        <ellipse cx={930} cy={905} rx={560} ry={95} fill="#b55248" />
        <ellipse cx={930} cy={905} rx={480} ry={74} fill="none" stroke="#e7a06a" strokeWidth={6} />
        {/* lamp */}
        <rect x={1440} y={700} width={200} height={18} rx={6} fill="#8a5a3c" />
        <rect x={1456} y={718} width={14} height={110} fill="#7a4e33" />
        <rect x={1610} y={718} width={14} height={110} fill="#7a4e33" />
        <rect x={1528} y={610} width={24} height={92} fill="#c9a26b" />
        <path d="M 1480,540 L 1600,540 L 1630,620 L 1450,620 Z" fill="#ffd690" />
        <Glow x={1540} y={590} r={720} opacity={0.6 + 0.05 * Math.sin(f * 0.2)} />
        {/* cushion */}
        <ellipse cx={930} cy={862} rx={275} ry={68} fill="#6c4c96" />
        <ellipse cx={930} cy={846} rx={252} ry={52} fill="#8f6cbb" />
        {/* Miso, curled up asleep */}
        <g transform={`translate(930 822)`}>
          <ellipse cx={0} cy={60} rx={250} ry={14} fill="#2a1a10" opacity={0.15} />
          <g transform={`translate(20 -10) scale(1 ${breathe}) translate(-20 10)`}>
            <ellipse cx={20} cy={-10} rx={168} ry={72} fill={ORANGE} />
            <ellipse cx={0} cy={22} rx={120} ry={30} fill={CREAM} opacity={0.85} />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${-30 + i * 40},-80 q 9,16 0,30`} stroke={ORANGE_D} strokeWidth={9} strokeLinecap="round" fill="none" />)}
          </g>
          <g transform="translate(-40 16)">
            <Yarn r={30} rot={20} />
          </g>
          <ellipse cx={-6} cy={6} rx={24} ry={14} fill={ORANGE} />
          <path d="M 180,6 C 222,62 110,80 -40,72 C -110,68 -150,56 -170,40" stroke={ORANGE} strokeWidth={28} strokeLinecap="round" fill="none" />
          <path d="M -150,52 C -160,47 -166,44 -170,40" stroke={ORANGE_D} strokeWidth={28} strokeLinecap="round" fill="none" />
          <g transform={`translate(-150 ${-28 + (breathe - 1) * 60}) rotate(-12) scale(1.25)`}>
            <CatHead f={f} mood="smile" look={[0, 0]} flat={0.25} open={0} />
          </g>
          {/* the thread from her yarn, back out the door */}
          <path d="M -60,40 C -160,90 -380,100 -1100,140" stroke={RED} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
        {/* Zzz */}
        {[0, 1, 2].map((i) => {
          const p = ((f - C.night + i * 30) % 90) / 90;
          return (
            <text key={i} x={815 + p * 90 + Math.sin(p * 6) * 10} y={760 - p * 135} fontFamily={fontFamily} fontSize={40 + p * 30} fill="#fff7e6" opacity={Math.sin(p * Math.PI)} style={{ textShadow: "0 0 10px #2c2f5e" }}>z</text>
          );
        })}
        {loved > 0 && <Heart x={1010} y={700} s={2.2 * loved} o={1 - ramp(f, C.loved + 60, C.loved + 80) * 0.3} />}
      </g>
      <rect width={width} height={height} fill="url(#vignette)" />
    </svg>
  );
};

// ───────────────────────── The film ─────────────────────────
export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = STORY;
  const io = eio(ramp(f, C.night, C.night + 22));
  const fade = Math.max(1 - ramp(f, 0, 10), ramp(f, STORY.durationFrames - 20, STORY.durationFrames - 1));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1030" }}>
      {io < 1 && <AbsoluteFill><Outdoors f={f} /></AbsoluteFill>}
      {io > 0 && <AbsoluteFill style={{ opacity: io }}><Bedroom f={f} /></AbsoluteFill>}
      <AbsoluteFill>
        <svg width={width} height={height}>
          <defs><linearGradient id="subScrim2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070a22" stopOpacity="0" /><stop offset="1" stopColor="#070a22" stopOpacity="0.6" /></linearGradient></defs>
          <rect y={height * 0.72} width={width} height={height * 0.28} fill="url(#subScrim2)" opacity={eio(ramp(f, 10, 20))} />
        </svg>
      </AbsoluteFill>
      <Subtitles f={f} subs={SUBS} width={width} height={height} />
      {STORY.audio && <Audio src={staticFile(STORY.audio)} />}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};
