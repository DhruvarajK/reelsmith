import "@fontsource-variable/archivo/wdth.css";
import { Scene, Style } from "./kit/scenes";

// REELSMITH, 18 s. The look comes from its subject, the demo film "Last Post": airmail grey-blue paper,
// postal red, ink. Every number is counted from that film's own edit.
export const FPS = 30;
export const SIZE = { width: 1920, height: 1080 };
export const AUDIO: string | null = "audio/mix.wav";

export const STYLE: Style = {
  ground: "#cfd9df", ink: "#12171b", accent: "#d4301c", second: "#23507f",
  display: { family: "Archivo Variable", weight: 780, wdth: 88, tracking: -0.028 },
  text: { family: "Archivo Variable", weight: 480, wdth: 100, tracking: 0 },
};

export const SCENES: Scene[] = [
  { kind: "type", seconds: 2.7, label: "You type", text: "An old man waits for the post.", cps: 22 },
  { kind: "clip", seconds: 4, src: "img/last-post.mp4", from: 6, ratio: 1920 / 804, open: "caret", ground: "#12171b", ink: "#cfd9df", caption: "Last Post. Every shot made in code." },
  { kind: "strip", seconds: 3.6, enter: "left", title: "Six shots. No two the same length.", unit: " s", items: [
    { name: "Waiting", value: 5.5, image: "img/shot1.jpg" }, { name: "Hope", value: 3.4, image: "img/shot2.jpg" }, { name: "It passes", value: 2.6, image: "img/shot3.jpg" },
    { name: "Red", value: 6, image: "img/shot4.jpg" }, { name: "Stopped", value: 2.5, image: "img/shot5.jpg" }, { name: "Home", value: 4.2, image: "img/shot6.jpg" } ] },
  { kind: "count", seconds: 3, enter: "up", to: 581, label: "film frames", times: [{ n: 64, label: "exposures, 64 to a frame" }], note: "Averaging them gives the depth of field, the motion blur and the soft shadows." },
  { kind: "say", seconds: 1.9, lines: ["No footage.", "No stock."], stretch: true, ground: "#23507f", ink: "#cfd9df" },
  { kind: "mark", seconds: 3, enter: "plate", ground: "#d4301c", ink: "#f3f6f7", word: "Reelsmith", line: "Films from a sentence.", url: "github.com/DhruvarajK/reelsmith" },
];
