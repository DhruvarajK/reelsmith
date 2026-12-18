import * as THREE from "three";
import { person } from "./cine/cast";
import { ball, blinkAt, block, cable, eye, lumpMesh, post, Rig, turned } from "./cine/clay";
import { lamp, sized, Stage, sun } from "./cine/film";
import { clamp01, hash, keys, lerp, ramp, smooth, V3 } from "./cine/math";
import { MAT } from "./cine/surface";

// BREKKO 3D. One bedroom before dawn, one clock (the ad's own seconds), every shot a lens on it.
// Bed along z, headboard at z = -1.15. Priya lies on her back, head on the pillow at z ≈ -0.76.
// Her right (-x) is the nightstand with the alarm clock and a wall lamp; the window is on the +x wall.
// Brekko stands on the floor past the foot of the bed at +x. Every event time comes from `E`
// (beats.json + the voice timings, in seconds), so each hook variant re-times itself.
export type Events = Record<string, number | null>;
const NEVER = 1e5;

// ── little helpers ──
const canvasTex = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { c, g: c.getContext("2d")!, tex };
};
// seven-segment digits, so the clock looks like a clock and needs no font
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
const digit = (g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, on: string, off: string) => {
  const t = w * 0.2, s = SEG[ch] ?? "";
  const bar = (k: string, bx: number, by: number, bw: number, bh: number) => { g.fillStyle = s.includes(k) ? on : off; g.beginPath(); g.roundRect(bx, by, bw, bh, t * 0.45); g.fill(); };
  bar("a", x + t * 0.6, y, w - t * 1.2, t); bar("g", x + t * 0.6, y + h / 2 - t / 2, w - t * 1.2, t); bar("d", x + t * 0.6, y + h - t, w - t * 1.2, t);
  bar("f", x, y + t * 0.6, t, h / 2 - t * 0.9); bar("b", x + w - t, y + t * 0.6, t, h / 2 - t * 0.9);
  bar("e", x, y + h / 2 + t * 0.3, t, h / 2 - t * 0.9); bar("c", x + w - t, y + h / 2 + t * 0.3, t, h / 2 - t * 0.9);
};

export const world = async (E: Events, variant: string, o: { center?: V3; radius?: number; haze?: number } = {}): Promise<Omit<Stage, "lens">> => {
  const e = (k: string) => E[k] ?? NEVER;
  const scene = new THREE.Scene();
  const marks: [string, number][] = [];
  const sect = (n: string) => marks.push([n, scene.children.length]);

  sect("room");
  // ── the room ──
  const wall = MAT.plaster("#7d8a93", { second: "#66727c", mottle: 0.35 });
  const floorMat = MAT.wood("#6a4a33", { size: [0.6, 0.03, 0.05], second: "#4b3222", mottle: 0.55, coat: 0.15 });
  scene.add(block([5, 0.1, 6], floorMat, [0.2, -0.05, 1.3], 0.004));
  scene.add(block([5, 2.8, 0.1], wall, [0.2, 1.4, -1.3])); // back wall
  scene.add(block([0.1, 2.8, 6], wall, [-2.1, 1.4, 1.3])); // left wall
  // the window wall (+x) with a hole: z -0.9..0.4, y 0.95..2.05
  const WX = 1.75;
  scene.add(block([0.12, 0.95, 6], wall, [WX, 0.475, 1.3]), block([0.12, 0.75, 6], wall, [WX, 2.425, 1.3]),
    block([0.12, 1.1, 0.4], wall, [WX, 1.5, -1.1]), block([0.12, 1.1, 3.9], wall, [WX, 1.5, 2.35]));
  const frameMat = MAT.paint("#d8d2c4");
  scene.add(block([0.16, 0.06, 1.36], frameMat, [WX, 0.93, -0.25]), block([0.14, 1.1, 0.05], frameMat, [WX, 1.5, -0.25]), block([0.14, 0.05, 1.3], frameMat, [WX, 1.5, -0.25]));
  // curtains, pulled back
  const curtain = MAT.wool("#8a6f8f", { second: "#5d4863", mottle: 0.5, size: [0.02, 0.4, 0.02] });
  for (const z of [-0.98, 0.5]) scene.add(lumpMesh([0, 1, 2, 3].map((i) => ({ at: [WX - 0.12, 1.25, z + (i - 1.5) * 0.06] as V3, r: [0.05, 0.95, 0.05] as V3 })), curtain, 0.02));
  // a rug, a picture frame, a plant: things that make it someone's room
  scene.add(lumpMesh([{ at: [0.7, 0.0, 1.5], r: [0.95, 0.012, 0.7] }], MAT.wool("#b3563d", { second: "#7c3326", mottle: 0.6, size: 0.05 }), 0.02));
  const pic = new THREE.Group();
  pic.add(block([0.42, 0.32, 0.03], MAT.wood("#3a2a1f"), [0, 0, 0]), block([0.34, 0.24, 0.01], MAT.paint("#c9a46a", { second: "#5f7f8c", mottle: 0.9, size: 0.06 }), [0, 0, 0.017]));
  pic.position.set(0.05, 1.62, -1.24);
  scene.add(pic);

  sect("bed");
  // ── the bed ──
  const bedWood = MAT.wood("#8a5a3a", { second: "#5c3a24" });
  scene.add(block([1.34, 0.3, 2.1], bedWood, [0, 0.2, -0.1], 0.02));
  scene.add(block([1.26, 0.22, 2.02], MAT.wool("#e7e1d6", { mottle: 0.1 }), [0, 0.44, -0.11], 0.05)); // mattress, top y 0.55
  scene.add(block([1.42, 1.12, 0.14], MAT.wool("#5e7a8a", { second: "#4a6372", size: 0.02 }), [0, 0.6, -1.17], 0.06)); // padded headboard, top y 1.16
  scene.add(lumpMesh([{ at: [-0.02, 0.6, -0.87], r: [0.36, 0.075, 0.17] }, { at: [0.12, 0.62, -0.85], r: [0.2, 0.07, 0.15] }], MAT.wool("#f1ece2", { mottle: 0.15 }), 0.015)); // pillow

  sect("priya");
  // ── Priya ──
  const P = person({ skin: "#a86f4c", iris: "#2e1a10", eyeSize: 1.06, nose: 0.4, cheeks: 0.7, chin: 0.4, age: 0.05, belly: 0.25,
    hair: { color: "#0b0706", style: "curly" }, brow: "#140c08", top: { color: "#8d7ca8", kind: "jumper" }, legs: "#5b4d73" });
  const pivot = new THREE.Group(); // at her hips, so she can sit up
  pivot.position.set(0, 0.69, 0.0);
  P.root.position.set(0, -0.56, 0);
  pivot.add(P.root);
  scene.add(pivot);
  // hair spread on the pillow, around the head
  const hairMat = MAT.wool("#0b0706", { sheen: 0.3, size: 0.01, bump: 0.003 });
  scene.add(lumpMesh(Array.from({ length: 9 }, (_, i) => { const a = -1.3 + i * 0.33; return { at: [Math.sin(a) * 0.2, 0.68, -0.88 - Math.cos(a) * 0.07] as V3, r: [0.08, 0.035, 0.06] as V3 }; }), hairMat, 0.012));
  // the duvet: the legs part stays, the chest part rides with her when she sits up
  const duvet = MAT.wool("#d9a95b", { second: "#b07f3c", mottle: 0.45, size: [0.04, 0.04, 0.3], bump: 0.004 });
  scene.add(lumpMesh([
    { at: [0, 0.59, 0.32], r: [0.66, 0.07, 0.66] }, { at: [0, 0.66, 0.3], r: [0.26, 0.1, 0.62] },
    { at: [0.06, 0.66, 0.78], r: [0.22, 0.12, 0.14] }, // feet
    { at: [0.66, 0.42, 0.25], r: [0.04, 0.16, 0.7] }, { at: [-0.66, 0.42, 0.25], r: [0.04, 0.16, 0.7] },
  ], duvet, 0.02));
  const upper = lumpMesh([
    { at: [0, -0.06, -0.18], r: [0.62, 0.075, 0.24] }, { at: [0, 0.0, -0.18], r: [0.3, 0.12, 0.26] },
    { at: [-0.58, -0.04, -0.4], to: [0.58, -0.04, -0.4], r: 0.065, r1: 0.065 }, // the folded edge
  ], duvet, 0.02);
  upper.position.set(0, 0, 0);
  pivot.add(upper);

  sect("stand");
  // ── the nightstand, the clock, the mug ──
  const NS: V3 = [-0.98, 0.55, -0.86];
  scene.add(block([0.5, 0.55, 0.44], MAT.wood("#6e4b33", { second: "#4a301f" }), [NS[0], 0.275, NS[2]], 0.015));
  scene.add(block([0.42, 0.04, 0.02], MAT.metal("#b08a52"), [NS[0], 0.42, NS[2] + 0.225], 0.008)); // drawer pull
  // the alarm clock: a dark rounded box, red digits on its face (+z)
  const clock = new THREE.Group();
  const face = canvasTex(512, 256);
  const faceMat = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: face.tex, emissiveIntensity: 2.2, roughness: 0.25 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), faceMat);
  scr.position.set(0, 0.06, 0.0435);
  clock.add(block([0.2, 0.11, 0.085], MAT.paint("#1d2226", { rough: 0.5 }), [0, 0.06, 0], 0.02), scr, block([0.06, 0.012, 0.03], MAT.metal("#9a9a98"), [0, 0.12, 0], 0.005));
  const clockGlow = sized(new THREE.PointLight("#ff4a2a", 0.05, 0, 2), 0.06);
  clock.add(clockGlow);
  clockGlow.position.set(0, 0.06, 0.08);
  scene.add(clock);
  let shown = "";
  const drawClock = (h: number, m: number, s: number, showSec: boolean) => {
    const k = `${h}:${m}:${showSec ? s : ""}`;
    if (k === shown) return;
    shown = k;
    const g = face.g;
    g.fillStyle = "#070303"; g.fillRect(0, 0, 512, 256);
    const on = "#ff3b22", off = "#1c0805", hs = String(h), ms = String(m).padStart(2, "0"), ss = String(s).padStart(2, "0");
    const colon = (x: number, y: number, H: number, r: number) => { g.fillStyle = on; g.beginPath(); g.arc(x, y + H * 0.32, r, 0, 7); g.arc(x, y + H * 0.7, r, 0, 7); g.fill(); };
    if (showSec) {
      // h:mm:ss, every digit the same size so the seconds (the joke) read; no ghost leading 8
      const W = 70, H = 150, y = 44, gap = 14;
      let x = 24;
      for (const c of hs) { digit(g, c, x, y, W, H, on, off); x += W + gap; }
      colon(x + 2, y, H, 8); x += 26;
      digit(g, ms[0], x, y, W, H, on, off); x += W + gap; digit(g, ms[1], x, y, W, H, on, off); x += W + gap;
      colon(x + 2, y, H, 8); x += 26;
      digit(g, ss[0], x, y, W, H, on, off); x += W + gap; digit(g, ss[1], x, y, W, H, on, off);
    } else {
      const W = 92, H = 176, y = 40, gap = 16;
      let x = 64;
      if (hs.length === 1) { digit(g, "8", x, y, W, H, off, off); } else digit(g, hs[0], x, y, W, H, on, off);
      x += W + gap; digit(g, hs[hs.length - 1], x, y, W, H, on, off); x += W + gap;
      colon(x + 8, y, H, 9); x += 30;
      digit(g, ms[0], x, y, W, H, on, off); x += W + gap; digit(g, ms[1], x, y, W, H, on, off);
    }
    g.fillStyle = "#ff3b22"; g.font = "bold 26px Helvetica, Arial"; g.fillText("AL", 470, 236);
    face.tex.needsUpdate = true;
  };
  const mug = new THREE.Group();
  mug.add(turned([[0.0, 0], [0.038, 0], [0.041, 0.01], [0.041, 0.095], [0.037, 0.095], [0.035, 0.012], [0, 0.012]], MAT.paint("#e8dcc4", { second: "#cbb894", mottle: 0.3 })),
    turned([[0, 0.07], [0.035, 0.07], [0.035, 0.074], [0, 0.074]], MAT.paint("#3a2214", { coat: 0.9 })),
    cable([[0.04, 0.075, 0], [0.068, 0.07, 0], [0.07, 0.04, 0], [0.04, 0.03, 0]], 0.007, MAT.paint("#e8dcc4")));
  scene.add(mug);
  const shards = Array.from({ length: 6 }, (_, i) => { const s = block([0.03 + hash(i, 1) * 0.03, 0.012, 0.025 + hash(i, 2) * 0.02], MAT.paint("#e8dcc4"), [0, 0, 0], 0.004); s.visible = false; scene.add(s); return s; });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 40), MAT.paint("#2a160c", { coat: 1, rough: 0.1 }));
  puddle.rotation.x = -Math.PI / 2; puddle.receiveShadow = true; puddle.visible = false;
  scene.add(puddle);

  sect("lamp");
  // the wall lamp over the nightstand: the warm pool of light the night scenes live in
  const shade = turned([[0.05, 0], [0.11, -0.16], [0.105, -0.165], [0.045, -0.005]], MAT.paper("#e9d3a8", { glow: "#ffb35a", glowPower: 0.9 }));
  shade.position.set(-0.95, 1.42, -1.13);
  scene.add(shade, post(0.012, 0.18, MAT.metal("#8a6a3a"), [-0.95, 1.47, -1.2]), ball(0.028, MAT.light("#ffd59a", 14), [-0.95, 1.36, -1.13]));
  const lampKey = lamp("#ffb46a", 7, [-0.92, 1.36, -1.1], [-0.25, 0.7, -0.6], 62, 0.07, 8);
  lampKey.penumbra = 0.9;
  scene.add(lampKey, lampKey.target);
  sect("dawn");
  // pre-dawn blue through the window
  const dawn = lamp("#7f9ccc", 14, [3.4, 2.3, -0.2], [0, 0.6, -0.2], 38, 0.8, 12);
  dawn.penumbra = 1;
  scene.add(dawn, dawn.target);
  sect("sun");
  // sunrise: the light that changes the story
  const sunL = sun("#ffb36b", 0, [1, 0.42, 0.28], 1.2, [0.3, 0.6, 0], 3.5);
  scene.add(sunL, sunL.target);

  sect("brekko");
  // ── Brekko ──
  const BK = new THREE.Group();
  const teal = MAT.paint("#19b3a6", { second: "#12938a", mottle: 0.25, coat: 0.6 }), ink = MAT.paint("#0d3b3a", { coat: 0.4 });
  BK.add(block([0.27, 0.035, 0.3], ink, [0, 0.0175, 0], 0.012));
  BK.add(block([0.22, 0.25, 0.2], teal, [0, 0.16, -0.02], 0.055));
  // the hopper: clear, with kibble, and a lid
  BK.add(turned([[0.075, 0], [0.085, 0.02], [0.085, 0.11], [0.08, 0.115], [0, 0.115]], MAT.glass("#bfd6d3", { rough: 0.05 }), [0, 0.285, -0.03]));
  BK.add(turned([[0, 0], [0.09, 0], [0.092, 0.012], [0.085, 0.03], [0, 0.034]], ink, [0, 0.4, -0.03]));
  const kib = MAT.clay("#8a5228", { second: "#5a3216", mottle: 0.5, size: 0.01 });
  for (let i = 0; i < 26; i++) BK.add(ball(0.011, kib, [(hash(i, 1) - 0.5) * 0.11, 0.3 + hash(i, 2) * 0.05, -0.03 + (hash(i, 3) - 0.5) * 0.11]));
  // the screen on its face
  const bscr = canvasTex(512, 256);
  const bMat = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: bscr.tex, emissiveIntensity: 0, roughness: 0.2, toneMapped: true });
  const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), bMat);
  bPlane.position.set(0, 0.22, 0.0845);
  BK.add(block([0.14, 0.075, 0.01], MAT.glass("#071615"), [0, 0.22, 0.077], 0.006), bPlane);
  // the wordmark, under the screen
  await document.fonts.load("700 120px Fredoka").catch(() => null);
  const mark = canvasTex(512, 128);
  mark.g.fillStyle = "#ffffff"; mark.g.font = "700 104px Fredoka, Helvetica, Arial"; mark.g.textAlign = "center"; mark.g.textBaseline = "middle"; mark.g.fillText("brekko", 256, 70);
  mark.tex.needsUpdate = true;
  const markM = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.0325), new THREE.MeshStandardMaterial({ map: mark.tex, transparent: true, alphaTest: 0.4, roughness: 0.35 }));
  markM.position.set(0, 0.145, 0.081);
  BK.add(markM);
  // the chute and the bowl
  BK.add(block([0.08, 0.03, 0.05], MAT.paint("#0a1f1e"), [0, 0.085, 0.085], 0.01));
  const bowl = turned([[0, 0.004], [0.07, 0.004], [0.085, 0.045], [0.078, 0.047], [0.062, 0.012], [0, 0.012]], MAT.paint("#ffd23f", { second: "#e8b820", coat: 0.8 }), [0, 0, 0.17]);
  BK.add(bowl);
  const pour = Array.from({ length: 30 }, (_, i) => { const b = ball(0.011, kib, [0, 0, 0]); b.visible = false; BK.add(b); return b; });
  const status = ball(0.008, MAT.light("#ffd23f", 0), [0.085, 0.27, 0.075]);
  BK.add(status);
  const bGlow = sized(new THREE.PointLight("#7fe8dc", 0, 0, 2), 0.05);
  bGlow.position.set(0, 0.22, 0.2);
  BK.add(bGlow);
  BK.position.set(1.05, 0, 1.3);
  BK.rotation.y = -0.55; // its face turns toward the foot of the bed
  scene.add(BK);
  let bShown = "";
  const drawBrekko = (txt: string) => {
    if (txt === bShown) return;
    bShown = txt;
    const g = bscr.g;
    g.fillStyle = "#041211"; g.fillRect(0, 0, 512, 256);
    if (txt) {
      const [h, m] = txt.split(":");
      let x = 96;
      digit(g, h, x, 50, 76, 150, "#8ff5ea", "#0a2624"); x += 96;
      g.fillStyle = "#8ff5ea"; g.beginPath(); g.arc(x + 6, 100, 9, 0, 7); g.arc(x + 6, 160, 9, 0, 7); g.fill(); x += 26;
      digit(g, m[0], x, 50, 76, 150, "#8ff5ea", "#0a2624"); x += 96; digit(g, m[1], x, 50, 76, 150, "#8ff5ea", "#0a2624");
    }
    bscr.tex.needsUpdate = true;
  };

  sect("cat");
  // ── Miso ──
  const cat = new Rig({
    body: { at: [0, 0.2, -0.04] }, chest: { at: [0, 0.21, 0.08], parent: "body" }, head: { at: [0, 0.27, 0.15], parent: "chest" },
    tail1: { at: [0, 0.22, -0.16], parent: "body" }, tail2: { at: [0, 0.22, -0.27], parent: "tail1" }, tail3: { at: [0, 0.22, -0.37], parent: "tail2" },
    legFL: { at: [0.045, 0.18, 0.1], parent: "chest" }, pawFL: { at: [0.045, 0.035, 0.11], parent: "legFL" },
    legFR: { at: [-0.045, 0.18, 0.1], parent: "chest" }, pawFR: { at: [-0.045, 0.035, 0.11], parent: "legFR" },
    legBL: { at: [0.052, 0.18, -0.12], parent: "body" }, pawBL: { at: [0.05, 0.035, -0.12], parent: "legBL" },
    legBR: { at: [-0.052, 0.18, -0.12], parent: "body" }, pawBR: { at: [-0.05, 0.035, -0.12], parent: "legBR" },
  });
  const W = "#efe3cf", G = "#c8732c";
  cat.sculpt([
    { bone: "body", at: [0, 0.2, -0.05], r: [0.075, 0.078, 0.13] },
    { bone: "chest", at: [0, 0.205, 0.07], r: [0.07, 0.08, 0.075] },
    { bone: "chest", at: [0, 0.175, 0.125], r: [0.045, 0.058, 0.035], color: W, blend: 0.025 },
    { bone: "head", at: [0, 0.3, 0.19], r: [0.07, 0.062, 0.062] },
    { bone: "head", at: [0.033, 0.28, 0.215], r: 0.04 }, { bone: "head", at: [-0.033, 0.28, 0.215], r: 0.04 },
    { bone: "head", at: [0, 0.272, 0.245], r: [0.032, 0.022, 0.026], color: W, blend: 0.02 },
    { bone: "head", at: [0.042, 0.33, 0.18], to: [0.056, 0.4, 0.172], r: 0.028, r1: 0.004, blend: 0.015 },
    { bone: "head", at: [-0.042, 0.33, 0.18], to: [-0.056, 0.4, 0.172], r: 0.028, r1: 0.004, blend: 0.015 },
    ...[1, -1].flatMap((s) => {
      const S = s > 0 ? "L" : "R";
      return [
        { bone: `legF${S}`, at: [s * 0.045, 0.18, 0.1] as V3, to: [s * 0.045, 0.04, 0.11] as V3, r: 0.027, r1: 0.022 },
        { bone: `pawF${S}`, at: [s * 0.045, 0.022, 0.122] as V3, r: [0.024, 0.019, 0.03] as V3, color: W, blend: 0.02 },
        { bone: `legB${S}`, at: [s * 0.055, 0.16, -0.1] as V3, r: [0.036, 0.056, 0.058] as V3 },
        { bone: `legB${S}`, at: [s * 0.052, 0.13, -0.12] as V3, to: [s * 0.05, 0.04, -0.12] as V3, r: 0.026, r1: 0.021 },
        { bone: `pawB${S}`, at: [s * 0.05, 0.02, -0.11] as V3, r: [0.023, 0.018, 0.032] as V3, color: W, blend: 0.02 },
      ];
    }),
    { bone: "tail1", at: [0, 0.22, -0.16], to: [0, 0.22, -0.27], r: 0.024, r1: 0.021 },
    { bone: "tail2", at: [0, 0.22, -0.27], to: [0, 0.22, -0.37], r: 0.021, r1: 0.019 },
    { bone: "tail3", at: [0, 0.22, -0.37], to: [0, 0.22, -0.44], r: 0.019, r1: 0.014, color: W },
  ], MAT.felt(G, { second: "#9a4f1c", mottle: 0.75, size: [0.03, 0.012, 0.03], sheen: 0.9, bump: 0.002 }), 0.009);
  const lid = MAT.felt(G, { sheen: 0.9 });
  const catEyes = [1, -1].map((s) => { const ey = cat.hang("head", eye(0.021, "#b5c93c", lid, "#f2ecd8"), [s * 0.031, 0.305, 0.234]); ey.rotation.y = s * 0.3; return ey; });
  cat.hang("head", ball(0.0065, MAT.skin("#c9626a", { rough: 0.35 }), [0, 0.0, 0.0]), [0, 0.284, 0.263]);
  const dark = MAT.felt("#3a1e12");
  cat.hang("head", cable([[-0.017, 0.268, 0.258], [-0.008, 0.263, 0.265], [0, 0.27, 0.267], [0.008, 0.263, 0.265], [0.017, 0.268, 0.258]], 0.0017, dark, 16), [0, 0, 0]);
  // inner ears and a tabby M on the forehead
  cat.sculpt([1, -1].map((s) => ({ bone: "head", at: [s * 0.044, 0.338, 0.19] as V3, to: [s * 0.053, 0.385, 0.183] as V3, r: 0.016, r1: 0.003, blend: 0.006 })), MAT.felt("#e59a8f", { sheen: 0.8 }), 0.006);
  cat.sculpt([-0.022, 0, 0.022].map((x) => ({ bone: "head", at: [x, 0.33, 0.233] as V3, to: [x * 1.2, 0.355, 0.22] as V3, r: 0.006, r1: 0.004, blend: 0.004 })), MAT.felt("#8a4418"), 0.004);
  const whisk = MAT.paint("#f4efe6", { rough: 0.3 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) cat.hang("head", cable([[s * 0.022, 0.276 - i * 0.006, 0.262], [s * 0.07, 0.282 - i * 0.012, 0.265], [s * 0.115, 0.284 - i * 0.022, 0.25]], 0.0009, whisk, 8), [0, 0, 0]);
  scene.add(cat.root);

  type CatPose = { at: V3; yaw: number; lower?: number; pitch?: number; tuck?: number; pawR?: number; pawL?: number; swipe?: number; nod?: number; turn?: number; tilt?: number; tailUp?: number; swish?: number; wiggle?: number; run?: number; reach?: number; eyes?: [number, number]; open?: number };
  const poseCat = (t: number, p: CatPose) => {
    cat.root.position.set(...p.at);
    cat.root.rotation.set(0, p.yaw, 0);
    const pitch = p.pitch ?? 0, tuck = p.tuck ?? 0, run = p.run ?? -1, breath = Math.sin(t * 4.1) * 0.8;
    const gal = run >= 0 ? Math.sin(run * Math.PI * 2) : 0, reach = p.reach ?? 0;
    const wg = (p.wiggle ?? 0) * Math.sin(t * 11) * 3; // hips swing, the head stays on target
    cat.pose("body", pitch + gal * 6 - reach * 4, wg, 0, [0, -(p.lower ?? 0) + breath * 0.001, 0]);
    cat.pose("chest", breath * 0.6, -wg, 0);
    cat.pose("head", (p.nod ?? 0) - pitch * 0.85, p.turn ?? 0, p.tilt ?? 0);
    // front legs: stay vertical whatever the body does; tuck folds them back under the chest
    const fl = -pitch + tuck * 88 + gal * 45 - reach * 60, k = clamp01(-pitch / 40);
    const reachDown: V3 = [0, -0.06 * k, 0.035 * k]; // a sitting cat's front legs reach the floor
    cat.pose("legFL", fl - (p.pawL ?? 0) * 85, 0, 0, reachDown);
    cat.pose("legFR", fl - (p.pawR ?? 0) * 70, 0, -(p.swipe ?? 0) * 55, reachDown);
    cat.pose("pawFL", -tuck * 30 + (p.pawL ?? 0) * 40, 0, 0);
    cat.pose("pawFR", -tuck * 30 + (p.pawR ?? 0) * 40, 0, 0);
    // back legs: in a sit they ride with the pitched body (haunches forward); tucked they fold forward
    const bl = -tuck * 85 - gal * 50 + reach * 55;
    cat.pose("legBL", bl, 0, 0);
    cat.pose("legBR", bl, 0, 0);
    const sw = p.swish ?? 0.3, up = p.tailUp ?? 0.4;
    cat.pose("tail1", -pitch * 0.5 + up * 40 - 20, Math.sin(t * 1.7) * 25 * sw, 0);
    cat.pose("tail2", up * 30, Math.sin(t * 1.7 - 0.7) * 30 * sw, 0);
    cat.pose("tail3", up * 25, Math.sin(t * 1.7 - 1.4) * 35 * sw, 0);
    const j = Math.floor(t * 1.6), jx = Math.sin(j * 12.9) * 0.05;
    catEyes.forEach((ey) => ey.set((p.eyes?.[0] ?? 0) + jx, p.eyes?.[1] ?? 0, p.open ?? 0.9, 0, 0));
  };
  const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const hop = (a: V3, b: V3, u: number, h: number): V3 => { const q = lerp3(a, b, smooth(u)); q[1] += Math.sin(Math.PI * u) * h; return q; };

  // places
  const FACE: V3 = [0, 0.96, -0.8]; // a loaf on Priya's face (root of the cat)
  const BESIDE: V3 = [0.31, 0.6, -0.8]; // on the pillow by her head // on the bed at her left shoulder, facing her (yaw -90°)
  const STAND: V3 = [NS[0] - 0.08, NS[1], NS[2] - 0.02]; // on the nightstand, side-on, facing +x
  const HEAD_BOARD: V3 = [0.16, 1.16, -1.15]; // crouched on the headboard
  const FEET: V3 = [0.12, 0.7, 0.62]; // asleep on her feet
  const BOWL: V3 = [BK.position.x - 0.03 + Math.sin(-0.55) * 0.42, 0, BK.position.z + Math.cos(-0.55) * 0.42]; // in front of the bowl
  const BOWL_YAW = -0.55 + Math.PI;

  sect("end");
  const SKIP = typeof location !== "undefined" ? (new URLSearchParams(location.search).get("skip") ?? "").split(",") : [];
  const kill: THREE.Object3D[] = [];
  marks.forEach(([n, i], k) => { if (SKIP.includes(n) && k + 1 < marks.length) kill.push(...scene.children.slice(i, marks[k + 1][1])); });
  kill.forEach((o) => scene.remove(o));
  const update = (t: number) => {
    // ───── which scene are we in ─────
    const tMon = e("mon"), tTue = e("tue"), tWed = e("wed"), tThen = e("then"), tNom = e("nom"), tSun = e("sunrise"), tHop = e("hop");
    // ── Priya ──
    let rise = 0;
    const pz = { turn: 0, nod: -6, tilt: 0, open: 0, eyes: [0, 0] as [number, number], brow: 0, worry: 0, smile: 0.05, mouth: 0, armL: [0, 6, 10] as [number, number, number], armR: [0, 6, 10] as [number, number, number], squint: 0 };
    const jolt = (at: number) => { const u = t - at; return u < 0 ? 0 : u < 0.12 ? u / 0.12 : Math.max(0, 1 - (u - 0.12) / 1.6); };
    if (t < tMon) {
      if (variant === "A") {
        const fl = clamp01((t - e("aFlail") + 0.7) / 0.2);
        const wave = (s: number) => Math.sin(t * 17 + s) * 28;
        pz.armL = [95 + wave(0) * fl, 30 + wave(1.3) * 0.6, 40 + wave(2) * 0.8]; pz.armR = [95 + wave(2.2) * fl, 30 + wave(0.4) * 0.6, 40 + wave(1) * 0.8];
        pz.mouth = 0.5; pz.brow = 0.6; pz.open = 1;
      } else if (variant === "B") {
        const j = jolt(e("crashB"));
        rise = 56 * clamp01((t - e("crashB")) / 0.18);
        pz.open = j > 0 ? 1.08 : 0; pz.brow = j > 0 ? 1 : 0; pz.mouth = j > 0 ? 0.6 : 0; pz.nod = -6 + rise * 0.25; pz.eyes = [0, 0.1];
        pz.armL = [20 * clamp01(j * 3), 30, 60]; pz.armR = [20 * clamp01(j * 3), 30, 60];
      } else {
        const hit = t >= e("landC");
        pz.open = hit ? 1 : 0; pz.mouth = hit ? 0.5 : 0; pz.brow = hit ? 0.7 : 0;
        const fl = hit ? 1 : 0, wave = (s: number) => Math.sin(t * 17 + s) * 28;
        pz.armL = [fl * (95 + wave(0)), 6 + fl * 25, 10 + fl * 40]; pz.armR = [fl * (95 + wave(2.2)), 6 + fl * 25, 10 + fl * 40];
      }
    } else if (t < tTue) {
      // the paw: she frowns in her sleep, then one grumpy eye
      const g = e("grumpy");
      pz.worry = keys(t, [[e("boop1"), 0], [e("boop1") + 0.1, -0.5]]); pz.smile = keys(t, [[e("boop1"), 0.05], [e("boop1") + 0.2, -0.4]]);
      pz.open = keys(t, [[g, 0], [g + 0.12, 0.42]]); pz.squint = 0.5; pz.eyes = [0.5, -0.2]; pz.turn = keys(t, [[g - 0.2, 0], [g + 0.2, 14]]);
    } else if (t < tWed) {
      const j = jolt(e("crash"));
      rise = 14 * j; pz.open = j > 0 ? 1.05 * Math.min(1, j * 4) : 0; pz.brow = j; pz.mouth = j * 0.45; pz.turn = -18 * j;
    } else if (t < tThen) {
      const s = e("sit");
      const fl = clamp01((t - s) / 0.15), wave = (k: number) => Math.sin(t * 17 + k) * 26;
      pz.armL = [fl * (92 + wave(0)), 6 + fl * 26, 10 + fl * 40]; pz.armR = [fl * (92 + wave(2.2)), 6 + fl * 26, 10 + fl * 40];
      pz.open = fl; pz.brow = fl * 0.7; pz.mouth = fl * 0.5;
    } else if (t < tSun) {
      pz.smile = 0.15; pz.turn = 8;
    } else {
      // morning: asleep, smiling; at "mostly" she peeks at the cat and smiles wider
      const pk = e("plop") + 0.35;
      pz.smile = keys(t, [[tSun, 0.15], [tSun + 1.2, 0.5], [pk, 0.5], [pk + 0.4, 0.85]]);
      pz.turn = keys(t, [[tSun, 8], [pk - 0.2, 8], [pk + 0.3, 22]]);
      pz.open = keys(t, [[pk, 0], [pk + 0.2, 0.32]]); pz.eyes = [0.6, -0.3]; pz.squint = 0.6;
    }
    pivot.rotation.x = THREE.MathUtils.degToRad(-80 + rise);
    P.act(t, pz as never, 2);

    // ── the clock ──
    let hh = 5, mm = 0, ss = 0, sec = false;
    if (variant === "C" && t < tMon) {
      sec = true;
      if (t < e("five")) { hh = 4; mm = 59; ss = t < e("sec58") ? 57 : t < e("sec59") ? 58 : 59; }
    } else if (t < tMon) { hh = 4; mm = 59; ss = 0; }
    if (t >= tSun) { const u = clamp01((t - tSun - 0.3) / 0.6); const tot = Math.round(lerp(300, 450, u)); hh = Math.floor(tot / 60); mm = tot % 60; }
    drawClock(hh, mm, ss, sec);
    // where the clock is: on the nightstand; in hook B it is nudged off the edge
    const cBase: V3 = variant === "B" ? [NS[0] + 0.1, NS[1], NS[2] + 0.13] : variant === "C" && t < tMon ? [-0.2, 1.16, -1.14] : [NS[0] - 0.13, NS[1], NS[2] + 0.12];
    let cpos: V3 = cBase, crot = 0;
    if (variant === "B" && t < tMon) {
      const n1 = e("nudge1"), n2 = e("nudge2"), tip = e("tip"), crash = e("crashB");
      const slide = keys(t, [[n1, 0], [n1 + 0.12, 0.06], [n2, 0.06], [n2 + 0.12, 0.12], [tip, 0.12], [tip + 0.2, 0.16]]);
      cpos = [cBase[0], cBase[1], cBase[2] + slide];
      crot = 0;
      if (t > tip) { const u = clamp01((t - tip) / Math.max(0.1, crash - tip)); crot = u * 1.6; cpos = [cBase[0], lerp(cBase[1], 0.0, u * u), cBase[2] + 0.16 + u * 0.18]; }
    }
    clock.position.set(...cpos);
    clock.rotation.set(crot, variant === "C" && t < tMon ? -0.45 : -0.35, 0);
    clockGlow.intensity = 0.06;

    // ── the mug (Tuesday) ──
    const mBase: V3 = [NS[0] + 0.1, NS[1], NS[2] + 0.13];
    const push = e("push"), fall = e("fall"), crash = e("crash");
    let mp: V3 = mBase, mr = 0;
    const inTue = t >= tTue && t < tWed;
    mug.visible = (t >= tTue && t < crash) || t < tTue;
    if (inTue) {
      const sl = keys(t, [[push, 0], [fall, 0.1]]);
      mp = [mBase[0], mBase[1], mBase[2] + sl];
      if (t > fall) { const u = clamp01((t - fall) / Math.max(0.1, crash - fall)); mp = [mBase[0], lerp(mBase[1], 0.0, u * u), mBase[2] + 0.1 + u * 0.12]; mr = u * 2.2; }
    }
    if (variant === "B" && t < tMon) mug.position.set(NS[0] - 0.16, NS[1], NS[2] + 0.1); else mug.position.set(...mp);
    mug.rotation.set(mr, 0.6, 0);
    const broke = t >= crash && t < tWed;
    shards.forEach((s, i) => { s.visible = broke; const a = i * 1.1 + 0.3, r = 0.06 + hash(i, 5) * 0.12; s.position.set(mBase[0] + Math.cos(a) * r, 0.006, mBase[2] + 0.24 + Math.sin(a) * r); s.rotation.set(0, a * 2, 0); });
    puddle.visible = broke; puddle.position.set(mBase[0], 0.002, mBase[2] + 0.26); puddle.scale.setScalar(0.04 + 0.1 * clamp01((t - crash) / 0.6));

    // ── Brekko ──
    const ding = e("ding"), rev = e("reveal"), pourT = e("pour");
    const awake = t >= rev ? clamp01((t - rev) / 0.35) : 0;
    bMat.emissiveIntensity = 0.75 * awake;
    drawBrekko(t >= ding ? "5:00" : t >= rev ? "4:59" : "");
    (status.material as THREE.MeshPhysicalMaterial).emissiveIntensity = t >= ding ? 6 + 3 * Math.sin(t * 9) : 1.5 * awake;
    bGlow.intensity = 0.12 * awake;
    pour.forEach((b, i) => {
      const t0 = pourT + i * 0.045, u = (t - t0) / 0.32;
      b.visible = t >= t0;
      if (!b.visible) return;
      const land: V3 = [(hash(i, 7) - 0.5) * 0.08, 0.02 + (i / 30) * 0.02, 0.17 + (hash(i, 8) - 0.5) * 0.07];
      b.position.set(...(u < 1 ? lerp3([0, 0.08, 0.1], land, u).map((v, k) => (k === 1 ? lerp(0.08, land[1], u * u) : v)) as V3 : land));
    });

    // ── sunrise ──
    const sunU = smooth(ramp(t, tSun - 0.1, tSun + 1.6));
    sunL.intensity = 5.5 * sunU;
    dawn.intensity = 14 * (1 - 0.6 * sunU);
    lampKey.intensity = 7 * (1 - 0.7 * sunU);

    // ───── Miso ─────
    let cp: CatPose;
    if (t < tMon) {
      if (variant === "A") cp = { at: FACE, yaw: 0.46, lower: 0.1, tuck: 1, nod: 6, open: 0.95, eyes: [0, -0.1], tailUp: 0.2, swish: 0.6 };
      else if (variant === "B") {
        const n1 = e("nudge1"), n2 = e("nudge2"), tip = e("tip");
        const paw = Math.max(keys(t, [[n1 - 0.15, 0.55], [n1, 0.75], [n1 + 0.15, 0.55]]), keys(t, [[n2 - 0.15, 0.55], [n2, 0.8], [n2 + 0.15, 0.55]]), keys(t, [[tip - 0.15, 0.55], [tip, 0.9], [tip + 0.3, 0.3]]));
        cp = { at: STAND, yaw: Math.PI / 2, pawR: paw * 0.5, swipe: paw, turn: -68, nod: 4, open: 1.05, eyes: [-0.35, 0.05], tailUp: 0.5, swish: 0.4 };
      } else {
        const f5 = e("five"), land = e("landC"), lu = clamp01((t - e("launch")) / Math.max(0.1, land - e("launch")));
        if (t < e("launch")) cp = { at: HEAD_BOARD, yaw: -0.8, lower: 0.06, tuck: 0.35, wiggle: t > f5 - 1.2 ? 1 : 0.35, nod: 12, turn: -10, open: 1.1, eyes: [-0.1, -0.1], tailUp: 0.1, swish: 1.2 };
        else if (lu < 1) cp = { at: hop(HEAD_BOARD, FACE, lu, 0.12), yaw: 0, reach: 1, nod: 10, open: 1.1, tailUp: 0.6 };
        else cp = { at: FACE, yaw: 0.3, lower: 0.1, tuck: 1, nod: 6, open: 0.95, tailUp: 0.2, swish: 0.6 };
      }
    } else if (t < tTue) {
      const b = (k: string) => keys(t, [[e(k) - 0.16, 0], [e(k) - 0.06, 1], [e(k) + 0.08, 0.2]]);
      const paw = Math.max(b("boop1"), b("boop2"), b("boop3"), keys(t, [[tMon, 0], [e("boop1") - 0.3, 0.2]]) * (t < e("boop1") ? 1 : 0));
      cp = { at: BESIDE, yaw: -Math.PI / 2, pawR: paw, nod: 14, tilt: keys(t, [[e("boop3"), 0], [e("boop3") + 0.3, 14]]), open: 1, eyes: [0.1, -0.3], tailUp: 0.5 };
    } else if (t < tWed) {
      const paw = keys(t, [[push - 0.3, 0.4], [push, 0.7], [fall, 0.95], [fall + 0.25, 0.4]]);
      cp = { at: STAND, yaw: Math.PI / 2, pawR: paw * 0.45, swipe: paw, nod: 4, turn: keys(t, [[fall + 0.1, -68], [fall + 0.35, -30], [crash + 0.3, -30], [crash + 0.6, -68]]), open: 1.05, eyes: [keys(t, [[fall, -0.35], [fall + 0.15, 0.2], [crash + 0.3, 0.2], [crash + 0.6, -0.35]]), keys(t, [[fall, 0.05], [fall + 0.15, -0.7], [crash + 0.4, -0.7], [crash + 0.6, 0.05]])], tailUp: 0.5 };
    } else if (t < tThen) {
      const s = e("sit"), u = clamp01((t - (s - 0.4)) / 0.4);
      if (t < s - 0.4) cp = { at: BESIDE, yaw: -Math.PI / 2, lower: 0.04, nod: 10, open: 1, eyes: [0, -0.3], wiggle: 0.6 };
      else if (u < 1) cp = { at: hop(BESIDE, FACE, u, 0.18), yaw: lerp(-Math.PI / 2, 0, u), reach: 1, open: 1 };
      else cp = { at: FACE, yaw: 0, lower: 0.1, tuck: 1, nod: 4, open: 0.7, eyes: [0, -0.2], tailUp: 0.2, swish: 0.8 };
    } else if (t < tNom) {
      const perk = e("perk"), zoom = e("zoom"), land = e("land");
      if (t < perk) cp = { at: FEET, yaw: 0.4, lower: 0.1, tuck: 1, nod: 28, open: 0.05, tailUp: 0, swish: 0.1 };
      else if (t < zoom) cp = { at: FEET, yaw: 0.4, lower: 0.07, tuck: 0.7, nod: keys(t, [[perk, 28], [perk + 0.12, -12]]), turn: keys(t, [[perk + 0.1, 0], [perk + 0.3, 30]]), open: keys(t, [[perk, 0.05], [perk + 0.08, 1.15]]), eyes: [0.4, -0.1], tailUp: 0.9 };
      else {
        const u = clamp01((t - zoom) / Math.max(0.1, land - zoom));
        cp = u < 1 ? { at: hop(FEET, BOWL, u, 0.22), yaw: lerp(0.4, BOWL_YAW, smooth(u)), reach: 1 - Math.abs(u - 0.5) * 2, run: u * 2.5, open: 1.1, tailUp: 0.8 }
          : { at: BOWL, yaw: BOWL_YAW, pitch: 0, lower: 0.02, nod: 40, open: 0.9, eyes: [0, -0.6], tailUp: 0.9, swish: 0.6 };
      }
    } else if (t < tHop) {
      const bob = Math.max(0, Math.sin((t - tNom) * 9)) * 10;
      cp = { at: BOWL, yaw: BOWL_YAW, lower: 0.03, pitch: 6, nod: 48 + bob, open: 0.55, eyes: [0, -0.7], tailUp: 0.95, swish: 0.4 };
    } else {
      const plop = e("plop"), u = clamp01((t - tHop) / Math.max(0.1, plop - tHop));
      const CURL: V3 = [0.1, 0.8, 0.02]; // on her tummy
      cp = u < 1 ? { at: hop([0.8, 0, 0.45], CURL, u, 0.35), yaw: lerp(-1.6, 2.6, u), reach: 1 - u, open: 1 }
        : { at: CURL, yaw: 2.6, lower: 0.1, tuck: 1, nod: 30, turn: -20, open: keys(t, [[plop + 0.3, 1], [plop + 0.9, 0.08]]), tailUp: 0, swish: 0.15 };
    }
    poseCat(t, cp);
  };

  return {
    scene,
    sky: {
      // night outside: deep blue through the window (+x), almost nothing from elsewhere
      radiance: ([x, y]) => (x > 0.35 ? [0.035 + 0.02 * y, 0.05 + 0.03 * y, 0.11 + 0.05 * y] : [0.006, 0.007, 0.011]),
      center: o.center ?? [0, 0.8, -0.6], radius: o.radius ?? 2.6, bounce: [0.03, 0.025, 0.022],
    },
    haze: { density: o.haze ?? 0.03, far: 7, forward: 0.5 },
    update,
  };
};
// blinks, for use by shots that need them
export { blinkAt };
