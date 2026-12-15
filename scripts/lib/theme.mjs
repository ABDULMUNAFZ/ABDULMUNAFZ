// Colour themes.
//
// "mat" (default): the earlier dark-green UI (dark green windows, cream text,
// mat-yellow accent) laid on a bright green self-healing cutting mat whose
// colours are sampled from a photo of a real one (surface #028D61, white print,
// dark green border). Text printed straight on the mat gets a thin dark outline
// so it stays readable on the bright green.
//
// "ember": the original dark brown and orange version.
//
//   PROFILE_THEME=ember node scripts/build.mjs

export const THEME = process.env.PROFILE_THEME === "ember" ? "ember" : "mat";

export const MAT = {
  ember: { line: "#E9C9A0", major: 0.16, mid: 0.075, minor: 0.035, guide: 0.16, rule: 0.32, num: 0.4, numSize: 7.5, real: false },
  // the photo's print is near-white with a hint of mint
  mat: { line: "#EFFFF9", major: 0.82, mid: 0.36, minor: 0.17, guide: 0.7, rule: 0.95, num: 0.95, numSize: 8.5, real: true },
}[THEME];

/** Colours of the mat itself (real-mat theme only). */
export const SURFACE = {
  base: "#028D61", // median of the photo's surface
  light: "#22B886", // the bright streaks
  dark: "#00573A", // the shaded streaks
  border: "#02472F", // printed border strip
  shadow: "#003322",
};

// Ink sets: "base" is the ember look, "onmat" the mat theme's.
export const INKS = {
  base: {
    bg: "#1B1A19", bg2: "#211F1D", line: "#2E2B28", text: "#F4F1EC", muted: "#9A938C", faint: "#6E6862", dim: "#3A3531",
    accent: "#FF4A1C", accent2: "#FF7A4D", brown: "#6E4527", body: "#CFC8C1", body2: "#C9C2BB", body3: "#D6CFC8", onAccent: "#1B1A19",
    outline: "#4A4541", well: "#232120", wellLine: "#36322F", chip: "#1B1A19", chipLine: "#45403C", chipText: "#F4F1EC",
    empty: "#2A2725", emptyLine: "#211F1D", band: "#121110", track: "#5A544F", silver: "#E9E4DD", gold: "#FFC76B",
    cream: "#F1ECE5", creamText: "#1B1A19", creamMuted: "#6E6862", night: "#161514", accentMuted: "#4A1C0C", live: "#3BD16F", nightText: "#F4F1EC", nightMuted: "#9A938C",
  },
  onmat: {
    bg: SURFACE.base, bg2: "#03784F", line: "#2C7C63", text: "#F7F4E6", muted: "#DDF0E4", faint: "#C2E3D2", dim: "#0A6A52",
    accent: "#F2D45C", accent2: "#F7E38F", brown: SURFACE.base, body: "#F2EFDE", body2: "#F2EFDE", body3: "#F2EFDE", onAccent: "#14271F",
    outline: "#CFE8D9", well: "#024A37", wellLine: "#2C7C63", chip: "#00362A", chipLine: "#2A8268", chipText: "#F7F4E6",
    empty: "#027350", emptyLine: "#03603F", band: "#00362A", track: "#B3D3C2", silver: "#F5F2E2", gold: "#F2D45C",
    cream: "#F2EFDE", creamText: "#13261E", creamMuted: "#5E7F70", night: "#00362A", accentMuted: "#5F5418", live: "#7DF0A8", nightText: "#F7F4E6", nightMuted: "#B3D3C2",
  },
};

/** Contribution levels for the 3D calendar, by ink. */
export const LEVELS_BY_INK = {
  base: ["#3A2A1F", "#7A5333", "#B8743F", "#D65A32", "#FF4A1C"],
  onmat: ["#0E6A52", "#2E8A6C", "#6FB08C", "#C8DA94", "#F2D45C"],
};
export const LEVELS = LEVELS_BY_INK[THEME === "mat" ? "onmat" : "base"];

// Fixed dark-theme colours used inside drawings (terminal windows, the phone,
// stamps) become the earlier greens on the mat theme.
const MAP = {
  "#1B1A19": "#01473A", "#211F1D": "#03503D", "#1F1C1A": "#014735", "#1F1D1C": "#024634", "#1A1918": "#013F30",
  "#121110": "#00362A", "#141211": "#003528", "#151413": "#003528", "#161514": "#003528", "#100F0E": "#003528",
  "#0F0E0E": "#002F24", "#0E0D0C": "#002F24", "#111111": "#003528", "#232120": "#035A45", "#24211F": "#045B46",
  "#2A2725": "#06624B", "#2A2522": "#033F30", "#2E2B28": "#2C7C63", "#34302C": "#0A6A52", "#34302D": "#0A6A52",
  "#36322F": "#0A6A52", "#3A3531": "#16765D", "#45403C": "#2A8268", "#4A4541": "#2A8268", "#55504B": "#3B8D72",
  "#5A524C": "#2F8569", "#5A544F": "#3B8D72", "#6E6862": "#8DBBA6", "#7A716A": "#7DB39A", "#9A938C": "#B3D3C2",
  "#C4BCB4": "#CFE0D4", "#C9C2BB": "#D2E2D7", "#CFC8C1": "#D2E2D7", "#D6CFC8": "#DCE9DF", "#F4F1EC": "#F5F2E2",
  "#E8E2DA": "#EEEBD9", "#E9E4DD": "#EEEBD9", "#F1ECE5": "#F2EFDE",
  "#6E4527": "#04604A", "#3A2A1E": "#025240", "#3A2A1F": "#06604A", "#4A3626": "#1E5E48", "#7A6A5C": "#5E7F70",
  "#1A140F": "#0C2A20", "#120A04": "#04140E", "#120C08": "#04140E",
  "#FF4A1C": "#F2D45C", "#FF7A4D": "#F7E38F", "#FF9B73": "#F7E7A0", "#FFE2D6": "#FFF6CC", "#C2350F": "#B89A2A",
  "#FF501E": "#F2D45C", "#E76136": "#E9C64A", "#9A4124": "#8C7A22", "#6F2F1A": "#5F5418", "#4A1C0C": "#3B3510",
  "#B83514": "#B89A2A", "#85260F": "#7A6A1E",
};
const RE = new RegExp(Object.keys(MAP).join("|"), "gi");


/** Recolour one finished tile for the active theme. */
export function recolor(svg) {
  if (THEME === "ember") return svg;
  return svg.replace(RE, (m) => MAP[m.toUpperCase()]);
}
