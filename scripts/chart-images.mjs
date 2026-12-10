// Makes public/chart-images/<slug>.png for every printable chart.
// Run "npm run build" first (the Inter font comes from the build), then
// "npm run chart-images". Needs Chrome, like the browser tests. Not part of the build:
// the pictures are committed, and tests/chart-images.test.js fails when one is out of date.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp"; // comes with Next.js
import { CHARTS } from "../lib/charts.js";
import { CHART_IMAGE_SIZE, chartImageData, chartImageHash } from "../lib/chart-images.js";
import { SITE_NAME, SITE_URL } from "../lib/config.js";
import { THEME } from "./theme.mjs";

const host = new URL(SITE_URL).host;
if (host.startsWith("localhost")) throw new Error("Set NEXT_PUBLIC_SITE_URL (in .env.local): the address is printed on the pictures.");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const media = new URL("../.next/static/media/", import.meta.url);
const font = readFileSync(new URL(readdirSync(media).find((f) => /\.p\..*woff2$/.test(f)), media)).toString("base64");

function tables({ heads, sections }) {
  return sections
    .map(({ title, split, rows }) => {
      const size = Math.ceil(rows.length / split);
      const block = (part) =>
        `<table><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${part
          .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`;
      const parts = Array.from({ length: split }, (_, i) => rows.slice(i * size, (i + 1) * size)).filter((p) => p.length);
      return `<section>${title ? `<h2>${esc(title)}</h2>` : ""}<div class="blocks" style="grid-template-columns:repeat(${split},minmax(0,1fr))">${parts.map(block).join("")}</div></section>`;
    })
    .join("");
}

const html = (d) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:${CHART_IMAGE_SIZE.width}px;height:${CHART_IMAGE_SIZE.height}px;background:${THEME.page};color:${THEME.ink};font-family:Inter;display:flex;flex-direction:column}
header{background:${THEME.accent};color:${THEME.surface};padding:34px 40px 36px}
header p{font-size:26px;font-weight:600;opacity:.85}
h1{font-size:60px;letter-spacing:-1.5px;line-height:1.1;margin-top:6px}
main{flex:1;min-height:0;padding:24px 40px;font-size:var(--s);display:flex;flex-direction:column;justify-content:space-evenly;gap:12px}
h2{font-size:1.05em;margin-bottom:.35em;color:${THEME.accent}}
.blocks{display:grid;gap:16px;align-items:start}
table{width:100%;border-collapse:collapse;background:${THEME.surface};border:1px solid ${THEME.line};font-variant-numeric:tabular-nums}
th{background:${THEME.tint};font-size:.82em;font-weight:600;text-align:left;vertical-align:bottom}
th,td{padding:var(--p) .5em;line-height:1.2;white-space:nowrap}
td+td{font-weight:600}
tr+tr td,tbody tr td{border-top:1px solid ${THEME.line}}
.note{font-size:20px;line-height:1.4;color:${THEME.muted}}
footer{display:flex;justify-content:space-between;padding:20px 40px 26px;font-size:24px;color:${THEME.muted};border-top:1px solid ${THEME.line}}
footer b{color:${THEME.ink}}
</style><header><p>${SITE_NAME}</p><h1>${esc(d.name)} Chart</h1></header>
<main>${tables(d)}${d.note ? `<p class="note">${esc(d.note)}</p>` : ""}</main>
<footer><b>${host}</b><span>${host}${d.path}</span></footer>`;

const out = new URL("../public/chart-images/", import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const page = await browser.newPage({ viewport: CHART_IMAGE_SIZE });
const hashes = {};
for (const chart of CHARTS) {
  await page.setContent(html(chartImageData(chart)));
  await page.evaluate(() => document.fonts.ready);
  // The largest text, then the roomiest rows, that still fit.
  const fit = await page.evaluate(() => {
    const main = document.querySelector("main");
    const root = document.documentElement.style;
    const fits = () => main.scrollHeight <= main.clientHeight && [...document.querySelectorAll("table")].every((t) => t.offsetWidth <= parseFloat(getComputedStyle(t.parentElement).gridTemplateColumns) + 1);
    let size = 34;
    let pad = 2;
    const set = () => { root.setProperty("--s", `${size}px`); root.setProperty("--p", `${pad}px`); };
    for (set(); !fits() && size > 12; set()) size -= 0.5;
    for (; fits() && pad < 22; set()) pad += 0.5;
    pad -= 0.5;
    set();
    return { size, pad, ok: fits() };
  });
  if (!fit.ok || fit.size < 16) throw new Error(`${chart.slug} does not fit: ${JSON.stringify(fit)}`);
  const png = await sharp(await page.screenshot()).png({ palette: true, colours: 64, compressionLevel: 9, effort: 10 }).toBuffer();
  writeFileSync(new URL(`${chart.slug}.png`, out), png);
  hashes[chart.slug] = chartImageHash(chart);
  console.log(`${chart.slug}: ${fit.size}px text, ${Math.round(png.length / 1024)} KB`);
}
await browser.close();
writeFileSync(new URL("../lib/chart-images.json", import.meta.url), `${JSON.stringify(hashes, null, 2)}\n`);
