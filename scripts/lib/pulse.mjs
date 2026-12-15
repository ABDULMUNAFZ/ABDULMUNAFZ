// Animated dot-calendar variants that replace the contribution snake.
// All motion is CSS or SMIL inside the SVG, so it plays in a README image.

import { T } from "./tile.mjs";
import { THEME } from "./theme.mjs";

const lv = () => [
  { f: "#34302C", r: 2.4 },
  { f: "#7A716A", r: 4 },
  { f: "#C4BCB4", r: 4.4 },
  { f: "#F4F1EC", r: 4.7 },
  { f: T.accent, r: 4.9 },
];

export const VARIANTS = {
  scan: { name: "RADAR SCAN", note: "an orange beam sweeps the year; every active day flares as it passes" },
  comet: { name: "COMET", note: "a comet snakes through every day and paints your active days orange" },
  drop: { name: "DOT RAIN", note: "the year falls into place week by week, holds, then rains again" },
  ripple: { name: "PEAK RIPPLE", note: "shock-waves pulse out from your busiest day across the grid" },
};

export function pulseGrid(days, variant, { x0 = 60, y0 = 74, pitch = 13.6 } = {}) {
  const first = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const cols = Math.ceil((first + days.length) / 7);
  const cells = days.map((d, n) => {
    const c = Math.floor((n + first) / 7);
    const r = (n + first) % 7;
    const LV = lv();
    const L = LV[d.level] ?? LV[0];
    return { ...d, c, r, x: +(x0 + c * pitch + pitch / 2).toFixed(1), y: +(y0 + r * pitch + pitch / 2).toFixed(1), L };
  });
  const width = cols * pitch;
  const height = 7 * pitch;
  const out = [];
  let css = "";

  if (variant === "scan") {
    const D = 6;
    out.push(...cells.map((k) => `<circle cx="${k.x}" cy="${k.y}" r="${k.L.r}" fill="${k.L.f}"/>`));
    out.push(
      ...cells
        .filter((k) => k.count > 0)
        .map((k) => `<circle class="fl" style="animation-delay:${((k.c / cols) * D).toFixed(2)}s" cx="${k.x}" cy="${k.y}" r="${k.L.r + 1.6}" fill="${T.accent}"/>`),
    );
    out.push(`<defs><linearGradient id="beam" x1="0" x2="1"><stop offset="0" stop-color="${T.accent}" stop-opacity="0"/><stop offset=".85" stop-color="${T.accent}" stop-opacity=".32"/><stop offset="1" stop-color="#FFE2D6" stop-opacity=".9"/></linearGradient></defs>
<g class="beam"><rect x="${x0 - 60}" y="${y0 - 8}" width="60" height="${height + 16}" fill="url(#beam)"/><rect x="${x0 - 1.5}" y="${y0 - 14}" width="2" height="${height + 28}" fill="#FFE2D6"/></g>`);
    css = `.fl{opacity:0;animation:fl ${D}s linear infinite backwards}
@keyframes fl{0%{opacity:.95}14%{opacity:0}100%{opacity:0}}
.beam{animation:beam ${D}s linear infinite}
@keyframes beam{from{transform:translateX(0)}to{transform:translateX(${width}px)}}`;
  }

  if (variant === "comet") {
    const D = 16;
    const off = "#5A524C";
    const head = "#FFE2D6";
    const order = [...cells].sort((a, b) => a.c - b.c || (a.c % 2 ? b.r - a.r : a.r - b.r));
    const n = order.length;
    const path = "M" + order.map((k) => `${k.x} ${k.y}`).join("L");
    order.forEach((k, idx) => {
      const t = idx / n;
      const a = Math.max(0.0001, t).toFixed(4);
      const b = Math.min(0.9999, t + 0.012).toFixed(4);
      if (k.count > 0) {
        out.push(`<circle cx="${k.x}" cy="${k.y}" r="${k.L.r}" fill="${k.L.f}"><animate attributeName="fill" dur="${D}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;${a};0.985" values="${off};${k.level >= 3 ? T.accent : "#FF9B73"};${off}"/><animate attributeName="r" dur="${D}s" repeatCount="indefinite" keyTimes="0;${a};${b};1" values="${k.L.r * 0.7};${k.L.r * 0.7};${k.L.r * 1.6};${k.L.r}"/></circle>`);
      } else out.push(`<circle cx="${k.x}" cy="${k.y}" r="${k.L.r}" fill="${k.L.f}"/>`);
    });
    const trail = [0, 1, 2, 3, 4, 5]
      .map((k) => `<circle r="${(6 - k * 0.8).toFixed(1)}" fill="${k ? T.accent : head}" opacity="${(1 - k * 0.15).toFixed(2)}"><animateMotion dur="${D}s" repeatCount="indefinite" begin="${(-k * 0.09).toFixed(2)}s" path="${path}"/></circle>`)
      .join("");
    // mat: a soft halo from a radial gradient (no blur filter to repaint every frame)
    if (THEME === "mat") out.push(`<defs><radialGradient id="halo"><stop offset="0" stop-color="${T.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></radialGradient></defs><circle r="16" fill="url(#halo)"><animateMotion dur="${D}s" repeatCount="indefinite" path="${path}"/></circle>${trail}`);
    else out.push(`<defs><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter></defs><g filter="url(#glow)" opacity=".8"><circle r="9" fill="${T.accent}"><animateMotion dur="${D}s" repeatCount="indefinite" path="${path}"/></circle></g>${trail}`);
  }

  if (variant === "drop") {
    const D = 9;
    for (let c = 0; c < cols; c++) {
      const t = (c / cols) * 0.45;
      const a = t.toFixed(4);
      const b = (t + 0.05).toFixed(4);
      const bb = (t + 0.065).toFixed(4);
      const kt = `0;${a};${b};${bb};0.9;0.97;1`;
      const dots = cells.filter((k) => k.c === c).map((k) => `<circle cx="${k.x}" cy="${k.y}" r="${k.L.r}" fill="${k.L.f}"/>`).join("");
      out.push(`<g>${dots}<animateTransform attributeName="transform" type="translate" dur="${D}s" repeatCount="indefinite" keyTimes="${kt}" values="0 -95;0 -95;0 4;0 0;0 0;0 34;0 -95"/><animate attributeName="opacity" dur="${D}s" repeatCount="indefinite" keyTimes="${kt}" values="0;0;1;1;1;0;0"/></g>`);
    }
  }

  if (variant === "ripple") {
    const D = 4;
    const peak = cells.reduce((m, k) => (k.count > m.count ? k : m), cells[0]);
    out.push(
      ...cells.map((k) => {
        const dist = Math.hypot(k.x - peak.x, k.y - peak.y);
        const begin = ((dist / 640) * D).toFixed(2);
        const r = k.L.r;
        return `<circle cx="${k.x}" cy="${k.y}" r="${r}" fill="${k.L.f}"><animate attributeName="r" dur="${D}s" begin="${begin}s" repeatCount="indefinite" keyTimes="0;.08;.22;1" values="${r};${(r * 1.7 + 1).toFixed(1)};${r};${r}"/></circle>`;
      }),
    );
    out.push(
      ...[0, 1, 2].map((k) => `<circle cx="${peak.x}" cy="${peak.y}" r="4" fill="none" stroke="${T.accent}" stroke-width="1.6"><animate attributeName="r" dur="${D}s" begin="${((k * D) / 3).toFixed(2)}s" repeatCount="indefinite" values="4;640"/><animate attributeName="opacity" dur="${D}s" begin="${((k * D) / 3).toFixed(2)}s" repeatCount="indefinite" values=".8;0"/></circle>`),
    );
    out.push(`<circle cx="${peak.x}" cy="${peak.y}" r="7" fill="${T.accent}" class="pulse"/>`);
  }

  return { body: out.join(""), css, width, height, cols };
}
