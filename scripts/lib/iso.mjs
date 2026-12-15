// Isometric helpers for the 3D contribution calendar.

export function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.max(0, Math.min(255, Math.round(c * factor))));
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function iso({ ox, oy, size }) {
  const cx = size * Math.cos(Math.PI / 6);
  const cy = size * Math.sin(Math.PI / 6);
  const pt = (i, j, h = 0) => [ox + (i - j) * cx, oy + (i + j) * cy - h];
  const poly = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  // Visible faces of a box spanning [i0,i1]x[j0,j1] from height 0 to h.
  const box = ({ i0, j0, i1, j1, h, color }) =>
    `<polygon points="${poly([pt(i0, j1, h), pt(i1, j1, h), pt(i1, j1), pt(i0, j1)])}" fill="${shade(color, 0.72)}"/>` +
    `<polygon points="${poly([pt(i1, j0, h), pt(i1, j1, h), pt(i1, j1), pt(i1, j0)])}" fill="${shade(color, 0.52)}"/>` +
    `<polygon points="${poly([pt(i0, j0, h), pt(i1, j0, h), pt(i1, j1, h), pt(i0, j1, h)])}" fill="${shade(color, 1.08)}"/>`;
  return { cx, cy, pt, poly, box };
}
