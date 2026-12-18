// "Miso and the Red Thread": the film's settings and timeline. Every frame number lives here.
// Line timings come from public/audio/narration.lines.json (each line voiced separately with
// Sarvam Bulbul v4 Flash), so re-voicing the story re-times the whole film automatically.
import LINES from "../public/audio/narration.lines.json";

export const FPS = 30;
export const OFFSET = 15; // the narration starts 0.5 s in

export const SHAPES = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
} as const;

const SHAPE = SHAPES["16:9"];

type Line = { k: string; text: string; s: number; e: number };
const fr = (sec: number) => OFFSET + Math.round(sec * FPS);
const L = Object.fromEntries((LINES as Line[]).map((l) => [l.k, { s: fr(l.s), e: fr(l.e), text: l.text }])) as Record<string, { s: number; e: number; text: string }>;

export const STORY = {
  title: "Miso and the Red Thread",
  fps: FPS,
  width: SHAPE.width,
  height: SHAPE.height,
  durationFrames: L.loved.e + 75,
  // Made by scripts/mix.py (voice placed at OFFSET), never the raw narration.
  audio: "audio/mix.wav" as string | null,
};

// Subtitles: lines grouped into chunks of 4-10 words, as spoken.
const GROUPS: string[][] = [
  ["intro"], ["treasure", "yarn"], ["evening"], ["bump"], ["rolled"], ["chase"], ["oak"], ["found", "hug"],
  ["look"], ["dark", "which"], ["ears"], ["moon", "saw"], ["thread"], ["back"], ["follow"], ["door"],
  ["night"], ["smaller", "loved"],
];
export const SUBS: [number, number, string][] = GROUPS.map((g, i) => {
  const start = L[g[0]].s, end = L[g[g.length - 1]].e + 8;
  const next = GROUPS[i + 1] ? L[GROUPS[i + 1][0]].s : Infinity;
  return [start, Math.min(end, next), g.map((k) => L[k].text).join(" ")];
});

export const CUES = {
  intro: L.intro.s, // "This is Miso"
  treasure: L.treasure.s,
  yarn: L.yarn.s, // "a round, red ball of yarn"
  swat: L.evening.e - 14, // "...a little too hard"
  bump: L.bump.s, // "Bump, bump, bump!"
  bumpEnd: L.bump.e,
  chase: L.chase.s, // "Miso chased it"
  rollEnd: L.oak.s + 10, // the yarn stops at the oak
  arrive: L.oak.e - 8, // Miso reaches the oak
  found: L.found.s, // "There it was!"
  hug: L.hug.s, // "She hugged it tight"
  look: L.look.s, // "looked around"
  dark: L.dark.s, // "It was dark"
  which: L.which.s, // "Which way was home?"
  ears: L.ears.s, // "ears went flat"
  moon: L.moon.s, // "the moon came out"
  saw: L.saw.s, // "and she saw it"
  thread: L.thread.s, // "A long red thread"
  back: L.back.s, // "all the way back home"
  follow: L.follow.s, // "followed the thread"
  home: L.door.e - 4, // at the front door
  night: L.door.e + 6, // cross-fade into the bedroom
  loved: L.loved.s, // "just as loved"
};

// [frame, centreX, centreY, zoom] in world units. The world is wider than 1920: the house is at
// x 140-760, the garden in between, the oak at x ~2760.
const C = CUES;
export const CAM: [number, number, number, number][] = [
  [0, 640, 600, 1.15],
  [C.intro + 85, 580, 690, 1.6], // push in to Miso on the porch
  [C.yarn - 35, 590, 700, 1.65],
  [C.yarn + 60, 620, 720, 1.95], // close on the yarn
  [C.swat - 40, 625, 715, 1.95],
  [C.bump + 5, 780, 640, 1.25], // pull back for the swat and the bumps
  [C.chase - 4, 1380, 610, 1.1], // follow the roll into the garden
  [C.arrive, 2430, 610, 1.1], // the chase to the oak
  [C.hug + 40, 2560, 720, 1.7], // close on the hug
  [C.look, 2560, 720, 1.7],
  [C.dark + 6, 2450, 650, 1.25], // she looks around; it is dark
  [C.ears - 6, 2450, 650, 1.25],
  [C.ears + 55, 2555, 735, 1.9], // ears flat, close
  [C.moon, 2555, 735, 1.9],
  [C.saw + 14, 2300, 520, 1.0], // the moon comes out
  [C.thread, 2300, 520, 1.0],
  [C.back + 48, 1500, 560, 0.72], // pan along the thread, all the way home
  [C.follow + 2, 1500, 560, 0.72],
  [C.home + 6, 660, 680, 1.4], // she walks home; we arrive at the door with her
];
