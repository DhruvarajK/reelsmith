import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as board from "./board";
import { Box, safe, timeline, Word } from "./kit";
import { faces } from "./kit/base";
import { CapsOver } from "./kit/more";
import { Play, travel } from "./kit/play";
import { Type } from "./kit/type";

// Plays board.ts. You should rarely need to touch this file.
// A board may export OVER, one layer that stays on top of every scene (the thing that links them), and
// CAPTIONS, word-timed captions for the whole film: [{ text, s, e }] in seconds.
// OVER gets: f the film frame, scene the number of the scene on screen, sf frames since that scene's content began,
// box the area that is safe to read in, at("3.land") the frame of a mark.
export type Over = { f: number; scene: number; sf: number; W: number; H: number; box: Box; at: (mark: string) => number };
const { AUDIO, FPS, SCENES, STYLE } = board, more = board as { BPM?: number; SNAP?: boolean; OVER?: React.FC<Over>; CAPTIONS?: Word[] };
const TL = timeline(SCENES, FPS, { bpm: more.BPM, snap: more.SNAP, energy: STYLE.energy ?? "sharp" });

export const Film: React.FC<{ marks?: Record<string, number> }> = ({ marks = {} }) => {
  const f = useCurrentFrame(), { width: W, height: H } = useVideoConfig();
  // motion blur, only while a whole scene is travelling, and only along the way it travels
  const v = travel(TL, f, W, H), blur = [Math.min(v[0] * 0.15, W * 0.025), Math.min(v[1] * 0.15, H * 0.025)], on = blur[0] + blur[1] > 0.5;
  const now = TL.filter((o) => f >= o.from + o.c0).pop() ?? TL[0];
  return (
    <AbsoluteFill style={{ background: STYLE.ground }}>
      <Type faces={faces(STYLE)} text={JSON.stringify([SCENES, more.CAPTIONS])}>
        {on && <svg width={0} height={0} style={{ position: "absolute" }}><filter id="travel" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={`${blur[0]} ${blur[1]}`} /><feComponentTransfer><feFuncA type="linear" slope="255" /></feComponentTransfer></filter></svg>}
        <AbsoluteFill style={{ filter: on ? "url(#travel)" : undefined }}>
          {TL.map((o, i) => <Sequence key={i} from={o.from} durationInFrames={o.len + o.tail} name={`${o.n} ${o.s.id ?? o.s.kind}`} style={{ zIndex: i }}><Play slot={o} prev={TL[i - 1]} next={TL[i + 1]} style={STYLE} /></Sequence>)}
        </AbsoluteFill>
        {more.OVER && <AbsoluteFill style={{ zIndex: 1000 }}><more.OVER f={f} scene={now.n} sf={f - now.from - now.c0} W={W} H={H} box={safe(W, H, STYLE.margin)} at={(k) => Math.round((marks[k] ?? 0) * FPS)} /></AbsoluteFill>}
        {more.CAPTIONS && <AbsoluteFill style={{ zIndex: 1001 }}><CapsOver words={more.CAPTIONS} f={f} fps={FPS} st={STYLE} W={W} H={H} box={safe(W, H, STYLE.margin)} /></AbsoluteFill>}
      </Type>
      {AUDIO && <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
