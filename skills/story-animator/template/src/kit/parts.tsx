import React from "react";
import { blinks, clamp01, lerp, rnd } from "./helpers";
import { useLight, useUid } from "./cinema";

// FACES. Eyes that look at things, brows, lids, blinks placed at thoughts, and a mouth that opens with
// the voice. The cast (kit/cast.tsx) uses these; use them directly on a character you draw yourself.

export type Mood = "smile" | "happy" | "o" | "sad" | "worried" | "angry" | "sleepy" | "smug" | "none";
// What each mood does to the face: brow angle (-1 inner end down .. 1 inner end up), brow height,
// upper lid (0 open .. 1 shut), mouth width, corner lift (+ smile, - frown) and how open the mouth rests.
const MOODS: Record<Mood, { brow: number; raise: number; lid: number; w: number; curve: number; open: number }> = {
  smile: { brow: 0, raise: 0, lid: 0, w: 0.85, curve: 0.8, open: 0 },
  happy: { brow: 0.15, raise: 0.3, lid: 0, w: 1.1, curve: 1.0, open: 0.5 },
  o: { brow: 0.25, raise: 0.8, lid: 0, w: 0.5, curve: 0, open: 0.62 },
  sad: { brow: 0.85, raise: 0.1, lid: 0.18, w: 0.75, curve: -0.75, open: 0 },
  worried: { brow: 0.6, raise: 0.4, lid: 0, w: 0.6, curve: -0.4, open: 0 },
  angry: { brow: -0.9, raise: -0.35, lid: 0.22, w: 0.75, curve: -0.55, open: 0 },
  sleepy: { brow: 0.1, raise: -0.1, lid: 0.5, w: 0.55, curve: 0.3, open: 0 },
  smug: { brow: -0.25, raise: 0.1, lid: 0.34, w: 0.8, curve: 0.7, open: 0 },
  none: { brow: 0, raise: 0, lid: 0, w: 0.8, curve: 0, open: 0 },
};

// A mouth. `open` 0..1 is the jaw (from talk()); it steps through six shapes so it reads as speech and
// not as a flapping hinge. `curve` + smiles, - frowns. `size` is the eye radius the face is built on.
export const Mouth: React.FC<{ open?: number; size?: number; w?: number; curve?: number; ink?: string; skew?: number; round?: boolean }> = ({ open = 0, size = 9, w = 0.85, curve = 0.8, ink = "#2b1d18", skew = 0, round = false }) => {
  const id = useUid("m"), q = Math.round(clamp01(open) * 5), hw = size * w * [1, 0.96, 0.86, 0.9, 0.8, 1][q] * (round ? 0.8 : 1), jaw = size * [0, 0.36, 0.7, 1.05, 1.4, 1.75][q], c = size * curve;
  if (q === 0) return <path d={`M ${-hw},${-c * 0.3 + skew * c * 0.5} Q ${-skew * hw * 0.6},${c * 0.75} ${hw},${-c * 0.3 - skew * c * 0.5}`} stroke={ink} strokeWidth={size * 0.3} fill="none" strokeLinecap="round" />;
  // the corners stay where the mood puts them; the upper lip barely moves and the jaw drops
  const top = round ? -jaw * 0.45 : c * 0.25, bot = round ? jaw * 0.75 : c * 0.55 + jaw * 1.25, y0 = round ? jaw * 0.12 : -c * 0.3;
  const d = `M ${-hw},${y0} Q 0,${top} ${hw},${y0} Q ${hw * (round ? 1.15 : 0.9)},${(y0 + bot) / 2 + jaw * 0.25} 0,${bot} Q ${-hw * (round ? 1.15 : 0.9)},${(y0 + bot) / 2 + jaw * 0.25} ${-hw},${y0} Z`;
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill="#5a1d2a" stroke={ink} strokeWidth={size * 0.22} strokeLinejoin="round" />
      <g clipPath={`url(#${id})`}>
        {q >= 3 && <ellipse cx={hw * 0.1} cy={bot + size * 0.15} rx={hw * 0.75} ry={jaw * 0.55} fill="#ef7f92" />}
        {!round && q <= 3 && <rect x={-hw} y={Math.min(y0, top) - size} width={hw * 2} height={size * 1.0 + jaw * 0.3 + Math.max(0, c * 0.2)} fill="#fffaf0" />}
      </g>
    </g>
  );
};

// One eye. `look` -1..1 moves the pupil inside the white and the lid follows it down. `openness` 1 open,
// 0 shut. `lid` lowers a flat upper lid (sleepy, smug). `white: false` draws the simple dot eye, which
// shifts as a whole.
export const Eye: React.FC<{ size?: number; look?: [number, number]; openness?: number; lid?: number; ink?: string; white?: string | false; iris?: string; arch?: boolean; squeeze?: number }> = ({ size = 9, look = [0, 0], openness = 1, lid = 0, ink = "#2b1d18", white = "#fffaf2", iris, arch = false, squeeze = 1 }) => {
  const id = useUid("e"), L = useLight(), lx = Math.max(-1, Math.min(1, look[0])), ly = Math.max(-1, Math.min(1, look[1]));
  const rx = size * (white ? 1.22 : 1) * squeeze, ry = size * (white ? 1.42 : 1.15);
  if (openness < 0.14) return <path d={`M ${-rx},${ry * 0.28} Q 0,${ry * (arch ? -0.35 : 0.9)} ${rx},${ry * 0.28}`} stroke={ink} strokeWidth={size * 0.36} fill="none" strokeLinecap="round" />;
  const drop = clamp01(lid + Math.max(0, ly) * 0.22), cut = -ry + drop * ry * 1.5, hi = L.from[0] < 0 ? -1 : 1;
  if (!white) {
    return (
      <g transform={`translate(${lx * size * 0.42} ${ly * size * 0.38 + ry * 0.3}) scale(1 ${openness}) translate(0 ${-ry * 0.3})`}>
        <ellipse rx={rx} ry={ry} fill={ink} />
        <circle cx={hi * size * 0.34 - lx * size * 0.1} cy={-size * 0.42} r={size * 0.32} fill="#fff" />
        <circle cx={-hi * size * 0.3} cy={size * 0.42} r={size * 0.14} fill="#fff" opacity={0.7} />
      </g>
    );
  }
  const pr = size * 0.86, px = lx * (rx - pr * 0.72), py = ly * (ry - pr * 0.8) + size * 0.06;
  return (
    <g transform={`translate(0 ${ry * 0.3}) scale(1 ${openness}) translate(0 ${-ry * 0.3})`}>
      <clipPath id={id}><ellipse rx={rx} ry={ry} /></clipPath>
      <clipPath id={id + "l"}><rect x={-rx * 2} y={cut} width={rx * 4} height={ry * 4} /></clipPath>
      <g clipPath={`url(#${id}l)`}>
        <ellipse rx={rx} ry={ry} fill={white} />
        <g clipPath={`url(#${id})`}>
          <ellipse cx={0} cy={-ry * 1.25} rx={rx * 1.3} ry={ry * 0.62} fill={L.ambient} opacity={0.2} />
          <circle cx={px} cy={py} r={pr} fill={iris ?? ink} />
          {iris && <circle cx={px} cy={py} r={pr * 0.56} fill={ink} />}
          <circle cx={px + hi * pr * 0.36} cy={py - pr * 0.4} r={pr * 0.3} fill="#fff" />
          <circle cx={px - hi * pr * 0.34} cy={py + pr * 0.42} r={pr * 0.13} fill="#fff" opacity={0.75} />
        </g>
      </g>
      {/* the lash line: the top edge of the eye, lower when the lid is */}
      <path d={drop > 0.04 ? `M ${-rx * Math.sqrt(Math.max(0, 1 - (cut / ry) ** 2)) - size * 0.1},${cut} H ${rx * Math.sqrt(Math.max(0, 1 - (cut / ry) ** 2)) + size * 0.1}` : `M ${-rx * 0.98},${-ry * 0.2} A ${rx},${ry} 0 0 1 ${rx * 0.98},${-ry * 0.2}`} stroke={ink} strokeWidth={size * 0.3} fill="none" strokeLinecap="round" />
    </g>
  );
};

// A whole face: two eyes, brows, blush and a mouth, drawn around (0, 0) = the point between the eyes.
//   look      where the eyes go, -1..1 each way (the cast turns the head too)
//   turn      the head's turn, -1 (left) .. 1 (right): the features slide across the head and the far
//             eye narrows, so a turn passes through a 3/4 view instead of flipping
//   mouth     how open the jaw is, 0..1: pass t.talk(f, who)
//   blinkAt   frames where a thought ends or changes; idle blinks fill in between by themselves
//   eyes      set the eye openness yourself (0 shut); `open` is the old name for it
export const Face: React.FC<{
  f: number;
  seed: number;
  size?: number; // eye radius
  gap?: number; // distance between eye centres
  look?: [number, number];
  turn?: number;
  head?: number; // the head's half width, used by `turn`
  mood?: Mood;
  mouth?: number;
  blinkAt?: number[];
  eyes?: number;
  open?: number;
  brow?: number; // override the mood's brow angle
  lid?: number; // override the mood's lid
  ink?: string;
  white?: string | false;
  iris?: string;
  brows?: boolean;
  blush?: string | false;
  mouthY?: number; // mouth height below the eyes, in eye radii
}> = ({ f, seed, size = 9, gap = 34, look = [0, 0], turn = 0, head, mood = "smile", mouth = 0, blinkAt, eyes, open, brow, lid, ink = "#2b1d18", white = "#fffaf2", iris, brows = true, blush = "#ff8fa3", mouthY = 2.1 }) => {
  const dark = useLight().silhouette, M = MOODS[mood], R = head ?? gap * 1.35, psi = Math.max(-1, Math.min(1, turn)) * 0.5, o = eyes ?? open ?? blinks(f, seed, blinkAt);
  // a feature at angle a on the head: where it sits and how much narrower it looks
  const on = (a: number) => ({ x: R * Math.sin(a + psi), k: Math.max(0.3, Math.cos(a + psi)) / Math.max(0.3, Math.cos(a)) });
  if (dark) return null; // inside a CastShadow
  const ae = Math.asin(Math.min(0.9, gap / 2 / R)), big = rnd(`eye${seed}`) < 0.5 ? -1 : 1, b = brow ?? M.brow, mid = on(0), ry = size * (white ? 1.42 : 1.15);
  return (
    <g>
      {blush && [-1, 1].map((s) => { const p = on(s * ae * 1.75); return <ellipse key={s} cx={p.x} cy={size * 1.75} rx={size * 0.95 * p.k} ry={size * 0.52} fill={blush} opacity={0.5} />; })}
      {[-1, 1].map((s) => {
        const p = on(s * ae), sz = size * (s === big ? 1.04 : 0.97), lift = size * (M.raise * 0.9 + (s === big ? 0.12 : 0)) * (0.4 + 0.6 * o);
        return (
          <g key={s} transform={`translate(${p.x} 0)`}>
            <Eye size={sz} look={look} openness={o} lid={lid ?? M.lid} ink={ink} white={white} iris={iris} arch={mood === "happy"} squeeze={Math.min(1, p.k)} />
            {brows && mood !== "none" && <path d={`M ${-s * sz * 0.2 * p.k},${-ry - size * 0.75 - lift - b * size * 0.55} L ${s * sz * 1.45 * p.k},${-ry - size * 0.75 - lift + b * size * 0.3}`} stroke={ink} strokeWidth={size * 0.34} strokeLinecap="round" />}
          </g>
        );
      })}
      {mood !== "none" && (
        <g transform={`translate(${mid.x * 0.92 + look[0] * size * 0.12} ${size * mouthY + look[1] * size * 0.1}) scale(${lerp(1, Math.cos(psi), 0.7)} 1)`}>
          <Mouth open={Math.max(M.open, mouth)} size={size} w={M.w} curve={M.curve} ink={ink} skew={mood === "smug" ? 0.9 : 0} round={mood === "o"} />
        </g>
      )}
    </g>
  );
};

// A soft glow for a light SOURCE the story needs (a lamp, the moon, a screen). It must light something:
// pair it with Pool on the floor or wall near it. Never as decoration.
export const Glow: React.FC<{ x: number; y: number; r: number; warm?: boolean; color?: string; opacity?: number }> = ({ x, y, r, warm = true, color, opacity = 1 }) => {
  const id = useUid("w"), c = color ?? (warm ? "#ffc861" : "#dff3ff");
  return (
    <>
      <radialGradient id={id}><stop offset="0" stopColor={c} stopOpacity={0.7} /><stop offset="0.4" stopColor={c} stopOpacity={0.22} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} opacity={opacity} />
    </>
  );
};
// Kept so older films build. Nothing needs it now.
export const StoryDefs: React.FC = () => null;
