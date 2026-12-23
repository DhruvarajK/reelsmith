import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { CUTS, FRAME, FPS } from "./story";

// The film publishes its own clock: `marks` = when each cut starts (seconds), so stills and sound can say
// "close+0.5" instead of a frame number; `sheet` = one frame per shot, for `npm run sheet -- --auto`.
let f = 0;
const marks: Record<string, number> = {}, sheet: string[] = [];
for (const c of CUTS) {
  marks[c.name] ??= f / FPS;
  if (c.shot) sheet.push((f / FPS + Math.min(0.5, c.seconds / 2)).toFixed(2) + "s");
  f += Math.round(c.seconds * FPS);
}
export const RemotionRoot: React.FC = () => <Composition id="Film" component={Film} {...FRAME} fps={FPS} durationInFrames={f} defaultProps={{ marks, sheet }} />;
