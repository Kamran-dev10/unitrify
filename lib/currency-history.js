// Server only: the last 30 days of rates for the small chart on currency pages.
//
// Source: fawazahmed0/exchange-api (public domain, no key), published as one npm
// version per day, so a dated file never changes. Read from jsDelivr, or from the
// project's own mirror when jsDelivr has no answer. Visitors' browsers never
// contact either host, so the CSP needs no change.
//
// The chart is an extra: every failure is handled here. A missing day is left
// out, and with too few days the chart is not shown. The rates themselves
// (lib/currency-rates.js) never depend on this file.
import { cacheLife } from "next/cache";
import { CURRENCY_PAGES } from "./tools.js";

const DAYS = 30;
const MIN_DAYS = 20;
const HOUR = 60 * 60;
const TIMEOUT_MS = 5_000;
const CODES = [...new Set(CURRENCY_PAGES.flatMap((p) => [p.from, p.to]))];

const urlsFor = (date) => [
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.min.json`,
  `https://${date}.currency-api.pages.dev/v1/currencies/usd.min.json`,
];

// Provider answer -> { PKR: 276.27, ... } per 1 USD for our currencies, or null when not usable.
export function parseDay(json, date) {
  if (json?.date !== date || !json.usd) return null;
  const rates = Object.fromEntries(CODES.map((code) => [code, code === "USD" ? 1 : json.usd[code.toLowerCase()]]));
  return Object.values(rates).every((r) => Number.isFinite(r) && r > 0) ? rates : null;
}

// One day. Found: kept for good. Not found: asked again after an hour.
async function ratesOn(date) {
  "use cache: remote";
  for (const url of urlsFor(date)) {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
      const rates = res.ok ? parseDay(await res.json(), date) : null;
      if (rates) {
        cacheLife("max");
        return rates;
      }
    } catch {
      // Try the mirror, then leave the day out.
    }
  }
  cacheLife({ stale: 300, revalidate: HOUR, expire: 24 * HOUR });
  return null;
}

/** [{ date: "2026-12-10", rates }], oldest first; [] when there are too few days for a chart. */
export async function getRateHistory() {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 6 * HOUR, expire: 365 * 24 * HOUR });
  const today = Date.now();
  const dates = Array.from({ length: DAYS }, (_, i) => new Date(today - (DAYS - 1 - i) * 24 * HOUR * 1000).toISOString().slice(0, 10));
  const days = (await Promise.all(dates.map(async (date) => ({ date, rates: await ratesOn(date) })))).filter((d) => d.rates);
  return days.length >= MIN_DAYS ? days : [];
}
