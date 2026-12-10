import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
const { getRateHistory, parseDay } = await import("../lib/currency-history.js");

// Made-up rates: only their shape matters.
const usd = { usd: 1, pkr: 200, eur: 0.5, gbp: 0.4, aed: 4, sar: 4, inr: 90, cad: 1.5, aud: 1.5 };
const day = (date) => ({ date, usd });
const dateIn = (url) => url.match(/\d{4}-\d{2}-\d{2}/)[0];
const ok = (url) => ({ ok: true, json: async () => day(dateIn(url)) });
const missing = { ok: false, status: 404 };

describe("30-day history", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("accepts only the asked day with every currency we show", () => {
    expect(parseDay(day("2026-12-01"), "2026-12-01").PKR).toBe(200);
    expect(parseDay(day("2026-12-02"), "2026-12-01")).toBeNull();
    expect(parseDay({ date: "2026-12-01", usd: { ...usd, pkr: undefined } }, "2026-12-01")).toBeNull();
    expect(parseDay({}, "2026-12-01")).toBeNull();
  });

  it("30 days, oldest first", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url) => ok(url)));
    const days = await getRateHistory();
    expect(days).toHaveLength(30);
    expect(days.map((d) => d.date)).toEqual(days.map((d) => d.date).sort());
  });

  it("uses the mirror when jsDelivr fails, and leaves out a day nobody has", async () => {
    const gone = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
    vi.stubGlobal("fetch", vi.fn(async (url) => (url.includes("jsdelivr") || dateIn(url) === gone ? missing : ok(url))));
    const days = await getRateHistory();
    expect(days).toHaveLength(29);
    expect(days.map((d) => d.date)).not.toContain(gone);
  });

  it("no chart, and no error, when the source is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await getRateHistory()).toEqual([]);
  });
});
