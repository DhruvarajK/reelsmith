import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/jost/400.css";
import { face } from "./cine/type";

const fontFamily = face("Jost", 400);

// A title card the way films set them: small, still, plenty of black. It cuts in and fades out.
export const Title: React.FC = () => {
  const f = useCurrentFrame(), { durationInFrames: d, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: interpolate(f, [8, 9, d - 22, d - 6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
      <div style={{ fontFamily, fontSize: height * 0.062, letterSpacing: "0.34em", marginRight: "-0.34em", color: "#e9e4d8" }}>LAST POST</div>
    </AbsoluteFill>
  );
};
