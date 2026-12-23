import "@fontsource/jost/500.css";
import "@fontsource/jost/700.css";
import "@fontsource/jost/800.css";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { BRAND } from "../brand";

/** The type on screens, captions and the end card: the brand's own face (BRAND.font) or Jost.
 *  `await fontReady` before drawing on a canvas, or the first frames use a fallback font. */
export const FONT = BRAND.font ? "BrandFace" : "Jost";
const h = typeof document === "undefined" ? 0 : delayRender("Loading the brand font");
export const fontReady: Promise<void> = typeof document === "undefined" ? Promise.resolve() : (BRAND.font
  ? new FontFace(FONT, `url(${staticFile(BRAND.font)})`, { weight: "100 1000" }).load().then((f) => { document.fonts.add(f); })
  : Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 40px Jost`))).then((r) => { if (r.some((x) => !x.length)) throw new Error("Jost did not load"); })
).then(() => continueRender(h), (e) => cancelRender(new Error(`The font could not be loaded (${BRAND.font ?? "Jost"}): ${e}`)));
