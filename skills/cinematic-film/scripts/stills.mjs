#!/usr/bin/env node
// Look at frames without rendering the film: one bundle, ONE browser, every frame, one contact sheet.
// Run inside a film project:
//   node <skill>/scripts/stills.mjs [options] <frame | seconds"s" | time word> ...
//   node stills.mjs 0 120 2.5s turn turn+0.4          -> out/sheet.jpg
// Time words: start, end, a voiced line (<line>, <line>.e = its end), a beat from beats.json, or a mark the
// film publishes (motion-design: "3" = scene 3, "3.land"), each with +s/-s.
//   --auto     the frames the film itself suggests (motion-design: every scene mid-move and settled)
//   --marks    write out/marks.json (every time word in seconds) and stop: the sound tool reads it
// Options: --comp Film   composition id (default: the first one)
//          --samples 12  3D films: exposures per frame (default 12 here; the render uses 24)
//          --scale 0.5   size of each still (default 0.5; 1 with --full)
//          --full        keep full-size PNGs in out/stills/ for a close look (no sheet shrink)
//          --cols 4      tiles per row      --out out/sheet.jpg      --props '{"k":1}'
//          --fresh       bundle again even if no source file changed
//          --pairs       for every time given, also the frame 0.2 s before and after (to judge a cut or a move)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd(), req = createRequire(path.join(cwd, "package.json"));
const need = (m) => { try { return req(m); } catch { console.error(`Run this inside a film project after npm install (missing ${m}).`); process.exit(1); } };
const { bundle } = need("@remotion/bundler"), { openBrowser, getCompositions, renderFrames } = need("@remotion/renderer");

const o = { comp: "", samples: "", scale: "", cols: "4", out: "out/sheet.jpg", props: "{}" }, flags = new Set(), times = [];
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) {
  if (a[i].startsWith("--")) { const k = a[i].slice(2); if (k in o) o[k] = a[++i]; else flags.add(k); } else times.push(a[i]);
}

// newest source file vs the last bundle: bundle only when something changed
const newest = (p) => { let m = 0; if (!fs.existsSync(p)) return 0; const s = fs.statSync(p); if (!s.isDirectory()) return s.mtimeMs; for (const f of fs.readdirSync(p)) m = Math.max(m, newest(path.join(p, f))); return m; };
const B = path.join(cwd, "out/bundle"), stamp = path.join(B, ".built");
const src = Math.max(...["src", "public", "beats.json", "package.json", "remotion.config.ts"].map((p) => newest(path.join(cwd, p))));
const t0 = Date.now();
if (flags.has("fresh") || !fs.existsSync(stamp) || fs.statSync(stamp).mtimeMs < src) {
  const entry = ["src/index.ts", "src/index.tsx"].map((p) => path.join(cwd, p)).find((p) => fs.existsSync(p));
  await bundle({ entryPoint: entry, outDir: B, publicDir: path.join(cwd, "public") });
  fs.writeFileSync(stamp, "");
}
const tB = Date.now();

const three = !!(JSON.parse(fs.readFileSync(path.join(cwd, "package.json"), "utf8")).dependencies ?? {}).three;
const full = flags.has("full"), scale = Number(o.scale || (full ? 1 : 0.5));
// 3D films: the camera itself shoots at the still's size (res), not at full size shrunk afterwards
const inputProps = { ...(three ? { samples: Number(o.samples || 12), res: scale } : {}), ...JSON.parse(o.props) };
const browser = await openBrowser("chrome", { chromiumOptions: three ? { gl: "angle" } : {}, forceDeviceScaleFactor: scale });
try {
  const comps = await getCompositions(B, { inputProps, puppeteerInstance: browser, timeoutInMilliseconds: 180000 });
  const comp = o.comp ? comps.find((c) => c.id === o.comp) : comps[0];
  if (!comp) throw new Error(`No composition "${o.comp}". There are: ${comps.map((c) => c.id).join(", ")}`);

  // time words (the same grammar as src/timeline.ts)
  const rd = (p) => (fs.existsSync(path.join(cwd, p)) ? JSON.parse(fs.readFileSync(path.join(cwd, p), "utf8")) : null);
  const TL = rd("src/timeline.json"), BE = rd("beats.json") ?? { beats: {} };
  const rows = TL ? TL.main ?? TL[comp.id.split("-")[1]] ?? Object.values(TL)[0] : [], off = BE.voice_start_s ?? 0;
  const L = Object.fromEntries((Array.isArray(rows) ? rows : []).map((r) => [r.k, r])), total = comp.durationInFrames / comp.fps;
  const MK = comp.defaultProps?.marks ?? {}, AUTO = comp.defaultProps?.sheet ?? [];
  const at = (x, d = 0) => {
    const m = String(x).match(/^([A-Za-z0-9_]+)(\.[A-Za-z]+)?([+-]\d*\.?\d+)?$/);
    if (!m || d > 9) throw new Error(`Bad time "${x}"`);
    const n = m[1], plus = parseFloat(m[3] ?? "0"), b = (BE.beats ?? {})[n];
    if (n === "start") return plus; if (n === "end") return total + plus;
    const mk = MK[n + (m[2] ?? "")] ?? (m[2] ? undefined : MK[n]);
    if (typeof mk === "number") return mk + plus;
    if (L[n] && (!m[2] || m[2] === ".e")) return L[n][m[2] ? "e" : "s"] + off + plus;
    if (b === undefined || m[2]) throw new Error(`Unknown time "${x}". Known: start end ${[...Object.keys(MK), ...Object.keys(L), ...Object.keys(BE.beats ?? {})].join(" ")}`);
    return (typeof b === "number" ? b : typeof b === "string" ? at(b, d + 1) : at(b[comp.id.split("-")[1]] ?? Object.values(b)[0], d + 1)) + plus;
  };
  if (flags.has("marks")) {
    const all = { start: 0, end: total };
    for (const k of Object.keys(L)) { all[k] = at(k); all[k + ".e"] = at(k + ".e"); }
    for (const k of Object.keys(BE.beats ?? {})) all[k] = at(k);
    for (const [k, v] of Object.entries(MK)) if (typeof v === "number") all[k] = v;
    fs.mkdirSync(path.join(cwd, "out"), { recursive: true }); fs.writeFileSync(path.join(cwd, "out/marks.json"), JSON.stringify({ fps: comp.fps, marks: all }, null, 1));
    console.log(Object.entries(all).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${v.toFixed(2).padStart(7)}  ${k}`).join("\n") + "\n-> out/marks.json");
    await browser.close({ silent: true }); process.exit(0);
  }
  if (flags.has("auto")) times.push(...AUTO.map(String));
  if (!times.length) throw new Error("Give at least one frame, time (2.5s) or time word, or --auto.");
  const toFrame = (x) => Math.max(0, Math.min(comp.durationInFrames - 1, /^\d+$/.test(x) ? Number(x) : Math.round((/^\d*\.?\d+s$/.test(x) ? parseFloat(x) : at(x)) * comp.fps)));
  const gap = Math.round(0.2 * comp.fps), clampF = (f) => Math.max(0, Math.min(comp.durationInFrames - 1, f));
  const want = times.map(toFrame).flatMap((f) => (flags.has("pairs") ? [clampF(f - gap), f, clampF(f + gap)] : [f]));
  const dir = path.join(cwd, "out/stills"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ext = full ? "png" : "jpeg", frames = [...new Set(want)].sort((a, b) => a - b);
  await renderFrames({
    composition: comp, serveUrl: B, inputProps, frames, outputDir: dir, imageFormat: ext, ...(full ? {} : { jpegQuality: 88 }),
    imageSequencePattern: "f[frame].[ext]", scale, concurrency: three ? 1 : Math.min(frames.length, 4), puppeteerInstance: browser,
    timeoutInMilliseconds: 180000, logLevel: "error", onStart: () => {}, onFrameUpdate: () => {},
  });
  const tR = Date.now();
  const files = fs.readdirSync(dir), fileOf = (f) => path.join(dir, files.find((n) => parseInt(n.slice(1), 10) === f));
  // the sheet, in the order asked for
  const list = path.join(dir, "list.txt"), cols = Math.min(Number(o.cols), want.length), rowsN = Math.ceil(want.length / cols);
  fs.writeFileSync(list, want.map((f) => `file '${fileOf(f)}'\nduration 1`).join("\n") + "\n");
  const tileW = Math.round(Math.min(1920 / cols, comp.width * scale) / 2) * 2;
  fs.mkdirSync(path.dirname(path.join(cwd, o.out)), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=${tileW}:-2,tile=${cols}x${rowsN}:padding=6:color=white`, "-frames:v", "1", "-q:v", "2", path.join(cwd, o.out)]);
  console.log(`-> ${o.out}  ${comp.id}  frames ${want.join(" ")}  (bundle ${((tB - t0) / 1000).toFixed(1)} s, ${frames.length} stills ${((tR - tB) / 1000).toFixed(1)} s)${full ? "  full size: out/stills/" : ""}`);
} catch (e) {
  console.error(String(e?.message ?? e)); process.exitCode = 1;
} finally {
  await browser.close({ silent: true });
}
