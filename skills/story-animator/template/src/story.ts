// The film's settings. Times do NOT live here: they come from the clock (src/timeline.ts), which reads
// the voiced lines (src/timeline.json) and your beat sheet (beats.json).
export const SHAPES = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
} as const;
const SHAPE = SHAPES["16:9"];

export const STORY = {
  title: "Miso and the moon",
  fps: 30,
  width: SHAPE.width,
  height: SHAPE.height,
  // Path inside public/ of the final mix. null until the sound step has made it.
  audio: null as string | null,
};

// The colour story: 3-4 colours a mood, one accent (Miso's orange is the only warm thing in the frame).
export const C = {
  skyTop: "#232a6e", skyLow: "#e9a6a8", air: "#b79ac8",
  hillFar: "#5b5fae", bush: "#3b4388", ground: "#46549a", grass: "#1b2156",
  moon: "#fff1cf", night: "#262b74", water: "#7f8fd8",
};
