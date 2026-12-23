import { drift, lerp, mix3, ramp, smoother, V3 } from "./math";

// The lens, in the units a camera crew uses. Focal length is on a full-frame (36 mm wide) sensor:
//   24-28 wide, the place dwarfs the subject · 35-40 the eye · 50-65 a person · 85-135 a face, a detail
export type Lens = {
  pos: V3; // where the camera stands, in metres
  look: V3; // what it points at
  mm: number; // focal length
  focus?: V3 | number; // what is sharp: a point, or a distance in metres (default: `look`)
  fstop?: number; // 1.4 very shallow · 2.8 · 5.6 · 11 everything sharp. Default 2.8
  roll?: number; // degrees
};

export type LensKey = { t: number; ease?: (t: number) => number } & Partial<Lens>;

// Camera moves as keys. Anything left out of a key keeps its last value, so a move only states what
// changes. Hold still by simply not writing a second key: most shots in real films do not move.
export const operate = (t: number, ks: [LensKey & Lens, ...LensKey[]]): Required<Lens> => {
  const full: (Required<Lens> & { t: number; ease: (t: number) => number })[] = [];
  let prev: Required<Lens> | null = null, own = false; // own = the focus was stated, so it does not follow `look`
  for (const k of ks) {
    const look: V3 = k.look ?? prev!.look;
    const cur: Required<Lens> = {
      pos: k.pos ?? prev!.pos, look, mm: k.mm ?? prev!.mm,
      focus: k.focus ?? (prev && (own || !k.look) ? prev.focus : look),
      fstop: k.fstop ?? prev?.fstop ?? 2.8, roll: k.roll ?? prev?.roll ?? 0,
    };
    if (k.focus !== undefined) own = true;
    full.push({ ...cur, t: k.t, ease: k.ease ?? smoother });
    prev = cur;
  }
  if (t <= full[0].t) return full[0];
  for (let i = 1; i < full.length; i++) {
    const a = full[i - 1], b = full[i];
    if (t > b.t) continue;
    const u = b.ease(ramp(t, a.t, b.t));
    // a point and a distance are mixed as distances, so a rack focus between them is smooth too
    const far = (f: V3 | number, p: V3) => (typeof f === "number" ? f : Math.hypot(f[0] - p[0], f[1] - p[1], f[2] - p[2]));
    const focus = Array.isArray(a.focus) && Array.isArray(b.focus) ? mix3(a.focus, b.focus, u) : lerp(far(a.focus, a.pos), far(b.focus, b.pos), u);
    return { pos: mix3(a.pos, b.pos, u), look: mix3(a.look, b.look, u), mm: Math.exp(lerp(Math.log(a.mm), Math.log(b.mm), u)), focus, fstop: lerp(a.fstop, b.fstop, u), roll: lerp(a.roll, b.roll, u) };
  }
  return full[full.length - 1];
};

// A camera on a shoulder: slow weight shifts plus a little breath. amount 1 is a calm operator, 2-3 is
// tense. Use it on a shot that has a reason to feel watched; a tripod is the default.
export const handheld = (l: Required<Lens>, t: number, amount = 1, seed = 1): Required<Lens> => {
  const d = Math.hypot(l.pos[0] - l.look[0], l.pos[1] - l.look[1], l.pos[2] - l.look[2]);
  const a = 0.006 * d * amount * (50 / l.mm);
  const n = (s: number, hz: number) => drift(t * hz, seed * 100 + s);
  return {
    ...l,
    pos: [l.pos[0] + a * 0.6 * n(1, 0.5), l.pos[1] + a * 0.5 * n(2, 0.6), l.pos[2] + a * 0.4 * n(3, 0.4)],
    look: [l.look[0] + a * (n(4, 0.7) + 0.25 * n(5, 2.3)), l.look[1] + a * (0.8 * n(6, 0.8) + 0.25 * n(7, 2.6)), l.look[2]],
    roll: l.roll + 0.18 * amount * n(8, 0.45),
  };
};
