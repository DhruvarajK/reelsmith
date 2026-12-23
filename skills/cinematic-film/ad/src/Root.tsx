import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { CUTS, FRAME } from "./story";
import { at, FPS, FRAMES_TOTAL } from "./timeline";

// `sheet`: the frames worth looking at before a render (0.15 s into every shot), for `npm run sheet -- --auto`.
const sheet = CUTS.map(([, t]) => Math.min(FRAMES_TOTAL / FPS - 0.05, at(t) + 0.15).toFixed(2) + "s");
export const RemotionRoot: React.FC = () => <Composition id="Ad" component={Film} {...FRAME} fps={FPS} durationInFrames={FRAMES_TOTAL} defaultProps={{ sheet }} />;
