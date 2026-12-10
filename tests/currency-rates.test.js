import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { MARGIN_NOTE, coversMargin, fillRates, formatUpdated, tableAmounts } from "../lib/currency.js";
import { CURRENCY_PAGES, getTool } from "../lib/tools.js";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
const { cacheLife } = await import("next/cache");
const { getRates, RATES_URL } = await import("../lib/currency-rates.js");

// Made-up rates: only their shape matters.
const UTC = "Thu, 10 Dec 2026 00:02:32 +0000";
const RATES = { USD: 1, PKR: 200, EUR: 0.5, AED: 4 };
const provider = { result: "success", time_last_update_utc: UTC, rates: RATES };
const json = (data) => ({ ok: true, json: async () => data });
const down = { ok: false, status: 503 };

describe("getRates", () => {
  beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns the provider's rates and its own timestamp, refreshed every hour", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(provider)));
    expect(await getRates()).toEqual({ rates: RATES, updatedUtc: UTC });
    expect(cacheLife).toHaveBeenLastCalledWith(expect.objectContaining({ revalidate: 3600 }));
  });

  it("build with the provider down: the live site's last good rates, with their real date", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.stubGlobal("fetch", vi.fn(async (url) => (url === RATES_URL ? down : json({ rates: RATES, updatedUtc: UTC }))));
    expect(await getRates()).toEqual({ rates: RATES, updatedUtc: UTC });
  });

  it("build with everything down: null (short message), not a crash", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await getRates()).toBeNull();
  });

  it("runtime failure throws, so Next.js keeps the last good page", async () => {
    vi.stubEnv("NEXT_PHASE", "");
    for (const answer of [down, json({ result: "error" }), json({ ...provider, time_last_update_utc: undefined })]) {
      vi.stubGlobal("fetch", vi.fn(async () => answer));
      await expect(getRates()).rejects.toThrow(/Exchange rates/);
    }
  });
});

describe("rates on the page", () => {
  it("shows the provider's time in UTC, or in the visitor's zone with its short name", () => {
    expect(formatUpdated(UTC)).toBe("10 Dec 2026, 12:02 AM (UTC)");
    expect(formatUpdated(UTC, "Asia/Karachi")).toBe("10 Dec 2026, 5:02 AM (PKT)");
    expect(formatUpdated(UTC, "Europe/London")).toBe("10 Dec 2026, 12:02 AM (GMT)");
    expect(formatUpdated(UTC, "America/New_York")).toBe("9 Dec 2026, 7:02 PM (EST)");
    expect(formatUpdated("Thu, 10 Sep 2026 00:02:32 +0000", "Europe/London")).toBe("10 Sep 2026, 1:02 AM (BST)");
  });
  it("the margin note counts as covered only when an answer explains the margin", () => {
    expect(coversMargin([{ answer: MARGIN_NOTE }])).toBe(true);
    expect(coversMargin([{ answer: "Rates are published once a day." }])).toBe(false);
  });

  it("fills rates into text, and drops the text when there are none", () => {
    expect(fillRates("On {date}, 100 is {100 AED>PKR}.", { rates: RATES, updatedUtc: UTC })).toBe("On 10 December 2026, 100 is 5,000.00.");
    expect(fillRates("1 is {1 USD>PKR}.", null)).toBeNull();
    expect(fillRates("On {date}.", null)).toBeNull();
    expect(fillRates("1 is {1 USD>XXX}.", { rates: RATES, updatedUtc: UTC })).toBeNull();
    expect(fillRates("No rates here.", null)).toBe("No rates here.");
  });

  it("common amounts for each currency", () => {
    expect(tableAmounts("AED")).toEqual([1, 100, 200, 500, 1000, 1500, 2000, 4000, 5000, 6000, 10000]);
    expect(tableAmounts("GBP")).toEqual([1, 10, 40, 50, 100, 500, 1000]);
    for (const c of ["USD", "EUR"]) expect(tableAmounts(c)).toEqual([1, 10, 50, 100, 500, 1000]);
  });

  it("no currency value is written by hand in page data or page source", () => {
    const tool = getTool("currency-converter");
    for (const p of [...CURRENCY_PAGES, tool]) {
      const text = JSON.stringify(p).replace(/\{\d+ [A-Z]{3}>[A-Z]{3}\}/g, "");
      expect(text, p.slug ?? p.id).not.toMatch(/\d\.\d/);
      // "1 AED is 76 ..." or "= 280 PKR": an answer with a number that is not a placeholder.
      const answers = [p.intro, p.extraFaq?.answer, ...(p.faqs ?? []).map((f) => f.answer)].join(" ").replace(/\{\d+ [A-Z]{3}>[A-Z]{3}\}/g, "");
      expect(answers, p.slug ?? p.id).not.toMatch(/(?:=|is|about|worth) (?:Rs\.? ?)?\d[\d,]* ?(?:PKR|rupees|euros|pounds|dollars|INR|USD|GBP|EUR)/i);
    }
    for (const f of ["app/currency-converter/page.js", "app/currency-converter/[slug]/page.js", "components/RatesAttribution.js", "components/CurrencyConverter.js", "lib/currency.js"]) {
      const source = readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replace(/className="[^"]*"|const fieldClass =\s*"[^"]*"|strokeWidth=\{[^}]*\}|like 100 or 2500\.50|^\s*\/\/.*$/gm, "");
      expect(source, f).not.toMatch(/\d\.\d/);
    }
  });
});
