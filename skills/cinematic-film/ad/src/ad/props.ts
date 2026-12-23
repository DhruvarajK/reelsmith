import * as THREE from "three";
import { staticFile } from "remotion";
import { block, post } from "../cine/clay";
import { MAT } from "../cine/surface";
import type { V3 } from "../cine/math";
import { BRAND } from "../brand";
import { FONT, fontReady } from "./font";

// The product, as things you can hold. Screens are drawn on a canvas once and switched (never redrawn per frame).
export { BRAND };
type G = CanvasRenderingContext2D;
export type Draw = (g: G, w: number, h: number) => void;

export const canvasTex = async (w: number, h: number, draw: Draw) => {
  await fontReady;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
export const imageTex = async (file: string) => { const t = await new THREE.TextureLoader().loadAsync(staticFile(file)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Drawing helpers for the product's screens, in the brand's colours (src/brand.ts): paper ground, rounded cards, a deep
// header, the accent for the ONE button. Few words, big type: a screen is read in 2 seconds on a phone.
export const ui = {
  text: (g: G, s: string, x: number, y: number, px: number, o: { color?: string; weight?: number; align?: CanvasTextAlign; max?: number } = {}) => {
    g.font = `${o.weight ?? 500} ${px}px ${FONT}`; g.fillStyle = o.color ?? BRAND.ink; g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic";
    if (!o.max) { g.fillText(s, x, y); return y; }
    let line = "", yy = y; // wraps, returns the last baseline
    for (const w of s.split(" ")) { if (line && g.measureText(`${line} ${w}`).width > o.max) { g.fillText(line, x, yy); line = w; yy += px * 1.22; } else line = line ? `${line} ${w}` : w; }
    g.fillText(line, x, yy); return yy;
  },
  box: (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } },
  pill: (g: G, s: string, x: number, y: number, px: number, fill: string, color: string, weight = 600) => { g.font = `${weight} ${px}px ${FONT}`; const w = g.measureText(s).width + px * 1.5; ui.box(g, x, y, w, px * 1.9, px, fill); ui.text(g, s, x + px * 0.75, y + px * 1.3, px, { color, weight }); return w; },
  tick: (g: G, x: number, y: number, r: number, color = BRAND.ok) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = r * 0.24; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - r * 0.42, y + r * 0.04); g.lineTo(x - r * 0.1, y + r * 0.36); g.lineTo(x + r * 0.46, y - r * 0.32); g.stroke(); },
  lock: (g: G, x: number, y: number, s: number, color = BRAND.bad) => { g.strokeStyle = color; g.lineWidth = s * 0.17; g.beginPath(); g.arc(x, y - s * 0.15, s * 0.32, Math.PI, 0); g.stroke(); ui.box(g, x - s * 0.5, y - s * 0.15, s, s * 0.78, s * 0.14, color); },
  /** App page, 1080 x 2400: deep-coloured header with a small line and a big heading. Content starts about y 480. */
  phone: (g: G, small: string, title: string) => {
    g.fillStyle = BRAND.paper; g.fillRect(0, 0, 1080, 2400); g.fillStyle = BRAND.deep; g.fillRect(0, 0, 1080, 400);
    ui.text(g, "9:41", 80, 90, 44, { weight: 600, color: "#fff" }); ui.box(g, 930, 56, 70, 36, 10, "#fff");
    ui.text(g, small, 60, 215, 50, { color: BRAND.soft, weight: 600 }); ui.text(g, title, 60, 325, 96, { weight: 700, max: 960, color: "#fff" });
  },
  /** A chat page: back arrow, round avatar with the first letter, name, a small line. Bubbles start about y 440. */
  chat: (g: G, name: string, status = "", clock = "11:47") => {
    g.fillStyle = BRAND.wall; g.fillRect(0, 0, 1080, 2400); g.fillStyle = BRAND.deep; g.fillRect(0, 0, 1080, 380);
    ui.text(g, clock, 80, 90, 44, { weight: 600, color: "#fff" }); ui.box(g, 930, 56, 70, 36, 10, "#fff");
    g.beginPath(); g.arc(130, 250, 78, 0, 7); g.fillStyle = BRAND.soft; g.fill(); ui.text(g, name[0], 130, 280, 88, { weight: 700, align: "center", color: BRAND.deep });
    ui.text(g, name, 245, status ? 240 : 282, 84, { weight: 700, color: "#fff" }); if (status) ui.text(g, status, 245, 310, 48, { color: BRAND.soft, weight: 500 });
  },
  /** One chat bubble with wrapped text. `mine` = the business side (brand tint, right). Returns the y just below it. `by` adds a small sender line in the brand colour (the product's name). */
  bubble: (g: G, s: string, y: number, o: { mine?: boolean; px?: number; by?: string; time?: string; ticks?: boolean; w?: number } = {}) => {
    const px = o.px ?? 74, pad = px * 0.55, maxW = (o.w ?? 860) - pad * 2; g.font = `550 ${px}px ${FONT}`;
    const rows: string[] = []; for (const w of s.split(" ")) { const l = rows[rows.length - 1]; if (l !== undefined && g.measureText(`${l} ${w}`).width <= maxW) rows[rows.length - 1] = `${l} ${w}`; else rows.push(w); }
    let tw = Math.max(...rows.map((r) => g.measureText(r).width)); if (o.by) { g.font = `750 ${px * 0.62}px ${FONT}`; tw = Math.max(tw, g.measureText(o.by).width); }
    const foot = o.time || o.ticks ? px * 0.7 : 0, top = o.by ? px * 0.85 : 0, W = Math.max(tw + pad * 2, foot ? px * 4 : 0), H = rows.length * px * 1.22 + pad * 1.5 + foot + top, x = o.mine ? 1040 - W : 40;
    g.save(); g.shadowColor = "rgba(20,19,15,.18)"; g.shadowBlur = 10; g.shadowOffsetY = 5; ui.box(g, x, y, W, H, 38, o.mine ? BRAND.bubble : "#ffffff"); g.restore();
    if (o.by) ui.text(g, o.by, x + pad, y + pad + px * 0.42, px * 0.62, { weight: 750, color: BRAND.ok });
    rows.forEach((r, i) => ui.text(g, r, x + pad, y + pad * 0.7 + top + px * (0.92 + i * 1.22), px, { weight: 550 }));
    if (o.time) ui.text(g, o.time, x + W - pad - (o.ticks ? px * 0.95 : 0), y + H - pad * 0.7, px * 0.5, { color: BRAND.muted, align: "right" });
    if (o.ticks) { g.strokeStyle = "#2f9bd8"; g.lineWidth = px * 0.075; g.lineCap = g.lineJoin = "round"; for (const d of [0, px * 0.24]) { const a = x + W - pad - px * 0.72 + d, b = y + H - pad * 0.7 - px * 0.16; g.beginPath(); g.moveTo(a, b); g.lineTo(a + px * 0.13, b + px * 0.14); g.lineTo(a + px * 0.42, b - px * 0.24); g.stroke(); } }
    return y + H + 34;
  },
  /** The one wide button, in the accent. `down` = pressed. */
  button: (g: G, s: string, x: number, y: number, w: number, h = 170, down = false) => { ui.box(g, x, y, w, h, h / 2, down ? new THREE.Color(BRAND.accent).multiplyScalar(0.78).getStyle() : BRAND.accent); ui.text(g, s, x + w / 2, y + h * 0.66, h * 0.48, { align: "center", weight: 750, color: "#fff" }); },
  card: (g: G, x: number, y: number, w: number, h: number) => ui.box(g, x, y, w, h, 44, BRAND.card, BRAND.line),
};

/** A flat lit screen (wall display, laptop, clock). `show(i)` switches pictures, `power(0..1+)` is brightness. */
export const panel = async (w: number, h: number, draws: (Draw | string)[], px = 1024) => {
  const tex = await Promise.all(draws.map((d) => (typeof d === "string" ? imageTex(d) : canvasTex(px, Math.round((px * h) / w), d))));
  const mat = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: tex[0], emissiveIntensity: 1, roughness: 0.3 });
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(new THREE.PlaneGeometry(w, h), mat);
  return { mesh, mat, show: (i: number) => { mat.emissiveMap = tex[Math.max(0, Math.min(tex.length - 1, i))]; }, power: (p: number) => { mat.emissiveIntensity = p; } };
};

/** The phone. Local space: screen faces +z, top is +y, centre at the origin; real size x `size` (1 = 7.6 x 16.4 cm).
 *  screens: canvas painters (1080 x 2400) or picture files in public/. */
export const phone = async (screens: (Draw | string)[], size = 1.3) => {
  const W = 0.076 * size, H = 0.164 * size, root = new THREE.Group();
  root.add(block([W, H, 0.0085 * size], MAT.paint("#101114", { rough: 0.25 }), [0, 0, 0], 0.01 * size));
  const p = await panel(W * 0.93, H * 0.965, screens, 1080);
  // rounded screen corners
  const r = W * 0.1, a = (W * 0.93) / 2, b = (H * 0.965) / 2, s = new THREE.Shape();
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new THREE.ShapeGeometry(s, 8), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + a) / (2 * a), (pos.getY(i) + b) / (2 * b));
  p.mesh.geometry = geo; p.mesh.position.z = 0.0046 * size;
  root.add(p.mesh);
  return { root, show: p.show, power: p.power, W, H };
};

/** A laptop, open, screen facing +z. Hinge at the origin on the desk. */
export const laptop = async (screens: (Draw | string)[], w = 0.36, open = 105) => {
  const root = new THREE.Group(), grey = MAT.metal("#8d9096", { rough: 0.45 }), lid = new THREE.Group(), h = w * 0.64;
  root.add(block([w, 0.014, h], grey, [0, 0.007, h / 2], 0.006), block([w * 0.88, 0.003, h * 0.5], MAT.felt("#17181a"), [0, 0.0145, h * 0.36], 0.002));
  const p = await panel(w * 0.94, h * 0.9, screens, 1280);
  p.mesh.position.set(0, h / 2, 0.005); lid.add(block([w, h, 0.008], grey, [0, h / 2, 0], 0.004), p.mesh);
  lid.position.y = 0.012; lid.rotation.x = -((open - 90) * Math.PI) / 180; root.add(lid);
  return { root, lid, show: p.show, power: p.power };
};

/** A ceiling lamp on a wire: cone shade with a glowing bulb. Hangs down from `root`; swing it by rotating root. */
export const hangingLamp = (drop = 0.8, shade = "#1f3a34", power = 40) => {
  const root = new THREE.Group(), cone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.17, 0.14, 40, 1, true), MAT.paint(shade)); (cone.material as THREE.Material).side = THREE.DoubleSide;
  cone.position.y = -drop; cone.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), MAT.light("#ffd9a0", power)); bulb.position.y = -drop - 0.045;
  root.add(post(0.004, drop, MAT.felt("#111"), [0, -drop / 2, 0]), cone, bulb);
  return { root, bulbAt: [0, -drop - 0.06, 0] as V3 };
};
