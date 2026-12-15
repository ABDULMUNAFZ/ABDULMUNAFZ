// Colour themes. The default ("mat") recolours the whole UI to a real green
// cutting mat: deep greens, pale-yellow print lines and a mat-yellow accent.
// Project brand colours, logos, the koi and the crabs keep their own colours.
// "ember" writes the tiles exactly as drawn (dark brown and orange):
//
//   PROFILE_THEME=ember node scripts/build.mjs

export const THEME = process.env.PROFILE_THEME === "ember" ? "ember" : "mat";

export const MAT = {
  ember: { line: "#E9C9A0", major: 0.16, mid: 0.075, minor: 0.035, guide: 0.16, rule: 0.32, num: 0.4, numSize: 7.5, real: false },
  // sampled from the reference mat photos: deep emerald with cream-yellow print
  mat: { line: "#E2DC8E", major: 0.95, mid: 0.36, minor: 0.15, guide: 0.5, rule: 0.85, num: 0.9, numSize: 9.5, real: true },
}[THEME];

export const LEVELS = {
  ember: ["#3A2A1F", "#7A5333", "#B8743F", "#D65A32", "#FF4A1C"],
  mat: ["#0E6A52", "#2E8A6C", "#6FB08C", "#C8DA94", "#F2D45C"],
}[THEME];

// neutrals, browns and the accent, ember -> mat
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

const DUO_EMBER = "0.36 0.70 0.13 0 0.04  0.27 0.53 0.10 0 0.03  0.21 0.42 0.08 0 0.03  0 0 0 1 0";
const DUO_MAT = "0.31 0.62 0.11 0 0.05  0.33 0.66 0.12 0 0.06  0.23 0.46 0.08 0 0.04  0 0 0 1 0";

/** Recolour one finished tile for the active theme. */
export function recolor(svg) {
  if (THEME === "ember") return svg;
  return svg.replace(RE, (m) => MAP[m.toUpperCase()]).replace(DUO_EMBER, DUO_MAT);
}
