import { continueRender, delayRender } from "remotion";

// Fonts come from npm (@fontsource/...), so they are on disk and a render never waits for the internet.
//   import "@fontsource/jost/400.css";  const ready = face("Jost", 400);
export const face = (family: string, ...weights: number[]) => {
  if (typeof document === "undefined") return family;
  const h = delayRender(`Loading ${family}`);
  Promise.all(weights.map((w) => document.fonts.load(`${w} 40px "${family}"`))).then((r) => {
    if (r.some((x) => !x.length)) throw new Error(`${family} is not loaded: install @fontsource/<name> and import its .css file`);
    continueRender(h);
  });
  return family;
};
