import { describe, it, expect } from "vitest";
import { plotArea, feetInchesToCm } from "../lib/convert.js";
import { MARLA_STANDARDS } from "../lib/units.js";

const round4 = (n) => Math.round(n * 10000) / 10000;

describe("plot calculator", () => {
  it("25 x 50 ft = 1250 sq ft = 4.5914 marla (272.25)", () => {
    const area = plotArea(25, 50, { marlaSize: MARLA_STANDARDS.revenue });
    expect(area.sqFt).toBe(1250);
    expect(round4(area.marla)).toBe(4.5914);
  });
});

describe("feet and inches", () => {
  it("5 ft 4 in = 162.56 cm", () => {
    expect(feetInchesToCm(5, 4)).toBeCloseTo(162.56, 10);
  });
});

describe("tool page URLs", async () => {
  const { CURRENCY_PAGES, NUMBER_PAGES, TOOLS, TOOL_PAGES, toolPageUrl } = await import("../lib/tools.js");
  it("every tool pair page, from any list, has a real URL", () => {
    for (const p of [...CURRENCY_PAGES, ...NUMBER_PAGES, ...TOOL_PAGES]) {
      expect(toolPageUrl(p), p.slug).toMatch(new RegExp(`^/(${TOOLS.map((t) => t.id).join("|")})/[a-z0-9-]+$`));
    }
    expect(toolPageUrl(CURRENCY_PAGES[0])).toBe("/currency-converter/usd-to-pkr");
  });
  it("refuses to build an address without a tool", () => {
    expect(() => toolPageUrl({ slug: "usd-to-pkr" })).toThrow();
  });
});
