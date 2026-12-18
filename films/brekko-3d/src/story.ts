import type { Brand } from "./kit/ad";
import { FRAMES, LOOKS } from "./cine/look";

// "Brekko: the 5 a.m. alarm", in 3D. A demo story ad for a FICTIONAL smart cat feeder.
export const FRAME = FRAMES["9:16"];
export const LOOK = { ...LOOKS.natural, exposure: 0.55, saturation: 1.0, contrast: 1.1, grain: 0.3 };
export const AUDIO = true; // plays public/audio/mix_<variant>.wav (made by ad_audio.py)

export const BRAND: Brand = {
  name: "brekko",
  color: "#19b3a6",
  ink: "#0d3b3a",
  accent: "#ffd23f",
  tagline: "Breakfast on time. *Humans asleep.*",
  cta: "Get 20% off",
  note: "Demo ad · Brekko is a fictional product",
};

// The sound-off hooks: never a repeat of the spoken line. *word* = accent colour.
export const HOOK_TITLES: Record<string, string> = {
  A: "Snooze button: *not found*",
  B: "She's staring at *you.*",
  C: "Cats can *tell time.*",
};

// The edit: [shot, from beat]. Each cut runs until the next one starts. Hooks differ; the body is shared.
export const CUTS: Record<string, [string, string][]> = {
  A: [["aFace", "start"], ["aFreeze", "freeze"]],
  B: [["bStare", "start"], ["bBolt", "crashB"]],
  C: [["cCount", "start"], ["cLand", "five"]],
  body: [["mon", "mon"], ["tue", "tue"], ["jolt", "crash"], ["wed", "wed"], ["then", "then"], ["pour", "pour"], ["perk", "perk"], ["zoom", "zoom"], ["nom", "nom"], ["sunrise", "sunrise"], ["hop", "hop"], ["end", "brand-0.25"]],
};
