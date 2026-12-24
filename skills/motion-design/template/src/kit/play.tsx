import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, When } from "./base";
import { Captions, captionsW, List, listW, Mark, markW, Quote, quoteW, Title, titleW, Versus, versusW } from "./more";
import { Kind, Opt, PUSH, safe, Scene, shape, Slot, slots, Style } from "./plan";
import { Bars, barsW, Clip, clipW, Count, countW, Demo, demoW, Say, sayW, Strip, stripW, Typed, typeW } from "./scenes";
import { DUR, EASE, fr, ramp } from "./time";

// Every kind: what draws it, and when its moments fall (frames from the start of its content).
const KINDS: Record<Exclude<Kind, "own">, [React.FC<any>, (s: any, c: C) => When]> = {
  say: [Say, sayW], type: [Typed, typeW], clip: [Clip, clipW], count: [Count, countW], strip: [Strip, stripW], bars: [Bars, barsW], demo: [Demo, demoW], mark: [Mark, markW],
  title: [Title, titleW], list: [List, listW], quote: [Quote, quoteW], versus: [Versus, versusW], captions: [Captions, captionsW],
};
export const KIND_NAMES = [...Object.keys(KINDS), "own"];

// The film as a list of timed scenes. Everything that needs a time reads it from here: the player, the
// marks for sound, the frames worth looking at.
export type Timed = Slot & { land: number; settled: number; ev: Record<string, number> };
let memo: { key: unknown[]; v: Timed[] } | null = null;
export const timeline = (scenes: Scene[], fps: number, opt: Opt = {}): Timed[] => {
  const key = [scenes, fps, opt.bpm, opt.snap, opt.energy];
  if (memo && memo.key.every((x, i) => x === key[i])) return memo.v;
  const v = slots(scenes, fps, opt).map((o): Timed => {
    const w: When = o.s.kind === "own" ? { land: DUR.m, settled: DUR.l } : KINDS[o.s.kind]?.[1](o.s, { end: o.end, out: o.out, fps }) ?? { land: 0, settled: 0 };
    const own = Object.fromEntries(Object.entries(o.s.marks ?? {}).map(([k, x]) => [k, Math.round(x * fps)])), last = Math.max(0, o.end - 1), cap = (x: number) => Math.max(0, Math.min(last, Math.round(x)));
    const { land = w.land, settled = Math.max(w.settled, land), ...rest } = own;
    return { ...o, land: cap(land), settled: cap(settled), ev: Object.fromEntries(Object.entries({ ...w.ev, ...rest }).map(([k, x]) => [k, cap(x)])) };
  });
  memo = { key, v };
  return v;
};

const DIR: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const LAG = 0.1; // how far what is on a pushed ground trails behind it
const BLEED = (s: Scene) => s.kind === "own" || (s.kind === "clip" && s.open === "full") || (s.kind === "captions" && !!s.src);
// How fast the frame is travelling at this instant, in px a frame: [x, y]. Zero except inside a push.
export const travel = (tl: Timed[], f: number, W: number, H: number): [number, number] => {
  const o = tl.find((x) => PUSH.includes(x.enter) && f >= x.from && f < x.from + x.T);
  if (!o) return [0, 0];
  const v = EASE.heavy(ramp(f - o.from + 0.5, 0, o.T)) - EASE.heavy(ramp(f - o.from - 0.5, 0, o.T)), d = DIR[o.enter];
  return [Math.abs(d[0] * v * W), Math.abs(d[1] * v * H)];
};

// Two scenes are one space: when the next one pushes in, this one is pushed out by the same move, and what
// stands on each ground trails it a little. A plate wipes over the last scene behind an edge of colour.
export const Play: React.FC<{ slot: Timed; style: Style; prev?: Timed; next?: Timed }> = ({ slot: o, style, prev, next }) => {
  const f = useCurrentFrame(), { width: W, height: H, fps } = useVideoConfig(), s = o.s;
  const st = { ...style, ground: s.ground ?? style.ground, ink: s.ink ?? style.ink }, e = o.enter;
  const a = e === "cut" ? 1 : EASE.heavy(ramp(f, 0, o.T)), push = next && PUSH.includes(next.enter) ? EASE.heavy(ramp(f, o.len, o.len + next.T)) : 0;
  const d = DIR[e] ?? [0, 0], n = next ? DIR[next.enter] ?? [0, 0] : [0, 0], x = -d[0] * (1 - a) * W + n[0] * push * W, y = -d[1] * (1 - a) * H + n[1] * push * H;
  const lag = BLEED(s) ? [0, 0] : [-(d[0] * (1 - a) + n[0] * push) * W * LAG, -(d[1] * (1 - a) + n[1] * push) * H * LAG];
  const sb = safe(W, H, style.margin), m = sb.x, bleed = BLEED(s), area = bleed ? { left: 0, top: 0, W, H } : { left: 0, top: sb.y - m, W: sb.w + 2 * m, H: sb.h + 2 * m };
  const local = f - o.c0, props = { f: local, W: area.W, H: area.H, m, end: o.end, out: o.out, fps, box: bleed ? sb : { x: m, y: m, w: sb.w, h: sb.h } };
  const K = s.kind === "own" ? null : KINDS[s.kind]?.[0], lead = e === "plate" ? EASE.heavy(ramp(f + fr(3), 0, o.T)) : 1;
  return (
    <>
      {e === "plate" && a < 1 && <AbsoluteFill style={{ background: st.ground === style.accent ? st.ink : style.accent, clipPath: `inset(0 ${(1 - lead) * 100}% 0 0)` }} />}
      <AbsoluteFill style={{ transform: x || y ? `translate(${x}px, ${y}px)` : undefined, background: st.ground, color: st.ink, overflow: "hidden", clipPath: e === "plate" && a < 1 ? `inset(0 ${(1 - a) * 100}% 0 0)` : undefined }}>
        <div style={{ position: "absolute", left: area.left, top: area.top, width: area.W, height: area.H, transform: lag[0] || lag[1] ? `translate(${lag[0]}px, ${lag[1]}px)` : undefined }}>
          {s.kind === "own" ? <s.render {...props} style={st} /> : K && <K {...props} s={s} st={st} prev={prev?.s} />}
        </div>
      </AbsoluteFill>
    </>
  );
};
export const phone = (W: number, H: number) => shape(W, H) === "9:16";
