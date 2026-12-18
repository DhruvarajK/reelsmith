import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Shot } from "./cine/film";
import { AUDIO, CUTS, FPS, LOOK } from "./story";

// The edit. Everything about it (which shot, how long, where it starts) is in story.ts.
export const Film: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {CUTS.map((c, i) => {
        const from = at, frames = Math.round(c.seconds * FPS);
        at += frames;
        return (
          <Sequence key={i} from={from} durationInFrames={frames} name={c.name}>
            {c.shot ? <Shot build={c.shot} look={LOOK} start={c.start ?? 0} /> : null}
            {c.over ? <c.over /> : null}
          </Sequence>
        );
      })}
      {AUDIO && <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
