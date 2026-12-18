import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { BRAND, HOOK_TITLES, STORY, camKeys } from "./story";
import { timeline, Timeline } from "./timeline";
import { camera } from "./kit/camera";
import { clamp01, eback, eio, eout, lerp, ramp, rnd, wobble } from "./kit/helpers";
import { Face, Glow, StoryDefs } from "./kit/parts";
import { take } from "./kit/acting";
import { AdCaptions, Bubble, EndCard, Exclaim, HookTitle, Impact, SpeedLines, SweatDrop, Zzz, adFont, frameTransform, shake } from "./kit/ad";

// BREKKO: THE 5 A.M. ALARM (demo ad, fictional product)
// Hook → Monday: the paw → Tuesday: the cup → Wednesday: the full sit → Brekko appears → it serves
// breakfast at five → Miso eats, Priya sleeps → "Well. Mostly." (Miso curls up on her) → end card.
// The world is drawn directly in 1080 × 1920 pixels.

const ORANGE = "#f39a45", ORANGE_D = "#d97a2c", CREAM = "#ffe6c7", PINK = "#ffadb5", INK = "#3a2418";
const SKIN = "#b97a56", SKIN_D = "#9c6243", HAIR = "#2b1b17";
const TEAL = BRAND.color, TEAL_D = BRAND.ink;
const HEAD: [number, number] = [330, 1100];
const BOWL: [number, number] = [688, 1452];
const FLOOR_Y = 1452;

type Mood = "smile" | "happy" | "o" | "sad" | "none";

// ───────────────────────── Miso (the same cat as the story film) ─────────────────────────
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
const CatHead: React.FC<{ f: number; mood: Mood; look: [number, number]; flat: number; open?: number; perk?: number }> = ({ f, mood, look, flat, open, perk = 0 }) => (
  <g>
    <g transform={`translate(0 ${-perk * 10}) scale(1 ${1 + perk * 0.25})`}>
      <Ear side={-1} flat={flat} />
      <Ear side={1} flat={flat} />
    </g>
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

type CatS = { x: number; y: number; facing: number; sit: number; phase: number; moving: number; mood: Mood; look: [number, number]; flat: number; swat: number; dip: number; open?: number; perk: number; squash: number };
const Cat: React.FC<{ f: number; s: CatS }> = ({ f, s }) => {
  const k = s.sit;
  const breathe = 1 + 0.025 * Math.sin(f * 0.12);
  const bx = lerp(0, -10, k), by = lerp(-50, -56, k), brx = lerp(62, 44, k), bry = lerp(34, 50, k);
  const hx = lerp(60, 6, k) + s.dip * 14, hy = lerp(-90, -122, k) + Math.sin(s.phase * 2) * 3 * s.moving + s.dip * 34;
  const tb = [lerp(-56, -46, k), lerp(-58, -18, k)];
  const w = wobble(f, 5, 0.6);
  const tail = `M ${tb[0]},${tb[1]} C ${tb[0] - 38},${tb[1] - 6} ${tb[0] - 58 + w * 14},${tb[1] - 60} ${tb[0] - 34 + w * 26},${tb[1] - 96}`;
  const sw = 30 * s.moving, P = s.phase;
  return (
    <g transform={`scale(${s.facing * (1 + s.squash * 0.12)} ${1 - s.squash * 0.12})`}>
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
        {[0, 1, 2].map((i) => <path key={i} d={`M ${bx - 26 + i * 17},${by - bry + 3} q 6,11 0,21`} stroke={ORANGE_D} strokeWidth={6} strokeLinecap="round" fill="none" />)}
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
          <Leg x={28} hip={-62} angle={-s.swat * 95} fill={ORANGE} />
        </>
      )}
      <g transform={`translate(${hx} ${hy})`}>
        <g transform={`scale(${s.facing} 1)`}>
          <CatHead f={f} mood={s.mood} look={[s.look[0] * s.facing, s.look[1]]} flat={s.flat} open={s.open} perk={s.perk} />
        </g>
      </g>
    </g>
  );
};

// A quick tap: 0 → 1 → 0 over `len` frames starting at `at`.
const tap = (f: number, at: number | null, len = 8) => (at === null || f < at || f > at + len ? 0 : Math.sin(Math.PI * ((f - at) / len)));
const hopArc = (f: number, a: number, b: number, from: [number, number], to: [number, number], h: number): [number, number] => {
  const u = eio(ramp(f, a, b));
  return [lerp(from[0], to[0], u), lerp(from[1], to[1], u) - Math.sin(Math.PI * u) * h];
};

const misoState = (f: number, t: Timeline): CatS => {
  const B = t.B as Record<string, number>;
  const v = t.variant;
  const s: CatS = { x: 500, y: 1112, facing: -1, sit: 1, phase: 0, moving: 0, mood: "smile", look: [1, 0.2], flat: 0, swat: 0, dip: 0, open: undefined, perk: 0, squash: 0 };
  // Hooks: each one starts in the middle of the action
  const onFace = () => Object.assign(s, { x: HEAD[0] + 4, y: HEAD[1] - 40, facing: -1, sit: 1, mood: "happy" as Mood, look: [0, 0.1] as [number, number], open: 0.35 });
  if (v === "A" && f < B.mon) {
    // A: cold open on the worst one: she is sitting on Priya's face (a flash-forward to Wednesday)
    onFace();
    s.squash = 0.12 + 0.1 * Math.sin(f * 0.9);
  }
  if (v === "B" && f < B.mon) {
    // B: an extreme close-up stare at the viewer, paw on the alarm clock at the edge
    Object.assign(s, { x: 92, y: 1080, facing: 1, sit: 1, mood: "smile" as Mood, look: [0, 0.15] as [number, number] });
    s.swat = f < B.tip + 6 ? 0.5 + 0.25 * Math.max(tap(f, B.nudge1, 10), tap(f, B.nudge2, 10), tap(f, B.tip, 8) * 1.6) : 0;
    if (f >= B.crashB) { s.mood = "happy"; s.open = 0.45; }
  }
  if (v === "C" && f < B.mon) {
    // C: crouched to pounce, butt wiggling, waiting for 5:00 on the dot
    if (f < B.launch) {
      Object.assign(s, { x: 650 + Math.sin(f * 1.1) * 7, y: 1112, facing: -1, sit: 0, mood: "o" as Mood, look: [1, 0.35] as [number, number] });
      s.squash = 0.35 + 0.05 * Math.sin(f * 1.1);
    } else if (f < B.landC) {
      const [x, y] = hopArc(f, B.launch, B.landC, [650, 1112], [HEAD[0] + 4, HEAD[1] - 40], 80);
      Object.assign(s, { x, y, facing: -1, sit: 0, moving: 1, phase: f * 0.9, mood: "happy" as Mood, look: [1, 0.2] as [number, number] });
    } else {
      onFace();
      s.squash = tap(f, B.landC, 8) * 0.8;
    }
  }
  // Monday: the paw
  if (f >= B.mon) {
    Object.assign(s, { x: 480, y: 1112, facing: -1, sit: 1, mood: "smile" as Mood, look: [1, 0.3] as [number, number], dip: 0 });
    s.swat = Math.max(tap(f, B.boop1), tap(f, B.boop2), tap(f, B.boop3));
  }
  // Tuesday: the cup (stares at Priya while pushing it off)
  if (f >= B.tue) {
    Object.assign(s, { x: 92, y: 1080, facing: 1, sit: 1, mood: "smile" as Mood, look: [1, -0.1] as [number, number] });
    s.swat = f >= B.push && f < B.fall + 4 ? 0.55 + 0.1 * Math.sin(f * 0.6) : 0;
    if (f >= B.crash) s.mood = "o";
  }
  // Wednesday: the full sit
  if (f >= B.wed) {
    const [x, y] = hopArc(f, B.sit - 12, B.sit, [520, 1112], [HEAD[0] + 4, HEAD[1] - 40], 120);
    Object.assign(s, { x, y, facing: -1, sit: 1, mood: (f >= B.sit ? "happy" : "smile") as Mood, look: [0, 0] as [number, number] });
    s.squash = tap(f, B.sit, 8) * 0.8;
    if (f >= B.sit) s.open = 0.35;
  }
  // Brekko arrives: Miso watches it from the bed, then dashes to the bowl
  if (f >= t.L.then.s) {
    Object.assign(s, { x: 600, y: 1112, facing: 1, sit: 1, mood: (f >= B.reveal + 4 ? "o" : "smile") as Mood, look: [1, 0.8] as [number, number], open: undefined, squash: 0 });
    s.squash = take(f, B.reveal, 0.9).squash; // a take when she sees Brekko
    s.perk = f >= B.perk ? eback(ramp(f, B.perk, B.perk + 8)) : 0;
  }
  if (f >= B.zoom) {
    const [x, y] = hopArc(f, B.zoom, B.land, [600, 1112], [BOWL[0] - 90, FLOOR_Y], 90);
    Object.assign(s, { x, y, sit: 0, moving: f < B.land ? 1 : 0, phase: f * 0.8, mood: "happy" as Mood, look: [1, 0.4] as [number, number], perk: 0 });
    s.squash = tap(f, B.land, 8) * 0.7;
  }
  if (f >= B.nom) s.dip = 0.5 + 0.5 * Math.sin((f - B.nom) * 0.4);
  // Well... mostly: back onto the bed, curled up on Priya
  if (f >= B.hop) {
    const [x, y] = hopArc(f, B.hop, B.plop, [BOWL[0] - 90, FLOOR_Y], [470, 1104], 260);
    Object.assign(s, { x, y, facing: -1, sit: f >= B.plop - 4 ? 1 : 0, moving: 0, dip: 0, mood: "happy" as Mood, look: [1, 0.2] as [number, number] });
    s.squash = tap(f, B.plop, 8) * 0.8;
    if (f >= B.plop + 14) { s.open = 0; s.mood = "smile"; }
  }
  return s;
};

// ───────────────────────── Priya ─────────────────────────
type PMood = "sleep" | "smile" | "grumpy" | "shock" | "peek";
const priyaState = (f: number, t: Timeline) => {
  const B = t.B as Record<string, number>;
  let mood: PMood = "sleep";
  let jolt = 0;
  const v = t.variant;
  // flailing arms while a cat sits on her face
  const flail = (v === "A" && f < B.mon) || (v === "C" && f >= B.landC && f < B.mon) || (f >= B.sit && f < t.L.then.s) ? 1 : 0;
  if (flail) mood = "shock";
  if (v === "B" && f >= B.crashB && f < B.mon) {
    mood = "shock";
    jolt = 46 * eback(ramp(f, B.crashB, B.crashB + 6));
  }
  const squish = Math.max(tap(f, B.boop1), tap(f, B.boop2), tap(f, B.boop3), tap(f, B.landC ?? null, 10));
  // mood changes play as takes (anticipation → hit → settle); the new face appears at the hit (+4 frames)
  if (f >= B.grumpy + 4 && f < B.tue) mood = "grumpy";
  if (f >= B.crash && f < B.wed) {
    mood = f < B.crash + 32 ? "shock" : "grumpy";
    jolt = f < B.crash + 32 ? 46 * eback(ramp(f, B.crash, B.crash + 6)) * (1 - ramp(f, B.crash + 24, B.crash + 32)) : 0;
  }
  if (f >= B.sunrise + 4) mood = "smile";
  if (f >= B.plop + 4 && f < B.plop + 32) mood = "peek";
  const takes = ([[B.grumpy, 0.7], [B.sunrise, 0.5], [B.plop, 0.6]] as [number, number][]).filter(([at]) => at !== null && f >= at);
  const tk = takes.length ? take(f, takes[takes.length - 1][0], takes[takes.length - 1][1]) : { squash: 0, lift: 0 };
  return { mood, jolt, squish, flail, tsq: tk.squash, tlift: tk.lift };
};

const Priya: React.FC<{ f: number; mood: PMood; jolt: number; squish: number; flail?: number; tsq?: number; tlift?: number }> = ({ f, mood, jolt, squish, tsq = 0, tlift = 0 }) => {
  const breathe = Math.sin(f * 0.08) * 2;
  const eyeY = -6;
  const closed = (x: number) => <path d={`M ${x - 14},${eyeY} Q ${x},${eyeY + 9} ${x + 14},${eyeY}`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
  const open = (x: number, r = 9) => (
    <g>
      <ellipse cx={x} cy={eyeY} rx={r} ry={r * 1.15} fill={INK} />
      <circle cx={x + r * 0.35} cy={eyeY - r * 0.4} r={r * 0.33} fill="#fff" />
    </g>
  );
  const halfLid = (x: number) => (
    <g>
      <ellipse cx={x} cy={eyeY + 2} rx={9} ry={7} fill={INK} />
      <path d={`M ${x - 13},${eyeY - 3} L ${x + 13},${eyeY - 1}`} stroke={SKIN_D} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
  return (
    <g transform={`translate(${HEAD[0]} ${HEAD[1] - jolt - tlift * 0.6 + breathe})`}>
      {/* hair spread on the pillow, bun */}
      <ellipse cx={0} cy={-8} rx={112} ry={66} fill={HAIR} />
      <circle cx={-78} cy={-58} r={38} fill={HAIR} />
      {mood === "shock" && [-50, -20, 10, 40].map((x, i) => <path key={i} d={`M ${x},-70 l ${-6 + i * 4},-40`} stroke={HAIR} strokeWidth={14} strokeLinecap="round" />)}
      <g transform={`scale(${1 + squish * 0.08 + tsq * 0.14} ${1 - squish * 0.06 - tsq * 0.14})`}>
        <ellipse cx={-74} cy={8} rx={14} ry={18} fill={SKIN_D} />
        <ellipse cx={0} cy={4} rx={76} ry={80} fill={SKIN} />
        <path d="M -76,-6 C -70,-72 66,-86 78,-8 C 50,-46 8,-50 -20,-36 C -40,-26 -60,-24 -76,-6 Z" fill={HAIR} />
        {mood === "sleep" && <>{closed(-28)}{closed(28)}</>}
        {mood === "smile" && <>{closed(-28)}{closed(28)}</>}
        {mood === "grumpy" && <>{closed(-28)}{halfLid(28)}</>}
        {mood === "shock" && <>{open(-28, 12)}{open(28, 12)}</>}
        {mood === "peek" && <>{closed(-28)}{open(28)}</>}
        <path d="M -3,14 q 5,6 10,0" stroke={SKIN_D} strokeWidth={4} fill="none" strokeLinecap="round" />
        <ellipse cx={-44} cy={24} rx={13} ry={7} fill="#ff8fa3" opacity={0.45} />
        <ellipse cx={44} cy={24} rx={13} ry={7} fill="#ff8fa3" opacity={0.45} />
        {mood === "sleep" && <ellipse cx={2} cy={40} rx={7} ry={5 + Math.sin(f * 0.08) * 2} fill={INK} />}
        {(mood === "smile" || mood === "peek") && <path d="M -16,36 Q 2,52 20,36" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
        {mood === "grumpy" && <path d="M -16,42 q 8,-6 16,0 q 8,6 16,0" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
        {mood === "shock" && <ellipse cx={2} cy={44} rx={14} ry={18} fill={INK} />}
      </g>
    </g>
  );
};

// Two arms waving out from under the duvet (drawn in front of it)
const Arms: React.FC<{ f: number; on: number }> = ({ f, on }) => {
  if (!on) return null;
  const arm = (sx: number, sy: number, base: number, ph: number) => {
    const a = ((base + 18 * Math.sin(f * 0.9 + ph)) * Math.PI) / 180;
    const ex = sx + Math.cos(a) * 62, ey = sy + Math.sin(a) * 62;
    const b = a + ((-25 + 25 * Math.sin(f * 0.9 + ph + 1.3)) * Math.PI) / 180;
    const hx = ex + Math.cos(b) * 58, hy = ey + Math.sin(b) * 58;
    return (
      <g key={ph}>
        <path d={`M ${sx},${sy} L ${ex},${ey}`} stroke="#ffd98a" strokeWidth={36} strokeLinecap="round" />
        <path d={`M ${ex},${ey} L ${hx},${hy}`} stroke={SKIN} strokeWidth={28} strokeLinecap="round" />
        <circle cx={hx} cy={hy} r={21} fill={SKIN} />
        <path d={`M ${hx},${hy} l ${Math.cos(b - 1.2) * 24},${Math.sin(b - 1.2) * 24}`} stroke={SKIN} strokeWidth={11} strokeLinecap="round" />
        {[-0.4, 0, 0.4].map((d, i) => <path key={i} d={`M ${hx + Math.cos(b + d) * 16},${hy + Math.sin(b + d) * 16} l ${Math.cos(b + d * 1.5) * 9},${Math.sin(b + d * 1.5) * 9}`} stroke={SKIN_D} strokeWidth={3} />)}
      </g>
    );
  };
  return <g>{arm(428, 1172, -78, 0)}{arm(506, 1180, -42, 2.2)}</g>;
};

// ───────────────────────── Brekko (the product, drawn in code) ─────────────────────────
const Brekko: React.FC<{ f: number; t: Timeline; s: number; full: number }> = ({ f, t, s, full }) => {
  const B = t.B as Record<string, number>;
  const flash = f >= B.ding && f < B.ding + 24 ? 0.5 + 0.5 * Math.sin((f - B.ding) * 0.9) : 0;
  return (
    <g transform={`translate(820 ${FLOOR_Y}) scale(${s}) translate(-820 ${-FLOOR_Y})`}>
      <ellipse cx={800} cy={FLOOR_Y + 4} rx={150} ry={16} fill="#2a1a10" opacity={0.2} />
      {/* bowl + kibble */}
      <ellipse cx={BOWL[0]} cy={BOWL[1] - 6} rx={64} ry={22} fill={TEAL_D} />
      <path d={`M ${BOWL[0] - 64},${BOWL[1] - 8} Q ${BOWL[0]},${BOWL[1] + 34} ${BOWL[0] + 64},${BOWL[1] - 8} Z`} fill={TEAL} />
      {full > 0 && Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={BOWL[0] - 40 + (i % 7) * 13 + (i > 6 ? 6 : 0)} cy={BOWL[1] - 12 - (i > 6 ? 8 : 0) * full} r={6} fill="#a8642f" opacity={clamp01(full * 1.5 - i / 14)} />
      ))}
      {/* chute */}
      <path d="M 742,1366 L 712,1412 L 736,1420 L 760,1380 Z" fill="#e9e1d2" />
      {/* body */}
      <rect x={742} y={1222} width={160} height={226} rx={34} fill="#fffaf0" stroke="#e3d8c6" strokeWidth={4} />
      <rect x={742} y={1398} width={160} height={50} rx={20} fill={TEAL} />
      {/* hopper */}
      <path d="M 754,1226 C 754,1150 890,1150 890,1226 Z" fill="#d8f1ef" stroke="#bfe3df" strokeWidth={4} />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={772 + (i % 8) * 14} cy={1210 - Math.floor(i / 8) * 12} r={5.5} fill="#a8642f" />)}
      {/* screen */}
      <rect x={772} y={1250} width={100} height={52} rx={12} fill={TEAL_D} />
      <text x={822} y={1288} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={32} fill={flash > 0 ? "#ffffff" : "#5ff0df"}>5:00</text>
      <text x={822} y={1362} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={36} fill={TEAL}>brekko</text>
      <Glow x={822} y={1276} r={90} warm={false} opacity={0.5 + flash * 0.6} />
    </g>
  );
};

const KIBBLE = Array.from({ length: 18 }, (_, i) => ({ d: i * 1.4, sx: rnd(`kx${i}`) * 10, sy: rnd(`ky${i}`) * 8 }));

// ───────────────────────── Room ─────────────────────────
const Room: React.FC<{ f: number; t: Timeline; sun: number }> = ({ f, t, sun }) => {
  const B = t.B as Record<string, number>;
  const v = t.variant;
  // clock: 4:59 → 5:00 in hook C; 7:30 in the morning
  let min = 0, hour = 150;
  if (v === "C" && f < B.five) { min = 354; hour = 149.5; }
  if (v === "C" && f >= B.five) { const p = eback(ramp(f, B.five, B.five + 6)); min = lerp(354, 360, p); }
  const morning = eio(ramp(f, B.sunrise, B.sunrise + 30));
  min += morning * 540; hour += morning * 75;
  // calendar
  const days: [number | null, string][] = [[null, "SUN"], [B.mon, "MON"], [B.tue, "TUE"], [B.wed, "WED"], [t.L.then.s, "THU"]];
  let di = 0;
  days.forEach(([at], i) => { if (at !== null && f >= at) di = i; });
  const flipAt = days[di][0];
  const flip = flipAt === null ? 1 : eback(ramp(f, flipAt, flipAt + 8));
  const prev = di > 0 ? days[di - 1][1] : null;
  const fly = flipAt === null ? 1 : ramp(f, flipAt, flipAt + 12);

  return (
    <g>
      <defs>
        <linearGradient id="wallNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2d3166" /><stop offset="1" stopColor="#4c4a86" /></linearGradient>
        <linearGradient id="wallDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd6a3" /><stop offset="1" stopColor="#ffeccc" /></linearGradient>
        <linearGradient id="skyNightB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0e1640" /><stop offset="1" stopColor="#2f3d7a" /></linearGradient>
        <linearGradient id="skyDayB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0ff" /><stop offset="1" stopColor="#ffe6b0" /></linearGradient>
      </defs>
      <rect x={-600} y={-600} width={2280} height={2000} fill="url(#wallNight)" />
      <rect x={-600} y={-600} width={2280} height={2000} fill="url(#wallDay)" opacity={sun} />
      {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={-500 + (i % 12) * 190 + (Math.floor(i / 12) % 2) * 95} cy={-400 + Math.floor(i / 12) * 300} r={7} fill="#ffffff" opacity={0.06 + 0.06 * sun} />)}
      {/* window */}
      <rect x={590} y={250} width={380} height={400} rx={16} fill="#e8d6bd" />
      <rect x={612} y={272} width={336} height={356} rx={8} fill="url(#skyNightB)" />
      <rect x={612} y={272} width={336} height={356} rx={8} fill="url(#skyDayB)" opacity={sun} />
      <circle cx={880} cy={340 + sun * 220} r={34} fill="#fff3c8" opacity={1 - sun} />
      <circle cx={700} cy={560 - sun * 230} r={46} fill="#ffd75e" opacity={sun} />
      <Glow x={700} y={560 - sun * 230} r={180} opacity={sun * 0.9} />
      <rect x={774} y={272} width={12} height={356} fill="#e8d6bd" />
      <rect x={612} y={444} width={336} height={12} fill="#e8d6bd" />
      <path d="M 570,230 C 600,400 560,560 610,690 L 540,690 C 520,500 540,360 540,230 Z" fill="#d9798a" />
      <path d="M 990,230 C 960,400 1000,560 950,690 L 1020,690 C 1040,500 1020,360 1020,230 Z" fill="#d9798a" />
      {/* clock */}
      <g transform="translate(250 440)">
        <circle r={104} fill="#c0603f" />
        <circle r={88} fill="#fff7e8" />
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-74} x2={0} y2={-64} stroke={INK} strokeWidth={5} strokeLinecap="round" transform={`rotate(${i * 30})`} />)}
        <line x1={0} y1={0} x2={0} y2={-44} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${hour})`} />
        <line x1={0} y1={0} x2={0} y2={-66} stroke={INK} strokeWidth={6} strokeLinecap="round" transform={`rotate(${min})`} />
        <circle r={8} fill="#c0603f" />
        <path d="M -60,-104 L -40,-130 M 60,-104 L 40,-130" stroke="#c0603f" strokeWidth={12} strokeLinecap="round" />
      </g>
      {/* tear-off calendar above the bed (hidden during the hook: the title lives there) */}
      <g transform="translate(205 850)" opacity={f < t.hookEnd ? 0 : 1}>
        <rect x={-80} y={-92} width={160} height={176} rx={12} fill="#fffdf7" />
        <rect x={-80} y={-92} width={160} height={42} rx={12} fill="#e2574c" />
        <circle cx={-40} cy={-92} r={7} fill="#555" /><circle cx={40} cy={-92} r={7} fill="#555" />
        <g transform={`translate(0 18) scale(${flip})`}>
          <text y={22} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={62} fill={INK}>{days[di][1]}</text>
        </g>
        {prev && fly < 1 && (
          <g transform={`translate(${-fly * 160} ${-fly * 120}) rotate(${-fly * 50})`} opacity={1 - fly}>
            <rect x={-80} y={-50} width={160} height={134} rx={10} fill="#fffdf7" stroke="#ddd" strokeWidth={3} />
            <text y={40} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={62} fill={INK}>{prev}</text>
          </g>
        )}
      </g>
      {/* floor */}
      <rect x={-600} y={1340} width={2280} height={900} fill="#8c5d43" />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-600} y1={1400 + i * 90} x2={1700} y2={1400 + i * 90} stroke="#7a4f38" strokeWidth={4} />)}
      <ellipse cx={720} cy={1500} rx={330} ry={62} fill="#e07a6a" opacity={0.9} />
      {/* nightstand */}
      <rect x={18} y={1080} width={184} height={262} rx={10} fill="#b5784f" />
      <rect x={18} y={1074} width={184} height={18} rx={6} fill="#c98c60" />
      <rect x={40} y={1160} width={140} height={70} rx={8} fill="#a96d46" />
      <circle cx={110} cy={1195} r={7} fill="#f0c48c" />
      {/* bed */}
      <rect x={176} y={918} width={58} height={424} rx={26} fill="#a86a45" />
      <rect x={210} y={1180} width={790} height={112} rx={20} fill="#f3efe7" />
      <rect x={206} y={1288} width={800} height={52} rx={10} fill="#8f5a3a" />
      <ellipse cx={330} cy={1162} rx={146} ry={54} fill="#fbf7f0" />
    </g>
  );
};

const Duvet: React.FC<{ f: number }> = ({ f }) => {
  const b = Math.sin(f * 0.08) * 4;
  return (
    <g>
      <path d={`M 392,1150 C 420,${1090 - b} 520,${1080 - b} 600,${1100 - b} C 700,${1070 - b} 860,${1080 - b} 1000,1120 L 1004,1296 L 392,1296 Z`} fill="#7fb6e6" />
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={430 + (i % 7) * 84 + (Math.floor(i / 7) ? 40 : 0)} cy={1160 + Math.floor(i / 7) * 70} r={9} fill="#b9dbf7" />)}
      <path d={`M 392,1150 C 420,${1090 - b} 520,${1080 - b} 600,${1100 - b}`} stroke="#5f9ad0" strokeWidth={6} fill="none" />
    </g>
  );
};

const Cup: React.FC<{ f: number; t: Timeline }> = ({ f, t }) => {
  const B = t.B as Record<string, number>;
  if (t.variant === "B" && f < B.mon) return null; // hook B uses the alarm clock instead
  let x = 150, y = 1074, r = 0;
  if (f >= B.push) x = lerp(150, 194, eio(ramp(f, B.push, B.fall)));
  if (f >= B.fall && f < B.crash) {
    const u = ramp(f, B.fall, B.crash);
    x = lerp(194, 222, u); y = lerp(1074, FLOOR_Y - 30, u * u); r = u * 160;
  }
  if (f >= B.crash) {
    const u = ramp(f, B.crash, B.crash + 16);
    return (
      <g>
        {[[-1, -1], [1, -1.4], [-1.4, -0.4], [1.3, -0.2], [0.2, -1.8]].map(([dx, dy], i) => (
          <path key={i} d="M 0,-10 L 12,6 L -10,8 Z" fill={i % 2 ? "#e86a5c" : "#f4f1ea"} transform={`translate(${222 + dx * 70 * eout(u)} ${FLOOR_Y - 12 + dy * 60 * Math.sin(Math.PI * u) + u * 10}) rotate(${u * 300 * dx})`} />
        ))}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-22} y={-52} width={44} height={52} rx={8} fill="#e86a5c" />
      <path d="M 22,-40 q 18,4 0,24" stroke="#e86a5c" strokeWidth={8} fill="none" />
      <ellipse cx={0} cy={-52} rx={22} ry={6} fill="#7a3d2a" />
    </g>
  );
};

const Heart: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0,8 C -16,-6 -12,-20 0,-11 C 12,-20 16,-6 0,8 Z" fill="#ff6b8b" stroke="#111" strokeWidth={2.5} opacity={o} />
);
const hearts = (f: number, at: number, x: number, y: number) =>
  f >= at && f < at + 60
    ? [0, 1, 2].map((i) => {
        const u = ramp(f, at + i * 7, at + 45 + i * 7);
        return <Heart key={`${at}-${i}`} x={x + (i - 1) * 40 + Math.sin(f * 0.12 + i) * 8} y={y - u * 110} s={eback(ramp(f, at + i * 7, at + i * 7 + 8)) * 1.8} o={1 - ramp(u, 0.65, 1)} />;
      })
    : null;

// Hook B: a twin-bell alarm clock that Miso pushes off the nightstand, staring at us
const AlarmClock: React.FC<{ f: number; t: Timeline }> = ({ f, t }) => {
  const B = t.B as Record<string, number>;
  if (t.variant !== "B" || f >= B.mon) return null;
  if (f >= B.crashB) {
    const u = ramp(f, B.crashB, B.crashB + 18);
    return (
      <g>
        {[[-1.2, -1.3, "#e2574c"], [1.1, -1.6, "#f2c14e"], [-0.6, -2, "#f2c14e"], [1.4, -0.5, "#fff7e8"], [0.2, -1.1, "#e2574c"]].map(([dx, dy, c], i) => (
          <circle key={i} r={i === 3 ? 18 : 12} fill={c as string} stroke="#111" strokeWidth={3} transform={`translate(${236 + (dx as number) * 90 * eout(u)} ${FLOOR_Y - 14 + (dy as number) * 80 * Math.sin(Math.PI * u) + u * 8})`} />
        ))}
        <path d="M 0,0 l 10,-8 l -10,-8 l 10,-8 l -10,-8 l 10,-8" stroke="#888" strokeWidth={4} fill="none" transform={`translate(${236 + 40 * eout(u)} ${FLOOR_Y - 20 - 90 * Math.sin(Math.PI * u)}) rotate(${u * 400})`} />
      </g>
    );
  }
  let x = 178, y = 1074, r = 6 * Math.sin(f * 0.45); // teetering on the edge
  if (f >= B.nudge1) x = lerp(178, 190, eio(ramp(f, B.nudge1, B.nudge1 + 6)));
  if (f >= B.nudge2) x = lerp(190, 200, eio(ramp(f, B.nudge2, B.nudge2 + 6)));
  if (f >= B.tip) {
    const u = ramp(f, B.tip, B.crashB);
    x = lerp(200, 240, u); y = lerp(1074, FLOOR_Y - 10, u * u); r = u * 220;
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(1.25)`}>
      <path d="M -24,0 l -8,10 M 24,0 l 8,10" stroke="#7a2e22" strokeWidth={7} strokeLinecap="round" />
      <circle cx={-22} cy={-80} r={15} fill="#f2c14e" stroke="#b8862a" strokeWidth={3} />
      <circle cx={22} cy={-80} r={15} fill="#f2c14e" stroke="#b8862a" strokeWidth={3} />
      <circle cx={0} cy={-40} r={40} fill="#e2574c" />
      <circle cx={0} cy={-40} r={30} fill="#fff7e8" />
      <line x1={0} y1={-40} x2={0} y2={-62} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={0} y1={-40} x2={-12} y2={-40} stroke={INK} strokeWidth={6} strokeLinecap="round" transform="rotate(30 0 -40)" />
    </g>
  );
};

// Hook C: a big countdown clock (screen space) ticking to 5:00:00
const Countdown: React.FC<{ f: number; t: Timeline; width: number }> = ({ f, t, width }) => {
  const B = t.B as Record<string, number>;
  if (t.variant !== "C" || f >= B.mon) return null;
  const sec = f < B.sec58 ? "4:59:57" : f < B.sec59 ? "4:59:58" : f < B.five ? "4:59:59" : "5:00:00";
  const tickAt = f < B.sec58 ? 0 : f < B.sec59 ? B.sec58 : f < B.five ? B.sec59 : B.five;
  const kick = 1 + 0.08 * (1 - ramp(f, tickAt, tickAt + 6));
  const ring = f >= B.five ? Math.sin((f - B.five) * 1.9) * 7 * (1 - ramp(f, B.five + 20, B.five + 30)) : 0;
  const hot = f >= B.five;
  const out = 1 - ramp(f, B.landC + 14, B.landC + 22);
  if (out <= 0) return null;
  return (
    <g transform={`translate(${width / 2} 600) rotate(${ring}) scale(${kick})`} opacity={out}>
      <rect x={-330} y={-115} width={660} height={230} rx={44} fill="#141414" stroke="#111" strokeWidth={8} />
      <rect x={-306} y={-92} width={612} height={184} rx={28} fill={hot ? "#3a0d0d" : "#1f0a0a"} />
      <text x={0} y={52} textAnchor="middle" fontFamily={adFont} fontWeight={700} fontSize={150} fill={hot && Math.floor((f - B.five) / 4) % 2 === 0 ? "#ffffff" : "#ff4b4b"} style={{ fontVariantNumeric: "tabular-nums" }}>{sec}</text>
      {hot && <Glow x={0} y={0} r={420} warm opacity={0.5 * (1 - ramp(f, B.five, B.five + 24))} />}
    </g>
  );
};

const BrekkoLogo: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size * 3.6} height={size * 1.3} viewBox="0 0 360 130">
    <path d="M 18,62 Q 60,120 102,62 Z" fill="#ffffff" />
    <path d="M 14,62 L 106,62" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
    {[36, 52, 68, 84].map((x, i) => <circle key={i} cx={x} cy={52 - (i % 2) * 8} r={8} fill={BRAND.accent} />)}
    <text x={124} y={84} fontFamily={adFont} fontWeight={700} fontSize={78} fill="#ffffff">brekko</text>
  </svg>
);

// ───────────────────────── The ad ─────────────────────────
export const Ad: React.FC<{ variant: string }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const t = timeline(variant);
  const B = t.B as Record<string, number>;
  const { width, height } = STORY;
  const cam = camera(frame, camKeys(t));
  // Hook A freezes the picture ("record scratch") until the story rewinds to Monday.
  const frozen = variant === "A" && frame >= B.freeze && frame < B.mon;
  const f = frozen ? B.freeze : frame;
  const addShake = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];
  const shk = [B.crash, B.crashB, B.landC].filter((x) => x !== null && x !== undefined).reduce((acc, at) => addShake(acc, shake(frame, at, 14, 18)), [0, 0] as [number, number]);
  const sun = eio(ramp(f, B.sunrise, B.sunrise + 30));
  const inHook = frame < t.hookEnd;
  const miso = misoState(f, t);
  const priya = priyaState(f, t);
  const brekkoOn = f >= B.reveal;
  const brekkoScale = eback(ramp(f, B.reveal, B.reveal + 12));
  const full = f >= B.pour ? ramp(f, B.pour + 10, B.pour + 34) * (1 - 0.4 * ramp(f, B.nom, B.hop)) : 0;
  const hookLight: Record<string, [number, number, number]> = { A: [350, 1020, 420], B: [140, 960, 360], C: [480, 1060, 460] };
  const sleeping = priya.mood === "sleep" || priya.mood === "smile";
  const zoomLines = f >= B.zoom && f < B.land;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1b1f45" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <StoryDefs />
        <defs>
          <filter id="frozen"><feColorMatrix type="saturate" values="0.3" /></filter>
        </defs>
        <g transform={frameTransform(cam, width, height, shk)} filter={frozen ? "url(#frozen)" : undefined}>
          <Room f={f} t={t} sun={sun} />
          {/* a warm pool of light on the hook's subject: the first frame must pop, not sit in the dark */}
          {inHook && <Glow x={hookLight[variant][0]} y={hookLight[variant][1]} r={hookLight[variant][2]} opacity={0.55} />}
          <Cup f={f} t={t} />
          <AlarmClock f={f} t={t} />
          <Priya f={f} {...priya} />
          <Duvet f={f} />
          <Arms f={f} on={priya.flail} />
          {brekkoOn && <Brekko f={f} t={t} s={brekkoScale} full={full} />}
          {f >= B.pour && f < B.pour + 40 && KIBBLE.map((k, i) => {
            const u = ramp(f, B.pour + k.d, B.pour + k.d + 10);
            if (u <= 0 || u >= 1) return null;
            return <circle key={i} cx={lerp(722, BOWL[0] - 20 + k.sx * 4, u)} cy={lerp(1410, BOWL[1] - 16, u) - Math.sin(Math.PI * u) * (20 + k.sy)} r={6} fill="#a8642f" />;
          })}
          {zoomLines && <SpeedLines f={f} x={miso.x} y={miso.y - 60} dir={1} len={180} />}
          <g transform={`translate(${miso.x} ${miso.y}) scale(1.3)`}>
            <Cat f={f} s={miso} />
          </g>
          {/* night tint (lifted by the sunrise) */}
          <rect x={-600} y={-600} width={2280} height={3200} fill="#141a45" opacity={(inHook ? 0.12 : 0.3) * (1 - sun)} />
          {brekkoOn && <Glow x={822} y={1276} r={130} warm={false} opacity={(1 - sun) * 0.6} />}
          {/* comic marks */}
          {sleeping && f < (B.mon ?? 0) && <Zzz f={f} x={HEAD[0] - (t.variant === "A" ? -70 : 40)} y={HEAD[1] - 90} s={1.2} />}
          {sleeping && f >= B.then && f < B.plop && <Zzz f={f} x={HEAD[0] + 70} y={HEAD[1] - 90} s={1.1} />}
          {f >= B.grumpy && f < B.tue && <SweatDrop x={HEAD[0] + 78} y={HEAD[1] - 70} s={1.2} o={eback(ramp(f, B.grumpy, B.grumpy + 8))} />}
          <Impact f={f} at={B.crash} x={222} y={FLOOR_Y - 30} r={90} />
          <Exclaim f={f} at={B.crash + 2} x={HEAD[0] + 90} y={HEAD[1] - 120} s={1.5} />
          {B.crashB !== null && <Impact f={f} at={B.crashB} x={236} y={FLOOR_Y - 30} r={110} />}
          {B.crashB !== null && <Exclaim f={f} at={B.crashB + 2} x={HEAD[0] + 90} y={HEAD[1] - 140} s={1.7} />}
          {B.landC !== null && <Impact f={f} at={B.landC} x={HEAD[0] + 120} y={HEAD[1] - 110} r={80} color="#ffffff" />}
          {(variant === "A" || (variant === "C" && f >= B.landC)) && f < B.mon && (
            <Bubble x={variant === "A" ? 212 : 500} y={variant === "A" ? 975 : 900} w={variant === "A" ? 150 : 164} h={variant === "A" ? 80 : 86} tx={variant === "A" ? 285 : 420} ty={variant === "A" ? 1065 : 1010} text="MMF!" size={44} s={variant === "A" ? 1 + 0.05 * Math.sin(f * 0.5) : eback(ramp(f, B.landC + 3, B.landC + 11))} />
          )}
          {f >= B.mmf && f < t.L.then.s && <Bubble x={500} y={900} w={164} h={86} tx={420} ty={1010} text="MMF!" size={44} s={eback(ramp(f, B.mmf, B.mmf + 8))} />}
          {f >= B.mmf && f < t.L.then.s && <SweatDrop x={HEAD[0] + 104} y={HEAD[1] - 10} s={1.1} />}
          <Exclaim f={f} at={B.perk} x={miso.x + 10} y={miso.y - 230} s={1.4} color="#ffd23f" />
          {f >= B.reveal && f < B.reveal + 40 && [0, 1, 2, 3, 4].map((i) => {
            const u = ramp(f, B.reveal + i * 3, B.reveal + 24 + i * 3);
            const a = (i / 5) * Math.PI * 2;
            return <path key={i} d="M 0,-16 Q 3,-3 16,0 Q 3,3 0,16 Q -3,3 -16,0 Q -3,-3 0,-16 Z" fill="#fff6c8" stroke="#111" strokeWidth={2} transform={`translate(${822 + Math.cos(a) * 150 * eout(u)} ${1300 + Math.sin(a) * 150 * eout(u)}) scale(${1.4 * Math.sin(Math.PI * u)})`} />;
          })}
          {hearts(f, B.nom, miso.x + 30, miso.y - 170)}
          {hearts(f, B.plop + 6, (HEAD[0] + miso.x) / 2, HEAD[1] - 140)}
        </g>
        <Countdown f={f} t={t} width={width} />
        {frozen && <rect width={width} height={height} fill="#ffffff" opacity={0.5 * (1 - ramp(frame, B.freeze, B.freeze + 5))} />}
        {frozen && <rect width={width} height={height} fill="none" stroke="#000" strokeWidth={60} opacity={0.35} />}
      </svg>
      <HookTitle f={frame} text={HOOK_TITLES[variant] ?? ""} from={0} to={t.hookEnd + 6} width={width} height={height} accent={BRAND.accent} />
      <AdCaptions f={frame} words={t.words.filter((w) => w.s < B.end)} width={width} height={height} per={3} accent={BRAND.accent} />
      <EndCard f={frame} from={B.end} width={width} height={height} brand={BRAND} logo={<BrekkoLogo size={110} />} />
      {STORY.audio && <Audio src={staticFile(`audio/mix_${variant}.wav`)} />}
    </AbsoluteFill>
  );
};
