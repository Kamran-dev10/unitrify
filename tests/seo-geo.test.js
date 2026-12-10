// The "SEO + GEO" additions: answer sentences, the working, fuller tables, unit notes,
// other units, homepage FAQs, chart pictures and the 30-day history parser.
import { existsSync, readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { PAGES, getPageBySlug, pageUrl } from "../lib/pages.js";
import { convert, getUnits } from "../lib/convert.js";
import { conversionStep, convertUnits, workingText } from "../lib/engine.js";
import { quickAnswerFor } from "../lib/quick-answer.js";
import { UNIT_CATEGORIES, getCategoryUnits } from "../lib/categories/index.js";
import { TABLE_VALUES } from "../lib/table-values.js";
import { UNIT_INFO } from "../lib/unit-info.js";
import { otherUnits } from "../lib/other-units.js";
import { HOME_FAQS } from "../lib/home-content.js";
import { CHARTS } from "../lib/charts.js";
import { chartImage, chartImageHash } from "../lib/chart-images.js";
import { keyConverters } from "../lib/popular.js";

const unit = (category, id) => getUnits(category).find((u) => u.id === id);
const num = (text) => Number(text.replace(/,/g, ""));

describe("conversion steps", () => {
  it("give the engine's result for every pair of units on the site", () => {
    const apply = (s, v) => {
      if (s.type === "reciprocal") return s.k / v;
      const x = s.type === "offset" ? v + s.before : v;
      const y = s.op === "÷" ? x / s.k : x * s.k;
      return s.type === "offset" ? y + s.after : y;
    };
    for (const c of UNIT_CATEGORIES) {
      const units = getCategoryUnits(c.id);
      for (const a of units) for (const b of units) {
        const expected = convertUnits(37, a, b);
        const got = apply(conversionStep(a, b), 37);
        expect(Math.abs(got - expected), `${c.id}: ${a.id} -> ${b.id}`).toBeLessThanOrEqual(Math.abs(expected) * 1e-6 + (a.kind === "affine" ? 1e-6 : 0));
      }
    }
  });

  it("the working reads like a person would write it", () => {
    const w = (v, from, to, c, neg) => workingText(v, unit(c, from), unit(c, to), neg);
    expect(w("25", "cm", "inch", "length")).toBe("25 cm ÷ 2.54 = 9.8425 in");
    expect(w("10", "inch", "cm", "length")).toBe("10 in × 2.54 = 25.4 cm");
    expect(w("25", "celsius", "fahrenheit", "temperature", true)).toBe("25 °C × 1.8 + 32 = 77 °F");
    expect(w("98.6", "fahrenheit", "celsius", "temperature", true)).toBe("(98.6 °F − 32) ÷ 1.8 = 37 °C");
    expect(w("30", "mpg-us", "l-100km", "fuel-consumption")).toBe("235.2146 ÷ 30 mpg (US) ≈ 7.8405 L/100 km");
    for (const bad of ["", "abc", "-5"]) expect(w(bad, "cm", "inch", "length")).toBe("");
    expect(w("0", "mpg-us", "l-100km", "fuel-consumption")).toBe("");
  });
});

describe("answer sentence", () => {
  it("cm to inches", () => {
    expect(quickAnswerFor(getPageBySlug("cm-to-inch"))).toBe("1 centimeter = 0.3937 inches; to convert, divide cm by 2.54.");
    expect(quickAnswerFor(getPageBySlug("minutes-to-hours"))).toBe("60 minutes = 1 hour; to convert, divide minutes by 60.");
  });

  it("every converter page has one sentence that matches the engine", () => {
    const seen = new Map();
    for (const p of PAGES) {
      const s = quickAnswerFor(p);
      expect(s, p.slug).not.toMatch(/undefined|NaN|null|Infinity/);
      expect(s.match(/\.(\s|$)/g), p.slug).toHaveLength(1);
      expect(seen.has(s) ? `${p.slug} = ${seen.get(s)}` : "", "two pages with one sentence").toBe(
        // The same plot under two names (1 kanal) may share its sentence.
        s.startsWith("1 kanal = 5,445") && seen.has(s) ? `${p.slug} = ${seen.get(s)}` : ""
      );
      seen.set(s, p.slug);
      if (p.tool === "plot") continue;
      const [, value, result] = s.match(/^([\d,.]+) [^=]+ = (-?[\d,.]+?),? /);
      const expected = convert(num(value), p.from, p.to, p.unitCategory);
      expect(Math.abs(num(result) - expected), `${p.slug}: ${s}`).toBeLessThanOrEqual(Math.max(5.1e-5, Math.abs(expected) * 5.1e-5));
    }
  });
});

describe("fuller tables on the 30 most used pages", () => {
  const slugs = [...new Set([...keyConverters(), ...CHARTS.map((c) => c.page)].map((p) => p.slug))];
  it("covers exactly those 30 pages", () => {
    expect(slugs).toHaveLength(30);
    expect(Object.keys(TABLE_VALUES).sort()).toEqual([...slugs].sort());
  });
  it("every whole value from 1 to 100, or a long list of looked-up values", () => {
    // Nobody looks up 37 MB in GB or 37 sq ft in marla: these use searched values instead.
    const OTHER = ["grams-to-kg", "mb-to-gb", "gb-to-tb", "sq-ft-to-marla"];
    for (const [slug, values] of Object.entries(TABLE_VALUES)) {
      expect(getPageBySlug(slug).tableRowSet, slug).toBe(values);
      expect(new Set(values).size, slug).toBeGreaterThan(60);
      expect(new Set(values).size, slug).toBeLessThan(140);
      if (!OTHER.includes(slug)) for (let i = 1; i <= 100; i++) expect(values, `${slug} ${i}`).toContain(i);
      expect(Math.max(...values), slug).toBeGreaterThanOrEqual(slug === "cups-to-ml" ? 100 : 200);
    }
  });
});

describe("about these units", () => {
  it("every unit on the 30 pages has 2-3 sentences, each text used for one unit", () => {
    for (const slug of Object.keys(TABLE_VALUES)) {
      const p = getPageBySlug(slug);
      for (const id of [p.from, p.to]) expect(UNIT_INFO[`${p.unitCategory}:${id}`], `${slug} ${id}`).toBeTruthy();
    }
    for (const [key, text] of Object.entries(UNIT_INFO)) {
      const [category, id] = key.split(":");
      expect(unit(category, id), key).toBeTruthy();
      const sentences = text.split(/[.!?]["”]?(?:\s|$)/).filter((s) => s.trim());
      expect(sentences.length, key).toBeGreaterThanOrEqual(2);
      expect(sentences.length, key).toBeLessThanOrEqual(4);
      expect(text, key).not.toMatch(/litre|metre|centre|colour/);
    }
    const texts = Object.entries(UNIT_INFO).filter(([k]) => !k.endsWith(":sq-ft")).map(([, t]) => t);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe("1 unit in other units", () => {
  it("5-6 rows where the category has enough units, values from the engine, real links", () => {
    const urls = new Set(PAGES.map(pageUrl));
    for (const p of PAGES) {
      const rows = otherUnits(p);
      if (p.tool?.startsWith("plot")) { expect(rows).toEqual([]); continue; }
      const available = getUnits(p.unitCategory).length - 2;
      expect(rows.length, p.slug).toBeGreaterThanOrEqual(Math.min(5, available));
      expect(rows.length, p.slug).toBeLessThanOrEqual(6);
      for (const r of rows) {
        expect([p.from, p.to], p.slug).not.toContain(r.unit.id);
        expect(r.text, `${p.slug} ${r.unit.id}`).not.toBe("");
        expect(r.text, `${p.slug} ${r.unit.id}`).not.toBe("0");
        if (r.href) expect(urls.has(r.href), r.href).toBe(true);
        const page = PAGES.find((q) => q.category === p.category && q.from === p.from && q.to === r.unit.id && !q.tool?.startsWith("plot"));
        expect(Boolean(r.href), `${p.slug} ${r.unit.id}`).toBe(Boolean(page));
      }
    }
  });
});

describe("homepage FAQs", () => {
  it("5 questions with full answers", () => {
    expect(HOME_FAQS).toHaveLength(5);
    for (const f of HOME_FAQS) {
      expect(f.question).toMatch(/\?$/);
      expect(f.answer.length).toBeGreaterThan(60);
      expect(f.answer).not.toMatch(/undefined|NaN/);
    }
  });
});

describe("chart pictures", () => {
  it("one 1000 × 1500 PNG per chart, made from the current chart data", () => {
    const hashes = JSON.parse(readFileSync(new URL("../lib/chart-images.json", import.meta.url), "utf8"));
    expect(Object.keys(hashes)).toHaveLength(21);
    const alts = new Set();
    for (const chart of CHARTS) {
      const image = chartImage(chart);
      const file = new URL(`../public${image.src}`, import.meta.url);
      expect(existsSync(file), image.src).toBe(true);
      const png = readFileSync(file);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], image.src).toEqual([1000, 1500]);
      expect(png.length, image.src).toBeLessThan(150_000);
      expect(hashes[chart.slug], `${chart.slug} changed: run "npm run chart-images"`).toBe(chartImageHash(chart));
      expect(image.alt).toMatch(/conversion chart with \d+ rows/);
      alts.add(image.alt);
    }
    expect(alts.size).toBe(21);
  });
});
