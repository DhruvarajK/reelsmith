import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { STORY } from "./story";
import { timeline } from "./timeline";

// One composition: the whole film. Its length comes from the clock (the last line + beats.json "tail_s").
export const RemotionRoot: React.FC = () => (
  <Composition id="Film" component={Film} width={STORY.width} height={STORY.height} fps={STORY.fps} durationInFrames={timeline().durationFrames} />
);
