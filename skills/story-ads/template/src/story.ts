// STARTER: a 14-second, two-hook story ad so a fresh project renders straight away.
// Replace the brand, the hook titles, the shots and src/Ad.tsx for every ad.
// Times come from src/timeline.ts (src/timeline.json from voice.py + beats.json).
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
  title: "Starter story ad",
  fps: 30,
  width: SHAPE.width,
  height: SHAPE.height,
  audio: false, // set true once ad_audio.py has made public/audio/mix_<variant>.wav
};

export const BRAND: Brand = {
  name: "YourProduct",
  color: "#5b5bd6",
  ink: "#1d1b4b",
  accent: "#ffd23f",
  tagline: "Mondays, *handled.*",
  cta: "Try it free",
  note: "No card needed",
};

// The sound-off hook per variant: names the situation, never repeats the spoken line.
export const HOOK_TITLES: Record<string, string> = {
  A: "When Monday has *weather*",
  B: "This is *not* a forecast",
};

// Shots in world pixels (the world is drawn at the film's own size): [centreX, centreY, zoom]
const SHOTS = { wide: [540, 1000, 1.0], close: [540, 1000, 1.5], product: [700, 1050, 1.4] } as const;
const k = (f: number | null, s: keyof typeof SHOTS, z = 1): CamKey | null => (f === null ? null : [f, SHOTS[s][0], SHOTS[s][1], SHOTS[s][2] * z]);

export const camKeys = (t: Timeline): CamKey[] => {
  const B = t.B as Record<string, number>;
  return [
    k(0, "close"),
    k(t.L.problem.s - 1, "close", 1.08),
    k(t.L.problem.s, "wide"), // a hard cut: two keys one frame apart
    k(B.reveal - 10, "wide", 1.05),
    k(B.reveal + 6, "product"),
    k(B.sun + 20, "wide"),
    k(B.end, "wide", 1.04),
  ].filter((x): x is CamKey => x !== null);
};
