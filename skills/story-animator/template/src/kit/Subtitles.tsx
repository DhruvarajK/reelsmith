import React from "react";
import { loadFont } from "@remotion/google-fonts/PatrickHand";
import { Captions, TimedLine, TimedWord, paginate, safeArea, wordsOf } from "./text";

// Storybook subtitles: a handwritten face, warm white with a dark halo that reads on any picture.
// Exactly the spoken words, at most two rows, cut at punctuation, held through short pauses.
// They sit inside the safe area: on 9:16 the block ends at 65% of the height, clear of the app's own text.
// Other scripts: add the subset (for example "latin-ext") or load another face the same way.
const { fontFamily } = loadFont("normal", { weights: ["400"], subsets: ["latin"] });

// <Subtitles f={f} words={t.words} width={width} height={height} />   (or the older subs={[[from, to, text], ...]})
export const Subtitles: React.FC<{ f: number; words?: TimedWord[]; subs?: TimedLine[]; width: number; height: number; size?: number; bottom?: number }> = ({ f, words, subs, width, height, size, bottom }) => {
  const sa = safeArea(width, height), px = size ?? sa.sub, [left, right] = [sa.lowLeft, sa.lowRight];
  const pages = paginate(words ?? wordsOf(subs ?? []), { chars: Math.min(42, Math.floor((right - left) / (px * 0.47))), rows: 2, clauses: false, hold: 20 });
  return <Captions f={f} pages={pages} width={width} bottom={bottom ?? sa.bottom} left={left} right={right} size={px} font={fontFamily} weight={400} color="#fff7e6" accent={null} stroke={null} lineHeight={1.18} />;
};
