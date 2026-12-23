import type React from "react";
import { FRAMES, LOOKS } from "./cine/look";
import type { Look } from "./cine/look";

export const FRAME = FRAMES["9:16"];
// One look for the whole film. Say where it comes from: "a shop at midnight: one warm lamp, teal shadows, inky corners".
export const LOOK: Look = { ...LOOKS.natural, exposure: 0.4, contrast: 1.14, shadows: [0, 0.004, 0.009], halation: 0.4, bloom: 0.35 };
export const AUDIO: string | null = null; // "audio/mix.wav" after `npm run sound`

// The sound-off hook: on screen from frame 0 until `to`. 5 words or fewer, never the spoken words. *word* = brand colour.
export const HOOK = { text: "Asked at *11:47 PM*", to: "wide" };
// The end card's one line (the tagline, 3-7 words).
export const END_LINE = "It answers. *You sleep.*";
export const SUBS: { y?: number; max?: number } = {};
export const Over: React.FC | null = null; // a film-specific overlay, e.g. () => <Slug text="11:47 PM" from={0} to={at("wide")} />

// THE EDIT: [shot, when it starts]. Times are words: a line ("ask"), its end ("ask.e"), a beat from beats.json,
// "start", each with +s/-s. Uneven lengths, sizes that jump, and a reason for every cut.
export const CUTS: [string, string][] = [["face", "start"], ["wide", "wide"], ["phone", "read"], ["relief", "relief"]];
