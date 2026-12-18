import type React from "react";
import type { Build } from "./cine/film";
import { FRAMES, LOOKS } from "./cine/look";
import { close, wide } from "./shots";

export const FPS = 24;
export const FRAME = FRAMES.scope;
export const LOOK = LOOKS.amber;
export const AUDIO: string | null = null; // "audio/mix.wav" once the sound exists

// The edit, in order. `start` = where in the shot's own clock it begins, so two shots of one action can
// be cut in continuity. `over` = a title on top. Leave `shot` out for black.
export const CUTS: { name: string; seconds: number; shot?: Build; start?: number; over?: React.FC }[] = [
  { name: "wide", seconds: 3.5, shot: wide },
  { name: "close", seconds: 3, shot: close, start: 3.5 },
];
