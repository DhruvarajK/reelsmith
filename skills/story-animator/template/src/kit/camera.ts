import { EASE, eio, lerp, ramp } from "./helpers";

// THE CAMERA. A film is a list of shots: where each one starts, what it frames, and at most one move.
// Shots cut hard. See references/cinematography.md.

export type Cam = { cx: number; cy: number; z: number };
export type Box = { x: number; y: number; w: number; h: number }; // a rectangle in world pixels
// What a shot frames: [centreX, centreY, zoom] in world pixels, a Box to fit (a face or a body from the
// cast), or the name of one in the `frames` you pass to shots().
export type Framing = [number, number, number] | Box | string;
type Move = { kind: "push"; by: number } | { kind: "pan"; dx: number; dy: number } | { kind: "to"; frame: Framing; dur: number; delay: number };
// The one move a shot may have. A push or a pan drifts one way for the whole shot (it never comes back).
export const push = (by = 1.06): Move => ({ kind: "push", by }); // 1.06 = end 6% closer; under 1 pulls back
export const pan = (dx: number, dy = 0): Move => ({ kind: "pan", dx, dy }); // world px over the shot
export const to = (frame: Framing, dur = 24, delay = 0): Move => ({ kind: "to", frame, dur, delay }); // travel to another framing
export type Shot = { at: number | string; frame: Framing; move?: Move; focus?: number; fill?: number };

// shots(list, { at: t.at, frames: { head: cat.face, two: [540, 900, 1.2] }, width, height })
//   at     a frame number or a time word ("turn+0.4"); needs `at: t.at` from the clock for words
//   frame  see Framing. A Box is fitted so it fills `fill` of the frame's height (default 0.5: a close-up of a face)
//          and sits a little above the middle, where faces belong
//   focus  the depth of the plane in focus (for a Plane with an aperture)
// Returns cam(f), focus(f), cuts (the frame of every cut) and index(f). Throws when the shots are not in
// time order or a name is unknown. A shot at a beat this variant does not have is skipped.
export const shots = (list: Shot[], o: { at?: (expr: string) => number; frames?: Record<string, Framing>; width: number; height: number; end?: number }) => {
  const frameOf = (fr: Framing, fill = 0.5, d = 0): Cam => {
    if (typeof fr === "string") {
      const hit = o.frames?.[fr];
      if (hit === undefined || d > 4) throw new Error(`Unknown framing "${fr}". Known: ${Object.keys(o.frames ?? {}).join(", ") || "(none: pass frames to shots())"}`);
      return frameOf(hit, fill, d + 1);
    }
    if (Array.isArray(fr)) return { cx: fr[0], cy: fr[1], z: fr[2] };
    const z = Math.min((o.width * Math.min(0.8, fill * 1.1)) / fr.w, (o.height * fill) / fr.h);
    return { cx: fr.x + fr.w / 2, cy: fr.y + fr.h / 2 + (o.height * 0.06) / z, z };
  };
  const rows = list
    .map((s) => {
      if (typeof s.at === "string" && !o.at) throw new Error(`Shot at "${s.at}" needs the clock: pass { at: t.at } to shots()`);
      return { ...s, f: typeof s.at === "number" ? s.at : (o.at as (e: string) => number)(s.at) };
    })
    .filter((s) => Number.isFinite(s.f));
  if (!rows.length) throw new Error("shots() needs at least one shot");
  rows.forEach((s, i) => { if (i && s.f <= rows[i - 1].f) throw new Error(`Shots out of order: "${s.at}" (frame ${s.f}) does not come after "${rows[i - 1].at}" (frame ${rows[i - 1].f})`); });
  const index = (f: number) => { let i = 0; while (i < rows.length - 1 && f >= rows[i + 1].f) i++; return i; };
  const cam = (f: number): Cam => {
    const i = index(f), s = rows[i], a = frameOf(s.frame, s.fill), end = rows[i + 1]?.f ?? o.end ?? s.f + 150, m = s.move;
    if (!m) return a;
    if (m.kind === "to") { const b = frameOf(m.frame, s.fill), u = EASE.move(ramp(f, s.f + m.delay, s.f + m.delay + m.dur)); return { cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)) }; }
    const u = ramp(f, s.f, end);
    return m.kind === "push" ? { ...a, z: a.z * Math.pow(m.by, u) } : { ...a, cx: a.cx + m.dx * u, cy: a.cy + m.dy * u };
  };
  return { cam, index, focus: (f: number) => rows[index(f)].focus ?? 1, cuts: rows.slice(1).map((s) => s.f), since: (f: number) => f - rows[index(f)].f };
};

// ── the older keyframe camera (films made before shots()) ──
export type CamKey = [number, number, number, number]; // frame, centreX, centreY, zoom
export const camera = (f: number, keys: CamKey[]): Cam => {
  for (let k = 0; k < keys.length - 1; k++) {
    const [f0, x0, y0, z0] = keys[k], [f1, x1, y1, z1] = keys[k + 1];
    if (f <= f1) {
      const t = eio(ramp(f, f0, f1));
      return { cx: lerp(x0, x1, t), cy: lerp(y0, y1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)) };
    }
  }
  const [, x, y, z] = keys[keys.length - 1];
  return { cx: x, cy: y, z };
};
// A 1920 × 1080 world scaled to cover another shape (older story films).
export const worldTransform = (cam: Cam, width: number, height: number) => {
  const cover = Math.max(width / 1920, height / 1080);
  return `translate(${width / 2} ${height / 2}) scale(${cam.z * cover}) translate(${-cam.cx} ${-cam.cy})`;
};
