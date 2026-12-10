import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { CHARTS, CHARTS_PAGE, roundText } from "../lib/charts.js";
import { WIDGETS, WIDGETS_PAGE, chartShareCode, embedCode } from "../lib/widgets.js";
import { embedHtml } from "../lib/embed-html.js";
import { convert, formatSmart } from "../lib/convert.js";
import { PAGES } from "../lib/pages.js";
import { buildMetadata, buildTitle } from "../lib/seo.js";
import { siteEntries } from "../lib/site-urls.js";
import { SITE_NAME, SITE_URL } from "../lib/config.js";
import nextConfig, { SECURITY_HEADERS } from "../next.config.mjs";

const EXISTING = JSON.parse(readFileSync(new URL("./fixtures/existing-pages.json", import.meta.url), "utf8"));
const paths = siteEntries().map((e) => e.path);

const CHART_SLUGS =
  "cm-to-inch inch-to-cm kg-to-lbs lbs-to-kg feet-to-cm celsius-to-fahrenheit fahrenheit-to-celsius cups-to-ml ounces-to-grams km-to-miles minutes-to-hours seconds-to-minutes marla-to-sq-ft grams-to-kg psi-to-bar nm-to-ft-lbs mbps-to-mb-s kj-to-kcal kpa-to-psi cm-to-mm mb-to-gb".split(" ");

describe("printable charts", () => {
  it("has exactly the 21 chosen charts, each for an existing converter", () => {
    expect(CHARTS.map((c) => c.slug)).toEqual(CHART_SLUGS);
    for (const c of CHARTS) expect(PAGES.some((p) => p.slug === c.slug), c.slug).toBe(true);
  });

  it("every value matches the converter's factors", () => {
    for (const c of CHARTS) {
      for (const row of c.sections.flatMap((s) => s.rows)) {
        c.cols.forEach((col, i) => {
          if (col.text) return;
          const exact = convert(row.value, col.from ?? c.page.from, col.to, c.page.unitCategory, col.options);
          expect(row.cells[i], `${c.slug} ${row.label}`).toBe(roundText(exact, col.d));
          expect(Math.abs(Number(row.cells[i].replace(/,/g, "")) - exact), `${c.slug} ${row.label}`).toBeLessThanOrEqual(0.5 * 10 ** -col.d + 1e-9);
        });
      }
    }
  });

  // Independent of the engine: exact definitions written out by hand.
  it("known values are right", () => {
    const cells = (slug, label) => CHARTS.find((c) => c.slug === slug).sections.flatMap((s) => s.rows).find((r) => r.label === label).cells;
    expect(cells("inch-to-cm", "10")).toEqual(["25.4"]);
    expect(cells("feet-to-cm", "5'10\"")).toEqual(["177.8", "1.78"]);
    expect(cells("celsius-to-fahrenheit", "100")).toEqual(["212"]);
    expect(cells("cups-to-ml", "1 1/2")).toEqual(["354.9", "375", "24"]);
    expect(cells("minutes-to-hours", "90")).toEqual(["1.5", "1:30"]);
    expect(cells("seconds-to-minutes", "65")).toEqual(["1.08", "1:05"]);
    expect(cells("marla-to-sq-ft", "10")).toEqual(["2,722.5", "2,500", "2,250"]);
    expect(cells("mbps-to-mb-s", "100")).toEqual(["12.5", "1 min 20 s"]);
    expect(cells("mb-to-gb", "1,024")).toEqual(["1.024", "0.954"]);
    expect(cells("kj-to-kcal", "1,000")).toEqual(["239"]);
  });

  it("rows are unique and include the commonly searched values", () => {
    const labels = (slug) => CHARTS.find((c) => c.slug === slug).sections.flatMap((s) => s.rows).map((r) => r.label);
    for (const c of CHARTS) for (const s of c.sections) expect(new Set(s.rows.map((r) => r.label)).size, c.slug).toBe(s.rows.length);
    expect(labels("minutes-to-hours")).toEqual(expect.arrayContaining(["15", "20", "30", "45", "90", "120"]));
    expect(labels("marla-to-sq-ft")).toEqual(expect.arrayContaining(["5", "10", "12", "15", "20"]));
    expect(labels("mb-to-gb")).toEqual(expect.arrayContaining(["100", "500", "1,000", "1,024", "2,048", "10,000"]));
    expect(labels("cm-to-inch")).toHaveLength(100);
  });

  it("intros, FAQs and descriptions are unique and not copied from the converter pages", () => {
    const used = new Set(PAGES.flatMap((p) => [p.intro, p.usage, p.metaDescription, ...(p.faqs ?? []).flatMap((f) => [f.question, f.answer])]));
    for (const c of CHARTS) {
      expect(c.faqs.length, c.slug).toBeGreaterThanOrEqual(2);
      expect(c.faqs.length, c.slug).toBeLessThanOrEqual(3);
      for (const t of [c.intro, c.description, ...c.faqs.flatMap((f) => [f.question, f.answer])]) {
        expect(used.has(t), `${c.slug}: ${t}`).toBe(false);
        // "Which column should I use?" style questions may only appear once too.
        used.add(t);
      }
    }
  });

  it("titles are unique and under 60, descriptions 110-155 characters, related charts exist", () => {
    const pages = [...CHARTS, CHARTS_PAGE, WIDGETS_PAGE];
    const titles = siteEntries().map((e) => buildTitle(e.page.title));
    expect(new Set(titles).size).toBe(titles.length);
    for (const p of pages) {
      expect(buildTitle(p.title).length, p.path).toBeLessThan(60);
      expect(p.description.length, p.path).toBeGreaterThanOrEqual(110);
      expect(p.description.length, p.path).toBeLessThanOrEqual(155);
    }
    for (const c of CHARTS) {
      expect(c.related.length).toBeGreaterThanOrEqual(2);
      for (const r of c.related) expect(CHART_SLUGS.includes(r) && r !== c.slug, `${c.slug} -> ${r}`).toBe(true);
    }
  });
});

describe("widgets", () => {
  it("30 converters, no duplicates", () => {
    expect(WIDGETS).toHaveLength(30);
    expect(new Set(WIDGETS.map((w) => w.slug)).size).toBe(30);
  });

  it("the HTML is self-contained, noindex, and starts with the converter's own answer", () => {
    for (const w of WIDGETS) {
      const html = embedHtml(w);
      const p = w.page;
      expect(html, w.slug).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html, w.slug).toContain(`<span id="result">${formatSmart(convert(p.defaultValue ?? 1, p.from, p.to, p.unitCategory))}</span>`);
      expect(html, w.slug).not.toMatch(/<(script|img|iframe)[^>]+src=|<link|@import|url\(|fetch\(|document\.cookie|localStorage/);
      expect(html.match(/https?:\/\/[^"'\s<]+/g), w.slug).toEqual([SITE_URL]);
      expect(html, w.slug).not.toMatch(/^(import|export) /m);
    }
  });

  it("copied code links with the brand name only", () => {
    const anchors = (code) => [...code.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
    for (const w of WIDGETS) {
      expect(anchors(embedCode(w))).toEqual([SITE_NAME]);
      expect(embedCode(w)).toContain(`<iframe src="${SITE_URL}/embed/${w.slug}" width="100%" height="260" style="border:0;max-width:480px" loading="lazy" title="${w.name} converter"></iframe>`);
    }
    for (const c of CHARTS) expect(chartShareCode(c.slug)).toBe(`<a href="${SITE_URL}/charts/${c.slug}">${SITE_NAME}</a>`);
  });
});

describe("site safety", () => {
  it("no currency pages among the charts or widgets", () => {
    for (const x of [...CHARTS, ...WIDGETS]) {
      expect(x.page.category).not.toBe("currency-converter");
      expect(x.slug).not.toMatch(/usd|pkr|eur|gbp|aed|sar/);
    }
  });

  it("the sitemap gained only the charts, /charts and /widgets, and has no /embed", () => {
    const added = paths.filter((p) => !(p in EXISTING));
    expect(added.sort()).toEqual([CHARTS_PAGE.path, WIDGETS_PAGE.path, ...CHART_SLUGS.map((s) => `/charts/${s}`)].sort());
    expect(paths.some((p) => p.startsWith("/embed"))).toBe(false);
  });

  // tests/fixtures/existing-pages.json: the titles live on 2026-12-10, before the charts.
  // Changing a title on purpose? Update it there too.
  it("existing pages keep their URL, title and canonical", () => {
    const now = new Map(siteEntries().map((e) => [e.path, e.page]));
    for (const [path, title] of Object.entries(EXISTING)) {
      expect(now.has(path), path).toBe(true);
      const meta = buildMetadata({ title: now.get(path).title, description: "", path });
      expect(meta.title.absolute, path).toBe(title);
      expect(meta.alternates.canonical, path).toBe(path === "/" ? SITE_URL : `${SITE_URL}${path}`);
    }
  });

  it("only /embed/* may be framed; every other path keeps all security headers", async () => {
    const rules = await nextConfig.headers();
    const site = rules.find((r) => r.source === "/((?!embed/).*)");
    expect(site.headers).toBe(SECURITY_HEADERS);
    const embed = rules.find((r) => r.source === "/embed/:path+").headers;
    const get = (k) => embed.find((h) => h.key === k)?.value;
    expect(get("X-Frame-Options")).toBeUndefined();
    expect(get("Content-Security-Policy")).toMatch(/default-src 'none'.*frame-ancestors \*$/);
    expect(get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(rules.filter((r) => JSON.stringify(r.headers).includes("frame-ancestors *"))).toHaveLength(1);
  });
});
