// Postage-stamp project cards: perforated paper, a textured art window with the
// project's logo puffed up out of the surface, a postmark, and a warm glow.
// Everything is plain SVG + CSS so it animates inside a README <img>.

import { T, esc } from "./tile.mjs";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
const lum = (h) => {
  const [r, g, b] = hex(h).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Filters shared by every stamp in one SVG. */
export function stampDefs() {
  return `<defs>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .15  0 0 0 .11 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.1 .85"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="bulge" x="-60%" y="-60%" width="220%" height="220%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feGaussianBlur in="d" stdDeviation="8" result="b"/><feSpecularLighting in="b" surfaceScale="9" specularConstant=".9" specularExponent="10" lighting-color="#fff" result="hi"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in="hi" in2="b" operator="in" result="hi2"/><feOffset in="b" dx="5" dy="7" result="o"/><feComposite in="o" in2="b" operator="out" result="sh"/><feFlood flood-color="#000" flood-opacity=".42"/><feComposite in2="sh" operator="in" result="shade"/><feMerge><feMergeNode in="shade"/><feMergeNode in="hi2"/></feMerge></filter>
<filter id="puff" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feDiffuseLighting in="b" surfaceScale="5" diffuseConstant="1.25" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting><feSpecularLighting in="b" surfaceScale="5" specularConstant="1.1" specularExponent="24" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.12" result="shaded"/><feComposite in="shaded" in2="s" operator="arithmetic" k2="1" k3=".75" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in" result="body"/><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="sb"/><feOffset in="sb" dx="2.5" dy="4" result="so"/><feFlood flood-color="#120A04" flood-opacity=".5"/><feComposite in2="so" operator="in" result="drop"/><feMerge><feMergeNode in="drop"/><feMergeNode in="body"/></feMerge></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.6" result="n"/><feComposite in="SourceGraphic" in2="n" operator="in"/></filter>
</defs>`;
}

export const STAMP_CSS = `
.fl{animation:fl 7s ease-in-out infinite;transform-box:view-box}
@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.gl{animation:gl 7s ease-in-out infinite}
@keyframes gl{0%,100%{opacity:.55}50%{opacity:1}}
.lift{animation:lift var(--cyc) ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%;opacity:0}
@keyframes lift{0%,2%{opacity:0;transform:translateY(6px)}5%,13%{opacity:1;transform:none}16%,100%{opacity:0;transform:translateY(6px)}}
.sh{animation:sh var(--cyc) ease-in-out infinite;opacity:0}
@keyframes sh{0%,2%{opacity:0}5%,13%{opacity:1}16%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.lift,.sh{opacity:1}}
`;

/**
 * Still stamps: the browser draws a still image once, but redraws the whole
 * card (lighting filters included) on every frame while anything in it moves.
 * So on the mat the stamps hold still and their link tag stays up.
 */
export const STILL_STAMP_CSS = `.fl,.gl{animation:none}.lift,.sh{animation:none;opacity:1}`;

/** Perforated outline as a path: a rectangle with semicircular bites. */
function perforated(x, y, w, h, p = 11, r = 3.6) {
  const nx = Math.max(2, Math.round(w / p));
  const ny = Math.max(2, Math.round(h / p));
  const sx = w / nx;
  const sy = h / ny;
  const bite = (cx, cy, ex, ey) => `L${(cx - ex * r).toFixed(2)} ${(cy - ey * r).toFixed(2)}A${r} ${r} 0 0 0 ${(cx + ex * r).toFixed(2)} ${(cy + ey * r).toFixed(2)}`;
  let d = `M${x} ${y}`;
  for (let i = 1; i < nx; i++) d += bite(x + i * sx, y, 1, 0);
  d += `L${x + w} ${y}`;
  for (let i = 1; i < ny; i++) d += bite(x + w, y + i * sy, 0, 1);
  d += `L${x + w} ${y + h}`;
  for (let i = 1; i < nx; i++) d += bite(x + w - i * sx, y + h, -1, 0);
  d += `L${x} ${y + h}`;
  for (let i = 1; i < ny; i++) d += bite(x, y + h - i * sy, 0, -1);
  return d + "Z";
}

/**
 * A stamp centred on (cx, cy).
 * logo(x, y, s) must draw the logo in a square of side s.
 */
export function stamp({ id, cx, cy, w, h, rot = 0, brand, name, value, logo, tag, post, postColor, k = 0, cycle = 20, float = 0 }) {
  const x = -w / 2;
  const y = -h / 2;
  const inset = Math.round(w * 0.075);
  const ax = x + inset;
  const ay = y + inset;
  const aw = w - inset * 2;
  const ah = h - inset * 2 - Math.round(h * 0.07);
  const dark = mix(brand, "#120C08", 0.62);
  const mid = mix(brand, "#120C08", 0.25);
  const ink = lum(brand) > 0.55 ? "#1A140F" : "#F6EEE2";
  const ls = Math.round(Math.min(aw, ah) * 0.44);
  const lx = ax + (aw - ls) / 2;
  const ly = ay + (ah - ls) / 2 + ah * 0.04;
  const outline = perforated(x, y, w, h);
  const ring = 30;
  const postmark = post
    ? `<g transform="translate(${(x + w * 0.78).toFixed(1)} ${(y + h * 0.82).toFixed(1)}) rotate(-14)" opacity=".86" filter="url(#ink)" fill="none" stroke="${postColor}" stroke-width="1.6">
<circle r="${ring}"/><circle r="${ring - 6}" stroke-width=".9"/>
<path id="pm-${id}" d="M${-(ring - 10)} 0a${ring - 10} ${ring - 10} 0 1 1 ${2 * (ring - 10)} 0a${ring - 10} ${ring - 10} 0 1 1 ${-2 * (ring - 10)} 0" stroke="none"/>
<text font-family="${T.mono}" font-size="5.6" font-weight="700" letter-spacing=".12em" fill="${postColor}" stroke="none"><textPath href="#pm-${id}" startOffset="2">${esc(post)}</textPath></text>
<text y="3" text-anchor="middle" font-family="${T.mono}" font-size="8.5" font-weight="800" fill="${postColor}" stroke="none">${esc(value)}</text>
${[0, 1, 2, 3].map((q) => `<path d="M${ring + 4} ${-12 + q * 8}q8 -5 16 0t16 0t16 0t16 0" stroke-width="1.4"/>`).join("")}
</g>`
    : "";
  const tagW = Math.max(60, Math.round(tag.length * 5.4 + 22));
  return `<g transform="translate(${cx} ${cy})">
<ellipse class="gl" style="animation-delay:${-float}s" cx="0" cy="${h * 0.05}" rx="${Math.min(w * 0.72, cx - 34)}" ry="${Math.min(h * 0.62, cy - h * 0.05 - 34)}" fill="${mix(brand, "#FFD9B0", 0.55)}" opacity=".7" filter="url(#soft)" fill-opacity=".22"/>
<g class="fl" style="animation-delay:${-float}s"><g transform="rotate(${rot})">
<path d="${outline}" transform="translate(3 6)" fill="#000" opacity=".42" filter="url(#soft)"/>
<path d="${outline}" fill="#F4ECDF"/>
<path d="${outline}" fill="#000" filter="url(#paper)"/>
<clipPath id="art-${id}"><rect x="${ax}" y="${ay}" width="${aw}" height="${ah}"/></clipPath>
<g clip-path="url(#art-${id})">
<linearGradient id="ag-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(brand, "#FFFFFF", 0.18)}"/><stop offset=".55" stop-color="${brand}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
<rect x="${ax}" y="${ay}" width="${aw}" height="${ah}" fill="url(#ag-${id})"/>
<rect x="${ax}" y="${ay}" width="${aw}" height="${ah}" fill="${dark}" filter="url(#paint)" opacity=".55"/>
<rect x="${lx}" y="${ly}" width="${ls}" height="${ls}" rx="${ls * 0.26}" fill="${brand}" filter="url(#bulge)"/>
<g filter="url(#puff)">${logo(lx, ly, ls)}</g>
<text x="${ax + 7}" y="${ay + 13}" font-family="${T.mono}" font-size="6.4" font-weight="700" letter-spacing=".14em" fill="${ink}">${esc(name.toUpperCase())}</text>
<text x="${ax + 7}" y="${ay + 22}" font-family="${T.mono}" font-size="5.4" letter-spacing=".14em" fill="${ink}" opacity=".75">INDIA · ${esc(value)}</text>
</g>
<rect x="${ax}" y="${ay}" width="${aw}" height="${ah}" fill="none" stroke="#1A140F" stroke-opacity=".18"/>
<text x="${x + w - inset}" y="${y + h - inset + 1}" text-anchor="end" font-family="${T.mono}" font-size="7" font-weight="800" letter-spacing=".08em" fill="#3A2A1F">${esc(value)}</text>
<text x="${x + inset}" y="${y + h - inset + 1}" font-family="${T.mono}" font-size="5.6" letter-spacing=".16em" fill="#7A6A5C">@ABDULMUNAFZ</text>
${postmark}
</g>
<g class="lift" style="--cyc:${cycle}s;animation-delay:${k * (cycle / 8)}s"><rect x="${-tagW / 2}" y="${y - 30}" width="${tagW}" height="18" rx="9" fill="#0E0D0C" stroke="#3A3531"/><text x="0" y="${y - 18}" text-anchor="middle" font-family="${T.mono}" font-size="7.4" font-weight="700" letter-spacing=".12em" fill="${T.text}">${esc(tag)}</text></g>
</g>
</g>`;
}
