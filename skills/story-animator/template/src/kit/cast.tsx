import React from "react";
import { Cel, ContactShadow, Tilt, capsule, ell, ribbon, rrect, useLight } from "./cinema";
import { Face, Mood } from "./parts";
import { Foot, chain, squash as squashOf } from "./acting";
import type { Box } from "./camera";
import { lerp, mix } from "./helpers";

// THE CAST. Three characters that are already designed, shaded and rigged, so a film starts from acting
// and not from 90 lines of ellipses: Person (adult or child), Cat, and Blob (a mascot body for a product
// or an idea). Recolour them with `style`, pose them with `pose` (plain numbers: feed it from pose() in
// kit/acting.tsx), and ask personBox / catBox / blobBox where the face, the hands and the body are, to
// frame shots and to check that nothing covers a face. Draw your own character the same way: shapes
// with <Cel>, a <Face>, one component with these props.
//
// Shared props
//   x, y      where the FEET are, in world pixels          scale   1 = the natural size given below
//   facing    -1 left .. 0 to camera .. 1 right ("left" / "right" / "front"). Animate the number through 0
//             for a real turn: the head and body pass through a 3/4 and a front view. Never mirror.
//   look      where the eyes AND the head go: a direction [-1..1, -1..1] or a world point { x, y }
//   mood      smile, happy, o, sad, worried, angry, sleepy, smug, none
//   mouth     0..1 jaw: pass t.talk(f, who)                 blink   frames where a thought ends (idle blinks are automatic)
//   feet      { l, r } from walk(): planted feet            seed    a number per character (blinks, small asymmetries)
export type Look = [number, number] | { x: number; y: number };
export type Facing = number | "left" | "right" | "front";
type Common = { f: number; x?: number; y?: number; scale?: number; facing?: Facing; look?: Look; mood?: Mood; mouth?: number; blink?: number[]; seed?: number; feet?: { l: Foot; r: Foot } };
const turnOf = (v?: Facing) => (v === "left" ? -1 : v === "right" ? 1 : v === "front" ? 0 : Math.max(-1, Math.min(1, v ?? 0.6)));
const lookOf = (look: Look | undefined, hx: number, hy: number): [number, number] => {
  if (!look) return [0, 0];
  if (Array.isArray(look)) return look;
  const dx = look.x - hx, dy = look.y - hy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
  return [(dx / d) * k, (dy / d) * k];
};
const box = (X: number, Y: number, S: number, x0: number, y0: number, x1: number, y1: number): Box => ({ x: X + x0 * S, y: Y + y0 * S, w: (x1 - x0) * S, h: (y1 - y0) * S });
const pt = (X: number, Y: number, S: number, p: [number, number]): [number, number] => [X + p[0] * S, Y + p[1] * S];
// An arm from the shoulder: `a` degrees from hanging straight down (90 = straight out to its side of the
// screen, 180 = straight up), `b` degrees of elbow bend on top of that.
const arm = (sx: number, sy: number, side: number, a: number, b: number, up: number, fore: number) => {
  const r1 = (a * Math.PI) / 180, r2 = ((a + b) * Math.PI) / 180;
  const ex = sx + side * Math.sin(r1) * up, ey = sy + Math.cos(r1) * up;
  return { elbow: [ex, ey] as [number, number], hand: [ex + side * Math.sin(r2) * fore, ey + Math.cos(r2) * fore] as [number, number], angle: -side * (a + b) };
};
// A knee between a hip and a foot (two bones), bending toward `dir`.
const knee = (hx: number, hy: number, fx: number, fy: number, l1: number, l2: number, dir: number): [number, number] => {
  const dx = fx - hx, dy = fy - hy, d = Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 1), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  return [hx + ux * a + uy * h * dir, hy + uy * a - ux * h * dir];
};

// ───────────────────────── Cat ─────────────────────────
// About 190 px tall sitting, 150 standing, at scale 1.
export type CatPose = {
  sit?: number; // 0 on four legs .. 1 sitting
  crouch?: number; // 0..1 low to the ground (before a pounce)
  lift?: number; // px off the ground (a jump: take it from arc().lift)
  squash?: number; // + squashed, - stretched (volume is kept)
  lean?: number; // degrees, the whole body about the feet
  headTilt?: number; // degrees
  headY?: number; // px, + lowers the head (eating, sulking)
  earFlat?: number; // 0 up .. 1 flat (fear, anger)
  tailUp?: number; // -1 low .. 1 straight up (happy)
  paw?: number; // 0..1 the near front paw raised to bat at something (sitting)
};
export type CatStyle = { fur: string; dark: string; cream: string; pink: string; eye: string; ink: string; stripes: boolean };
const CAT: CatStyle = { fur: "#f39a45", dark: "#d97a2c", cream: "#ffe9cc", pink: "#ff9aa8", eye: "#6fb544", ink: "#3a2418", stripes: true };
type CatProps = Common & { pose?: CatPose; style?: Partial<CatStyle> };
const catRig = (p: CatProps) => {
  const P = p.pose ?? {}, a = turnOf(p.facing), side = Math.abs(a), dir = a >= 0 ? 1 : -1, k = P.sit ?? 1, cr = P.crouch ?? 0;
  const S = p.scale ?? 1, X = p.x ?? 0, Y = (p.y ?? 0) - (P.lift ?? 0);
  const body = { cx: a * lerp(-2, -12, k), cy: lerp(-56, -62, k) + cr * 14, rx: lerp(lerp(46, 68, side), lerp(46, 50, side), k), ry: lerp(37, 56, k) - cr * 7 };
  const head = { x: a * lerp(62, 14, k), y: lerp(-104, -138, k) + cr * 30 + (P.headY ?? 0), rx: 57, ry: 48 };
  const lk = lookOf(p.look, X + head.x * S, Y + head.y * S), turn = Math.max(-1, Math.min(1, a * 0.9 + lk[0] * 0.22));
  return { P, a, side, dir, k, cr, S, X, Y, body, head, lk, turn };
};
// Where the cat's parts are in the world, for framing and layout checks.
export const catBox = (p: Omit<CatProps, "f">) => {
  const r = catRig({ ...p, f: 0 }), { X, Y, S, head } = r;
  return {
    face: box(X, Y, S, head.x - 50, head.y - 40, head.x + 50, head.y + 44),
    head: box(X, Y, S, head.x - 62, head.y - 86, head.x + 62, head.y + 50),
    body: box(X, Y, S, -100, head.y - 86, 100, 4),
    paw: pt(X, Y, S, [r.a * 30 + r.dir * (10 + 66 * (r.P.paw ?? 0)), -8 - 112 * (r.P.paw ?? 0)]),
    mouth: pt(X, Y, S, [head.x + 50 * Math.sin(r.turn * 0.5), head.y + 26]),
  };
};
export const Cat: React.FC<CatProps> = (p) => {
  const { f, mood = "smile", mouth = 0, seed = 7, feet } = p, c = { ...CAT, ...p.style }, r = catRig(p), { P, a, side, dir, k, cr, S, X, Y, body: B, head: H, lk, turn } = r;
  const psi = turn * 0.5, sq = squashOf(P.squash ?? 0), breathe = 1 + 0.02 * Math.sin(f * 0.11 + seed), flat = P.earFlat ?? 0;
  // tail: the root is driven, every segment after it follows 2 frames later
  const tb: [number, number] = [side > 0.25 ? -dir * lerp(58, 40, k) * side : 34, lerp(-58, -20, k) + cr * 10], td = side > 0.25 ? -dir : 1, up = P.tailUp ?? 0;
  const sway = chain(f, 9, 2, (g) => 9 * Math.sin(g * 0.085 + seed) + 5 * Math.sin(g * 0.19 + seed * 2));
  const tail = sway.map((w, i): [number, number] => {
    const u = i / 8, v = 1 - u, bx = 3 * v * v * u * 46 + 3 * v * u * u * (66 - 18 * up) + u * u * u * (40 - 34 * up), by = 3 * v * v * u * -4 + 3 * v * u * u * (-58 - 34 * up) + u * u * u * (-102 - 44 * up);
    return [tb[0] + td * (bx + w * u * 1.4), tb[1] + by * (0.55 + 0.45 * Math.max(0, up + 1) / 1) + Math.abs(w) * u * 0.3];
  });
  // legs (standing): near and far pairs; with feet from walk() the diagonal pairs step together
  const hipY = -42 + cr * 12, spread = (1 - side) * 20;
  const leg = (hx: number, ft: Foot | undefined, near: boolean, key: string) => {
    const fx = hx + (ft ? ft.x * 0.55 : 0), fy = -7 - (ft ? ft.lift * 0.7 : 0);
    return (
      <g key={key}>
        <Cel d={capsule(hx, hipY, fx, fy, 22, 17)} fill={near ? c.fur : c.dark} offset={6} rim={near ? 2 : 0} />
        <Cel d={ell(fx + dir * 4 * side, fy + 1, 13, 8)} fill={near ? c.fur : c.dark} offset={4} rim={0} />
      </g>
    );
  };
  const paw = P.paw ?? 0, shx = B.cx + a * 16, pawTip = arm(shx + dir * (8 + spread * 0.5), -70, dir, 4 + paw * 126, paw * (1 - paw) * 150, 30 + 14 * paw, 28 + 14 * paw); // bent half way up, straight and a little stretched at full reach
  const ear = (s: number) => {
    // flat ears swing out and down instead of growing
    const an = s * 0.72 + psi, ex = H.x + H.rx * 0.84 * Math.sin(an), ey = H.y - H.ry * 0.62 + flat * 14, w = 19 * (0.5 + 0.5 * Math.max(0.2, Math.cos(an))), tx = ex + s * (6 + 22 * flat) + Math.sin(an) * 10, ty = ey - 40 + flat * 20;
    return (
      <g key={s}>
        <Cel d={`M ${ex - w},${ey + 10} Q ${lerp(ex - w, tx, 0.45) - 3},${lerp(ey + 10, ty, 0.62)} ${tx},${ty} Q ${lerp(ex + w, tx, 0.45) + 3},${lerp(ey + 10, ty, 0.62)} ${ex + w},${ey + 10} Z`} fill={c.fur} offset={5} rim={2}>
          <path d={`M ${ex - w * 0.5},${ey + 9} L ${lerp(ex, tx, 0.72)},${lerp(ey + 9, ty, 0.72)} L ${ex + w * 0.55},${ey + 9} Z`} fill={c.pink} />
        </Cel>
      </g>
    );
  };
  const mx = H.x + H.rx * 0.9 * Math.sin(psi) * 0.95, eyeY = H.y + 3, L = useLight();
  return (
    <g transform={`translate(${X} ${Y}) scale(${S})`}>
      <g transform={`translate(0 ${(P.lift ?? 0) + 2})`}><ContactShadow x={B.cx} y={0} rx={lerp(88, 70, k)} lift={P.lift ?? 0} /></g>
      <Tilt deg={P.lean ?? 0}>
        <g transform={sq.transform}>
          <Cel d={ribbon(tail, 19, 13)} fill={c.fur} offset={5} rim={2}>{c.stripes && [3, 5].map((i) => <path key={i} d={capsule(tail[i][0] - 9, tail[i][1], tail[i][0] + 9, tail[i][1] + 3, 7)} fill={c.dark} />)}</Cel>
          {k < 0.5 && [leg(a * 28 - spread * 0.6, feet?.r, false, "ff"), leg(a * -30, feet?.l, false, "fh")]}
          {k >= 0.5 && [-1, 1].map((s) => (side < 0.9 || s === -dir) && <Cel key={s} d={ell(-a * 26 + s * (1 - side) * 38, -27, 37, 28)} fill={c.dark} offset={8} rim={0} />)}
          <g transform={`translate(${B.cx} ${B.cy + B.ry}) scale(1 ${breathe}) translate(${-B.cx} ${-(B.cy + B.ry)})`}>
            <Cel d={ell(B.cx, B.cy, B.rx, B.ry)} fill={c.fur} offset={16}>
              <ellipse cx={B.cx + a * lerp(14, 18, k)} cy={B.cy + lerp(16, 10, k)} rx={lerp(38, 27, k) * (0.75 + 0.25 * side)} ry={lerp(17, 38, k)} fill={c.cream} />
              {c.stripes && [0, 1, 2].map((i) => <path key={i} d={capsule(B.cx - a * (6 + i * 17) - (1 - side) * (i - 1) * 16, B.cy - B.ry - 4, B.cx - a * (2 + i * 17) - (1 - side) * (i - 1) * 16, B.cy - B.ry + 17, 8)} fill={c.dark} />)}
            </Cel>
          </g>
          {k < 0.5 && [leg(a * 44 + spread * 0.6, feet?.l, true, "nf"), leg(a * -44, feet?.r, true, "nh")]}
          {k >= 0.5 && (
            <>
              {[-1, 1].map((s) => (side < 0.9 || s === -dir) && <Cel key={s} d={ell(-a * 8 + s * (1 - side) * 44 + a * 4, -6, 19, 9)} fill={c.fur} offset={4} rim={0} />)}
              <Cel d={capsule(shx - dir * (8 + spread * 0.5), -68, shx - dir * (6 + spread * 0.5) + a * 4, -9, 21, 18)} fill={c.dark} offset={6} rim={0} />
              {paw > 0.02 ? (
                <>
                  <Cel d={capsule(shx + dir * (8 + spread * 0.5), -68, pawTip.elbow[0], pawTip.elbow[1], 22, 20)} fill={c.fur} offset={6} rim={2} />
                  <Cel d={capsule(pawTip.elbow[0], pawTip.elbow[1], pawTip.hand[0], pawTip.hand[1], 20, 18)} fill={c.fur} offset={6} rim={2} />
                  <Cel d={ell(pawTip.hand[0] + dir * 3, pawTip.hand[1] - 2, 14, 12)} fill={c.fur} offset={4} rim={2} />
                </>
              ) : <Cel d={capsule(shx + dir * (8 + spread * 0.5), -68, shx + dir * (10 + spread * 0.5) + a * 4, -9, 22, 19)} fill={c.fur} offset={6} rim={2} />}
              {paw <= 0.02 && [-1, 1].map((s) => <Cel key={s} d={ell(shx + s * dir * (9 + spread * 0.5) + a * 7, -6, 14, 8)} fill={s === 1 ? c.fur : c.dark} offset={4} rim={0} />)}
            </>
          )}
          <Tilt deg={(P.headTilt ?? 0) + lk[0] * 4} x={H.x} y={H.y + H.ry * 0.7}>
            <g transform={`translate(0 ${lk[1] * 5})`}>
              {ear(-1)}{ear(1)}
              <Cel d={ell(H.x, H.y, H.rx, H.ry)} fill={c.fur} offset={15}>
                {c.stripes && [-1, 0, 1].map((i) => <path key={i} d={capsule(H.x + H.rx * Math.sin(psi + i * 0.2) * 0.9, H.y - H.ry - 2, H.x + H.rx * Math.sin(psi + i * 0.17) * 0.8, H.y - H.ry + (i ? 15 : 19), 7)} fill={c.dark} />)}
                <ellipse cx={mx} cy={H.y + 24} rx={25 * lerp(1, Math.cos(psi), 0.5)} ry={16} fill={c.cream} />
              </Cel>
              {!L.silhouette && [-1, 1].map((s) => [-3, 7].map((dy, i) => Math.cos(psi + s * 0.9) > 0.1 && <line key={`${s}${i}`} x1={mx + s * 22} y1={H.y + 22 + dy * 0.6} x2={mx + s * (54 + (i ? 0 : 4)) * Math.max(0.35, Math.cos(psi + s * 0.5))} y2={H.y + 18 + dy * 1.6} stroke={mix(c.ink, c.cream, 0.25)} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />))}
              <g transform={`translate(${H.x} ${eyeY})`}>
                <Face f={f} seed={seed} size={9.5} gap={48} head={H.rx} turn={turn} look={lk} mood={mood} mouth={mouth} blinkAt={p.blink} ink={c.ink} iris={c.eye} blush={false} brows={mood === "angry" || mood === "sad" || mood === "worried" || mood === "o"} mouthY={2.75} />
              </g>
              {!L.silhouette && <path d={`M ${mx - 6},${H.y + 13} Q ${mx},${H.y + 10} ${mx + 6},${H.y + 13} Q ${mx},${H.y + 22} ${mx - 6},${H.y + 13} Z`} fill={mix(c.pink, c.ink, 0.25)} />}
            </g>
          </Tilt>
        </g>
      </Tilt>
    </g>
  );
};

// ───────────────────────── Person ─────────────────────────
// An adult is about 430 px tall at scale 1, a child about 300.
export type PersonPose = {
  armL?: number; armR?: number; // degrees from hanging down, for the arm on the LEFT / RIGHT of the screen (90 out, 180 up)
  bendL?: number; bendR?: number; // elbow bend, degrees
  lean?: number; // degrees, the upper body about the hips
  headTilt?: number; // degrees
  headY?: number; // px, + lowers the head
  crouch?: number; // 0..1 knees bent
  lift?: number; // px off the ground
  squash?: number; // + squashed, - stretched
};
export type PersonStyle = { skin: string; hair: string; hairStyle: "short" | "bob" | "bun" | "long" | "none"; top: string; bottom: string; shoes: string; sleeves: "short" | "long"; ink: string; blush: string };
const PERSON: PersonStyle = { skin: "#c98a5e", hair: "#2b1b17", hairStyle: "bob", top: "#3f8f8a", bottom: "#3a3f6b", shoes: "#f4ede2", sleeves: "short", ink: "#2b1d18", blush: "#e8735a" };
const BUILD = {
  adult: { leg: 152, torso: 130, neck: 12, hr: 60, sh: 52, hip: 40, up: 66, fore: 62, aw: 25, lw: 36 },
  child: { leg: 84, torso: 86, neck: 6, hr: 58, sh: 39, hip: 32, up: 42, fore: 40, aw: 22, lw: 30 },
};
type PersonProps = Common & { age?: "adult" | "child"; pose?: PersonPose; style?: Partial<PersonStyle>; hold?: React.ReactNode; holdIn?: "l" | "r" };
const personRig = (p: PersonProps) => {
  const P = p.pose ?? {}, b = BUILD[p.age ?? "adult"], a = turnOf(p.facing), side = Math.abs(a), dir = a >= 0 ? 1 : -1, S = p.scale ?? 1, X = p.x ?? 0, Y = (p.y ?? 0) - (P.lift ?? 0);
  const w = 1 - 0.2 * side, hipY = -b.leg + (P.crouch ?? 0) * b.leg * 0.34, sy = hipY - b.torso, head = { x: a * 7, y: sy - b.neck - b.hr * 0.9 + (P.headY ?? 0), rx: b.hr * 0.98, ry: b.hr };
  const lk = lookOf(p.look, X + head.x * S, Y + head.y * S), turn = Math.max(-1, Math.min(1, a * 0.9 + lk[0] * 0.2));
  const arms = ([-1, 1] as const).map((s) => arm(s * (b.sh * w - 7) + a * 5, sy + 15, s, (s < 0 ? P.armL : P.armR) ?? 7, (s < 0 ? P.bendL : P.bendR) ?? 8, b.up, b.fore));
  return { P, b, a, side, dir, S, X, Y, w, hipY, sy, head, lk, turn, arms };
};
// Where the person's parts are in the world (ignores lean and head tilt).
export const personBox = (p: Omit<PersonProps, "f">) => {
  const r = personRig({ ...p, f: 0 }), { X, Y, S, head, b } = r;
  return {
    face: box(X, Y, S, head.x - head.rx, head.y - head.ry * 0.7, head.x + head.rx, head.y + head.ry),
    head: box(X, Y, S, head.x - head.rx - 14, head.y - head.ry - 22, head.x + head.rx + 14, head.y + head.ry + 4),
    body: box(X, Y, S, -b.sh - 44, head.y - head.ry - 22, b.sh + 44, 4),
    handL: pt(X, Y, S, r.arms[0].hand), handR: pt(X, Y, S, r.arms[1].hand),
  };
};
export const Person: React.FC<PersonProps> = (p) => {
  const { f, mood = "smile", mouth = 0, seed = 3, feet, hold, holdIn = "r" } = p, c = { ...PERSON, ...p.style }, r = personRig(p), { P, b, a, side, dir, S, X, Y, w, hipY, sy, head: H, lk, turn, arms } = r;
  const psi = turn * 0.5, sq = squashOf(P.squash ?? 0), br = Math.sin(f * 0.1 + seed) * 1.4, shw = b.sh * w, hpw = b.hip * w, hairD = mix(c.hair, "#000000", 0.25), dark = useLight().silhouette;
  const legs = ([-1, 1] as const).map((s) => {
    const ft = s < 0 ? feet?.l : feet?.r, hx = s * hpw * 0.56, fx = s * hpw * 0.62 + (ft?.x ?? 0) + a * 3, fy = -12 - (ft?.lift ?? 0), half = ((b.leg - 12) / 2) * (1.003 + (P.crouch ?? 0) * 0.02), kn = knee(hx, hipY, fx, fy, half, half, side > 0.2 ? dir : s * 0.4);
    return (
      <g key={s}>
        <Cel d={capsule(hx, hipY, kn[0], kn[1], b.lw, b.lw * 0.88)} fill={c.bottom} offset={8} rim={2} />
        <Cel d={capsule(kn[0], kn[1], fx, fy, b.lw * 0.88, b.lw * 0.72)} fill={c.bottom} offset={7} rim={2} />
        <Cel d={`M ${fx - 19 + a * 3},${fy + 13} Q ${fx - 22 + a * 3},${fy - 12} ${fx + a * 5},${fy - 13} Q ${fx + 26 + a * 14 + (side < 0.2 ? s * 5 : 0)},${fy - 10} ${fx + 28 + a * 16 + (side < 0.2 ? s * 5 : 0)},${fy + 13} Z`} fill={c.shoes} offset={5} rim={0} />
      </g>
    );
  });
  const drawArm = (i: 0 | 1) => {
    const s = i ? 1 : -1, A = arms[i], sx = s * (shw - 7) + a * 5, shY = sy + 15 + br * 0.5, long = c.sleeves === "long", mid: [number, number] = [lerp(sx, A.elbow[0], 0.62), lerp(shY, A.elbow[1], 0.62)];
    return (
      <g key={i}>
        <Cel d={capsule(A.elbow[0], A.elbow[1], A.hand[0], A.hand[1], b.aw * 0.86, b.aw * 0.74)} fill={long ? c.top : c.skin} offset={6} rim={2} />
        <Cel d={capsule(sx, shY, A.elbow[0], A.elbow[1], b.aw, b.aw * 0.88)} fill={long ? c.top : c.skin} offset={6} rim={2} />
        {!long && <Cel d={capsule(sx, shY, mid[0], mid[1], b.aw + 5, b.aw + 3)} fill={c.top} offset={7} rim={2} />}
        {hold && !dark && (holdIn === "r") === (i === 1) && <g transform={`translate(${A.hand[0]} ${A.hand[1]}) rotate(${A.angle})`}>{hold}</g>}
        <Cel d={ell(A.hand[0], A.hand[1], b.aw * 0.6)} fill={c.skin} offset={5} rim={2} />
      </g>
    );
  };
  const far = (i: 0 | 1) => (i ? 1 : -1) * a > 0.3;
  // hair: `part` is where the parting sits on the head; it travels with the turn
  const hx = H.x, hy = H.y, rx = H.rx, ry = H.ry, part = hx + rx * Math.sin(psi + 0.5) * 0.75, y0 = hy - ry * 0.02;
  const cap = `M ${hx - rx - 4},${y0 + ry * 0.2} C ${hx - rx - 8},${hy - ry * 1.42} ${hx + rx + 8},${hy - ry * 1.42} ${hx + rx + 4},${y0 + ry * 0.12} Q ${hx + rx * 0.86},${hy - ry * 0.52} ${part + rx * 0.12},${hy - ry * 0.7} Q ${part - rx * 0.5},${hy - ry * 0.62} ${hx - rx * 0.62},${hy - ry * 0.2} Q ${hx - rx * 0.86},${hy} ${hx - rx - 4},${y0 + ry * 0.2} Z`;
  const back = c.hairStyle === "long" ? `M ${hx - rx - 12},${hy - ry * 0.2} C ${hx - rx - 16},${hy - ry * 1.5} ${hx + rx + 16},${hy - ry * 1.5} ${hx + rx + 12},${hy - ry * 0.2} L ${hx + rx + 16 - a * 8},${hy + ry * 1.75} Q ${hx},${hy + ry * 2.05} ${hx - rx - 16 - a * 8},${hy + ry * 1.75} Z`
    : c.hairStyle === "bob" ? `M ${hx - rx - 12},${hy - ry * 0.2} C ${hx - rx - 16},${hy - ry * 1.5} ${hx + rx + 16},${hy - ry * 1.5} ${hx + rx + 12},${hy - ry * 0.2} Q ${hx + rx + 20},${hy + ry * 0.8} ${hx + rx * 0.7},${hy + ry * 1.02} L ${hx - rx * 0.7},${hy + ry * 1.02} Q ${hx - rx - 20},${hy + ry * 0.8} ${hx - rx - 12},${hy - ry * 0.2} Z`
    : c.hairStyle === "bun" ? ell(hx - a * rx * 0.5, hy - ry * 1.18, ry * 0.42) : null;
  const ears = c.hairStyle === "long" || c.hairStyle === "bob" ? null : ([-1, 1] as const).map((s) => <Cel key={s} d={ell(hx + rx * 1.02 * Math.sin(s * 1.45 + psi), hy + ry * 0.28, 12, 15)} fill={c.skin} offset={5} rim={0} />);
  return (
    <g transform={`translate(${X} ${Y}) scale(${S})`}>
      <g transform={`translate(0 ${(P.lift ?? 0) + 2})`}><ContactShadow x={0} y={0} rx={b.sh + 34} lift={P.lift ?? 0} /></g>
      <g transform={sq.transform}>
        {legs}
        <Tilt deg={P.lean ?? 0} y={hipY}>
          {back && c.hairStyle !== "none" && <Cel d={back} fill={hairD} offset={14} rim={0} />}
          {([0, 1] as const).filter(far).map(drawArm)}
          <Cel d={`M ${-shw + a * 5},${sy + 20 + br} Q ${-shw + a * 5},${sy + br} ${-shw + 20 + a * 5},${sy + br} L ${shw - 20 + a * 5},${sy + br} Q ${shw + a * 5},${sy + br} ${shw + a * 5},${sy + 20 + br} L ${hpw + 5},${hipY + 4} Q ${hpw + 4},${hipY + 24} 0,${hipY + 24} Q ${-hpw - 4},${hipY + 24} ${-hpw - 5},${hipY + 4} Z`} fill={c.top} offset={15} />
          <Cel d={capsule(a * 5, sy + 8 + br, H.x * 0.8, H.y + H.ry * 0.7, 28, 26)} fill={mix(c.skin, "#000000", 0.08)} offset={9} rim={0} />
          <Tilt deg={(P.headTilt ?? 0) + lk[0] * 3} x={H.x} y={H.y + H.ry * 0.8}>
            <g transform={`translate(0 ${lk[1] * 4 + br * 0.6})`}>
              {ears}
              <Cel d={`M ${hx - rx},${hy - ry * 0.1} C ${hx - rx},${hy - ry * 1.25} ${hx + rx},${hy - ry * 1.25} ${hx + rx},${hy - ry * 0.1} C ${hx + rx},${hy + ry * 0.72} ${hx + rx * 0.56},${hy + ry} ${hx},${hy + ry} C ${hx - rx * 0.56},${hy + ry} ${hx - rx},${hy + ry * 0.72} ${hx - rx},${hy - ry * 0.1} Z`} fill={c.skin} offset={16} />
              <g transform={`translate(${hx} ${hy + ry * 0.2})`}>
                <Face f={f} seed={seed} size={b.hr * 0.15} gap={b.hr * 0.8} head={rx} turn={turn} look={lk} mood={mood} mouth={mouth} blinkAt={p.blink} ink={c.ink} blush={c.blush} mouthY={2.5} />
                {!dark && <path d={`M ${rx * Math.sin(psi) * 1.0 - 1},${b.hr * 0.12} q ${4 * (psi >= 0 ? 1 : -1) + psi * 8},7 ${-2 * (psi >= 0 ? 1 : -1)},11`} stroke={mix(c.skin, c.ink, 0.45)} strokeWidth={3.2} fill="none" strokeLinecap="round" />}
              </g>
              {c.hairStyle !== "none" && <Cel d={cap} fill={c.hair} offset={12} rim={3} />}
            </g>
          </Tilt>
          {([0, 1] as const).filter((i) => !far(i)).map(drawArm)}
        </Tilt>
      </g>
    </g>
  );
};

// ───────────────────────── Blob ─────────────────────────
// A mascot: one big friendly shape with a face, small arms and legs. Give a product, an app or an idea a
// body. `children` are drawn on its front and are lit with it (a logo, a screen, a label). 200 px tall.
export type BlobPose = { armL?: number; armR?: number; bendL?: number; bendR?: number; lean?: number; lift?: number; squash?: number };
export type BlobStyle = { color: string; limb: string; ink: string; blush: string | false; shape: "bean" | "box" | "drop" | "round"; w: number; h: number; faceY: number };
const BLOB: BlobStyle = { color: "#ffd9a8", limb: "#2b1d18", ink: "#2b1d18", blush: "#ff8fa3", shape: "bean", w: 88, h: 200, faceY: 0.62 };
type BlobProps = Common & { pose?: BlobPose; style?: Partial<BlobStyle>; children?: React.ReactNode; hold?: React.ReactNode; holdIn?: "l" | "r" };
const blobRig = (p: BlobProps) => {
  const P = p.pose ?? {}, c = { ...BLOB, ...p.style }, a = turnOf(p.facing), S = p.scale ?? 1, X = p.x ?? 0, Y = (p.y ?? 0) - (P.lift ?? 0), base = -26;
  const head = { x: a * c.w * 0.12, y: base - c.h * c.faceY }, lk = lookOf(p.look, X + head.x * S, Y + head.y * S), turn = Math.max(-1, Math.min(1, a * 0.7 + lk[0] * 0.2));
  const arms = ([-1, 1] as const).map((s) => arm(s * c.w * (c.shape === "drop" ? 0.78 : 0.92) + a * 6, base - c.h * 0.44, s, (s < 0 ? P.armL : P.armR) ?? 22, (s < 0 ? P.bendL : P.bendR) ?? 10, c.h * 0.17, c.h * 0.16));
  return { P, c, a, S, X, Y, base, head, lk, turn, arms };
};
export const blobBox = (p: Omit<BlobProps, "f">) => {
  const r = blobRig({ ...p, f: 0 }), { X, Y, S, c, head, base } = r;
  return {
    face: box(X, Y, S, head.x - c.w * 0.7, head.y - c.h * 0.2, head.x + c.w * 0.7, head.y + c.h * 0.24),
    head: box(X, Y, S, -c.w - 6, base - c.h - 6, c.w + 6, base - c.h * 0.3),
    body: box(X, Y, S, -c.w - 40, base - c.h - 6, c.w + 40, 4),
    front: pt(X, Y, S, [r.a * c.w * 0.2, base - c.h * 0.26]), // where children are centred
    handL: pt(X, Y, S, r.arms[0].hand), handR: pt(X, Y, S, r.arms[1].hand),
  };
};
export const Blob: React.FC<BlobProps> = (p) => {
  const { f, mood = "smile", mouth = 0, seed = 5, feet, children, hold, holdIn = "r" } = p, r = blobRig(p), { P, c, a, S, X, Y, base, head, lk, turn, arms } = r;
  const { w, h } = c, sq = squashOf((P.squash ?? 0) + 0.012 * Math.sin(f * 0.1 + seed)), top = base - h;
  const d = c.shape === "box" ? rrect(-w, top, w * 2, h, w * 0.32)
    : c.shape === "round" ? ell(0, base - h / 2, w, h / 2)
    : c.shape === "drop" ? `M 0,${top} C ${w * 0.5},${top + h * 0.3} ${w},${top + h * 0.5} ${w},${base - h * 0.32} C ${w},${base + h * 0.02} ${-w},${base + h * 0.02} ${-w},${base - h * 0.32} C ${-w},${top + h * 0.5} ${-w * 0.5},${top + h * 0.3} 0,${top} Z`
    : `M ${-w * 0.96},${base - h * 0.2} C ${-w * 1.08},${top + h * 0.26} ${-w * 0.62},${top} ${a * 5},${top} C ${w * 0.62},${top} ${w * 1.08},${top + h * 0.26} ${w * 0.96},${base - h * 0.2} C ${w * 0.9},${base + h * 0.04} ${-w * 0.9},${base + h * 0.04} ${-w * 0.96},${base - h * 0.2} Z`;
  const limb = (i: 0 | 1) => {
    const s = i ? 1 : -1, A = arms[i], sx = s * w * (c.shape === "drop" ? 0.78 : 0.92) + a * 6, sy = base - h * 0.44;
    return (
      <g key={i}>
        <path d={`M ${sx},${sy} Q ${A.elbow[0]},${A.elbow[1]} ${A.hand[0]},${A.hand[1]}`} stroke={c.limb} strokeWidth={9} fill="none" strokeLinecap="round" />
        {hold && (holdIn === "r") === (i === 1) && <g transform={`translate(${A.hand[0]} ${A.hand[1]}) rotate(${A.angle})`}>{hold}</g>}
        <Cel d={ell(A.hand[0], A.hand[1], 13)} fill={c.color} offset={5} rim={2} />
      </g>
    );
  };
  return (
    <g transform={`translate(${X} ${Y}) scale(${S})`}>
      <g transform={`translate(0 ${(P.lift ?? 0) + 2})`}><ContactShadow x={0} y={0} rx={w + 26} lift={P.lift ?? 0} /></g>
      {([-1, 1] as const).map((s) => {
        const ft = s < 0 ? feet?.l : feet?.r, fx = s * w * 0.42 + (ft?.x ?? 0), fy = -8 - (ft?.lift ?? 0);
        return (
          <g key={s}>
            <path d={`M ${s * w * 0.4},${base - 8} L ${fx},${fy}`} stroke={c.limb} strokeWidth={10} strokeLinecap="round" />
            <Cel d={ell(fx + a * 8 + (Math.abs(a) < 0.2 ? s * 4 : 0), fy + 1, 19, 10)} fill={c.limb} offset={4} rim={0} />
          </g>
        );
      })}
      <Tilt deg={P.lean ?? 0} y={base}>
        <g transform={`translate(0 ${base}) ${sq.transform} translate(0 ${-base})`}>
          {([0, 1] as const).filter((i) => (i ? 1 : -1) * a > 0.3).map(limb)}
          <Cel d={d} fill={c.color} offset={Math.round(w * 0.24)} rim={4}>{children && <g transform={`translate(${a * w * 0.2} ${base - h * 0.26})`}>{children}</g>}</Cel>
          <g transform={`translate(${head.x} ${head.y + lk[1] * 4})`}>
            <Face f={f} seed={seed} size={w * 0.135} gap={w * 0.62} head={w * 0.8} turn={turn} look={lk} mood={mood} mouth={mouth} blinkAt={p.blink} ink={c.ink} blush={c.blush} />
          </g>
          {([0, 1] as const).filter((i) => !((i ? 1 : -1) * a > 0.3)).map(limb)}
        </g>
      </Tilt>
    </g>
  );
};
