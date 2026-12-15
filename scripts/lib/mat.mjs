// Self-healing cutting mat drawn behind every tile, in panel coordinates, so
// the grid, rulers, guides and light streaks run on unbroken across tiles.

import { MAT, SURFACE } from "./theme.mjs";

const LINE = MAT.line; // warm brass (ember) or the real mat's white print
const U = 12; // one mat unit in px (a minor square); ten make a major square

/**
 * plain: the tile paints its own solid colour (bento tiles), so only the
 * print goes on top, not the satin surface.
 */
export function mat({ ox, oy, w, h, PW, PH, tint = 1, plain = false }) {
  if (MAT.real) return realMat({ ox, oy, w, h, PW, PH });
  const a = (o) => (o * tint).toFixed(3);
  const px = -(ox % (U * 10));
  const py = -(oy % (U * 10));
  const out = [];

  // printed grid: minor every unit, a half line every 5, a bold line every 10
  out.push(
    `<defs><pattern id="mat" x="${px}" y="${py}" width="${U * 10}" height="${U * 10}" patternUnits="userSpaceOnUse">` +
      Array.from({ length: 10 }, (_, k) => {
        const o = k === 0 ? a(MAT.major) : k === 5 ? a(MAT.mid) : a(MAT.minor);
        const sw = k === 0 ? 1 : 0.6;
        return `<path d="M${k * U} 0V${U * 10}M0 ${k * U}H${U * 10}" stroke="${LINE}" stroke-opacity="${o}" stroke-width="${sw}"/>`;
      }).join("") +
      `</pattern></defs><rect width="${w}" height="${h}" fill="url(#mat)"/>`,
  );

  // angle guides and arcs, laid out over the whole panel
  const g = [];
  const dash = `stroke="${LINE}" stroke-opacity="${a(MAT.guide)}" stroke-width="0.8" stroke-dasharray="3 4" fill="none"`;
  for (const deg of [30, 45, 60]) {
    const t = Math.tan((deg * Math.PI) / 180);
    const L = Math.max(PW, PH) * 3;
    g.push(`<path d="M0 ${PH}L${L} ${PH - L * t}" ${dash}/>`);
    const r = 150 + deg * 2.2;
    g.push(`<text x="${(r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}" y="${(PH - r * Math.sin((deg * Math.PI) / 180) - 4).toFixed(1)}" font-family="monospace" font-size="8" fill="${LINE}" fill-opacity="${a(MAT.num)}">${deg}°</text>`);
  }
  g.push(`<path d="M${PW} 0L${PW - PH * 3} ${PH * 3}" ${dash}/>`);
  g.push(`<circle cx="0" cy="${PH}" r="${PW * 0.9}" stroke="${LINE}" stroke-opacity="${a(MAT.guide * 0.8)}" stroke-width=".8" fill="none"/>`);
  g.push(`<circle cx="${PW}" cy="0" r="${PW * 0.55}" stroke="${LINE}" stroke-opacity="${a(MAT.guide * 0.6)}" stroke-width=".8" fill="none"/>`);
  out.push(`<g transform="translate(${-ox} ${-oy})">${g.join("")}</g>`);

  // rulers on the outer left and right edges, numbered every major square
  const ruler = (x0, dir) => {
    const s = [];
    for (let y = Math.ceil(oy / U) * U; y < oy + h; y += U) {
      const n = y / U;
      const len = n % 10 === 0 ? 10 : n % 5 === 0 ? 6 : 3;
      s.push(`<rect x="${dir > 0 ? x0 : x0 - len}" y="${y - oy - 0}" width="${len}" height="0.8" fill="${LINE}" fill-opacity="${a(MAT.rule)}"/>`);
      if (n % 10 === 0 && n > 0) s.push(`<text x="${dir > 0 ? x0 + 13 : x0 - 13}" y="${y - oy + 3}" text-anchor="${dir > 0 ? "start" : "end"}" font-family="monospace" font-size="${MAT.numSize}" fill="${LINE}" fill-opacity="${a(MAT.num)}">${n / 10}</text>`);
    }
    return s.join("");
  };
  if (ox === 0) out.push(ruler(0, 1));
  if (ox + w >= PW - 0.5) out.push(ruler(w, -1));
  return out.join("");
}

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Width of the printed border strip around the whole mat. */
export const FRAME = 16;

/**
 * The real green mat, drawn with plain shapes and gradients only (no filter
 * effects), so it costs almost nothing to repaint while tiles animate.
 * Everything is in panel coordinates, so it runs on unbroken across tiles.
 */
function realMat({ ox, oy, w, h, PW, PH }) {
  const L = MAT.line;
  const out = [];
  const T = `translate(${-ox} ${-oy})`;
  // surface + diagonal light streaks like window light through blinds
  out.push(`<defs>
<linearGradient id="st1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="150" y2="-150" spreadMethod="repeat"><stop offset="0" stop-color="${SURFACE.dark}" stop-opacity=".38"/><stop offset=".22" stop-color="${SURFACE.dark}" stop-opacity="0"/><stop offset=".5" stop-color="${SURFACE.light}" stop-opacity=".42"/><stop offset=".78" stop-color="${SURFACE.dark}" stop-opacity="0"/><stop offset="1" stop-color="${SURFACE.dark}" stop-opacity=".38"/></linearGradient>
<linearGradient id="st2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="250" y2="-330" spreadMethod="repeat"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".45" stop-color="#FFFFFF" stop-opacity=".07"/><stop offset=".55" stop-color="#FFFFFF" stop-opacity=".07"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<linearGradient id="edge" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${PW}" y2="0"><stop offset="0" stop-color="${SURFACE.shadow}" stop-opacity=".28"/><stop offset=".12" stop-color="${SURFACE.shadow}" stop-opacity="0"/><stop offset=".88" stop-color="${SURFACE.shadow}" stop-opacity="0"/><stop offset="1" stop-color="${SURFACE.shadow}" stop-opacity=".28"/></linearGradient>
<pattern id="grid" x="${-ox % 120}" y="${-oy % 120}" width="120" height="120" patternUnits="userSpaceOnUse">${Array.from({ length: 10 }, (_, k) => {
    const o = k === 0 ? MAT.major : k === 5 ? MAT.mid : MAT.minor;
    const sw = k === 0 ? 1.4 : k === 5 ? 0.7 : 0.45;
    return `<path d="M${k * 12} 0V120M0 ${k * 12}H120" stroke="${L}" stroke-opacity="${o}" stroke-width="${sw}"/>`;
  }).join("")}</pattern>
</defs>
<rect width="${w}" height="${h}" fill="${SURFACE.base}"/>
<g transform="${T}"><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="url(#st1)"/><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="url(#st2)"/><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="url(#edge)"/></g>
<rect width="${w}" height="${h}" fill="url(#grid)"/>`);

  // one long 45° guide, as on the photo, plus a few healed knife cuts
  const r = rng(42);
  const cuts = [];
  for (let i = 0; i < Math.round(PH / 160); i++) {
    const x = 40 + r() * (PW - 80);
    const y = r() * PH;
    const len = 20 + r() ** 2 * 120;
    const ang = ((r() < 0.6 ? -1 : 1) * (14 + r() * 34) * Math.PI) / 180;
    const y2 = y + Math.sin(ang) * len;
    if (Math.max(y, y2) < oy - 2 || Math.min(y, y2) > oy + h + 2) continue;
    cuts.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.cos(ang) * len).toFixed(1)} ${y2.toFixed(1)}" stroke="#E9FFF6" stroke-opacity="${(0.12 + r() * 0.12).toFixed(2)}" stroke-width=".6" stroke-linecap="round"/>`);
  }
  out.push(`<g transform="${T}"><path d="M${FRAME} ${Math.min(PH, 900)}L${Math.min(PH, 900) + FRAME} 0" stroke="${L}" stroke-opacity="${MAT.guide}" stroke-width="1"/>${cuts.join("")}</g>`);

  // printed border strip with ruler ticks and numbers, on the outer edges only
  const F = FRAME;
  const num = (x, y, n, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="'Helvetica Neue',Arial,sans-serif" font-size="${MAT.numSize}" fill="${L}" fill-opacity="${MAT.num}">${n}</text>`;
  const strip = [];
  const top = oy === 0;
  const bottom = oy + h >= PH - 0.5;
  const left = ox === 0;
  const right = ox + w >= PW - 0.5;
  if (top) strip.push(`<rect width="${w}" height="${F}" fill="${SURFACE.border}"/>`);
  if (bottom) strip.push(`<rect y="${h - F}" width="${w}" height="${F}" fill="${SURFACE.border}"/>`);
  if (left) strip.push(`<rect width="${F}" height="${h}" fill="${SURFACE.border}"/>`);
  if (right) strip.push(`<rect x="${w - F}" width="${F}" height="${h}" fill="${SURFACE.border}"/>`);
  for (let x = Math.ceil(ox / 24) * 24; x < ox + w; x += 24) {
    const n = x / 24;
    if (x < F + 4 || x > PW - F - 4) continue;
    const big = n % 5 === 0;
    if (top) strip.push(big ? num(x - ox, 11.5, n) : `<rect x="${x - ox - 0.4}" y="${F - 5}" width=".8" height="5" fill="${L}" fill-opacity=".8"/>`);
    if (bottom) strip.push(big ? num(x - ox, h - 4.5, n) : `<rect x="${x - ox - 0.4}" y="${h - F}" width=".8" height="5" fill="${L}" fill-opacity=".8"/>`);
  }
  for (let y = Math.ceil(oy / 24) * 24; y < oy + h; y += 24) {
    const n = y / 24;
    if (y < F + 4 || y > PH - F - 4) continue;
    const big = n % 5 === 0;
    if (left) strip.push(big ? num(F / 2, y - oy + 3, n) : `<rect x="${F - 5}" y="${y - oy - 0.4}" width="5" height=".8" fill="${L}" fill-opacity=".8"/>`);
    if (right) strip.push(big ? num(w - F / 2, y - oy + 3, n) : `<rect x="${w - F}" y="${y - oy - 0.4}" width="5" height=".8" fill="${L}" fill-opacity=".8"/>`);
  }
  // the strip's inner edge is a crisp printed line
  if (top) strip.push(`<rect x="0" y="${F}" width="${w}" height="1.2" fill="${L}" fill-opacity=".9"/>`);
  if (bottom) strip.push(`<rect x="0" y="${h - F - 1.2}" width="${w}" height="1.2" fill="${L}" fill-opacity=".9"/>`);
  if (left) strip.push(`<rect x="${F}" y="0" width="1.2" height="${h}" fill="${L}" fill-opacity=".9"/>`);
  if (right) strip.push(`<rect x="${w - F - 1.2}" y="0" width="1.2" height="${h}" fill="${L}" fill-opacity=".9"/>`);
  out.push(strip.join(""));
  return out.join("");
}
