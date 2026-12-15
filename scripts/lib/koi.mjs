// Koi drawn from mono characters in tinted cells. Each body segment rides the
// same closed path a moment behind the one before it, so the fish bends as it
// swims. Pure SVG (animateMotion), so it plays inside a README <img>.

import { T } from "./tile.mjs";
import { THEME } from "./theme.mjs";

const GLYPHS = "$%@8StXo#:;&*x";
// cells across the body, head to tail; the last three are the tail fin
const PROFILE = [2, 3, 4, 5, 5, 6, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 3, 4, 5];

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Sample a closed parametric curve into a path and measure its length. */
export function loop(fn, n = 120) {
  const pts = Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2));
  let len = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % n]];
    len += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return { d: "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z", len };
}

const KOI = {
  ember: { base: "#EDE3D3", spot: THEME === "mat" ? "#FF5A2A" : T.accent, deep: "#B8321A", dark: "#2A2522" },
  ghost: { base: "#CFC6BB", spot: "#8C8279", deep: "#5E5650", dark: "#1F1C1A" },
  gold: { base: "#F2D9A8", spot: "#FF8A3D", deep: "#C25A1C", dark: "#2A2522" },
};

export function koi({ path, dur, cell = 8, seed = 1, kind = "ember", phase = 0, scale = 1 }) {
  const c = cell * scale;
  const pal = KOI[kind];
  const r = rng(seed * 7919 + 13);
  const speed = path.len / dur;
  const dt = c / speed;
  const segs = [];
  PROFILE.forEach((n, i) => {
    const tail = i >= PROFILE.length - 3;
    const cells = [];
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * c;
      const edge = k === 0 || k === n - 1;
      let fill = pal.base;
      const v = r();
      if ((i > 2 && i < 9 && v < 0.55) || (i > 11 && i < 16 && v < 0.45)) fill = pal.spot;
      else if (v < 0.12) fill = pal.deep;
      else if (edge && v < 0.4) fill = pal.dark;
      let ch = GLYPHS[Math.floor(r() * GLYPHS.length)];
      if (i === 2 && edge) {
        fill = pal.dark;
        ch = "@";
      }
      const op = tail ? 0.55 : edge ? 0.82 : 1;
      cells.push(
        `<rect x="${(-c / 2 + 0.5).toFixed(1)}" y="${(off - c / 2 + 0.5).toFixed(1)}" width="${(c - 1).toFixed(1)}" height="${(c - 1).toFixed(1)}" fill="${fill}" fill-opacity="${op}"/>` +
          `<text x="0" y="${(off + c * 0.3).toFixed(1)}" text-anchor="middle" font-family="${T.mono}" font-size="${(c * 0.78).toFixed(1)}" font-weight="700" fill="${fill === pal.dark ? pal.base : pal.dark}" fill-opacity="${(op * 0.8).toFixed(2)}">${ch === "&" ? "&amp;" : ch}</text>`,
      );
    }
    // pectoral fins: loose dots trailing off the shoulders
    if (i === 6) for (const sgn of [-1, 1]) for (let q = 1; q <= 2; q++) cells.push(`<rect x="${(-c * q * 0.7).toFixed(1)}" y="${(sgn * (n / 2 + q * 0.8) * c - c / 3).toFixed(1)}" width="${(c * 0.6).toFixed(1)}" height="${(c * 0.6).toFixed(1)}" fill="${pal.base}" fill-opacity="${(0.5 / q).toFixed(2)}"/>`);
    // the head runs furthest along the path; every segment behind it trails by one cell
    const begin = (-((PROFILE.length - 1 - i) * dt) - phase).toFixed(3);
    segs.push(`<g>${cells.join("")}<animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" rotate="auto"><mpath href="#kp-${seed}"/></animateMotion></g>`);
  });
  // draw tail first so the head sits on top
  return `<path id="kp-${seed}" d="${path.d}" fill="none"/><g>${segs.reverse().join("")}</g>`;
}
