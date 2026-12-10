// Server only: exchange rates from ExchangeRate-API's open endpoint, which
// publishes new rates once a day. We ask at most once an hour (the provider
// allows that without rate limiting), so the daily update is picked up
// without a redeploy.
//
// One shared entry: every currency page and /api/rates read the same cached
// result ("use cache: remote" is shared by all server instances on Vercel).
// Pages using it are static and are rebuilt in the background after an hour.
//
// How failures are handled:
// - Runtime: getRates throws, so Next.js keeps serving the last good
//   page with the last good rates and their real date, and tries again.
// - `next build`: there is no older page in this build yet, so the rates the
//   live site is showing now are used (our own /api/rates, with their date).
//   Only if that fails too, the page shows a short message and retries after 10 minutes.

import { cacheLife } from "next/cache";
import { SITE_URL } from "./config.js";

export const RATES_URL = process.env.RATES_URL || "https://open.er-api.com/v6/latest/USD";

const HOUR = 60 * 60;
const TIMEOUT_MS = 10_000;

// Provider answer -> { rates, updatedUtc }; throws when it is not usable.
export function parseRates(data) {
  if (data?.result !== "success" || data.rates?.USD !== 1 || Number.isNaN(Date.parse(data.time_last_update_utc))) {
    throw new Error("Exchange rates response was not usable");
  }
  return { rates: data.rates, updatedUtc: data.time_last_update_utc };
}

// no-store: skip the fetch cache kept in .next/cache between builds, or a new
// build could start with old rates. The "use cache" in getRates does the caching.
async function getJson(url) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Exchange rates request failed: ${res.status}`);
  return res.json();
}

// Build only, when the provider is down: the last good rates from the live site, or null.
async function lastGoodRates() {
  try {
    const { rates, updatedUtc } = await getJson(`${SITE_URL}/api/rates`);
    return parseRates({ result: "success", rates, time_last_update_utc: updatedUtc });
  } catch {
    return null;
  }
}

// { rates, updatedUtc }, or null if a build could not find any rates.
export async function getRates() {
  "use cache: remote";
  let data;
  try {
    data = parseRates(await getJson(RATES_URL));
  } catch (err) {
    // An error thrown in a cached function stops the whole build, even when
    // the caller catches it, so the build's fallback is handled in here.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw err;
    data = await lastGoodRates();
    console.warn(`[currency] ${err.message}. ${data ? `Using the live site's rates of ${data.updatedUtc}` : "Building currency pages without rates"}.`);
  }
  cacheLife({ stale: 5 * 60, revalidate: data ? HOUR : HOUR / 6, expire: 365 * 24 * HOUR });
  return data;
}
