// Self-healing cutting mat drawn behind every tile, in panel coordinates, so
// the grid, rulers, angle guides and (for the real-mat theme) the satin
// reflections and grain run on unbroken across neighbouring tiles.

import { MAT } from "./theme.mjs";

const LINE = MAT.line; // warm brass (ember) or the real mat's cream-yellow print
const U = 12; // one mat unit in px (a minor square); ten make a major square

/**
 * plain: the tile paints its own solid colour (bento tiles), so only the
 * print goes on top, not the satin surface.
 */
export function mat({ ox, oy, w, h, PW, PH, tint = 1, plain = false }) {
  const a = (o) => (o * tint).toFixed(3);
  const px = -(ox % (U * 10));
  const py = -(oy % (U * 10));
  const out = [];

  if (MAT.real && !plain) {
    // satin: slow, soft reflections like light on a glossy mat, plus fine grain.
    // Noise is computed in panel space, so it lines up across tiles.
    const region = `filterUnits="userSpaceOnUse" x="${ox}" y="${oy}" width="${w}" height="${h}" color-interpolation-filters="sRGB"`;
    out.push(`<defs>
<filter id="satin" ${region}><feTurbulence type="fractalNoise" baseFrequency=".0021 .0042" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 .09  0 0 0 0 .45  0 0 0 0 .35  2.1 0 0 0 -1.0"/></filter>
<filter id="shade" ${region}><feTurbulence type="fractalNoise" baseFrequency=".0017 .0026" numOctaves="2" seed="29"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 .12  0 0 0 0 .09  2.9 0 0 0 -1.2"/></filter>
<filter id="grain" ${region}><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .8  0 0 0 0 .7  0 0 0 .09 0"/></filter>
</defs>
<g transform="translate(${-ox} ${-oy})"><rect x="${ox}" y="${oy}" width="${w}" height="${h}" filter="url(#shade)"/><rect x="${ox}" y="${oy}" width="${w}" height="${h}" filter="url(#satin)"/><rect x="${ox}" y="${oy}" width="${w}" height="${h}" filter="url(#grain)"/></g>`);
    // light falls off toward the mat's left and right edges, like a photo of a real mat
    out.push(`<defs><linearGradient id="falloff" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${PW}" y2="0"><stop offset="0" stop-color="#001A13" stop-opacity=".5"/><stop offset=".13" stop-color="#001A13" stop-opacity="0"/><stop offset=".87" stop-color="#001A13" stop-opacity="0"/><stop offset="1" stop-color="#001A13" stop-opacity=".5"/></linearGradient></defs><g transform="translate(${-ox} ${-oy})"><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="url(#falloff)"/></g>`);
  }

  // printed grid: minor every unit, a half line every 5, a bold line every 10
  out.push(
    `<defs><pattern id="mat" x="${px}" y="${py}" width="${U * 10}" height="${U * 10}" patternUnits="userSpaceOnUse">` +
      Array.from({ length: 10 }, (_, k) => {
        const o = k === 0 ? a(MAT.major) : k === 5 ? a(MAT.mid) : a(MAT.minor);
        const sw = k === 0 ? (MAT.real ? 1.3 : 1) : MAT.real ? (k === 5 ? 0.6 : 0.4) : 0.6;
        return `<path d="M${k * U} 0V${U * 10}M0 ${k * U}H${U * 10}" stroke="${LINE}" stroke-opacity="${o}" stroke-width="${sw}"/>`;
      }).join("") +
      `</pattern>${MAT.real ? `<filter id="ink" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation=".3"/></filter>` : ""}</defs><rect width="${w}" height="${h}" fill="url(#mat)"${MAT.real ? ` filter="url(#ink)"` : ""}/>`,
  );

  // angle guides and arcs, laid out over the whole panel
  const g = [];
  const dash = `stroke="${LINE}" stroke-opacity="${a(MAT.guide)}" stroke-width="${MAT.real ? 0.7 : 0.8}" stroke-dasharray="${MAT.real ? "2 3" : "3 4"}" fill="none"`;
  for (const deg of [30, 45, 60]) {
    const t = Math.tan((deg * Math.PI) / 180);
    const L = Math.max(PW, PH) * 3;
    g.push(`<path d="M0 ${PH}L${L} ${PH - L * t}" ${dash}/>`);
    const r = 150 + deg * 2.2;
    g.push(`<text x="${(r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}" y="${(PH - r * Math.sin((deg * Math.PI) / 180) - 4).toFixed(1)}" font-family="${MAT.real ? "'Georgia',serif" : "monospace"}" font-size="${MAT.real ? 10 : 8}" fill="${LINE}" fill-opacity="${a(MAT.num)}">${deg}°</text>`);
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
      const len = MAT.real ? (n % 10 === 0 ? 12 : n % 5 === 0 ? 8 : 4) : n % 10 === 0 ? 10 : n % 5 === 0 ? 6 : 3;
      s.push(`<rect x="${dir > 0 ? x0 : x0 - len}" y="${y - oy - (MAT.real ? 0.4 : 0)}" width="${len}" height="${MAT.real ? 0.9 : 0.8}" fill="${LINE}" fill-opacity="${a(MAT.rule)}"/>`);
      if (n % 10 === 0 && n > 0) s.push(`<text x="${dir > 0 ? x0 + (MAT.real ? 15 : 13) : x0 - (MAT.real ? 15 : 13)}" y="${y - oy + (MAT.real ? 3.5 : 3)}" text-anchor="${dir > 0 ? "start" : "end"}" font-family="${MAT.real ? "'Helvetica Neue',Arial,sans-serif" : "monospace"}" font-size="${MAT.numSize}" fill="${LINE}" fill-opacity="${a(MAT.num)}">${MAT.real ? n / 2 : n / 10}</text>`);
    }
    return s.join("");
  };
  if (ox === 0) out.push(ruler(0, 1));
  if (ox + w >= PW - 0.5) out.push(ruler(w, -1));
  if (MAT.real) out.push(realMat({ ox, oy, w, h, PW, PH, plain }));
  return out.join("");
}

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** The physical details of a real mat: rulers on every edge, healed knife cuts, window glare and the slab's rim. */
function realMat({ ox, oy, w, h, PW, PH, plain }) {
  const out = [];
  const top = oy === 0;
  const bottom = oy + h >= PH - 0.5;

  // horizontal rulers along the top and bottom edges
  const hruler = (y0, dir, numbers) => {
    const s = [];
    for (let x = Math.ceil(ox / U) * U; x < ox + w; x += U) {
      const n = x / U;
      if (n === 0) continue;
      const len = n % 10 === 0 ? 12 : n % 5 === 0 ? 8 : 4;
      s.push(`<rect x="${x - ox - 0.45}" y="${dir > 0 ? y0 : y0 - len}" width=".9" height="${len}" fill="${LINE}" fill-opacity="${MAT.rule}"/>`);
      if (numbers && n % 10 === 0) s.push(`<text x="${x - ox}" y="${y0 + 24}" text-anchor="middle" font-family="'Helvetica Neue',Arial,sans-serif" font-size="${MAT.numSize}" fill="${LINE}" fill-opacity="${MAT.num}">${n / 2}</text>`);
    }
    return s.join("");
  };
  if (top) out.push(hruler(0, 1, true));
  if (bottom) out.push(hruler(h - 4, -1, false));

  // healed knife cuts: hairline scratches, some with a dark twin where the cut closed
  if (!plain) {
    const r = rng(42);
    const cuts = [];
    const count = Math.round(PH / 70);
    for (let i = 0; i < count; i++) {
      const x = 30 + r() * (PW - 60);
      const y = r() * PH;
      const len = 18 + r() ** 2 * 150;
      const ang = ((r() < 0.6 ? -1 : 1) * (14 + r() * 34) * Math.PI) / 180;
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      if (Math.max(y, y2) < oy - 2 || Math.min(y, y2) > oy + h + 2) continue;
      const o = (0.05 + r() * 0.09).toFixed(3);
      const d = `M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      cuts.push(`<path d="${d}" stroke="#D8F2E4" stroke-opacity="${o}" stroke-width="${(0.45 + r() * 0.4).toFixed(2)}" stroke-linecap="round"/>`);
      if (r() < 0.45) cuts.push(`<path d="${d}" transform="translate(.8 .8)" stroke="#00241A" stroke-opacity="${(o * 2.4).toFixed(3)}" stroke-width=".6" stroke-linecap="round"/>`);
    }
    out.push(`<g transform="translate(${-ox} ${-oy})">${cuts.join("")}</g>`);
  }

  // window glare: long soft highlights that also wash over the print
  if (!plain) {
    const n = Math.ceil(PH / 1250);
    const defs = [];
    const rects = [];
    for (let k = 0; k < n; k++) {
      const cx = k % 2 ? PW * 0.24 : PW * 0.78;
      const cy = 260 + k * 1250;
      if (cy + 700 < oy || cy - 700 > oy + h) continue;
      const rot = k % 2 ? 38 : -34;
      defs.push(`<radialGradient id="glare${k}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="560" gradientTransform="translate(${cx} ${cy}) rotate(${rot}) scale(1 .34) translate(${-cx} ${-cy})"><stop offset="0" stop-color="#F2FFF8" stop-opacity=".16"/><stop offset=".4" stop-color="#F2FFF8" stop-opacity=".06"/><stop offset="1" stop-color="#F2FFF8" stop-opacity="0"/></radialGradient>`);
      rects.push(`<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="url(#glare${k})"/>`);
    }
    if (rects.length) out.push(`<defs>${defs.join("")}</defs><g transform="translate(${-ox} ${-oy})">${rects.join("")}</g>`);
  }

  // the slab's rim: a lit top and left edge, a shaded right edge and a thick bottom lip
  if (top) out.push(`<rect x="0" y="0" width="${w}" height="1.2" fill="#BFF3DA" fill-opacity=".35"/>`);
  if (ox === 0) out.push(`<rect x="0" y="0" width="1.2" height="${h}" fill="#BFF3DA" fill-opacity=".22"/>`);
  if (ox + w >= PW - 0.5) out.push(`<rect x="${w - 1.4}" y="0" width="1.4" height="${h}" fill="#001A13" fill-opacity=".55"/>`);
  if (bottom) out.push(`<rect x="0" y="${h - 4}" width="${w}" height="4" fill="#00261C"/><rect x="0" y="${h - 4.6}" width="${w}" height=".8" fill="#9FE3C2" fill-opacity=".3"/>`);
  return out.join("");
}
