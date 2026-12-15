// One tile = one SVG that GitHub shows as an image inside its own link.
// Tiles sit edge to edge, so together they read as one continuous panel.

import { readFileSync } from "node:fs";
import { THEME, INKS } from "./theme.mjs";

const FONTS = {
  sans: "'Inter','Segoe UI',-apple-system,'Helvetica Neue',Arial,sans-serif",
  mono: "'JetBrains Mono','SFMono-Regular',ui-monospace,Menlo,Consolas,monospace",
  radius: 20,
};

/** Current inks. Sections switch them with setInk() before drawing. */
export const T = { ...INKS.base, ...FONTS, mode: "base" };

/** Switch to the mat theme's inks ("onmat"). The ember theme keeps its own. */
export function setInk(mode) {
  if (THEME === "ember") return T;
  Object.assign(T, INKS[mode], { mode });
  return T;
}

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Path for a rectangle where each corner can be rounded or square. */
function roundedRect(w, h, { tl = 0, tr = 0, br = 0, bl = 0 }) {
  return [
    `M${tl},0`,
    `H${w - tr}`,
    tr ? `A${tr},${tr} 0 0 1 ${w},${tr}` : "",
    `V${h - br}`,
    br ? `A${br},${br} 0 0 1 ${w - br},${h}` : "",
    `H${bl}`,
    bl ? `A${bl},${bl} 0 0 1 0,${h - bl}` : "",
    `V${tl}`,
    tl ? `A${tl},${tl} 0 0 1 ${tl},0` : "",
    "Z",
  ].join("");
}

const BASE_CSS = `
.dt{animation:dtIn .5s ease-out backwards;animation-delay:calc(var(--d) * 18ms)}
@keyframes dtIn{from{opacity:0}to{opacity:1}}
.blink{animation:blink 1.1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.pulse{animation:pulse 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
.pk{animation:pk 3.2s ease-in-out infinite;animation-delay:calc(var(--d) * 220ms)}
@keyframes pk{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

/**
 * Wrap tile content in an SVG with the panel background.
 * edges: which sides draw the 1px divider (right, bottom) so neighbouring
 * tiles form a hairline grid instead of separate cards.
 */
export function tile({ w, h, title, corners = {}, edges = { right: true, bottom: true }, body, css = "", glow = null, bg = T.bg, matTint = 1 }) {
  const R = T.radius;
  const c = { tl: corners.tl ? R : 0, tr: corners.tr ? R : 0, br: corners.br ? R : 0, bl: corners.bl ? R : 0 };
  const shape = roundedRect(w, h, c);
  if (THEME === "mat") {
    // one continuous mat: no per-tile glows or dividers. A tile with its own
    // colour (the number cards) paints it over the mat; text drawn straight on
    // the mat gets a thin dark outline (.om) so it reads on the bright green.
    const plain = bg !== T.bg;
    const om = plain ? "" : ` class="om"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><clipPath id="clip"><path d="${shape}"/></clipPath></defs>
<style>${BASE_CSS}${css}
text{font-family:${T.sans}}
.mono{font-family:${T.mono};letter-spacing:.14em;text-transform:uppercase}
.om text{paint-order:stroke;stroke:#01422B;stroke-opacity:.6;stroke-width:2.6px;stroke-linejoin:round}
.om .nos text,.om text.nos{stroke:none}
.om .big{stroke:#01351F;stroke-opacity:.55;stroke-width:1.2px}
</style>
<g clip-path="url(#clip)">
<!--MAT:${matTint}:mat-->
${plain ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ""}
<g${om}>
${body}
</g>
</g>
</svg>
`;
  }
  const glowDef = glow
    ? `<radialGradient id="glow" cx="${glow.cx}" cy="${glow.cy}" r="${glow.r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${glow.color ?? T.brown}" stop-opacity="${glow.o ?? 0.95}"/><stop offset="0.55" stop-color="${glow.color ?? "#3A2A1E"}" stop-opacity="${(glow.o ?? 0.95) * (glow.color ? 0.25 : 0.55)}"/><stop offset="1" stop-color="${T.bg}" stop-opacity="0"/></radialGradient>`
    : "";
  const lines = [];
  if (edges.right) lines.push(`<rect x="${w - 1}" y="0" width="1" height="${h}" fill="${T.line}"/>`);
  if (edges.bottom) lines.push(`<rect x="0" y="${h - 1}" width="${w}" height="1" fill="${T.line}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><clipPath id="clip"><path d="${shape}"/></clipPath>${glowDef}</defs>
<style>${BASE_CSS}${css}
text{font-family:${T.sans}}
.mono{font-family:${T.mono};letter-spacing:.14em;text-transform:uppercase}
</style>
<g clip-path="url(#clip)">
<rect width="${w}" height="${h}" fill="${bg}"/>
${glow ? `<rect width="${w}" height="${h}" fill="url(#glow)"/>` : ""}
<!--MAT:${matTint}:${bg === T.bg ? "mat" : "plain"}-->
${lines.join("")}
${body}
</g>
</svg>
`;
}

/** Section label like the mail's "01  APPLICANTS". */
export function label(x, y, num, text, { color = T.muted } = {}) {
  return `<text x="${x}" y="${y}" class="mono" font-size="10.5" fill="${T.text}" font-weight="700">${esc(num)}</text><text x="${x + 30}" y="${y}" class="mono" font-size="10.5" fill="${color}">${esc(text)}</text>`;
}

/** Orange (or outlined) pill like the mail's WEBSITE ↗ / CODE ↗ buttons. */
export function pill(x, y, text, { filled = true, h = 30, size = 10.5, color = T.accent } = {}) {
  const w = Math.round(text.length * size * 0.6 + text.length * size * 0.16 + 30);
  const rect = filled
    ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}"/>`
    : `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${h / 2}" fill="none" stroke="${T.outline}"/>`;
  return {
    w,
    svg: `${rect}<text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" class="mono" font-size="${size}" font-weight="700" fill="${filled ? T.onAccent : T.text}">${esc(text)}</text>`,
  };
}

/** Wrap a paragraph into lines that fit `width` at an average glyph width. */
export function wrap(text, width, size, factor = 0.53) {
  const max = Math.floor(width / (size * factor));
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      lines.push(cur.trim());
      cur = w;
    } else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

export function para(x, y, text, { width, size = 13, lh = 1.5, fill = T.text, weight = 400, factor } = {}) {
  const lines = wrap(text, width, size, factor);
  return {
    h: lines.length * size * lh,
    svg: lines
      .map((l, i) => `<text x="${x}" y="${y + i * size * lh}" font-size="${size}" fill="${fill}" font-weight="${weight}">${esc(l)}</text>`)
      .join(""),
  };
}

export function dataUri(file, mime) {
  return `data:${mime};base64,${readFileSync(file).toString("base64")}`;
}

/** A Simple Icons path (24×24) drawn at (x, y) with size s. */
export function icon(file, x, y, s, fill) {
  const d = readFileSync(file, "utf8").match(/ d="([^"]+)"/)[1];
  return `<g transform="translate(${x} ${y}) scale(${s / 24})"><path d="${d}" fill="${fill}"/></g>`;
}
