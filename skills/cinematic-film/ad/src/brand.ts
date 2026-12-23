// THE BRAND: the only file that changes from one client to the next. Take every value from what the brand already
// uses (its site, app, packaging). If the same values would suit another company, they are not finished.
export const BRAND = {
  name: "YourBrand",
  // colour: a dark and a deep tone of the brand's ground, ONE accent (the button), `bright` = the accent as type on dark
  night: "#0a2219", deep: "#154734", accent: "#00bf63", bright: "#3df08f", soft: "#a9d8bd",
  paper: "#f5f0e6", card: "#fffdf8", ink: "#14130f", muted: "#6f6a5f", line: "#dcd4c4", bubble: "#d9f7c8", wall: "#ece5d8",
  ok: "#00a656", bad: "#d0402f", warn: "#e39a1c",
  // type: a variable .woff2 in public/brand/ (the brand's own face), or null for Jost
  font: null as string | null,
  // end card. logo: a white SVG in public/brand/, or null to set the name in type
  logo: null as string | null,
  cta: "Try it free", // verb + what they get
  contact: ["yourbrand.com"], // one or two short lines under the button
  note: "Dramatised story. App screens simplified.", // the small honest line: keep it
};
