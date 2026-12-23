import "@fontsource-variable/archivo/wdth.css";
import { Scene, Style } from "./kit/scenes";

// THE WHOLE VIDEO. Replace every value: this starter only shows the shape of a board.
export const FPS = 30;
export const SIZE = { width: 1920, height: 1080 }; // 9:16 is 1080 x 1920, 4:5 is 1080 x 1350, 1:1 is 1080 x 1080
export const AUDIO: string | null = null; // "audio/mix.wav" once `npm run sound` has made it

export const STYLE: Style = {
  ground: "#d5dde2", ink: "#12171b", accent: "#d4301c", second: "#23507f",
  display: { family: "Archivo Variable", weight: 780, wdth: 92, tracking: -0.025 },
  text: { family: "Archivo Variable", weight: 480, wdth: 100, tracking: 0 },
};

export const SCENES: Scene[] = [
  { kind: "say", seconds: 2.8, lines: ["Say one thing", "per scene."], hot: ["one"], stretch: true },
  { kind: "bars", seconds: 3.4, enter: "left", title: "Then show the proof", unit: "", items: [{ name: "The point", value: 72 }, { name: "Last year", value: 41 }, { name: "Everyone else", value: 28 }], source: "Replace with a real source" },
  { kind: "mark", seconds: 3, enter: "plate", ground: "#d4301c", ink: "#f4f6f7", word: "Name", line: "What it does, plainly." },
];
