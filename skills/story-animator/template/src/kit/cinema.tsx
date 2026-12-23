import React, { createContext, useContext, useId } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { lerp, mix, rnd } from "./helpers";

// LIGHT, DEPTH AND FILM for 2D. Flat fills with no light on them are what make a drawn film look
// generated. Here the scene's one light is set ONCE and every shape drawn with <Cel> carries a lit
// side, a shade side and a rim, with no SVG filter (so a still renders about as fast as flat fills).
// See references/cinematography.md.

// An id that is safe inside url(#...) and never collides between two copies of a part.
export const useUid = (prefix = "k") => prefix + useId().replace(/[^a-zA-Z0-9]/g, "");

// ── the light ──
export type LightSpec = {
  from: [number, number]; // where the light is, seen from the subject: [-1, -0.6] = left and above
  color: string; // the colour of the light (the rim takes it)
  ambient: string; // the colour of the shade: the sky or the room, never black
  depth: number; // how dark the shade side is, 0..1 (0.35 bright comedy, 0.5 drama, 0.7 night)
  silhouette?: string; // set by CastShadow: every Cel draws as this one flat colour
};
const LightCtx = createContext<LightSpec>({ from: [-0.7, -0.7], color: "#fff3d6", ambient: "#3b3f86", depth: 0.42 });
export const useLight = () => useContext(LightCtx);
// <Lit from={[0.8, -0.6]} color="#dfe8ff" ambient="#1c2350" depth={0.6}> ...everything in the scene... </Lit>
export const Lit: React.FC<Partial<LightSpec> & { children: React.ReactNode }> = ({ children, ...spec }) => (
  <LightCtx.Provider value={{ ...useLight(), ...spec }}>{children}</LightCtx.Provider>
);
// Rotate or mirror a group AND keep the light where it is in the world (a plain transform would turn
// the shading with the drawing). Use it for a tilted head, a swinging arm, a part drawn once and mirrored.
export const Tilt: React.FC<{ deg?: number; x?: number; y?: number; flip?: boolean; children: React.ReactNode }> = ({ deg = 0, x = 0, y = 0, flip = false, children }) => {
  const L = useLight(), r = (-deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const fx = L.from[0] * c - L.from[1] * s, fy = L.from[0] * s + L.from[1] * c;
  return (
    <LightCtx.Provider value={{ ...L, from: [flip ? -fx : fx, fy] }}>
      <g transform={`translate(${x} ${y}) rotate(${deg})${flip ? " scale(-1 1)" : ""} translate(${-x} ${-y})`}>{children}</g>
    </LightCtx.Provider>
  );
};

// ── shapes as path strings (what Cel shades) ──
const n1 = (v: number) => Math.round(v * 10) / 10;
export const ell = (cx: number, cy: number, rx: number, ry = rx) => `M ${n1(cx - rx)},${n1(cy)} a ${n1(rx)},${n1(ry)} 0 1,0 ${n1(rx * 2)},0 a ${n1(rx)},${n1(ry)} 0 1,0 ${n1(-rx * 2)},0 Z`;
export const rrect = (x: number, y: number, w: number, h: number, r = 0) => {
  const q = Math.min(r, w / 2, h / 2);
  return `M ${n1(x + q)},${n1(y)} h ${n1(w - 2 * q)} a ${q},${q} 0 0 1 ${q},${q} v ${n1(h - 2 * q)} a ${q},${q} 0 0 1 ${-q},${q} h ${n1(-(w - 2 * q))} a ${q},${q} 0 0 1 ${-q},${-q} v ${n1(-(h - 2 * q))} a ${q},${q} 0 0 1 ${q},${-q} Z`;
};
// A limb: a round-ended stick from a to b, width w1 at a and w2 at b.
export const capsule = (x1: number, y1: number, x2: number, y2: number, w1: number, w2 = w1) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, r1 = w1 / 2, r2 = w2 / 2;
  return `M ${n1(x1 + nx * r1)},${n1(y1 + ny * r1)} L ${n1(x2 + nx * r2)},${n1(y2 + ny * r2)} A ${n1(r2)},${n1(r2)} 0 0 0 ${n1(x2 - nx * r2)},${n1(y2 - ny * r2)} L ${n1(x1 - nx * r1)},${n1(y1 - ny * r1)} A ${n1(r1)},${n1(r1)} 0 0 0 ${n1(x1 + nx * r1)},${n1(y1 + ny * r1)} Z`;
};
// A tail, a scarf, a ribbon: a line through the points that tapers from w1 to w2, round at the tip.
export const ribbon = (pts: [number, number][], w1: number, w2 = w1 * 0.6) => {
  const L: string[] = [], R: string[] = [], last = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, r = lerp(w1, w2, i / last) / 2;
    L.push(`${n1(x - (dy / len) * r)},${n1(y + (dx / len) * r)}`);
    R.unshift(`${n1(x + (dy / len) * r)},${n1(y - (dx / len) * r)}`);
  });
  return `M ${L.join(" L ")} A ${n1(w2 / 2)},${n1(w2 / 2)} 0 0 0 ${R[0]} L ${R.slice(1).join(" L ")} Z`;
};

// ── cel shading: the default way to draw anything ──
// <Cel d={ell(0, -60, 50, 40)} fill="#f39a45" />
// Draws the shape, a shade on the side away from the light, a thin rim on the lit side. Children are
// drawn inside the shape and UNDER the shade (a belly patch, stripes, a logo), so they are lit too.
// `d` is one closed outline that starts with an absolute M (use ell, rrect, capsule, ribbon, or your own).
// offset: how far the shade reaches in, px: about 1/5 of the shape's width (10 a limb, 18 a head, 60 a hill).
const HUGE = "M -30000,-30000 H 30000 V 30000 H -30000 Z ";
export const Cel: React.FC<{ d: string; fill: string; offset?: number; rim?: number; depth?: number; opacity?: number; transform?: string; children?: React.ReactNode }> = ({ d, fill, offset = 12, rim = 3, depth, opacity, transform, children }) => {
  const L = useLight(), id = useUid("c");
  if (L.silhouette) return <path d={d} fill={L.silhouette} transform={transform} />;
  const n = Math.hypot(L.from[0], L.from[1]) || 1, lx = L.from[0] / n, ly = L.from[1] / n, k = depth ?? L.depth;
  return (
    <g transform={transform} opacity={opacity}>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${id})`}>
        {children}
        {offset > 0 && <path d={HUGE + d} fillRule="evenodd" transform={`translate(${n1(lx * offset)} ${n1(ly * offset)})`} fill={mix(L.ambient, "#000000", 0.35)} opacity={k} />}
        {rim > 0 && <path d={HUGE + d} fillRule="evenodd" transform={`translate(${n1(-lx * rim)} ${n1(-ly * rim)})`} fill={L.color} opacity={0.5} />}
      </g>
    </g>
  );
};

// A soft shadow where something touches the ground: it ties a character to the floor. `lift` (px above
// the ground) makes it smaller and fainter during a jump. No filter.
export const ContactShadow: React.FC<{ x: number; y: number; rx: number; ry?: number; lift?: number; opacity?: number }> = ({ x, y, rx, ry = rx * 0.16, lift = 0, opacity = 0.45 }) => {
  const L = useLight(), id = useUid("s"), k = 1 / (1 + lift / 160);
  if (L.silhouette) return null;
  return (
    <>
      <radialGradient id={id}><stop offset="0.35" stopColor={mix(L.ambient, "#000000", 0.55)} stopOpacity={opacity * k} /><stop offset="1" stopColor={mix(L.ambient, "#000000", 0.55)} stopOpacity={0} /></radialGradient>
      <ellipse cx={x} cy={y} rx={rx * (0.6 + 0.4 * k)} ry={ry * (0.6 + 0.4 * k)} fill={`url(#${id})`} />
    </>
  );
};

// The shadow a subject throws on the ground, AWAY from the light. Put it just before the subject with
// the same children; the subject's feet are at (x, y). Children drawn with Cel or the cast become one
// flat shadow colour; raw <path>s keep their own colour, so draw subjects with Cel.
export const CastShadow: React.FC<{ x: number; y: number; from?: [number, number]; length?: number; color?: string; opacity?: number; soft?: number; children: React.ReactNode }> = ({ x, y, from, length = 0.4, color, opacity = 0.3, children }) => {
  const L = useLight(), fr = from ?? L.from, skew = (-Math.atan2(fr[0], Math.abs(fr[1]) + 0.15) * 180) / Math.PI;
  return (
    <LightCtx.Provider value={{ ...L, silhouette: color ?? mix(L.ambient, "#000000", 0.55) }}>
      <g opacity={opacity}><g transform={`translate(${x} ${y}) skewX(${n1(skew)}) scale(1 ${-length}) translate(${-x} ${-y})`}>{children}</g></g>
    </LightCtx.Provider>
  );
};

// A light pool: the patch of floor or wall that a lamp, a window or a screen really lights. Use it for a
// source the story needs. A glow that lights nothing is decoration: leave it out.
export const Pool: React.FC<{ x: number; y: number; rx: number; ry?: number; color?: string; opacity?: number }> = ({ x, y, rx, ry = rx, color, opacity = 0.5 }) => {
  const L = useLight(), id = useUid("p"), c = color ?? L.color;
  if (L.silhouette) return null;
  return (
    <>
      <radialGradient id={id}><stop offset="0" stopColor={c} stopOpacity={opacity} /><stop offset="0.5" stopColor={c} stopOpacity={opacity * 0.35} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id})`} />
    </>
  );
};

// ── the old filter light: at most ONE hero close-up per film ──
// <defs><Light id="lamp" from={[-1, -0.6]} /></defs>  then  <g filter="url(#lamp)"> a character </g>
// Soft rounded shading from an SVG filter. It renders slower than Cel, and slower still as the lit
// shape fills more of the frame, so keep it for one held shot and use Cel everywhere else. Put the filter on the
// group that carries the character's own translate, so the shading travels with the character.
export const Light: React.FC<{
  id: string;
  from: [number, number];
  color?: string;
  shade?: string;
  round?: number; // how round it looks, in px: about 1/6 of the subject's width
  rim?: number; // rim width in px; 0 turns it off
  rimPower?: number; // 0..1
  depth?: number; // 0 barely shaded .. 1 strong
  texture?: number; // 0..1 surface noise; off by default (it reads as blotches on clean shapes)
}> = ({ id, from, color = "#ffd9a0", shade = "#2a2c5a", round = 26, rim = 5, rimPower = 0.85, depth = 0.65, texture = 0 }) => {
  const a = (Math.atan2(from[1], from[0]) * 180) / Math.PI, n = Math.hypot(...from) || 1, dx = (-from[0] / n) * rim, dy = (-from[1] / n) * rim;
  return (
    <filter id={id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation={round} result="h" />
      <feDiffuseLighting in="h" surfaceScale={round * 1.5} diffuseConstant={1.25} lightingColor="#fff" result="lit"><feDistantLight azimuth={a} elevation={42} /></feDiffuseLighting>
      <feGaussianBlur in="lit" stdDeviation={round * 0.4} result="lit2" />
      <feColorMatrix in="lit2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 0 0 0 1.12" result="dark" />
      <feFlood floodColor={shade} floodOpacity={depth} result="sc" />
      <feComposite in="sc" in2="dark" operator="in" result="sh" />
      <feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2" />
      <feBlend in="sh2" in2="SourceGraphic" mode="multiply" result="base" />
      {texture > 0 && <feTurbulence type="fractalNoise" baseFrequency="0.22 0.3" numOctaves={3} seed={7} result="tx" />}
      {texture > 0 && <feColorMatrix in="tx" type="matrix" values={`0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.1  ${1.1 * texture} 0 0 0 ${-0.42 * texture}`} result="tx1" />}
      {texture > 0 && <feComposite in="tx1" in2="SourceAlpha" operator="in" result="tx2" />}
      <feOffset in="SourceAlpha" dx={dx} dy={dy} result="off" />
      <feComposite in="SourceAlpha" in2="off" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation={Math.max(0.6, rim * 0.28)} result="edge2" />
      <feFlood floodColor={color} floodOpacity={rim ? rimPower : 0} result="rc" />
      <feComposite in="rc" in2="edge2" operator="in" result="r1" />
      <feComposite in="r1" in2="SourceAlpha" operator="in" result="r2" />
      <feMerge><feMergeNode in="base" />{texture > 0 && <feMergeNode in="tx2" />}<feMergeNode in="r2" /></feMerge>
    </filter>
  );
};

// ── the camera and depth ──
export type Cam = { cx: number; cy: number; z: number };
const CamCtx = createContext<{ cam: Cam; shake: [number, number] } | null>(null);

// The picture: one <svg> the size of the film, a camera and (optionally) the scene's light.
// The world is drawn in the film's own pixels: on 1080 × 1920 the middle of the world is (540, 960).
// <World cam={S.cam(f)} light={{ from: [0.8, -0.6], ambient: "#1c2350" }}> <Plane depth={8}>…</Plane> … </World>
export const World: React.FC<{ cam?: Cam; shake?: [number, number]; light?: Partial<LightSpec>; background?: string; children: React.ReactNode }> = ({ cam, shake = [0, 0], light, background, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", background }}>
      <CamCtx.Provider value={{ cam: cam ?? { cx: width / 2, cy: height / 2, z: 1 }, shake }}><Lit {...light}>{children}</Lit></CamCtx.Provider>
    </svg>
  );
};

// Draw the world on 4-6 planes. depth 1 = where the actors stand, 3 = far hills, 8 = sky, 0.6 = a branch
// right in front of the lens. Far planes slide and grow less than near ones, so every camera move shows
// depth. Inside <World> a plane needs only its depth. `aperture` blurs a plane that is out of focus with an
// SVG filter, which is slow: give it to ONE foreground plane in a close-up at most. Everywhere else depth
// comes from size, overlap and Air.
export const Plane: React.FC<{ depth: number; cam?: Cam; width?: number; height?: number; world?: [number, number]; focus?: number; aperture?: number; children: React.ReactNode }> = ({ depth, cam, width, height, world, focus = 1, aperture = 0, children }) => {
  const vc = useVideoConfig(), ctx = useContext(CamCtx), w = width ?? vc.width, h = height ?? vc.height, id = useUid("d");
  const c = cam ?? ctx?.cam ?? { cx: w / 2, cy: h / 2, z: 1 }, sh = ctx?.shake ?? [0, 0];
  const [W, H] = world ?? [w, h], cover = Math.max(w / W, h / H), z = Math.pow(c.z, 1 / depth), cx = W / 2 + (c.cx - W / 2) / depth, cy = H / 2 + (c.cy - H / 2) / depth;
  const blur = aperture * Math.abs(1 / focus - 1 / depth) * c.z * cover;
  return (
    <>
      {blur > 0.7 && <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={blur} /></filter>}
      <g filter={blur > 0.7 ? `url(#${id})` : undefined}><g transform={`translate(${w / 2 + sh[0] / depth} ${h / 2 + sh[1] / depth}) scale(${z * cover}) translate(${-cx} ${-cy})`}>{children}</g></g>
    </>
  );
};
// Air between two planes. Put one after each far plane: the far world takes the colour of the sky.
// It is thickest at the horizon (0..1 of the frame height) and clears upward, so it never greys the moon.
export const Air: React.FC<{ color: string; amount?: number; horizon?: number; width?: number; height?: number }> = ({ color, amount = 0.25, horizon = 0.66, width, height }) => {
  const vc = useVideoConfig(), id = useUid("a"), w = width ?? vc.width, h = height ?? vc.height;
  return (
    <>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset={horizon * 0.45} stopColor={color} stopOpacity={0} /><stop offset={horizon} stopColor={color} stopOpacity={amount} /><stop offset="1" stopColor={color} stopOpacity={amount * 0.6} /></linearGradient>
      <rect width={w} height={h} fill={`url(#${id})`} />
    </>
  );
};

// ── film ──
// Wrap the whole picture (not the text). Grain that changes on twos and neither lifts nor darkens the
// frame, light fall-off at the edges, a gentle grade. Never add black bars.
export const FilmFrame: React.FC<{ f: number; width?: number; height?: number; grain?: number; vignette?: number; saturate?: number; contrast?: number; children: React.ReactNode }> = ({ f, width, height, grain = 0.5, vignette = 0.3, saturate = 1, contrast = 1.04, children }) => {
  const vc = useVideoConfig(), id = useUid("g"), w = width ?? vc.width, h = height ?? vc.height, step = Math.floor(f / 2), T = 320;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={saturate === 1 && contrast === 1 ? undefined : { filter: `saturate(${saturate}) contrast(${contrast})` }}>{children}</AbsoluteFill>
      {vignette > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 80% at 50% 48%, transparent 50%, rgba(8,9,24,${vignette}) 112%)` }} />}
      {grain > 0 && (
        <svg width={w} height={h} style={{ position: "absolute", mixBlendMode: "overlay", opacity: grain * 0.55 }}>
          {/* one small tile of noise, repeated and moved every second frame: grey around 50%, so overlay leaves the brightness alone */}
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency={0.7} numOctaves={2} seed={step % 89} stitchTiles="stitch" /><feColorMatrix type="matrix" values="0 1.6 0 0 -0.3  0 1.6 0 0 -0.3  0 1.6 0 0 -0.3  0 0 0 0 1" /></filter>
          <pattern id={id + "t"} width={T} height={T} patternUnits="userSpaceOnUse" patternTransform={`translate(${Math.floor(rnd(`gx${step}`) * T)} ${Math.floor(rnd(`gy${step}`) * T)})`}><rect width={T} height={T} filter={`url(#${id})`} /></pattern>
          <rect width={w} height={h} fill={`url(#${id}t)`} />
        </svg>
      )}
    </AbsoluteFill>
  );
};
