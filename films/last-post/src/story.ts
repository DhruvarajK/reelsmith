import type React from "react";
import type { Build } from "./cine/film";
import { FRAMES, LOOKS } from "./cine/look";
import { home, hope, pass, red, stopped, wide } from "./shots";
import { Title } from "./titles";

export const FPS = 24;
export const FRAME = FRAMES.scope;
export const LOOK = { ...LOOKS.winter, exposure: 0.45 };
export const AUDIO: string | null = "audio/mix.wav";

export const CUTS: { name: string; seconds: number; shot?: Build; start?: number; over?: React.FC }[] = [
  { name: "1 wide: waiting", seconds: 5.5, shot: wide, start: 0.4 },
  { name: "2 close: hope", seconds: 3.4, shot: hope, start: 6 },
  { name: "3 behind: it passes", seconds: 2.6, shot: pass, start: 9.2 },
  { name: "4 close: red", seconds: 6, shot: red, start: 13 },
  { name: "5 down the road", seconds: 2.5, shot: stopped, start: 18.9 },
  { name: "6 wide: home", seconds: 4.2, shot: home, start: 22 },
  { name: "title", seconds: 3, over: Title },
];
