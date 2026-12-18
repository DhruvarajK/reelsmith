import React from "react";
import { Composition } from "remotion";
import { Ad } from "./Ad";
import { STORY } from "./story";
import { VARIANTS, timeline } from "./timeline";

// One composition per hook variant: Ad-A, Ad-B, Ad-C... Same body, different first seconds.
export const RemotionRoot: React.FC = () => (
  <>
    {VARIANTS.map((v) => (
      <Composition key={v} id={`Ad-${v}`} component={Ad} defaultProps={{ variant: v }} width={STORY.width} height={STORY.height} fps={STORY.fps} durationInFrames={timeline(v).durationFrames} />
    ))}
  </>
);
