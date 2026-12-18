import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { CUTS, FRAME, FPS } from "./story";

const total = CUTS.reduce((a, c) => a + Math.round(c.seconds * FPS), 0);
export const RemotionRoot: React.FC = () => <Composition id="Film" component={Film} {...FRAME} fps={FPS} durationInFrames={total} defaultProps={{}} />;
