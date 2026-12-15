#!/usr/bin/env node
// Builds every profile tile (assets/tiles/*.svg) and README.md from
// data/profile.json plus live GitHub numbers.
//
//   node scripts/build.mjs            live data, falls back to data/live.json
//   node scripts/build.mjs --offline  only data/live.json (CI validation)
//
// Each section has its own visual idea (halftone hero, app dock, browser and
// phone mockups, bento numbers, dot equalizer, brand-tinted project cards,
// terminal stack, medal timeline) and a dot-matrix heading.

import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { T, setInk, tile, pill, para, wrap, esc, dataUri, icon } from "./lib/tile.mjs";
import { dotText, dotWidth, colorRange } from "./lib/dots.mjs";
import { fetchCalendar, fetchRepos, summarise } from "./lib/github.mjs";
import { iso } from "./lib/iso.mjs";
import { pulseGrid } from "./lib/pulse.mjs";
import { mat, FRAME } from "./lib/mat.mjs";
import { recolor, THEME, LEVELS as THEME_LEVELS } from "./lib/theme.mjs";
import { stamp, stampDefs, STAMP_CSS, STILL_STAMP_CSS } from "./lib/stamp.mjs";
import { koi, loop } from "./lib/koi.mjs";
import { crab, CRAB_CSS, CRAB_DEFS } from "./lib/crab.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "tiles");
const ICONS = join(ROOT, "scripts", "icons");
const BRAND = join(ROOT, "assets", "brand");
const P = JSON.parse(readFileSync(join(ROOT, "data", "profile.json"), "utf8"));
const W = 840;
const offline = process.argv.includes("--offline");

// ------------------------------------------------------------------ live data
const LIVE_FILE = join(ROOT, "data", "live.json");
let live = existsSync(LIVE_FILE) ? JSON.parse(readFileSync(LIVE_FILE, "utf8")) : null;
if (!offline) {
  try {
    const [days, repo] = await Promise.all([fetchCalendar(P.login), fetchRepos(P.login)]);
    live = { updated: new Date().toISOString().slice(0, 10), ...repo, days };
    writeFileSync(LIVE_FILE, JSON.stringify(live) + "\n");
  } catch (err) {
    if (!live) throw err;
    console.warn(`live data unavailable (${err.message}); using data/live.json from ${live.updated}`);
  }
}
if (!live) throw new Error("no live data: run once without --offline");
const sum = summarise(live.days);
const fmt = (n) => n.toLocaleString("en-US");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const panels = [];
let current = null;
const panel = () => panels.push((current = []));
const row = (...tiles) => current.push(tiles);
// Tiles are written once the layout is known, so the cutting mat behind
// them can be drawn in panel coordinates and line up across tiles.
function save(file, svg, href, alt, w) {
  return { file, svg, href, alt, w };
}
function writePanels() {
  for (const pn of panels) {
    const heightOf = (t) => +t.svg.match(/height="([\d.]+)"/)[1];
    const PH = pn.reduce((s, r) => s + Math.max(...r.map(heightOf)), 0);
    let oy = 0;
    for (const r of pn) {
      let ox = 0;
      for (const t of r) {
        const w = (t.w / 100) * W;
        const h = heightOf(t);
        const at = { ox: Math.round(ox * 100) / 100, oy, w, h, PW: W, PH };
        const svg = t.svg.replace(/<!--MAT:([\d.]+):(mat|plain)-->/, (_, tint, kind) => mat({ ...at, tint: +tint, plain: kind === "plain" }));
        writeFileSync(join(OUT, t.file), recolor(svg));
        ox += w;
      }
      oy += Math.max(...r.map(heightOf));
    }
  }
}
const REPOS = `https://github.com/${P.login}?tab=repositories`;
const PORTFOLIO = P.links[0].href;
const ACHIEVEMENTS = `${PORTFOLIO.replace(/\/$/, "")}/achievements`;

// ------------------------------------------------------------------ helpers
const MAT_THEME = THEME === "mat";
/** Inks inside dark screens (terminals, the phone): the same in every theme. */
const SCREEN = { text: "#F4F1EC", muted: "#9A938C", faint: "#6E6862", body: "#CFC8C1", item: "#E8E2DA" };
/** Section heading: small mono index with a rule, then the title in dot-matrix. */
function heading(x, y, num, title, { pitch = MAT_THEME ? 3.6 : 3.3, color = T.text, accent = null } = {}) {
  const colors = accent ? colorRange(title, accent, T.accent) : {};
  return `<text x="${x}" y="${y}" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">${esc(num)}</text>
<rect x="${x + 22}" y="${y - 4}" width="14" height="1" fill="${T.accent}"/>
${dotText(title, { x, y: y + 10, pitch, fill: color, colors, ...(MAT_THEME ? { r: pitch * 0.44 } : {}) })}`;
}

const squircle = (x, y, s, fill) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.26}" fill="${fill}"/>`;

const LUCIDE = {
  message: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>`,
};
const lucide = (name, x, y, s, color) =>
  `<g transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[name]}</g>`;

/** The project's real logo, or the mark its own app header uses. */
function logoMark(id, x, y, s) {
  const clip = `lg-${id}-${Math.round(x)}-${Math.round(y)}`;
  const img = (file) =>
    `<defs><clipPath id="${clip}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.24}"/></clipPath></defs><image href="${dataUri(file, "image/png")}" x="${x}" y="${y}" width="${s}" height="${s}" clip-path="url(#${clip})"/>`;
  switch (id) {
    case "sudowall":
      return img(join(BRAND, "sudowall-icon.png"));
    case "shiftops":
    case "floodguard":
    case "acreexpress":
      return img(join(BRAND, "projects", `${id}.png`));
    case "aegislab": // shield favicon of aegislab.vercel.app
      return `${squircle(x, y, s, "#F5F5F5")}<g transform="translate(${x} ${y}) scale(${s / 32})"><path d="M16 4 6 8v7c0 6.3 4.3 11.4 10 13 5.7-1.6 10-6.7 10-13V8z" fill="none" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/></g>`;
    case "chatalyze": // ChatAlyze navbar mark: MessageSquare on a tinted square
      return `${squircle(x, y, s, "#26223F")}${lucide("message", x + s * 0.25, y + s * 0.26, s * 0.5, "#8B7DFF")}`;
    case "dayflow": // Dayflow sidebar mark: Sun on the accent square
      return `${squircle(x, y, s, "#2B2420")}${lucide("sun", x + s * 0.25, y + s * 0.25, s * 0.5, "#EA6A2E")}`;
    case "greensight": // GreenSight AI's 🌿 mark
      return `${squircle(x, y, s, "#143A24")}<text x="${x + s / 2}" y="${y + s * 0.69}" text-anchor="middle" font-size="${s * 0.5}">🌿</text>`;
    case "isl": // the app window title's 🤟 mark
      return `${squircle(x, y, s, "#3A2C12")}<text x="${x + s / 2}" y="${y + s * 0.69}" text-anchor="middle" font-size="${s * 0.5}">🤟</text>`;
    default:
      throw new Error(`no logo for ${id}`);
  }
}

function linkGlyph(id, cx, cy, ink, s = 22) {
  switch (id) {
    case "globe":
      return `<g fill="none" stroke="${ink}" stroke-width="1.8"><circle cx="${cx}" cy="${cy}" r="9.5"/><ellipse cx="${cx}" cy="${cy}" rx="4.2" ry="9.5"/><path d="M${cx - 9.5} ${cy}H${cx + 9.5}"/></g>`;
    case "download":
      return `<g fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M${cx} ${cy - 9}V${cy + 3}M${cx - 5.5} ${cy - 2.5}L${cx} ${cy + 3}L${cx + 5.5} ${cy - 2.5}M${cx - 9} ${cy + 9}H${cx + 9}"/></g>`;
    case "mail":
      return `<g fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"><rect x="${cx - 10}" y="${cy - 7}" width="20" height="14" rx="2.5"/><path d="M${cx - 9.5} ${cy - 6}L${cx} ${cy + 1}L${cx + 9.5} ${cy - 6}"/></g>`;
    default:
      return icon(join(ICONS, `${id}.svg`), cx - s / 2, cy - s / 2, s, ink);
  }
}

// =============================================================== PANEL ONE
panel();

// ---------------------------------------------------------------- hero
{
  setInk("onmat");
  const h = 340;
  const l1 = "ABDUL MUNAF Z";
  const l2 = "FULL STACK + AI";
  // the name fills the full width now that there is no photo
  const p = Math.min(9, Math.floor(((W - 64) / dotWidth(l2, 1)) * 10) / 10);
  const y2 = 68 + p * 7 + 20;
  const items = ["LAUNCHING SUDOWALL.TECH", "FREELANCE · ACREEXPRESS.COM", "30+ HACKATHONS · 7+ WINS", "TOP 20 · HACKER HOUSE GOA", "OPEN TO FULL-STACK + AI ROLES", "COIMBATORE, INDIA"];
  const seq = items.map((t) => `●  ${t}`).join("      ") + "      ";
  const L = Math.round(seq.length * 7.3);
  const tick = (x) => `<text x="${x}" y="${h - 17}" class="mono" font-size="10" fill="${T.muted}" textLength="${L}" lengthAdjust="spacing" xml:space="preserve">${esc(seq)}</text>`;
  const body = `
<circle cx="38" cy="36" r="3.5" fill="${T.accent}" class="pulse"/>
<text x="50" y="40" class="mono" font-size="10" fill="${T.muted}">GITHUB  /  ${P.login}</text>
${dotText(l1, { x: 32, y: 68, pitch: p, ...(MAT_THEME ? { r: p * 0.42, cls: "dt big" } : {}) })}
${dotText(l2, { x: 32, y: y2, pitch: p, colors: colorRange(l2, "+ AI", T.accent), ...(MAT_THEME ? { r: p * 0.42, cls: "dt big" } : {}) })}
<text x="${W - 32}" y="40" text-anchor="end" class="mono" font-size="9.5" fill="${T.muted}"><tspan fill="${T.accent}">●</tspan>  AVAILABLE · ${esc(P.location.toUpperCase())}</text>
<text x="34" y="${y2 + p * 7 + 30}" class="mono" font-size="10.5" fill="${T.muted}">FULL-STACK DEVELOPER  ·  AI / ML  ·  FOUNDER, SUDOWALL</text>
<g transform="translate(34 ${y2 + p * 7 + 44})">
  <rect width="176" height="30" rx="15" fill="${T.accent}"/>
  <circle cx="16" cy="15" r="3.5" fill="${T.onAccent}" class="blink"/>
  <text x="28" y="19" class="mono nos" font-size="9.5" font-weight="700" fill="${T.onAccent}">NOW · SUDOWALL.TECH</text>
  <rect x="184.5" y=".5" width="196" height="29" rx="14.5" fill="${MAT_THEME ? T.band : "none"}" ${MAT_THEME ? `fill-opacity=".55" ` : ""}stroke="${T.outline}"/>
  <text x="282.5" y="19" text-anchor="middle" class="mono" font-size="9.5" fill="${T.text}">FREELANCE · ACREEXPRESS</text>
</g>
<rect x="0" y="${h - 42}" width="${W}" height="42" fill="${T.band}"/>
<rect x="0" y="${h - 42}" width="${W}" height="1" fill="${T.line}"/>
<g class="marquee">${tick(20)}${tick(20 + L)}</g>`;
  const css = `.marquee{animation:mq 40s linear infinite}@keyframes mq{to{transform:translateX(-${L}px)}}`;
  const svg = tile({ w: W, h, title: `${P.name} — ${P.role}`, corners: { tl: 1, tr: 1 }, edges: { bottom: true }, glow: { cx: 60, cy: -60, r: 720 }, body, css });
  row(save("hero.svg", svg, PORTFOLIO, `${P.name} — ${P.role}. Now launching SudoWall (sudowall.tech).`, 100));
}

// ---------------------------------------------------------------- app dock
// Mat theme: two rows of four, each icon with its name and address beside it,
// so the text stays readable when GitHub shrinks the page on narrow screens.
if (MAT_THEME) {
  setInk("onmat");
  const cols = 4;
  const w = W / cols;
  const h = 84;
  const rows = [P.links.slice(0, cols), P.links.slice(cols)];
  rows.forEach((links, r) => {
    row(
      ...links.map((l, c) => {
        const ink = l.ink ?? "#FFFFFF";
        const s = 46;
        const edge = FRAME + 6;
        // one dark panel spanning all eight tiles, rounded only at its corners
        const px0 = c === 0 ? edge : -30;
        const px1 = c === cols - 1 ? w - edge : w + 30;
        const py0 = r === 0 ? 12 : -30;
        const py1 = r === 1 ? h - 12 : h + 30;
        const top = r === 0 ? 12 : 0;
        const bottom = r === 1 ? h - 12 : h;
        const cy = (top + bottom) / 2;
        const ix = c === 0 ? edge + 14 : 16;
        const iy = cy - s / 2;
        const tx = ix + s + 14;
        const gid = `gl${r}${c}`;
        const subs = l.sub.map((t, k) => `<text x="${tx}" y="${(l.sub.length > 1 ? cy + 9 : cy + 13) + k * 13}" font-size="11.5" font-weight="500" fill="#BFE6D2">${esc(t)}</text>`).join("");
        const body = `
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
${r === 1 ? `<rect x="${px0}" y="${py0}" width="${px1 - px0}" height="${py1 - py0 + 4}" rx="26" fill="#003322" opacity=".22"/>` : ""}
<rect x="${px0}" y="${py0}" width="${px1 - px0}" height="${py1 - py0}" rx="26" fill="${T.well}" stroke="${T.wellLine}"/>
${r === 0 ? `<rect x="${c === 0 ? edge + 14 : 0}" y="${h - 0.5}" width="${c === 0 ? w - edge - 14 : c === cols - 1 ? w - edge - 14 : w}" height="1" fill="${T.wellLine}" opacity=".7"/>` : ""}
${c > 0 ? `<rect x="0" y="${top + 14}" width="1" height="${bottom - top - 28}" fill="${T.wellLine}" opacity=".7"/>` : ""}
<rect x="${ix + 1}" y="${iy + 3}" width="${s - 2}" height="${s}" rx="14" fill="#001F15" opacity=".45"/>
<rect x="${ix}" y="${iy}" width="${s}" height="${s}" rx="14" fill="${l.color}"/>
<rect x="${ix}" y="${iy}" width="${s}" height="${s}" rx="14" fill="url(#${gid})"/>
<rect x="${ix + 0.5}" y="${iy + 0.5}" width="${s - 1}" height="${s - 1}" rx="13.5" fill="none" stroke="#FFFFFF" stroke-opacity=".28"/>
${linkGlyph(l.glyph, ix + s / 2, cy, ink)}
<g class="nos"><text x="${tx}" y="${l.sub.length > 1 ? cy - 8 : cy - 4}" class="mono" font-size="12.5" font-weight="800" fill="${T.text}" style="letter-spacing:.08em">${esc(l.label)}</text>${subs}</g>`;
        const svg = tile({ w, h, title: `${l.label}: ${l.href}`, edges: {}, body });
        return save(`link-${l.id}.svg`, svg, l.href, `${l.label} — ${l.href.replace(/^mailto:/, "")}`, 100 / cols);
      }),
    );
  });
} else {
  setInk("onmat");
  const n = P.links.length;
  const w = W / n;
  const h = 134;
  row(
    ...P.links.map((l, i) => {
      const first = i === 0;
      const last = i === n - 1;
      const ink = l.ink ?? "#FFFFFF";
      const s = 50;
      const x = w / 2 - s / 2;
      const gid = `gl${i}`;
      // on the mat: crisp sans URLs, a touch larger, with no outline (the strip is dark already)
      const subs = MAT_THEME
        ? l.sub.map((t, j) => `<text x="${w / 2}" y="${109 + j * 11}" text-anchor="middle" font-size="9" font-weight="500" fill="#BFE6D2">${esc(t)}</text>`).join("")
        : l.sub.map((t, j) => `<text x="${w / 2}" y="${108 + j * 10}" text-anchor="middle" font-family="${T.mono}" font-size="8" fill="${T.faint}">${esc(t)}</text>`).join("");
      const edge = MAT_THEME ? FRAME + 6 : 12;
      const bx = first ? edge : -30;
      const bw = w - bx + (last ? -edge : 30);
      const body = `
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
${MAT_THEME ? `<rect x="${bx}" y="15" width="${bw}" height="${h - 24}" rx="30" fill="#003322" opacity=".2"/><rect x="${bx}" y="13" width="${bw}" height="${h - 24}" rx="30" fill="#003322" opacity=".14"/>` : ""}
<rect x="${bx}" y="12" width="${bw}" height="${h - 24}" rx="30" fill="${T.well}" stroke="${T.wellLine}"/>
${MAT_THEME ? `<rect x="${x + 1}" y="25" width="${s - 2}" height="${s}" rx="15" fill="#001F15" opacity=".45"/>` : ""}
<rect x="${x}" y="22" width="${s}" height="${s}" rx="15" fill="${l.color}" ${l.id === "email" ? `stroke="#55504B"` : ""}/>
<rect x="${x}" y="22" width="${s}" height="${s}" rx="15" fill="url(#${gid})"/>
${MAT_THEME ? `<rect x="${x + 0.5}" y="22.5" width="${s - 1}" height="${s - 1}" rx="14.5" fill="none" stroke="#FFFFFF" stroke-opacity=".28"/>` : ""}
${linkGlyph(l.glyph, w / 2, 47, ink)}
${MAT_THEME ? `<g class="nos"><text x="${w / 2}" y="93" text-anchor="middle" class="mono" font-size="9.5" font-weight="800" fill="${T.text}">${esc(l.label)}</text>${subs}</g>` : `<text x="${w / 2}" y="94" text-anchor="middle" class="mono" font-size="9" font-weight="700" fill="${T.text}">${esc(l.label)}</text>
${subs}`}`;
      const svg = tile({ w, h, title: `${l.label}: ${l.href}`, edges: { bottom: true }, body });
      return save(`link-${l.id}.svg`, svg, l.href, `${l.label} — ${l.href.replace(/^mailto:/, "")}`, 100 / n);
    }),
  );
}

// ---------------------------------------------------------------- now: browser + phone mockups
{
  setInk("onmat");
  const w = W / 2;
  const h = 304;
  const sw = P.now.product;
  const fl = P.now.freelance;
  const wordmark = dataUri(join(BRAND, "sudowall-wordmark.png"), "image/png");
  const bx = 24;
  const by = 80;
  const bw = w - 48;
  const bh = 200;
  // the real end of `npx -y sudowall demo --quick --ci` (SudoWall README)
  const term = [
    ["$", "npx -y sudowall demo --quick", "", SCREEN.muted],
    ["✕", "email customer list to ticket address", "DENIED", T.accent],
    ["✕", "refund 4,900 USD on a 25 USD order", "BLOCKED", T.accent],
    ["✓", "refund 25 USD for damaged goods", "ALLOWED", "#3BD16F"],
    ["✓", "ledger verify, then after an edit", "CAUGHT", "#3BD16F"],
  ]
    .map(([m, t, v, c], i) => {
      const y = by + 112 + i * 16;
      return `<g class="dt" style="--d:${10 + i * 14}"><text x="${bx + 16}" y="${y}" font-family="${T.mono}" font-size="9" fill="${c}">${esc(m)}</text><text x="${bx + 30}" y="${y}" font-family="${T.mono}" font-size="9" fill="${i ? SCREEN.body : SCREEN.text}">${esc(t)}</text>${v ? `<text x="${bx + bw - 14}" y="${y}" text-anchor="end" font-family="${T.mono}" font-size="8.5" font-weight="700" fill="${c}">${v}</text>` : ""}</g>`;
    })
    .join("");
  const left = `
${heading(24, 30, "01", "NOW BUILDING", { pitch: 3 })}
<text x="${w - 24}" y="30" text-anchor="end" class="mono" font-size="9" font-weight="700" fill="${T.accent}">● ${esc(sw.status)} · ${esc(sw.url.toUpperCase())} ↗</text>
<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="12" fill="#121110" stroke="#3A3531"/>
<path d="M${bx} ${by + 12}a12 12 0 0 1 12-12h${bw - 24}a12 12 0 0 1 12 12v16H${bx}z" fill="#24211F"/>
<circle cx="${bx + 16}" cy="${by + 14}" r="4" fill="#FF5F57"/><circle cx="${bx + 29}" cy="${by + 14}" r="4" fill="#FEBC2E"/><circle cx="${bx + 42}" cy="${by + 14}" r="4" fill="#28C840"/>
<rect x="${bx + 96}" y="${by + 6}" width="${bw - 192}" height="16" rx="8" fill="#151413"/>
<text x="${bx + bw / 2}" y="${by + 17.5}" text-anchor="middle" font-family="${T.mono}" font-size="8.6" fill="${SCREEN.muted}">sudowall.tech</text>
${logoMark("sudowall", bx + 16, by + 42, 42)}
<image href="${wordmark}" x="${bx + 68}" y="${by + 46}" height="20" width="${Math.round((20 * 452) / 75)}"/>
<text x="${bx + 69}" y="${by + 80}" font-family="${T.mono}" font-size="8.6" fill="${SCREEN.muted}">Nothing moves until it's checked.</text>
<rect x="${bx + 14}" y="${by + 96}" width="${bw - 28}" height="1" fill="#2A2725"/>
${term}`;

  const px = w - 152;
  const py = 72;
  const pw = 126;
  const ph = 214;
  const right = `
${heading(24, 30, "02", "FREELANCE", { pitch: 3 })}
${logoMark("acreexpress", 24, 82, 46)}
<text x="80" y="102" font-size="21" font-weight="800" fill="${T.text}" letter-spacing="-.02em">${esc(fl.name)}</text>
<text x="81" y="120" class="mono" font-size="8.6" fill="${T.muted}">REAL ESTATE · TAMIL NADU</text>
${para(24, 156, fl.blurb, { width: px - 44, size: 11.5, lh: 1.5, fill: T.body }).svg}
<g transform="translate(24 254)"><rect width="82" height="24" rx="12" fill="none" stroke="${T.live}" stroke-opacity=".6"/><circle cx="14" cy="12" r="3.5" fill="${T.live}" class="pulse"/><text x="24" y="16" class="mono" font-size="8.6" font-weight="700" fill="${T.live}">LIVE</text></g>
<text x="116" y="270" font-family="${T.mono}" font-size="9.5" fill="${T.text}">acreexpress.com ↗</text>
<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="20" fill="#0F0E0E" stroke="#4A4541" stroke-width="2"/>
<rect x="${px + pw / 2 - 18}" y="${py + 8}" width="36" height="9" rx="4.5" fill="#000"/>
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a73aa"/><stop offset="1" stop-color="#cfe3f1"/></linearGradient></defs>
<rect x="${px + 8}" y="${py + 24}" width="${pw - 16}" height="42" rx="8" fill="url(#sky)"/>
<text x="${px + 18}" y="${py + 42}" font-size="11.5" font-weight="800" fill="#fff">acre</text><text x="${px + 18}" y="${py + 57}" font-size="11.5" font-weight="800" fill="#fff">express</text>
<rect x="${px + 8}" y="${py + 74}" width="${pw - 16}" height="16" rx="8" fill="#1F1D1C"/><text x="${px + 18}" y="${py + 85}" font-family="${T.mono}" font-size="6.8" fill="${SCREEN.faint}">Search land, plots…</text>
${["BUY", "RENT", "SELL"].map((t, i) => `<rect x="${px + 8 + i * 37}" y="${py + 96}" width="33" height="13" rx="6.5" fill="${i ? "#1F1D1C" : "#3a73aa"}"/><text x="${px + 24.5 + i * 37}" y="${py + 105}" text-anchor="middle" font-family="${T.mono}" font-size="6.5" fill="#fff">${t}</text>`).join("")}
${[0, 1].map((k) => `<rect x="${px + 8}" y="${py + 116 + k * 44}" width="${pw - 16}" height="38" rx="7" fill="#1A1918"/><rect x="${px + 12}" y="${py + 120 + k * 44}" width="30" height="30" rx="5" fill="${k ? "#5d7d4a" : "#a9874f"}"/><rect x="${px + 48}" y="${py + 124 + k * 44}" width="52" height="5" rx="2.5" fill="#4A4541"/><rect x="${px + 48}" y="${py + 134 + k * 44}" width="34" height="4" rx="2" fill="#34302D"/><rect x="${px + 48}" y="${py + 142 + k * 44}" width="22" height="4" rx="2" fill="#3a73aa"/>`).join("")}
<text x="${px + pw / 2}" y="${py + ph - 7}" text-anchor="middle" font-size="7" fill="${SCREEN.faint}">தமிழ் · English</text>`;
  row(
    save("now-sudowall.svg", tile({ w, h, title: `Now building: SudoWall — ${sw.href}`, corners: {}, edges: { right: true, bottom: true }, body: left, glow: { cx: w, cy: 0, r: 380, color: "#D7F04A", o: 0.12 } }), sw.href, `Now building SudoWall — ${sw.url}`, 50),
    save("now-acreexpress.svg", tile({ w, h, title: `Freelance: AcreExpress — ${fl.href}`, corners: {}, edges: { bottom: true }, body: right, glow: { cx: w, cy: h, r: 360, color: "#3a73aa", o: 0.22 } }), fl.href, `Freelance: AcreExpress — ${fl.url}`, 50),
  );
}

// ---------------------------------------------------------------- now building: install strip (top panel)
{
  setInk("onmat");
  const h = 132;
  const lw = (W * 2) / 3;
  const rw = W / 3;
  const cmds = [
    ["npx -y sudowall demo --quick", "30 s: watch it stop a poisoned ticket"],
    ["npx -y sudowall setup", "protect every agent app here"],
    ["npm install -g sudowall", "or keep the CLI installed"],
  ];
  const left = `
<text x="24" y="28" class="mono" font-size="9" font-weight="700" fill="${T.accent}">01 · GET SUDOWALL</text>
<text x="${lw - 24}" y="28" text-anchor="end" class="mono" font-size="8.6" fill="${T.faint}">COPY · PASTE · RUN</text>
<rect x="24" y="40" width="${lw - 48}" height="${h - 58}" rx="10" fill="#121110" stroke="#3A3531"/>
${cmds
  .map(
    ([c, note], i) =>
      `<g class="dt" style="--d:${i * 12}"><text x="40" y="${62 + i * 21}" font-family="${T.mono}" font-size="10.5" fill="${T.accent}">$</text><text x="54" y="${62 + i * 21}" font-family="${T.mono}" font-size="10.5" fill="${SCREEN.text}">${esc(c)}</text><text x="290" y="${62 + i * 21}" font-family="${T.mono}" font-size="9.5" fill="${MAT_THEME ? SCREEN.muted : SCREEN.faint}"># ${esc(note)}</text></g>`,
  )
  .join("")}
`;
  const right = `
<text x="22" y="28" class="mono" font-size="9" font-weight="700" fill="${T.muted}">PUBLISHED ON</text>
<rect x="22" y="44" width="38" height="20" rx="3" fill="#CB3837"/><text x="41" y="58" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="${T.sans}">npm</text>
<text x="70" y="58" font-family="${T.mono}" font-size="10.5" fill="${T.text}">sudowall</text>
${icon(join(ICONS, "github.svg"), 31, 76, 20, T.text)}
<text x="70" y="91" font-family="${T.mono}" font-size="10" fill="${T.text}">@abdulmunafz/sudowall</text>
<text x="22" y="${h - 14}" class="mono" font-size="8.4" font-weight="700" fill="${T.accent}">VIEW PACKAGE ↗</text>`;
  row(
    save("now-install.svg", tile({ w: lw, h, title: "Install SudoWall", corners: {}, edges: { right: true, bottom: true }, body: left }), "https://github.com/ABDULMUNAFZ/sudowall#quickstart", "Install SudoWall: npx -y sudowall demo --quick · npx -y sudowall setup · npm install -g sudowall", 200 / 3),
    save("now-npm.svg", tile({ w: rw, h, title: "SudoWall on npm and GitHub Packages", corners: {}, edges: { bottom: true }, body: right, glow: { cx: rw, cy: h, r: 260, o: 0.5 } }), "https://www.npmjs.com/package/sudowall", "SudoWall on npm (sudowall) and GitHub Packages (@abdulmunafz/sudowall)", 100 / 3),
  );
}

// ------------------------------------------------ (same panel continues: one seamless background)

// ---------------------------------------------------------------- numbers bento
{
  setInk("onmat");
  const w = W / 4;
  const h = 176;
  const tiles = [
    {
      bg: T.accent,
      body: `<text x="22" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.onAccent}">03 · HACKATHONS</text>${dotText("30+", { x: 22, y: 58, pitch: 7, fill: T.onAccent })}<text x="22" y="150" class="mono" font-size="9" fill="${T.accentMuted}">TAKEN PART IN</text>`,
      title: "30+ hackathons taken part in",
      href: ACHIEVEMENTS,
    },
    {
      bg: T.bg,
      body: `<text x="22" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">04 · WINS</text>${[44, 32, 20].map((r, i) => `<circle cx="160" cy="100" r="${r}" fill="none" stroke="${i === 2 ? T.accent : T.outline}" stroke-width="1.6" stroke-dasharray="1 4.5"/>`).join("")}<circle cx="160" cy="100" r="5" fill="${T.accent}" class="pulse"/>${dotText("7+", { x: 22, y: 58, pitch: 7, colors: { 1: T.accent } })}<text x="22" y="150" class="mono" font-size="9" fill="${T.muted}">PODIUMS &amp; FINALS</text>`,
      title: "7+ hackathon wins",
      href: ACHIEVEMENTS,
    },
    {
      bg: T.cream,
      body: `<text x="22" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.creamText}">05 · HACKER HOUSE</text>${dotText("TOP", { x: 22, y: 50, pitch: 3, fill: T.accent })}${dotText("20", { x: 22, y: 78, pitch: 6.4, fill: T.creamText })}<path d="M168 68c-9 0-15 7-15 15 0 11 15 25 15 25s15-14 15-25c0-8-6-15-15-15z" fill="${T.accent}"/><circle cx="168" cy="83" r="5" fill="${T.cream}"/><text x="22" y="150" class="mono" font-size="9" fill="${T.creamMuted}">SELECTED · GOA 2026</text>`,
      title: "Top 20, Hacker House Goa",
      href: ACHIEVEMENTS,
    },
    {
      bg: T.night,
      body: `<text x="22" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">06 · OPEN SOURCE</text>${dotText(String(live.repos), { x: 22, y: 58, pitch: 7, fill: T.nightText })}<text x="${w - 22}" y="104" text-anchor="end" font-size="24" fill="${T.accent}">★</text><text x="${w - 22}" y="124" text-anchor="end" class="mono" font-size="9" fill="${T.nightText}">${live.stars} STARS</text><text x="22" y="150" class="mono" font-size="9" fill="${T.nightMuted}">PUBLIC REPOS · LIVE</text>`,
      title: `${live.repos} public repositories, ${live.stars} stars`,
      href: REPOS,
    },
  ];
  row(...tiles.map((t, i) => save(`num-${i + 1}.svg`, tile({ w, h, title: t.title, corners: {}, edges: { right: i < 3, bottom: true }, body: t.body, bg: t.bg }), t.href, t.title, 25)));
}

// ---------------------------------------------------------------- track record: 3D calendar + spotlight tour
{
  setInk("onmat");
  const h = 462;
  const days = live.days;
  const first = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const size = 10;
  const maxBar = 74;
  const ox = 30 + 7 * size * Math.cos(Math.PI / 6);
  const oy = 74 + maxBar;
  const { pt, poly, box } = iso({ ox, oy, size });
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const heightOf = (c) => (c === 0 ? 0 : 3 + Math.pow(c / maxCount, 0.55) * (maxBar - 3));
  const LEVELS = THEME_LEVELS;
  const cells = days.map((d, n) => ({ ...d, i: Math.floor((n + first) / 7), j: (n + first) % 7 }));
  const order = [...cells].sort((a, b) => a.i + a.j - (b.i + b.j) || a.i - b.i);
  // the tour: five busiest days, newest first
  const tour = [...cells].sort((a, b) => b.count - a.count).slice(0, 5).sort((a, b) => b.date.localeCompare(a.date));
  const STEP = 3;
  const CYCLE = STEP * tour.length;
  const g = 0.86;
  const shapes = order.map((c) => {
    const i0 = c.i + (1 - g) / 2;
    const j0 = c.j + (1 - g) / 2;
    const [i1, j1] = [i0 + g, j0 + g];
    const hh = heightOf(c.count);
    if (!hh) return `<polygon points="${poly([pt(i0, j0), pt(i1, j0), pt(i1, j1), pt(i0, j1)])}" fill="${T.empty}" stroke="${T.emptyLine}" stroke-width=".6"/>`;
    const k = tour.indexOf(c);
    const color = k >= 0 ? T.accent : LEVELS[Math.min(4, c.level)];
    return `<g class="rise" style="animation-delay:${(c.i * 0.022 + c.j * 0.01).toFixed(3)}s">${box({ i0, j0, i1, j1, h: hh, color })}${
      k >= 0 ? `<g class="spot s${k}" style="animation-delay:${k * STEP}s">${box({ i0, j0, i1, j1, h: hh, color: "#FFE2D6" })}</g>` : ""
    }</g>`;
  });
  // light beams + base rings for the tour, drawn above everything
  const beams = tour
    .map((c, k) => {
      const [bx, by] = pt(c.i + 0.5, c.j + 0.5);
      const top = by - heightOf(c.count);
      return `<g class="spot s${k}" style="animation-delay:${k * STEP}s"><defs><linearGradient id="bm${k}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${T.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></linearGradient></defs><rect x="${(bx - 4).toFixed(1)}" y="${(top - 70).toFixed(1)}" width="8" height="70" fill="url(#bm${k})"/><ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="16" ry="9" fill="none" stroke="${T.accent}" stroke-width="1.4"/><circle cx="${bx.toFixed(1)}" cy="${(top - 76).toFixed(1)}" r="3" fill="${T.accent}"/></g>`;
    })
    .join("");
  const longDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase();
  const shortDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const dx = 28;
  const dy = 344;
  const details = tour
    .map((c, k) => `<g class="spot s${k}" style="animation-delay:${k * STEP}s">${dotText(String(c.count), { x: dx, y: dy + 12, pitch: 4, fill: T.accent, cls: "nd" })}<text x="${dx + dotWidth(String(c.count), 4) + 10}" y="${dy + 38}" font-size="12" fill="${T.text}">contributions</text><text x="${dx}" y="${dy + 62}" class="mono" font-size="9" fill="${T.muted}">${longDay(c.date)}</text></g>`)
    .join("");
  const dotsProgress = tour.map((_, k) => `<circle cx="${dx + 150 + k * 12}" cy="${dy - 4}" r="3" fill="${T.dim}"/><circle class="spot s${k}" style="animation-delay:${k * STEP}s" cx="${dx + 150 + k * 12}" cy="${dy - 4}" r="3" fill="${T.accent}"/>`).join("");
  const sx = 586;
  const stat = (y, lbl, val, sub, accent = false) =>
    `<text x="${sx}" y="${y}" class="mono" font-size="9" fill="${T.muted}">${lbl}</text>${dotText(val, { x: sx, y: y + 10, pitch: 3.4, fill: accent ? T.accent : T.text, cls: "nd" })}${sub ? `<text x="${sx + dotWidth(val, 3.4) + 10}" y="${y + 33}" font-size="11.5" fill="${T.muted}">${esc(sub)}</text>` : ""}`;
  const legend = LEVELS.map((c, k) => `<rect x="${92 + k * 15}" y="${h - 34}" width="10" height="10" rx="2" fill="${c}"/>`).join("");
  const body = `
${heading(28, 32, "07", "TRACK RECORD")}
${shapes.join("")}
${beams}
<rect x="${sx - 26}" y="70" width="1" height="250" fill="${T.line}"/>
<circle cx="${sx + 4}" cy="78" r="4" fill="${T.accent}" class="pulse"/>
<text x="${sx + 16}" y="82" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">LAST 12 MONTHS</text>
${stat(110, "CONTRIBUTIONS", fmt(sum.total), `${sum.active} active days`)}
${stat(166, "STREAK · CURRENT / BEST", `${sum.current}/${sum.best}`, "days")}
${stat(222, "PEAK DAY", String(sum.peak.count), `on ${shortDay(sum.peak.date)}`, true)}
<text x="${sx}" y="296" class="mono" font-size="9" fill="${T.muted}">AVG / DAY</text><text x="${sx + 84}" y="296" class="mono" font-size="9.5" font-weight="700" fill="${T.text}">${sum.average.toFixed(2)}</text>
<text x="${dx}" y="${dy}" class="mono" font-size="9" font-weight="700" fill="${T.muted}">SPOTLIGHT · TOP DAYS</text>${dotsProgress}
${details}
<text x="28" y="${h - 54}" font-size="14" font-weight="800" fill="${T.text}">@${P.login}</text>
<text x="28" y="${h - 25}" class="mono" font-size="9" fill="${T.muted}">LESS</text>${legend}<text x="${92 + 5 * 15 + 6}" y="${h - 25}" class="mono" font-size="9" fill="${T.muted}">MORE</text>
<text x="${W - 28}" y="${h - 25}" text-anchor="end" class="mono" font-size="9" fill="${T.muted}">${shortDay(sum.from)} → ${shortDay(sum.to)}</text>`;
  const css = `.rise{animation:rise .8s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes rise{from{opacity:0;transform:translateY(16px)}}
.spot{opacity:0;animation:spot ${CYCLE}s linear infinite}
@keyframes spot{0%{opacity:0}3%,${Math.round(100 / tour.length) - 3}%{opacity:1}${Math.round(100 / tour.length)}%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.spot.s0{opacity:1}}`;
  row(save("track.svg", tile({ w: W, h, title: `${fmt(sum.total)} contributions in the last 12 months`, edges: { bottom: true }, body, css, glow: { cx: W, cy: 0, r: 460, o: 0.5 } }), `https://github.com/${P.login}`, `3D contribution calendar: ${fmt(sum.total)} contributions in the last year, ${sum.active} active days, streak ${sum.current}/${sum.best}, peak ${sum.peak.count} on ${sum.peak.date}`, 100));
}

// ---------------------------------------------------------------- year replay: comet over the dot calendar (replaces the snake)
{
  setInk("onmat");
  const g = pulseGrid(live.days, "comet", { x0: 60, y0: 66, pitch: 13.6 });
  const h = 66 + g.height + 34;
  const months = [];
  let last = -1;
  live.days.forEach((d, n) => {
    const m = +d.date.slice(5, 7);
    const c = Math.floor((n + new Date(`${live.days[0].date}T00:00:00Z`).getUTCDay()) / 7);
    if (m !== last && c < g.cols - 1) {
      last = m;
      months.push({ c, t: new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }).slice(0, 3).toUpperCase() });
    }
  });
  if (months.length > 1 && months[1].c - months[0].c < 3) months.shift();
  const monthLabels = months.map((mo) => `<text x="${(60 + mo.c * 13.6).toFixed(1)}" y="${h - 14}" class="mono" font-size="8.5" fill="${T.faint}">${mo.t}</text>`);
  const body = `
<text x="28" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">07 · REPLAY</text>
<text x="112" y="34" class="mono" font-size="9.5" fill="${T.muted}">A COMET RETRACES EVERY DAY OF THE YEAR AND LIGHTS UP THE ONES I SHIPPED</text>
${["S", "", "T", "", "T", "", "S"].map((l, r) => (l ? `<text x="36" y="${(66 + r * 13.6 + 10).toFixed(1)}" class="mono" font-size="8.5" fill="${T.faint}">${l}</text>` : "")).join("")}
${g.body}
${monthLabels.join("")}`;
  row(save("replay.svg", tile({ w: W, h, title: "Contribution year replayed by a comet", edges: { bottom: true }, body, css: g.css, glow: { cx: 0, cy: h, r: 380, o: 0.35 } }), `https://github.com/${P.login}`, `Animated replay of ${fmt(sum.total)} contributions: a comet travels through every day of the last year and lights up active days`, 100));
}

// ---------------------------------------------------------------- projects
{
  setInk("onmat");
  const head = `
${heading(28, 32, "08", "THINGS I'VE BUILT")}
<text x="${W - 28}" y="52" text-anchor="end" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">${String(P.projects.length).padStart(2, "0")} PROJECTS · ALL ${live.repos} REPOS ↗</text>`;
  row(save("projects-head.svg", tile({ w: W, h: 76, title: "Things I've built", edges: { bottom: true }, body: head }), REPOS, `Things I've built — ${P.projects.length} projects, all ${live.repos} repositories`, 100));

  const num = (p) => String(P.projects.indexOf(p) + 1).padStart(2, "0");
  const slug = (p) => p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  const linkTile = (p, k, w, { lastCol }) => {
    const l = p.links[k];
    const primary = k === 0;
    const pw = 92;
    const pillSvg = primary
      ? `<rect x="22" y="12" width="${pw}" height="26" rx="13" fill="${T.accent}"/>`
      : `<rect x="22.5" y="12.5" width="${pw - 1}" height="25" rx="12.5" fill="${MAT_THEME ? T.chip : "none"}" stroke="${T.outline}"/>`;
    const kindText = `<text x="${22 + pw / 2}" y="28.5" text-anchor="middle" class="mono${primary && MAT_THEME ? " nos" : ""}" font-size="8.8" font-weight="700" fill="${primary ? T.onAccent : T.text}">${esc(l.kind)} ↗</text>`;
    const tx = 22 + pw + 12;
    const max = Math.floor((w - tx - 12) / 5.3);
    const t = l.text;
    let lines = [t];
    if (t.length > max) {
      const cut = Math.max(t.lastIndexOf("/", max), t.lastIndexOf(".", max), t.lastIndexOf("-", max));
      const at = cut > 8 ? cut + (t[cut] === "/" ? 0 : 1) : max;
      lines = [t.slice(0, at), t.slice(at)];
      if (lines[1].length > max) lines[1] = lines[1].slice(0, max - 1) + "…";
    }
    const urlSvg = lines.map((s, q) => `<text x="${tx}" y="${lines.length === 1 ? 29 : 23 + q * 12}" font-family="${T.mono}" font-size="8.8" fill="${primary ? T.text : T.muted}">${esc(s)}</text>`).join("");
    return save(`p${num(p)}-link${k + 1}.svg`, tile({ w, h: 50, title: `${l.kind}: ${l.href}`, edges: { right: !lastCol, bottom: k === 1 }, body: pillSvg + kindText + urlSvg }), l.href, `${p.name} ${l.kind.toLowerCase()}: ${l.text}`, (w / W) * 100);
  };

  const feat = P.projects.filter((p) => p.featured);
  const rest = P.projects.filter((p) => !p.featured);
  const CYCLE = 2.6 * P.projects.length;
  const host = (p) => new URL(p.links[0].href).hostname.replace(/^www\./, "").toUpperCase().slice(0, 24);
  const won = (p) => /FINALIST|PRIZE|WIN|1ST|2ND|3RD/.test(p.tag);
  const stampOf = (p, o) =>
    (MAT_THEME ? (svg) => `<g class="nos">${svg}</g>` : (svg) => svg)(stamp({ id: slug(p), brand: p.brand, name: p.name, value: `Nº ${num(p)}`, logo: (x, y, s) => logoMark(p.logo, x, y, s), tag: `${p.links[0].kind} ↗`, post: `${p.tag} · `, postColor: won(p) ? T.accent : "#4A3626", k: P.projects.indexOf(p), cycle: CYCLE, float: P.projects.indexOf(p) * 1.3, ...o }));
  {
    const w = W / 2;
    const h = 396;
    row(
      ...feat.map((p, j) => {
        const badge = j === 0 ? "● BUILDING NOW" : "★ GRAND FINALIST";
        let cy = 168;
        const chips = p.stack
          .split(" · ")
          .map((c) => {
            const cw = Math.round(c.length * 6.2 + 20);
            const s = `<rect x="236.5" y="${cy + 0.5}" width="${cw - 1}" height="21" rx="10.5" fill="${T.chip}" fill-opacity="${MAT_THEME ? ".9" : ".7"}" stroke="${T.chipLine}"/><text x="${236 + cw / 2}" y="${cy + 14.6}" text-anchor="middle" class="mono nos" font-size="8.4" fill="${T.chipText}">${esc(c.toUpperCase())}</text>`;
            cy += 27;
            return s;
          })
          .join("");
        const tag = wrap(p.tag, 160, 8.6, 0.72);
        const body = `
${stampDefs()}
<text x="28" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">${num(p)}</text><text x="50" y="34" class="mono" font-size="9.5" fill="${T.muted}">FEATURED</text>
${stampOf(p, { cx: 122, cy: 190, w: 176, h: 222, rot: j === 0 ? -4 : 3.5 })}
<text x="236" y="84" class="mono" font-size="9" font-weight="700" fill="${j === 0 ? T.accent : T.gold}">${badge}</text>
<text x="235" y="118" font-size="27" font-weight="800" fill="${T.text}" letter-spacing="-.02em">${esc(p.name)}</text>
${tag.map((t, q) => `<text x="236" y="${138 + q * 13}" class="mono" font-size="8.6" fill="${T.accent}">${esc(t)}</text>`).join("")}
${chips}
${para(28, 334, p.blurb, { width: w - 56, size: 12, lh: 1.5, fill: T.body3 }).svg}`;
        return save(`p${num(p)}-${slug(p)}.svg`, tile({ w, h, title: p.name, edges: { right: j === 0, bottom: false }, body, css: STAMP_CSS + (MAT_THEME ? STILL_STAMP_CSS : "") }), p.links[0].href, `${p.name} — ${p.blurb}`, 50);
      }),
    );
    for (const k of [0, 1]) row(...feat.map((p, j) => linkTile(p, k, w, { lastCol: j === 1 })));
  }

  const w = W / 3;
  for (let r = 0; r < rest.length; r += 3) {
    const group = rest.slice(r, r + 3);
    row(
      ...group.map((p, j) => {
        const body = `
${stampDefs()}
<text x="22" y="34" class="mono" font-size="9.5" font-weight="700" fill="${T.accent}">${num(p)}</text>
${stampOf(p, { cx: w / 2, cy: 150, w: 146, h: 184, rot: [-3, 2.5, -1.5][j] })}
<text x="22" y="280" font-size="19" font-weight="800" fill="${T.text}" letter-spacing="-.01em">${esc(p.name)}</text>
<text x="22" y="298" class="mono" font-size="8.6" fill="${T.accent}">${esc(p.tag)}</text>
${para(22, 322, p.blurb, { width: w - 40, size: 11, lh: 1.45, fill: T.body2 }).svg}`;
        return save(`p${num(p)}-${slug(p)}.svg`, tile({ w, h: 382, title: p.name, edges: { right: j < 2, bottom: false }, body, css: STAMP_CSS + (MAT_THEME ? STILL_STAMP_CSS : "") }), p.links[0].href, `${p.name} — ${p.blurb}`, 100 / 3);
      }),
    );
    for (const k of [0, 1]) row(...group.map((p, j) => linkTile(p, k, w, { lastCol: j === 2 })));
  }
}

// ---------------------------------------------------------------- stack: terminal window
{
  setInk("onmat");
  const tx = 24;
  const ty = 78;
  const tw = W - 48;
  const colW = (tw - 56) / 2;
  const hot = new Set(["AWS", "Google Cloud", "Azure", "MCP", "Claude API", "Docker", "Kubernetes", "Terraform"]);
  const half = Math.ceil(P.skills.length / 2);
  const cols = [P.skills.slice(0, half), P.skills.slice(half)];
  const lineH = 15;
  const parts = [];
  let maxY = 0;
  cols.forEach((col, ci) => {
    let y = ty + 54;
    const x = tx + 20 + ci * (colW + 16);
    col.forEach((g) => {
      const dir = g.group.toLowerCase().replace(/\s*&\s*/g, "-").replace(/\s*\/\s*/g, "-").replace(/\s+/g, "-");
      parts.push(`<text x="${x}" y="${y}" font-family="${T.mono}" font-size="9.5"><tspan fill="${T.accent}">➜</tspan><tspan fill="#7FB4FF" dx="6">~/stack</tspan><tspan fill="${SCREEN.muted}" dx="6">ls</tspan><tspan fill="${SCREEN.text}" dx="6">${esc(dir)}/</tspan></text>`);
      y += lineH;
      let line = [];
      let len = 0;
      const maxChars = Math.floor((colW - 14) / 5.75);
      const flush = () => {
        parts.push(`<text x="${x + 14}" y="${y}" font-family="${T.mono}" font-size="9.5" xml:space="preserve">${line.join("")}</text>`);
        y += lineH;
        line = [];
        len = 0;
      };
      for (const it of g.items) {
        const token = it.replace(/\s+/g, "-").toLowerCase();
        if (len + token.length + 2 > maxChars && line.length) flush();
        line.push(`<tspan fill="${hot.has(it) ? T.accent : SCREEN.item}" font-weight="${hot.has(it) ? 700 : 400}">${esc(token)}</tspan><tspan>  </tspan>`);
        len += token.length + 2;
      }
      if (line.length) flush();
      y += 8;
    });
    maxY = Math.max(maxY, y);
  });
  const th = maxY - ty + 8;
  const h = ty + th + 26;
  const body = `
${heading(28, 32, "09", "STACK")}
<text x="${W - 28}" y="52" text-anchor="end" class="mono" font-size="9.5" fill="${T.muted}">READ FROM ${live.repos} REPOS · <tspan fill="${T.accent}">${MAT_THEME ? "YELLOW" : "ORANGE"} = CLOUD, INFRA &amp; AGENTS</tspan></text>
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="12" fill="#100F0E" stroke="#3A3531"/>
<path d="M${tx} ${ty + 12}a12 12 0 0 1 12-12h${tw - 24}a12 12 0 0 1 12 12v18H${tx}z" fill="#211F1D"/>
<circle cx="${tx + 16}" cy="${ty + 15}" r="4" fill="#FF5F57"/><circle cx="${tx + 29}" cy="${ty + 15}" r="4" fill="#FEBC2E"/><circle cx="${tx + 42}" cy="${ty + 15}" r="4" fill="#28C840"/>
<text x="${tx + tw / 2}" y="${ty + 19}" text-anchor="middle" font-family="${T.mono}" font-size="9" fill="${SCREEN.muted}">abdul@coimbatore: ~/stack — zsh</text>
<rect x="${tx + tw / 2}" y="${ty + 42}" width="1" height="${th - 54}" fill="#24211F"/>
${parts.join("")}
<rect x="${tx + tw - 30}" y="${ty + th - 22}" width="7" height="12" fill="${T.accent}" class="blink"/>`;
  row(save("stack.svg", tile({ w: W, h, title: "Stack, read from my repositories", edges: { bottom: true }, body }), REPOS, `Stack: ${P.skills.map((g) => `${g.group}: ${g.items.join(", ")}`).join("; ")}`, 100));
}

// ---------------------------------------------------------------- wins: medal timeline
{
  setInk("onmat");
  const h = 300;
  const wins = [...P.wins].reverse();
  const n = wins.length;
  const colW = (W - 40) / n;
  const ly = 136;
  const medal = (rank) =>
    rank === "1ST" ? { fill: T.accent, ink: T.onAccent, dash: false }
    : rank === "2ND" ? { fill: T.silver, ink: T.creamText, dash: false }
    : rank === "3RD" ? { fill: "#B4693A", ink: MAT_THEME ? "#FFFFFF" : "#1B1A19", dash: false }
    : { fill: T.chip, ink: T.accent, dash: true };
  let prevYear = null;
  const nodes = wins
    .map((wn, i) => {
      const cx = 20 + colW * i + colW / 2;
      const m = medal(wn.rank);
      const yr = String(wn.year);
      const yearSvg = wn.year !== prevYear ? dotText(yr, { x: cx - dotWidth(yr, 2.4) / 2, y: 84, pitch: 2.4, fill: T.muted, cls: "yr" }) : "";
      prevYear = wn.year;
      const ev = wrap(wn.event, colW - 8, 11, 0.56).slice(0, 2);
      const wh = wrap(wn.where, colW - 8, 8.2, 0.62).slice(0, 3);
      return `
${yearSvg}
<circle cx="${cx}" cy="${ly}" r="25" fill="${m.fill}" stroke="${m.dash ? T.accent : m.fill}" stroke-width="1.6" ${m.dash ? `stroke-dasharray="2 3"` : ""}/>
<text x="${cx}" y="${ly + 3.6}" text-anchor="middle" class="mono" font-size="${wn.rank.length > 4 ? 8.4 : 10}" font-weight="800" fill="${m.ink}" style="letter-spacing:.04em">${esc(wn.rank)}</text>
${ev.map((t, k) => `<text x="${cx}" y="${ly + 52 + k * 14}" text-anchor="middle" font-size="11" font-weight="700" fill="${T.text}">${esc(t)}</text>`).join("")}
${wh.map((t, k) => `<text x="${cx}" y="${ly + 56 + ev.length * 14 + k * 11}" text-anchor="middle" font-family="${T.mono}" font-size="8.2" fill="${T.muted}">${esc(t)}</text>`).join("")}`;
    })
    .join("");
  const body = `
${heading(28, 32, "10", "WINS & FINALS", { accent: "WINS" })}
<text x="${W - 28}" y="52" text-anchor="end" class="mono" font-size="9.5" fill="${T.muted}">2023 → 2026 · <tspan fill="${T.accent}">${P.wins.length} PODIUMS &amp; FINALS</tspan></text>
<path d="M36 ${ly}H${W - 36}" stroke="${T.track}" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/>
${nodes}`;
  row(save("wins.svg", tile({ w: W, h, title: "Wins and finals", edges: { bottom: true }, body, glow: { cx: 0, cy: h, r: 420, o: 0.5 } }), ACHIEVEMENTS, `Wins: ${P.wins.map((w) => `${w.rank} ${w.event} (${w.year})`).join("; ")}`, 100));
}

// ---------------------------------------------------------------- footer: ascii koi pond + crab buttons
{
  setInk("onmat");
  const h = 352;
  const t = "LET'S BUILD IT";
  const p = 6;
  const tw = dotWidth(t, p);
  const tx = Math.round((W - tw - p * 3) / 2);
  const ty = 150;
  const C = [W / 2, 186];
  const fish = [
    koi({ path: loop((a) => [C[0] + 330 * Math.cos(a), C[1] + 96 * Math.sin(a)]), dur: 24, seed: 3, kind: "ember" }),
    koi({ path: loop((a) => [C[0] - 300 * Math.sin(a), C[1] + 80 * Math.sin(2 * a)]), dur: 30, seed: 9, kind: "ghost", phase: 6, scale: 0.85 }),
    koi({ path: loop((a) => [C[0] + 120 + 190 * Math.cos(-a), C[1] - 20 + 70 * Math.sin(-a)]), dur: 17, seed: 21, kind: "gold", phase: 3, scale: 0.72 }),
  ];
  const body = `
${MAT_THEME ? `<defs><radialGradient id="haze"><stop offset="0" stop-color="#00573A" stop-opacity=".85"/><stop offset=".6" stop-color="#00573A" stop-opacity=".55"/><stop offset="1" stop-color="#00573A" stop-opacity="0"/></radialGradient></defs>` : `<defs><filter id="haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter></defs>`}
${heading(28, 32, "11", "GET IN TOUCH", { pitch: MAT_THEME ? 3 : 2.4, color: MAT_THEME ? T.text : T.muted })}
<text x="${W - 28}" y="40" text-anchor="end" class="mono" font-size="9" fill="${T.faint}">THE POND · 3 KOI MADE OF TEXT</text>
${fish.join("\n")}
${MAT_THEME ? `<ellipse cx="${C[0]}" cy="${ty + 24}" rx="${tw / 2 + 130}" ry="96" fill="url(#haze)"/>` : `<ellipse cx="${C[0]}" cy="${ty + 24}" rx="${tw / 2 + 70}" ry="62" fill="${T.bg}" opacity=".82" filter="url(#haze)"/>`}
${dotText(t, { x: tx, y: ty, pitch: p, ...(MAT_THEME ? { r: p * 0.42, cls: "dt big" } : {}) })}
<g class="blink">${dotText("_", { x: tx + tw + p * 2, y: ty, pitch: p, fill: T.accent, cls: "c" })}</g>
<text x="${W / 2}" y="${ty + 84}" text-anchor="middle" font-size="14" fill="${T.text}">Open to full-stack + AI roles, freelance builds and hackathon teams.</text>
<text x="${W / 2}" y="${h - 26}" text-anchor="middle" class="mono" font-size="9.5" fill="${T.muted}">${esc(P.email.toUpperCase())}  ·  ABDULMUNAF.IN  ·  ${esc(P.location.toUpperCase())}</text>`;
  row(save("footer.svg", tile({ w: W, h, title: "Let's build it — get in touch", edges: { bottom: false }, body, glow: { cx: W / 2, cy: h + 60, r: 560, o: 0.7 } }), `mailto:${P.email}`, `Get in touch: ${P.email}`, 100));

  const w = W / 3;
  const bh = 156;
  const btn = (file, text, href, alt, style, pose, i) => {
    const bw = 214;
    const bx = (w - bw) / 2;
    const by = 78;
    const bhh = 52;
    const face = (MAT_THEME
      ? { orange: ["#FF5A2A", "#B8321A", "#FFFFFF"], cream: ["#FFFFFF", "#9DBFB0", "#0F2A20"], dark: ["#02472F", "#012418", "#FFFFFF"] }
      : { orange: [T.accent, "#C2350F", "#1B1A19"], cream: ["#EFE6D8", "#A8957F", "#1B1A19"], dark: ["#2A2725", "#0E0D0C", T.text] })[style];
    const c = crab({ x: w / 2, y: by + 1, s: 1, pose });
    const button = `
<rect x="${bx}" y="${by + 7}" width="${bw}" height="${bhh}" rx="${bhh / 2}" fill="${face[1]}"/>
<rect x="${bx}" y="${by}" width="${bw}" height="${bhh}" rx="${bhh / 2}" fill="${face[0]}"${style === "dark" ? ` stroke="#4A4541"` : ""}/>
<rect x="${bx + 14}" y="${by + 4}" width="${bw - 28}" height="${bhh / 2.6}" rx="${bhh / 5}" fill="#fff" opacity="${style === "dark" ? 0.05 : 0.16}"/>
<text x="${bx + bw / 2}" y="${by + 36}" text-anchor="middle" class="mono nos" font-size="11" font-weight="800" fill="${face[2]}">${esc(text)}</text>`;
    const body = `${MAT_THEME ? CRAB_DEFS : stampDefs()}${c.back}${button}${c.front}
${MAT_THEME ? "" : `<text x="${w / 2}" y="${bh - 10}" text-anchor="middle" class="mono" font-size="7.6" fill="${T.faint}">${["DEFAULT", "PRESSED", "WAVING"][i]}</text>`}`;
    return save(file, tile({ w, h: bh, title: alt, corners: { bl: i === 0, br: i === 2 }, edges: {}, body, css: CRAB_CSS }), href, alt, 100 / 3);
  };
  row(
    btn("btn-contact.svg", "GET IN TOUCH ↗", `mailto:${P.email}`, `Email ${P.email}`, "orange", "peek", 0),
    btn("btn-resume.svg", "DOWNLOAD RESUME ↓", P.resume, "Download resume (PDF)", "cream", "hop", 1),
    btn("btn-sudowall.svg", "SUDOWALL.TECH ↗", P.now.product.href, "SudoWall — sudowall.tech", "dark", "wave", 2),
  );
}

writePanels();

// ================================================================== README
const img = (t) => `<a href="${esc(t.href)}"><img src="./assets/tiles/${t.file}" width="${+t.w.toFixed(4)}%" align="top" alt="${esc(t.alt)}"></a>`;
const panelHtml = (pn) => `<p align="center">\n${pn.map((r) => r.map(img).join("")).join("<br>\n")}\n</p>`;
const [A] = panels;

const readme = `<!-- Generated by scripts/build.mjs from data/profile.json. Edit those, not this file. -->
${panelHtml(A)}


<p align="center">
  <a href="https://github.com/yalongwastaken/git-koi"><img src="./koi/koi.gif" width="200" alt="A koi generated from Abdul Munaf Z's public GitHub activity" /></a>
</p>
<p align="center"><sub>My koi grows with my public GitHub activity · tiles rebuilt daily by <a href="./scripts/build.mjs"><code>scripts/build.mjs</code></a> · last data ${live.updated}</sub></p>
`;
writeFileSync(join(ROOT, "README.md"), readme);
console.log(`built ${panels.flat(2).length} tiles · ${fmt(sum.total)} contributions · ${live.repos} repos`);
