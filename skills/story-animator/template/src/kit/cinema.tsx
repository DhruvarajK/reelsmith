import React from "react";
import { AbsoluteFill } from "remotion";
import { rnd } from "./helpers";

// LIGHT, DEPTH AND FILM for 2D. Flat fills with no light on them are what make a drawn film look
// generated. These parts put the scene's one light ONTO the drawings. See references/cinematography.md.

// ── light on a drawing ──
// <defs><Light id="lamp" from={[-1, -0.6]} /></defs>  then  <g filter="url(#lamp)"> a character </g>
// Any drawing gets rounded shading, a rim of light on the lit edge, and a little surface texture.
export const Light: React.FC<{
  id: string;
  from: [number, number]; // where the light is, seen from the subject: [-1, -0.6] = left and above
  color?: string; // the colour of the light
  shade?: string; // the colour of the dark side: never black, take it from the sky or the room
  round?: number; // how round it looks, in px: about 1/6 of the subject's width
  rim?: number; // rim width in px; 0 turns it off
  rimPower?: number; // 0..1
  depth?: number; // 0 barely shaded .. 1 strong
  texture?: number; // 0..1
}> = ({ id, from, color = "#ffd9a0", shade = "#2a2c5a", round = 26, rim = 5, rimPower = 0.85, depth = 0.65, texture = 0.35 }) => {
  const a = (Math.atan2(from[1], from[0]) * 180) / Math.PI, n = Math.hypot(...from) || 1, dx = (-from[0] / n) * rim, dy = (-from[1] / n) * rim;
  return (
    <filter id={id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation={round} result="h" />
      <feDiffuseLighting in="h" surfaceScale={round * 1.5} diffuseConstant={1.25} lightingColor="#fff" result="lit"><feDistantLight azimuth={a} elevation={42} /></feDiffuseLighting>
      <feGaussianBlur in="lit" stdDeviation={round * 0.4} result="lit2" />
      {/* brightness of the light becomes a mix between the shade colour and no change */}
      <feColorMatrix in="lit2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 0 0 0 1.12" result="dark" />
      <feFlood floodColor={shade} floodOpacity={depth} result="sc" />
      <feComposite in="sc" in2="dark" operator="in" result="sh" />
      <feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2" />
      <feBlend in="sh2" in2="SourceGraphic" mode="multiply" result="base" />
      <feTurbulence type="fractalNoise" baseFrequency="0.22 0.3" numOctaves={3} seed={7} result="tx" />
      <feColorMatrix in="tx" type="matrix" values={`0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.1  ${1.1 * texture} 0 0 0 ${-0.42 * texture}`} result="tx1" />
      <feComposite in="tx1" in2="SourceAlpha" operator="in" result="tx2" />
      <feOffset in="SourceAlpha" dx={dx} dy={dy} result="off" />
      <feComposite in="SourceAlpha" in2="off" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation={Math.max(0.6, rim * 0.28)} result="edge2" />
      <feFlood floodColor={color} floodOpacity={rim ? rimPower : 0} result="rc" />
      <feComposite in="rc" in2="edge2" operator="in" result="r1" />
      <feComposite in="r1" in2="SourceAlpha" operator="in" result="r2" />
      <feMerge><feMergeNode in="base" /><feMergeNode in="tx2" /><feMergeNode in="r2" /></feMerge>
    </filter>
  );
};

// The shadow a subject throws on the ground, away from the light. Draw it just before the subject, with
// the same children. The subject's feet must be at (x, y).
export const CastShadow: React.FC<{ x: number; y: number; from: [number, number]; length?: number; color?: string; opacity?: number; soft?: number; children: React.ReactNode }> = ({ x, y, from, length = 0.45, color = "#12143a", opacity = 0.4, soft = 5, children }) => {
  const id = `cs${Math.round(x)}-${Math.round(y)}`, skew = (Math.atan2(from[0], Math.abs(from[1]) + 0.15) * 180) / Math.PI;
  return (
    <>
      <filter id={id} x="-40%" y="-40%" width="180%" height="180%"><feFlood floodColor={color} /><feComposite in2="SourceAlpha" operator="in" /><feGaussianBlur stdDeviation={soft} /></filter>
      <g opacity={opacity} filter={`url(#${id})`}><g transform={`translate(${x} ${y}) skewX(${skew}) scale(1 ${-length}) translate(${-x} ${-y})`}>{children}</g></g>
    </>
  );
};

// ── depth ──
// Draw the world on 4-6 planes. depth 1 = where the actors stand, 3 = far hills, 8 = sky, 0.5 = a branch
// right in front of the lens. Planes slide at their own speed, go soft when out of focus, and fade into
// the air with distance.
export const Plane: React.FC<{ cam: { cx: number; cy: number; z: number }; width: number; height: number; depth: number; focus?: number; aperture?: number; children: React.ReactNode }> = ({ cam, width, height, depth, focus = 1, aperture = 5, children }) => {
  const cover = Math.max(width / 1920, height / 1080), z = 1 + (cam.z - 1) / depth, cx = 960 + (cam.cx - 960) / depth, cy = 540 + (cam.cy - 540) / depth;
  const blur = aperture * Math.abs(1 / focus - 1 / depth) * cam.z * cover, id = `dof${Math.round(depth * 100)}`;
  return (
    <>
      {blur > 0.7 && <filter id={id} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={blur} /></filter>}
      <g filter={blur > 0.7 ? `url(#${id})` : undefined}><g transform={`translate(${width / 2} ${height / 2}) scale(${z * cover}) translate(${-cx} ${-cy})`}>{children}</g></g>
    </>
  );
};
// Air between two planes. Put one after each far plane: the far world takes the colour of the sky.
// It is thickest at the horizon (0..1 of the frame height) and clears upward, so it never greys the moon.
export const Air: React.FC<{ width: number; height: number; color: string; amount?: number; horizon?: number }> = ({ width, height, color, amount = 0.25, horizon = 0.66 }) => {
  const id = `air${Math.round(amount * 100)}${color.replace("#", "")}`;
  return (
    <>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset={horizon * 0.45} stopColor={color} stopOpacity={0} /><stop offset={horizon} stopColor={color} stopOpacity={amount} /><stop offset="1" stopColor={color} stopOpacity={amount * 0.6} /></linearGradient>
      <rect width={width} height={height} fill={`url(#${id})`} />
    </>
  );
};

// ── film ──
// Wrap the whole picture (not the subtitles). Grain that moves like film, light fall-off, a gentle grade.
export const FilmFrame: React.FC<{ f: number; width: number; height: number; grain?: number; vignette?: number; saturate?: number; contrast?: number; children: React.ReactNode }> = ({ f, width, height, grain = 0.5, vignette = 0.35, saturate = 0.92, contrast = 1.06, children }) => {
  const wx = (rnd(`wx${f}`) - 0.5) * 0.5, wy = (rnd(`wy${f}`) - 0.5) * 0.5;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: `saturate(${saturate}) contrast(${contrast})`, transform: `translate(${wx}px, ${wy}px) scale(1.001)` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 78% at 50% 48%, transparent 45%, rgba(8,9,24,${vignette}) 110%)` }} />
      <svg width={width} height={height} style={{ position: "absolute", mixBlendMode: "overlay", opacity: grain * 0.6 }}>
        <filter id="filmgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency={0.62} numOctaves={2} seed={(f * 7) % 997} /><feColorMatrix type="matrix" values="1.5 0 0 0 -0.25  1.5 0 0 0 -0.25  1.5 0 0 0 -0.25  0 0 0 0 1" /></filter>
        <rect width={width} height={height} filter="url(#filmgrain)" />
      </svg>
    </AbsoluteFill>
  );
};
