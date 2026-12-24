import React from "react";
import { Composition } from "remotion";
import * as board from "./board";
import { Film } from "./Film";
import { check, marks, sheet, stage, timeline } from "./kit";

// A board may also export BPM (scenes can then be `beats` long) and SNAP (every scene rounds to a whole beat).
const { FPS, SCENES, SIZE, STYLE } = board, opt = { bpm: (board as { BPM?: number }).BPM, snap: (board as { SNAP?: boolean }).SNAP, energy: STYLE.energy ?? "sharp" };
stage(FPS, SIZE.width, opt.energy);
check(SCENES, STYLE, SIZE, FPS, opt); // a wrong board stops here, with the reason
const total = timeline(SCENES, FPS, opt).reduce((a, o) => a + o.len, 0);
// marks: every moment by name, in seconds (`npm run marks`, and the sound cues read them). sheet: the frames `npm run sheet` shows.
export const RemotionRoot: React.FC = () => <Composition id="Film" component={Film} {...SIZE} fps={FPS} durationInFrames={total} defaultProps={{ marks: marks(SCENES, FPS, opt), sheet: sheet(SCENES, FPS, opt) }} />;
