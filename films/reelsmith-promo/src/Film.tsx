import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { AUDIO, FPS, SCENES, STYLE } from "./board";
import { ENTER, Play } from "./kit/scenes";
import { Type } from "./kit/type";

// Plays board.ts. You should rarely need to touch this file.
export const Film: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{ background: STYLE.ground }}>
      <Type faces={[STYLE.display, STYLE.text]}>
        {SCENES.map((s, i) => {
          const from = at, length = Math.round(s.seconds * FPS), next = SCENES[i + 1]?.enter;
          at += length;
          return <Sequence key={i} from={from} durationInFrames={length + (next && next !== "cut" ? ENTER : 0)} name={`${i + 1} ${s.kind}`} style={{ zIndex: i }}><Play scene={s} prev={SCENES[i - 1]} style={STYLE} next={next} length={length} /></Sequence>;
        })}
      </Type>
      {AUDIO && <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
