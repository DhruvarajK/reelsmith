// The film stock and the lab. One look per film (change exposure per shot, not the look).
export type Look = {
  exposure: number; // stops. 0 = as lit
  contrast: number; // 1 = neutral film curve; 1.1-1.3 punchier
  saturation: number; // 1 = neutral; films sit around 0.8-0.95
  shadows: [number, number, number]; // tint added to the darks (small: 0.00-0.03)
  highlights: [number, number, number]; // multiplied into the brights (around 1)
  blacks: number; // how far the blacks lift: 0 = inky, 0.02 = print film, 0.05 = faded
  grain: number; // 0 digital · 0.5 35 mm · 1 16 mm
  halation: number; // red-orange bleed around bright lights: 0..1
  bloom: number; // lens glow around bright lights: 0..1
  vignette: number; // natural light fall-off: 0..1
  fringe: number; // colour fringing at the edges, in pixels at 1080p: 0..1.5
  weave: number; // gate weave (the print moving in the projector), in pixels: 0..0.8
};

export const LOOKS = {
  // Clean modern drama. Neutral skin and wood, quiet grain.
  natural: { exposure: 0, contrast: 1.08, saturation: 0.95, shadows: [0, 0.002, 0.006], highlights: [1.01, 1, 0.98], blacks: 0.008, grain: 0.35, halation: 0.25, bloom: 0.25, vignette: 0.35, fringe: 0.4, weave: 0.2 },
  // Dusk, snow, night exteriors: cool darks, warm practicals.
  winter: { exposure: 0, contrast: 1.14, saturation: 0.9, shadows: [0, 0.006, 0.016], highlights: [1.03, 1, 0.95], blacks: 0.01, grain: 0.5, halation: 0.5, bloom: 0.35, vignette: 0.4, fringe: 0.5, weave: 0.3 },
  // Late sun, kitchens, memory.
  amber: { exposure: 0.1, contrast: 1.05, saturation: 0.92, shadows: [0.01, 0.004, 0], highlights: [1.05, 1, 0.9], blacks: 0.018, grain: 0.5, halation: 0.5, bloom: 0.35, vignette: 0.35, fringe: 0.4, weave: 0.3 },
  // Bleach bypass: hard, silver, little colour.
  silver: { exposure: 0, contrast: 1.32, saturation: 0.45, shadows: [0, 0.002, 0.004], highlights: [1, 1, 0.98], blacks: 0.004, grain: 0.75, halation: 0.2, bloom: 0.2, vignette: 0.45, fringe: 0.5, weave: 0.3 },
  // 16 mm home movie.
  sixteen: { exposure: 0.1, contrast: 1.0, saturation: 0.88, shadows: [0.012, 0.008, 0.002], highlights: [1.04, 1.01, 0.92], blacks: 0.035, grain: 1, halation: 0.6, bloom: 0.4, vignette: 0.55, fringe: 0.9, weave: 0.8 },
  // Black and white, for shape and light alone.
  mono: { exposure: 0, contrast: 1.2, saturation: 0, shadows: [0, 0, 0], highlights: [1, 1, 1], blacks: 0.01, grain: 0.65, halation: 0.15, bloom: 0.3, vignette: 0.4, fringe: 0, weave: 0.3 },
} satisfies Record<string, Look>;

// Frame shapes used in cinemas and on phones. Deliver the true shape; never paint black bars.
export const FRAMES = {
  scope: { width: 1920, height: 804 }, // 2.39:1
  flat: { width: 1920, height: 1038 }, // 1.85:1
  "16:9": { width: 1920, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "9:16": { width: 1080, height: 1920 },
} as const;
