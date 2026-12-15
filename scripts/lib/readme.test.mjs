// Guards for the profile README: every picture is a real link (so a click
// never opens the raw SVG), every row of tiles fills the width exactly, and
// every tile it points at exists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { dotText, dotWidth } from "./dots.mjs";
import { parseCalendar, summarise } from "./github.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const README = readFileSync(join(ROOT, "README.md"), "utf8");

test("every image in the README sits inside its own link", () => {
  const imgs = [...README.matchAll(/<img\b[^>]*>/g)];
  assert.ok(imgs.length > 40, `expected the tile grid, found ${imgs.length} images`);
  for (const m of imgs) {
    const before = README.slice(0, m.index);
    const open = before.lastIndexOf("<a ");
    const close = before.lastIndexOf("</a>");
    assert.ok(open > close, `image is not wrapped in a link: ${m[0].slice(0, 90)}`);
    const after = README.slice(m.index + m[0].length, m.index + m[0].length + 4);
    assert.equal(after, "</a>", `link around ${m[0].slice(0, 60)} holds more than the image`);
  }
});

test("links point somewhere real", () => {
  for (const [, href] of README.matchAll(/<a href="([^"]+)"/g)) {
    assert.match(href, /^(https:\/\/|mailto:|\.\/)/, href);
  }
});

test("each tile row fills exactly 100% with no whitespace between tiles", () => {
  const panels = [...README.matchAll(/<p align="center">\n([\s\S]*?)\n<\/p>/g)].map((m) => m[1]).filter((p) => p.includes("assets/tiles/"));
  assert.equal(panels.length, 1, "expected one seamless tile panel");
  for (const panel of panels) {
    for (const row of panel.split("<br>\n")) {
      assert.doesNotMatch(row, /<\/a>\s+<a/, "whitespace between tiles opens a gap");
      const widths = [...row.matchAll(/width="([\d.]+)%"/g)].map((m) => Number(m[1]));
      const total = widths.reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(total - 100) < 0.01, `row adds up to ${total}%: ${row.slice(0, 80)}`);
      assert.ok(row.split("<img").slice(1).every((s) => s.includes('align="top"')), "tiles need align=top to sit flush");
    }
  }
});

test("every referenced tile exists and is an SVG with a title", () => {
  for (const [, file] of README.matchAll(/src="\.\/(assets\/tiles\/[^"]+)"/g)) {
    const path = join(ROOT, file);
    assert.ok(existsSync(path), `missing ${file}`);
    const svg = readFileSync(path, "utf8");
    assert.match(svg, /^<svg [^>]*viewBox=/);
    assert.match(svg, /<title>[^<]+<\/title>/);
  }
});

test("dot font draws text and measures it", () => {
  assert.equal(dotWidth("AB", 5), 5 * 11);
  assert.match(dotText("30+", { x: 0, y: 0 }), /<circle/);
  assert.throws(() => dotText("é", { x: 0, y: 0 }));
});

test("contribution calendar parser reads counts from tooltips", () => {
  const cells = Array.from({ length: 365 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10);
    return `<td data-date="${d}" id="contribution-day-component-${i}" data-level="${i % 5}"></td><tool-tip for="contribution-day-component-${i}" class="x">${i % 5 ? `${i % 5} contributions` : "No contributions"} on day.</tool-tip>`;
  }).join("");
  const days = parseCalendar(cells);
  assert.equal(days.length, 365);
  assert.equal(days[1].count, 1);
  assert.equal(days[0].count, 0);
  const s = summarise(days);
  assert.equal(s.active, 292);
  assert.equal(s.best, 4);
});
