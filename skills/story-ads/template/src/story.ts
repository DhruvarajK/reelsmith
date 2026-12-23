// STARTER: a 15-second, two-hook story ad, so a fresh project renders straight away.
// Replace the brand, the hook titles, the colours and src/Ad.tsx for every ad. Times do not live here:
// they come from the clock (src/timeline.ts: the voiced lines + beats.json), one set per hook variant.
import type { Brand } from "./kit/ad";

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

// The sound-off hook per variant: it names the situation and never repeats the spoken line.
export const HOOK_TITLES: Record<string, string> = {
  A: "When Monday has *weather*",
  B: "This is *not* a forecast",
};

// The colour story: a grey wet street, then the same street in the sun. The brand colour appears only
// on the product (and the end card), so the eye finds it at once.
export const C = {
  rain: { sky: "#6f7fa6", low: "#a9b4cf", far: "#7785ad", mid: "#5d6b96", ground: "#8a94b4", light: "#e6ecfa", shade: "#27305e" },
  sun: { sky: "#6cc3f5", low: "#d8f1ff", far: "#9ad0e8", mid: "#62b383", ground: "#f2ddb0", light: "#fff4cf", shade: "#3a4a90" },
  coat: "#f2b632", cloud: "#6d7896", leaf: "#3f9a55", petal: "#ff7aa2",
};
