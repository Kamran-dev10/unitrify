import { describe, it, expect } from "vitest";
import { siteEntries } from "../lib/site-urls.js";
import { PAGES } from "../lib/pages.js";
import { readFileSync } from "node:fs";
import { buildTitle } from "../lib/seo.js";
import { KEYWORD_PAGES, countPhrase } from "./keyword-pages.js";

const pages = new Map(siteEntries().map((e) => [e.path, e.page]));
const homeH1 = readFileSync(new URL("../app/page.js", import.meta.url), "utf8").match(/<h1[^>]*>([^<]+)<\/h1>/)[1];

describe("key pages answer their searches", () => {
  for (const [path, [primary]] of Object.entries(KEYWORD_PAGES)) {
    it(`${path}: "${primary}" is in the title, the h1 and once in the description`, () => {
      const p = pages.get(path);
      const description = p.metaDescription ?? p.description;
      expect(countPhrase(p.title, primary)).toBe(1);
      expect(countPhrase(p.h1 ?? homeH1, primary)).toBe(1);
      expect(countPhrase(description, primary)).toBe(1);
      expect(buildTitle(p.title).length).toBeLessThanOrEqual(60);
      expect([...description].length).toBeLessThanOrEqual(155);
      expect(p.keywords.primary.toLowerCase()).toBe(primary);
    });
  }

  it("tables have the searched values", () => {
    const rows = (slug) => {
      const p = PAGES.find((x) => x.slug === slug);
      return [...(p.tableRowSet ?? [...Array.from({ length: 20 }, (_, i) => i + 1), 25, 30, 40, 50, 75, 100]), ...(p.tableRows ?? [])];
    };
    expect(rows("cm-to-inch")).toEqual(expect.arrayContaining([1, 10, 12, 15, 20, 30]));
    expect(rows("cm-to-mm")).toEqual(expect.arrayContaining([1, 1.1, 10]));
    expect(rows("minutes-to-hours")).toEqual(expect.arrayContaining([15, 20, 30, 45, 90]));
    expect(rows("marla-to-sq-ft")).toEqual(expect.arrayContaining([12, 15]));
    expect(rows("seconds-to-minutes")).toContain(60);
    expect(rows("psi-to-bar")).toEqual(expect.arrayContaining([20, 35]));
  });

  it("marla to square feet links to the 15 marla page", () => {
    const { link } = PAGES.find((x) => x.slug === "marla-to-sq-ft").extra;
    expect(link.href).toBe("/zameen/15-marla-in-sq-ft");
    expect(pages.has(link.href)).toBe(true);
  });
});
