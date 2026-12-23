import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Shot } from "./cine/film";
import "./ad/font";
import { EndCard, Hook, Subtitles } from "./ad/overlay";
import { shots } from "./shots";
import { AUDIO, CUTS, END_LINE, HOOK, LOOK, Over, SUBS } from "./story";
import { at, FPS, FRAMES_TOTAL } from "./timeline";

// The edit: story.ts CUTS = [shot, "time it starts"]; each shot runs until the next one. Every shot looks at the
// same world on the same clock, so a cut never breaks the acting. You should not need to touch this file.
export const Film: React.FC = () => {
  const cuts = CUTS.map(([shot, t]) => ({ shot, from: Math.round(at(t) * FPS) }));
  cuts.forEach((c, i) => { if (i && c.from <= cuts[i - 1].from) throw new Error(`CUTS: "${c.shot}" does not start after "${cuts[i - 1].shot}"`); if (!shots[c.shot]) throw new Error(`CUTS: no shot "${c.shot}" in shots.ts (there are: ${Object.keys(shots).join(", ")})`); });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {cuts.map((c, i) => {
        const to = i + 1 < cuts.length ? cuts[i + 1].from : FRAMES_TOTAL;
        return <Sequence key={i} from={c.from} durationInFrames={Math.max(1, to - c.from)} name={c.shot}><Shot build={shots[c.shot]} look={LOOK} start={c.from / FPS} /></Sequence>;
      })}
      <Hook text={HOOK.text} to={at(HOOK.to)} />
      {Over ? <Over /> : null}
      <Subtitles until={at("card")} {...SUBS} />
      <EndCard from={at("card")} line={END_LINE} />
      {AUDIO && <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
