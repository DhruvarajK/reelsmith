// "Brekko: the 5 a.m. alarm" — a demo story ad for a FICTIONAL smart cat feeder.
// Film settings, brand, hook titles and camera. Times come from src/timeline.ts (lines + beats.json).
import type { CamKey } from "./kit/camera";
import type { Brand } from "./kit/ad";
import type { Timeline } from "./timeline";

export const SHAPES = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
} as const;
const SHAPE = SHAPES["9:16"];

export const STORY = {
  title: "Brekko: the 5 a.m. alarm",
  fps: 30,
  width: SHAPE.width,
  height: SHAPE.height,
  audio: true, // plays public/audio/mix_<variant>.wav (made by ad_audio.py)
};

export const BRAND: Brand = {
  name: "brekko",
  color: "#19b3a6",
  ink: "#0d3b3a",
  accent: "#ffd23f",
  tagline: "Breakfast on time. *Humans asleep.*",
  cta: "Get 20% off",
  note: "Demo ad · Brekko is a fictional product",
};

// The sound-off hook: names the situation, never repeats the spoken line. *word* = accent colour.
// Each one is on screen, full size, from frame 0.
export const HOOK_TITLES: Record<string, string> = {
  A: "Snooze button: *not found*",
  B: "She's staring at *you.*",
  C: "Cats can *tell time.*",
};

// Shots in world pixels (the world is drawn at 1080 × 1920): [centreX, centreY, zoom].
// Framed so faces and the product sit in y 450–1050 on screen: clear of the hook title and the captions.
const S = {
  clock: [250, 470, 2.2],
  head: [400, 1170, 1.6],
  stand: [230, 1290, 1.5],
  face: [380, 1160, 1.7],
  floor: [740, 1420, 1.45],
  dash: [700, 1380, 1.15],
  morning: [640, 1250, 0.95],
  mostly: [470, 1210, 1.4],
  hookA: [345, 1090, 2.0], // extreme close-up: Miso sitting on Priya's face
  hookB: [150, 1035, 2.4], // extreme close-up: Miso staring at us, paw on the alarm clock
  crashB: [300, 1250, 1.5], // snap back: the clock in pieces, Priya bolt upright
  hookC: [480, 1080, 1.7], // Miso crouched to pounce, Priya asleep, the countdown above
} as const;
type Shot = keyof typeof S;
const k = (f: number | null, s: Shot, zoomBy = 1): CamKey | null => (f === null ? null : [f, S[s][0], S[s][1], S[s][2] * zoomBy]);

export const camKeys = (t: Timeline): CamKey[] => {
  const B = t.B as Record<string, number>;
  const hook: (CamKey | null)[] =
    t.variant === "A" ? [k(0, "hookA"), k(B.freeze, "hookA"), k(B.mon - 1, "hookA", 1.12)]
    : t.variant === "B" ? [k(0, "hookB"), k(B.tip, "hookB", 1.08), k(B.crashB - 1, "hookB", 1.08), k(B.crashB, "crashB"), k(B.mon - 1, "crashB", 1.06)]
    : [k(0, "hookC"), k(B.five, "hookC", 1.1), k(B.mon - 1, "hookC", 1.1)];
  const body: (CamKey | null)[] = [
    k(B.mon, "head"), // hard cuts: two keys one frame apart
    k(B.tue - 1, "head", 1.06),
    k(B.tue, "stand"),
    k(B.wed - 1, "stand", 1.06),
    k(B.wed, "face"),
    k(t.L.then.s - 1, "face", 1.08),
    k(t.L.then.s, "floor"),
    k(B.reveal + 24, "floor", 1.08),
    k(B.perk, "dash"),
    k(B.sunrise - 6, "dash", 1.05),
    k(B.sunrise + 24, "morning"),
    k(B.hop, "morning"),
    k(B.plop + 12, "mostly"),
    k(B.end, "mostly", 1.05),
  ];
  return [...hook, ...body].filter((x): x is CamKey => x !== null);
};
