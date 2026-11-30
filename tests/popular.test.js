import { describe, it, expect } from "vitest";
import { keyPages, byPopularity } from "../lib/popular.js";
import { PAGES } from "../lib/pages.js";

describe("key pages (footer, homepage, hubs)", () => {
  it("all 22 key pages exist, with unique URLs", () => {
    const pages = keyPages();
    expect(pages).toHaveLength(22);
    expect(new Set(pages.map((p) => p.href)).size).toBe(22);
    expect(pages[0].href).toBe("/weight/kg-to-lbs");
    expect(pages.map((p) => p.href)).toContain("/currency-converter/usd-to-pkr");
  });

  it("hubs keep every pair page and put the most popular first", () => {
    const of = (c) => PAGES.filter((p) => p.category === c && p.tool !== "plot-size");
    for (const c of new Set(PAGES.map((p) => p.category))) {
      const sorted = byPopularity(of(c));
      expect(new Set(sorted).size, c).toBe(of(c).length);
    }
    expect(byPopularity(of("length")).slice(0, 9).map((p) => p.slug)).toEqual([
      "cm-to-inch", "inch-to-cm", "feet-to-cm", "cm-to-feet", "meter-to-feet", "km-to-miles", "miles-to-km", "cm-to-m", "m-to-cm",
    ]);
    expect(byPopularity(of("weight")).slice(0, 3).map((p) => p.slug)).toEqual(["kg-to-lbs", "lbs-to-kg", "ounces-to-grams"]);
  });
});
