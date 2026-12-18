import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { FPS, SCENES, SIZE } from "./board";

const total = SCENES.reduce((a, s) => a + Math.round(s.seconds * FPS), 0);
export const RemotionRoot: React.FC = () => <Composition id="Film" component={Film} {...SIZE} fps={FPS} durationInFrames={total} />;
